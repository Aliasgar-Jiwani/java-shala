import { expect, test } from 'vitest';
import { isLost, review, saveWin } from './score';
const m = { what: 'a', why: 'b' };
test('three mistakes end a level only in games with lives', () => { expect(isLost([m, m], true)).toBe(false); expect(isLost([m, m, m], true)).toBe(true); expect(isLost([m, m, m], false)).toBe(false); });
test('the best level stays', () => { expect(saveWin(undefined, 0, 2)).toEqual({ level: 1, mistakes: 2 }); expect(saveWin({ level: 4, mistakes: 1 }, 1, 1)).toEqual({ level: 4, mistakes: 2 }); });
test('the review counts equal mistakes', () => expect(review([m, m, { what: 'c', why: '' }])).toEqual([{ ...m, times: 2 }, { what: 'c', why: '', times: 1 }]));
