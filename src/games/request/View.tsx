import { useMemo, useState } from 'react';
import type { GameProps } from '../score';
import { plan, type Level } from './engine';

const PLACES = ['web.xml', 'Life cycle', 'service()', 'Parameters', 'Cookies', 'Session'];
export default function View({ level, index, onMistake, onWin, over }: GameProps<Level>) {
  const trips = useMemo(() => plan(level), [level]);
  const [trip, setTrip] = useState(0);
  const [stop, setStop] = useState(0);
  const [note, setNote] = useState('');
  const [asked, setAsked] = useState(false);
  const { request, stops, status } = trips[trip]!;
  const now = stops[stop];
  const last = trip === trips.length - 1;
  const fields = Object.entries(request.fields), cookies = Object.entries(request.cookies);
  const answer = (i: number) => {
    if (!now || over) return;
    if (i !== now.answer) { setNote('No. Look at the request and at the server once more.'); onMistake(`${now.question} You said: ${now.options[i]}.`, now.why); return; }
    setNote(now.why);
    setStop(stop + 1);
    if (stop + 1 === stops.length && last && !level.find) onWin(`Request ${trip + 1} got status ${status}. ${now.why}`);
  };
  const find = (i: number) => {
    const f = level.find!;
    if (i === f.answer) { setNote(''); onWin(f.why); } else { setNote('That is not the reason. Compare the notes of the journey.'); onMistake(`${f.shown} You said: ${f.options[i]}.`, f.why); }
  };
  const here = now ? now.place : 'reply';
  return (
    <div className="request">
      <div className="request-top">
        <section className="sent"><h3>Request {trip + 1} of {trips.length}</h3><code>{request.method} {request.path}</code>
          <dl><dt>Fields</dt><dd>{fields.length ? fields.map(([k, v]) => <code key={k}>{k}={v}</code>) : 'none'}</dd><dt>Cookies</dt><dd>{cookies.length ? cookies.map(([k, v]) => <code key={k}>{k}={v}</code>) : 'none'}</dd></dl></section>
        <section className="sent"><h3>Server</h3><dl><dt>web.xml</dt><dd>{Object.entries(level.server.mapping).map(([k, v]) => <code key={k}>{k} → {v}</code>)}</dd><dt>Servlets</dt><dd>{Object.entries(level.server.servlets).map(([k, v]) => <code key={k}>{k}: {v.answers.map((a) => (a === 'GET' ? 'doGet' : 'doPost')).join(', ')}</code>)}</dd></dl></section>
      </div>
      <ol className="road" aria-label="Journey">{['Browser', ...PLACES.filter((p) => stops.some((s) => s.place === p)), 'reply'].map((p, i, all) => { const at = all.indexOf(here); return <li key={p} className={i < at || (!now && p === 'reply') ? 'done' : i === at ? 'now' : ''}>{p === 'reply' ? (now ? 'Reply' : `Reply ${status}`) : p}</li>; })}</ol>
      {index === 0 && trip === 0 && stop === 0 && <p className="guide">The browser asks for a page. At each stop, tell the server what happens next. Look at web.xml first.</p>}
      {now && !over && <section><h3>{now.question}</h3><ul className="choices">{now.options.map((o, i) => <li key={o}><button type="button" onClick={() => answer(i)}>{o}</button></li>)}</ul></section>}
      {!now && !last && !over && <button type="button" className="btn main" onClick={() => { setTrip(trip + 1); setStop(0); setNote(''); }}>Send the next request</button>}
      {!now && last && level.find && !over && (asked ? <section><h3>{level.find.shown}</h3><ul className="choices">{level.find.options.map((o, i) => <li key={o}><button type="button" onClick={() => find(i)}>{o}</button></li>)}</ul></section> : <button type="button" className="btn main" onClick={() => { setAsked(true); setNote(''); }}>Find what broke</button>)}
      <p role="status">{note}</p>
      {stop > 0 && <ul className="trail" aria-label="Notes of the journey">{stops.slice(0, stop).map((s, i) => <li key={i}><b>{s.place}</b> {s.note}</li>)}</ul>}
    </div>
  );
}
