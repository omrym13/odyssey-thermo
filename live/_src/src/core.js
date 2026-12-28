import katex from 'katex';
import {BEATS, CURVE, T_SLOW} from './content.js';
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const macros = {'\\ud': '\\mathrm{d}', '\\dbar': '{\\mathrlap{\\hspace{.17em}\\rule[.56em]{.36em}{.045em}}\\mathrm{d}}', '\\h': '\\htmlClass{hi}{#1}'};
const KO = {throwOnError: true, strict: false, trust: true, output: 'html'};
export const tex = (s, big) => katex.renderToString(s, {...KO, macros: {...macros}, displayMode: !!big});
const memo = new Map();
// $$display$$ and $inline$ inside Hebrew text; each formula is a left-to-right island
export function rich(s) {
  if (memo.has(s)) return memo.get(s);
  const o = s.replace(/\$\$([^$]+)\$\$/g, (_, m) => `<div class="dm" dir="ltr">${tex(m, true)}</div>`).replace(/([\u05D0-\u05EA]-)?\$([^$]+)\$([.,:;?)]*)/g, (_, pre, m, post) => `<span class="nb">${pre || ''}<bdi dir="ltr" class="im">${tex(m)}</bdi>${post}</span>`);
  memo.set(s, o); return o;
}
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const LET = ['א', 'ב', 'ג', 'ד'], COL = ['o0', 'o1', 'o2', 'o3'];

/* every beat is a flat list of frames; one "next" moves one frame */
export function frames(b) {
  if (b._f) return b._f; let F;
  const vote = () => b.predict ? [{open: b.id}, {res: 1}] : [{open: b.id}, {res: 1}, {ok: 1}, ...(b.sol || []).map((_, i) => ({ok: 1, sol: i + 1}))];
  if (b.type === 'vote') F = vote();
  else if (b.type === 'derive') { F = [{n: 0}]; b.lines.forEach((l, i) => l.ask ? F.push({n: i + 1, open: l.ask.id}, {n: i + 1, ok: l.ask.id}) : F.push({n: i + 1})); }
  else if (b.type === 'scene') F = b.frames.map((f, i) => ({s: i}));
  else if (b.type === 'exp') F = [{open: 'exp', e: 0}, {e: 1}, {e: 2}];
  else if (b.type === 'quick') F = [{open: b.id}, {ok: 1}];
  else F = [{}];
  if (b.key) F.push({...F[F.length - 1], open: undefined, key: 1}); // the key sentence closes the beat, on a frame of its own
  return b._f = F;
}
export const beat = i => BEATS[clamp(i | 0, 0, BEATS.length - 1)];
export const frame = st => { const F = frames(beat(st.b)); return F[clamp(st.k | 0, 0, F.length - 1)]; };
export const openOf = st => st.mode === 'live' ? frame(st).open || '' : '';
export const KEYS = BEATS.map((b, i) => i).filter(i => BEATS[i].key);
export const LIVE = BEATS.map((b, i) => i).filter(i => !BEATS[i].opt && !BEATS[i].home);
export function stepBy(st, d) { // next / previous frame; optional and home beats are skipped
  const F = frames(beat(st.b)); let {b, k} = st; k += d;
  if (k < 0 || k >= F.length) { let j = b + d; while (BEATS[j] && (BEATS[j].opt || BEATS[j].home)) j += d; if (!BEATS[j]) return {b, k: clamp(st.k, 0, F.length - 1)}; b = j; k = d > 0 ? 0 : frames(BEATS[j]).length - 1; }
  return {b, k};
}
export const lessonProgress = st => { const all = LIVE.map(i => BEATS[i].min), tot = all.reduce((a, c) => a + c, 0); let s = 0; LIVE.forEach((i, j) => { if (i < st.b) s += all[j]; }); const b = beat(st.b); if (!b.opt && !b.home) s += b.min * st.k / frames(b).length; return {min: s, tot, x: s / tot}; };

/* formula fonts arrive late on a phone; measure again when they do */
export function whenFonts(f) { try { ['Main', 'Math', 'Size1', 'Size2', 'Size3', 'Size4', 'AMS'].forEach(n => document.fonts.load((n === 'Math' ? 'italic ' : '') + '16px KaTeX_' + n)); document.fonts.addEventListener('loadingdone', f); document.fonts.ready.then(f); } catch (e) {} }
/* shrink a formula that is wider than its box, down to 60% */
export function fit(root) {
  root.querySelectorAll('.math,.dm').forEach(e => { const k = e.firstElementChild; if (!k || !e.clientWidth) return; k.style.fontSize = ''; const a = e.clientWidth, w = Math.max(e.scrollWidth, k.scrollWidth); if (w > a + 1) k.style.fontSize = Math.max(.58, a / w * .985) + 'em'; });
}

