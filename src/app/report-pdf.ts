/**
 * The Report Card as a PDF, in the same layout as the FlaskPath report: summary, a log of all periods,
 * and a place for the faculty member to sign after the viva.
 */
import type { jsPDF } from 'jspdf';
import { PERIODS, periodsOf, UNITS } from './content';
import { markOf, type State } from './store';

const COURSE = {
  name: 'Java Programming', code: 'SMC3TE2002', programme: 'MCA', university: 'G H Raisoni Skilltech University', city: 'Nagpur',
  /** For example 'Semester II'. It is shown after the programme if it is filled in. */
  semester: '',
  /** Teaching hours of units 1 to 5, for example [9, 9, 9, 9, 9]. With them the summary gets a column "Hours". */
  hours: [] as number[],
};

type Rgb = [number, number, number];
const MAIN: Rgb = [7, 96, 107], DARK: Rgb = [16, 42, 46], INK: Rgb = [22, 33, 34], GREY: Rgb = [84, 100, 102];
const SOFT: Rgb = [235, 243, 243], STRIPE: Rgb = [247, 250, 249], LINE: Rgb = [203, 215, 215], TRACK: Rgb = [220, 229, 228];
const GOOD: Rgb = [23, 112, 63], GOOD_SOFT: Rgb = [221, 241, 229], BUSY: Rgb = [138, 78, 0], BUSY_SOFT: Rgb = [253, 240, 214];
const LEFT = 15, RIGHT = 195, WIDTH = RIGHT - LEFT, BOTTOM = 277;
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

