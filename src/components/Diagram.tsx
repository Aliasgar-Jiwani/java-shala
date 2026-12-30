import { ChevronRight } from 'lucide-react';
import { useState } from 'react';

/** "flow: a | b | c", "tree: top | second ; second | third", "layout: BorderLayout" or "race". */
export function Diagram({ spec }: { spec: string }) {
  if (spec === 'race') return <Race />;
  const [kind, rest] = [spec.slice(0, spec.indexOf(':')), spec.slice(spec.indexOf(':') + 1)];
  const parts = rest.split('|').map((p) => p.trim());
  if (kind === 'flow') {
    return (
      <ol className="flow">{parts.map((p, i) => <li key={p + i}>{i > 0 && <ChevronRight aria-hidden />}<span>{p}</span></li>)}</ol>
    );
  }
  if (kind === 'tree') {
    return (
      <div className="tree">{parts.map((row, i) => (
        <div key={i} className="tree-row">{row.split(';').map((x) => <span key={x}>{x.trim()}</span>)}</div>
      ))}</div>
    );
  }
  return (
    <div className="borderlayout" role="img" aria-label="BorderLayout: North on top, South at the bottom, West and East at the sides, Center in the middle">
      <span>NORTH</span><span>WEST</span><span className="mid">CENTER takes the rest</span><span>EAST</span><span>SOUTH</span>
    </div>
  );
}

/** Period 2.7: the student moves both threads step by step. */
const STEPS = ['Is a seat free?', 'Sell it: seats - 1', 'Finished'];
function Race() {
  const [safe, setSafe] = useState(false);
  const [at, setAt] = useState<[number, number]>([0, 0]);
  const [saw, setSaw] = useState<[boolean | null, boolean | null]>([null, null]);
  const [seats, setSeats] = useState(1);
  const reset = (s = safe) => { setSafe(s); setAt([0, 0]); setSaw([null, null]); setSeats(1); };
  const inside = (t: 0 | 1) => at[t] === 1;
  const blocked = (t: 0 | 1) => safe && at[t] === 0 && inside(t === 0 ? 1 : 0);
  const move = (t: 0 | 1) => {
    const next: [number, number] = [...at];
    if (at[t] === 0) {
      const free = seats > 0;
      const s: [boolean | null, boolean | null] = [...saw];
      s[t] = free;
      setSaw(s);
      next[t] = free ? 1 : 2;
    } else { setSeats(seats - 1); next[t] = 2; }
    setAt(next);
  };
  const done = at[0] === 2 && at[1] === 2;
  const sold = [0, 1].filter((t) => at[t as 0 | 1] === 2 && saw[t as 0 | 1]).length;
  return (
    <div className="race">
      <p><strong>Seats: {seats}</strong>. Move the threads in any order. Can you sell the seat twice?</p>
      <div className="race-lanes">{([0, 1] as const).map((t) => (
        <div key={t}>
          <h3>Counter {t ? 'B' : 'A'}</h3>
          <ol>{STEPS.map((s, i) => <li key={s} className={at[t] === i ? 'now' : at[t] > i ? 'done' : ''}>{s}{i === 0 && saw[t] !== null && <em> {saw[t] ? 'yes' : 'no'}</em>}</li>)}</ol>
          <button type="button" className="btn small" disabled={at[t] === 2 || blocked(t)} onClick={() => move(t)}>{blocked(t) ? 'Waits for the lock' : at[t] === 2 ? 'Finished' : 'Next step'}</button>
        </div>
      ))}</div>
      <p role="status" className={done ? (sold === 1 ? 'good' : 'bad') : ''}>{done && (sold === 2 ? `Sold twice! Both threads saw a free seat, and seats is ${seats}.` : 'Sold once. Reset, and try another order.')}</p>
      <div className="row">
        <button type="button" className="link" onClick={() => reset()}>Reset</button>
        <label className="tick"><input type="checkbox" checked={safe} onChange={(e) => reset(e.target.checked)} /> Use synchronized</label>
      </div>
    </div>
  );
}