/* scroll only the box that holds the page, never the pages around it */
export function scroller(e) { for (e = e.parentElement; e && e !== document.body; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return document.scrollingElement; }
export function centre(e) { const s = scroller(e), top = s === document.scrollingElement ? 0 : s.getBoundingClientRect().top, r = e.getBoundingClientRect(); s.scrollTo({top: s.scrollTop + r.top - top - Math.max(70, (s.clientHeight - r.height) / 2), behavior: calm ? 'auto' : 'smooth'}); }

/* ---------- derivation / solution lines ---------- */
export class Lines {
  constructor(lines, o = {}) { this.lines = lines; this.o = o; this.n = 0; this.el = h('<div class="lines"><div class="in"></div></div>'); this.in = this.el.firstElementChild; this.rows = []; }
  row(l, i) {
    if (l.ask) { const e = h('<div class="row askrow"></div>'); this.o.ask?.(e, l.ask, i); return e; }
    if (l.say) return h(`<div class="row say"><p>${rich(l.say)}</p></div>`);
    return h(`<div class="row${l.box ? ' box' : ''}"><div class="why">${rich(l.why || '')}</div><div class="math" dir="ltr">${tex(l.m, true)}</div></div>`);
  }
  set(n, jump) {
    while (this.rows.length > n) this.rows.pop().remove();
    while (this.rows.length < n) { const i = this.rows.length, e = this.row(this.lines[i], i); if (!jump && !calm) e.classList.add('new'); this.in.append(e); this.rows.push(e); }
    this.rows.forEach((e, i) => e.classList.toggle('old', i < n - 1 && !this.lines[i].box)); this.n = n;
    fit(this.in); this.scroll();
  }
  scroll() { const last = this.rows.at(-1); if (this.o.page) { if (last && this.n > 0) centre(last); return; }
    const H = this.el.clientHeight, y = last ? last.offsetTop + last.offsetHeight : 0; const d = Math.max(0, y - H + 6); this.in.style.transform = `translateY(${-d}px)`; this.el.classList.toggle('sc', d > 0); }
}

/* ---------- figures ---------- */
const S = (w, hh, body, lab) => `<svg viewBox="0 0 ${w} ${hh}" role="img" aria-label="${lab}">${body}</svg>`;
const T = (x, y, s, o = '') => `<text x="${x}" y="${y}" ${/[\u05D0-\u05EA]/.test(s) ? 'direction="rtl"' : 'direction="ltr"'} ${o}>${s}</text>`;
const mid = 'text-anchor="middle"';
export function figTwo() {
  const cyl = (x, top, col, t, cap) => `<rect x="${x}" y="30" width="110" height="170" rx="10" fill="#fff" stroke="#8FA4B5" stroke-width="3"/><rect x="${x + 4}" y="${top}" width="102" height="${196 - top}" rx="6" fill="${col}" opacity=".55"/><rect x="${x + 2}" y="${top - 10}" width="106" height="11" rx="3" fill="#1F4E79"/><rect x="${x + 51}" y="${top - 42}" width="8" height="34" fill="#8FA4B5"/>${T(x + 55, 160, t, mid + ' class="fb"')}${T(x + 55, 232, cap, mid + ' class="fs"')}`;
  return S(300, 244, cyl(170, 82, '#A98BD8', '259.4 K', 'בבת אחת') + cyl(20, 82, '#D9D2C2', '? K', 'לאט'), 'שני כלים: בבת אחת 259.4 קלווין, לאט לא ידוע');
}
export function figPV(f) {
  const X = v => 46 + (v - 7) / 11 * 350, Y = p => 262 - p / 4 * 236, P0 = 2.4618, iso = v => P0 * 10 / v, ad = v => P0 * Math.pow(10 / v, 5 / 3), path = g => { let d = ''; for (let v = 7.3; v <= 18; v += .2) { if (g(v) > 4) continue; d += (d ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(g(v)).toFixed(1); } return d; }, tan = (m, c, w) => `<path d="M${X(10 - w)} ${Y(P0 + m * w)}L${X(10 + w)} ${Y(P0 - m * w)}" stroke="${c}" stroke-width="2.5" stroke-dasharray="7 5"/>`;
  return S(420, 300, `<path d="M46 20V262H402" fill="none" stroke="#1B2B3A" stroke-width="1.6"/>${T(38, 30, 'p', 'class="fi" text-anchor="end"')}${T(398, 284, 'V', 'class="fi" text-anchor="end"')}
  ${f >= 1 ? `<path d="${path(iso)}" class="cv" stroke="#2A9D8F"/>${T(X(17.2), Y(iso(17.2)) - 12, 'איזותרמה', mid + ' class="fs" fill="#17695F"')}` : ''}${f >= 2 ? tan(P0 / 10, '#17695F', 3.4) : ''}
  ${f >= 3 ? `<path d="${path(ad)}" class="cv" stroke="#C0553A"/>${T(X(16), Y(ad(16)) + 24, 'אדיאבט', mid + ' class="fs" fill="#A5432B"')}` : ''}${f >= 4 ? tan(P0 / 6, '#A5432B', 2.4) : ''}
  <circle cx="${X(10)}" cy="${Y(P0)}" r="7" fill="#D9A441" stroke="#1B2B3A" stroke-width="1.5"/>`, 'גרף לחץ מול נפח: האדיאבט תלול מהאיזותרמה');
}
export function figValve(f) { // two pistons and a narrow valve, before and after
  const box = (y, l, r, cap, on) => { const gas = on === 1 ? [l, 204] : [216, r];
    return `<rect x="22" y="${y - 6}" width="376" height="86" rx="8" fill="none" stroke="#8FA4B5" stroke-width="2" stroke-dasharray="7 6"/><path d="M40 ${y}H380M40 ${y + 74}H380" stroke="#1B2B3A" stroke-width="3"/><rect x="${gas[0]}" y="${y + 2}" width="${gas[1] - gas[0]}" height="70" fill="${on === 1 ? '#D9A441' : '#8DB9E8'}" opacity=".55"/><path d="M210 ${y}v30M210 ${y + 44}v30" stroke="#1B2B3A" stroke-width="9"/><rect x="${l - 9}" y="${y + 2}" width="9" height="70" fill="#1F4E79"/><rect x="${r}" y="${y + 2}" width="9" height="70" fill="#1F4E79"/>${T(on === 1 ? (l + 204) / 2 : (216 + r) / 2, y + 46, on === 1 ? 'V₁' : 'V₂', mid + ' class="fb"')}${T(210, y - 14, cap, mid + ' class="fs"')}`; };
  const ar = (x, y, d, c, t) => `<path d="M${x} ${y}h${34 * d}m${-11 * d} -8l${11 * d} 8l${-11 * d} 8" fill="none" stroke="${c}" stroke-width="5"/>${T(x + 17 * d, y - 13, t, mid + ` class="fb" fill="${c}"`)}`;
  const hot = '#A5432B', dim = '#8FA4B5', c1 = f === 1 || f >= 3 ? hot : dim, c2 = f === 2 || f >= 3 ? hot : dim;
  return S(420, 268, box(36, 128, 216, 'לפני', 1) + ar(76, 80, 1, c1, 'p₁') + ar(268, 80, -1, dim, 'p₂') + box(170, 204, 324, 'אחרי', 2) + ar(154, 214, 1, dim, 'p₁') + ar(376, 214, -1, c2, 'p₂'), 'ברז צר בין שתי בוכנות: לפני, כל הגז משמאל בלחץ גבוה. אחרי, כל הגז מימין בלחץ נמוך ובנפח גדול יותר');
}
export function figJT(f) {
  const X = t => 60 + (Math.log10(t) - 1.3) / 1.95 * 520, Y = m => 170 - clamp(m, -.22, .62) / .62 * 140, mu = (a, b, cp, t) => (2 * a / (.083145 * t) - b) * 100 / cp, line = (a, b, cp, c) => { let d = ''; for (let l = 1.3; l <= 3.25; l += .02) { const t = 10 ** l, m = mu(a, b, cp, t); if (m > .64) continue; d += (d ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(m).toFixed(1); } return `<path d="${d}" class="cv" stroke="${c}"/>`; };
  return S(600, 262, `${f >= 2 ? `<rect x="60" y="26" width="520" height="144" fill="#3F8FF0" opacity=".10"/><rect x="60" y="170" width="520" height="52" fill="#E2452B" opacity=".10"/>${T(568, 48, 'מתקרר בברז', 'class="fs" text-anchor="start" fill="#1F4E79"')}${T(568, 212, 'מתחמם בברז', 'class="fs" text-anchor="start" fill="#A5432B"')}` : ''}
  <path d="M60 26V222" stroke="#1B2B3A" stroke-width="1.6"/><path d="M60 170H584" stroke="#1B2B3A" stroke-width="1.6"/>${T(52, 175, '0', 'class="ft" text-anchor="end"')}${T(52, Y(.4) + 5, '0.4', 'class="ft" text-anchor="end"')}${[30, 100, 300, 1000].map(t => `<path d="M${X(t)} 166v8" stroke="#1B2B3A"/>${T(X(t), 240, String(t), mid + ' class="ft"')}`).join('')}${T(584, 258, 'T [K]', 'class="ft" text-anchor="end"')}${T(66, 18, 'μ [K/bar]', 'class="ft"')}
  ${f >= 1 ? line(1.370, .0387, 29.1, '#1F4E79') + T(X(170), Y(.62) + 6, 'חנקן', mid + ' class="fb" fill="#1F4E79" dx="26"') : ''}
  ${f >= 2 ? [[852, '852', '#1F4E79']].map(([t, s, c]) => `<circle cx="${X(t)}" cy="170" r="7" fill="${c}" stroke="#fff" stroke-width="2"/>${T(X(t), 158, s, mid + ` class="ft" fill="${c}"`)}`).join('') : ''}
  ${f >= 3 ? `<circle cx="${X(300)}" cy="${Y(.244)}" r="8" fill="#D9A441" stroke="#1B2B3A" stroke-width="1.5"/>${T(X(300) + 14, Y(.244) - 8, '+0.24', 'class="ft"')}` : ''}`, 'מקדם ג׳ול-תומסון מול הטמפרטורה, לחנקן');
}
const EX = u => 90 + (Math.log10(clamp(u, 2, 4000)) - .3) / 3.3 * 880, EY = t => 370 - (t - 215) / 95 * 330;
export const expDot = (p, cls = '') => `<circle cx="${EX(p.u).toFixed(1)}" cy="${EY(clamp(p.T, 215, 310)).toFixed(1)}" r="8.5" class="${cls}" fill="#2A9D8F" stroke="#fff" stroke-width="2"/>`;
export function figExp(pts, e, mine = [], small) {
  if (small) return figExpS(e, mine);
  const W = 1000, H = 430, X = EX, Y = EY;
  let d = ''; CURVE.forEach(([u, t], i) => d += (i ? 'L' : 'M') + X(u).toFixed(1) + ' ' + Y(t).toFixed(1));
  return S(W, H, `<path d="M90 24V370H972" fill="none" stroke="#1B2B3A" stroke-width="2"/>${[220, 240, 260, 280, 300].map(t => `<path d="M90 ${Y(t)}H972" stroke="#1B2B3A" opacity=".1"/>${T(80, Y(t) + 7, String(t), 'class="f2" text-anchor="end"')}`).join('')}${[10, 100, 1000].map(u => `<path d="M${X(u)} 366v9" stroke="#1B2B3A" stroke-width="2"/>${T(X(u), 398, String(u), mid + ' class="f2"')}`).join('')}
  ${T(530, 424, 'מהירות השליפה, מטר לשנייה', mid + ' class="f2"')}${T(80, 18, 'T [K]', 'class="f2" text-anchor="end"')}
  ${e >= 1 ? `<path d="M90 ${Y(300)}H972" stroke="#A5432B" stroke-width="3" stroke-dasharray="10 7"/><path d="M90 ${Y(T_SLOW)}H972" stroke="#1F4E79" stroke-width="3" stroke-dasharray="10 7"/>${T(100, Y(300) - 10, '300 K', 'class="f3" fill="#A5432B"')}${T(962, Y(T_SLOW) - 10, '? K', 'class="f3" text-anchor="end" fill="#1F4E79"')}` : ''}
  ${e >= 2 ? `<path d="${d}" class="cv" stroke="#D9A441" style="stroke-width:6"/>` : ''}
  <g class="pts">${pts.map(p => expDot(p)).join('')}</g>`, 'הטמפרטורה בסוף מול מהירות השליפה');
}
function figExpS(e, mine) { // the same axes, drawn for a phone
  const X = u => 46 + (Math.log10(clamp(u, 2, 4000)) - .3) / 3.3 * 296, Y = t => 190 - (t - 215) / 95 * 168; let d = ''; CURVE.forEach(([u, t], i) => d += (i ? 'L' : 'M') + X(u).toFixed(1) + ' ' + Y(t).toFixed(1));
  return S(350, 238, `<path d="M46 14V190H344" fill="none" stroke="#1B2B3A" stroke-width="1.5"/>${[230, 300].map(t => T(40, Y(t) + 5, String(t), 'class="ft" text-anchor="end"')).join('')}${[10, 100, 1000].map(u => `<path d="M${X(u)} 187v6" stroke="#1B2B3A"/>${T(X(u), 209, String(u), mid + ' class="ft"')}`).join('')}${T(195, 232, 'מהירות השליפה, מטר לשנייה', mid + ' class="ft"')}
  ${e >= 1 ? `<path d="M46 ${Y(300)}H344M46 ${Y(T_SLOW)}H344" stroke="#556472" stroke-width="1.5" stroke-dasharray="6 5"/>` : ''}${e >= 2 ? `<path d="${d}" class="cv" stroke="#D9A441"/>` : ''}${mine.map(p => `<circle cx="${X(p.u).toFixed(1)}" cy="${Y(clamp(p.T, 215, 310)).toFixed(1)}" r="8" fill="#C0553A" stroke="#fff" stroke-width="2"/>`).join('')}`, 'השליפות שלכם: הטמפרטורה בסוף מול המהירות');
}
export const heat = T => { const st = [[200, 42, 111, 224], [230, 63, 143, 240], [262, 169, 139, 216], [300, 240, 138, 60], [390, 226, 69, 43]]; if (T <= 200) return `rgb(42,111,224)`; for (let i = 1; i < 5; i++) if (T <= st[i][0]) { const k = (T - st[i - 1][0]) / (st[i][0] - st[i - 1][0]); return `rgb(${[1, 2, 3].map(j => Math.round(st[i - 1][j] + (st[i][j] - st[i - 1][j]) * k)).join()})`; } return 'rgb(226,69,43)'; };
export function canvas(c) { const w = c.clientWidth || 300, hh = c.clientHeight || 160, r = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(w * r) || c.height !== Math.round(hh * r)) { c.width = Math.round(w * r); c.height = Math.round(hh * r); } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, hh); return [g, w, hh]; }

/* free expansion: a rigid box, a wall that disappears */
export class Free {
  constructor() { this.el = h('<canvas class="cfree" aria-label="גז מתפשט אל תוך ריק"></canvas>'); this.f = 0; this.seed(); this.t = 0; }
  seed() { this.p = Array.from({length: 150}, () => { const a = Math.random() * 6.283, v = .16 + .14 * Math.random(); return {x: Math.random() * .97, y: Math.random(), a: Math.cos(a) * v, b: Math.sin(a) * v}; }); }
  set(f) { if (f < this.f) this.seed(); this.f = f; }
  start() { let last = 0; const go = t => { if (!this.el.isConnected && last) return; const dt = Math.min(.04, (t - last) / 1000 || 0); last = t; this.draw(dt); this.raf = requestAnimationFrame(go); }; requestAnimationFrame(go); }
  draw(dt) { const [g, w, hh] = canvas(this.el), m = 8, X = x => m + x / 2 * (w - 2 * m), Y = y => m + y * (hh - 2 * m); this.t = clamp(this.t + (this.f ? dt : -dt) * 1.4, 0, 1);
    g.fillStyle = '#0F2E4C'; g.beginPath(); g.roundRect(2, 2, w - 4, hh - 4, 14); g.fill(); g.strokeStyle = '#E9E2D2'; g.lineWidth = 5; g.stroke();
    const lim = this.f ? 2 : 1; for (const p of this.p) { p.x += p.a * dt * (calm ? .4 : 1.5); p.y += p.b * dt * (calm ? .8 : 3); if (p.x < 0) { p.x = 0; p.a = Math.abs(p.a); } if (p.x > lim - .02) { p.x = lim - .02; p.a = -Math.abs(p.a); } if (p.y < 0) { p.y = 0; p.b = Math.abs(p.b); } if (p.y > 1) { p.y = 1; p.b = -Math.abs(p.b); }
      g.fillStyle = heat(300); g.beginPath(); g.arc(X(p.x), Y(p.y), Math.max(2.4, w / 190), 0, 7); g.fill(); }
    g.fillStyle = '#E9E2D2'; const k = 1 - this.t; g.fillRect(w / 2 - 3, m - 2, 6, (hh - 2 * m + 4) * k);
    if (!this.f) { g.fillStyle = '#CFE0EF'; g.font = `600 ${Math.max(14, w / 26)}px Heebo Variable,Heebo,Arial`; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('ריק', w * .75, hh / 2); } }
}
export const piston = () => h('<div class="prog" aria-hidden="true"><i></i><b></b></div>');
export function setPiston(el, x) { el.style.setProperty('--x', (clamp(x, .02, 1) * 100).toFixed(2) + '%'); el.style.setProperty('--gas', heat(300 - 72 * clamp(x, 0, 1))); }
