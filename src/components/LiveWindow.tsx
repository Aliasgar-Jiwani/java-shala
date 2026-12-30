import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { java } from '../runner/java';
import { keyMessage } from '../runner/live';

/** An invisible letter. Phones report Backspace only if there is something to delete. */
const MARK = '\u200b';

/** The window of a program that runs on our Java server: a live picture that takes clicks and keys. */
export function LiveWindow() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [title, setTitle] = useState('');
  const [zoom, setZoom] = useState(1);
  const [size, setSize] = useState({ w: 300, h: 180 });
  const moved = useRef(0);
  const leaving = useRef(false);

  useEffect(() => {
    let newest = 0;
    const show = async () => {
      const { screen } = java;
      if (!screen) return;
      const turn = ++newest;
      const picture = await createImageBitmap(new Blob([Uint8Array.from(atob(screen.png), (c) => c.charCodeAt(0))], { type: 'image/png' }));
      const c = canvas.current;
      if (!c || turn !== newest) return;
      if (c.width !== picture.width || c.height !== picture.height) { c.width = picture.width; c.height = picture.height; setSize({ w: c.width, h: c.height }); }
      c.getContext('2d')!.drawImage(picture, 0, 0);
      setTitle(screen.title);
    };
    java.onScreen = () => void show();
    void show();
    canvas.current?.focus({ preventScroll: true });
    return () => { java.onScreen = undefined; newest = -1; };
  }, []);

  const at = (e: PointerEvent) => {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    return { x: Math.round(((e.clientX - r.left) * c.width) / r.width), y: Math.round(((e.clientY - r.top) * c.height) / r.height), button: e.button === 2 ? 2 : 1 };
  };
  const keys = (e: KeyboardEvent) => {
    // Escape and then Tab leaves the window, as in the code editor.
    if (e.key === 'Tab' && leaving.current) { leaving.current = false; return; }
    leaving.current = e.key === 'Escape';
    const message = keyMessage(e);
    if (!message) return;
    e.preventDefault();
    e.stopPropagation();
    java.input(message);
  };
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  return (
    <div className="window">
      <div className="window-bar">
        <strong>{title || 'Program window'}</strong>
        <span>
          <button type="button" className="icon" aria-label="Smaller" disabled={zoom <= 0.75} onClick={() => setZoom(zoom - 0.25)}><Minus aria-hidden /></button>
          <button type="button" className="icon" aria-label="Bigger" disabled={zoom >= 2} onClick={() => setZoom(zoom + 0.25)}><Plus aria-hidden /></button>
          <button type="button" className="icon" aria-label="Close the program window" onClick={() => java.input({ do: 'close' })}><X aria-hidden /></button>
        </span>
      </div>
      <div className="live-box">
        <canvas ref={canvas} width={size.w} height={size.h} tabIndex={0} role="application" style={{ width: size.w * zoom, maxWidth: zoom <= 1 ? '100%' : undefined }}
          aria-label={`Window of the program${title && `: ${title}`}. Click and type in it. Press Escape and then Tab to leave.`}
          onPointerDown={(e) => { e.currentTarget.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); java.input({ do: 'down', ...at(e) }); }}
          onPointerUp={(e) => java.input({ do: 'up', ...at(e) })}
          onPointerMove={(e) => { const now = performance.now(); if (now - moved.current < 60) return; moved.current = now; java.input({ do: 'move', ...at(e) }); }}
          onWheel={(e) => java.input({ do: 'wheel', by: Math.sign(e.deltaY) })}
          onContextMenu={(e) => e.preventDefault()} onKeyDown={keys} />
      </div>
      {touch && (
        <label className="live-type">Type in the window
          <input value={MARK} autoCapitalize="off" autoCorrect="off" spellCheck={false}
            onChange={(e) => { const { value } = e.target; java.input(value.length < MARK.length ? { do: 'key', code: 8, modifiers: 0 } : { do: 'type', text: value.replace(MARK, '') }); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); java.input(keyMessage(e)!); } }} /></label>
      )}
    </div>
  );
}
