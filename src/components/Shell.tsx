import { BookOpenCheck, CalendarDays, FlaskConical, Moon, NotebookPen, Presentation, Search as Glass, ScrollText, Sun } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { link, useMedia, useRoute, useScreen } from '../app/router';
import { updateSettings, useStore } from '../app/store';
import { Search } from './Search';

const PLACES = [
  { to: '', name: 'Timetable', icon: CalendarDays, also: ['', 'unit', 'period', 'project'] },
  { to: 'lab', name: 'Lab', icon: FlaskConical, also: ['lab'] },
  { to: 'exam', name: 'Exam Hall', icon: ScrollText, also: ['exam'] },
  { to: 'notebook', name: 'Notebook', icon: NotebookPen, also: ['notebook'] },
  { to: 'report', name: 'Report', icon: BookOpenCheck, also: ['report'] },
];
const LONG: Record<string, string> = { Notebook: 'Rough Notebook', Report: 'Report Card' };

export function useSettings() {
  const { theme, size, projector } = useStore((s) => s.settings);
  const system = useMedia('(prefers-color-scheme: dark)');
  const dark = theme === 'dark' || (theme === 'auto' && system);
  useEffect(() => {
    const d = document.documentElement;
    d.dataset.theme = dark ? 'dark' : 'light';
    d.dataset.size = String(size);
    d.toggleAttribute('data-projector', projector);
  }, [dark, size, projector]);
  return { dark, projector };
}

export function Shell({ children, title, bare }: { children: ReactNode; title: string; bare?: boolean }) {
  const [first = ''] = useRoute();
  const screen = useScreen();
  const { dark, projector } = useSettings();
  const [search, setSearch] = useState(false);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true); }
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, []);
  const places = (long: boolean) => PLACES.map(({ to, name, icon: Icon, also }) => (
    <a key={to} href={`#/${to}`} aria-current={also.includes(first) ? 'page' : undefined}><i><Icon aria-hidden /></i><span>{long ? LONG[name] ?? name : name}</span></a>
  ));
  const laptop = screen === 'laptop';
  if (bare && !laptop) return <>{children}<Search open={search} onClose={() => setSearch(false)} /></>;
  return (
    <div className={`shell${bare ? ' bare' : ''}`}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); const m = document.getElementById('main'); m?.setAttribute('tabindex', '-1'); m?.focus(); }}>Skip to content</a>
      <header className="top">
        <a className="brand" href="#/"><img src="./icon.svg" alt="" width="32" height="32" />JavaShala</a>
        {laptop ? <nav className="places" aria-label="Main">{places(true)}</nav> : <span className="page-name">{title}</span>}
        <div className="tools">
          <button type="button" className={laptop ? 'find' : 'icon'} onClick={() => setSearch(true)} aria-label={laptop ? undefined : 'Search'}><Glass aria-hidden />{laptop && <>Search <kbd>Ctrl K</kbd></>}</button>
          {laptop && <button type="button" className="projector-switch" aria-pressed={projector} title="Larger text for the classroom" onClick={() => updateSettings({ projector: !projector })}><Presentation aria-hidden /><span>{projector ? 'Exit projector view' : 'Projector view'}</span></button>}
          {laptop && <button type="button" className="icon" aria-label={dark ? 'Use light colours' : 'Use dark colours'} title={dark ? 'Light' : 'Dark'} onClick={() => updateSettings({ theme: dark ? 'light' : 'dark' })}>{dark ? <Sun aria-hidden /> : <Moon aria-hidden />}</button>}
        </div>
      </header>
      {children}
      {!bare && <footer className="foot">
        <p>JavaShala is a free course for SMC3TE2002 Java Programming, MCA. Your progress stays in this browser. <a href={link('help')}>Help</a> · <a href={link('help', 'licences')}>Licences</a></p>
        <p>Java runs on <a href="https://godbolt.org" rel="noreferrer">Compiler Explorer</a> and with <a href="https://cheerpj.com" rel="noreferrer">CheerpJ</a>. Java is a trademark of Oracle. JavaShala is not connected with Oracle.</p>
      </footer>}
      {!laptop && !bare && <nav className="bottom" aria-label="Main">{places(false)}</nav>}
      <Search open={search} onClose={() => setSearch(false)} />
    </div>
  );
}
/** A page. The band is the coloured part at the top, from one side of the screen to the other. */
export function Page({ children, band, className = '' }: { children: ReactNode; band?: ReactNode; className?: string }) {
  if (!band) return <main id="main" className={`page ${className}`}>{children}</main>;
  return (
    <main id="main" className={className}>
      <div className="band"><div className="band-in">{band}</div></div>
      <div className={`page ${className}`}>{children}</div>
    </main>
  );
}
export function Waiting() { return <main id="main" className="page"><p className="muted" role="status">Loading…</p></main>; }
export function Missing({ title = 'This page does not exist', text = 'The link may be old or misspelled.', action }: { title?: string; text?: string; action?: () => void }) {
  return (
    <Page className="missing"><h1>{title}</h1><p>{text}</p>
      <div className="row">{action && <button type="button" className="btn main" onClick={action}>Try again</button>}<a className={`btn${action ? '' : ' main'}`} href="#/">Go to Timetable</a></div></Page>
  );
}
