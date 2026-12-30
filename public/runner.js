/*
 * Runs inside runner.html, in an iframe. Loads CheerpJ, runs in.javashala.lab.LabRunner, and
 * passes its messages to the page. Reloading the iframe throws the whole Java machine away.
 */
(() => {
  'use strict';

  const LOADER = 'https://cjrtnc.leaningtech.com/5.1/loader.js';
  const options = new URLSearchParams(location.search);
  const folder = new URL('.', location.href).pathname;       // "/javashala/" on GitHub Pages
  const encoder = new TextEncoder();
  const tell = (type, data = {}) => parent.postMessage({ from: 'javashala', nonce, ...data, type }, location.origin);

  // The blocks of 128 KB of Java's own library that every start needs, from..to, measured on CheerpJ 5.1 with
  // Java 8, in the order in which Java wants them. They are fetched together. Java alone asks for them one after
  // the other, and then the waiting times add up. A block that is missing here still comes when Java asks for it.
  const NEEDED = {
    '8/jre/lib/meta-index': [[0, 0]],
    '8/lib/ext/zipfs.jar': [[0, 0]],
    '8/lib/ext/sunjce_provider.jar': [[0, 1]],
    '8/lib/ext/sunec.jar': [[0, 0]],
    '8/jre/lib/javaws.jar': [[0, 0], [10, 12]],
    '8/jre/lib/resources.jar': [[0, 0], [7, 8]],
    '8/jre/lib/charsets.jar': [[0, 0], [12, 13]],
    '8/jre/lib/jce.jar': [[0, 0]],
    '8/jre/lib/jsse.jar': [[0, 0], [5, 6]],
    '8/lib/ext/localedata.jar': [[0, 1], [7, 8]],
    '8/lib/ext/meta-index': [[0, 0]],
    '8/jre/lib/cheerpj-awt.jar': [[0, 0]],
    'etc/users': [[0, 0]],
    '8/jre/lib/rt.jar': [[0, 0], [181, 205], [77, 83], [86, 96], [158, 167], [169, 179], [114, 119], [135, 136], [140, 146]],
  };
  // The same for the extra parts of some programs, measured with all 40 lessons.
  const MORE = [
    [/java\.awt|javax\.swing|java\.applet/, {
      'fc/fonts/fonts.conf': [[0, 0]],
      'fc/cache/e21edda6a7db77f35ca341e0c3cb2a22-le32d8.cache-7': [[0, 0]],
      'fc/ttf/LiberationSans-Regular.ttf': [[0, 0], [2, 3]],
      'fc/ttf/LiberationSans-Bold.ttf': [[0, 0], [2, 3]],
      '8/lib/security/java.security': [[0, 0]],
      '8/jre/lib/resources.jar': [[5, 6]],
      '8/jre/lib/rt.jar': [[73, 76], [84, 84], [100, 108], [111, 112], [122, 125], [127, 134], [138, 139], [156, 157], [168, 168], [180, 180]],
    }],
    [/java\.sql/, {
      '8/lib/tzdb.dat': [[0, 0]],
      '8/lib/currency.data': [[0, 0]],
      '8/lib/security/java.security': [[0, 0]],
      '8/jre/lib/rt.jar': [[84, 85], [149, 150], [154, 157], [168, 168]],
    }],
    [/java\.rmi|ObjectOutputStream|ServerSocket|DatagramSocket/, {
      '8/lib/security/java.security': [[0, 0]],
      '8/jre/lib/rt.jar': [[137, 137], [154, 155], [168, 168], [180, 180]],
    }],
  ];
  const NEEDED_MB = 12.3;                              // together, in MB. Some blocks are the short end of a file.

  const WARM = 'warm';
  let nonce = '';
  let next = '';              // the run that waits until Java is ready
  let pending = '';
  let starting = null;
  let warming = null;
  let warmDone = () => {};

  /** Splits the raw console text into messages: [[JS nonce name {json}]] */
  function receive(text) {
    pending += text;
    for (;;) {
      const start = pending.indexOf('[[JS ');
      const end = start < 0 ? -1 : pending.indexOf(']]', start);
      if (end < 0) {
        // Keep a message that is only half here. Anything else came from the Java machine itself.
        const keep = start >= 0 ? start : Math.max(0, pending.length - 5);
        report(pending.slice(0, keep));
        pending = pending.slice(keep);
        return;
      }
      report(pending.slice(0, start));
      const [, from, name, json] = /^\[\[JS (\S+) (\S+) (.*)$/s.exec(pending.slice(start, end)) || [];
      pending = pending.slice(end + 2);
      if (from !== nonce) continue;
      if (nonce === WARM) { if (name === 'done') warmDone(); continue; }
      let data = null;
      try { data = JSON.parse(json); } catch { report(json); }
      // An exception's Java type must not replace the message's own type.
      if (data) tell(name, { ...data, javaType: data.type });
    }
  }

  function report(text) {
    if (text.trim()) tell('raw', { text });
  }

  /** CheerpJ sends all console text through ConInodeOps. Older builds only fill #console. */
  function listen() {
    const decoders = new WeakMap();
    const ops = globalThis.ConInodeOps;
    if (ops && typeof ops.writeAsync === 'function') {
      ops.writeAsync = (process, offset, buffer, from, length, done) => {
        let decoder = decoders.get(process);
        if (!decoder) decoders.set(process, (decoder = new TextDecoder()));
        receive(decoder.decode(new Uint8Array(buffer.buffer, buffer.byteOffset + from, length), { stream: true }));
        done(length);
      };
      return;
    }
    const element = document.getElementById('console');
    let seen = 0;
    new MutationObserver(() => {
      const all = element.textContent;
      receive(all.slice(seen));
      seen = all.length;
    }).observe(element, { childList: true, characterData: true, subtree: true });
  }

  /** Downloads a jar once, whole. CheerpJ's many small reads are then answered from the cache. */
  const jars = {};
  const jar = (name) => (jars[name] ??= download(name).catch((problem) => { delete jars[name]; throw problem; }));
  async function download(name) {
    const response = await fetch(`java/${name}`);
    if (!response.ok) throw new Error(`java/${name} is missing (${response.status})`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (options.get('jars') !== 'memory') return `/app${folder}java/${name}`;
    cheerpOSAddStringFile(`/str/${name}`, bytes);
    return `/str/${name}`;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error('CheerpJ could not be downloaded. Check the internet connection.'));
      document.head.append(script);
    });
  }

  const resources = async () => {
    const list = await cjGetRuntimeResources();
    return typeof list === 'string' ? list : JSON.stringify(list);
  };

  /*
   * Java's library is one file of 26 MB (rt.jar). CheerpJ reads it in many pieces. The browser stores them all
   * under one address and lets only one request at a time use it: while one missing piece comes slowly, all the
   * others wait, also those that are on the device already. A page that is loaded again begins that piece anew.
   * On a slow way to the server, Java then never starts. So JavaShala fetches the pieces itself, in blocks of
   * 128 KB, and keeps every block on its own in IndexedDB. What has arrived is never asked for again.
   * This replaces one inner step of CheerpJ 5.1 (IFrameProxyDownloader.send). If that is missing in another
   * version, or if a request looks unusual, CheerpJ does it in its own way.
   */
  const BLOCK = 131072;
  const LANES = 6;
  const QUIET = 20000;
  const CDN = LOADER.slice(0, LOADER.lastIndexOf('/') + 1);
  const load = { wire: 0, open: 0 };                   // bytes from the internet, requests now
  const keysOf = (list) => Object.entries(list).flatMap(([path, parts]) =>
    parts.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => `${path}#${from + i}`)));
  const needed = keysOf(NEEDED);
  let extra = [];                                      // the blocks that this program needs besides
  const here = new Set();                              // the blocks that are on this device
  let looked;                                          // set when the list of stored blocks was read

  const store = (() => {
    let base;
    const memory = new Map();                          // used if the browser has no storage for this page
    const open = () => (base ??= new Promise((resolve) => {
      try {
        const request = indexedDB.open(`javashala-java-${CDN.split('/').at(-2)}`, 1);
        request.onupgradeneeded = () => { request.result.createObjectStore('blocks'); request.result.createObjectStore('files'); };
        request.onsuccess = () => resolve(request.result);
        request.onerror = request.onblocked = () => resolve(null);
      } catch { resolve(null); }                       // a private window may refuse it
    }));
    return {
      async get(table, key) {
        const db = await open();
        if (!db) return memory.get(`${table} ${key}`);
        return new Promise((resolve) => {
          try {
            const request = db.transaction(table).objectStore(table).get(key);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => resolve(undefined);
          } catch { resolve(undefined); }
        });
      },
      async keys(table) {
        const db = await open();
        if (!db) return [];
        return new Promise((resolve) => {
          try {
            const request = db.transaction(table).objectStore(table).getAllKeys();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => resolve([]);
          } catch { resolve([]); }
        });
      },
      async put(table, key, value) {
        const db = await open();
        if (!db) { memory.set(`${table} ${key}`, value); return; }
        try { db.transaction(table, 'readwrite').objectStore(table).put(value, key); } catch { /* full: Java still runs */ }
      },
    };
  })();

  const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
  const lanes = [];
  const lane = async () => { if (load.open >= LANES) await new Promise((go) => { lanes.push(go); }); else load.open++; };
  const leave = () => { const go = lanes.shift(); if (go) go(); else load.open--; };

  /** What the server says about a file: { status, size }. Known after its first block. */
  const files = new Map();
  const know = (path, file) => { if (!files.has(path)) { files.set(path, file); store.put('files', path, file); } };
  const coming = new Map();                            // blocks on their way: "path#number" -> promise

  /**
   * Fetches the blocks from..to of a file. Each one is stored and handed on as soon as it is complete. If the
   * connection breaks or falls silent, the next request goes on at the byte that is missing.
   */
  async function fetchBlocks(path, from, to, hand) {
    let next = from;
    let block = null;
    let filled = 0;
    for (let tries = 0; next <= to; tries++) {
      // Some lines break every few seconds. The tries are counted only while nothing arrives at all: about five
      // minutes. Time without internet does not count.
      if (tries > 40) throw new Error('CheerpJ could not be downloaded. Check the internet connection.');
      while (navigator.onLine === false) await pause(1000);
      if (tries) await pause(Math.min(8000, 250 * 2 ** tries));
      await lane();
      // The clock begins when it is this request's turn. Waiting in the queue is not silence.
      const stop = new AbortController();
      let timer = setTimeout(() => stop.abort(), QUIET);
      const start = next * BLOCK + filled;
      try {
        // "no-store": the browser must not put it under the one shared address again.
        const response = await fetch(CDN + path, { cache: 'no-store', headers: { Range: `bytes=${start}-${(to + 1) * BLOCK - 1}` }, signal: stop.signal });
        if (response.status >= 500) continue;
        const [, first, all] = /^bytes (?:(\d+)-\d+|\*)\/(\d+)$/.exec(response.headers.get('Content-Range') ?? '') ?? [];
        const size = Number(all) || 0;
        if (response.status !== 206 || !size || Number(first) !== start || response.url.endsWith('/')) {
          // 416 with a size: the file is there, but it ends before this block.
          if (response.status === 416 && size) know(path, { status: 206, size });
          else if (response.status === 204 || response.status === 416) know(path, { status: response.status, size: 0 });
          else if ([403, 404].includes(response.status)) files.set(path, { status: response.status, size: 0 });
          for (; next <= to; next++) hand(next, null);
          return;
        }
        know(path, { status: 206, size });
        const last = Math.min(to, Math.ceil(size / BLOCK) - 1);
        const reader = response.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          clearTimeout(timer);
          timer = setTimeout(() => stop.abort(), QUIET);
          load.wire += value.length;
          tries = 0;
          for (let at = 0; at < value.length;) {
            block ??= new Uint8Array(Math.min(BLOCK, size - next * BLOCK));
            const part = value.subarray(at, at + block.length - filled);
            block.set(part, filled);
            filled += part.length;
            at += part.length;
            if (filled === block.length) {
              store.put('blocks', `${path}#${next}`, block);
              here.add(`${path}#${next}`);
              hand(next, block);
              next++;
              block = null;
              filled = 0;
            }
          }
        }
        if (next > last) { for (; next <= to; next++) hand(next, new Uint8Array(0)); }
      } catch { /* the connection broke or fell silent: go on with what is missing */
      } finally { clearTimeout(timer); leave(); }
    }
  }

  /** The blocks from..to, from the device where possible. */
  async function blocks(path, from, to) {
    if (!files.has(path)) { const known = await store.get('files', path); if (known && !files.has(path)) files.set(path, known); }
    const size = files.get(path)?.size;
    if (files.has(path) && !size) return [];          // the server does not have it
    const end = size ? Math.min(to, Math.ceil(size / BLOCK) - 1) : to;
    const found = [];
    const missing = [];
    for (let i = from; i <= end; i++) found.push(coming.get(`${path}#${i}`) ?? store.get('blocks', `${path}#${i}`));
    const list = await Promise.all(found);
    list.forEach((data, k) => { if (!data || !files.has(path)) missing.push(from + k); });
    // Neighbours travel together, but not more than four, so that several requests share the work.
    for (let k = 0; k < missing.length;) {
      let n = 1;
      while (n < 4 && missing[k + n] === missing[k] + n) n++;
      const group = missing.slice(k, k + n);
      k += n;
      const open = group.filter((i) => !coming.has(`${path}#${i}`));
      if (open.length) {
        const waiting = new Map(open.map((i) => [i, Promise.withResolvers ? Promise.withResolvers() : (() => { const w = {}; w.promise = new Promise((resolve, reject) => { w.resolve = resolve; w.reject = reject; }); return w; })()]));
        for (const [i, w] of waiting) { coming.set(`${path}#${i}`, w.promise); w.promise.catch(() => {}); }
        fetchBlocks(path, open[0], open.at(-1), (i, data) => waiting.get(i)?.resolve(data))
          .catch((problem) => waiting.forEach((w) => w.reject(problem)))
          .finally(() => { for (const i of waiting.keys()) coming.delete(`${path}#${i}`); });
      }
      for (const i of group) list[i - from] = coming.get(`${path}#${i}`);
    }
    return Promise.all(list);
  }

  /** Brings all blocks of a list that are not on this device yet, several at a time. Ends when all are here. */
  async function fetchAll(list) {
    await (looked ??= store.keys('blocks').then((keys) => keys.forEach((key) => here.add(key))));
    const all = [];
    for (const [path, parts] of Object.entries(list)) {
      for (const [from, to] of parts) {
        for (let i = from; i <= to; i++) {
          if (here.has(`${path}#${i}`)) continue;
          let end = i;
          while (end < to && end < i + 3 && !here.has(`${path}#${end + 1}`)) end++;
          all.push(blocks(path, i, end));
          i = end;
        }
      }
    }
    await Promise.allSettled(all);                     // if one fails, Java asks for it again and reports it
  }

  /** The parts for this program, such as those for windows if it uses Swing. They come after the needed ones. */
  async function fetchFor(text) {
    const lists = MORE.filter(([uses]) => uses.test(text)).map(([, list]) => list);
    extra = lists.flatMap(keysOf);
    await fetchAll(NEEDED);
    for (const list of lists) await fetchAll(list);
  }
  const offline = () => new Promise((resolve) => {
    if (navigator.onLine === false) resolve(); else addEventListener('offline', resolve, { once: true });
  });

  /** How much of Java is here, in MB: first of the parts for every start, then of the extra parts for this program. */
  function progress() {
    const part = (list) => [list.filter((key) => here.has(key)).length, list.length].map((n) => (n * NEEDED_MB) / needed.length);
    let [have, need] = part(needed);
    const more = have >= need && extra.length > 0;
    if (more) [have, need] = part(extra);
    return { have, need, more };
  }

  /** Answers one request of CheerpJ, in the same steps as its own code. */
  async function answer(request) {
    const [, a, b] = /^bytes=(\d+)-(\d+)$/.exec(request.rangeHeader).map(Number);
    const path = request.url.slice(CDN.length);
    const from = Math.floor(a / BLOCK);
    const list = await blocks(path, from, Math.floor(b / BLOCK));
    const { status, size } = files.get(path) ?? { status: 0, size: 0 };
    request.responseURL = request.url;
    if (status !== 206 || a >= size) {
      if (![204, 403, 404, 416, 206].includes(status)) throw new Error(`status ${status}`);
      if (status === 416 || status === 206) request.fileLength = 0;
      request.onEnd(null);
      return;
    }
    request.fileLength = size;
    const end = Math.min(b + 1, size);
    const bytes = new Uint8Array(end - a);
    list.forEach((data, k) => {
      const start = (from + k) * BLOCK;
      const part = data.subarray(Math.max(0, a - start), Math.max(0, end - start));
      bytes.set(part, Math.max(0, start - a));
    });
    for (let at = 0; at < bytes.length; at += request.chunkSize) request.onData(bytes.slice(at, at + request.chunkSize));
    request.onEnd(null);
  }

  function keepJava() {
    const own = globalThis.IFrameProxyDownloader?.prototype;
    const send = own?.send;
    if (typeof send !== 'function' || !globalThis.fetch) return;
    own.send = function () {
      const usual = this.url?.startsWith?.(CDN) && this.chunkSize > 0 && /^bytes=\d+-\d+$/.test(this.rangeHeader ?? '');
      if (!usual) { send.call(this); return; }
      answer(this).catch((problem) => { console.warn(`JavaShala: ${problem.message}. CheerpJ loads ${this.url} itself.`); send.call(this); });
    };
  }
  // CheerpJ loads this file while it starts. The change must be in place before CheerpJ uses it.
  document.addEventListener('load', (event) => { if (/\/cheerpOS\.js$/.test(event.target?.src ?? '')) keepJava(); }, true);

  /** A sign of life for the page, once a second, as long as a run is waiting or working. So waiting is never silent. */
  function startWatch() {
    setInterval(() => {
      const id = next || nonce;
      if (id && id !== WARM) parent.postMessage({ from: 'javashala', nonce: id, type: 'progress', ...progress(), wire: load.wire / 1048576, open: coming.size }, location.origin);
    }, 1000);
  }

  function start() {
    starting ??= (async () => {
      startWatch();
      fetchAll(NEEDED);
      const warm = Promise.all([fetch('java/javac.jar'), fetch('java/javashala-lab.jar')]).catch(() => {});
      await loadScript(LOADER);
      await cheerpjInit({
        version: 8,
        status: 'none',
        ...(options.get('ctsym') === 'on' && { javaProperties: ['javashala.ctsym=on'] }),
      });
      listen();
      const display = cheerpjCreateDisplay(-1, -1, document.getElementById('display'));
      display?.classList?.remove('cheerpjLoading');
      await warm;
    })();
    return starting;
  }

  let requests = 0;

  const classPath = async () => [await jar('javac.jar'), await jar('javashala-lab.jar')];
  const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

  /**
   * Starts Java and compiles a tiny program before the student presses Run. If a real run is already
   * waiting when Java is up, the tiny program is left out: the real one must not queue behind it.
   */
  function warmUp() {
    if (starting) return;
    warming = (async () => {
      try {
        await start();
        const path = await classPath();
        if (next) return;
        nonce = WARM;
        const done = new Promise((resolve) => { warmDone = resolve; });
        cheerpOSAddStringFile('/str/Warm.java', encoder.encode('class Warm { public static void main(String[] a) { System.out.println(1); } }'));
        cheerpOSAddStringFile('/str/input-warm.txt', encoder.encode(''));
        const main = cheerpjRunMain('in.javashala.lab.LabRunner', path.join(':'), WARM, 'Warm', '/str/input-warm.txt', '/str/Warm.java');
        // Java says "done" itself. Its promise can come later or, with threads left over, never.
        await Promise.race([main, done.then(() => sleep(300))]);
        parent.postMessage({ from: 'javashala', type: 'warmed' }, location.origin);
      } catch { /* the run tries again and reports the problem */ }
    })().finally(() => { nonce = ''; pending = ''; warming = null; });
  }

  async function run({ nonce: id, main, files, stdin }) {
    next = id;
    parent.postMessage({ from: 'javashala', nonce: id, type: 'stage', name: 'runtime' }, location.origin);
    if (warming) await warming;
    if (next !== id) return;
    next = '';
    nonce = id;
    pending = '';
    requests = 0;
    const text = files.map((f) => f.text).join('\n');
    try {
      // The program begins when its parts are here. Otherwise it would stop and wait in the middle, and a check
      // with a time limit would fail although the code is right. Without internet it tries with what is here, if
      // that is enough to start Java.
      const parts = fetchFor(text);
      await start();
      await Promise.race([parts, offline()]);
      if (!needed.every((key) => here.has(key))) await parts;
      const path = await classPath();
      if (text.includes('java.sql')) path.push(await jar('hsqldb.jar'));

      const paths = files.map((f) => `/str/${f.name}`);
      files.forEach((f, i) => cheerpOSAddStringFile(paths[i], encoder.encode(f.text)));
      cheerpOSAddStringFile(`/str/input-${id}.txt`, encoder.encode(stdin || ''));

      const code = await cheerpjRunMain('in.javashala.lab.LabRunner', path.join(':'),
        id, main, `/str/input-${id}.txt`, ...paths);
      receive('');
      tell('exit', { code, nonce: id });
    } catch (problem) {
      tell('failed', { message: String(problem?.message || problem), nonce: id });
    }
  }

  addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.source !== parent) return;
    const { type } = event.data || {};
    if (type === 'warm') warmUp();
    if (type === 'soon') fetchFor(event.data.text);
    if (type === 'run') run(event.data);
    if (type === 'request') {
      const { method, address, body } = event.data;
      cheerpOSAddStringFile(`/str/request-${event.data.nonce}-${++requests}`, encoder.encode(`${method}\n${address}\n${body || ''}`));
    }
    if (type === 'stop') cheerpOSAddStringFile(`/str/stop-${event.data.nonce}`, encoder.encode('stop'));
    if (type === 'resources' && typeof cjGetRuntimeResources === 'function') {
      resources().then((list) => tell('resources', { list }), () => {});
    }
  });
  tell('ready');
})();
