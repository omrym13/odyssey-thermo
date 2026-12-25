// בסיס נתונים מדומה עם אותם כללים, לבדיקת שכבת הרשת בלי אינטרנט
const bc = new BroadcastChannel('mockdb'), L = new Set(), TE = /teach|screen/.test(location.pathname);
const load = () => JSON.parse(localStorage.getItem('mock') || '{}'), at = (o, p) => p.split('/').reduce((a, k) => a == null ? null : a[k] ?? null, o);
export const db = () => ({}), ref = (d, p) => p;
const allow = (p, v) => { if (TE) return true; const o = load(), s = at(o, 'u5b/state') || {}, a = p.split('/'); if (a[1] === 'votes') return a[4].length === 20 && s.open === a[3] && String(s.run) === a[2] && typeof v === 'number' && v >= 0 && v <= 242; if (a[1] === 'exp') return s.open === 'exp' && String(s.run) === a[2] && /^[0-2]$/.test(a[4]) && v.u > 0 && v.T > 100 && v.T < 500; return a[1] === 'here' && a[2].length === 20 && v === true; };
export const set = async (p, v) => { if (!allow(p, v)) { (self.__denied ||= []).push(p); throw Error('PERMISSION_DENIED'); } const o = load(), a = p.split('/'), k = a.pop(); let c = o; for (const x of a) c = c[x] ||= {}; if (v === null) delete c[k]; else c[k] = v; localStorage.setItem('mock', JSON.stringify(o)); bc.postMessage(1); fire(); };
const fire = () => L.forEach(f => f()); bc.onmessage = fire;
export const onValue = (p, f) => { let last; const g = () => { const v = p === '.info/connected' ? true : at(load(), p), s = JSON.stringify(v); if (s !== last) { last = s; f({val: () => v}); } }; L.add(g); setTimeout(g); return () => L.delete(g); };
export const onDisconnect = () => ({remove: async () => {}}), auth = () => ({}), onAuthStateChanged = (a, f) => { const u = () => f(localStorage.getItem('mockuser') ? {email: 'x'} : null); self.__auth = u; setTimeout(u); }, signIn = async () => { localStorage.setItem('mockuser', 1); self.__auth(); };
