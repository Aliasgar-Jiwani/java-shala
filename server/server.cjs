/*
 * The Java server of JavaShala, for programs that need a window or the database (Unit 4, and periods 5.1 and 5.2).
 * One WebSocket is one run of one student: the first message is the program, then clicks and keys go in, and the
 * messages of Java and pictures of the window come out. Live.java does the work, in its own process for each run.
 *   GET /api/java/status   tells the site that this server is here
 *   WS  /api/java/run      runs a program
 */
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT || 80);
const JAVA = process.env.JAVA || 'java';
/** Other sites that may use this server, such as https://name.github.io. The site beside it always may. */
const ALSO = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
/** Open programs at the same time in one container. One needs about 60 MB, and the free plan of Vercel has 2 GB. */
const PLACES = Number(process.env.MAX_RUNS || 24);
/** Programs that start at the same time. More would make everybody wait for the slowest. */
const STARTS = Number(process.env.MAX_STARTS || 2);
const QUEUE_SECONDS = Number(process.env.MAX_QUEUE_SECONDS || 150);
/** A window that nobody touches for so long is closed. It takes a place and processor time. */
const IDLE_SECONDS = Number(process.env.MAX_IDLE_SECONDS || 100);
const SECONDS = Number(process.env.MAX_SECONDS || 270); // Vercel closes a connection after 300 s
const CPU = Number(process.env.MAX_CPU_SECONDS || 25);
const MAX_JOB = 300_000;

const lib = path.join(__dirname, 'lib');
const classPath = ['live.jar', 'javac.jar', 'javashala-lab.jar', 'hsqldb.jar'].map((j) => path.join(lib, j)).join(':');
const flags = ['-Xmx96m', '-Xss512k', '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1', '-Xshare:auto', '-Dfile.encoding=UTF-8', '-Djavax.accessibility.assistive_technologies=', '-cp', classPath, 'Live'];
let running = 0;
let starting = 0;
/** Students who wait for a place, the first one first. */
const queue = [];
function next() {
  while (queue.length && running < PLACES && starting < STARTS) queue.shift().go();
  queue.forEach((student, i) => student.tell(i + 1));
}
/** Every run gets a user of its own without any rights, if the host lets the container do that. */
let people = 0;
const canSwitch = process.getuid() === 0 && spawnSync('true', { uid: 20000, gid: 65534 }).status === 0;
const newUser = () => (canSwitch ? { uid: 20000 + (people = (people + 1) % 5000), gid: 65534 } : {});

