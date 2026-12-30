import { expect, test } from 'vitest';
import { after, compareMarks, empty, garbage, read, step, type Level } from './engine';
import data from './levels.json';
const levels = data as Level[];
test('an assignment copies the reference', () => {
  const m = after(levels[1]!, 4);
  expect(read(m, 'b')).toBe('Aarti');
  expect(read(m, 'a')).toBeNull();
  expect(garbage(m)).toEqual(['Rahul']);
});
test('a chain keeps objects alive, and a skipped one is garbage', () => {
  expect(garbage(after(levels[4]!, 3))).toEqual([]);
  expect(garbage(after(levels[4]!, 5))).toEqual(['A', 'B']);
});
test('an island of two objects is garbage', () => expect(garbage(after(levels[5]!, 7))).toEqual(['Asha', 'Ravi']));
test('using null throws', () => expect(() => step(empty, { do: 'copy', to: 'x.y', from: 'x' })).toThrow('NullPointerException'));
test('marks are compared', () => {
  const m = after(levels[3]!, 4);
  expect(compareMarks(m, ['Booking 1'])).toEqual({ forgot: [], wrong: [] });
  expect(compareMarks(m, ['Zoya'])).toEqual({ forgot: ['Booking 1'], wrong: ['Zoya'] });
});
test('a scope that ends removes its variables', () => {
  const m = step(step(empty, { do: 'new', to: 'a', object: 'X' }), { do: 'end', names: ['a'] });
  expect(garbage(m)).toEqual(['X']);
});
test('every level can be played to the end and asks something', () => { expect(levels.length).toBeGreaterThanOrEqual(5); for (const l of levels) { after(l, l.lines.length); expect(l.lines.some((x) => x.ask)).toBe(true); } });
