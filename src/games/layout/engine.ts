/** Layout Match: the same rules as FlowLayout, BorderLayout and GridLayout. */
export type Region = 'NORTH' | 'SOUTH' | 'EAST' | 'WEST' | 'CENTER';
export type Manager = 'FlowLayout' | 'BorderLayout' | 'GridLayout';
export type Part = { id: string; label: string; w: number; h: number };
export type Setup = { manager: Manager; rows: number; cols: number; regions: Record<string, Region | undefined> };
export type Panel = { id: string; label: string; parts: Part[] };
/** The window has parts and, in some levels, one inner panel with its own layout. */
export type Level = { title: string; intro: string; tip: string; width: number; height: number; parts: Part[]; panel?: Panel; answer: { window: Setup; panel?: Setup }; choices: Manager[] };
export type Rect = { x: number; y: number; w: number; h: number };
export type Rects = Record<string, Rect>;
const GAP = 5;

export function arrange(parts: Part[], s: Setup, width: number, height: number): Rects {
  const out: Rects = {};
  if (s.manager === 'FlowLayout') {
    let row: Part[] = [];
    let y = GAP;
    const flush = () => {
      const total = row.reduce((n, p) => n + p.w, 0) + GAP * (row.length - 1);
      let x = Math.max(GAP, (width - total) / 2);
      const h = Math.max(0, ...row.map((p) => p.h));
      for (const p of row) { out[p.id] = { x, y: y + (h - p.h) / 2, w: p.w, h: p.h }; x += p.w + GAP; }
      if (row.length) y += h + GAP;
      row = [];
    };
    for (const p of parts) {
      if (row.length && row.reduce((n, q) => n + q.w + GAP, GAP) + p.w + GAP > width) flush();
      row.push(p);
    }
    flush();
    return out;
  }
  if (s.manager === 'GridLayout') {
    let { rows, cols } = s;
    if (rows > 0) cols = Math.ceil(parts.length / rows); else rows = Math.ceil(parts.length / Math.max(1, cols));
    const w = width / Math.max(1, cols), h = height / Math.max(1, rows);
    parts.forEach((p, i) => { out[p.id] = { x: (i % cols) * w, y: Math.floor(i / cols) * h, w, h }; });
    return out;
  }
  // One part in each region: the last one wins, and the others stay invisible. No region means CENTER.
  const at: Partial<Record<Region, Part>> = {};
  for (const p of parts) at[s.regions[p.id] ?? 'CENTER'] = p;
  let top = 0, bottom = height, left = 0, right = width;
  if (at.NORTH) { out[at.NORTH.id] = { x: 0, y: 0, w: width, h: at.NORTH.h }; top = at.NORTH.h; }
  if (at.SOUTH) { out[at.SOUTH.id] = { x: 0, y: height - at.SOUTH.h, w: width, h: at.SOUTH.h }; bottom = height - at.SOUTH.h; }
  const h = Math.max(0, bottom - top);
  if (at.EAST) { out[at.EAST.id] = { x: width - at.EAST.w, y: top, w: at.EAST.w, h }; right = width - at.EAST.w; }
  if (at.WEST) { out[at.WEST.id] = { x: 0, y: top, w: at.WEST.w, h }; left = at.WEST.w; }
  if (at.CENTER) out[at.CENTER.id] = { x: left, y: top, w: Math.max(0, right - left), h };
  return out;
}
/** All rectangles of the window, with the inner panel's parts moved to their place. */
export function build(l: Level, window: Setup, panel: Setup | undefined, width: number, height: number): Rects {
  const parts = l.panel ? [...l.parts, { id: l.panel.id, label: '', w: 120, h: 60 }] : l.parts;
  const out = arrange(parts, window, width, height);
  const box = l.panel && out[l.panel.id];
  if (l.panel && box && panel) for (const [id, r] of Object.entries(arrange(l.panel.parts, panel, box.w, box.h))) out[id] = { ...r, x: r.x + box.x, y: r.y + box.y };
  return out;
}
export function same(a: Rects, b: Rects): boolean {
  const ids = Object.keys(a);
  return ids.length === Object.keys(b).length && ids.every((id) => b[id] && (['x', 'y', 'w', 'h'] as const).every((k) => Math.abs(a[id]![k] - b[id]![k]) < 1.5));
}
/** A design must be right in the first size and in a bigger window. */
export function judge(l: Level, window: Setup, panel?: Setup): { small: boolean; big: boolean } {
  const test = (w: number, h: number) => same(build(l, l.answer.window, l.answer.panel, w, h), build(l, window, panel, w, h));
  return { small: test(l.width, l.height), big: test(l.width * 1.5, l.height * 1.5) };
}
export const start = (choices: Manager[]): Setup => ({ manager: choices[0]!, rows: 1, cols: 1, regions: {} });
/** One sentence about the first difference, to help the player. */
export function advice(l: Level, window: Setup, panel?: Setup): string {
  if (window.manager !== l.answer.window.manager) return 'Look at the big window first. Another layout manager fits it better.';
  if (window.manager === 'BorderLayout') {
    const used = [...l.parts.map((p) => p.id), ...(l.panel ? [l.panel.id] : [])].map((id) => window.regions[id] ?? 'CENTER');
    if (new Set(used).size < used.length) return 'Two parts have the same region. BorderLayout shows only the last one.';
    return 'One part is in the wrong region.' + (panel && l.answer.panel && !same(arrange(l.panel!.parts, panel, 200, 120), arrange(l.panel!.parts, l.answer.panel, 200, 120)) ? ' The inner panel also needs another layout.' : '');
  }
  if (window.manager === 'GridLayout') return 'The number of rows or columns is different.';
  return 'Compare the two pictures once more.';
}
