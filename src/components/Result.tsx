import { Check, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Period } from '../app/types';
import { explain } from '../runner/errors';
import { java, type Run } from '../runner/java';
import { LiveWindow } from './LiveWindow';
import { PracticeBrowser } from './PracticeBrowser';
import { Stage } from './Stage';

const PHASES = [['runtime', 'Start Java'], ['compile', 'Compile'], ['run', 'Run'], ['check', 'Check']] as const;

/** Java itself is ready to work, but its files hardly arrive. A good connection brings 1,000 KB per second and more. */
const isSlow = (run: Run) => run.speed !== undefined && run.speed < 60 && run.open > 0 && run.seconds >= 15;

/** Parts that every start needs are not on this device yet. */
const isLoading = (run: Run) => run.open > 0 && run.have < run.need;
function timeLeft(run: Run) {
  if (!isLoading(run) || !run.speed || run.seconds < 20) return '';
  const minutes = Math.ceil(((run.need - run.have) * 1024) / run.speed / 60);
  return `, about ${minutes} minute${minutes === 1 ? '' : 's'} left`;
}

const MORE_PARTS = 'Downloading more parts of Java that this program needs. They are kept on this device…';

export function statusText(run: Run, period?: Period): string {
  if (run.active) {
    if (run.stopping) return 'Stopping the program…';
    if (run.remote && run.phase === 'runtime') return run.seconds < 9 ? 'Running your program on the Java server…' : 'The Java server is slower than usual. Please wait…';
    if (run.live && run.phase === 'runtime') return run.busy ? (run.place > 1 ? `Many students run a program now. ${run.place - 1} ${run.place === 2 ? 'is' : 'are'} before you…` : 'Many students run a program now. You are next…') : run.seconds < 5 ? 'Starting your program on the Java server…' : 'The Java server is waking up. This takes a few seconds…';
    if (run.open > 0 && navigator.onLine === false) return 'No internet connection. The download of Java goes on as soon as it is back.';
    if (run.phase === 'runtime' || (run.cold && run.phase === 'compile')) {
      if (isLoading(run) && (run.wire > 0.1 || !run.more)) return `Downloading ${run.more ? 'more parts of Java for this program' : 'Java to this device'}: ${run.have.toFixed(1)} of ${run.need.toFixed(1)} MB`;
      if (!run.cold || run.phase === 'compile') return run.loading >= 3 ? MORE_PARTS : 'Compiling your program…';
      if (run.open > 0 && run.wire > 0.2) return MORE_PARTS;
      return run.seconds < 2 ? 'Getting Java ready…' : 'Starting Java…';
    }
    if (run.loading >= 3 && !run.window && !run.server) return MORE_PARTS;
    if (run.phase === 'compile') return 'Compiling your program…';
    if (run.phase === 'check') return 'Checking your work…';
    if (run.window) return 'The program window is open. Close it or press Stop to finish.';
    if (run.server) return 'The practice server is running. Try the page. Press Stop to finish.';
    if (run.long) return 'Still running. If it never ends, press Stop. Your code stays safe.';
    return 'The program is running…';
  }
  switch (run.result) {
    case undefined: return '';
    case 'compile-error': return 'The program did not compile, so it could not run.';
    case 'failed': return run.message?.includes('CheerpJ') ? 'Java could not be loaded. Check the internet connection, and then press Run again.' : `Java could not start. ${run.message ?? ''}`;
    case 'lost': return 'The connection to the Java server was lost. Press Run again.';
    case 'no-start': case 'runner-error': return `Java stopped unexpectedly. Press Run again. ${run.message ?? ''}`;
    case 'stopped': case 'restarted':
      if (run.limit) return 'Stopped after 2,000 lines of output. Is there a loop that never ends?';
      if (run.timeUp && !run.checks.length) return 'Stopped, because the program did not end by itself. Is there a loop that never ends?';
      if (!run.checks.length) return 'Stopped. Your code is still here.';
  }
  if (!period) return run.result === 'exception' ? 'The program ended with an exception.' : `Finished in ${(run.ms / 1000).toFixed(1)} s.`;
  const good = run.checks.filter((c) => c.ok).length;
  if (run.checks.length && good === period.checks.length) return 'All checks passed. Well done!';
  return run.checks.length ? `${good} of ${period.checks.length} checks passed.` : 'The program ended, but the checks could not run.';
}

/** Shown only when the files of Java really arrive slowly. The speed is measured, not guessed. */
function SlowHelp({ run }: { run: Run }) {
  return (
    <section className="slow-help">
      <h3>Why does Java come to this device?</h3>
      <p>{run.instead ? 'The Java server did not answer, so your browser runs the program this time.' : 'Programs with a window or a database run inside your browser.'} Parts of Java must be here for that, and your internet connection reaches their server very slowly at the moment. Your code and your device are fine.</p>
      <ul>
        <li><strong>You can wait.</strong> Leave this tab open and read the lesson. Every part that has arrived is kept, also if you load the page again.</li>
        <li><strong>Faster:</strong> use another internet connection for the first run, such as a phone hotspot. After that, Java is on your device.</li>
      </ul>
    </section>
  );
}

