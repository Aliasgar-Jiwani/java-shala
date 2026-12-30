import { Download, Play, Plus, Square, Trash2, WrapText } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useScreen, useScrollMemory } from '../app/router';
import { update, updateSettings, useStore, type State } from '../app/store';
import { save, zip } from '../app/zip';
import type { EditorHandle } from '../components/Editor';
import { Result } from '../components/Result';
import { Page } from '../components/Shell';
import { Sheet } from '../components/Sheet';
import { SymbolRow } from '../components/SymbolRow';
import { TEMPLATES } from '../content/templates';
import { needsBrowser } from '../runner/server';
import { java, useBusyElsewhere, useRun } from '../runner/java';

const Editor = lazy(() => import('../components/Editor'));
type Book = NonNullable<State['notebook']>;
const fresh = (i = 0): Book => { const t = TEMPLATES[i]!; return { files: t.files, open: t.files[0]!.name, stdin: t.stdin ?? '' }; };
export const setBook = (change: (b: Book) => Partial<Book>) => update((s) => { const b = s.notebook ?? fresh(); return { notebook: { ...b, ...change(b) } }; });

/** The class with main() starts the program. An applet has no main(). */
export function mainOf(files: { name: string; text: string }[]): string | null {
  const plain = (t: string) => t.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
  const f = files.find((x) => /static\s+(public\s+)?void\s+main\s*\(|public\s+static\s+void\s+main\s*\(/.test(plain(x.text))) ?? files.find((x) => /extends\s+J?Applet\b/.test(plain(x.text)));
  if (!f) return null;
  const text = plain(f.text);
  const pack = /^\s*package\s+([\w.]+)\s*;/m.exec(text)?.[1];
  const names = [...text.matchAll(/\b(?:class|enum|interface)\s+(\w+)[^{]*\{/g)];
  const at = Math.max(text.search(/void\s+main\s*\(/), text.search(/extends\s+J?Applet\b/));
  const name = names.filter((m) => m.index <= at).pop()?.[1] ?? f.name.replace('.java', '');
  return (pack ? `${pack}.` : '') + name;
}

export default function Notebook() {
  const book = useStore((s) => s.notebook) ?? fresh();
  const run = useRun('notebook');
  const busy = useBusyElsewhere('notebook');
  const screen = useScreen();
  const wrap = useStore((s) => s.settings.wrap);
  const editor = useRef<EditorHandle>(null);
  const resultBox = useRef<HTMLElement>(null);
  const [ask, setAsk] = useState<'' | 'new' | 'delete' | number>('');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [line, setLine] = useState<{ file: string; line: number } | null>(null);
  useScrollMemory('notebook');
  const program = book.files.map((f) => f.text).join('\n');
  const inBrowser = needsBrowser(program);
  useEffect(() => java.prepare(program), [inBrowser]);
  const file = book.files.find((f) => f.name === book.open) ?? book.files[0]!;

  const start = async () => {
    if (java.run.active) return;
    const main = mainOf(book.files);
    if (!main) { setNote('There is no main method. Add public static void main(String[] args) to one class.'); return; }
    setNote('');
    setLine(null);
    if (screen !== 'laptop') { (document.activeElement as HTMLElement | null)?.blur(); setTimeout(() => resultBox.current?.scrollIntoView({ block: 'start' }), 60); }
    const end = await java.start({ owner: 'notebook', main, files: book.files, stdin: book.stdin });
    const p = end.problems[0];
    if (p && p.line > 0) setLine({ file: p.file, line: p.line });
  };
  const addFile = () => {
    const full = name.trim().replace(/\.java$/, '');
    if (!/^[A-Za-z_]\w*$/.test(full)) { setNote('A file name needs letters and numbers only, such as Ticket.'); return; }
    if (book.files.some((f) => f.name === `${full}.java`)) { setNote('This file already exists.'); return; }
    setBook((b) => ({ files: [...b.files, { name: `${full}.java`, text: `class ${full} {\n\n}\n` }], open: `${full}.java` }));
    setNote('');
    setName('');
    setAsk('');
  };
  return (
    <Page className="notebook">
      <header className="row between"><h1>Rough Notebook</h1>
        <label className="select">Start with <select value="" onChange={(e) => setAsk(Number(e.target.value))}><option value="" disabled>a template</option>{TEMPLATES.map((t, i) => <option key={t.id} value={i}>{t.name}</option>)}</select></label></header>
      <p className="muted">Write any Java 8 program. It is saved in this browser. Run sends it to a public Java server, so do not write passwords in it.</p>
      <div className="run-bar">{note && <p role="alert">{note}</p>}
        {run.active ? <button type="button" className="btn stop" disabled={run.stopping} onClick={() => java.stop()}><Square aria-hidden /> Stop</button>
          : <button type="button" className="btn main" disabled={busy} title="Ctrl + Enter" onClick={() => void start()}><Play aria-hidden /> Run</button>}</div>
      <div className="book">
        <section aria-label="Code">
          <div className="files ink"><div role="tablist" aria-label="Files">{book.files.map((f) => <button key={f.name} type="button" role="tab" aria-selected={f.name === file.name} onClick={() => setBook(() => ({ open: f.name }))}>{f.name}</button>)}</div>
            <button type="button" className="icon" aria-label="Add a file" onClick={() => setAsk('new')}><Plus aria-hidden /></button>
            <div className="code-tools"><button type="button" className="icon" aria-label="Wrap long lines" title="Wrap long lines" aria-pressed={wrap} onClick={() => updateSettings({ wrap: !wrap })}><WrapText aria-hidden /></button></div></div>
          <div className="ink"><Suspense fallback={<div className="editor"><p className="muted pad">Opening the editor…</p></div>}>
            <Editor key={file.name + book.files.length} ref={editor} wrap={wrap} value={file.text} label={`Code in ${file.name}. Press Escape and then Tab to leave the editor.`} errorLine={line?.file === file.name ? line.line : 0} onRun={() => void start()}
              onChange={(text) => { setBook((b) => ({ files: b.files.map((f) => (f.name === file.name ? { ...f, text } : f)) })); if (line) setLine(null); }} />
          </Suspense></div>
          {screen !== 'laptop' && <SymbolRow editor={editor} />}
          <label className="stdin-edit">Input, one value per line<textarea rows={2} value={book.stdin} spellCheck={false} autoCapitalize="off" onChange={(e) => setBook(() => ({ stdin: e.target.value }))} /></label>
          <div className="row">
            <button type="button" className="link" onClick={() => save(file.name, file.text, 'text/x-java-source')}><Download aria-hidden /> {file.name}</button>
            <button type="button" className="link" onClick={() => zip('javashala-notebook.zip', book.files)}><Download aria-hidden /> All files (.zip)</button>
            {book.files.length > 1 && <button type="button" className="link" onClick={() => setAsk('delete')}><Trash2 aria-hidden /> Delete {file.name}</button>}
          </div>
        </section>
        <section ref={resultBox} className="pane pad book-result" aria-label="Result"><h2 className="small-head">Result</h2>
          <Result run={run} onLine={(f, l) => { setBook(() => ({ open: f })); setTimeout(() => editor.current?.goTo(l), 80); }} /></section>
      </div>

      <Sheet open={ask === 'new'} onClose={() => setAsk('')} title="Add a file"><form onSubmit={(e) => { e.preventDefault(); addFile(); }}><label className="field">Class name<input data-first value={name} onChange={(e) => setName(e.target.value)} placeholder="Ticket" autoCapitalize="off" spellCheck={false} /></label>{note && <p role="alert" className="bad">{note}</p>}<button type="submit" className="btn main">Add file</button></form></Sheet>
      <Sheet open={ask === 'delete'} onClose={() => setAsk('')} title={`Delete ${file.name}?`}><p>The code in this file will be lost.</p><div className="row"><button type="button" className="btn stop" onClick={() => { setBook((b) => { const files = b.files.filter((f) => f.name !== file.name); return { files, open: files[0]!.name }; }); setAsk(''); }}>Delete file</button><button type="button" className="btn" onClick={() => setAsk('')}>Keep it</button></div></Sheet>
      <Sheet open={typeof ask === 'number'} onClose={() => setAsk('')} title="Start with a template?"><p>The template takes the place of all files in your notebook. Download them first if you want to keep them.</p><div className="row"><button type="button" className="btn main" onClick={() => { const b = fresh(Number(ask)); setBook(() => b); setAsk(''); }}>Use the template</button><button type="button" className="btn" onClick={() => setAsk('')}>Keep my files</button></div></Sheet>
    </Page>
  );
}
