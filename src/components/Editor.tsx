import { defaultKeymap, history, historyKeymap, indentWithTab, redo, undo } from '@codemirror/commands';
import { java as javaLanguage } from '@codemirror/lang-java';
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, drawSelection, EditorView, highlightActiveLine, keymap, lineNumbers, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { tags as t } from '@lezer/highlight';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';

export type EditorHandle = {
  insert: (text: string) => void; undo: () => void; redo: () => void; move: (by: number) => void; tab: () => void;
  goTo: (line: number) => void; focus: () => void;
};
type Props = {
  value: string; readOnly?: boolean; label: string; errorLine?: number; java?: boolean; wrap?: boolean;
  onChange?: (text: string) => void; onRun?: () => void; ref?: Ref<EditorHandle>;
};

const setError = StateEffect.define<number>();
const errorField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, tr) {
    marks = marks.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(setError)) continue;
      marks = e.value > 0 && e.value <= tr.state.doc.lines
        ? Decoration.set([Decoration.line({ class: 'cm-problem' }).range(tr.state.doc.line(e.value).from)]) : Decoration.none;
    }
    return marks;
  },
  provide: (f) => EditorView.decorations.from(f),
});
/** The rest of a long line starts under its code, a little to the right, and not at the left edge. */
function indents(view: EditorView): DecorationSet {
  const marks = [];
  for (const { from, to } of view.visibleRanges) {
    for (let at = from; at <= to;) {
      const line = view.state.doc.lineAt(at);
      const n = /^[ \t]*/.exec(line.text)![0].replace(/\t/g, '    ').length + 2;
      marks.push(Decoration.line({ attributes: { style: `padding-left: calc(6px + ${n}ch); text-indent: -${n}ch` } }).range(line.from));
      at = line.to + 1;
    }
  }
  return Decoration.set(marks, true);
}
const hanging = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  constructor(view: EditorView) { this.decorations = indents(view); }
  update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged) this.decorations = indents(u.view); }
}, { decorations: (p) => p.decorations });
const wrapping = (on: boolean) => (on ? [EditorView.lineWrapping, hanging] : []);
const colours = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.controlKeyword, t.definitionKeyword, t.self, t.null, t.bool, t.operatorKeyword, t.moduleKeyword], color: 'var(--t-word)', fontWeight: '600' },
  { tag: [t.string, t.character], color: 'var(--t-text)' },
  { tag: [t.lineComment, t.blockComment], color: 'var(--t-note)', fontStyle: 'italic' },
  { tag: t.number, color: 'var(--t-number)' },
  { tag: [t.typeName, t.className], color: 'var(--t-type)' },
]);

export default function Editor({ value, readOnly, label, errorLine = 0, java = true, wrap = true, onChange, onRun, ref }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(null);
  const calls = useRef({ onChange, onRun });
  calls.current = { onChange, onRun };
  const locked = useRef(new Compartment());
  const wrapped = useRef(new Compartment());

  useEffect(() => {
    const lock = locked.current;
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(), history(), drawSelection(), indentOnInput(), bracketMatching(), highlightActiveLine(),
          indentUnit.of('    '), EditorState.tabSize.of(4), java ? javaLanguage() : [], syntaxHighlighting(colours), errorField,
          wrapped.current.of(wrapping(wrap)),
          lock.of([EditorState.readOnly.of(!!readOnly), EditorView.editable.of(!readOnly)]),
          keymap.of([{ key: 'Mod-Enter', run: () => { calls.current.onRun?.(); return true; } }, indentWithTab, ...defaultKeymap.filter((k) => k.key !== 'Mod-Enter'), ...historyKeymap]),
          EditorView.contentAttributes.of({ 'aria-label': label, autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', tabindex: '0', ...(readOnly && { 'aria-readonly': 'true' }) }),
          EditorView.updateListener.of((u) => { if (u.docChanged) calls.current.onChange?.(u.state.doc.toString()); }),
        ],
      }),
    });
    view.current = v;
    return () => { v.destroy(); view.current = null; };
    // A new file gets a new editor (key), so later changes of value come only from outside, below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value]);
  useEffect(() => { view.current?.dispatch({ effects: wrapped.current.reconfigure(wrapping(wrap)) }); }, [wrap]);
  useEffect(() => { view.current?.dispatch({ effects: setError.of(errorLine) }); }, [errorLine]);

  useImperativeHandle(ref, () => ({
    insert(text) {
      const v = view.current;
      if (!v) return;
      const pairs: Record<string, string> = { '{': '}', '(': ')', '[': ']', '"': '"' };
      const { from, to } = v.state.selection.main;
      const close = from === to && pairs[text] ? pairs[text]! : '';
      v.dispatch({ changes: { from, to, insert: text + close }, selection: { anchor: from + text.length }, scrollIntoView: true, userEvent: 'input' });
      v.focus();
    },
    undo() { if (view.current) { undo(view.current); view.current.focus(); } },
    redo() { if (view.current) redo(view.current); },
    move(by) {
      const v = view.current;
      if (!v) return;
      const at = Math.max(0, Math.min(v.state.doc.length, v.state.selection.main.head + by));
      v.dispatch({ selection: { anchor: at }, scrollIntoView: true });
      v.focus();
    },
    tab() {
      const v = view.current;
      if (!v) return;
      v.dispatch(v.state.replaceSelection('    '), { scrollIntoView: true });
      v.focus();
    },
    goTo(line) {
      const v = view.current;
      if (!v) return;
      const l = v.state.doc.line(Math.max(1, Math.min(line, v.state.doc.lines)));
      const indent = /^\s*/.exec(l.text)![0].length;
      v.dispatch({ selection: { anchor: Math.max(l.from + indent, l.to) }, effects: EditorView.scrollIntoView(l.from, { y: 'center' }) });
      v.focus();
    },
    focus() { view.current?.focus(); },
  }), []);

  return <div className="editor" ref={host} />;
}
