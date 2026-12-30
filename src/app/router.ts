import { useEffect, useRef, useSyncExternalStore } from 'react';

/** Hash routes work on GitHub Pages without a server. "#/period/2-7/code" becomes ["period","2-7","code"]. */
const read = () => location.hash.replace(/^#\/?/, '');
function subscribe(change: () => void) {
  addEventListener('hashchange', change);
  return () => removeEventListener('hashchange', change);
}
export function useRoute(): string[] {
  const hash = useSyncExternalStore(subscribe, read);
  return hash.split('/').filter(Boolean).map(decodeURIComponent);
}
export const link = (...parts: (string | number)[]) => `#/${parts.join('/')}`;
export function go(to: string, replace = false) {
  if (!replace) { location.hash = to; return; }
  history.replaceState(history.state, '', to);
  dispatchEvent(new HashChangeEvent('hashchange'));
}

/** Opens a page from inside a sheet. The page takes the place of the sheet in the history. */
export function goFromSheet(to: string, close: () => void) {
  history.replaceState(null, '', to);
  close();
  dispatchEvent(new HashChangeEvent('hashchange'));
}

/** Remembers the scroll position of every page during a visit. */
const positions = new Map<string, number>();
export function useScrollMemory(key: string, ready = true) {
  const last = useRef(key);
  useEffect(() => {
    if (!ready) return;
    last.current = key;
    scrollTo(0, positions.get(key) ?? 0);
    const save = () => { if (last.current === key && read().startsWith(key.split('?')[0]!)) positions.set(key, scrollY); };
    addEventListener('scroll', save, { passive: true });
    return () => removeEventListener('scroll', save);
  }, [key, ready]);
}

/** The Back button closes a sheet or dialog, and does not leave the page. */
export function useBackToClose(open: boolean, close: () => void) {
  const action = useRef(close);
  action.current = close;
  useEffect(() => {
    if (!open) return;
    let byBack = false;
    const here = location.hash;
    history.pushState({ sheet: true }, '');
    const onPop = () => { byBack = true; action.current(); };
    addEventListener('popstate', onPop);
    return () => {
      removeEventListener('popstate', onPop);
      if (!byBack && location.hash === here && history.state?.sheet) history.back();
    };
  }, [open]);
}

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (change) => { const m = matchMedia(query); m.addEventListener('change', change); return () => m.removeEventListener('change', change); },
    () => matchMedia(query).matches,
  );
}
export type Screen = 'phone' | 'tablet' | 'laptop';
export function useScreen(): Screen {
  const laptop = useMedia('(min-width: 1024px)');
  const tablet = useMedia('(min-width: 768px)');
  return laptop ? 'laptop' : tablet ? 'tablet' : 'phone';
}
