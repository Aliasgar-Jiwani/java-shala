import { ArrowLeft, ArrowRight, Bug, ChevronLeft, ChevronRight, Download, EllipsisVertical, FileText, Lightbulb, Lock, Megaphone, Keyboard, Link as LinkIcon, Maximize2, Minimize2, Play, RotateCcw, Square, WrapText } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as Drag } from 'react';
import { neighbour, PERIODS, periodsOf, useContent } from '../app/content';
import { go, goFromSheet, link, useScreen, useScrollMemory } from '../app/router';
import { getState, markOf, PANES, update, updatePeriod, updateSettings, usePeriodState, useStore } from '../app/store';
import type { Period as PeriodType, PeriodLink, Step } from '../app/types';
import { zip } from '../app/zip';
import { Diagram } from '../components/Diagram';
import type { EditorHandle } from '../components/Editor';
import { Hints } from '../components/Hints';
import { Result } from '../components/Result';
import { Sheet } from '../components/Sheet';
import { SymbolRow } from '../components/SymbolRow';
import { Code, copyText, Prose, Rich } from '../components/Text';
import { java, javaIsHere, useBusyElsewhere, useRun } from '../runner/java';
import { needsBrowser } from '../runner/server';
import { Missing, Waiting } from '../components/Shell';

const Editor = lazy(() => import('../components/Editor'));
const MODE_NOTE = { real: '', helper: 'Practice helper', simulated: 'Practice version' };

export default function PeriodPage({ info, step }: { info: PeriodLink; step: Step }) {
  const { data, failed, retry } = useContent<PeriodType[]>(`unit-${info.unit}`);
  const period = data?.find((p) => p.id === info.id);
  if (failed) return <Missing title="This period could not be loaded" text="Check the internet connection." action={retry} />;
  if (!period) return <Waiting />;
  return <Open key={period.id} period={period} step={step} />;
}

