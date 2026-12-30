import { GAMES, periodsOf, unitOf } from '../app/content';
import { link, useScrollMemory } from '../app/router';
import { markOf, nextUp, useStore } from '../app/store';
import { Lights } from '../components/Fest';
import { Page } from '../components/Shell';
import { Row } from './Timetable';

export default function Classroom({ unit }: { unit: number }) {
  const state = useStore((s) => s);
  useScrollMemory(`unit/${unit}`);
  const u = unitOf(unit);
  const list = periodsOf(unit);
  const now = nextUp(state).id;
  const next = list.find((p) => p.id === now) ?? list.find((p) => !state.periods[p.id]?.passed);
  const game = GAMES[unit - 1]!;
  return (
    <Page className={`classroom u${unit}`} band={<>
      <nav className="units" aria-label="Units">{[1, 2, 3, 4, 5].map((n) => <a key={n} href={link('unit', n)} aria-current={n === unit ? 'page' : undefined}>Unit {n}</a>)}</nav>
      <div className="unit-hero"><b aria-hidden>{unit}</b><div><h1>{u.title}</h1><p className="lead">What you build: {u.adds.charAt(0).toLowerCase() + u.adds.slice(1)}.</p><p>{u.outcome}</p>
        {next && <a className="btn main" href={link('period', next.id, state.periods[next.id]?.step ?? 'learn')}>{state.periods[next.id]?.started ? 'Continue' : 'Start'} Period {next.order}</a>}</div></div>
      <Lights unit={unit} next={next?.id} /></>}>
      <h2>{list.filter((p) => state.periods[p.id]?.passed).length} of 8 periods passed</h2>
      <ol className="periods">{list.map((p) => (
        <li key={p.id}><Row p={p} mark={markOf(state.periods[p.id])} next={p.id === next?.id} topics /></li>
      ))}</ol>
      <section className="row"><a className="btn" href={link('lab', game.id)}>Play {game.title}</a><a className="btn" href={link('exam', unit)}>Notes and exam questions</a></section>
    </Page>
  );
}
