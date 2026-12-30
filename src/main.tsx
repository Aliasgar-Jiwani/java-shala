import { Component, lazy, Suspense, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { GAMES, loadPeriods, periodLink } from './app/content';
import { useRoute, useScrollMemory } from './app/router';
import type { Step } from './app/types';
import { Missing, Shell, Waiting } from './components/Shell';
import Classroom from './pages/Classroom';
import Timetable from './pages/Timetable';
import './styles/tokens.css';
import './styles/global.css';
import './styles/frame.css';
import './styles/pages.css';
import './styles/period.css';

const period = () => import('./pages/Period');
const PeriodPage = lazy(period);
// A link to a period needs its code and its unit. Asking for both at once saves one round trip.
const shared = /^#\/period\/([1-5])-/.exec(location.hash);
if (shared) { period().catch(() => {}); loadPeriods(Number(shared[1])).catch(() => {}); }
const Lab = lazy(() => import('./pages/Lab'));
const GamePage = lazy(() => import('./pages/Lab').then((m) => ({ default: m.GamePage })));
const exam = () => import('./pages/Exam');
const ExamHall = lazy(() => exam().then((m) => ({ default: m.ExamHall })));
const UnitExam = lazy(() => exam().then((m) => ({ default: m.UnitExam })));
const AllQuestions = lazy(() => exam().then((m) => ({ default: m.AllQuestions })));
const Compare = lazy(() => exam().then((m) => ({ default: m.Compare })));
const Notebook = lazy(() => import('./pages/Notebook'));
const Report = lazy(() => import('./pages/Report'));
const Help = lazy(() => import('./pages/Help'));
const Project = lazy(() => import('./pages/Project'));

const unitNumber = (x?: string) => (/^[1-5]$/.test(x ?? '') ? Number(x) : 0);

function Lost() { useScrollMemory('lost'); return <Missing />; }
function App() {
  const [page = '', a, b] = useRoute();
  const wrap = (title: string, node: ReactNode, bare = false) => {
    document.title = title === 'Timetable' ? 'JavaShala: learn Java by running it' : `${title} · JavaShala`;
    return <Shell title={title} bare={bare}><Suspense fallback={<Waiting />}>{node}</Suspense></Shell>;
  };
  switch (page) {
    case '': return wrap('Timetable', <Timetable />);
    case 'unit': if (unitNumber(a)) return wrap(`Unit ${a}`, <Classroom unit={unitNumber(a)} />); break;
    case 'period': {
      const info = periodLink(a ?? '');
      const step = (b ?? 'learn') as Step;
      if (info && ['learn', 'code', 'result'].includes(step)) return wrap(`${info.unit}.${info.order} ${info.title}`, <PeriodPage info={info} step={step} />, true);
      break;
    }
    case 'lab': {
      if (!a) return wrap('Lab', <Lab />);
      const game = GAMES.find((g) => g.id === a);
      if (game) return wrap(game.title, <GamePage key={game.id} id={game.id} />);
      break;
    }
    case 'exam':
      if (!a) return wrap('Exam Hall', <ExamHall />);
      if (a === 'compare') return wrap('Comparison tables', <Compare />);
      if (a === 'questions') return wrap('All questions', <AllQuestions />);
      if (unitNumber(a)) return wrap(`Unit ${a} revision`, <UnitExam unit={unitNumber(a)} part={b ?? 'notes'} />);
      break;
    case 'notebook': return wrap('Rough Notebook', <Notebook />);
    case 'report': return wrap('Report Card', <Report />);
    case 'help': return wrap('Help', <Help part={a} item={b} />);
    case 'project': return wrap('Annual Day', <Project />);
  }
  return wrap('Page not found', <Lost />);
}

/** If a part of the page fails, for example after an update of the site, the student can load it again. */
class Safe extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <Missing title="Something went wrong" text="Your work is saved. Load the page again." action={() => location.reload()} />;
  }
}
createRoot(document.getElementById('root')!).render(<Safe><App /></Safe>);
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then((r) => setTimeout(() => r.active?.postMessage('rest'), 4000)).catch(() => {}); });