function Open({ period, step }: { period: PeriodType; step: Step }) {
  const { id } = period;
  const screen = useScreen();
  const state = usePeriodState(id);
  const run = useRun(id);
  const busy = useBusyElsewhere(id);
  const projector = useStore((s) => s.settings.projector);
  const lit = useStore((s) => PERIODS.filter((p) => s.periods[p.id]?.passed).length);
  const editor = useRef<EditorHandle>(null);
  const [menu, setMenu] = useState(false);
  const [hints, setHints] = useState(false);
  const [full, setFull] = useState(false);
  const [askReset, setAskReset] = useState(false);
  const wrap = useStore((s) => s.settings.wrap);
  const signs = useStore((s) => s.settings.signs);
  const [note, setNote] = useState('');
  const [line, setLine] = useState<{ file: string; line: number; n: number } | null>(null);
  const typing = useKeyboardOpen(screen === 'phone' && step === 'code');
  const own = period.files.filter((f) => !f.readOnly);
  const file = period.files.find((f) => f.name === state.file) ?? own[0] ?? period.files[0]!;
  const textOf = (name: string) => state.code?.[name] ?? period.files.find((f) => f.name === name)!.starter;
  const next = neighbour(id, 1);
  const before = neighbour(id, -1);
  const passedNow = run.checks.length === period.checks.length && run.checks.every((c) => c.ok);
  useScrollMemory(screen === 'phone' ? `period/${id}/${step}` : `period/${id}`);

  /** Shows which parts of Java this period needs. */
  const program = useMemo(() => [...period.files.map((f) => f.solution), period.checkRunner].join('\n'), [period]);
  useEffect(() => {
    update(() => ({ last: { id, step }, unit: period.unit }));
    if (step !== 'learn') { updatePeriod(id, { started: true, step }); java.prepare(program); } else updatePeriod(id, { step });
  }, [id, step, period.unit, program]);
  // On a laptop the code is beside the lesson, so Java gets ready while the student reads.
  useEffect(() => { if (screen === 'laptop') java.prepare(program); java.soon(program); }, [screen, program]);

  // A pass counts as soon as all checks are green, even while the window is still open.
  useEffect(() => {
    if (!run.nonce || !passedNow) return;
    if (!getState().periods[id]?.passed) updatePeriod(id, { passed: new Date().toISOString() });
  }, [id, passedNow, run.nonce]);

  const start = useCallback(async () => {
    if (java.run.active) return;
    setLine(null);
    setFull(false);
    const code = getState().periods[id]?.code ?? {};
    const files = period.files.map((f) => ({ name: f.name, text: code[f.name] ?? f.starter }));
    files.push({ name: 'CheckRunner.java', text: period.checkRunner });
    updatePeriod(id, (p) => ({ started: true, runs: (p.runs ?? 0) + 1 }));
    if (screen === 'phone') { (document.activeElement as HTMLElement | null)?.blur(); go(link('period', id, 'result')); }
    const end = await java.start({ owner: id, main: period.mainClass, files, stdin: period.stdin, stays: period.output !== 'console' });
    if (end.owner !== id) return;
    const ok = end.checks.length === period.checks.length && end.checks.every((c) => c.ok);
    const p = end.problems[0];
    if (p?.line && p.line > 0 && period.files.some((f) => f.name === p.file)) setLine({ file: p.file, line: p.line, n: 0 });
    if (!ok && ['compile-error', 'exception', 'ok'].includes(end.result ?? '')) updatePeriod(id, (s) => ({ fails: (s.fails ?? 0) + 1 }));
  }, [id, period, screen]);

  const toLine = (name: string, at: number) => {
    updatePeriod(id, { file: name });
    setLine((l) => ({ file: name, line: at, n: (l?.n ?? 0) + 1 }));
    if (screen !== 'laptop') go(link('period', id, 'code'));
  };
  useEffect(() => {
    if (!line?.n || (screen !== 'laptop' && step !== 'code')) return;
    const t = setTimeout(() => editor.current?.goTo(line.line), 60);
    return () => clearTimeout(t);
  }, [line, step, screen]);

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.defaultPrevented) { e.preventDefault(); void start(); }
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) setFull(false);
      if (e.altKey && e.key === 'ArrowLeft' && before) { e.preventDefault(); go(link('period', before.id, 'learn')); }
      if (e.altKey && e.key === 'ArrowRight' && next) { e.preventDefault(); go(link('period', next.id, 'learn')); }
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, [start, before, next]);

  const setCode = (code: Record<string, string>) => updatePeriod(id, (p) => ({ code: { ...p.code, ...code }, started: true }));
  const flash = (text: string) => { setNote(text); setTimeout(() => setNote(''), 2200); };
  const download = () => zip(`javashala-${id}.zip`, period.files.map((f) => ({ name: f.name, text: textOf(f.name) })));

  const runButton = run.active
    ? <button type="button" className="btn stop" onClick={() => java.stop()} disabled={run.stopping}><Square aria-hidden /> {run.stopping ? 'Stopping' : 'Stop'}</button>
    : <button type="button" className="btn main" onClick={() => void start()} disabled={busy} title="Ctrl + Enter"><Play aria-hidden /> Run{screen === 'laptop' && <kbd>Ctrl Enter</kbd>}</button>;
  const hintButton = <button type="button" className="btn" onClick={() => setHints(true)}><Lightbulb aria-hidden /> Hints{state.hints ? ` ${state.hints}/3` : ''}</button>;

  const laptop = screen === 'laptop';
  const reset = () => { updatePeriod(id, { code: {} }); setLine(null); flash('Your code is back to the start.'); };
  const copyLink = async () => flash((await copyText(`${location.href.split('#')[0]}${link('period', id, 'learn')}`)) ? 'Link copied.' : 'The link could not be copied.');
  const tool = (name: string, icon: React.ReactNode, act: () => void, on?: boolean) => <button key={name} type="button" className="icon" aria-label={name} title={name} aria-pressed={on} onClick={act}>{icon}</button>;
  const learn = <Learn period={period} />;
  const code = (
    <div className="code-step ink">
      <div className="files"><div role="tablist" aria-label="Files">
        {period.files.map((f) => (
          <button key={f.name} type="button" role="tab" aria-selected={f.name === file.name} onClick={() => updatePeriod(id, { file: f.name })}>
            {f.readOnly && <Lock aria-label="Read only:" />}{f.name}
          </button>
        ))}</div>
        <div className="code-tools">
          {tool('Wrap long lines', <WrapText aria-hidden />, () => updateSettings({ wrap: !wrap }), wrap)}
          {laptop && tool('Show buttons for Java signs', <Keyboard aria-hidden />, () => updateSettings({ signs: !signs }), signs)}
          {laptop && tool('Reset the code to the start', <RotateCcw aria-hidden />, () => setAskReset(true))}
          {laptop && tool(full ? 'Leave full screen' : 'Full screen code', full ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />, () => setFull(!full), full)}
        </div>
      </div>
      {file.readOnly && <p className="readonly">This file helps your program. You can read it, but not change it.</p>}
      <Suspense fallback={<div className="editor"><p className="muted pad">Opening the editor…</p></div>}>
        <Editor key={file.name} ref={editor} value={textOf(file.name)} readOnly={file.readOnly} java={file.name.endsWith('.java')} wrap={wrap} label={`Code in ${file.name}. Press Escape and then Tab to leave the editor.`}
          errorLine={line?.file === file.name ? line.line : 0} onRun={() => void start()}
          onChange={(text) => { setCode({ [file.name]: text }); if (line?.file === file.name) setLine(null); }} />
      </Suspense>
      {period.stdin && <details className="stdin"><summary>Input for the program</summary><pre>{period.stdin}</pre></details>}
      {laptop && signs && !file.readOnly && <SymbolRow editor={editor} />}
      {laptop && <div className="code-bar">{hintButton}<span>{java.own === false && !java.warm && !run.active && !javaIsHere() && needsBrowser(program) && 'The first window needs a download'}</span>{runButton}</div>}
    </div>
  );
  const result = (
    <Result run={run} period={period} onLine={toLine}>
      {(passedNow || state.passed) && (
        <div className={`stamp-line${passedNow ? ' fresh' : ''}`}><i className="bulb" aria-hidden /><div><strong>Period {period.order} passed</strong><span>{lit} of 40 lights are on</span></div>
          {next ? <a className="btn main" href={link('period', next.id, 'learn')}>Next period <ArrowRight aria-hidden /></a> : <a className="btn main" href={link('project')}>Go to Annual Day</a>}
          {period.unit !== next?.unit && next && <span className="last">You finished this unit's last period.</span>}</div>
      )}
      <Exam period={period} projector={projector} />
    </Result>
  );

  const title = `Unit ${period.unit} · Period ${period.order} of 8`;
  const menuSheet = (
    <Sheet open={menu} onClose={() => setMenu(false)} title={title}>
      <PeriodMenu period={period} onReset={reset}
        onLink={copyLink}
        onCopy={async () => flash((await copyText(period.files.map((f) => `// ----- ${f.name} -----\n${textOf(f.name)}`).join('\n\n'))) ? 'Code copied.' : 'The code could not be copied.')}
        onDownload={download} close={() => setMenu(false)} />
    </Sheet>
  );
  const resetSheet = <Sheet open={askReset} onClose={() => setAskReset(false)} title="Reset the code?"><p>Your changes in this period will be lost.</p><div className="row"><button type="button" className="btn stop" onClick={() => { setAskReset(false); reset(); }}>Reset code</button><button type="button" className="btn" onClick={() => setAskReset(false)}>Keep my code</button></div></Sheet>;
  const extras = <>{menuSheet}{resetSheet}<Hints period={period} open={hints} onClose={() => setHints(false)} onUse={(c) => { setCode(c); flash('The solution is in the editor.'); }} /><p className="toast" role="status">{note}</p></>;
  const menuButton = <button type="button" className="icon" aria-label="More: periods, link, reset, text size" onClick={() => setMenu(true)}><EllipsisVertical aria-hidden /></button>;
  const steps = (list: [Step, string][]) => (
    <nav className="steps" aria-label="Steps of this period">{list.map(([s, name]) => (
      <a key={s} href={link('period', id, s)} aria-current={(step === s || (s === 'code' && step === 'result' && screen === 'tablet')) ? 'step' : undefined}>{name}</a>
    ))}</nav>
  );

  if (screen === 'phone') {
    return (
      <div className={`period phone u${period.unit}${typing ? ' typing' : ''}`}>
        <header className="period-top">
          <div><a className="icon" href={link('unit', period.unit)} aria-label={`Back to Unit ${period.unit}`}><ChevronLeft aria-hidden /></a><span className="where-am-i">{title}</span>{menuButton}</div>
          {steps([['learn', 'Learn'], ['code', 'Code'], ['result', 'Result']])}
        </header>
        <main id="main" className={`period-body ${step}`}>{step !== 'learn' && <h1 className="sr">{period.title}</h1>}{step === 'learn' ? learn : step === 'code' ? code : <div className="pad">{result}</div>}</main>
        <footer className="period-bar">
          {step === 'code' && !file.readOnly && <SymbolRow editor={editor} />}
          <div className="row">
            {step === 'learn' && <a className="btn main wide" href={link('period', id, 'code')}>Start coding <ArrowRight aria-hidden /></a>}
            {step === 'code' && <>{!typing && hintButton}{runButton}</>}
            {step === 'result' && (run.active ? runButton : <>{hintButton}<a className={`btn${passedNow ? '' : ' main'}`} href={link('period', id, 'code')}>Back to code</a></>)}
          </div>
        </footer>
        {extras}
      </div>
    );
  }

  const heading = <h1 className="period-title"><span>{title}</span>{period.title}{period.bugHunt && <em className="bug"><Bug aria-hidden /> Bug hunt</em>}</h1>;
  if (screen === 'tablet') {
    return (
      <div className={`period tablet u${period.unit}`}>
        <header className="period-head"><a className="icon" href={link('unit', period.unit)} aria-label={`Back to Unit ${period.unit}`}><ChevronLeft aria-hidden /></a>{heading}{hintButton}{runButton}{menuButton}</header>
        <main id="main" className="two">
          <section className="pane" aria-label="Lesson and code">{steps([['learn', 'Learn'], ['code', 'Code']])}<div className="pane-body">{step === 'learn' ? learn : code}</div></section>
          <section className="pane" aria-label="Result"><h2 className="pane-name">Result</h2><div className="pane-body pad">{result}</div></section>
        </main>
        {extras}
      </div>
    );
  }
  const head = (
    <header className="learn-head">
      <div className="learn-nav">
        <a className="back" href={link('unit', period.unit)}><ArrowLeft aria-hidden /> {title}</a>
        {tool('Copy the link to this period', <LinkIcon aria-hidden />, () => void copyLink())}
        {before && <a className="icon" href={link('period', before.id, 'learn')} aria-label={`Previous period: ${before.title}`} title="Previous period"><ChevronLeft aria-hidden /></a>}
        {next && <a className="icon" href={link('period', next.id, 'learn')} aria-label={`Next period: ${next.title}`} title="Next period"><ChevronRight aria-hidden /></a>}
        {menuButton}
      </div>
      <h1>{period.title}</h1>{period.bugHunt && <em className="bug"><Bug aria-hidden /> Bug hunt</em>}
      <Brief period={period} />
    </header>
  );
  return (
    <div className={`period laptop u${period.unit}${full ? ' full' : ''}`}>
      <Panes learn={<>{head}<Learn period={period} bare /></>} code={code} result={result} />
      {extras}
    </div>
  );
}

