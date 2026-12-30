import { Download, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { GAMES, PERIODS, periodsOf, UNITS } from '../app/content';
import { makePdf } from '../app/report-pdf';
import { link, useScrollMemory } from '../app/router';
import { EMPTY, getState, repair, replaceAll, update, updateSettings, useStore, type State } from '../app/store';
import { save } from '../app/zip';
import { Lights } from '../components/Fest';
import { Page } from '../components/Shell';
import { Sheet } from '../components/Sheet';

export function summary(s: State) {
  return UNITS.map((u) => {
    const list = periodsOf(u.unit).map((p) => s.periods[p.id]);
    return { unit: u.unit, co: `CO${u.unit}`, title: u.title, passed: list.filter((p) => p?.passed).length, hints: list.reduce((n, p) => n + (p?.hints ?? 0), 0), solutions: list.filter((p) => p?.solution).length, quiz: s.quiz[u.unit], game: s.games[GAMES[u.unit - 1]!.id]?.level ?? 0 };
  });
}
/** One clear thing to do next. */
export function advice(s: State): { text: string; to: string } {
  const rows = summary(s);
  const begun = rows.filter((r) => r.passed > 0);
  const weak = begun.filter((r) => r.quiz && r.quiz.best < 7).sort((a, b) => a.quiz!.best - b.quiz!.best)[0];
  if (weak) return { text: `Your best quiz in Unit ${weak.unit} is ${weak.quiz!.best} of ${weak.quiz!.of}. Read the notes again, and then try a new set.`, to: link('exam', weak.unit) };
  const opened = PERIODS.find((p) => s.periods[p.id]?.solution && s.periods[p.id]?.passed && (s.periods[p.id]?.runs ?? 0) < 3);
  const done = begun.find((r) => r.passed === 8 && !r.quiz);
  if (done) return { text: `You passed all periods of Unit ${done.unit}. Now try its quiz.`, to: link('exam', done.unit, 'quiz') };
  if (opened) return { text: `You used the solution in Period ${opened.id.replace('-', '.')}, ${opened.title}. Reset the code and write it once more without help.`, to: link('period', opened.id, 'code') };
  const next = PERIODS.find((p) => !s.periods[p.id]?.passed);
  return next ? { text: `Go on with Period ${next.id.replace('-', '.')}, ${next.title}.`, to: link('period', next.id, 'learn') } : { text: 'You passed every period. Start your own project now.', to: link('project') };
}

export default function Report() {
  const s = useStore((x) => x);
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');
  const [ask, setAsk] = useState<'reset' | State | null>(null);
  useScrollMemory('report');
  const rows = summary(s);
  const total = rows.reduce((n, r) => n + r.passed, 0);
  const next = advice(s);
  const set = (k: keyof State['student']) => (e: { target: { value: string } }) => update((x) => ({ student: { ...x.student, [k]: e.target.value } }));
  return (
    <Page className="report" band={<><Lights />
      <h1>Report Card</h1><p className="lead">{total} of 40 periods passed. Each light is one period.</p></>}>
      <aside className="next"><h2>What to practise next</h2><p>{next.text}</p><a className="btn main" href={next.to}>Open it</a></aside>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Progress by unit"><table>
        <thead><tr><th scope="col">Unit</th><th scope="col">Passed</th><th scope="col">Hints</th><th scope="col">Solutions opened</th><th scope="col">Best quiz</th><th scope="col">Game levels</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.unit} className={`u${r.unit}`}><th scope="row"><a href={link('unit', r.unit)}>{r.unit}. {r.title}</a> <small>{r.co}</small></th><td><span className="pips" aria-hidden>{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <i key={i} className={i < r.passed ? 'on' : ''} />)}</span> {r.passed} of 8</td><td>{r.hints}</td><td>{r.solutions}</td><td>{r.quiz ? `${r.quiz.best} of ${r.quiz.of}` : '–'}</td><td>{r.game || '–'}</td></tr>)}</tbody></table></div>

      <div className="settings-grid">
      <section><h2>Download as PDF</h2><p>The report shows your progress in all 40 periods. It has a place for remarks and signatures. Your name stays in this browser and is not sent anywhere.</p>
        <form className="student" onSubmit={async (e) => { e.preventDefault(); setNote('Making the PDF…'); try { await makePdf(getState()); setNote('The PDF is in your downloads.'); } catch { setNote('The PDF could not be made. Check the internet connection and try again.'); } }}>
          <label className="field">Name<input required value={s.student.name} onChange={set('name')} autoComplete="name" /></label>
          <label className="field">Roll number<input required value={s.student.roll} onChange={set('roll')} /></label>
          <label className="field">Section<input value={s.student.section} onChange={set('section')} /></label>
          <button type="submit" className="btn main"><Download aria-hidden /> Download PDF</button></form></section>

      <div>
      <section><h2>Settings</h2>
        <fieldset className="filter"><legend>Colours</legend>{(['auto', 'light', 'dark'] as const).map((t) => <button key={t} type="button" aria-pressed={s.settings.theme === t} onClick={() => updateSettings({ theme: t })}>{{ auto: 'Like my device', light: 'Light', dark: 'Dark' }[t]}</button>)}</fieldset>
        <fieldset className="filter"><legend>Text size</legend>{[-1, 0, 1, 2, 3].map((n) => <button key={n} type="button" aria-pressed={s.settings.size === n} onClick={() => updateSettings({ size: n })}>{['Small', 'Normal', 'Large', 'Larger', 'Largest'][n + 1]}</button>)}</fieldset></section>

      <section><h2>Backup</h2><p>Progress is saved only in this browser. Save a backup file to move it to another phone or PC.</p>
        <div className="row"><button type="button" className="btn" onClick={() => save(`javashala-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(getState()), 'application/json')}><Download aria-hidden /> Save a backup</button>
          <button type="button" className="btn" onClick={() => input.current?.click()}><Upload aria-hidden /> Restore a backup</button>
          <input ref={input} type="file" accept="application/json,.json" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; let found: State | null = null; try { found = repair(JSON.parse(await f.text())); } catch { /* not JSON */ } if (found) setAsk(found); else setNote('This is not a JavaShala backup file. Nothing was changed.'); }} /></div>
        <button type="button" className="link danger" onClick={() => setAsk('reset')}>Delete all my progress</button></section>
      </div></div>
      <p className="toast" role="status">{note}</p>

      <Sheet open={ask === 'reset'} onClose={() => setAsk(null)} title="Delete all progress?"><p>This removes your code, passed periods, quiz results and notebook from this browser. It cannot be undone. Save a backup first if you are not sure.</p><div className="row"><button type="button" className="btn stop" onClick={() => { replaceAll({ ...EMPTY, settings: s.settings }); setAsk(null); setNote('All progress was deleted.'); }}>Delete everything</button><button type="button" className="btn" onClick={() => setAsk(null)}>Keep my progress</button></div></Sheet>
      <Sheet open={!!ask && ask !== 'reset'} onClose={() => setAsk(null)} title="Restore this backup?">{ask && ask !== 'reset' && <><p>The backup has {Object.values(ask.periods).filter((p) => p.passed).length} passed periods. Here you have {total}. The backup takes the place of everything in this browser.</p><div className="row"><button type="button" className="btn main" onClick={() => { replaceAll(ask); setAsk(null); setNote('The backup is restored.'); }}>Restore it</button><button type="button" className="btn" onClick={() => setAsk(null)}>Keep what I have</button></div></>}</Sheet>
    </Page>
  );
}
