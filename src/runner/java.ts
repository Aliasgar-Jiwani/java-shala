import { useSyncExternalStore } from 'react';
import { hasOwnServer, runLive, type Live } from './live';
import { hasWindow, needsBrowser, prepareServer, runOnServer, type Message } from './server';

/** One thing that Java told us. */
export type Problem = { kind: 'compile' | 'exception'; file: string; line: number; code: string; message: string };
export type CheckResult = { id: string; ok: boolean; expected?: string; got?: string };
export type Reply = { status: number; body: string; type: string; address: string; cookies: string; sessions: string };
export type Phase = 'idle' | 'runtime' | 'compile' | 'run' | 'check' | 'done';
export type Run = {
  nonce: string; owner: string; phase: Phase; active: boolean; cold: boolean; stopping: boolean;
  output: { text: string; err: boolean }[]; problems: Problem[]; checks: CheckResult[];
  window: boolean; server: string; reply?: Reply; waiting: boolean; misfit?: string; limit: boolean; long: boolean;
  /** This run is on Compiler Explorer: all results come at once. */
  remote: boolean;
  /** This run is on our own Java server: everything comes at the moment it happens. Neither: Java runs in the browser. */
  live: boolean;
  /** All places on our server are taken, and the page waits for one. */
  busy: boolean;
  /** The place in that queue, if it is known. */
  place: number;
  /** The server did not answer, so the browser took over. */
  instead: boolean;
  /** The program was stopped because its time was over. */
  timeUp: boolean;
  /** ok, compile-error, exception, stopped, restarted, failed, no-start */
  result?: string; message?: string; ms: number;
  /** MB of Java on this device, MB that are needed (first for every start, then "more" for this program), MB that came from the internet for this start, and parts that are on their way. */
  have: number; need: number; more: boolean; wire: number; open: number;
  /** Seconds that parts of Java have been on their way without a pause. */
  loading: number;
  /** Seconds since Run was pressed, while Java gets ready. */
  seconds: number;
  /** How fast Java arrives, in KB per second, over the last seconds. Unknown at first. */
  speed?: number;
};
export type Job = { owner: string; main: string; files: { name: string; text: string }[]; stdin?: string; stays?: boolean };

const ASK_AFTER = 15000;
const SOFT_STOP = 3000;
/** If nothing at all arrives for this long, the open requests are lost. A new frame asks again. What has arrived is kept (see runner.js). */
const ASK_AGAIN_AFTER = 120;
/** The runner reports every second. If it is silent for this long, its frame is dead. */
const DEAD_AFTER = 40;
const SPEED_OVER = 15;

const NOTHING: Run = {
  nonce: '', owner: '', phase: 'idle', active: false, cold: false, stopping: false, output: [], problems: [], checks: [],
  window: false, server: '', waiting: false, limit: false, long: false, have: 0, need: 0, more: false, wire: 0, open: 0, loading: 0, ms: 0, seconds: 0, remote: false, live: false, busy: false, place: 0, instead: false, timeUp: false,
};

/**
 * What this browser has of Java. "wanted": the student pressed Run once, so a download may go on by itself after
 * a reload. "here": a program ran, so the parts that every run needs are in the storage of the browser.
 */
const HERE = 'javashala:java';
const VERSION = 'cheerpj-5.1';
const saved = () => { try { return localStorage.getItem(HERE) ?? ''; } catch { return ''; } };
export const javaIsHere = () => saved() === `${VERSION} here`;
const javaIsWanted = () => saved().startsWith(`${VERSION} `);
function remember(what: 'wanted' | 'here') { try { if (!javaIsHere()) localStorage.setItem(HERE, `${VERSION} ${what}`); } catch { /* private window */ } }

const textOf = (files: { text: string }[]) => files.map((f) => f.text).join('\n');
const NO_WINDOW = { name: 'JavaShalaNone.java', text: 'public class JavaShalaNone { public static void main(String[] args) { } }' };

/**
 * The one Java machine of the site. It lives in an iframe that is never removed or hidden with
 * display:none, because then Java would stop. The parts of the page only place it (see Stage).
 */
