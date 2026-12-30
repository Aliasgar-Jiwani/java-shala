import { Check, Copy } from 'lucide-react';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { formatJava, tokens } from '../app/java-text';

/** Shows **bold** and `code`. Long code becomes a block with lines and indents. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/);
  return <>{parts.map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    return <Fragment key={i}>{p}</Fragment>;
  })}</>;
}

/** Paragraphs and simple lists. Code of 50 letters or more gets its own block. */
export function Prose({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  text.split(/\n\n+/).forEach((block, b) => {
    const lines = block.split('\n');
    let list: { ordered: boolean; items: string[] } | null = null;
    let plain: string[] = [];
    const flushList = () => {
      if (!list) return;
      const { ordered, items } = list;
      const children = items.map((x, i) => <li key={i}><Rich text={x} /></li>);
      blocks.push(ordered ? <ol key={blocks.length}>{children}</ol> : <ul key={blocks.length}>{children}</ul>);
      list = null;
    };
    const flushPlain = () => {
      if (!plain.length) return;
      // Every code span is read from its first to its last mark, so the text between two spans is never taken for code.
      let words = '';
      const flushWords = () => { const w = words.trim(); if (w && !/^[.,;:]$/.test(w)) blocks.push(<p key={`${b}-${blocks.length}`}><Rich text={w.replace(/^[.,;:]\s+/, '')} /></p>); words = ''; };
      for (const piece of plain.join('\n').split(/(`[^`]+`)/)) {
        if (piece.startsWith('`') && piece.length > 51) { flushWords(); blocks.push(<Code key={`${b}-${blocks.length}`} code={formatJava(piece.slice(1, -1))} />); } else words += piece;
      }
      flushWords();
      plain = [];
    };
    for (const l of lines) {
      const m = /^(- |\d+\. )(.*)$/.exec(l);
      if (m) {
        flushPlain();
        const ordered = m[1] !== '- ';
        if (list && (list as { ordered: boolean }).ordered !== ordered) flushList();
        list ??= { ordered, items: [] };
        (list as { items: string[] }).items.push(m[2]!);
      } else { flushList(); plain.push(l); }
    }
    flushList();
    flushPlain();
  });
  return <div className="prose">{blocks}</div>;
}

export function Code({ code, label, copy }: { code: string; label?: string; copy?: boolean }) {
  const all = useMemo(() => tokens(code), [code]);
  return (
    <figure className="codeblock">
      {(label || copy) && <figcaption>{label}{copy && <CopyButton text={code} />}</figcaption>}
      <pre tabIndex={0}><code>{all.map((t, i) => (t.kind ? <span key={i} className={`t-${t.kind}`}>{t.text}</span> : t.text))}</code></pre>
    </figure>
  );
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* no permission, or not https */ }
  const box = document.createElement('textarea');
  box.value = text;
  box.style.position = 'fixed';
  box.style.opacity = '0';
  (document.querySelector('dialog[open]') ?? document.body).append(box);
  box.select();
  const ok = document.execCommand('copy');
  box.remove();
  return ok;
}
export function CopyButton({ text, label = 'Copy', className = 'link' }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState('');
  return (
    <button type="button" className={className} onClick={async () => {
      setState((await copyText(text)) ? 'Copied' : 'Could not copy');
      setTimeout(() => setState(''), 1800);
    }}>{state === 'Copied' ? <Check aria-hidden /> : <Copy aria-hidden />}<span aria-live="polite">{state || label}</span></button>
  );
}
