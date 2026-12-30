import { CircleQuestionMark, ListChecks, NotebookText, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { periodLink, UNITS, unitOf, useContent } from '../app/content';
import { link, useScrollMemory } from '../app/router';
import { update, useStore } from '../app/store';
import type { Comparison, Exam, Question, QuizItem } from '../app/types';
import { Missing, Page, Waiting } from '../components/Shell';
import { Code, Prose, Rich } from '../components/Text';

export function ExamHall() {
  const quiz = useStore((s) => s.quiz);
  useScrollMemory('exam');
  return (
    <Page className="examhall" band={<>
      <h1>Exam Hall</h1>
      <p className="lead">Practice notes, questions and quizzes. The real paper may look different, because its pattern is not published here.</p></>}>
      <ul className="papers">{UNITS.map((u) => (
        <li key={u.unit} className={`u${u.unit}`}><header><b>Unit {u.unit}</b><h2><a href={link('exam', u.unit)}>{u.title}</a></h2></header>
          <nav aria-label={`Unit ${u.unit}`}><a href={link('exam', u.unit)}><NotebookText aria-hidden /> Notes</a><a href={link('exam', u.unit, 'questions')}><CircleQuestionMark aria-hidden /> 12 questions</a><a href={link('exam', u.unit, 'quiz')}><ListChecks aria-hidden /> Quiz{quiz[u.unit] && <small>best {quiz[u.unit]!.best} of {quiz[u.unit]!.of}</small>}</a></nav></li>
      ))}</ul>
      <div className="row"><a className="btn" href={link('exam', 'questions')}>All questions by unit and marks</a><a className="btn" href={link('exam', 'compare')}>Comparison tables</a></div>
      <section className="marks"><h2>Marks, total 100</h2><dl><div style={{ flexGrow: 20 }}><dt>TAE</dt><dd>20</dd></div><div style={{ flexGrow: 30 }}><dt>CAE</dt><dd>30</dd></div><div style={{ flexGrow: 50 }}><dt>ESE</dt><dd>50</dd></div></dl></section>
    </Page>
  );
}

export function UnitExam({ unit, part }: { unit: number; part: string }) {
  const { data, failed, retry } = useContent<Exam>(`exam-${unit}`);
  const tab = ['questions', 'quiz'].includes(part) ? part : 'notes';
  useScrollMemory(`exam/${unit}/${tab}`, !!data);
  if (failed) return <Missing title="These notes could not be loaded" text="Check the internet connection." action={retry} />;
  if (!data) return <Waiting />;
  return (
    <Page className={`unit-exam u${unit}`} band={<>
      <nav className="units" aria-label="Units">{[1, 2, 3, 4, 5].map((n) => <a key={n} href={link('exam', n, tab)} aria-current={n === unit ? 'page' : undefined}>Unit {n}</a>)}</nav>
      <h1>{unitOf(unit).title}</h1>
      <nav className="steps" aria-label="Parts">{[['notes', 'Notes'], ['questions', 'Questions'], ['quiz', 'Quiz']].map(([id, name]) => <a key={id} href={link('exam', unit, id!)} aria-current={tab === id ? 'step' : undefined}>{name}</a>)}</nav></>}>
      {tab === 'notes' && <section className="notes">
        <button type="button" className="btn small no-print" onClick={() => print()}><Printer aria-hidden /> Print on one page</button>
        <div className="note-grid">{data.notes.map((n) => <section key={n.title}><h2>{n.title}</h2><ul>{n.points.map((p) => <li key={p}><Rich text={p} /></li>)}</ul></section>)}</div>
      </section>}
      {tab === 'questions' && <Questions list={data.questions.map((q) => ({ ...q, unit }))} />}
      {tab === 'quiz' && <Quiz key={unit} unit={unit} items={data.quiz} />}
    </Page>
  );
}

type Q = Question & { unit: number };
function Questions({ list, start = 0 }: { list: Q[]; start?: number }) {
  const [marks, setMarks] = useState(start);
  const shown = list.filter((q) => !marks || q.marks === marks);
  return (
    <section className="questions">
      <div className="filter" role="group" aria-label="Marks">{[0, 2, 5, 10].map((m) => <button key={m} type="button" aria-pressed={marks === m} onClick={() => setMarks(m)}>{m ? `${m} marks` : 'All'}</button>)}</div>
      <p className="muted">Practice questions. Write your own answer first, and then open the model answer.</p>
      <ol>{shown.map((q) => (
        <li key={`${q.unit}${q.question}`}><details><summary><span>{q.question}</span><small>{q.marks} marks</small></summary>
          <Prose text={q.answer} />
          <h4>Marking checklist</h4><ul className="marking">{q.checklist.map((c) => <li key={c}>{c}</li>)}</ul>
          {q.period && <p><a href={link('period', q.period, 'learn')}>Practise it: Period {q.period.replace('-', '.')}, {periodLink(q.period)?.title}</a></p>}
        </details></li>
      ))}</ol>
    </section>
  );
}

export function AllQuestions() {
  const units = [1, 2, 3, 4, 5].map((u) => useContent<Exam>(`exam-${u}`));
  const [unit, setUnit] = useState(0);
  const list = units.flatMap((x, i) => (x.data && (!unit || unit === i + 1) ? x.data.questions.map((q) => ({ ...q, unit: i + 1 })) : []));
  return (
    <Page className="unit-exam" band={<><a className="up" href={link('exam')}>Exam Hall</a><h1>All questions</h1></>}>
      <div className="filter" role="group" aria-label="Unit">{[0, 1, 2, 3, 4, 5].map((u) => <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)}>{u ? `Unit ${u}` : 'All units'}</button>)}</div>
      <Questions list={list} />
    </Page>
  );
}

