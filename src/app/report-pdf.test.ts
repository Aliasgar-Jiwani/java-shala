import { jsPDF } from 'jspdf';
import { expect, test } from 'vitest';
import { PERIODS } from './content';
import { drawReport, latin, reportName } from './report-pdf';
import { EMPTY, type PeriodState, type State } from './store';

const now = new Date('2026-12-30T12:49:00');
const make = (s: State) => {
  const d = new jsPDF({ unit: 'mm', format: 'a4' });
  drawReport(d, s, now);
  return { pages: d.getNumberOfPages(), raw: d.output() };
};
const student = { name: 'Aliasgar Jiwani', roll: '77', section: 'A' };

test('a new student gets a report with all 40 periods', () => {
  const { pages, raw } = make({ ...EMPTY, student: { ...student, section: '' } });
  expect(pages).toBe(2);
  for (const p of PERIODS) expect(raw).toContain(`(${p.id.replace('-', '.')}) Tj`);
  expect(raw).toContain('(0 / 40) Tj');
  expect(raw).toContain('(Faculty Signature) Tj');
});
test('passed, started and solved periods are counted', () => {
  const periods: Record<string, PeriodState> = {};
  PERIODS.forEach((p, i) => { if (i < 19) periods[p.id] = { started: true, passed: '2026-12-28T10:00:00Z', hints: i % 4, solution: i % 6 === 5 }; else if (i < 22) periods[p.id] = { started: true, hints: 1 }; });
  const { pages, raw } = make({ ...EMPTY, student, periods, quiz: { 1: { best: 8, of: 10, tries: 2 }, 2: { best: 6, of: 10, tries: 1 } } });
  expect(pages).toBe(2);
  expect(raw).toContain('(19 / 40) Tj');
  expect(raw).toContain('(28 Dec 2026) Tj');
  expect(raw).toContain('(In Progress) Tj');
  expect(raw).toContain('(Hints opened: 30   |   Solutions viewed: 3) Tj');
});
test('a long name, a name in another script and a damaged date do not break the report', () => {
  const periods = Object.fromEntries(PERIODS.map((p) => [p.id, { passed: 'x', hints: 3, solution: true }]));
  expect(make({ ...EMPTY, periods, student: { name: 'Wolfeschlegelsteinhausenbergerdorff Venkatanarasimharajuvaripeta Subramaniam', roll: 'MCA-2026-000123456', section: 'Z' } }).pages).toBe(2);
  expect(latin('नेहा')).toBe('');
  expect(latin('José – O’Neil')).toBe("Jose - O'Neil");
  expect(reportName({ ...EMPTY, student: { ...student, name: 'नेहा', roll: '' } })).toBe('JavaShala-Report-student.pdf');
  expect(reportName({ ...EMPTY, student })).toBe('JavaShala-Report-77.pdf');
});