function Panes({ learn, code, result }: Record<'learn' | 'code' | 'result', React.ReactNode>) {
  const saved = useStore((s) => s.settings.panes);
  const [sizes, setSizes] = useState(saved);
  const box = useRef<HTMLElement>(null);
  const names = ['Learn', 'Code', 'Result'];
  const limit = (v: number) => Math.max(18, Math.min(64, v));
  const change = (i: 0 | 1, by: number, from = sizes): [number, number] => {
    const n: [number, number] = [...from];
    n[i] = limit(from[i] + by);
    if (i === 0) n[1] = limit(from[1] - (n[0] - from[0]));
    return n[0] + n[1] > 82 ? from : n;
  };
  const drag = (i: 0 | 1) => (e: Drag<HTMLDivElement>) => {
    e.preventDefault();
    const x = e.clientX;
    const from = sizes;
    const width = box.current!.clientWidth;
    let now = from;
    document.body.classList.add('dragging');
    const move = (m: PointerEvent) => { now = change(i, ((m.clientX - x) / width) * 100, from); setSizes(now); };
    const up = () => { removeEventListener('pointermove', move); document.body.classList.remove('dragging'); updateSettings({ panes: now }); };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up, { once: true });
  };
  const bar = (i: 0 | 1) => (
    <div role="separator" aria-orientation="vertical" aria-label={`Width of ${names[i]}`} aria-valuenow={Math.round(sizes[i])} aria-valuemin={18} aria-valuemax={64} tabIndex={0} className="bar" title="Drag to change the width. Double-click to go back." onPointerDown={drag(i)} onDoubleClick={() => { setSizes(PANES); updateSettings({ panes: PANES }); }}
      onKeyDown={(e) => { const by = e.key === 'ArrowLeft' ? -2 : e.key === 'ArrowRight' ? 2 : 0; if (by && !e.altKey) { const n = change(i, by); setSizes(n); updateSettings({ panes: n }); } }} />
  );
  return (
    <main id="main" ref={box} className="panes" style={{ gridTemplateColumns: `minmax(0, ${sizes[0]}fr) 8px minmax(0, ${sizes[1]}fr) 8px minmax(0, ${100 - sizes[0] - sizes[1]}fr)` }}>
      <section className="pane pane-learn" aria-label="Learn"><div className="pane-body">{learn}</div></section>
      {bar(0)}
      <section className="pane pane-code" aria-label="Code"><div className="pane-body">{code}</div></section>
      {bar(1)}
      <section className="pane" aria-label="Result"><h2 className="sr">Result</h2><div className="pane-body pad">{result}</div></section>
    </main>
  );
}

