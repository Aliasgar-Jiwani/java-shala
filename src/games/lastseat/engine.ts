/** Last Seat: the player is the thread scheduler. Every order of steps can be tested. */
export type Do = 'check' | 'sell' | 'print' | 'read' | 'write' | `lock ${string}` | `unlock ${string}`;
export type Step = { text: string; do: Do };
export type Thread = { name: string; steps: Step[] };
export type Level = {
  title: string; intro: string; seats: number; threads: Thread[];
  /** double: sell a seat twice. protect: choose the synchronized lines. deadlock: make both wait. order: choose a lock order without deadlock. */
  goal: 'double' | 'protect' | 'deadlock' | 'order'; tip: string;
};
export type State = { seats: number; at: number[]; saw: (boolean | null)[]; copy: number[]; locks: Record<string, number>; sold: number };

export const begin = (l: Level): State => ({ seats: l.seats, at: l.threads.map(() => 0), saw: l.threads.map(() => null), copy: l.threads.map(() => 0), locks: {}, sold: 0 });
export const current = (l: Level, s: State, t: number): Step | undefined => l.threads[t]!.steps[s.at[t]!];
export const finished = (l: Level, s: State, t: number) => !current(l, s, t);
/** A thread waits if its next step needs a lock that another thread holds. */
export function waits(l: Level, s: State, t: number): boolean {
  const c = current(l, s, t);
  if (!c?.do.startsWith('lock')) return false;
  const holder = s.locks[c.do.slice(5)];
  return holder !== undefined && holder !== t;
}
export const canMove = (l: Level, s: State, t: number) => !finished(l, s, t) && !waits(l, s, t);
export function move(l: Level, s: State, t: number): State {
  if (!canMove(l, s, t)) return s;
  const n: State = { ...s, at: [...s.at], saw: [...s.saw], copy: [...s.copy], locks: { ...s.locks } };
  const { do: what } = current(l, s, t)!;
  n.at[t]!++;
  if (what.startsWith('lock')) n.locks[what.slice(5)] = t;
  else if (what.startsWith('unlock')) delete n.locks[what.slice(7)];
  else if (what === 'check') { n.saw[t] = s.seats > 0; if (!n.saw[t]) skip(l, n, t); }
  else if (what === 'sell') { n.seats--; n.sold++; }
  else if (what === 'read') n.copy[t] = s.seats;
  else if (what === 'write') { n.seats = s.copy[t]! - 1; n.sold++; }
  return n;
}
/** "House full": the thread jumps over the sale, but it still gives its locks back. */
function skip(l: Level, s: State, t: number) {
  const { steps } = l.threads[t]!;
  while (s.at[t]! < steps.length && !steps[s.at[t]!]!.do.startsWith('unlock')) s.at[t]!++;
}
export const oversold = (l: Level, s: State) => s.sold > l.seats || s.seats < 0 || s.seats !== l.seats - s.sold;
export const deadlocked = (l: Level, s: State) => l.threads.some((_, t) => !finished(l, s, t)) && l.threads.every((_, t) => finished(l, s, t) || waits(l, s, t));
export const allDone = (l: Level, s: State) => l.threads.every((_, t) => finished(l, s, t));

/** Tries every possible order. Returns an order that ends badly, or null if the program is safe. */
export function badOrder(l: Level): number[] | null {
  const seen = new Set<string>();
  const stack: { s: State; path: number[] }[] = [{ s: begin(l), path: [] }];
  while (stack.length) {
    const { s, path } = stack.pop()!;
    const key = JSON.stringify(s);
    if (seen.has(key)) continue;
    seen.add(key);
    if (deadlocked(l, s) || (allDone(l, s) && oversold(l, s))) return path;
    l.threads.forEach((_, t) => { if (canMove(l, s, t)) stack.push({ s: move(l, s, t), path: [...path, t] }); });
  }
  return null;
}
/** Puts "synchronized (counter) { }" around the lines from..to (both included) in every thread. */
export function protect(l: Level, from: number, to: number): Level {
  return { ...l, threads: l.threads.map((t) => ({ ...t, steps: [...t.steps.slice(0, from), { text: 'synchronized (counter) {', do: 'lock counter' as Do }, ...t.steps.slice(from, to + 1), { text: '}', do: 'unlock counter' as Do }, ...t.steps.slice(to + 1)] })) };
}
/** Swaps the two lock steps of the last thread. */
export function swapLocks(l: Level): Level {
  return { ...l, threads: l.threads.map((t, i) => { if (i !== l.threads.length - 1) return t; const steps = [...t.steps]; [steps[0], steps[1]] = [steps[1]!, steps[0]!]; return { ...t, steps }; }) };
}
