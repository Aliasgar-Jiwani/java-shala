import { periodsOf, UNITS } from '../app/content';
import { markOf, useStore } from '../app/store';

/** How each wire hangs, in percent of the box: left end, right end, and how deep it falls. */
const WIRES: [number, number, number][] = [[-4, 22, 20], [30, -6, 34], [2, 52, 30], [62, 10, 36], [34, 66, 34]];
/** Moves the bulbs of each wire a little to the side, so that they do not hang in columns. */
const SHIFT = [-0.28, 0.2, -0.05, 0.32, 0.08];
const ONE: [number, number, number] = [10, 10, 60];

/**
 * The lights of the fest: one wire for each unit and one bulb for each period. A passed period is a light that is on.
 * It repeats what the page says in words, so screen readers skip it.
 */
export function Lights({ unit, next }: { unit?: number; next?: string }) {
  const periods = useStore((s) => s.periods);
  const units = unit ? UNITS.filter((u) => u.unit === unit) : UNITS;
  return (
    <div className={`lights${unit ? ' one' : ''}`} aria-hidden>
      {units.map((u, i) => {
        const [a, b, deep] = unit ? ONE : WIRES[i]!;
        const y = (t: number) => a + (b - a) * t + 4 * deep * t * (1 - t);
        return (
          <div key={u.unit} className={`wire u${u.unit}`}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d={`M0 ${a} Q50 ${(a + b) / 2 + 2 * deep} 100 ${b}`} /></svg>
            {periodsOf(u.unit).map((p, k) => {
              const t = (k + 0.5 + (unit ? 0 : SHIFT[i]!)) / 8;
              const on = markOf(periods[p.id]) === 'passed';
              return <i key={p.id} className={on ? 'on' : p.id === next ? 'soon' : ''} style={{ left: `${t * 100}%`, top: `${y(t)}%` }} />;
            })}
          </div>
        );
      })}
    </div>
  );
}

/** Tents, a gate and a big wheel behind the ticket on the home page. */
export function Skyline() {
  const spokes = [0, 45, 90, 135];
  return (
    <svg className="skyline" viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <g className="far">
        <circle cx="1130" cy="112" r="84" fill="none" strokeWidth="5" /><circle cx="1130" cy="112" r="64" fill="none" strokeWidth="2" />
        {spokes.map((d) => <path key={d} d="M1046 112h168" strokeWidth="3" transform={`rotate(${d} 1130 112)`} />)}
        {[...spokes, 180, 225, 270, 315].map((d) => <circle key={d} className="cabin" cx={1130 + 84 * Math.cos((d * Math.PI) / 180)} cy={112 + 84 * Math.sin((d * Math.PI) / 180)} r="9" />)}
        <path d="M1130 112l-46 108M1130 112l46 108" strokeWidth="6" />
      </g>
      <path className="near" d="M0 220v-42l70-50 70 50v42zM128 220v-58l92-72 92 72v58zM300 220v-34l58-40 58 40v34zM860 220v-40l66-46 66 46v40zM1240 220v-54l86-68 86 68v54zM1390 220v-34l50-34v68z" />
      <path className="near" d="M560 220V92h26v-14q74-52 148 0v14h26v128h-30V128q-70-44-140 0v92z" />
      <path className="flag" d="M220 90V58l26 9-26 9M926 134v-28l22 8-22 8M1326 98V66l26 9-26 9M660 53V22l26 9-26 9" />
      <path className="ground" d="M0 212h1440v8H0z" />
    </svg>
  );
}

/** A small picture for each game. */
export function GameArt({ id }: { id: string }) {
  const seat = (x: number, y: number, cls = '') => <path key={`${x}${y}`} className={cls} d={`M${x} ${y}h20a4 4 0 0 1 4 4v14h-28v-14a4 4 0 0 1 4-4zM${x - 7} ${y + 12}h5v12h24v-12h5v18h-34z`} />;
  return (
    <svg className="game-art" viewBox="0 0 240 130" aria-hidden>
      {id === 'memory' && <>
        <rect className="a" x="24" y="20" width="58" height="24" rx="4" /><rect className="a" x="24" y="53" width="58" height="24" rx="4" /><rect className="a" x="24" y="86" width="58" height="24" rx="4" />
        <path className="line" d="M82 32C120 32 120 40 150 40M82 65C120 65 118 46 150 46M82 98h66" />
        <circle className="hot" cx="172" cy="43" r="22" /><circle className="a" cx="170" cy="98" r="18" /><circle className="ghost" cx="214" cy="80" r="14" />
      </>}
      {id === 'lastseat' && <>
        {[42, 82, 122, 162, 202].map((x) => seat(x - 10, 18, 'dim'))}{[42, 82, 162, 202].map((x) => seat(x - 10, 60, 'dim'))}{seat(112, 60, 'hot')}
        <path className="line" d="M52 118h52M188 118h-52M98 112l8 6-8 6M142 112l-8 6 8 6" />
      </>}
      {id === 'packet' && <>
        <rect className="a" x="16" y="42" width="34" height="46" rx="5" /><rect className="a" x="190" y="42" width="34" height="46" rx="5" />
        <path className="line dash" d="M56 65h128" />
        <path className="hot" d="M68 52h34v26H68z" /><path className="cut" d="M68 53l17 14 17-14" /><path className="hot" d="M146 52h34v26h-34z" /><path className="cut" d="M146 53l17 14 17-14" />
        <path className="line" d="M116 57l16 16M132 57l-16 16" />
      </>}
      {id === 'layout' && <>
        <rect className="a" x="44" y="12" width="152" height="106" rx="7" /><rect className="hot" x="52" y="32" width="136" height="16" rx="3" /><rect className="dim2" x="52" y="53" width="30" height="38" rx="3" /><rect className="hot" x="87" y="53" width="66" height="38" rx="3" /><rect className="dim2" x="158" y="53" width="30" height="38" rx="3" /><rect className="dim2" x="52" y="96" width="136" height="14" rx="3" />
        <circle className="hot" cx="55" cy="22" r="3.5" /><circle className="hot" cx="67" cy="22" r="3.5" />
      </>}
      {id === 'request' && <>
        <rect className="a" x="16" y="34" width="62" height="54" rx="6" /><path className="cut" d="M16 48h62" /><path className="line" d="M82 52h30M106 46l7 6-7 6M113 76H83M89 70l-7 6 7 6" />
        <circle className="hot" cx="140" cy="62" r="24" /><path className="cut" d="M130 62l7 8 14-16" /><path className="line" d="M164 62h22M180 56l7 6-7 6" /><rect className="a" x="192" y="38" width="34" height="50" rx="4" /><path className="cut" d="M199 50h20M199 60h20M199 70h12" />
      </>}
    </svg>
  );
}
