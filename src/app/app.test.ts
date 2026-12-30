// @vitest-environment node
import { expect, test } from 'vitest';
import { find } from '../components/Search';
import { mainOf } from '../pages/Notebook';
import { advice } from '../pages/Report';
import { EMPTY, nextUp, repair } from './store';

test('a damaged or foreign backup is refused', () => { for (const x of [null, 5, [], {}, { version: 2, periods: {} }, { version: 1 }]) expect(repair(x)).toBeNull(); });
test('an old backup without new fields still works', () => { const s = repair({ version: 1, periods: { '1-1': { passed: 'x' } }, settings: { theme: 'dark' } })!; expect(s.settings.theme).toBe('dark'); expect(s.settings.panes).toEqual(EMPTY.settings.panes); expect(s.recent).toEqual([]); });
test('Continue opens the unfinished period and its step', () => {
  expect(nextUp(EMPTY)).toEqual({ id: '1-1', step: 'learn', fresh: true });
  expect(nextUp({ ...EMPTY, last: { id: '3-2', step: 'code' } })).toMatchObject({ id: '3-2', step: 'code' });
  expect(nextUp({ ...EMPTY, last: { id: '3-2', step: 'result' }, periods: { '3-2': { passed: 'x' } } })).toMatchObject({ id: '3-3' });
  expect(nextUp({ ...EMPTY, last: { id: '5-8', step: 'result' }, periods: { '5-8': { passed: 'x' } } }).id).toBe('1-1');
});
test('search finds the period first', () => { expect(find('deadlock')[0]!.to).toBe('#/period/2-8/learn'); expect(find('JTable')[0]!.to).toBe('#/period/4-6/learn'); expect(find('cannot find symbol')[0]!.to).toContain('#/help/errors/'); expect(find('2.7')[0]!.to).toBe('#/period/2-7/learn'); expect(find('zzz')).toEqual([]); });
test('the class with main starts the program', () => {
  expect(mainOf([{ name: 'A.java', text: 'class A {}' }, { name: 'B.java', text: 'package x.y;\nclass Help {}\npublic class B { public static void main(String[] a) {} }' }])).toBe('x.y.B');
  expect(mainOf([{ name: 'A.java', text: '// static void main(\nclass A {}' }])).toBeNull();
  expect(mainOf([{ name: 'Hi.java', text: 'public class Hi extends Applet { }' }])).toBe('Hi');
});
test('the report gives one next step', () => { expect(advice(EMPTY).to).toBe('#/period/1-1/learn'); expect(advice({ ...EMPTY, periods: { '1-1': { passed: 'x' } }, quiz: { 1: { best: 3, of: 10, tries: 1 } } }).to).toBe('#/exam/1'); });