function PeriodMenu({ period, onReset, onLink, onCopy, onDownload, close }: { period: PeriodType; onReset: () => void; onLink: () => void; onCopy: () => void; onDownload: () => void; close: () => void }) {
  const states = useStore((s) => s.periods);
  const size = useStore((s) => s.settings.size);
  const [sure, setSure] = useState(false);
  const act = (f: () => void) => () => { close(); f(); };
  return (
    <div className="menu">
      <ol className="menu-periods">{periodsOf(period.unit).map((p) => (
        <li key={p.id}><a href={link('period', p.id, 'learn')} aria-current={p.id === period.id ? 'page' : undefined} onClick={(e) => { e.preventDefault(); goFromSheet(link('period', p.id, 'learn'), close); }}>{p.order}. {p.short}{markOf(states[p.id]) === 'passed' && ' ✓'}</a></li>
      ))}</ol>
      <div className="row" role="group" aria-label="Text size">
        <span>Text size</span>
        <button type="button" className="btn small" disabled={size <= -1} onClick={() => updateSettings({ size: size - 1 })} aria-label="Smaller text">A-</button>
        <button type="button" className="btn small" disabled={size >= 3} onClick={() => updateSettings({ size: size + 1 })} aria-label="Larger text">A+</button>
      </div>
      <button type="button" className="menu-item" onClick={act(onLink)}>Copy the link to this period</button>
      <button type="button" className="menu-item" onClick={act(onCopy)}><FileText aria-hidden /> Copy code for your PC</button>
      <button type="button" className="menu-item" onClick={act(onDownload)}><Download aria-hidden /> Download the files (.zip)</button>
      {sure ? <div className="row"><span>Your changes in this period will be lost.</span><button type="button" className="btn small stop" onClick={act(onReset)}>Reset code</button><button type="button" className="link" onClick={() => setSure(false)}>Keep it</button></div>
        : <button type="button" className="menu-item" onClick={() => setSure(true)}>Reset the code to the start</button>}
      <a className="menu-item" href={link('help')} onClick={(e) => { e.preventDefault(); goFromSheet(link('help'), close); }}>Help</a>
    </div>
  );
}

