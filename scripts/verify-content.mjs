// Checks the content before a build: structure, lengths, and that every topic of the syllabus has a period.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const problems = [];
const need = (ok, text) => { if (!ok) problems.push(text); };
const words = (t) => t.replace(/`[^`]*`/g, 'x').split(/\s+/).filter(Boolean).length;
const topics = new Set();
for (let u = 1; u <= 5; u++) {
  for (let n = 1; n <= 8; n++) {
    const id = `${u}-${n}`, dir = `content/periods/${id}`;
    if (!existsSync(`${dir}/period.json`)) { problems.push(`${id}: period.json is missing`); continue; }
    const p = read(`${dir}/period.json`);
    p.syllabusTopics.forEach((t) => topics.add(t));
    need(p.id === id && p.unit === u && p.order === n, `${id}: wrong id, unit or order`);
    need(p.minutes >= 12 && p.minutes <= 20, `${id}: ${p.minutes} minutes, the limit is 12 to 20`);
    need(p.hints?.length === 3, `${id}: needs 3 hints`);
    need(p.checks?.length >= 2, `${id}: needs at least 2 checks`);
    need(p.checks.every((c) => c.id && c.label && c.failHelp), `${id}: a check has no label or help`);
    need(p.predict.options.filter((o) => o.correct).length === 1, `${id}: the question needs exactly one right answer`);
    need(p.predict.options.every((o) => o.why), `${id}: an answer has no explanation`);
    need(words(p.lesson.paragraphs.join(' ')) <= 230, `${id}: the lesson has ${words(p.lesson.paragraphs.join(' '))} words`);
    need(p.outcomes?.length > 0 && p.syllabusTopics.length > 0, `${id}: no outcome or topic`);
    need(p.exam?.definition && p.exam?.question && p.exam?.answer, `${id}: the exam card is not complete`);
    for (const f of p.files) need(existsSync(`${dir}/starter/${f.name}`) && (f.readOnly || existsSync(`${dir}/solution/${f.name}`)), `${id}: ${f.name} is missing`);
    need(existsSync(`${dir}/CheckRunner.java`), `${id}: CheckRunner.java is missing`);
  }
  const e = read(`content/exam/unit-${u}.json`);
  for (const [marks, count] of [[2, 6], [5, 4], [10, 2]]) need(read(`public/content/exam-${u}.json`).questions.filter((q) => q.marks === marks).length === count, `Exam ${u}: needs ${count} questions with ${marks} marks`);
  need(e.quiz.length >= 25, `Exam ${u}: the quiz has only ${e.quiz.length} questions`);
  need(e.quiz.every((q) => q.options[q.answer] !== undefined && new Set(q.options).size === q.options.length && q.why), `Exam ${u}: a quiz question is not complete`);
  need(e.quiz.some((q) => q.code), `Exam ${u}: no "what is the output" question`);
}
need(readdirSync('content/periods').length === 40, 'There must be 40 periods');
need(read('content/exam/comparisons.json').length === 9, 'There must be 9 comparison tables');
// The exact words of the syllabus. content/syllabus.json holds one list for each unit.
for (const [unit, list] of Object.entries(read('content/syllabus.json'))) for (const t of list) need(topics.has(t), `Unit ${unit}: no period covers "${t}"`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`Content is complete: 40 periods, ${topics.size} syllabus topics, 5 exam units.`);