const NO_CHEERPJ = 'CheerpJ could not be loaded';
/** For tests: ?java=browser never uses the server. */
const forced = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('java');
class JavaMachine {
  private listeners = new Set<() => void>();
  private frame?: HTMLIFrameElement;
  private ready?: Promise<void>;
  private isReady?: () => void;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private clock?: ReturnType<typeof setInterval>;
  private signAt = 0;
  private beatAt = 0;
  private loadedAt = 0;
  private text = '';
  private arrived: [number, number][] = [];
  private release?: () => void;
  private finish?: (result: string, message?: string) => void;
  private raw = '';
  private last?: { result: string; message?: string };
  private job?: Job;
  private requests: string[] = [];
  private abort?: AbortController;
  private live?: Live;
  /** The newest picture of the program window, if it runs on our server. */
  screen?: { png: string; title: string };
  onScreen?: () => void;
  /** Does this site have a Java server of its own? Unknown until a program needs one. */
  own?: boolean;
  readonly stage: HTMLDivElement | undefined;
  warm = false;
  run: Run = NOTHING;

  constructor() {
    if (typeof document === 'undefined') return;
    this.stage = document.createElement('div');
    this.stage.className = 'java-stage';
    document.body.append(this.stage);
    addEventListener('message', (e) => {
      if (e.origin !== location.origin || e.source !== this.frame?.contentWindow || e.data?.from !== 'javashala') return;
      if (e.data.type === 'ready') { this.isReady?.(); this.soon(this.text); void this.warmUp(); }
      else if (e.data.type === 'warmed') { remember('here'); this.warm = true; this.release?.(); this.set({}); }
      else if (e.data.nonce === this.run.nonce && this.run.active) this.hear(e.data);
    });
  }

  subscribe = (l: () => void) => { this.listeners.add(l); return () => { this.listeners.delete(l); }; };
  snapshot = () => this.run;
  private set(change: Partial<Run>) {
    this.run = { ...this.run, ...change };
    this.listeners.forEach((l) => l());
  }

  /**
   * Gets Java ready before the first run. Only after the student pressed Run once on this device, only in the tab that
   * the student is looking at, and only in one tab at a time: several Java machines slow each other down.
   */
  private async warmUp() {
    const { frame } = this;
    const useless = () => this.frame !== frame || this.warm || this.run.active;
    if (!javaIsWanted()) return;
    await new Promise((r) => { setTimeout(r, 600); });
    while (document.hidden) await new Promise((r) => { document.addEventListener('visibilitychange', r, { once: true }); });
    if (useless()) return;
    const go = () => {
      if (useless() || document.hidden) return undefined;
      frame?.contentWindow?.postMessage({ type: 'warm' }, location.origin);
      return new Promise<void>((resolve) => { this.release = resolve; setTimeout(resolve, 60000); });
    };
    if (navigator.locks) void navigator.locks.request('javashala:warm', go).catch(() => {}); else void go();
  }

  private newFrame() {
    this.frame?.remove();
    this.warm = false;
    this.release?.();
    this.frame = document.createElement('iframe');
    this.frame.title = 'Program window';
    this.frame.src = `./runner.html${location.search}`;
    this.ready = new Promise((resolve) => { this.isReady = resolve; });
    this.stage!.append(this.frame);
  }
  private post(message: object) {
    this.frame?.contentWindow?.postMessage({ ...message, nonce: this.run.nonce }, location.origin);
  }
  private later(ms: number, action: () => void) { this.timers.push(setTimeout(action, ms)); }

  /** Gets ready for a program: the frame of the Java machine if it must run in the browser, otherwise only a small file. */
  prepare(text: string) {
    prepareServer();
    if (needsBrowser(text)) void this.askOwn().then((yes) => { if (!yes && !this.frame) this.newFrame(); });
  }
  private async askOwn() {
    const own = forced !== 'browser' && navigator.onLine !== false && await hasOwnServer();
    if (own !== this.own) { this.own = own; this.set({}); }
    return own;
  }

  /** The student opened a lesson. The parts of Java that its program needs can come while the student reads. */
  soon(text: string) {
    this.text = text;
    if (this.own === false && needsBrowser(text) && javaIsWanted() && !document.hidden) this.frame?.contentWindow?.postMessage({ type: 'soon', text }, location.origin);
  }

  /** "Still running" is only true if the program really works, and does not wait for parts of Java. */
  private askLater(ms: number) {
    this.later(ms, () => {
      if (this.run.phase !== 'run' || this.run.window || this.run.server) return;
      const calm = performance.now() - this.loadedAt;
      if (calm < ASK_AFTER) this.askLater(ASK_AFTER - calm + 500); else this.set({ long: true });
    });
  }

