import { Maximize, Minus, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { java } from '../runner/java';

/** Places the Java frame over this box while a program window is open. The frame itself never moves in the page. */
export function Stage() {
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const stage = java.stage;
    if (!stage) return;
    stage.classList.add('open');
    let last = '';
    let id = 0;
    const place = () => {
      const r = box.current?.getBoundingClientRect();
      if (r) {
        const next = `${r.left},${r.top},${r.width},${r.height},${zoom}`;
        if (next !== last) {
          last = next;
          Object.assign(stage.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
          stage.style.setProperty('--zoom', String(zoom));
        }
      }
      id = requestAnimationFrame(place);
    };
    place();
    return () => { cancelAnimationFrame(id); stage.classList.remove('open'); stage.removeAttribute('style'); };
  }, [zoom]);
  return (
    <div className="window">
      <div className="window-bar">
        <strong>Program window</strong>
        <span>
          <button type="button" className="icon" aria-label="Smaller" disabled={zoom <= 0.75} onClick={() => setZoom(zoom - 0.25)}><Minus aria-hidden /></button>
          <button type="button" className="icon" aria-label="Bigger" disabled={zoom >= 2} onClick={() => setZoom(zoom + 0.25)}><Plus aria-hidden /></button>
          {document.fullscreenEnabled && <button type="button" className="icon" aria-label="Full screen" onClick={() => void java.stage?.requestFullscreen()}><Maximize aria-hidden /></button>}
        </span>
      </div>
      <div className="window-box" ref={box} />
    </div>
  );
}
