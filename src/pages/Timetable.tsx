import { ArrowRight, Bug, Check, ChevronDown, Play } from 'lucide-react';
import { useState } from 'react';
import { GAMES, PERIODS, periodLink, periodsOf, UNITS } from '../app/content';
import { link, useScreen, useScrollMemory } from '../app/router';
import { markOf, nextUp, useStore } from '../app/store';
import type { PeriodLink } from '../app/types';
import { GameArt, Lights, Skyline } from '../components/Fest';
import { Page } from '../components/Shell';

const STATE = { new: 'not started', started: 'started', passed: 'passed' };
export default function Timetable() {
  const state = useStore((s) => s);
  const screen = useScreen();
  useScrollMemory('');
  const up = nextUp(state);
  const now = periodLink(up.id)!;
  const passed = PERIODS.filter((p) => state.periods[p.id]?.passed).length;
  const [open, setOpen] = useState(state.unit ?? now.unit);
  const game = GAMES[now.unit - 1]!;
  const all = passed === PERIODS.length;
  const phone = screen === 'phone';
  return (
    <Page className="timetable" band={<>
      <Skyline />
      <Lights next={all ? undefined : now.id} />
      <section className="hero">
        <div className="hero-text">
          <h1>Learn Java by running it</h1>
          <p className="lead">The college fest needs a ticket booking system. Build it in 40 short periods of real Java, here in your browser, with nothing to install.</p>
          <p className="lit"><strong>{passed} of 40 lights are on.</strong> {all ? 'The whole fest is lit.' : 'Pass a period to switch on its light.'}</p>
        </div>
        <div className={`pass u${now.unit}`}><div className="pass-in">
          <div className="pass-main">
            <p>{all ? 'All periods passed' : up.fresh ? 'Start here' : 'Continue where you stopped'}</p>
            <h2>{all ? 'Annual Day' : now.title}</h2>
            <p>{all ? 'Turn the booking system into your own idea.' : `Unit ${now.unit}, about ${now.minutes} minutes`}</p>
            <a className="btn main" href={all ? link('project') : link('period', now.id, up.step)}><Play aria-hidden /> {all ? 'Open the final project' : up.fresh ? 'Start Period 1' : 'Continue'}</a>
          </div>
          <div className="pass-stub" aria-hidden>{all ? <b>40</b> : <><span>Unit</span><b>{now.unit}</b><span>Period</span><b>{now.order}</b></>}</div>
        </div></div>
      </section></>}>

      <section aria-labelledby="tt">
        <div className="tt-head"><h2 id="tt">Timetable</h2><p>Open any period, in any order. <span className="key"><Bug aria-hidden /> Bug hunt: repair a broken program</span></p></div>
        <div className="strips">{UNITS.map((u) => {
          const list = periodsOf(u.unit);
          const done = list.filter((p) => state.periods[p.id]?.passed).length;
          const isOpen = open === u.unit;
          const isNext = (p: PeriodLink) => !all && p.id === now.id;
          const head = <><b>{u.unit}</b><span>{u.short}<small>{done === 8 ? 'All 8 passed' : `${done} of 8 passed`}</small></span></>;
          return (
            <section key={u.unit} className={`strip u${u.unit}`}>
              {phone
                ? <h3><button type="button" className="stub" aria-expanded={isOpen} aria-controls={`unit-${u.unit}`} onClick={() => setOpen(isOpen ? 0 : u.unit)}>{head}<ChevronDown className="turn" aria-hidden /></button></h3>
                : <h3><a className="stub" href={link('unit', u.unit)}>{head}</a></h3>}
              {phone
                ? isOpen && <ol id={`unit-${u.unit}`} className="periods">{list.map((p) => <li key={p.id}><Row p={p} mark={markOf(state.periods[p.id])} next={isNext(p)} /></li>)}</ol>
                : <ol className="tickets">{list.map((p) => <li key={p.id}><Cell p={p} mark={markOf(state.periods[p.id])} next={isNext(p)} /></li>)}</ol>}
            </section>
          );
        })}</div>
      </section>

      <section className="more">
        <a className={`feature u${game.unit}`} href={link('lab', game.id)}>
          <GameArt id={game.id} />
          <div><h2>Play {game.title}</h2><p>{game.about}</p><span className="go">Open the game <ArrowRight aria-hidden /></span></div>
        </a>
        <div className="revise"><h2>Before the exam</h2><p>Notes, questions and a quiz for each unit.</p>
          <ul>{UNITS.map((u) => <li key={u.unit} className={`u${u.unit}`}><a href={link('exam', u.unit)}><b>{u.unit}</b> {u.short}</a></li>)}</ul></div>
        <a className="annual" href={link('project')}><div><h2>Annual Day, your final project</h2><p>After Unit 5, change the booking system into your own idea.</p></div><span className="go">See the checklist <ArrowRight aria-hidden /></span></a>
      </section>
    </Page>
  );
}
type Props = { p: PeriodLink; mark: 'new' | 'started' | 'passed'; next: boolean };
/** A ticket in the strip of a unit. */
function Cell({ p, mark, next }: Props) {
  return (
    <a href={link('period', p.id, 'learn')} className={`ticket ${mark}${next ? ' next' : ''}`} aria-label={`Period ${p.unit}.${p.order}, ${p.title}, ${next ? 'next, ' : ''}${STATE[mark]}${p.bugHunt ? ', bug hunt' : ''}`}>
      <span className="ticket-top"><b>{p.order}</b>{p.bugHunt && <Bug aria-hidden />}{mark === 'passed' && <i className="done"><Check aria-hidden /></i>}{next && <i className="play"><Play aria-hidden /></i>}</span>
      <span className="ticket-name">{p.short}</span>
      {next ? <em>Next</em> : mark === 'started' && <em>Started</em>}
    </a>
  );
}
/** The same ticket as one line of a list. */
export function Row({ p, mark, next, topics }: Props & { topics?: boolean }) {
  return (
    <a href={link('period', p.id, 'learn')} className={`ticket line ${mark}${next ? ' next' : ''}`}>
      <b>{p.order}</b><span className="ticket-name">{p.title}{topics && <small className="topics">{p.topics.join(', ')}</small>}<small>{p.minutes} min{p.bugHunt && ', bug hunt'}{mark === 'started' && ', started'}</small></span>
      {p.bugHunt && <Bug aria-hidden />}{mark === 'passed' && <i className="done"><Check aria-label="passed" /></i>}{next && <i className="play"><Play aria-label="next" /></i>}
    </a>
  );
}
