import { useState } from 'react';
import type { GameProps } from '../score';
import { advice, build, judge, start, type Level, type Manager, type Part, type Rects, type Region, type Setup } from './engine';

const REGIONS: Region[] = ['NORTH', 'WEST', 'CENTER', 'EAST', 'SOUTH'];
const code = (s: Setup) => `setLayout(new ${s.manager}(${s.manager === 'GridLayout' ? `${s.rows}, ${s.cols}` : ''}))`;

function Picture({ level, rects, width, height, title }: { level: Level; rects: Rects; width: number; height: number; title: string }) {
  const parts = [...level.parts, ...(level.panel?.parts ?? [])];
  const box = level.panel && rects[level.panel.id];
  return (
    <figure className="picture"><figcaption>{title}</figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title}: ${parts.filter((p) => rects[p.id]).map((p) => p.label).join(', ')}`}>
        <rect className="frame" width={width} height={height} />
        {box && <rect className="panel-box" x={box.x} y={box.y} width={box.w} height={box.h} />}
        {parts.map((p) => { const r = rects[p.id]; return r && <g key={p.id}><rect className="part" x={r.x + 1} y={r.y + 1} width={Math.max(0, r.w - 2)} height={Math.max(0, r.h - 2)} rx="3" /><text x={r.x + r.w / 2} y={r.y + r.h / 2} dominantBaseline="central" textAnchor="middle">{p.label}</text></g>; })}
      </svg></figure>
  );
}

function Controls({ name, target, parts, setup, choices, onChange }: { name: string; target: string; parts: Part[]; setup: Setup; choices: Manager[]; onChange: (s: Setup) => void }) {
  const [held, setHeld] = useState(parts[0]!.id);
  const place = (id: string, r: Region) => {
    onChange({ ...setup, regions: { ...setup.regions, [id]: r } });
    const rest = parts.find((p) => p.id !== id && !setup.regions[p.id]);
    if (rest) setHeld(rest.id);
  };
  const count = (key: 'rows' | 'cols', text: string) => (
    <div className="counter"><span>{text}</span><button type="button" className="btn small" aria-label={`Fewer ${text}`} disabled={setup[key] <= 1} onClick={() => onChange({ ...setup, [key]: setup[key] - 1 })}>-</button><output>{setup[key]}</output><button type="button" className="btn small" aria-label={`More ${text}`} disabled={setup[key] >= 6} onClick={() => onChange({ ...setup, [key]: setup[key] + 1 })}>+</button></div>
  );
  return (
    <fieldset className="controls"><legend>{name}</legend>
      <div className="filter" role="group" aria-label="Layout manager">{choices.map((m) => <button key={m} type="button" aria-pressed={setup.manager === m} onClick={() => onChange({ ...setup, manager: m })}>{m}</button>)}</div>
      {setup.manager === 'GridLayout' && <div className="row">{count('rows', 'rows')}{count('cols', 'columns')}</div>}
      {setup.manager === 'BorderLayout' && <>
        <p>Tap a part, and then a region. You can also drag it.</p>
        <div className="parts">{parts.map((p) => <button key={p.id} type="button" draggable aria-pressed={held === p.id} onDragStart={(e) => { setHeld(p.id); e.dataTransfer.setData('text/plain', p.id); }} onClick={() => setHeld(p.id)}>{p.label}<small>{setup.regions[p.id] ?? 'no region'}</small></button>)}</div>
        <div className="regions">{REGIONS.map((r) => <button key={r} type="button" className={r.toLowerCase()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (parts.some((p) => p.id === id)) place(id, r); }} onClick={() => place(held, r)}>{r}<small>{parts.filter((p) => setup.regions[p.id] === r).map((p) => p.label).join(', ')}</small></button>)}</div></>}
      <p className="java"><code>{target}.{code(setup)};</code></p>
    </fieldset>
  );
}

export default function View({ level, index, onMistake, onWin, over }: GameProps<Level>) {
  const [outer, setOuter] = useState(() => start(level.choices));
  const [inner, setInner] = useState(() => start(level.choices));
  const [size, setSize] = useState(100);
  const [note, setNote] = useState('');
  const panel = level.panel ? inner : undefined;
  const w = (level.width * size) / 100, h = (level.height * size) / 100;
  const check = () => {
    const { small, big } = judge(level, outer, panel);
    if (small && big) { setNote(''); onWin(`The window fits in every size. ${level.tip}`); return; }
    if (small) { setNote('It fits in this size. Move the size slider: in a bigger window it looks different.'); onMistake('Your design fitted only in one size.', level.tip); return; }
    setNote(advice(level, outer, panel));
    onMistake(`You tried ${code(outer)}${panel ? ` with ${code(panel)} in the panel` : ''}.`, level.tip);
  };
  const outerParts = level.panel ? [...level.parts, { id: level.panel.id, label: 'Panel', w: 0, h: 0 }] : level.parts;
  return (
    <div className="layout-match">
      <div className="pictures"><Picture level={level} rects={build(level, level.answer.window, level.answer.panel, w, h)} width={w} height={h} title="Rebuild this" /><Picture level={level} rects={build(level, outer, panel, w, h)} width={w} height={h} title="Your window" /></div>
      <label className="size">Window size<input type="range" min={100} max={170} value={size} onChange={(e) => setSize(Number(e.target.value))} /></label>
      {index === 0 && !over && <p className="guide">Choose another layout, and look at your window. Then press Check.</p>}
      {!over && <><Controls name="Window" target="frame" parts={outerParts} setup={outer} choices={level.choices} onChange={(s) => { setOuter(s); setNote(''); }} />
        {level.panel && <Controls name="Panel inside" target="panel" parts={level.panel.parts} setup={inner} choices={level.choices} onChange={(s) => { setInner(s); setNote(''); }} />}
        <button type="button" className="btn main" onClick={check}>Check</button></>}
      <p role="status">{note}</p>
    </div>
  );
}