  async start(job: Job): Promise<Run> {
    if (this.run.active) return this.run;
    const inBrowser = needsBrowser(textOf(job.files)) || navigator.onLine === false || forced === 'browser';
    const began = performance.now();
    this.raw = '';
    this.last = undefined;
    this.job = job;
    this.requests = [];
    this.set({ ...NOTHING, nonce: Math.random().toString(36).slice(2, 10), owner: job.owner, phase: 'runtime', active: true, remote: !inBrowser });
    const finished = new Promise<void>((resolve) => {
      this.finish = (result, message) => {
        this.finish = undefined;
        this.timers.forEach(clearTimeout);
        this.timers = [];
        clearInterval(this.clock);
        this.set({ active: false, phase: 'done', result, message, window: false, server: '', waiting: false, ms: Math.round(performance.now() - began) });
        resolve();
      };
    });
    const { nonce } = this.run;
    if (!inBrowser) {
      const ticks = setInterval(() => { if (this.run.nonce === nonce && this.run.phase === 'runtime') this.set({ seconds: Math.round((performance.now() - began) / 1000) }); }, 1000);
      const answered = await this.askServer().finally(() => clearInterval(ticks));
      if (answered || !this.run.active || this.run.nonce !== nonce) { await finished; return this.run; }
    } else if (await this.askOwn() && this.run.active && this.run.nonce === nonce) {
      const ticks = setInterval(() => { if (this.run.nonce === nonce && this.run.phase === 'runtime') this.set({ seconds: Math.round((performance.now() - began) / 1000) }); }, 1000);
      const answered = await this.startLive(job).finally(() => clearInterval(ticks));
      if (answered) { await finished; return this.run; }
    }
    if (!this.run.active || this.run.nonce !== nonce) { await finished; return this.run; }
    await this.startHere(job, began, finished);
    return this.run;
  }

  /** Runs the job on our own server. True once Java works there. False: no place there, or no answer. */
  private startLive(job: Job): Promise<boolean> {
    const { nonce } = this.run;
    this.screen = undefined;
    this.set({ live: true });
    return new Promise((resolve) => {
      const mine = () => this.run.nonce === nonce && this.run.active;
      const live: Live = this.live = runLive({ nonce, main: job.main, files: job.files, stdin: job.stdin }, {
        hear: (m) => { resolve(true); if (mine()) this.hear(m); },
        busy: (place) => { if (mine()) this.set({ busy: true, place }); },
        ended: (how) => {
          if (mine() && how !== 'refused') this.finish?.(this.last?.result ?? (how === 'lost' ? 'lost' : this.run.timeUp ? 'stopped' : 'ok'), this.last?.message);
          resolve(how !== 'refused');
        },
      });
      // Stop was pressed before Java began.
      const watch = setInterval(() => { if (!mine()) { live.close(); clearInterval(watch); resolve(true); } }, 200);
    });
  }
  /** A click or a key for the program window on our server. */
  input(message: object) { if (this.run.live) this.live?.send(message); }

  /** Runs the job on the server and shows all its messages at once. False: the server could not help. */
  private async askServer(): Promise<boolean> {
    const { nonce } = this.run;
    const { job } = this;
    const abort = this.abort = new AbortController();
    let all: Message[];
    try {
      all = await runOnServer({ nonce, main: job!.main, files: job!.files, stdin: job!.stdin }, abort.signal);
    } catch (problem) {
      if (!abort.signal.aborted) console.info(`JavaShala: ${(problem as Error).message}. Java runs in the browser instead.`);
      return false;
    }
    if (this.run.nonce !== nonce || !this.run.active) return true;
    all.forEach((m) => this.hear(m));
    // A practice server stays open: each click runs the program again, with all clicks so far (see request).
    if (this.run.server) return true;
    const end = all.find((m) => m.type === 'done');
    // System.exit() ends Java before it can say "done".
    this.finish?.(end?.result ?? 'ok', end?.message);
    return true;
  }

  /**
   * The browser may need a while until it can open a window. So the server already compiles the program and runs
   * its checks. It has no screen and no fonts, so an exception there may not be the student's mistake. Then nothing
   * is shown, and the browser gives the results later.
   */
  private async checkAhead(job: Job, nonce: string) {
    const abort = this.abort = new AbortController();
    try {
      const all = await runOnServer({ nonce, main: 'JavaShalaNone', files: [...job.files, NO_WINDOW], seconds: 0 }, abort.signal);
      if (this.run.nonce !== nonce || !this.run.active || this.run.phase !== 'runtime') return;
      if (all.some((m) => m.type === 'error')) {
        all.filter((m) => m.type === 'error').forEach((m) => this.hear(m));
        this.finish?.('compile-error');
      } else if (!all.some((m) => m.type === 'misfit' || (m.type === 'check' && m.ok !== 'yes' && /^[a-z]+\.[\w.$]+/.test(m.got ?? '')))) {
        all.filter((m) => m.type === 'check').forEach((m) => this.hear(m));
      }
    } catch { /* the browser does it all */ }
  }

