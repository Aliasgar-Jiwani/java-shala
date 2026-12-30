/*
 * Tests all Java content with a real JDK 8:
 *   1. every solution compiles and passes all its checks
 *   2. every starter fails at least one check
 *   3. every example, predict question and quiz program prints what the site says
 * Set JAVA8 to your JDK 8 folder. Window periods need a screen (on Linux: xvfb-run).
 * Options: a list of ids to test only those, and --record to store the output of predict questions.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const JAVA = path.join(process.env.JAVA8 || '/usr/lib/jvm/java-8-openjdk-amd64', 'bin', 'java');
const JARS = ['javac.jar', 'javashala-lab.jar', 'hsqldb.jar'].map((j) => path.join(ROOT, 'public/java', j)).join(path.delimiter);
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const record = process.argv.includes('--record');
const verbose = process.argv.includes('--verbose');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'javashala-'));
const env = { ...process.env };
delete env.JAVA_TOOL_OPTIONS;
let count = 0;
const problems = [];

/** Runs LabRunner and returns its messages. */
function run(files, main, stdin = '', stopAfter = 0) {
  const id = `v${count++}`;
  const dir = path.join(tmp, id);
  fs.mkdirSync(path.join(dir, 'cwd'), { recursive: true });
  const paths = Object.entries(files).map(([name, text]) => {
    fs.writeFileSync(path.join(dir, name), text);
    return path.join(dir, name);
  });
  fs.writeFileSync(path.join(dir, 'input'), stdin);
  return new Promise((resolve) => {
    const child = spawn(JAVA, [`-Djavashala.control=${dir}`, '-Dfile.encoding=UTF-8', '-cp', JARS, 'in.javashala.lab.LabRunner', id, main, path.join(dir, 'input'), ...paths], { cwd: path.join(dir, 'cwd'), env });
    let text = '';
    const events = [];
    const stop = () => fs.writeFileSync(path.join(dir, `stop-${id}`), '');
    const timer = setTimeout(() => child.kill('SIGKILL'), 90000);
    child.stdout.on('data', (d) => {
      text += d;
      for (let m; (m = /\[\[JS (\S+) (\S+) (.*?)\]\]/s.exec(text)); ) {
        text = text.slice(m.index + m[0].length);
        const data = { ...JSON.parse(m[3]), event: m[2] };
        events.push(data);
        if (data.event === 'window' || data.event === 'server') setTimeout(stop, 400);
        if (data.event === 'stage' && data.name === 'run' && stopAfter) setTimeout(stop, stopAfter);
      }
    });
    child.stderr.on('data', (d) => { if (verbose) process.stderr.write(d); });
    child.on('close', () => {
      clearTimeout(timer);
      resolve({
        events,
        out: events.filter((e) => e.event === 'out' || e.event === 'err').map((e) => e.t).join(''),
        errors: events.filter((e) => e.event === 'error'),
        checks: events.filter((e) => e.event === 'check'),
        misfit: events.find((e) => e.event === 'misfit')?.message,
        result: events.find((e) => e.event === 'done')?.result || 'no answer',
      });
    });
  });
}

