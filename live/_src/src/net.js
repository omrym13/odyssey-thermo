import {FB} from './config.js';
import {LESSON} from './content.js';
/* Firebase Realtime Database. The rules (database.rules.json) let anyone read the lesson state,
   let only the teacher's Google account change it, and accept a vote only while that question is open. */
const R = LESSON.id;
export async function connectPhone(P) {
  if (!FB) { // same-browser fallback, for a rehearsal without the network
    try { const bc = new BroadcastChannel(LESSON.id); bc.onmessage = e => { const m = e.data; if (m.t === 'state' || m.t === 'all') { P.ok = true; P.hear(m.state); } }; P.link = {vote: (q, c, v) => bc.postMessage({t: 'vote', q, c, v}), exp: (c, n, p) => bc.postMessage({t: 'exp', c, n, p})}; bc.postMessage({t: 'hello'}); } catch (e) {} return; }
  const {db, ref, set, onValue, onDisconnect} = await import('./fb-phone.js'); const d = db(FB);
  onValue(ref(d, `${R}/state`), s => P.hear(s.val()), () => {});
  onValue(ref(d, '.info/connected'), s => { P.ok = s.val() === true; if (P.ok) { const me = ref(d, `${R}/here/${P.cid}`); onDisconnect(me).remove().then(() => set(me, true)).catch(() => {}); } P.emit(); });
  const run = () => P.state?.run || 0;
  P.link = {vote: (q, c, v) => set(ref(d, `${R}/votes/${run()}/${q}/${c}`), v).catch(() => {}), exp: (c, n, p) => set(ref(d, `${R}/exp/${run()}/${c}/${n}`), {u: Math.round(p.u * 10) / 10, T: Math.round(p.T * 10) / 10}).catch(() => {})};
}
export async function connectTeacher(L) {
  if (!FB) return () => {};
  const {db, ref, set, onValue, auth, onAuthStateChanged, signIn} = await import('./fb-teach.js'); const d = db(FB), au = auth(FB); let off = [];
  onAuthStateChanged(au, u => {
    off.forEach(f => f()); off = []; L.push = null; if (!u) { L.net = 'login'; L.emit(); return; }
    L.push = s => set(ref(d, `${R}/state`), {mode: s.mode, b: s.b, k: s.k, run: s.run, open: s.open || '', t0: s.t0 || 0, ts: s.ts || 0}).catch(() => { L.net = 'lost'; L.emit(); });
    let runOff = [], run = -1; const listen = () => { if (L.state.run === run) return; run = L.state.run; runOff.forEach(f => f()); runOff = [onValue(ref(d, `${R}/votes/${run}`), s => { const v = s.val() || {}; for (const [q, o] of Object.entries(v)) L.votes[q] = {...(L.votes[q] || {}), ...o}; L.keep(); L.emit(); }), onValue(ref(d, `${R}/exp/${run}`), s => { const v = s.val() || {}; for (const [c, o] of Object.entries(v)) L.exp[c] = {...(L.exp[c] || {}), ...o}; L.keep(); L.emit(); })]; };
    let first = true; off.push(onValue(ref(d, `${R}/state`), s => { const v = s.val(); if (v && (v.ts || 0) > (L.state.ts || 0)) { const wipe = v.run !== L.state.run; L.state = {...L.state, ...v}; if (wipe) { L.votes = {}; L.exp = {}; } L.emit(); } else if (first && L.state.ts && (!v || v.ts < L.state.ts)) L.push(L.state); first = false; listen(); }), onValue(ref(d, '.info/connected'), s => { L.net = s.val() ? 'on' : 'lost'; L.emit(); }), onValue(ref(d, `${R}/here`), s => { L.here = Object.keys(s.val() || {}).length; L.emit(); }), L.on(listen), () => runOff.forEach(f => f()));
  });
  return () => signIn(au).catch(e => { L.net = 'login'; L.emit(); });
}