  /** Runs the job in the Java machine of this browser. */
  private async startHere(job: Job, began: number, finished: Promise<void>) {
    const { nonce } = this.run;
    const instead = this.run.remote || this.run.live;
    if (!this.frame) this.newFrame();
    remember('wanted');
    this.set({ remote: false, live: false, busy: false, instead, cold: !this.warm, seconds: 0 });
    if (!this.warm && navigator.onLine && forced !== 'browser' && hasWindow(textOf(job.files))) void this.checkAhead(job, nonce);
    // Without internet the small page of the Java frame never arrives, and nothing reports it.
    const giveUp = setTimeout(() => { if (this.run.nonce === nonce) { this.newFrame(); this.finish?.('failed', NO_CHEERPJ); } }, navigator.onLine ? 25000 : 1500);
    void this.ready?.then(() => clearTimeout(giveUp));
    await Promise.race([this.ready, finished]);
    if (this.run.nonce === nonce && this.run.active) {
      this.post({ type: 'run', main: job.main, files: job.files, stdin: job.stdin ?? '' });
      this.keepWatch(job, began);
    }
    await finished;
  }

  /**
   * Counts the seconds and the speed while Java gets ready. A slow download is left alone, however slow it is:
   * a new start would throw away the parts that are on their way.
   */
  private keepWatch(job: Job, began: number) {
    this.signAt = this.beatAt = performance.now();
    this.arrived = [];
    clearInterval(this.clock);
    this.clock = setInterval(() => {
      if (!['runtime', 'compile'].includes(this.run.phase)) return;
      const now = performance.now();
      this.arrived = [...this.arrived.filter(([t]) => now - t < SPEED_OVER * 1000), [now, this.run.wire]];
      const [from, wire] = this.arrived[0]!;
      const speed = now - from > 6000 ? Math.max(0, Math.round(((this.run.wire - wire) * 1024) / ((now - from) / 1000))) : undefined;
      this.set({ seconds: Math.round((now - began) / 1000), speed });
      // A hidden tab is slowed down by the browser, and without internet nothing can arrive. That is not the same as stuck.
      if (document.hidden || !navigator.onLine) { this.signAt = this.beatAt = now; return; }
      if (this.run.stopping || (now - this.signAt < ASK_AGAIN_AFTER * 1000 && now - this.beatAt < DEAD_AFTER * 1000)) return;
      this.newFrame();
      this.signAt = this.beatAt = now;
      const { nonce } = this.run;
      void this.ready?.then(() => { if (this.run.nonce === nonce && this.run.active) this.post({ type: 'run', main: job.main, files: job.files, stdin: job.stdin ?? '' }); });
    }, 1000);
  }

  stop() {
    if (!this.run.active || this.run.stopping) return;
    this.abort?.abort();
    if (this.run.remote) { this.finish?.('restarted'); return; }
    if (this.run.live) {
      if (this.run.phase === 'runtime') { this.finish?.('restarted'); return; }
      this.set({ stopping: true });
      this.live?.send({ do: 'stop' });
      this.later(SOFT_STOP, () => this.finish?.('restarted'));
      return;
    }
    this.set({ stopping: true });
    this.post({ type: 'stop' });
    // Before the program runs there is nothing to stop softly.
    this.later(this.run.phase === 'runtime' || this.run.phase === 'compile' ? 0 : SOFT_STOP, () => { this.newFrame(); this.finish?.('restarted'); });
  }

  request(method: string, address: string, body = '') {
    if (!this.run.server) return;
    this.set({ waiting: true });
    if (this.run.remote) void this.replay(`${method}\n${address}\n${body}`, address);
    else if (this.run.live) this.live?.send({ do: 'request', text: `${method}\n${address}\n${body}` });
    else this.post({ type: 'request', method, address, body });
  }
  /** The server keeps nothing between two runs. So the program runs again with all requests so far, and shows the last page. */
  private async replay(request: string, address: string) {
    const { nonce, server } = this.run;
    const job = this.job!;
    if (!this.requests.length) this.requests = [`GET\n${server}\n`];
    this.requests = [...this.requests, request];
    this.abort?.abort();
    const abort = this.abort = new AbortController();
    try {
      const all = await runOnServer({ nonce, main: job.main, files: job.files, stdin: job.stdin, requests: this.requests }, abort.signal);
      if (this.run.nonce !== nonce || !this.run.active || abort.signal.aborted) return;
      this.set({ output: [] });
      all.filter((m) => m.type === 'out' || m.type === 'err').forEach((m) => this.hear(m));
      const reply = all.filter((m) => m.type === 'reply').at(-1);
      if (reply) this.hear(reply);
    } catch {
      if (this.run.nonce !== nonce || abort.signal.aborted) return;
      this.requests = this.requests.slice(0, -1);
      this.set({ waiting: false, reply: { status: 503, type: 'text/html', address, body: '<h1>No answer</h1><p>The Java server did not answer. Check the internet connection, and try the page again.</p>', cookies: this.run.reply?.cookies ?? '', sessions: this.run.reply?.sessions ?? '' } });
    }
  }