const Brief = ({ period }: { period: PeriodType }) => <section className="brief"><h2><Megaphone aria-hidden /> From the fest committee</h2><p>{period.brief}</p></section>;

/** bare: the title and the message stand above, in the head of the pane. */
function Learn({ period, bare }: { period: PeriodType; bare?: boolean }) {
  const screen = useScreen();
  return (
    <article className="learn">
      {screen === 'phone' && <h1>{period.title}{period.bugHunt && <em className="bug"><Bug aria-hidden /> Bug hunt</em>}</h1>}
      {!bare && <Brief period={period} />}
      <section>
        <h2>Lesson</h2>
        <Prose text={period.lesson.paragraphs.join('\n\n')} />
        {period.lesson.diagram && <Diagram spec={period.lesson.diagram} />}
        <h3>Example</h3>
        <Code code={period.lesson.example} />
        {period.lesson.exampleOutput && period.lesson.exampleOutput !== '-' && <><p className="prints">This prints:</p><pre className="output small">{period.lesson.exampleOutput}</pre></>}
      </section>
      {period.legacyNote && <aside className="legacy"><strong>For the exam. Not used in new projects.</strong> {period.legacyNote}</aside>}
      {period.helperNote && <aside className="helper"><strong>{MODE_NOTE[period.mode]}.</strong> {period.helperNote}</aside>}
      <Predict period={period} />
    </article>
  );
}

