import { expect, test } from 'vitest';
import { allDone, badOrder, begin, canMove, deadlocked, move, oversold, protect, swapLocks, waits, type Level } from './engine';
import data from './levels.json';
const levels = data as Level[];
const play = (l: Level, order: number[]) => order.reduce((s, t) => move(l, s, t), begin(l));

test('one after the other sells once', () => { const l = levels[0]!; const s = play(l, [0, 0, 0, 1]); expect(allDone(l, s)).toBe(true); expect(s.sold).toBe(1); expect(oversold(l, s)).toBe(false); });
test('both check first: sold twice', () => { const l = levels[0]!; const s = play(l, [0, 1, 0, 1]); expect(s.seats).toBe(-1); expect(oversold(l, s)).toBe(true); });
test('a lost update makes the count wrong', () => { const l = levels[1]!; const s = play(l, [0, 1, 0, 1]); expect(s.seats).toBe(4); expect(oversold(l, s)).toBe(true); });
test('synchronized around check and sale is safe, less is not', () => {
  const l = levels[2]!;
  expect(badOrder(protect(l, 1, 2))).toBeNull();
  expect(badOrder(protect(l, 0, 3))).toBeNull();
  expect(badOrder(protect(l, 2, 2))).not.toBeNull();
  expect(badOrder(protect(l, 1, 1))).not.toBeNull();
});
test('a thread waits for a lock, and gets it after the release', () => {
  const l = protect(levels[2]!, 1, 2);
  let s = play(l, [0, 1, 0]);
  expect(waits(l, s, 1)).toBe(true);
  expect(move(l, s, 1)).toBe(s);
  s = [0, 0, 0].reduce((x, t) => move(l, x, t), s);
  expect(canMove(l, s, 1)).toBe(true);
});
test('a full house still releases the lock', () => { const l = protect(levels[2]!, 1, 2); const s = play(l, [0, 0, 0, 0, 0, 1, 1, 1, 1]); expect(s.locks).toEqual({}); expect(s.sold).toBe(1); });
test('deadlock happens, and the same order prevents it', () => {
  const l = levels[4]!;
  expect(deadlocked(l, play(l, [0, 1]))).toBe(true);
  expect(badOrder(levels[5]!)).not.toBeNull();
  expect(badOrder(swapLocks(levels[5]!))).toBeNull();
});
test('every level can be won', () => { expect(levels.length).toBeGreaterThanOrEqual(5); for (const l of levels) expect(badOrder(l)).not.toBeNull(); });
