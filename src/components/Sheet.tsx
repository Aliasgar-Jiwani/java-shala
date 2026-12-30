import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useBackToClose } from '../app/router';

/** A bottom sheet on phones and a dialog on bigger screens. Esc, Back and a tap outside close it. */
export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useBackToClose(open, onClose);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); d.querySelector<HTMLElement>('[data-first]')?.focus(); }
    if (!open && d.open) d.close();
  }, [open]);
  if (!open) return null;
  return (
    <dialog ref={ref} className={`sheet${wide ? ' wide' : ''}`} aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="sheet-body">
        <header><h2 id={id}>{title}</h2><button type="button" className="icon" onClick={onClose} aria-label="Close"><X aria-hidden /></button></header>
        {children}
      </div>
    </dialog>
  );
}
