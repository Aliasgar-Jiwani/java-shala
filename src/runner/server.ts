/**
 * Runs Java on a server, as online compilers do, so the student downloads nothing. The server is the public one of
 * Compiler Explorer (godbolt.org), a free service that has JDK 8. The program that runs there is
 * java-lab/server/Boot.java: it starts the same LabRunner as the browser, so output, errors and checks are the same.
 * If the server cannot help, java.ts runs the program in the browser instead.
 */
const SITE = 'https://godbolt.org/api';
const PATIENCE = 32000;
/** Used if the known compiler is gone: any Java 8 that can run programs. */
let compiler = 'java8u402b06';

export type Message = { type: string } & Record<string, string>;
export type ServerJob = { nonce: string; main: string; files: { name: string; text: string }[]; stdin?: string; requests?: string[]; seconds?: number };

/** Windows need a screen, and the database library is too large to send with each run. These run in the browser. */
export const hasWindow = (text: string) => /java\.awt|javax\.swing|java\.applet/.test(text);
export const needsBrowser = (text: string) => hasWindow(text) || /java\.sql|org\.hsqldb/.test(text);

const encode = (text: string) => {
  let bytes = '';
  for (const b of new TextEncoder().encode(text)) bytes += String.fromCharCode(b);
  return btoa(bytes);
};
/** One Base64 value per line, in the order that Boot.java reads them. */
export function pack({ nonce, main, files, stdin = '', requests = [], seconds = 8 }: ServerJob): string {
  return [nonce, main, String(seconds), stdin, String(requests.length), ...requests, ...files.flatMap((f) => [f.name, f.text])].map((v) => `${encode(v)}\n`).join('');
}

/** The messages of Java in a text: [[JS nonce name {json}]]. Text with another nonce is only output of the student. */
export function messages(text: string, nonce: string): Message[] {
  return [...text.matchAll(/\[\[JS (\S+) (\S+) (.*?)\]\]/gs)].filter((m) => m[1] === nonce).map((m) => {
    const data = JSON.parse(m[3]!) as Record<string, string>;
    // An exception's Java type must not replace the message's own type.
    return { ...data, javaType: data.type ?? '', type: m[2]! };
  });
}

async function unpack(base64: string): Promise<string> {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}

let kit: Promise<{ source: string; lab: string }> | undefined;
/** Boot.java and the packed helper library. They never change between runs, so the server can keep them compiled. */
const getKit = () => (kit ??= fetch('./java/server.json').then((r) => { if (!r.ok) throw new Error(`server.json ${r.status}`); return r.json(); }).catch((e) => { kit = undefined; throw e; }));

async function findCompiler(signal: AbortSignal) {
  const list = await (await fetch(`${SITE}/compilers/java?fields=id,supportsExecute`, { signal, headers: { Accept: 'application/json' } })).json() as { id: string; supportsExecute?: boolean }[];
  const found = list.find((c) => /^java8/.test(c.id) && c.supportsExecute);
  if (!found || found.id === compiler) throw new Error('The server has no Java 8');
  compiler = found.id;
}

/** Runs the job and gives back all messages of Java. Fails if the server does not answer as expected. */
export async function runOnServer(job: ServerJob, stop: AbortSignal): Promise<Message[]> {
  const signal = AbortSignal.any ? AbortSignal.any([stop, AbortSignal.timeout(PATIENCE)]) : stop;
  const { source, lab } = await getKit();
  const body = JSON.stringify({
    source, lang: 'java', files: [{ filename: 'lab.txt', contents: lab }], allowStoreCodeDebug: false,
    options: { userArguments: '', executeParameters: { args: [], stdin: pack(job) }, compilerOptions: { executorRequest: true }, filters: { execute: true }, tools: [], libraries: [] },
  });
  const ask = () => fetch(`${SITE}/compiler/${compiler}/compile`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body });
  let response = await ask();
  if (response.status === 404) { await findCompiler(signal); response = await ask(); }
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  const { stdout = [] } = await response.json() as { stdout?: { text: string }[] };
  const packed = /\[\[JAVASHALA (.*?)\]\]/.exec(stdout.map((l) => l.text).join('\n'))?.[1];
  const all = packed ? messages(await unpack(packed), job.nonce) : [];
  if (!all.length) throw new Error('The server gave no result');
  return all;
}

/** Loads the small file for the server early, so that the first run does not wait for it. */
export const prepareServer = () => { void getKit().catch(() => {}); };
