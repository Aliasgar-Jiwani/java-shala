import { useEffect } from 'react';
import { link } from '../app/router';
import { Page } from '../components/Shell';
import { GLOSSARY } from '../content/help';
import { RULES } from '../runner/errors';

export default function Help({ part, item }: { part?: string; item?: string }) {
  useEffect(() => {
    const target = document.getElementById(item ? `error-${item}` : part ?? '');
    if (!target) { scrollTo(0, 0); return; }
    if (target instanceof HTMLDetailsElement) target.open = true;
    target.scrollIntoView({ block: 'start' });
  }, [part, item]);
  return (
    <Page className="help" band={<>
      <h1>Help</h1>
      <nav className="units" aria-label="Parts of this page"><a href={link('help', 'use')}>How to use</a><a href={link('help', 'errors')}>Common errors</a><a href={link('help', 'words')}>Word list</a><a href={link('help', 'licences')}>Licences</a></nav></>}>
      <section id="use"><h2>How to use JavaShala</h2>
        <ol><li>Open a period from the <strong>Timetable</strong>. You may open any period, in any order.</li><li><strong>Learn:</strong> read the short lesson and answer one question.</li><li><strong>Code:</strong> change the program and press <strong>Run</strong>.</li><li><strong>Result:</strong> look at the output and the checks. If a check fails, it tells you where to look.</li><li>Stuck? Open the <strong>hints</strong>, one at a time.</li></ol>
        <h3>School words</h3><dl className="words"><dt>Classroom</dt><dd>A unit of the syllabus</dd><dt>Period</dt><dd>One task, 12 to 20 minutes</dd><dt>Lab</dt><dd>Games</dd><dt>Exam Hall</dt><dd>Notes, questions and quizzes</dd><dt>Rough Notebook</dt><dd>A place for your own programs</dd><dt>Report Card</dt><dd>Your progress and a PDF for your teacher</dd></dl>
        <h3>Where your program runs</h3><p>Most programs run on a Java server on the internet, like in other online compilers. Nothing is downloaded, and the result comes in a few seconds. Programs with a window or a database run on JavaShala's own server, and you see their window live. A window closes by itself if nobody uses it for a while. If a server is busy or does not answer, the program runs inside your browser. For that, about 17 MB of Java must arrive once. It stays in your browser.</p>
        <h3>Without internet</h3><p>Pages that you have opened before also work without internet: lessons, notes, questions and games. Running Java needs the internet.</p>
        <h3>Keyboard</h3><dl className="words"><dt>Ctrl + Enter</dt><dd>Run</dd><dt>Ctrl + K</dt><dd>Search</dd><dt>Alt + ← and Alt + →</dt><dd>Previous and next period</dd><dt>Esc, then Tab</dt><dd>Leave the code editor or a program window</dd><dt>Esc</dt><dd>Close a window</dd></dl>
        <h3>Your data</h3><p>There is no login. Your code and progress are saved in this browser only. When you press Run, your code goes to <a href="https://godbolt.org">Compiler Explorer</a>, a free public service that runs it. Your name and progress are not sent. Do not write passwords or private data in your programs. Save a backup in the <a href={link('report')}>Report Card</a> if you change your phone or PC.</p></section>
      <section id="errors"><h2>Common errors</h2><p>Always fix the first error first. One mistake can cause many messages.</p>
        {RULES.map((r) => <details key={r.id} id={`error-${r.id}`}><summary><code>{r.name}</code></summary><p><strong>{r.title}.</strong> {r.what}</p><p><strong>Try this:</strong> {r.fix}</p></details>)}</section>
      <section id="words"><h2>Word list</h2><dl className="words">{GLOSSARY.map(([w, m]) => <div key={w}><dt>{w}</dt><dd>{m}</dd></div>)}</dl></section>
      <section id="licences"><h2>Licences</h2>
        <p>Most programs run on <a href="https://godbolt.org">Compiler Explorer</a>, a public service by Matt Godbolt and its contributors. In the browser, Java runs with <a href="https://cheerpj.com">CheerpJ</a> by Leaning Technologies, which is loaded from its own server. The compiler is <code>javac</code> from OpenJDK 8, under the GNU General Public License version 2 with the Classpath Exception. The database is HSQLDB. The fonts are Anek Latin, Mukta and JetBrains Mono, under the SIL Open Font License.</p>
        <p><a href="./licences/README.txt">Read all licence notices</a></p></section>
    </Page>
  );
}
