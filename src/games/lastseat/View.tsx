import { useMemo, useState } from 'react';
import type { GameProps } from '../score';
import { allDone, badOrder, begin, current, deadlocked, finished, move, oversold, protect, swapLocks, waits, type Level, type State } from './engine';

export default function View(props: GameProps<Level>) {
  return props.level.goal === 'protect' ? <Protect {...props} /> : props.level.goal === 'order' ? <LockOrder {...props} /> : <Schedule {...props} />;
}

function Lanes({ level, s, children }: { level: Level; s: State; children?: (t: number) => React.ReactNode }) {
  return (
    <div className="lanes" style={{ ['--n' as string]: level.threads.length }}>{level.threads.map((th, t) => (
      <section key={th.name} className={waits(level, s, t) ? 'waiting' : ''}><h3>{th.name}</h3>
        <ol className="program">{th.steps.map((x, i) => <li key={i} className={i < s.at[t]! ? 'done' : i === s.at[t] ? 'now' : ''}><code>{x.text}</code>{x.do === 'check' && s.saw[t] !== null && <em> {s.saw[t] ? 'yes, free' : 'no, house full'}</em>}{x.do === 'read' && s.at[t]! > i && <em> n is {s.copy[t]}</em>}</li>)}</ol>
        {children?.(t)}</section>
    ))}</div>
  );
}
const Board = ({ s, seats }: { s: State; seats: number }) => <p className="board"><span>seats <b>{s.seats}</b></span><span>tickets sold <b>{s.sold}</b></span><span>at the start <b>{seats}</b></span></p>;

function Schedule({ level, index, onMistake, onWin, over }: GameProps<Level>) {
  const [past, setPast] = useState<State[]>([begin(level)]);
  const [note, setNote] = useState('');
  const s = past[past.length - 1]!;
  const stuck = deadlocked(level, s);
  const step = (t: number) => {
    const n = move(level, s, t);
    setPast([...past, n]);
    setNote('');
    if (level.goal === 'deadlock' && deadlocked(level, n)) onWin('Each thread holds one lock and waits for the other one. Nobody can move. This is a deadlock.');
    else if (allDone(level, n)) {
      if (level.goal === 'double' && oversold(level, n)) onWin(n.seats < 0 ? `Sold ${n.sold} tickets for ${level.seats} ${level.seats === 1 ? 'seat' : 'seats'}. The threads checked before the others had finished their sale.` : `${n.sold} tickets are sold, but the count went down only once. One update is lost.`);
      else { setNote(`This order is correct. It is good for the college, but not for this level. ${level.tip}`); onMistake('The threads finished without a problem.', level.tip); }
    }
  };
  return (
    <div className="lastseat">
      <Board s={s} seats={level.seats} />
      <Lanes level={level} s={s}>{(t) => <button type="button" className="btn wide" disabled={over || finished(level, s, t) || waits(level, s, t)} onClick={() => step(t)}>{finished(level, s, t) ? 'Finished' : waits(level, s, t) ? 'Waits for the lock' : `Move ${level.threads[t]!.name}`}</button>}</Lanes>
      {index === 0 && past.length === 1 && <p className="guide">Start with Counter A. It checks for a free seat. Then move Counter B before A sells.</p>}
      <p role="status">{note}{!over && stuck && level.goal !== 'deadlock' && 'Deadlock. Go back one step.'}</p>
      {!over && <div className="row"><button type="button" className="btn" disabled={past.length < 2} onClick={() => { setPast(past.slice(0, -1)); setNote(''); }}>One step back</button><button type="button" className="link" onClick={() => { setPast([begin(level)]); setNote(''); }}>Start again</button></div>}
    </div>
  );
}

/** Shows an order of moves that breaks the program, in words. */
function Proof({ level, order }: { level: Level; order: number[] }) {
  const rows = useMemo(() => { let s = begin(level); const out = order.map((t) => { const x = current(level, s, t)!; s = move(level, s, t); return `${level.threads[t]!.name}: ${x.text}`; }); return { out, s }; }, [level, order]);
  return <div className="proof"><p><strong>This order breaks it:</strong></p><ol>{rows.out.map((r, i) => <li key={i}><code>{r}</code></li>)}</ol><p>{deadlocked(level, rows.s) ? 'Now each thread waits for the other one: deadlock.' : `Now ${rows.s.sold} tickets are sold for ${level.seats} seat.`}</p></div>;
}

function Protect({ level, onMistake, onWin, over }: GameProps<Level>) {
  const [lines, setLines] = useState<number[]>([]);
  const [bad, setBad] = useState<number[] | null>(null);
  const [note, setNote] = useState('');
  const steps = level.threads[0]!.steps;
  const from = Math.min(...lines), to = Math.max(...lines);
  const gap = lines.length > 0 && to - from + 1 !== lines.length;
  const test = () => {
    setBad(null);
    if (gap) { setNote('One block has no gaps. Choose lines that stand together.'); return; }
    const fixed = lines.length ? protect(level, from, to) : level;
    const order = badOrder(fixed);
    if (order) { setBad(order); setNote(''); onMistake(lines.length ? `Only ${lines.map((i) => steps[i]!.text).sort().join(' and ')} was protected.` : 'Nothing was protected.', 'Checking and selling must be in the same synchronized block. Otherwise another thread comes in between.'); }
    else if (lines.some((i) => steps[i]!.do === 'print')) setNote('Safe in every order. But a block that is too big makes the other counter wait longer than needed. Which line can be outside?');
    else onWin('The game tried every order of moves. The seat is never sold twice. Greeting and printing stay outside, so the counters wait only a short time.');
  };
  const fixed = useMemo(() => (lines.length && !gap ? protect(level, from, to) : level), [level, lines, gap, from, to]);
  return (
    <div className="lastseat">
      <p>Both counters run the same lines. Tap the lines that go inside <code>synchronized (counter)</code>.</p>
      <ul className="program choose">{steps.map((x, i) => <li key={i} className={lines.includes(i) ? 'locked' : ''}><label><input type="checkbox" disabled={over} checked={lines.includes(i)} onChange={() => { setLines(lines.includes(i) ? lines.filter((y) => y !== i) : [...lines, i]); setBad(null); setNote(''); }} /><code>{x.text}</code></label></li>)}</ul>
      {!over && <button type="button" className="btn main" onClick={test}>Try every order</button>}
      <div role="status">{note && <p>{note}</p>}{bad && <Proof level={fixed} order={bad} />}</div>
    </div>
  );
}

function LockOrder({ level, onMistake, onWin, over }: GameProps<Level>) {
  const [swapped, setSwapped] = useState(false);
  const [bad, setBad] = useState<number[] | null>(null);
  const now = useMemo(() => (swapped ? swapLocks(level) : level), [level, swapped]);
  const test = () => {
    const order = badOrder(now);
    setBad(order);
    if (order) onMistake('Counter B takes the locks in another order than Counter A.', level.tip);
    else onWin('Both threads take the printer first. One of them waits at the start, but never with a lock in its hand. A deadlock is impossible.');
  };
  return (
    <div className="lastseat">
      <Lanes level={now} s={begin(now)} />
      {!over && <div className="row"><button type="button" className="btn" onClick={() => { setSwapped(!swapped); setBad(null); }}>Swap the first two lines of Counter B</button><button type="button" className="btn main" onClick={test}>Try every order</button></div>}
      <div role="status">{bad && <Proof level={now} order={bad} />}</div>
    </div>
  );
}
