import { expect, test } from 'vitest';
import { journey, plan, type Level } from './engine';
import data from './levels.json';
const levels = data as unknown as Level[];
const right = (s: { options: string[]; answer: number }) => s.options[s.answer];
test('init runs only for the first request', () => { const [a, b] = plan(levels[0]!); expect(right(a!.stops[1]!)).toContain('init()'); expect(right(b!.stops[1]!)).toBe('service() only'); });
test('a field with another name gives null', () => { const [a] = plan(levels[1]!); expect(a!.stops.filter((s) => s.place === 'Parameters').map(right)).toEqual(['Aarti', 'null']); });
test('no mapping gives 404, and nothing more happens', () => { const [a, b] = plan(levels[2]!); expect(a!.status).toBe(404); expect(a!.stops).toHaveLength(1); expect(b!.status).toBe(200); });
test('a missing doGet gives 405', () => { const p = plan(levels[5]!); expect(p.map((x) => x.status)).toEqual([200, 405, 200]); });
test('cookies and sessions are kept for the next request', () => {
  const home = plan(levels[3]!); expect(home[1]!.request.cookies.student).toBe('Zoya'); expect(home[1]!.stops.find((s) => s.place === 'Cookies')!.answer).toBe(0);
  const cart = plan(levels[4]!); expect(cart.map((x) => x.stops.find((s) => s.place === 'Session')!.answer)).toEqual([1, 0]);
});
test('an unknown session id gets a new session', () => { const l = levels[5]!; const j = journey(l.server, l.requests[0]!); expect(j.cookies.JSESSIONID).toBe('S1'); });
test('every question has one valid answer and different options', () => { expect(levels.length).toBeGreaterThanOrEqual(5); for (const l of levels) for (const r of plan(l)) for (const s of r.stops) { expect(s.options[s.answer], `${l.title}: ${s.question}`).toBeDefined(); expect(new Set(s.options).size).toBe(s.options.length); expect(s.options.length).toBeGreaterThan(1); } });
