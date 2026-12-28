import qrcode from 'qrcode-generator';
import {LESSON, PARTS} from './content.js';
import {h, rich, tex, fit, frames, frame, beat, Lines, LET, COL, figTwo, figPV, figJT, figValve, figExp, expDot, whenFonts, Free, piston, setPiston, lessonProgress, KEYS} from './core.js';
export function qr(url) { const q = qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="ברקוד לכניסה לשיעור"><path fill="#fff" d="M-2 -2h${n + 4}v${n + 4}h-${n + 4}z"/><path fill="#0F2E4C" d="${d}"/></svg>`; }
export const lab3d = (extra = '') => `<iframe src="3d/lab.html${extra}" title="שתי בוכנות בתלת-ממד" allow="fullscreen"></iframe>`;
export function driveLab(fr, f, instant) { const post = () => { try { fr.contentWindow.postMessage({lab: f, instant}, '*'); } catch (e) {} }; fr._f = post; if (fr._ready) post(); if (!fr._h) { fr._h = e => { if (e.source === fr.contentWindow && e.data === 'lab-ready') { fr._ready = 1; fr._f(); } }; addEventListener('message', fr._h); } }

export class Stage {
  constructor(box, lesson, {url, mini = false, qrOnScreen = true} = {}) {
    this.L = lesson; this.url = url; this.miniMode = mini;
    this.root = h(`<div class="stage"><header><div class="tt"><div class="pn"></div><h1></h1></div><div class="who"></div><button class="qrs" aria-label="הגדלת הברקוד">${qr(url)}</button></header><div class="pr"></div><main></main></div>`);
    box.classList.add('stagebox'); box.replaceChildren(this.root); this.box = box; this.prog = piston(); this.root.querySelector('.pr').replaceWith(this.prog); this.main = this.root.querySelector('main');
    this.root.querySelector('.qrs').onclick = () => lesson.set({qr: lesson.state.qr ? 0 : 1});
    lesson.on(() => this.draw()); new ResizeObserver(() => { fit(this.main); this.v?.re?.(); }).observe(box); whenFonts(() => { fit(this.main); this.v?.re?.(); }); this.draw();
  }
  draw() {
    const s = this.L.state, b = beat(s.b), f = frame(s), key = s.b + '/' + s.run, fresh = key !== this.key;
    if (fresh) { this.key = key; this.root.querySelector('.pn').textContent = PARTS[b.part]; this.root.querySelector('h1').innerHTML = b.type === 'cover' ? '' : rich(b.title); this.main.innerHTML = ''; this.v = this['make_' + b.type](b); }
    this.root.querySelector('.pn').textContent = b.type === 'cover' ? `${LESSON.course}, ${LESSON.meet}` : PARTS[b.part] + (b.opt ? ' (רשות)' : '');
    this.root.querySelector('.who').innerHTML = this.L.count ? `<b>${this.L.count}</b>מחוברים` : ''; setPiston(this.prog, lessonProgress(s).x);
    this.v.set?.(f, fresh);
    if (!!f.key !== !!this.kc) { if (f.key) { this.kc = h(`<div class="keyc"><div class="kt">משפט מפתח <bdi>${KEYS.indexOf(s.b) + 1}</bdi> מתוך <bdi>${KEYS.length}</bdi></div><p class="k1">${rich(b.key.t)}</p><p class="k2">${rich(b.key.s)}</p></div>`); this.root.append(this.kc); } else { this.kc.remove(); this.kc = null; } }
    if (!!s.qr !== !!this.ov) { if (s.qr) { this.ov = h(`<div class="over"><div class="bigqr">${qr(this.url)}</div><p>סורקים פעם אחת, והטלפון מתקדם איתנו</p></div>`); this.ov.onclick = () => this.L.set({qr: 0}); this.root.append(this.ov); } else { this.ov.remove(); this.ov = null; } }
  }
  tickEl(q) { const e = h('<div class="tick"></div>'); e.up = open => { const N = q === 'exp' ? this.L.points().length : Object.values(this.L.votes[q] || {}).filter(v => q !== 'tf' || [1, 3, 9, 27, 81].every(d => Math.floor(v / d) % 3)).length; e.innerHTML = open ? `<span>${q === 'exp' ? 'שליפות' : 'ענו'}: <b>${N}</b>${this.L.count && q !== 'exp' ? ` מתוך <b>${Math.max(N, this.L.count)}</b>` : ''}</span>` : ''; }; return e; }
  ops(ops, q, okIdx) { const e = h(`<div class="opts${ops.length === 3 ? ' three' : ''}"></div>`); e.els = ops.map((o, i) => { const c = h(`<div class="op ${COL[i]}"><i class="bar"></i><span class="l">${LET[i]}</span><span>${rich(o.t)}</span><span class="n"></span></div>`); e.append(c); return c; });
    e.up = (res, ok) => { const {c, N} = this.L.tally(q, ops.length); e.els.forEach((x, i) => { x.querySelector('.bar').style.width = res && N ? 100 * c[i] / N + '%' : 0; x.querySelector('.n').textContent = res && N ? c[i] : ''; x.classList.toggle('good', !!ok && i === okIdx); x.classList.toggle('off', !!ok && i !== okIdx); }); }; return e; }
  make_cover() { this.main.append(h(`<div class="cover"><div><h1>${LESSON.name}</h1><div class="sub">${LESSON.course}</div><div class="by">${LESSON.meet}, <bdi>${LESSON.date}</bdi>. ${LESSON.by}</div></div><div><div class="bigqr">${qr(this.url)}</div><div class="scan">סורקים פעם אחת<br>והטלפון מתקדם איתנו</div></div></div>`)); return {}; }
  make_info(b) { this.main.append(h(`<div class="info">${rich(b.html)}</div>`)); fit(this.main); return {}; }
  make_vote(b) {
    const e = h(`<div class="vote${b.fig ? ' wf' : ''}"><div class="vq">${rich(b.q)}</div></div>`), O = this.ops(b.ops, b.id, b.ok), tk = this.tickEl(b.id); if (b.fig) e.append(h(`<div class="figbox">${figTwo()}</div>`)); const foot = h('<div class="tick"></div>'); e.append(O, foot); if (b.hint) foot.append(h(`<span class="hint">${rich(b.hint)}</span>`)); foot.append(tk); this.main.append(e); let sol = null;
    const bad = h('<div class="wrong" hidden></div>'); e.append(bad);
    return {re: () => sol?.set(sol.n, true), set: (f, jump) => { O.up(f.res || f.ok, f.ok); tk.up(!!f.open); const {c} = this.L.tally(b.id, b.ops.length), w = b.ops.map((o, i) => i).filter(i => i !== b.ok && b.ops[i].why).sort((x, y) => c[y] - c[x])[0], on = !!f.ok && !f.sol && w !== undefined && c[w] > 0; bad.hidden = !on; foot.hidden = !!f.ok; if (on) bad.innerHTML = `<b>הטעות הנפוצה, ${LET[w]}.</b>${rich(b.ops[w].why)}`;
      if (f.sol) { if (!sol) { sol = new Lines(b.sol); e.append(h(`<div class="ansline"><span class="l">${LET[b.ok]}</span><span>${rich(b.ops[b.ok].t)}</span></div>`), sol.el); } e.classList.add('sol'); e.style.gridTemplateRows = 'auto auto minmax(0,1fr)'; sol.set(f.sol, jump); } else if (sol) { e.classList.remove('sol'); e.style.gridTemplateRows = ''; e.querySelector('.ansline').remove(); sol.el.remove(); sol = null; } }};
  }
  make_derive(b) {
    const e = h(`<div class="der${b.fig ? ' fig' : ''}"><div class="top"><div class="goal">${rich(b.goal)}</div>${b.given ? `<div class="given">${rich(b.given)}</div>` : ''}</div></div>`), asks = {}; const L = new Lines(b.lines, {ask: (row, a) => { row.append(h(`<div class="aq">${rich(a.q)}</div>`)); const O = this.ops(a.ops, a.id, a.ok), t = this.tickEl(a.id); row.append(O, t); asks[a.id] = {O, t}; }});
    e.append(L.el); let fig; if (b.fig) { fig = h('<div class="figbox"></div>'); e.append(fig); } this.main.append(e); let ff = -1;
    return {re: () => L.set(L.n, true), set: (f, jump) => { if (f.n !== L.n || jump) L.set(f.n, jump); for (const [id, a] of Object.entries(asks)) { const past = f.open !== id; a.O.up(past, past); a.t.up(!past); } if (f.ok || f.open) L.scroll(); if (fig) { const k = Math.max(0, ...b.lines.slice(0, f.n).map(l => l.f || 0)); if (k !== ff) { ff = k; fig.innerHTML = (b.fig === 'valve' ? figValve : figPV)(k); } } }};
  }
  make_scene(b) {
    const e = h('<div class="scene"><div class="figbox"></div><p class="cap"></p></div>'), box = e.firstElementChild, cap = e.lastElementChild; this.main.append(e); let free, fr;
    if (b.fig === 'lab3d') { if (this.miniMode) box.append(h('<div class="ph3">שתי הבוכנות בתלת-ממד<br>מופיעות על המקרן</div>')); else { box.innerHTML = lab3d('?touch&stage'); fr = box.firstElementChild; } }
    if (b.fig === 'free') { free = new Free(); box.append(free.el); free.start(); } if (b.fig === 'jt') box.classList.add('svgf');
    return {set: (f, jump) => { const s = b.frames[f.s]; const c = rich(s.cap); if (cap.innerHTML !== c) cap.innerHTML = c; if (fr) { if (jump || fr._s !== s.f) driveLab(fr, s.f, jump && s.f > 0); fr._s = s.f; } free?.set(s.f); if (b.fig === 'jt' && box._f !== s.f) { box._f = s.f; box.innerHTML = figJT(s.f); } }};
  }
  make_exp(b) {
    const e = h(`<div class="expg"><div class="vq goal">${rich(b.q)}</div><div class="figbox"></div><p class="cap"></p></div>`), [, box, cap] = e.children, tk = this.tickEl('exp'); this.main.append(e); let ke = -1, n = 0;
    return {set: f => { const P = this.L.points(); if (f.e !== ke || P.length < n) { ke = f.e; box.innerHTML = figExp(P, f.e); } else if (P.length > n) { const seen = this._seen ||= new Set(); box.querySelector('.pts').innerHTML = P.map(p => { const id = p.u + '/' + p.T, c = seen.has(id) ? '' : 'pt'; seen.add(id); return expDot(p, c); }).join(''); } n = P.length; tk.up(!!f.open); cap.innerHTML = rich(b.caps[f.e]); if (f.open) cap.append(tk); }};
  }
  make_quick(b) {
    const e = h(`<div class="tfl"><div class="tq">${rich(b.q)}</div></div>`), tk = this.tickEl(b.id); const R = b.items.map(it => { const x = h(`<div class="tfr"><div>${rich(it.t)}</div><div class="a"></div></div>`); e.append(x); return x.lastElementChild; }); e.append(tk); this.main.append(e);
    return {set: f => { tk.up(!!f.open); const {c} = this.L.tallyTF(b.id, b.items.length); R.forEach((a, i) => { const it = b.items[i], n = c[i][0] + c[i][1], good = c[i][it.ok ? 0 : 1]; a.innerHTML = f.ok ? `<b class="${it.ok ? 'y' : 'x'}">${it.ok ? 'נכון' : 'לא נכון'}</b>${rich(it.why)}${n ? ` <small>צדקו ${good} מתוך ${n}</small>` : ''}` : ''; }); }};
  }
}
