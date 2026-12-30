import { Check, Heart } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import { GAMES } from '../app/content';
import { link, useScrollMemory } from '../app/router';
import { getState, update, useStore } from '../app/store';
import { GameArt } from '../components/Fest';
import { Page } from '../components/Shell';
import { isLost, review, saveWin, type GameProps, type Mistake } from '../games/score';
import layout from '../games/layout/levels.json';
import lastseat from '../games/lastseat/levels.json';
import memory from '../games/memory/levels.json';
import packet from '../games/packet/levels.json';
import request from '../games/request/levels.json';

type Any = ComponentType<GameProps<never>>;
const view = (load: () => Promise<{ default: unknown }>) => lazy(() => load().then((m) => ({ default: m.default as Any })));
/** lives: after three mistakes the level starts again. */
const PLAY: Record<string, { View: ReturnType<typeof view>; levels: { title: string; intro: string }[]; lives: boolean }> = {
  memory: { View: view(() => import('../games/memory/View')), levels: memory, lives: true },
  lastseat: { View: view(() => import('../games/lastseat/View')), levels: lastseat, lives: false },
  packet: { View: view(() => import('../games/packet/View')), levels: packet, lives: true },
  layout: { View: view(() => import('../games/layout/View')), levels: layout, lives: false },
  request: { View: view(() => import('../games/request/View')), levels: request, lives: true },
};

export default function Lab() {
  const games = useStore((s) => s.games);
  useScrollMemory('lab');
  return (
    <Page className="lab" band={<><h1>Lab</h1><p className="lead">Five games. In each one, the rule of the game is a rule of Java.</p></>}>
      <ul className="games">{GAMES.map((g) => { const n = PLAY[g.id]!.levels.length, done = games[g.id]?.level ?? 0; return (
        <li key={g.id} className={`u${g.unit}`}><a href={link('lab', g.id)}><GameArt id={g.id} /><div><h2>{g.title}</h2><p>{g.about}</p><span className="game-foot"><span>Unit {g.unit}. {done ? `Level ${done} of ${n} finished` : `${n} levels`}</span><span className="pips" aria-hidden>{PLAY[g.id]!.levels.map((_, i) => <i key={i} className={i < done ? 'on' : ''} />)}</span></span></div></a></li>); })}</ul></Page>
  );
}

export function GamePage({ id }: { id: string }) {
  const game = GAMES.find((g) => g.id === id)!;
  const { View, levels, lives } = PLAY[id]!;
  const reached = useStore((s) => s.games[id]?.level ?? 0);
  const [index, setIndex] = useState(() => Math.min(getState().games[id]?.level ?? 0, levels.length - 1));
  const [round, setRound] = useState(0);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [won, setWon] = useState('');
  const end = useRef<HTMLElement>(null);
  useScrollMemory(`lab/${id}`);
  const lost = !won && isLost(mistakes, lives);
  const over = !!won || lost;
  useEffect(() => { if (over) end.current?.focus({ preventScroll: true }); if (over) end.current?.scrollIntoView({ block: 'nearest' }); }, [over]);
  const open = (i: number) => { setIndex(i); setRound(round + 1); setMistakes([]); setWon(''); };
  const level = levels[index]!;
  const list = review(mistakes);
  return (
    <Page className={`game u${game.unit}`} band={<>
      <a className="up" href={link('lab')}>All games</a>
      <h1>{game.title}</h1>
      <nav className="levels" aria-label="Levels">{levels.map((l, i) => <button key={i} type="button" aria-label={`Level ${i + 1}, ${l.title}${i < reached ? ', finished' : ''}`} aria-current={i === index ? 'step' : undefined} onClick={() => open(i)}>{i + 1}{i < reached && <Check aria-hidden />}</button>)}</nav></>}>
      <header><h2>Level {index + 1}: {level.title}</h2><p>{level.intro}</p>{lives && !over && <p className="hearts" role="img" aria-label={`Mistakes: ${mistakes.length} of 3`}>{[0, 1, 2].map((i) => <Heart key={i} className={i < 3 - mistakes.length ? 'full' : ''} aria-hidden />)}</p>}</header>
      <Suspense fallback={<p className="muted">Opening the game…</p>}>
        <View key={`${index}-${round}`} level={level as never} index={index} over={over}
          onMistake={(what, why) => setMistakes((m) => [...m, { what, why }])}
          onWin={(text) => { setWon(text); update((s) => ({ games: { ...s.games, [id]: saveWin(s.games[id], index, mistakes.length) } })); }} />
      </Suspense>
      {over && <section className={`game-end ${won ? 'won' : 'lost'}`} tabIndex={-1} ref={end} aria-label={won ? 'Level finished' : 'Level lost'}>
        <h2>{won ? (index === levels.length - 1 ? 'You finished the last level' : 'Level finished') : 'Three mistakes. Play this level again.'}</h2>
        {won && <p>{won}</p>}
        {list.length > 0 ? <><h3>Your mistakes</h3><ul>{list.map((m) => <li key={m.what}><strong>{m.what}{m.times > 1 && ` (${m.times} times)`}</strong> {m.why}</li>)}</ul></> : <p>No mistakes.</p>}
        <div className="row">{won && index < levels.length - 1 && <button type="button" className="btn main" onClick={() => open(index + 1)}>Next level</button>}
          {won && index === levels.length - 1 && <a className="btn main" href={link('unit', game.unit)}>Go to Unit {game.unit}</a>}
          <button type="button" className={`btn${lost ? ' main' : ''}`} onClick={() => open(index)}>Play again</button></div>
      </section>}
    </Page>
  );
}
