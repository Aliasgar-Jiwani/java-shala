/** Shared by all games. */
export const LIVES = 3;
export type Mistake = { what: string; why: string };
export const isLost = (mistakes: Mistake[], lives: boolean) => lives && mistakes.length >= LIVES;
/** The saved result: the number of levels won, without gaps being a problem, and the mistakes of all rounds. */
export const saveWin = (old: { level: number; mistakes: number } | undefined, level: number, mistakes: number) => ({ level: Math.max(old?.level ?? 0, level + 1), mistakes: (old?.mistakes ?? 0) + mistakes });
/** The same mistake is shown once, with the number of times. */
export function review(mistakes: Mistake[]): (Mistake & { times: number })[] {
  const out: (Mistake & { times: number })[] = [];
  for (const m of mistakes) { const seen = out.find((x) => x.what === m.what); if (seen) seen.times++; else out.push({ ...m, times: 1 }); }
  return out;
}
export type GameProps<L> = { level: L; index: number; onMistake: (what: string, why: string) => void; onWin: (text: string) => void; over: boolean };
