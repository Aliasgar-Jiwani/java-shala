/**
 * Our own Java server (the folder "server"). It has a screen and the database, so it runs the programs that Compiler
 * Explorer cannot run. One WebSocket is one run: Java works there as long as the window is open, sends pictures of
 * the window, and gets the student's clicks and keys. On a host without this server, such as GitHub Pages alone,
 * these programs run in the browser as before.
 */
import { messages, type Message } from './server';

/** To use a server at another address, build the site with VITE_JAVA_SERVER=https://name.vercel.app/api/java */
const BASE: string = import.meta.env?.VITE_JAVA_SERVER || './api/java';
const address = (path: string) => new URL(`${BASE.replace(/\/$/, '')}/${path}`, location.href);
const TRIES = 4;
/** Vercel starts the server when it is needed, and that can take some seconds. */
const WAKE_UP = 25000;

let known: Promise<boolean> | undefined;
/** Does this site have a Java server of its own? Asking also wakes it up. */
export function hasOwnServer(): Promise<boolean> {
  return (known ??= fetch(address('status'), { cache: 'no-store', signal: AbortSignal.timeout(WAKE_UP) })
    .then(async (r) => { try { return ((await r.json()) as { java?: number }).java === 8; } catch { return false; } })
    // No answer at all: ask again the next time.
    .catch(() => { known = undefined; return false; }));
}

export type Live = { send: (message: object) => void; close: () => void };
type Events = {
  hear: (m: Message) => void;
  /** The student waits for a place. The number is the place in the queue, or 0 if it is not known. */
  busy: (place: number) => void;
  /** end: Java is done. refused: it never began. lost: the connection broke. */
  ended: (how: 'end' | 'refused' | 'lost') => void;
};

export function runLive(job: { nonce: string; main: string; files: { name: string; text: string }[]; stdin?: string }, on: Events): Live {
  let socket: WebSocket | undefined;
  let closed = false;
  let text = '';
  let heard = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const connect = (tries: number) => {
    let open = false;
    const url = address('run');
    url.protocol = url.protocol.replace('http', 'ws');
    const s = socket = new WebSocket(url);
    timer = setTimeout(() => s.close(), WAKE_UP);
    s.onopen = () => { open = true; clearTimeout(timer); s.send(JSON.stringify(job)); };
    s.onmessage = (e) => {
      text += e.data;
      const end = text.lastIndexOf(']]');
      if (end < 0) return;
      const ready = text.slice(0, end + 2);
      text = text.slice(end + 2);
      for (const m of messages(ready, job.nonce)) {
        if (m.type === 'wait') on.busy(Number(m.place)); else { heard = true; on.hear(m); }
      }
    };
    s.onclose = (e) => {
      clearTimeout(timer);
      if (closed) return;
      if (open) { closed = true; on.ended(e.code === 1000 ? 'end' : heard ? 'lost' : 'refused'); return; }
      if (tries >= TRIES) { closed = true; on.ended('refused'); return; }
      on.busy(0);
      timer = setTimeout(() => connect(tries + 1), 1000 + Math.random() * 1500);
    };
  };
  connect(1);
  return {
    send: (message) => { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message)); },
    close: () => { closed = true; clearTimeout(timer); socket?.close(); },
  };
}

/** Keys that are not letters, as java.awt.event.KeyEvent numbers them. */
const CODES: Record<string, number> = {
  Enter: 10, Backspace: 8, Tab: 9, Escape: 27, Delete: 127, PageUp: 33, PageDown: 34, End: 35, Home: 36,
  ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, F1: 112, F2: 113, F3: 114, F4: 115, F10: 121,
};
type Key = { key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean };
/** What to send for a key, or nothing if the browser should keep it. */
export function keyMessage(e: Key): object | undefined {
  const modifiers = (e.shiftKey ? 65 : 0) + (e.ctrlKey ? 130 : 0) + (e.altKey ? 520 : 0);
  if (e.metaKey) return undefined;
  if ([...e.key].length === 1) {
    if (!e.ctrlKey) return { do: 'type', text: e.key };
    return /^[acvxz]$/i.test(e.key) ? { do: 'key', code: e.key.toUpperCase().charCodeAt(0), modifiers } : undefined;
  }
  return CODES[e.key] ? { do: 'key', code: CODES[e.key], modifiers } : undefined;
}