export function Compare() {
  const { data, failed, retry } = useContent<Comparison[]>('comparisons');
  useScrollMemory('exam/compare', !!data);
  if (failed) return <Missing title="The tables could not be loaded" text="Check the internet connection." action={retry} />;
  if (!data) return <Waiting />;
  return (
    <Page className="compare" band={<><a className="up" href={link('exam')}>Exam Hall</a><h1>Comparison tables</h1></>}>
      <button type="button" className="btn small no-print" onClick={() => print()}><Printer aria-hidden /> Print</button>
      {data.map((t) => (
        <section key={t.id} className={`u${t.unit}`} id={t.id}><h2>{t.title}</h2>
          <div className="table-scroll" tabIndex={0} role="region" aria-label={t.title}><table><thead><tr><td /><th scope="col">{t.columns[0]}</th><th scope="col">{t.columns[1]}</th></tr></thead>
            <tbody>{t.rows.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td><Rich text={r[1]!} /></td><td><Rich text={r[2]!} /></td></tr>)}</tbody></table></div></section>
      ))}</Page>
  );
}

const shuffle = <T,>(list: T[]) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
const draw = (items: QuizItem[]) => shuffle(items).slice(0, 10).map((q) => ({ ...q, order: shuffle(q.options.map((_, i) => i)) }));
function Quiz({ unit, items }: { unit: number; items: QuizItem[] }) {
  const [round, setRound] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const quiz = useMemo(() => draw(items), [items, round]);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const best = useStore((s) => s.quiz[unit]);
  const right = picked.filter((p, i) => p === quiz[i]!.answer).length;
  if (at >= quiz.length) {
    const wrong = quiz.filter((q, i) => picked[i] !== q.answer);
    return (
      <section className="quiz"><div className="dots" aria-hidden>{quiz.map((q, i) => <i key={i} className={picked[i] === q.answer ? 'yes' : 'no'} />)}</div><h2 className="score">{right} of {quiz.length} right</h2><p>{right >= 8 ? 'Very good. You are ready for this unit.' : right >= 5 ? 'Good start. Read the answers below, and then try a new set.' : 'Read the notes again, and then try a new set.'}</p>
        <button type="button" className="btn main" onClick={() => { setRound(round + 1); setAt(0); setPicked([]); }}>New set of 10</button>
        {wrong.length > 0 && <><h3>Look at these again</h3><ul className="again">{wrong.map((q) => <li key={q.question + q.code}><p><strong>{q.question}</strong></p>{q.code && <Code code={q.code} />}<p>Right answer: <code>{q.options[q.answer]}</code></p><p>{q.why}</p></li>)}</ul></>}
      </section>
    );
  }
  const q = quiz[at]!;
  const chosen = picked[at];
  const choose = (i: number) => {
    if (chosen !== undefined) return;
    const next = [...picked, i];
    setPicked(next);
    if (next.length === quiz.length) {
      const score = next.filter((p, k) => p === quiz[k]!.answer).length;
      update((s) => ({ quiz: { ...s.quiz, [unit]: { best: Math.max(score, s.quiz[unit]?.best ?? 0), of: quiz.length, tries: (s.quiz[unit]?.tries ?? 0) + 1 } } }));
    }
  };
  return (
    <section className="quiz">
      <div className="dots" aria-hidden>{quiz.map((x, i) => <i key={i} className={picked[i] === undefined ? (i === at ? 'now' : '') : picked[i] === x.answer ? 'yes' : 'no'} />)}</div>
      <p className="muted">Question {at + 1} of {quiz.length}. {best && `Best result: ${best.best} of ${best.of}.`}</p>
      <h2>{q.question}</h2>{q.code && <Code code={q.code} />}
      <ul className="choices">{q.order.map((i) => (
        <li key={i} className={chosen === undefined ? '' : i === q.answer ? 'right' : i === chosen ? 'wrong' : 'other'}><button type="button" disabled={chosen !== undefined} onClick={() => choose(i)}>{q.options[i]}{chosen !== undefined && i === q.answer && <b> ✓ Right answer</b>}{chosen === i && i !== q.answer && <b> ✗ Your answer</b>}</button></li>
      ))}</ul>
      <div role="status">{chosen !== undefined && <><p>{q.why}</p></>}</div>
      {chosen !== undefined && <button type="button" className="btn main" autoFocus onClick={() => setAt(at + 1)}>{at + 1 === quiz.length ? 'See the result' : 'Next question'}</button>}
    </section>
  );
}
