import { expect, test } from 'vitest';
import { advice, arrange, build, judge, start, type Level, type Setup } from './engine';
import data from './levels.json';
const levels = data as Level[];
const p = (id: string, w = 50, h = 20) => ({ id, label: id, w, h });
const set = (s: Partial<Setup>): Setup => ({ manager: 'FlowLayout', rows: 1, cols: 1, regions: {}, ...s });
test('FlowLayout keeps sizes, centres the row and starts a new one', () => {
  expect(arrange([p('a'), p('b')], set({}), 205, 100)).toEqual({ a: { x: 50, y: 5, w: 50, h: 20 }, b: { x: 105, y: 5, w: 50, h: 20 } });
  expect(arrange([p('a'), p('b')], set({}), 80, 100).b).toMatchObject({ y: 30 });
});
test('GridLayout makes equal cells, and rows win over columns', () => { const r = arrange([p('a'), p('b'), p('c'), p('d')], set({ manager: 'GridLayout', rows: 2, cols: 9 }), 100, 60); expect(r.d).toEqual({ x: 50, y: 30, w: 50, h: 30 }); });
test('BorderLayout gives CENTER the rest', () => { const r = arrange([p('n'), p('w'), p('c')], set({ manager: 'BorderLayout', regions: { n: 'NORTH', w: 'WEST', c: 'CENTER' } }), 200, 100); expect(r.c).toEqual({ x: 50, y: 20, w: 150, h: 80 }); expect(r.n!.w).toBe(200); });
test('two parts in one region: only the last one is visible', () => { const r = arrange([p('a'), p('b')], set({ manager: 'BorderLayout' }), 100, 100); expect(Object.keys(r)).toEqual(['b']); });
test('every level is won by its answer and not by the start', () => {
  expect(levels.length).toBeGreaterThanOrEqual(5);
  for (const l of levels) {
    expect(judge(l, l.answer.window, l.answer.panel), l.title).toEqual({ small: true, big: true });
    expect(judge(l, start(l.choices), l.panel && start(l.choices)).small, l.title).toBe(false);
    expect(advice(l, start(l.choices), l.panel && start(l.choices))).not.toBe('');
  }
});
test('an inner panel moves with its region', () => { const l = levels[4]!; const r = build(l, l.answer.window, l.answer.panel, 260, 190); expect(r.c!.y).toBe(30); expect(r.f!.x).toBe(130); });
