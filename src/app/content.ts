import { useEffect, useState } from 'react';
import index from '../content/index.json';
import type { Comparison, Exam, Period, PeriodLink } from './types';

export const UNITS = index.units;
export const PERIODS = index.periods as PeriodLink[];
export const GAMES = [
  { id: 'memory', unit: 1, title: 'Memory View', about: 'Follow references to objects on the heap. Then mark what garbage collection may remove.' },
  { id: 'lastseat', unit: 2, title: 'Last Seat', about: 'You are the thread scheduler. Cause a double booking, and then prevent it.' },
  { id: 'packet', unit: 3, title: 'Packet Trip', about: 'Deliver booking messages on a bad network with TCP or UDP.' },
  { id: 'layout', unit: 4, title: 'Layout Match', about: 'Rebuild a window with layout managers. Then change its size to test it.' },
  { id: 'request', unit: 5, title: 'Request Journey', about: 'Guide a browser request through a servlet, and find where it broke.' },
];

export const unitOf = (n: number) => UNITS[n - 1]!;
export const periodLink = (id: string) => PERIODS.find((p) => p.id === id);
export const periodsOf = (unit: number) => PERIODS.filter((p) => p.unit === unit);
export function neighbour(id: string, step: 1 | -1) {
  return PERIODS[PERIODS.findIndex((p) => p.id === id) + step];
}

const cache = new Map<string, Promise<unknown>>();
export function load<T>(name: string): Promise<T> {
  let found = cache.get(name);
  if (!found) {
    found = fetch(`./content/${name}.json`).then((r) => {
      if (!r.ok) throw new Error(`content/${name}.json: ${r.status}`);
      return r.json();
    });
    found.catch(() => cache.delete(name));
    cache.set(name, found);
  }
  return found as Promise<T>;
}
export const loadPeriods = (unit: number) => load<Period[]>(`unit-${unit}`);

export type Loaded<T> = { data?: T; failed?: boolean; retry: () => void };
export function useContent<T>(name: string): Loaded<T> {
  const [state, setState] = useState<{ name: string; data?: T; failed?: boolean }>({ name });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let on = true;
    load<T>(name).then((data) => on && setState({ name, data }), () => on && setState({ name, failed: true }));
    return () => { on = false; };
  }, [name, tries]);
  const now = state.name === name ? state : { name };
  return { data: now.data, failed: now.failed, retry: () => { setState({ name }); setTries((n) => n + 1); } };
}
export type { Comparison, Exam, Period };
