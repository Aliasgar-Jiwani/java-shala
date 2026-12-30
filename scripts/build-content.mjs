/* Joins the folders in content/ into a few JSON files for the site. Runs before every start and build. */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const out = path.join(ROOT, 'public/content');
fs.mkdirSync(out, { recursive: true });

const units = JSON.parse(read('content/units.json'));
const light = [];
for (const { unit } of units) {
  const periods = [];
  for (let order = 1; order <= 8; order++) {
    const id = `${unit}-${order}`;
    const period = JSON.parse(read('content/periods', id, 'period.json'));
    period.files = period.files.map((f) => {
      const starter = read('content/periods', id, 'starter', f.name).trimEnd();
      return { ...f, starter, solution: f.readOnly ? starter : read('content/periods', id, 'solution', f.name).trimEnd() };
    });
    period.checkRunner = read('content/periods', id, 'CheckRunner.java');
    periods.push(period);
    const { title, short, minutes, bugHunt, syllabusTopics, mode } = period;
    light.push({ id, unit, order, title, short, minutes, bugHunt: !!bugHunt, topics: syllabusTopics, mode });
  }
  fs.writeFileSync(path.join(out, `unit-${unit}.json`), JSON.stringify(periods));
  fs.writeFileSync(path.join(out, `exam-${unit}.json`), JSON.stringify(JSON.parse(read('content/exam', `unit-${unit}.json`))));
}
fs.writeFileSync(path.join(out, 'comparisons.json'), JSON.stringify(JSON.parse(read('content/exam/comparisons.json'))));
fs.mkdirSync(path.join(ROOT, 'src/content'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'src/content/index.json'), `${JSON.stringify({ units, periods: light }, null, 1)}\n`);
console.log(`Content ready: ${light.length} periods.`);