/** The standard fonts of a PDF only know Latin letters. */
export const latin = (t: string) => t.normalize('NFKD').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[^\x20-\x7e]/g, '').trim();
const day = (iso: string | undefined) => {
  const d = new Date(iso ?? '');
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
export const reportName = (s: State) => `JavaShala-Report-${latin(s.student.roll || s.student.name).replace(/[^\w-]+/g, '-') || 'student'}.pdf`;

export function drawReport(d: jsPDF, s: State, now = new Date()) {
  const units = UNITS.map((u, i) => {
    const list = periodsOf(u.unit);
    return { ...u, roman: ROMAN[i]!, list, passed: list.filter((p) => s.periods[p.id]?.passed).length, quiz: s.quiz[u.unit] };
  });
  const passed = units.reduce((n, u) => n + u.passed, 0);
  const all = PERIODS.map((p) => s.periods[p.id]);
  const hints = all.reduce((n, p) => n + (p?.hints ?? 0), 0);
  const solutions = all.filter((p) => p?.solution).length;
  const student = { name: latin(s.student.name) || '-', roll: latin(s.student.roll) || '-', section: latin(s.student.section) };
  const withHours = COURSE.hours.length === UNITS.length;

  type Style = { size?: number; bold?: boolean; color?: Rgb; align?: 'left' | 'center' | 'right'; max?: number };
  const text = (t: string, x: number, y: number, { size = 9, bold = false, color = INK, align = 'left', max }: Style = {}) => {
    d.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...color);
    // A long name gets smaller letters first. It is only cut if that is not enough.
    if (max) for (let small = size; small > 6.5 && d.getTextWidth(t) > max; small -= 0.5) d.setFontSize(small - 0.5);
    let shown = t;
    while (max && shown.length > 4 && d.getTextWidth(shown) > max) shown = `${shown.replace(/\.\.\.$/, '').slice(0, -1).trimEnd()}...`;
    d.text(shown, x, y, { align });
  };
  const box = (x: number, y: number, w: number, h: number, fill: Rgb, { line, round = 0 }: { line?: Rgb; round?: number } = {}) => {
    d.setFillColor(...fill);
    if (line) d.setDrawColor(...line).setLineWidth(0.25);
    d.roundedRect(x, y, w, h, round, round, line ? 'FD' : 'F');
  };
  const rule = (x1: number, y1: number, x2: number, y2: number, color = LINE) => { d.setDrawColor(...color).setLineWidth(0.25); d.line(x1, y1, x2, y2); };
  const bar = (x: number, y: number, w: number, h: number, share: number) => {
    box(x, y, w, h, TRACK, { round: h / 2 });
    if (share > 0) box(x, y, Math.max(h, w * share), h, share >= 1 ? GOOD : MAIN, { round: h / 2 });
  };

  // The band on top
  box(0, 0, 210, 33, MAIN);
  text('JavaShala Practice Progress Report', LEFT, 13.4, { size: 18, bold: true, color: [255, 255, 255] });
  text(`${COURSE.name} (${COURSE.code})  |  ${COURSE.programme}${COURSE.semester && ` - ${COURSE.semester}`}`, LEFT, 20.4, { size: 10.5, color: [255, 255, 255] });
  text(`${COURSE.university}, ${COURSE.city}`, LEFT, 26.6, { size: 9, color: [214, 234, 236] });
  box(159, 9, 36, 13, [255, 255, 255], { round: 2 });
  text(`${passed} / ${PERIODS.length}`, 177, 15.6, { size: 13, bold: true, color: MAIN, align: 'center' });
  text('PERIODS DONE', 177, 19.9, { size: 7.5, color: GREY, align: 'center' });

  // Student and progress
  box(LEFT, 40, WIDTH, 30, SOFT, { line: LINE, round: 2 });
  text('STUDENT DETAILS', 20, 46.6, { size: 8, bold: true, color: GREY });
  const when = `${day(now.toISOString())}, ${now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase()}`;
  [['Name:', student.name], ['Roll No.:', student.section ? `${student.roll}  |  Section: ${student.section}` : student.roll], ['Generated:', when.replace(/\s/g, ' ')]].forEach(([k, v], i) => {
    text(k!, 20, 53 + i * 6, { size: 9.5, color: GREY });
    text(v!, 41, 53 + i * 6, { size: 9.5, bold: i < 2, max: 76 });
  });
  rule(121, 44.5, 121, 65.5);
  text('OVERALL PROGRESS', 126, 46.6, { size: 8, bold: true, color: GREY });
  const percent = Math.round((passed / PERIODS.length) * 100);
  text(`${percent}%`, 126, 53.6, { size: 14, bold: true, color: MAIN });
  text(`(${units.filter((u) => u.passed === u.list.length).length}/${units.length} units fully done)`, 141, 53.4, { size: 8.5, color: GREY });
  bar(126, 56, 63, 3.8, passed / PERIODS.length);
  text(`Hints opened: ${hints}   |   Solutions viewed: ${solutions}`, 126, 64.8, { size: 8 });

  // The note
  box(LEFT, 75.5, WIDTH, 11.5, [254, 241, 217], { line: [226, 184, 97], round: 1.2 });
  d.setFillColor(122, 69, 0); d.rect(LEFT, 75.5, 2, 11.5, 'F');
  const brown: Rgb = [122, 69, 0];
  text('IMPORTANT NOTE:', 20, 80.4, { size: 8, bold: true, color: brown });
  text('This report records self-reported browser practice only. Official lab marks are awarded', 47.5, 80.4, { size: 8, color: brown });
  text('by the faculty member after practical verification and viva voce.', 20, 84.4, { size: 8, color: brown });

  // 1. Units
  let y = 97;
  text('1. Unit-Wise Progress Summary', LEFT, 93.8, { size: 11.5, bold: true });
  box(LEFT, y, WIDTH, 7.2, DARK);
  const white: Rgb = [255, 255, 255];
  text('Unit & Syllabus Title', 18, y + 4.8, { bold: true, color: white });
  text(withHours ? 'Hours' : 'Best Quiz', 132, y + 4.8, { bold: true, color: white, align: 'center' });
  text('Completed', 153, y + 4.8, { bold: true, color: white, align: 'center' });
  text('Progress', 178, y + 4.8, { bold: true, color: white, align: 'center' });
  const top = y; y += 7.2;
  units.forEach((u, i) => {
    if (i % 2) { box(LEFT, y, WIDTH, 8.4, STRIPE); rule(LEFT, y, RIGHT, y); }
    text(`Unit ${u.roman}: ${u.title}`, 18, y + 5.4, { bold: true, max: 102 });
    text(withHours ? `${COURSE.hours[i]} hrs` : u.quiz ? `${u.quiz.best} / ${u.quiz.of}` : '-', 132, y + 5.4, { color: GREY, align: 'center' });
    text(`${u.passed} / ${u.list.length}`, 153, y + 5.4, { bold: true, align: 'center' });
    bar(166, y + 2.9, 15, 2.6, u.passed / u.list.length);
    text(`${Math.round((u.passed / u.list.length) * 100)}%`, 193, y + 5.4, { size: 8.5, align: 'right' });
    y += 8.4;
    rule(LEFT, y, RIGHT, y);
  });
  d.setDrawColor(...LINE); d.rect(LEFT, top, WIDTH, y - top);

  // 2. Periods
  y += 9;
  text('2. Detailed Period Practice Log', LEFT, y, { size: 11.5, bold: true });
  y += 3.2;
  const ROW = 6.6;
  let start = y;
  const head = () => {
    start = y;
    box(LEFT, y, WIDTH, 7, DARK);
    text('ID', 17.5, y + 4.6, { size: 8.5, bold: true, color: white });
    text('Practical Period', 32, y + 4.6, { size: 8.5, bold: true, color: white });
    text('Status', 141.5, y + 4.6, { size: 8.5, bold: true, color: white, align: 'center' });
    text('Hints', 162.5, y + 4.6, { size: 8.5, bold: true, color: white, align: 'center' });
    text('Completed On', 182, y + 4.6, { size: 8.5, bold: true, color: white, align: 'center' });
    y += 7;
  };
  const frame = () => { d.setDrawColor(...LINE).setLineWidth(0.25); d.rect(LEFT, start, WIDTH, y - start); };
  const newPage = () => {
    d.addPage();
    box(0, 0, 210, 2.5, MAIN);
    text('JavaShala - Practice Progress Report', LEFT, 9.8, { size: 9.5, bold: true });
    text(`${student.name}  |  Roll: ${student.roll}`, RIGHT, 9.8, { size: 9.5, color: GREY, align: 'right', max: 100 });
    rule(LEFT, 12.6, RIGHT, 12.6);
    y = 18;
  };
  const room = (need: number) => { if (y + need > BOTTOM) { frame(); newPage(); head(); } };
  head();
  for (const u of units) {
    room(ROW * 2);                                     // a unit's title never stands alone at the end of a page
    box(LEFT, y, WIDTH, ROW, SOFT); rule(LEFT, y, RIGHT, y);
    text(`Unit ${u.roman} - ${u.title}`, 17.5, y + 4.4, { size: 8.5, bold: true, color: MAIN });
    y += ROW; rule(LEFT, y, RIGHT, y);
    u.list.forEach((p, i) => {
      room(ROW);
      const mine = s.periods[p.id];
      const mark = markOf(mine);
      if (i % 2) { box(LEFT, y, WIDTH, ROW, STRIPE); rule(LEFT, y, RIGHT, y); }
      text(p.id.replace('-', '.'), 17.5, y + 4.4, { size: 8.5, bold: true, color: GREY });
      text(`${p.title}${p.bugHunt ? ' [Bug Hunt]' : ''}`, 32, y + 4.4, { size: 8.5, max: 92 });
      if (mark !== 'new') box(130, y + 1.1, 23, ROW - 2.2, mark === 'passed' ? GOOD_SOFT : BUSY_SOFT, { round: 2 });
      text({ new: 'Not Started', started: 'In Progress', passed: 'Completed' }[mark], 141.5, y + 4.35, { size: 8, bold: mark !== 'new', color: { new: GREY, started: BUSY, passed: GOOD }[mark], align: 'center' });
      text(`${mine?.hints ?? 0}/3${mine?.solution ? ' + S' : ''}`, 162.5, y + 4.4, { size: 8, color: GREY, align: 'center' });
      text(day(mine?.passed), 182, y + 4.4, { size: 8, color: GREY, align: 'center' });
      y += ROW; rule(LEFT, y, RIGHT, y);
    });
  }
  frame();
  if (solutions) { y += 4.2; text('S: the student opened the solution of this period.', LEFT, y, { size: 7.5, color: GREY }); }

  // 3. Signatures
  y += 8;
  if (y + 34 > BOTTOM + 3) newPage();
  box(LEFT, y, WIDTH, 34, SOFT, { line: LINE, round: 2 });
  text('3. Faculty Lab Verification & Viva Sign-Off', 20, y + 6.6, { size: 9.5, bold: true });
  text('Remarks / Viva Notes:', 20, y + 13, { color: GREY });
  const pen: Rgb = [140, 150, 150];
  rule(53, y + 13.6, 190, y + 13.6, pen);
  for (const [from, to, label] of [[20, 73, 'Student Signature'], [83, 136, 'Faculty Signature'], [146, 190, 'Verification Date']] as const) {
    rule(from, y + 26.5, to, y + 26.5, pen);
    text(label, (from + to) / 2, y + 30.6, { size: 8.5, color: GREY, align: 'center' });
  }

  const pages = d.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    d.setPage(i);
    rule(LEFT, 282.5, RIGHT, 282.5);
    text(`JavaShala - Self-Reported Practice Report  |  ${COURSE.code}  |  ${COURSE.university}`, LEFT, 286.8, { size: 8, color: GREY });
    text(`Page ${i} of ${pages}`, RIGHT, 286.8, { size: 8, color: GREY, align: 'right' });
  }
  d.setProperties({ title: `JavaShala Practice Progress Report - ${student.name}`, subject: `${COURSE.name} (${COURSE.code})` });
}

export async function makePdf(s: State) {
  const { jsPDF } = await import('jspdf');
  const d = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  drawReport(d, s);
  d.save(reportName(s));
}