type Props = { run: Run; period?: Period; onLine?: (file: string, line: number) => void; children?: React.ReactNode };
export function Result({ run, period, onLine, children }: Props) {
  const out = useRef<HTMLPreElement>(null);
  const stick = useRef(true);
  useEffect(() => { if (out.current && stick.current) out.current.scrollTop = out.current.scrollHeight; }, [run.output]);
  const preparing = run.active && ['runtime', 'compile'].includes(run.phase);
  const now = PHASES.findIndex(([p]) => p === run.phase);
  const passed = !!period && run.checks.length === period.checks.length && run.checks.every((c) => c.ok);
  const bad = run.result === 'compile-error' || run.result === 'failed' || run.result === 'no-start' || (!run.active && !!run.result && !!period && !passed);
  const first = run.problems[0];
  const help = first && explain(first);
  const noJava = run.result === 'failed' || run.result === 'no-start';
  return (
    <div className="result">
      {run.active && !run.remote && (
        <ol className="phases" aria-hidden>{PHASES.filter(([p]) => period || p !== 'check').map(([p, name], i) => (
          <li key={p} className={i < now ? 'done' : i === now ? 'now' : ''}>{name}</li>
        ))}</ol>
      )}
      {period && !run.active && !run.result && <div className="empty-output"><h3>Your output appears here</h3><p>Finish the code, then press Run. The checks below show what the fest committee expects.</p></div>}
      <p role="status" className={`${period && !run.active && !run.result ? 'sr ' : ''}status ${passed ? 'good' : bad ? 'bad' : run.active ? 'busy' : 'idle'}`}>{statusText(run, period) || 'Press Run to see what your program does.'}</p>
      {preparing && isLoading(run) && <progress className="load" aria-label="Java on this device" max={run.need} value={run.have} />}
      {preparing && run.seconds >= 3 && <p className="seconds" aria-hidden>{run.seconds} seconds{isSlow(run) && `, ${run.speed} KB per second`}{timeLeft(run)}</p>}
      {run.timeUp && !run.active && run.checks.length > 0 && <p className="muted">A window closes by itself if nobody uses it for a while. Press Run to open it again.</p>}
      {preparing && !run.live && run.checks.length > 0 && <p>Your program is compiled, and the results of its checks are below. The window opens when Java is ready.</p>}
      {preparing && isSlow(run) && <SlowHelp run={run} />}
      {period && !run.active && !run.result && (
        <section className="goal"><h3>Checks <span>{period.checks.length} to pass</span></h3><ul>{period.checks.map((c) => <li key={c.id}>{c.label}</li>)}</ul></section>
      )}
      {run.window && (run.live ? <LiveWindow /> : <Stage />)}
      {run.server && run.active && <PracticeBrowser run={run} home={run.server} />}

      {help && (
        <section className="problem" aria-label="What went wrong">
          <h3>{help.title}</h3>
          {help.line > 0 && help.file && <p className="where">{help.file}, line {help.line}</p>}
          <p>{help.what}</p>
          <p><strong>Try this:</strong> {help.fix}</p>
          <p className="original"><span>Java says:</span> <code>{help.original}</code></p>
          <div className="row">
            {onLine && help.line > 0 && help.file && <button type="button" className="btn small" onClick={() => onLine(help.file, help.line)}>Back to code, line {help.line}</button>}
            {run.problems.length > 1 && first.kind === 'compile' && <span className="muted">There are {run.problems.length} errors. Fix this one first.</span>}
          </div>
        </section>
      )}
      {run.misfit && <section className="problem"><h3>The checks do not fit your code</h3><p>A class or method that the checks need has another name or other parameters. Compare your code with the starter code.</p><p className="original"><span>Java says:</span> <code>{run.misfit}</code></p></section>}

      {run.output.length > 0 && (
        <section>
          <h3>Output</h3>
          <pre className="output" ref={out} tabIndex={0} aria-label="Output of the program"
            onScroll={(e) => { const t = e.currentTarget; stick.current = t.scrollHeight - t.scrollTop - t.clientHeight < 30; }}>
            {run.output.map((o, i) => (o.err ? <span key={i} className="err">{o.text}</span> : o.text))}
          </pre>
        </section>
      )}
      {period && run.checks.length > 0 && (
        <section>
          <h3>Checks</h3>
          <ul className="checks">{period.checks.map((c) => {
            const r = run.checks.find((x) => x.id === c.id);
            return (
              <li key={c.id} className={!r ? 'wait' : r.ok ? 'ok' : 'no'}>
                {r ? (r.ok ? <Check aria-label="Passed:" /> : <X aria-label="Not yet:" />) : <span className="dot" />}
                <div>
                  <span>{c.label}</span>
                  {r && !r.ok && (
                    <dl><dt>Expected</dt><dd>{r.expected}</dd><dt>What happened</dt><dd>{r.got}</dd><dt>Where to look</dt><dd>{c.failHelp}</dd></dl>
                  )}
                </div>
              </li>
            );
          })}</ul>
        </section>
      )}
      {noJava && period && (
        <section className="problem">
          <h3>You can still learn without Java here</h3>
          <p>The lesson, the question, the hints and the solution work offline. This is what the finished program should do:</p>
          <ul>{period.checks.map((c) => <li key={c.id}>{c.label}</li>)}</ul>
        </section>
      )}
      {children}
    </div>
  );
}
export const stopJava = () => java.stop();
