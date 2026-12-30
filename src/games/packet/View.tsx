import { useMemo, useState } from 'react';
import type { GameProps } from '../score';
import { complete, deliver, missing, type Level, type Protocol, type Trip } from './engine';

type Choose = Extract<Level, { kind: 'choose' }>;
type Order = Extract<Level, { kind: 'order' }>;
export default function View(props: GameProps<Level>) {
  return props.level.kind === 'choose' ? <ChooseView {...props} level={props.level} /> : <OrderView {...props} level={props.level} />;
}

function ChooseView({ level, index, onMistake, onWin, over }: GameProps<Choose>) {
  const [at, setAt] = useState(0);
  const [trip, setTrip] = useState<{ protocol: Protocol; result: Trip } | null>(null);
  const m = level.missions[at]!;
  const send = (protocol: Protocol) => {
    const result = deliver(m, protocol, level.trip);
    setTrip({ protocol, result });
    if (!result.ok) onMistake(`${m.text}: you sent it over ${protocol}.`, m.why);
    else if (at === level.missions.length - 1) onWin(m.why);
  };
  const lane = (p: Protocol, about: string) => (
    <button type="button" className="lane" disabled={over || !!trip?.result.ok} onClick={() => send(p)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!trip?.result.ok && !over) send(p); }}><b>{p}</b><span>{about}</span></button>
  );
  return (
    <div className="packet">
      <p className="muted">Message {at + 1} of {level.missions.length}. One trip through the network takes {level.trip} ms.</p>
      <div className="message" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', m.text)}><strong>{m.text}</strong><span>{m.packets} packets. {m.need === 'fresh' ? `It must arrive within ${m.limit} ms.` : 'Every part must arrive, in the right order.'}</span></div>
      <div className="lanes" style={{ ['--n' as string]: 2 }}>{lane('TCP', 'Connects first, numbers the packets, and repeats lost ones')}{lane('UDP', 'Sends at once, and never looks back')}</div>
      {index === 0 && at === 0 && !trip && <p className="guide">Tap TCP or UDP. You can also drag the message to it. Then watch the packets.</p>}
      <div role="status">{trip && <div className="trip">
        <ol className="packets" aria-label="Packets that arrived">{trip.result.arrived.map((n, i) => <li key={n} style={{ ['--i' as string]: i }}>{n}</li>)}{Array.from({ length: m.packets }, (_, i) => i + 1).filter((n) => !trip.result.arrived.includes(n)).map((n) => <li key={n} className="lost"><span className="sr">lost: </span>{n}</li>)}</ol>
        <p>{trip.protocol}: {trip.result.time} ms. {trip.result.events.join('. ')}.</p>
        <p className={trip.result.ok ? 'good' : 'bad'}>{trip.result.ok ? `Delivered. ${m.why}` : trip.protocol === 'TCP' ? `Too late. It took ${trip.result.time} ms, and the limit is ${m.limit} ms.` : 'The message is broken. Something is missing, or in the wrong order.'}</p>
      </div>}</div>
      {trip?.result.ok && at < level.missions.length - 1 && !over && <button type="button" className="btn main" onClick={() => { setAt(at + 1); setTrip(null); }}>Next message</button>}
    </div>
  );
}

/** The same mixed order at every visit, so that a link shows the same level to everybody. */
export function mix<T extends { id: string }>(cards: T[]): T[] {
  const weight = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
  const out = [...cards].sort((a, b) => weight(a.id + a.id) - weight(b.id + b.id));
  return out.every((c, i) => c === cards[i]) ? out.reverse() : out;
}
function OrderView({ level, onMistake, onWin, over }: GameProps<Order>) {
  const [placed, setPlaced] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const all = useMemo(() => mix([...level.cards, ...(level.extra ?? [])]), [level]);
  const text = (id: string) => all.find((c) => c.id === id)!.text;
  const put = (id: string) => {
    const wrong = level.extra?.find((x) => x.id === id);
    if (wrong) { setNote(wrong.why); onMistake(`${wrong.text} was in your program.`, wrong.why); return; }
    const need = missing(level, placed, id);
    if (need.length) { const why = `First comes: ${need.map(text).join(', and ')}.`; setNote(`Not yet. ${need.length === 1 ? 'One step' : `${need.length} steps`} must come before this one. What does this line need?`); onMistake(`${text(id)} came too early.`, why); return; }
    const next = [...placed, id];
    setPlaced(next);
    setNote('');
    if (complete(level, next)) onWin('The order is right. Close comes last, when nobody needs the socket any more.');
  };
  return (
    <div className="packet order">
      <section onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (!over && all.some((c) => c.id === id) && !placed.includes(id)) put(id); }}>
        <h3>Your program</h3><ol className="program">{placed.map((id) => <li key={id} className="done"><code>{text(id)}</code></li>)}{!over && <li className="now empty">Step {placed.length + 1}</li>}</ol></section>
      {!over && <section><h3>Steps</h3><ul className="cards">{all.filter((c) => !placed.includes(c.id)).map((c) => <li key={c.id}><button type="button" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)} onClick={() => put(c.id)}><code>{c.text}</code></button></li>)}</ul></section>}
      <p role="status">{note}</p>
    </div>
  );
}