function Predict({ period }: { period: PeriodType }) {
  const chosen = usePeriodState(period.id).predict;
  const { options, code } = period.predict;
  // The order looks random, but it is the same at each visit.
  const order = useMemo(() => { const k = (period.unit * 3 + period.order) % options.length; return options.map((_, i) => (i + k) % options.length); }, [options, period]);
  const done = chosen !== undefined;
  return (
    <section className="predict">
      <h2>What will this print?</h2>
      <p>Think first. Then choose.</p>
      <Code code={code} />
      <ul className="choices">{order.map((i) => {
        const o = options[i]!;
        const mark = done ? (o.correct ? 'right' : i === chosen ? 'wrong' : 'other') : '';
        return (
          <li key={i} className={mark}>
            <button type="button" aria-pressed={i === chosen} onClick={() => updatePeriod(period.id, { predict: i })}>{o.text}{done && o.correct && <b> ✓ Right answer</b>}{mark === 'wrong' && <b> ✗ Your answer</b>}</button>
            {done && <p>{o.why}</p>}
          </li>
        );
      })}</ul>
      <p role="status" className="sr">{done ? (options[chosen]?.correct ? 'Right.' : 'Not right. Read the explanations.') : ''}</p>
    </section>
  );
}

function Exam({ period, projector }: { period: PeriodType; projector: boolean }) {
  return (
    <>
      <section className="exam-card">
        <h3>For the exam</h3>
        <p><Rich text={period.exam.definition} /></p>
        <details open={projector ? false : undefined}><summary>{period.exam.question}</summary><Prose text={period.exam.answer} /></details>
      </section>
      {period.pcLabSheet && <details className="lab-sheet"><summary>Lab sheet: do this on a real PC</summary><Prose text={period.pcLabSheet} /></details>}
    </>
  );
}

/** True while the on-screen keyboard covers a big part of the page. */
function useKeyboardOpen(on: boolean): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!on) { setOpen(false); return; }
    const view = window.visualViewport;
    let tallest = Math.max(innerHeight, view?.height ?? 0);
    const look = () => {
      const height = view?.height ?? innerHeight;
      tallest = Math.max(tallest, height);
      document.documentElement.style.setProperty('--view', `${height}px`);
      const typing = !!document.activeElement?.closest('.cm-editor');
      setOpen(typing && (height < tallest * 0.78 || height < 460));
      if (typing && view && view.offsetTop > 0) scrollTo(0, 0);
    };
    const soon = () => setTimeout(look, 50);
    look();
    view?.addEventListener('resize', look);
    document.addEventListener('focusin', soon);
    document.addEventListener('focusout', soon);
    return () => { view?.removeEventListener('resize', look); document.removeEventListener('focusin', soon); document.removeEventListener('focusout', soon); document.documentElement.style.removeProperty('--view'); };
  }, [on]);
  return open;
}