/** Lesson examples are short. Lines before "// in main:" are classes, the rest is the main method. */
const IMPORTS = {
  1: ['java.util.*', 'java.io.*'], 2: ['java.util.*', 'java.io.*'], 3: ['java.util.*', 'java.io.*', 'java.net.*'],
  4: ['java.awt.*', 'java.awt.event.*', 'javax.swing.*', 'java.sql.*'],
  5: ['java.io.*', 'java.applet.*', 'java.awt.*', 'javax.servlet.*', 'javax.servlet.http.*', 'java.util.*'],
};
export function wrap(code, unit) {
  const head = IMPORTS[unit].map((i) => `import ${i};\n`).join('');
  if (/static void main\s*\(/.test(code)) return head + code;
  const [types, body] = code.includes('// in main:\n') ? code.split('// in main:\n') : ['', code];
  return `${head}${types}\npublic class Main { public static void main(String[] args) throws Exception {\n${body}\n} }`;
}
const clean = (s) => s.replace(/\r/g, '').split('\n').map((l) => l.trimEnd()).join('\n').trim();
const fail = (where, text) => { problems.push(`${where}: ${text}`); };

const jobs = [];
const base = path.join(ROOT, 'content/periods');
for (const id of fs.readdirSync(base).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
  if (only.length && !only.some((o) => id === o || id.startsWith(`${o}-`))) continue;
  const dir = path.join(base, id);
  const file = path.join(dir, 'period.json');
  const period = JSON.parse(fs.readFileSync(file, 'utf8'));
  const read = (kind) => Object.fromEntries([...period.files.map(({ name }) => {
    const own = path.join(dir, kind, name);
    return [name, fs.readFileSync(fs.existsSync(own) ? own : path.join(dir, 'starter', name), 'utf8')];
  }), ['CheckRunner.java', fs.readFileSync(path.join(dir, 'CheckRunner.java'), 'utf8')]]);

  jobs.push(async () => {
    const r = await run(read('solution'), period.mainClass, period.stdin);
    const good = r.checks.filter((c) => c.ok === 'yes').length;
    if (r.errors.length) fail(id, `solution does not compile: ${r.errors[0].file} line ${r.errors[0].line}: ${r.errors[0].message}`);
    else if (r.misfit) fail(id, `checks do not compile: ${r.misfit}`);
    else if (good !== period.checks.length) fail(id, `solution passes ${good} of ${period.checks.length}: ${JSON.stringify(r.checks.filter((c) => c.ok !== 'yes'))} ${r.result}`);
    else if (r.result !== 'ok' && r.result !== 'stopped') fail(id, `solution ends with ${r.result}: ${r.out.slice(0, 300)}`);
    if (verbose) console.log(`--- ${id} solution prints\n${r.out}`);
  });
  jobs.push(async () => {
    const r = await run(read('starter'), period.mainClass, period.stdin);
    if (r.errors.length && !period.bugHunt) fail(id, `starter does not compile: ${r.errors[0].file} line ${r.errors[0].line}: ${r.errors[0].message}`);
    if (r.misfit) fail(id, `checks do not compile with the starter: ${r.misfit}`);
    if (!r.errors.length && r.checks.length && r.checks.every((c) => c.ok === 'yes')) fail(id, 'starter already passes');
    if (!r.errors.length && r.checks.length !== period.checks.length) fail(id, `starter ran ${r.checks.length} checks`);
  });
  jobs.push(async () => {
    const r = await run({ 'Main.java': wrap(period.lesson.example, period.unit) }, 'Main');
    if (r.errors.length) fail(id, `example: ${r.errors[0].message} (line ${r.errors[0].line})`);
    else if (period.lesson.exampleOutput !== '-' && clean(r.out) !== clean(period.lesson.exampleOutput)) fail(id, `example prints\n${r.out}`);
  });
  if (period.predict.code) jobs.push(async () => {
    const r = await run({ 'Main.java': wrap(period.predict.code, period.unit) }, 'Main');
    const prints = r.errors.length ? `COMPILE ERROR ${r.errors[0].message.split('\n')[0]}` : clean(r.out);
    if (record) {
      period.predict.prints = prints;
      fs.writeFileSync(file, `${JSON.stringify(period, null, 2)}\n`);
      console.log(`${id} predict prints: ${JSON.stringify(prints)}   marked: ${period.predict.options.find((o) => o.correct).text}`);
    } else if (prints !== period.predict.prints) fail(id, `predict question prints ${JSON.stringify(prints)}, stored ${JSON.stringify(period.predict.prints)}`);
  });
}
const examDir = path.join(ROOT, 'content/exam');
if (fs.existsSync(examDir)) {
  for (const name of fs.readdirSync(examDir).filter((n) => /^unit-\d\.json$/.test(n))) {
    const exam = JSON.parse(fs.readFileSync(path.join(examDir, name), 'utf8'));
    if (only.length && !only.includes(`exam-${exam.unit}`)) continue;
    exam.quiz.forEach((q, i) => q.code && jobs.push(async () => {
      const r = await run({ 'Main.java': wrap(q.code, exam.unit) }, 'Main');
      const prints = r.errors.length ? 'It does not compile' : clean(r.out).replace(/\s*\n\s*/g, ' / ');
      if (prints !== q.options[q.answer] && !(q.answerNote && prints.includes(q.answerNote))) fail(`exam ${exam.unit} quiz ${i + 1}`, `prints ${JSON.stringify(prints)} but the answer is ${JSON.stringify(q.options[q.answer])}`);
    }));
  }
}

const total = jobs.length;
await Promise.all(Array.from({ length: Math.max(2, os.cpus().length - 1) }, async () => { while (jobs.length) await jobs.shift()(); }));
fs.rmSync(tmp, { recursive: true, force: true });
if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`All ${total} Java tests passed.`);
