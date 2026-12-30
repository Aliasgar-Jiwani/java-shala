// Runs after "vite build". Writes dist/sw.js, which keeps the pages of the site for use without internet.
// Java itself is never cached here: it comes from the CheerpJ server, and the .jar files need ranges.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
const files = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? files(join(d, n)) : [join(d, n)]));
const all = files('dist').map((f) => relative('dist', f).replaceAll('\\', '/')).filter((f) => !/\.(jar|map)$/.test(f) && !['sw.js', 'runner.html', 'runner.js'].includes(f) && !f.startsWith('licences/') && !/assets\/(html2canvas|purify|index\.es)/.test(f)).sort();
const version = createHash('sha256').update(all.map((f) => f + readFileSync(join('dist', f)).toString('base64')).join('')).digest('hex').slice(0, 12);
// The home page and its files come first. The rest is fetched quietly after that.
const first = all.filter((f) => /^(index\.html|assets\/index-|fonts\/|icon|manifest)/.test(f));
writeFileSync('dist/sw.js', `/* Made by scripts/make-offline.mjs. */
const NAME = 'javashala-${version}';
const FIRST = ${JSON.stringify(['./', ...first])};
const REST = ${JSON.stringify(all.filter((f) => !first.includes(f)))};
self.addEventListener('install', (e) => { e.waitUntil(caches.open(NAME).then((c) => c.addAll(FIRST)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  // Only the caches of JavaShala are removed. Other sites of this teacher use the same address.
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('javashala-') && n !== NAME).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'rest') e.waitUntil(caches.open(NAME).then(async (c) => { for (const f of REST) if (!(await c.match(f))) await c.add(f).catch(() => {}); })); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  const home = new URL('./', self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== home.origin || !u.pathname.startsWith(home.pathname)) return;
  const path = u.pathname.slice(home.pathname.length);
  if (/\\.jar$|^runner\\.|^licences\\//.test(path) || e.request.headers.has('range')) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).then((r) => { if (r.ok && !path) { const copy = r.clone(); e.waitUntil(caches.open(NAME).then((c) => c.put('./', copy))); } return r; }).catch(() => caches.match('./'))); return; }
  e.respondWith(caches.open(NAME).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
`);
const js = all.filter((f) => f.endsWith('.js'));
console.log(`Offline list: ${all.length} files, version ${version}, ${js.length} scripts.`);
