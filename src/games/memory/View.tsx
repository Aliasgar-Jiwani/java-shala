import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../score';
import { after, compareMarks, read, type Level } from './engine';

export default function View({ level, index, onMistake, onWin, over }: GameProps<Level>) {
  const [at, setAt] = useState(0);
  const [asking, setAsking] = useState(false);
  const [marked, setMarked] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [gone, setGone] = useState<string[]>([]);
  const line = level.lines[at];
  const end = at >= level.lines.length;
  const memory = useMemo(() => after(level, at), [level, at]);
  // While a question is open, the new object is already on the heap, but its arrow is missing.
  const next = asking && line ? after(level, at + 1) : memory;
  const objects = next.objects.filter((o) => !gone.includes(o));
  const run = () => {
    if (line?.ask) { setAsking(true); setNote(''); } else { setAt(at + 1); setNote(''); }
  };
  const answer = (o: string | null) => {
    if (!line?.ask || over) return;
    if (read(next, line.ask) === o) { setAsking(false); setAt(at + 1); setNote(`Right. ${line.why ?? ''}`); }
    else { setNote(`No, ${line.ask} does not point to ${o ?? 'null'}. Read the line once more.`); onMistake(`${line.code} You said: ${line.ask} points to ${o ?? 'null'}.`, line.why ?? ''); }
  };
  const collect = () => {
    const { forgot, wrong } = compareMarks(memory, marked);
    if (!forgot.length && !wrong.length) { setGone(marked); setNote(''); onWin(marked.length ? `The garbage collector may remove ${marked.join(' and ')}, because no variable leads there.` : 'Nothing can be removed. Every object is still reachable.'); return; }
    const text = wrong.length ? `A variable still leads to ${wrong.join(' and ')}. Follow the arrows.` : `One more object cannot be reached: start at the variables and follow every arrow.`;
    setNote(text);
    onMistake(wrong.length ? `You marked ${wrong.join(' and ')} as garbage.` : `You left ${forgot.join(' and ')} unmarked.`, wrong.length ? 'An object with a path from a variable is never removed.' : 'An object without a path from any variable is garbage, even if another lost object points to it.');
  };
  return (
    <div className="memory-view">
      <ol className="program" aria-label="Program">{level.lines.map((l, i) => <li key={i} className={i < at ? 'done' : i === at ? 'now' : ''} aria-current={i === at ? 'step' : undefined}><code>{l.code}</code></li>)}</ol>
      <Heap memory={memory} objects={objects} asking={asking ? line!.ask! : null} marking={end && !over} marked={marked} gone={gone}
        onObject={(o) => (asking ? answer(o) : end && setMarked(marked.includes(o) ? marked.filter((x) => x !== o) : [...marked, o]))} />
      <div className="move">
        {asking && <p><strong>Where does <code>{line!.ask}</code> point after this line?</strong> Tap an object{index === 0 && ', or drag the variable to it'}.</p>}
        {asking && <button type="button" className="btn" onClick={() => answer(null)}>It points to nothing (null)</button>}
        {!asking && !end && <button type="button" className="btn main" onClick={run}>Run this line</button>}
        {end && !over && <><p><strong>Which objects may the garbage collector remove?</strong> Tap them. There can be none.</p><button type="button" className="btn main" onClick={collect}>Collect garbage</button></>}
        <p role="status">{note}</p>
      </div>
    </div>
  );
}

type HeapProps = { memory: ReturnType<typeof after>; objects: string[]; asking: string | null; marking: boolean; marked: string[]; gone: string[]; onObject: (o: string) => void };
function Heap({ memory, objects, asking, marking, marked, gone, onObject }: HeapProps) {
  const box = useRef<HTMLDivElement>(null);
  const [arrows, setArrows] = useState<{ key: string; d: string }[]>([]);
  const vars = [...new Set([...Object.keys(memory.vars), ...(asking && !asking.includes('.') ? [asking] : [])])];
  const draw = useCallback(() => {
    const root = box.current;
    if (!root) return;
    const base = root.getBoundingClientRect();
    const find = (id: string) => root.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.getBoundingClientRect();
    const out: { key: string; d: string }[] = [];
    const line = (key: string, from: string, to: string, inside: boolean) => {
      const a = find(from), b = find(to);
      if (!a || !b) return;
      if (!inside) {
        const x1 = a.right - base.left, y1 = a.top + a.height / 2 - base.top, x2 = b.left - base.left - 3, y2 = b.top + b.height / 2 - base.top;
        out.push({ key, d: `M${x1} ${y1} C${x1 + (x2 - x1) / 2} ${y1} ${x1 + (x2 - x1) / 2} ${y2} ${x2} ${y2}` });
      } else {
        const side = b.right + 4 - base.left, x1 = a.right - base.left, y1 = a.top + a.height / 2 - base.top, y2 = b.top + b.height * (y1 > b.top - base.top ? 0.7 : 0.3) - base.top;
        const out2 = Math.max(x1, side) + 16 + Math.min(18, Math.abs(y1 - y2) / 8);
        out.push({ key, d: `M${x1} ${y1} C${out2} ${y1} ${out2} ${y2} ${side} ${y2}` });
      }
    };
    for (const [v, o] of Object.entries(memory.vars)) if (o) line(v, `var ${v}`, `obj ${o}`, false);
    for (const [owner, fields] of Object.entries(memory.fields)) for (const [f, o] of Object.entries(fields)) if (o && !gone.includes(owner)) line(`${owner}.${f}`, `field ${owner} ${f}`, `obj ${o}`, true);
    setArrows(out);
  }, [memory, gone]);
  useLayoutEffect(() => {
    draw();
    const w = new ResizeObserver(draw);
    if (box.current) w.observe(box.current);
    void document.fonts?.ready.then(draw);
    return () => w.disconnect();
  }, [draw, objects.length, vars.length]);
  return (
    <div className="heap" ref={box}>
      <svg aria-hidden><defs><marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" /></marker></defs>{arrows.map((a) => <path key={a.key} d={a.d} markerEnd="url(#tip)" />)}</svg>
      <section><h3>Variables</h3><ul>{vars.map((v) => (
        <li key={v}><span className={`var${asking === v ? ' asked' : ''}`} data-id={`var ${v}`} draggable={asking === v} onDragStart={(e) => e.dataTransfer.setData('text/plain', v)}><code>{v}</code>{v === asking ? ' ?' : memory.vars[v] ? <span className="sr"> points to {memory.vars[v]}</span> : ' null'}</span></li>
      ))}</ul></section>
      <section><h3>Heap (objects)</h3><ul>{objects.map((o) => {
        const fields = Object.entries(memory.fields[o] ?? {});
        const can = !!asking || marking;
        return (
          <li key={o} data-id={`obj ${o}`} className={`object${marked.includes(o) ? ' marked' : ''}`} onDragOver={(e) => asking && e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (asking) onObject(o); }}>
            <button type="button" disabled={!can} aria-pressed={marking ? marked.includes(o) : undefined} onClick={() => onObject(o)}>{o}{marked.includes(o) && <small> garbage</small>}</button>
            {(fields.length > 0 || asking?.includes('.')) && fields.map(([f, x]) => <span key={f} className="field-name" data-id={`field ${o} ${f}`}>{f}{x ? <span className="sr"> points to {x}</span> : ': null'}</span>)}
          </li>
        );
      })}</ul>{!objects.length && <p className="muted">Empty</p>}</section>
    </div>
  );
}
