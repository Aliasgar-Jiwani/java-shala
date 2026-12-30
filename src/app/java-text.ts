/** Exam answers keep programs on one line. This gives them lines and indents again. */
export function formatJava(code: string): string {
  let out = '';
  let depth = 0;
  let round = 0;
  let quote = '';
  const line = () => { out = `${out.trimEnd()}\n${'    '.repeat(Math.max(0, depth))}`; };
  for (let i = 0; i < code.length; i++) {
    const c = code[i]!;
    if (quote) {
      out += c;
      if (c === '\\') out += code[++i] ?? '';
      else if (c === quote) quote = '';
      continue;
    }
    if (c === '"' || c === "'") { quote = c; out += c; continue; }
    if (c === '(') round++;
    if (c === ')') round--;
    if (c === ' ' && /\n *$/.test(out)) continue;
    if (c === '{') {
      const rest = code.slice(i);
      const small = /^\{[^{};]*\}/.exec(rest);          // arrays such as {"a", "b"} and empty bodies stay on one line
      const nested = /^\{ (\{[^{}]*\},? ?)+\}/.exec(rest);
      const keep = nested ?? small;
      if (keep) { out += keep[0]; i += keep[0].length - 1; if (/^\{ ?\}$/.test(keep[0])) line(); continue; }
      const outer = round;
      depth++;
      out += c;
      line();
      if (outer > 0) { roundStack.push(outer); round = 0; }
      else roundStack.push(0);
      continue;
    }
    if (c === '}') {
      depth--;
      round = roundStack.pop() ?? 0;
      out = out.trimEnd();
      line();
      out += c;
      const after = code.slice(i + 1).trimStart();
      if (!/^(else|catch|finally|while|[);,])/.test(after)) line(); else if (/^(else|catch|finally|while)/.test(after) && code[i + 1] !== ' ') out += ' ';
      continue;
    }
    out += c;
    if (c === ';' && round === 0) line();
  }
  roundStack.length = 0;
  return out.trim();
}
const roundStack: number[] = [];

const WORDS = new Set(('abstract assert boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import '
  + 'instanceof int interface long native new package private protected public return short static super switch synchronized this throw throws transient try void volatile while true false null').split(' '));
export type Token = { text: string; kind: '' | 'word' | 'text' | 'note' | 'number' | 'type' | 'tag' };
/** A small highlighter for code that is only shown. */
export function tokens(code: string): Token[] {
  const all: Token[] = [];
  const rule = /(\/\/.*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(<\/?[a-zA-Z][\w-]*(?=[\s>]))|\b([A-Za-z_]\w*)\b|(\b\d[\d_.xA-Fa-fL]*\b)/g;
  let from = 0;
  for (const m of code.matchAll(rule)) {
    if (m.index > from) all.push({ text: code.slice(from, m.index), kind: '' });
    from = m.index + m[0].length;
    const kind = m[1] ? 'note' : m[2] ? 'text' : m[3] ? (/^<\/?[a-z]/.test(m[0]) && code.includes('</') ? 'tag' : '') : m[4] ? (WORDS.has(m[0]) ? 'word' : /^[A-Z]/.test(m[0]) ? 'type' : '') : 'number';
    all.push({ text: m[0], kind });
  }
  if (from < code.length) all.push({ text: code.slice(from), kind: '' });
  return all;
}
