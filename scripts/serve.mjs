/*
 * Shows the finished site in dist. No packages needed.
 *   npm start             only this PC can open it
 *   npm run start:phone   phones on the same Wi-Fi can open it too
 * CheerpJ reads parts of the jar files, so the server must answer "Range" requests.
 */
import { exec } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PHONE = process.argv.includes('--phone');
// "--open=preview/" opens that page in the browser.
const OPEN = process.argv.find((a) => /^--open=[\w/-]*$/.test(a))?.slice(7);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.java': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2', '.jar': 'application/java-archive', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json',
};

/** The file for an address, or null if it is missing, hidden or outside this folder. */
function find(address) {
  let name;
  try { name = decodeURIComponent(new URL(address, 'http://localhost').pathname); } catch { return null; }
  if (name.endsWith('/')) name += 'index.html';
  const file = path.resolve(ROOT, `.${path.sep}${name}`);
  const inside = path.relative(ROOT, file);
  if (inside.startsWith('..') || path.isAbsolute(inside)) return null;
  if (inside.split(path.sep).some((part) => part.startsWith('.') || part === 'node_modules')) return null;
  // A name that Windows does not allow, or a file that is locked for a moment, must not stop the server.
  try { const info = fs.statSync(file); return info.isFile() ? { file, info } : null; } catch { return null; }
}

const server = http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') { response.writeHead(405).end(); return; }
  const found = find(request.url);
  if (!found) { response.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); return; }

  const { file, info } = found;
  const kind = path.extname(file).toLowerCase();
  const headers = {
    'Content-Type': TYPES[kind] || 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Last-Modified': info.mtime.toUTCString(),
    ETag: `"${info.size.toString(16)}-${Math.trunc(info.mtimeMs).toString(16)}"`,
    'Cache-Control': kind === '.jar' ? 'max-age=600' : 'no-cache',
  };

  let start = 0;
  let end = info.size - 1;
  let status = 200;
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range || '');
  if (range && (range[1] || range[2])) {
    start = range[1] ? Number(range[1]) : Math.max(0, info.size - Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) { response.writeHead(416, { 'Content-Range': `bytes */${info.size}` }).end(); return; }
    status = 206;
    headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
  }
  headers['Content-Length'] = Math.max(0, end - start + 1);
  response.writeHead(status, headers);
  if (request.method === 'HEAD' || info.size === 0) { response.end(); return; }
  response.on('error', () => {});
  fs.createReadStream(file, { start, end }).on('error', () => response.destroy()).pipe(response);
});

let port = Number(process.env.PORT) || 5173;
server.on('error', (problem) => {
  if (problem.code === 'EADDRINUSE') { port += 1; listen(); return; }
  console.error(problem.message);
  process.exit(1);
});
server.on('listening', () => {
  if (OPEN !== undefined) exec(`${{ win32: 'start ""', darwin: 'open' }[process.platform] || 'xdg-open'} "http://localhost:${port}/${OPEN}"`, () => {});
  console.log(`\n  JavaShala is running. Press Ctrl+C to stop.\n\n  This PC:  http://localhost:${port}/`);
  if (!PHONE) { console.log('  Phone:    stop this, then use "npm run start:phone"\n'); return; }
  const addresses = Object.values(os.networkInterfaces()).flat()
    .filter((a) => a.family === 'IPv4' && !a.internal).map((a) => a.address);
  addresses.forEach((a) => console.log(`  Phone:    http://${a}:${port}/`));
  console.log('\n  The phone must be on the same Wi-Fi. If Windows asks, allow Node.js on private networks.');
  console.log('  With more than one phone address, try the one that starts with 192.168 first.\n');
});
function listen() { server.listen(port, PHONE ? '0.0.0.0' : 'localhost'); }
listen();
