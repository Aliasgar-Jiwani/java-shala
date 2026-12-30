import { expect, test } from 'vitest';
import { keyMessage } from './live';

const key = (k: string, more = {}) => keyMessage({ key: k, ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, ...more });
test('letters are typed, also in other scripts, and special keys get the numbers of Java', () => {
  expect(key('a')).toEqual({ do: 'type', text: 'a' });
  expect(key('@', { shiftKey: true })).toEqual({ do: 'type', text: '@' });
  expect(key('न')).toEqual({ do: 'type', text: 'न' });
  expect(key('Enter')).toEqual({ do: 'key', code: 10, modifiers: 0 });
  expect(key('v', { ctrlKey: true })).toEqual({ do: 'key', code: 86, modifiers: 130 });
});
test('the browser keeps its own keys', () => {
  expect(key('r', { ctrlKey: true })).toBeUndefined();
  expect(key('F5')).toBeUndefined();
  expect(key('Shift')).toBeUndefined();
  expect(key('c', { metaKey: true })).toBeUndefined();
});
