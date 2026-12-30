import { useState } from 'react';
import { updatePeriod, usePeriodState } from '../app/store';
import type { Period } from '../app/types';
import { Sheet } from './Sheet';
import { Code, CopyButton, Rich } from './Text';

export function Hints({ period, open, onClose, onUse }: { period: Period; open: boolean; onClose: () => void; onUse: (code: Record<string, string>) => void }) {
  const state = usePeriodState(period.id);
  const [sure, setSure] = useState(false);
  const shown = state.hints ?? 0;
  const solution = shown >= 3 || (state.fails ?? 0) >= 3;
  const own = period.files.filter((f) => !f.readOnly);
  return (
    <Sheet open={open} onClose={() => { setSure(false); onClose(); }} title="Hints">
      <p className="muted">Open one hint at a time. Hints never stop you from passing. Your Report Card counts them.</p>
      <ol className="hints">{period.hints.slice(0, shown).map((h, i) => <li key={i}>{i === 2 ? <Code code={h} /> : <Rich text={h} />}</li>)}</ol>
      {shown < 3 && (
        <button type="button" className="btn main" onClick={() => updatePeriod(period.id, { hints: shown + 1, started: true })}>
          {['Show hint 1: the idea', 'Show hint 2: the place', 'Show hint 3: most of the code'][shown]}
        </button>
      )}
      {solution && !state.solution && <button type="button" className={shown < 3 ? 'link' : 'btn'} onClick={() => updatePeriod(period.id, { solution: true })}>Show the solution</button>}
      {!solution && <p className="muted">The solution opens after hint 3, or after three runs that did not pass.</p>}
      {state.solution && (
        <section className="solution">
          <h3>Solution</h3>
          <p>Read it line by line. Then close this window and write it yourself. You remember it better that way.</p>
          {own.map((f) => <Code key={f.name} label={f.name} code={f.solution} copy />)}
          {sure ? (
            <div className="row"><span>Replace your code?</span>
              <button type="button" className="btn small" onClick={() => { onUse(Object.fromEntries(own.map((f) => [f.name, f.solution]))); setSure(false); onClose(); }}>Yes, replace it</button>
              <button type="button" className="link" onClick={() => setSure(false)}>No</button></div>
          ) : <button type="button" className="link" onClick={() => setSure(true)}>Put the solution in the editor</button>}
          <CopyButton label="Copy all files" text={own.map((f) => `// ${f.name}\n${f.solution}`).join('\n\n')} />
        </section>
      )}
    </Sheet>
  );
}
