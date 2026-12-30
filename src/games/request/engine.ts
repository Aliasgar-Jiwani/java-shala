/** Request Journey: follow one request through a servlet container, or find where it broke. */
export type Server = {
  /** address -> servlet */ mapping: Record<string, string>;
  servlets: Record<string, { answers: ('GET' | 'POST')[]; reads: string[]; session?: boolean; cookie?: string }>;
  started: string[]; sessions: string[];
};
export type Request = { method: 'GET' | 'POST'; path: string; fields: Record<string, string>; cookies: Record<string, string> };
export type Level = { title: string; intro: string; server: Server; requests: Request[]; find?: { shown: string; options: string[]; answer: number; why: string } };
export type Stop = { place: string; question: string; options: string[]; answer: number; why: string; note: string };

/** Works out every stop of one request, and the state of the server after it. */
export function journey(server: Server, r: Request): { stops: Stop[]; server: Server; status: number; cookies: Record<string, string> } {
  const stops: Stop[] = [];
  const next: Server = { ...server, started: [...server.started], sessions: [...server.sessions] };
  const cookies = { ...r.cookies };
  const add = (place: string, question: string, options: string[], answer: number, why: string, note: string) => stops.push({ place, question, options, answer, why, note });
  const names = Object.keys(server.servlets);
  const name = server.mapping[r.path];
  const where = [...names, 'No servlet: 404'];
  add('web.xml', `Which servlet answers ${r.path}?`, where, name ? names.indexOf(name) : where.length - 1, name ? `The mapping connects ${r.path} to ${name}.` : `No mapping has the address ${r.path}, so the server answers 404.`, name ? `${r.path} → ${name}` : '404 Not found');
  if (!name) return { stops, server: next, status: 404, cookies };
  const s = server.servlets[name]!;
  const fresh = !server.started.includes(name);
  add('Life cycle', `What does the server call first in ${name}?`, ['init(), then service()', 'service() only', 'destroy(), then init()'], fresh ? 0 : 1, fresh ? 'This is the first request for the servlet, so init() runs once.' : 'init() already ran at an earlier request. The same object is used again.', fresh ? 'init() ran once' : 'the same object works again');
  if (fresh) next.started.push(name);
  const ok = s.answers.includes(r.method);
  add('service()', `The browser sent a ${r.method} request. What happens?`, ['doGet() runs', 'doPost() runs', 'Error 405: this method is not supported'], ok ? (r.method === 'GET' ? 0 : 1) : 2, ok ? `service() calls do${r.method === 'GET' ? 'Get' : 'Post'}() for a ${r.method} request.` : `${name} does not have do${r.method === 'GET' ? 'Get' : 'Post'}(), so the answer is 405.`, ok ? `do${r.method === 'GET' ? 'Get' : 'Post'}()` : '405');
  if (!ok) return { stops, server: next, status: 405, cookies };
  for (const p of s.reads) {
    const value = r.fields[p];
    const others = [...new Set([value ?? '"null"', 'null', ...Object.values(r.fields), '""'])].filter((x) => x !== '"null"').slice(0, 4);
    add('Parameters', `What does getParameter("${p}") return?`, others, others.indexOf(value ?? 'null'), value === undefined ? `The browser sent no field with the name "${p}". The names must be exactly the same.` : `The browser sent ${p}=${value}.`, `${p} = ${value ?? 'null'}`);
  }
  if (s.cookie) {
    const value = r.cookies[s.cookie];
    add('Cookies', `The servlet looks for the cookie "${s.cookie}". What does it find?`, ['The value from an earlier visit', 'Nothing, so it sends a new cookie'], value ? 0 : 1, value ? `The browser sent ${s.cookie}=${value} with the request.` : 'This browser has no such cookie yet. The servlet adds one to the response.', value ? `cookie ${value}` : 'Set-Cookie');
    if (!value) cookies[s.cookie] = r.fields[s.cookie] ?? 'yes';
  }
  if (s.session) {
    const id = r.cookies.JSESSIONID;
    const known = !!id && server.sessions.includes(id);
    add('Session', 'What does getSession() return?', ['The session of an earlier request', 'A new, empty session'], known ? 0 : 1, known ? `The browser sent JSESSIONID=${id}, and the server knows it.` : id ? `The server no longer knows ${id}, for example after a restart. It makes a new session.` : 'The browser sent no JSESSIONID, so the server cannot know this visitor.', known ? `session ${id}` : 'new session');
    if (!known) { const made = `S${next.sessions.length + 1}`; next.sessions.push(made); cookies.JSESSIONID = made; }
  }
  return { stops, server: next, status: 200, cookies };
}
/** All stops of a level. A later request uses the server and cookies that the earlier one left. */
export function plan(l: Level): { request: Request; stops: Stop[]; status: number }[] {
  let { server } = l;
  let jar: Record<string, string> = {};
  return l.requests.map((r) => {
    const request = { ...r, cookies: { ...jar, ...r.cookies } };
    const j = journey(server, request);
    server = j.server;
    jar = j.cookies;
    return { request, stops: j.stops, status: j.status };
  });
}
