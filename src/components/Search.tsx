import { useMemo, useState } from 'react';
import { GAMES, PERIODS, UNITS } from '../app/content';
import { goFromSheet, link } from '../app/router';
import { update, useStore } from '../app/store';
import { GLOSSARY, WORDS } from '../content/help';
import { RULES } from '../runner/errors';
import { Sheet } from './Sheet';

type Entry = { key: string; kind: string; title: string; words: string; to: string };
const ENTRIES: Entry[] = [
  ...PERIODS.map((p) => ({ key: `p${p.id}`, kind: `Period ${p.unit}.${p.order}`, title: p.title, words: `${p.id} ${p.unit}.${p.order} ${p.short} ${p.topics.join(' ')} ${WORDS[p.id] ?? ''}`, to: link('period', p.id, 'learn') })),
  ...RULES.map((r) => ({ key: `e${r.id}`, kind: 'Error', title: r.name, words: `${r.title} ${r.what}`, to: link('help', 'errors', r.id) })),
  ...GAMES.map((g) => ({ key: `g${g.id}`, kind: 'Game', title: g.title, words: g.about, to: link('lab', g.id) })),
  ...UNITS.flatMap((u) => [{ key: `x${u.unit}`, kind: 'Notes', title: `Unit ${u.unit} notes and questions`, words: `exam revision quiz ${u.title}`, to: link('exam', u.unit) },
    { key: `u${u.unit}`, kind: 'Unit', title: `Unit ${u.unit}: ${u.title}`, words: u.short, to: link('unit', u.unit) }]),
  ...GLOSSARY.map(([w, m]) => ({ key: `w${w}`, kind: 'Word', title: w, words: m, to: link('help', 'words') })),
  ...[['Rough Notebook', 'playground free code editor', 'notebook'], ['Report Card', 'progress pdf backup restore reset', 'report'], ['Annual Day', 'final project checklist', 'project'], ['Comparison tables', 'difference between AWT Swing TCP UDP', 'exam/compare'], ['Help', 'how to use', 'help']]
    .map(([title, words, to]) => ({ key: `s${to}`, kind: 'Page', title: title!, words: words!, to: `#/${to}` })),
];

export function find(query: string): Entry[] {
  const parts = query.toLowerCase().replace(/[()]/g, ' ').split(/\s+/).filter(Boolean);
  if (!parts.length) return [];
  return ENTRIES.map((e) => {
    const title = e.title.toLowerCase();
    const words = ` ${e.words.toLowerCase()} `;
    let score = 0;
    for (const p of parts) {
      const s = title === p ? 12 : title.startsWith(p) ? 8 : title.includes(p) ? 5 : words.includes(` ${p} `) ? 7 : words.includes(` ${p}`) ? 4 : words.includes(p) ? 1 : 0;
      if (!s) return { e, score: 0 };
      score += s;
    }
    if (e.kind.startsWith('Period')) score += 6;
    if (e.kind === 'Word') score -= 5;
    return { e, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 12).map((x) => x.e);
}

export function Search({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState('');
  const [at, setAt] = useState(0);
  const recent = useStore((s) => s.recent);
  const hits = useMemo(() => find(text), [text]);
  const list = text.trim() ? hits : recent.map((k) => ENTRIES.find((e) => e.key === k)).filter((e): e is Entry => !!e);
  const choose = (e: Entry) => {
    update((s) => ({ recent: [e.key, ...s.recent.filter((k) => k !== e.key)].slice(0, 6) }));
    setText('');
    goFromSheet(e.to, onClose);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Search">
      <form className="search" onSubmit={(e) => { e.preventDefault(); if (list[at]) choose(list[at]!); }}>
        <label className="sr" htmlFor="q">Topic, class name or error message</label>
        <input id="q" type="search" data-first autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="deadlock, JTable, cannot find symbol" value={text}
          role="combobox" aria-expanded={list.length > 0} aria-controls="hits" aria-activedescendant={list[at] ? `hit-${at}` : undefined}
          onChange={(e) => { setText(e.target.value); setAt(0); }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setAt(Math.min(at + 1, list.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setAt(Math.max(at - 1, 0)); }
          }} />
      </form>
      {!text.trim() && list.length > 0 && <h3 className="small-head">Opened from search before</h3>}
      <ul id="hits" className="hits" role="listbox" aria-label="Results">{list.map((e, i) => (
        <li key={e.key} id={`hit-${i}`} role="option" aria-selected={i === at}><a href={e.to} tabIndex={-1} data-kind={e.kind.split(' ')[0]} onClick={(c) => { c.preventDefault(); choose(e); }}><span>{e.kind}</span>{e.title}</a></li>
      ))}</ul>
      <p role="status" className="muted">{text.trim() ? (hits.length ? '' : 'Nothing found. Try one word, such as thread or cookie.') : list.length ? '' : 'Search for a topic, a Java class or an error message.'}</p>
    </Sheet>
  );
}
