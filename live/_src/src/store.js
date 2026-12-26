import {LESSON, BEATS} from './content.js';
import {openOf, stepBy} from './core.js';
export const mem = {get(k) { try { return JSON.parse(localStorage.getItem('live.' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('live.' + k, JSON.stringify(v)); } catch (e) {} }};
const num = (x, lo, hi) => typeof x === 'number' && isFinite(x) && x >= lo && x <= hi;
export const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => 'abcdefghijklmnopqrstuvwxyz234567'[b % 32]).join('');
const START = {mode: 'closed', b: 0, k: 0, run: 1, qr: 0};

class Emitter { constructor() { this.L = new Set(); } on(f) { this.L.add(f); return () => this.L.delete(f); } emit(...a) { for (const f of [...this.L]) f(...a); } }

/* The lesson as the teacher's windows see it. Windows of one browser talk through a
   BroadcastChannel, so the projector and the console run even with no network at all. */
export class Lesson extends Emitter {
  constructor({channel = true} = {}) {
    super(); this.state = {...START}; this.votes = {}; this.exp = {}; this.here = 0; this.bots = 0; this.net = 'off';
    if (channel) { const s = mem.get('teach'); if (s?.state) { this.state = {...START, ...s.state}; this.votes = s.votes || {}; this.exp = s.exp || {}; }
      try { this.bc = new BroadcastChannel(LESSON.id); this.bc.onmessage = e => this.hear(e.data); this.bc.postMessage({t: 'hello'}); } catch (e) {} }
  }
  hear(m) {
    if (m.t === 'hello') this.bc.postMessage({t: 'all', state: this.state, votes: this.votes, exp: this.exp, here: this.here, bots: this.bots, net: this.net, seen: this.seen});
    else if (m.t === 'all') { if ((m.state.ts || 0) >= (this.state.ts || 0)) { this.state = m.state; this.votes = m.votes; this.exp = m.exp; } this.bots = m.bots; if (this.net === 'off') { this.here = m.here; } this.emit(); }
    else if (m.t === 'state') { this.state = m.state; if (m.wipe) { this.votes = {}; this.exp = {}; } this.keep(); this.emit(); }
    else if (m.t === 'bots') { this.bots = m.n; this.emit(); }
    else if (m.t === 'vote') { this.vote(m.q, m.c, m.v, true); }
    else if (m.t === 'exp') { this.addExp(m.c, m.n, m.p, true); }
    else if (m.t === 'pull') { this.emit('pull', m); }
  }
  tell(m) { try { this.bc?.postMessage(m); } catch (e) {} }
  keep() { if (!this.bc) return; clearTimeout(this._k); this._k = setTimeout(() => mem.set('teach', {state: this.state, votes: this.votes, exp: this.exp}), 150); }
  set(patch, wipe) { this.state = {...this.state, ...patch, ts: Date.now()}; this.state.open = openOf(this.state); if (wipe) { this.votes = {}; this.exp = {}; } this.tell({t: 'state', state: this.state, wipe}); this.keep(); this.push?.(this.state); this.emit(); }
  move(d) { const s = stepBy(this.state, d); if (s.b !== this.state.b || s.k !== this.state.k) this.set({...s, ...(this.state.t0 || d < 0 ? {} : {t0: Date.now()})}); }
  next() { const m = this.state.mode; if (m === 'live') this.move(1); else if (m !== 'home') this.begin(); } // at home the big button must not wipe the lesson
  goto(b) { this.set({b, k: 0}); }
  begin() { this.set({mode: 'live', b: 0, k: 0, run: (this.state.run || 1) + 1, t0: 0}, true); }
  vote(q, c, v, heard) { if (!num(v, 0, 242)) return; (this.votes[q] ||= {})[c] = v; if (!heard) this.tell({t: 'vote', q, c, v}); this.keep(); this.emit(); }
  addExp(c, n, p, heard) { if (!num(p?.u, 0, 1e5) || !num(p?.T, 100, 500)) return; (this.exp[c] ||= {})[n] = p; if (!heard) this.tell({t: 'exp', c, n, p}); this.keep(); this.emit(); }
  tally(q, n = 4) { const c = Array(n).fill(0); let N = 0; for (const v of Object.values(this.votes[q] || {})) if (v < n) { c[v]++; N++; } return {c, N}; }
  tallyTF(q, n) { const c = Array.from({length: n}, () => [0, 0]); let N = 0; for (let v of Object.values(this.votes[q] || {})) { N++; for (let i = 0; i < n; i++) { const d = v % 3; v = Math.floor(v / 3); if (d) c[i][d - 1]++; } } return {c, N}; }
  points() { return Object.values(this.exp).flatMap(o => Object.values(o)); }
  get count() { return this.here + this.bots; }
}

/* One phone. In a class it follows the teacher; at home it leads itself. */
export class Phone extends Emitter {
  constructor({cid, link} = {}) { super(); this.cid = cid || mem.get('cid') || rid(); if (!cid) mem.set('cid', this.cid); this.saved = !cid; this.state = null; this.my = (this.saved && mem.get('my')) || {}; this.link = link; this.ok = false; }
  get(q) { const r = this.my[q]; return r && (r.run === this.state?.run || this.state?.mode === 'home') ? r.v : undefined; }
  put(q, v, send = true) { this.my[q] = {v, run: this.state?.run || 0}; if (this.saved) mem.set('my', this.my); if (send) this.link?.vote(q, this.cid, v); this.emit('mine'); }
  pull(p) { const a = this.get('exp') || []; if (a.length >= 3) return; a.push(p); this.put('exp', a, false); this.link?.exp(this.cid, a.length - 1, p); }
  hear(s) { this.state = s && s.mode ? s : {...START}; this.emit(); }
}
/* phones that live in the same page or browser as the lesson: demo and rehearsal */
export function localLink(lesson, phone) { const send = () => phone.hear(lesson.state); lesson.on(send); phone.link = {vote: (q, c, v) => lesson.vote(q, c, v), exp: (c, n, p) => lesson.addExp(c, n, p)}; phone.ok = true; send(); }

/* a rehearsal class: answers arrive at a human pace, with believable mistakes. Never sent to the network. */
const LEAN = {q1: [18, 52, 30], a1: [22, 62, 16], a2: [24, 10, 66], q2: [26, 52, 12, 10], q3: [12, 24, 14, 50], q4: [16, 20, 52, 12], q9: [14, 18, 22, 46], a3: [50, 32, 18], q5: [18, 46, 28, 8], a4: [40, 22, 38], q6: [34, 48, 12, 6], q7: [16, 14, 22, 48], q8: [30, 18, 52]};
const TFP = [.86, .68, .6, .72, .66];
export function rehearse(lesson, curveT) {
  let key = '', timers = []; const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const pick = w => { let r = Math.random() * w.reduce((a, b) => a + b, 0); return w.findIndex(x => (r -= x) < 0); };
  const run = () => { const s = lesson.state, k = lesson.bots && s.mode === 'live' ? s.run + '/' + (s.open || '') : ''; if (k === key) return; key = k; stop(); if (!k || !s.open) return; const q = s.open;
    for (let i = 0; i < lesson.bots; i++) { const c = 'bot' + i, at = q === 'exp' ? 1500 + Math.random() * 9000 : 900 + 7000 * Math.pow(Math.random(), 1.4);
      if (q === 'exp') for (let n = 0; n < 2; n++) timers.push(setTimeout(() => { const u = Math.pow(10, .75 + 2.4 * Math.random()); lesson.addExp(c, n, {u, T: curveT(u) + (Math.random() + Math.random() - 1) * 4.5 * Math.min(1, 200 / u + .1)}); }, at + n * 5000));
      else if (q === 'tf') timers.push(setTimeout(() => { let v = 0; for (let j = 4; j >= 0; j--) { const right = Math.random() < TFP[j], ans = BEATS.find(b => b.id === 'tf').items[j].ok === right; v = v * 3 + (ans ? 1 : 2); } lesson.vote(q, c, v); }, at));
      else timers.push(setTimeout(() => lesson.vote(q, c, pick(LEAN[q] || [1, 1, 1])), at)); } };
  lesson.on(run); run();
}
