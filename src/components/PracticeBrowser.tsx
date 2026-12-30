import { RotateCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { java, type Run } from '../runner/java';

const STYLE = `<style>*{box-sizing:border-box}body{font:16px/1.5 system-ui,sans-serif;margin:12px;color:#17213F;background:#fff}a{color:#24387F}input,select,button{font:inherit;padding:6px;margin:4px 0;max-width:100%}label{display:block}</style>`;
/** Shows the replies of the practice server as pages. Scripts are off, and links and forms go back to the servlet. */
export function PracticeBrowser({ run, home }: { run: Run; home: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [address, setAddress] = useState(home);
  const { reply } = run;
  useEffect(() => { if (reply) setAddress(reply.address); }, [reply]);
  const open = (to: string) => java.request('GET', to.replace(/^https?:\/\/[^/]+/, '') || home);

  useEffect(() => {
    const f = frame.current;
    if (!f || !reply) return;
    const base = reply.address;
    const full = (to: string) => new URL(to, `http://localhost:8080${base}`);
    f.srcdoc = STYLE + (reply.type.includes('html') ? reply.body : `<pre>${reply.body.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`);
    f.onload = () => {
      const d = f.contentDocument;
      if (!d) return;
      d.addEventListener('click', (e) => {
        const a = (e.target as Element).closest?.('a[href]');
        if (!a) return;
        e.preventDefault();
        const u = full(a.getAttribute('href')!);
        java.request('GET', u.pathname + u.search);
      });
      d.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target as HTMLFormElement;
        const button = (e as SubmitEvent).submitter as HTMLButtonElement | null;
        const data = new URLSearchParams([...new FormData(form)].map(([k, v]) => [k, String(v)] as [string, string]));
        if (button?.name) data.append(button.name, button.value);
        const u = full(form.getAttribute('action') || base);
        if ((form.getAttribute('method') || 'get').toLowerCase() === 'post') java.request('POST', u.pathname + u.search, data.toString());
        else java.request('GET', `${u.pathname}?${data}`);
      });
    };
  }, [reply]);

  return (
    <div className="browser">
      <form className="address" onSubmit={(e) => { e.preventDefault(); open(address); }}>
        <button type="button" className="icon" aria-label="Load again" onClick={() => open(reply?.address ?? home)}><RotateCw aria-hidden /></button>
        <label><span className="sr">Address</span><input value={`http://localhost:8080${address}`} onChange={(e) => setAddress(e.target.value.replace(/^http:\/\/localhost:8080/, ''))} autoCapitalize="off" spellCheck={false} /></label>
        <button type="submit" className="btn small">Open</button>
      </form>
      <iframe ref={frame} title="Page from your servlet" sandbox="allow-same-origin allow-forms" />
      <dl className="memory">
        <dt>Status</dt><dd>{run.waiting ? 'Waiting…' : reply ? `${reply.status} ${reply.status === 200 ? 'OK' : reply.status === 404 ? 'Not found' : ''}` : '–'}</dd>
        <dt>Cookies in the browser</dt><dd>{reply?.cookies.trim() || 'none'}</dd>
        <dt>Sessions on the server</dt><dd>{reply?.sessions.trim() || 'none'}</dd>
      </dl>
      <button type="button" className="link" onClick={() => java.request('FORGET', reply?.address ?? home)}>Forget all cookies</button>
    </div>
  );
}