/** A virtual screen for one run. One is always kept ready, so a student does not wait for it. */
function newScreen() {
  const user = newUser();
  const child = spawn('Xvfb', ['-displayfd', '3', '-screen', '0', '800x600x24', '-nolisten', 'tcp', '-noreset', '-extension', 'GLX'], { ...user, env: { PATH: process.env.PATH }, stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
  const name = new Promise((resolve, reject) => {
    let text = '';
    child.stdio[3].on('data', (d) => { text += d; if (text.includes('\n')) resolve(`:${text.trim()}`); });
    child.on('error', reject);
    child.on('exit', () => reject(new Error('The virtual screen ended')));
  });
  name.catch(() => {});
  return { name, user, end: () => child.kill('SIGKILL') };
}
let spare;
const takeScreen = () => { const s = spare ?? newScreen(); spare = undefined; return s; };

const base64 = (v) => Buffer.from(String(v ?? ''), 'utf8').toString('base64') || '-';
const number = (v) => String(Math.trunc(Number(v)) || 0);
/** What the page may send while a program runs. Everything else is ignored. */
const COMMANDS = {
  stop: () => 'stop', close: () => 'close',
  request: (m) => `request ${base64(m.text)}`, type: (m) => `type ${base64(String(m.text).slice(0, 500))}`,
  move: (m) => `move ${number(m.x)} ${number(m.y)}`, down: (m) => `down ${number(m.x)} ${number(m.y)} ${number(m.button)}`, up: (m) => `up ${number(m.x)} ${number(m.y)} ${number(m.button)}`,
  wheel: (m) => `wheel ${number(m.by)}`, key: (m) => `key ${number(m.code)} ${number(m.modifiers)}`,
};

async function run(socket) {
  let child, screen, dir, clock, beat, student;
  let over = false;
  let inside = false;
  let isStarting = false;
  let used = Date.now();
  const started = () => { if (isStarting) { isStarting = false; starting--; next(); } };
  /** 1000: the run is over. 1011: Java could not start here, and the page runs the program in the browser. */
  const end = (code = 1000) => {
    if (over) return;
    over = true;
    if (queue.includes(student)) queue.splice(queue.indexOf(student), 1);
    if (inside) running--;
    clearTimeout(clock);
    clearInterval(beat);
    child?.kill('SIGKILL');
    screen?.end();
    if (dir) fs.rm(dir, { recursive: true, force: true }, () => {});
    socket.close(code);
    if (running < PLACES) spare ??= newScreen();
    started();
    next();
  };
  socket.on('close', () => end());
  socket.on('error', () => end());
  beat = setInterval(() => socket.ping(), 25000);
  clock = setTimeout(() => end(), 10000);                      // the program must arrive soon
  socket.once('message', async (data) => {
    try {
      const { nonce, main, stdin, files } = JSON.parse(data);
      if (!/^\w{1,20}$/.test(nonce) || !Array.isArray(files) || files.length > 40) throw new Error('This is not a job');
      const text = files.map((f) => f.text).join('\n');
      const say = (name, data = '{}') => { if (socket.readyState === 1) socket.send(`[[JS ${nonce} ${name} ${data}]]\n`); };
      clearTimeout(clock);
      // 1013: no place became free in time, and the page runs the program in the browser.
      clock = setTimeout(() => end(1013), QUEUE_SECONDS * 1000);
      await new Promise((go) => { student = { go: () => { inside = isStarting = true; running++; starting++; go(); }, tell: (place) => say('wait', `{"place":"${place}"}`) }; queue.push(student); next(); });
      if (over) return;
      clearTimeout(clock);
      setTimeout(started, 6000);
      used = Date.now();
      const env = { PATH: process.env.PATH, LANG: 'C.UTF-8', HOME: '/nonexistent' };
      if (/java\.awt|javax\.swing|java\.applet/.test(text)) { screen = takeScreen(); env.DISPLAY = await screen.name; }
      if (over) return;
      const user = screen?.user ?? newUser();
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'run-'));
      if (user.uid) fs.chownSync(dir, user.uid, user.gid);
      // "ulimit" stops a program that eats the processor or fills the disk.
      child = spawn('/bin/sh', ['-c', `ulimit -t ${CPU}; ulimit -f 20480; exec "$0" "$@"`, JAVA, ...(env.DISPLAY ? [] : ['-Djava.awt.headless=true']), ...flags], { ...user, cwd: dir, env, stdio: ['pipe', 'pipe', 'pipe'] });
      let tail = '';
      child.stdout.setEncoding('latin1');
      child.stdout.on('data', (d) => { tail = (tail + d).slice(-400); if (isStarting && / (screen|done) \{/.test(d)) started(); if (socket.readyState === 1) socket.send(d); });
      child.stderr.on('data', (d) => process.stderr.write(d));
      child.stdin.on('error', () => {});
      child.on('error', () => end(1011));
      child.on('exit', (code, signal) => { if (!tail.includes(' done {') && (signal || code > 128)) say('timeup'); setTimeout(() => end(tail ? 1000 : 1011), 50); });
      child.stdin.write(`job ${[nonce, main, stdin, ...files.flatMap((f) => [f.name, f.text])].map(base64).join(' ')}\n`);
      const born = Date.now();
      clock = setInterval(() => {
        const now = Date.now();
        if (now - born > SECONDS * 1000 || (screen && now - used > IDLE_SECONDS * 1000)) { say('timeup'); end(); }
      }, 2000);
      socket.on('message', (more) => {
        try { const m = JSON.parse(more); const line = COMMANDS[m.do]?.(m); if (line) { used = Date.now(); child.stdin.write(`${line}\n`); } } catch { /* not for us */ }
      });
    } catch (problem) { console.error(problem.message); end(1011); }
  });
}

const known = (request) => {
  const { origin, host } = request.headers;
  if (!origin) return false;
  const own = request.headers['x-forwarded-host'] || host;
  try { return new URL(origin).host === own || ALSO.includes(origin); } catch { return false; }
};
const server = http.createServer((request, response) => {
  const isStatus = request.method === 'GET' && request.url.split('?')[0] === '/api/java/status';
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  if (ALSO.includes(request.headers.origin)) headers['Access-Control-Allow-Origin'] = request.headers.origin;
  response.writeHead(isStatus ? 200 : 404, headers).end(JSON.stringify(isStatus ? { java: 8, free: PLACES - running, waiting: queue.length } : { error: 'Not found' }));
});
const sockets = new WebSocketServer({ noServer: true, maxPayload: MAX_JOB });
server.on('upgrade', (request, socket, head) => {
  const refuse = (status) => socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
  if (request.url.split('?')[0] !== '/api/java/run') return refuse('404 Not Found');
  if (!known(request)) return refuse('403 Forbidden');
  if (queue.length > 200) return refuse('503 Service Unavailable');
  sockets.handleUpgrade(request, socket, head, run);
});
server.listen(PORT, () => { console.log(`JavaShala's Java server listens on port ${PORT}`); spare = newScreen(); });
process.on('SIGTERM', () => { server.close(); for (const s of sockets.clients) s.close(1001); setTimeout(() => process.exit(0), 500); });
