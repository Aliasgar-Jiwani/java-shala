import { useSyncExternalStore } from 'react';
import { PERIODS } from './content';
import type { Step } from './types';

/* All progress lives in one key. Other sites of the same teacher share this origin,
   so nothing here may ever call localStorage.clear(). */
export const KEY = 'javashala:v1';

export type PeriodState = {
  step?: Step; code?: Record<string, string>; file?: string; predict?: number; started?: boolean; passed?: string;
  hints?: number; solution?: boolean; runs?: number; fails?: number; checks?: Record<string, boolean>;
};
export type Settings = { theme: 'auto' | 'light' | 'dark'; size: number; projector: boolean; panes: [number, number]; wrap: boolean; signs: boolean };
export type State = {
  version: 1;
  periods: Record<string, PeriodState>;
  quiz: Record<string, { best: number; of: number; tries: number }>;
  games: Record<string, { level: number; mistakes: number }>;
  notebook: { files: { name: string; text: string }[]; open: string; stdin: string } | null;
  project: Record<string, boolean>;
  student: { name: string; roll: string; section: string };
  settings: Settings;
  last?: { id: string; step: Step };
  recent: string[];
  unit?: number;
};

/** Learn and Code in percent. The rest is for Result. */
export const PANES: [number, number] = [28, 43];
export const EMPTY: State = {
  version: 1, periods: {}, quiz: {}, games: {}, notebook: null, project: {},
  student: { name: '', roll: '', section: '' },
  settings: { theme: 'auto', size: 0, projector: false, panes: PANES, wrap: true, signs: false }, recent: [],
};

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
/** Accepts saved or restored data only if it has the right shape. */
export function repair(raw: unknown): State | null {
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.periods)) return null;
  const s = raw as unknown as State;
  const settings = { ...EMPTY.settings, ...(isObject(s.settings) ? s.settings : {}) };
  // [30, 36] was the first default. Whoever never moved the bars gets the wider code window.
  if (String(settings.panes) === '30,36') settings.panes = PANES;
  return {
    ...EMPTY, ...s,
    quiz: isObject(s.quiz) ? s.quiz : {}, games: isObject(s.games) ? s.games : {}, project: isObject(s.project) ? s.project : {},
    student: { ...EMPTY.student, ...(isObject(s.student) ? s.student : {}) },
    settings,
    recent: Array.isArray(s.recent) ? s.recent.filter((r) => typeof r === 'string') : [],
  };
}
function readSaved(): State {
  try { return repair(JSON.parse(localStorage.getItem(KEY) || 'null')) ?? EMPTY; } catch { return EMPTY; }
}

let state = readSaved();
let timer: ReturnType<typeof setTimeout> | undefined;
export let storageWorks = true;
const listeners = new Set<() => void>();

function write() {
  clearTimeout(timer);
  timer = undefined;
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageWorks = true; } catch { storageWorks = false; }
}
export const getState = () => state;
export function update(change: (s: State) => Partial<State>) {
  state = { ...state, ...change(state) };
  timer ??= setTimeout(write, 250);
  listeners.forEach((l) => l());
}
export function replaceAll(next: State) {
  state = next;
  write();
  listeners.forEach((l) => l());
}
export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => pick(state));
}
if (typeof addEventListener === 'function') {
  addEventListener('pagehide', () => timer && write());
  addEventListener('visibilitychange', () => { if (document.hidden && timer) write(); });
  addEventListener('storage', (e) => { if (e.key === KEY && e.newValue && !timer) { state = readSaved(); listeners.forEach((l) => l()); } });
}

const NONE: PeriodState = {};
export const usePeriodState = (id: string) => useStore((s) => s.periods[id] ?? NONE);
export function updatePeriod(id: string, change: Partial<PeriodState> | ((p: PeriodState) => Partial<PeriodState>)) {
  update((s) => {
    const old = s.periods[id] ?? {};
    return { periods: { ...s.periods, [id]: { ...old, ...(typeof change === 'function' ? change(old) : change) } } };
  });
}
export const updateSettings = (change: Partial<Settings>) => update((s) => ({ settings: { ...s.settings, ...change } }));

export type Mark = 'new' | 'started' | 'passed';
export const markOf = (p: PeriodState | undefined): Mark => (p?.passed ? 'passed' : p?.started ? 'started' : 'new');
/** The period to continue: the last one if it is unfinished, or the first one after it that is not passed. */
export function nextUp(s: State): { id: string; step: Step; fresh: boolean } {
  const last = s.last;
  if (last && !s.periods[last.id]?.passed) return { id: last.id, step: last.step, fresh: false };
  const from = last ? PERIODS.findIndex((p) => p.id === last.id) + 1 : 0;
  const next = [...PERIODS.slice(from), ...PERIODS].find((p) => !s.periods[p.id]?.passed) ?? PERIODS[0]!;
  return { id: next.id, step: s.periods[next.id]?.step ?? 'learn', fresh: !last };
}
