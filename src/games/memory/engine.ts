/** Memory View: which variable points to which object, and what garbage collection may remove. */
export type Op =
  | { do: 'new'; to: string; object: string }
  | { do: 'copy'; to: string; from: string }
  | { do: 'null'; to: string }
  | { do: 'end'; names: string[] };
/** A variable is "a". A field of the object that a points to is "a.next". */
export type Memory = { vars: Record<string, string | null>; fields: Record<string, Record<string, string | null>>; objects: string[] };
export type Level = { title: string; intro: string; lines: { code: string; op?: Op; ask?: string; why?: string }[] };

export const empty: Memory = { vars: {}, fields: {}, objects: [] };
export function read(m: Memory, name: string): string | null {
  const [first, ...rest] = name.split('.');
  let now = m.vars[first!] ?? null;
  for (const f of rest) { if (now === null) throw new Error(`NullPointerException: ${name}`); now = m.fields[now]?.[f] ?? null; }
  return now;
}
export function step(m: Memory, op?: Op): Memory {
  if (!op) return m;
  const next: Memory = { vars: { ...m.vars }, fields: Object.fromEntries(Object.entries(m.fields).map(([k, v]) => [k, { ...v }])), objects: [...m.objects] };
  if (op.do === 'end') { op.names.forEach((n) => delete next.vars[n]); return next; }
  let value: string | null = null;
  if (op.do === 'new') { value = op.object; next.objects.push(op.object); }
  if (op.do === 'copy') value = read(m, op.from);
  const dot = op.to.lastIndexOf('.');
  if (dot < 0) next.vars[op.to] = value;
  else {
    const owner = read(m, op.to.slice(0, dot));
    if (owner === null) throw new Error(`NullPointerException: ${op.to}`);
    next.fields[owner] = { ...next.fields[owner], [op.to.slice(dot + 1)]: value };
  }
  return next;
}
export const after = (level: Level, lines: number) => level.lines.slice(0, lines).reduce((m, l) => step(m, l.op), empty);
export function reachable(m: Memory): Set<string> {
  const seen = new Set<string>();
  const open = Object.values(m.vars).filter((x): x is string => !!x);
  while (open.length) {
    const o = open.pop()!;
    if (seen.has(o)) continue;
    seen.add(o);
    for (const x of Object.values(m.fields[o] ?? {})) if (x) open.push(x);
  }
  return seen;
}
export const garbage = (m: Memory) => { const r = reachable(m); return m.objects.filter((o) => !r.has(o)); };
export const MAX_MISTAKES = 3;
/** Returns the objects that the player marked wrongly or forgot. */
export const compareMarks = (m: Memory, marked: string[]) => { const g = garbage(m); return { forgot: g.filter((x) => !marked.includes(x)), wrong: marked.filter((x) => !g.includes(x)) }; };
