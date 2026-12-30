import { ArrowLeft, ArrowRight, IndentIncrease, Undo2 } from 'lucide-react';
import type { RefObject } from 'react';
import type { EditorHandle } from './Editor';

const KEYS = ['{', '}', '(', ')', ';', '"', '.', '=', '<', '>', '[', ']', '+', '-', '*', '/', '@', '!', '&', '|'];
/** Signs that are hard to reach on a phone keyboard. A tap must not close the keyboard. */
export function SymbolRow({ editor }: { editor: RefObject<EditorHandle | null> }) {
  const key = (label: React.ReactNode, name: string, action: () => void) => (
    <button key={name} type="button" tabIndex={-1} aria-label={name} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={action}>{label}</button>
  );
  return (
    <div className="symbols ink" role="toolbar" aria-label="Java signs">
      {key(<IndentIncrease aria-hidden />, 'Tab', () => editor.current?.tab())}
      {key(<Undo2 aria-hidden />, 'Undo', () => editor.current?.undo())}
      {key(<ArrowLeft aria-hidden />, 'Cursor left', () => editor.current?.move(-1))}
      {key(<ArrowRight aria-hidden />, 'Cursor right', () => editor.current?.move(1))}
      {KEYS.map((k) => key(k, k, () => editor.current?.insert(k)))}
    </div>
  );
}