  private hear(d: Record<string, string> & { type: string; have?: number; need?: number; more?: boolean; wire?: number; open?: number; code?: string }) {
    const { run } = this;
    switch (d.type) {
      case 'progress':
        this.beatAt = performance.now();
        if (Number(d.wire) !== run.wire) this.signAt = this.beatAt;
        if (Number(d.open)) this.loadedAt = this.beatAt;
        // While the program runs, the page only changes if something arrives.
        if (Number(d.open) || run.loading || run.phase === 'runtime' || run.phase === 'compile') {
          this.set({ have: Number(d.have), need: Number(d.need), more: !!d.more, wire: Number(d.wire), open: Number(d.open), loading: Number(d.open) ? run.loading + 1 : 0 });
        }
        break;
      case 'stage':
        this.signAt = performance.now();
        if (run.remote) { this.set({ phase: d.name as Phase }); break; }
        if (d.name !== 'runtime' && !run.live) { this.warm = true; remember('here'); }
        if (d.name === 'run') this.askLater(ASK_AFTER);
        this.set({ phase: d.name as Phase, long: false });
        break;
      case 'out': case 'err': this.set({ output: [...run.output, { text: d.t!, err: d.type === 'err' }] }); break;
      case 'error': this.set({ problems: [...run.problems, { kind: 'compile', file: d.file!, line: Number(d.line), code: d.code ?? '', message: d.message! }] }); break;
      case 'exception': this.set({ problems: [...run.problems, { kind: 'exception', file: d.file!, line: Number(d.line), code: d.javaType!, message: d.message! }] }); break;
      case 'check': this.set({ checks: [...run.checks.filter((c) => c.id !== d.id), { id: d.id!, ok: d.ok === 'yes', expected: d.expected, got: d.got }] }); break;
      case 'misfit': this.set({ misfit: d.message }); break;
      case 'limit': this.set({ limit: true }); if (!run.remote) this.stop(); break;
      case 'timeup': this.set({ timeUp: true }); break;
      case 'window': this.set({ window: true }); break;
      case 'screen':
        this.screen = { png: d.png!, title: new TextDecoder().decode(Uint8Array.from(atob(d.title ?? ''), (c) => c.charCodeAt(0))) };
        if (!run.window) this.set({ window: true });
        this.onScreen?.();
        break;
      case 'server': this.set({ server: d.address! }); if (!run.remote) this.request('GET', d.address!); break;
      case 'reply': this.set({ waiting: false, reply: { status: Number(d.status), body: d.body!, type: d.contentType!, address: d.address!, cookies: d.cookies!, sessions: d.sessions! } }); break;
      case 'raw': this.raw += d.text; break;
      case 'done':
        if (run.remote) break;
        if (run.live) { this.last = { result: d.result!, message: d.message }; this.finish?.(d.result!, d.message); break; }
        // Java itself ends a moment later. A program that opened a window may never report it.
        this.last = { result: d.result!, message: d.message };
        this.later(1500, () => this.finish?.(d.result!, d.message));
        break;
      case 'failed': this.newFrame(); this.finish?.('failed', d.message); break;
      case 'exit':
        if (this.last) { this.finish?.(this.last.result, this.last.message); break; }
        // Java ended before the program began. A new frame gives the next run a clean start.
        this.newFrame();
        if (/find or load main class in\.javashala/.test(this.raw)) this.finish?.('failed', NO_CHEERPJ);
        else this.finish?.('no-start', this.raw.trim().slice(0, 400));
        break;
    }
  }
}

export const java = new JavaMachine();
// While the site is being changed (npm run dev), the old Java must go when this file is loaded again.
import.meta.hot?.dispose(() => java.stage?.remove());
/** The current run, if it belongs to this owner (a period id or "notebook"). */
export function useRun(owner: string): Run {
  const run = useSyncExternalStore(java.subscribe, java.snapshot);
  return run.owner === owner ? run : NOTHING;
}
export const useBusyElsewhere = (owner: string) => {
  const run = useSyncExternalStore(java.subscribe, java.snapshot);
  return run.active && run.owner !== owner;
};
