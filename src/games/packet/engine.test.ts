import { expect, test } from 'vitest';
import { complete, deliver, missing, right, type Level } from './engine';
import data from './levels.json';
const levels = data as Level[];
const m = { text: '', need: 'all', packets: 4, lost: [2], limit: 100, why: '' } as const;
test('TCP repeats lost packets and is slower', () => { const t = deliver({ ...m, lost: [2] }, 'TCP', 40), u = deliver({ ...m, lost: [2] }, 'UDP', 40); expect(t.arrived).toEqual([1, 2, 3, 4]); expect(u.arrived).toEqual([1, 3, 4]); expect(t.time).toBeGreaterThan(u.time); expect(t.ok && !u.ok).toBe(true); });
test('UDP may change the order', () => expect(deliver({ ...m, lost: [], swapped: true }, 'UDP', 40)).toMatchObject({ arrived: [1, 2, 4, 3], ok: false }));
test('fresh data needs speed', () => { const live = { ...m, need: 'fresh', packets: 10, lost: [4], limit: 150 } as const; expect(deliver({ ...live, lost: [4] }, 'UDP', 40).ok).toBe(true); expect(deliver({ ...live, lost: [4] }, 'TCP', 40).ok).toBe(false); });
test('too many lost packets are too many', () => expect(deliver({ ...m, need: 'fresh', lost: [1, 2], limit: 999 }, 'UDP', 40).ok).toBe(false));
test('exactly one protocol is right in every mission', () => { for (const l of levels) if (l.kind === 'choose') for (const x of l.missions) { const both = [deliver(x, 'TCP', l.trip).ok, deliver(x, 'UDP', l.trip).ok]; expect(both.filter(Boolean), x.text).toHaveLength(1); expect(right(x, l.trip)).toBe(x.need === 'all' ? 'TCP' : 'UDP'); } });
test('steps need the steps before them, but free steps may change places', () => {
  const udp = levels[4] as Extract<Level, { kind: 'order' }>;
  expect(missing(udp, ['socket'], 'receive')).toEqual(['packet']);
  expect(complete(udp, ['packet', 'socket', 'receive', 'close', 'text'])).toBe(true);
  expect(complete(udp, ['receive', 'socket', 'packet', 'text', 'close'])).toBe(false);
});
test('there are enough levels', () => expect(levels.length).toBeGreaterThanOrEqual(5));
