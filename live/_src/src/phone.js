import {LESSON, PARTS, BEATS, T_SLOW} from './content.js';
import {h, rich, fit, frames, frame, beat, Lines, LET, COL, figTwo, figPV, figJT, figValve, figExp, Free, piston, setPiston, lessonProgress, scroller, whenFonts, KEYS, centre} from './core.js';
import {Pull} from './pull.js';
import {lab3d, driveLab} from './stage.js';
export class PhoneView {
  constructor(box, phone) {
    this.P = phone; this.box = box; this.home = {b: -1, k: 0}; this.root = h('<div class="phone"><header></header><main></main></div>'); box.replaceChildren(this.root); this.main = this.root.querySelector('main'); this.head = this.root.querySelector('header'); this.prog = piston();
    phone.on(why => why === 'mine' ? this.v?.set?.(this.f, false) : this.draw()); new ResizeObserver(() => fit(this.main)).observe(box); whenFonts(() => fit(this.main)); this.draw();
  }
  get atHome() { return this.P.state?.mode === 'home'; }
  draw() {
    const s = this.P.state, mode = s?.mode || 'closed';
    if (mode !== 'live' && mode !== 'home') { const k = 'wait' + this.P.ok; if (this.key !== k) { this.key = k; this.v = null; this.foot(null); this.head.style.display = 'none'; this.main.innerHTML = `<div class="wait"><h2>${LESSON.name}</h2><p>${LESSON.meet}, <bdi>${LESSON.date}</bdi></p><p>${this.P.ok ? 'אתם בפנים. המסך ייפתח מעצמו כשעומרי יתחיל. אפשר להשאיר את הדף פתוח.' : 'מתחברים לשיעור. אם זה נמשך יותר מכמה שניות, עברו לגלישה סלולרית ורעננו.'}</p></div>`; clearTimeout(this.w8); if (!this.P.ok) this.w8 = setTimeout(() => { if (this.P.ok || this.P.state) return; const x = h('<button class="btn">ללמוד לבד, בלי חיבור</button>'); x.onclick = () => this.P.hear({mode: 'home', b: 0, k: 0, run: 0}); this.main.firstElementChild.append(x); }, 8000); } return; }
    this.head.style.display = '';
    if (mode === 'home') return this.drawHome();
    this.foot(null); this.show(s, s.b + '/' + s.run + '/live');
  }
  show(st, key) {
    const b = beat(st.b), f = this.f = frame(st), fresh = key !== this.key;
    if (fresh) { this.key = key; this.main.innerHTML = ''; this.head.innerHTML = `<div class="pn"><span>${b.type === 'cover' ? LESSON.course : PARTS[b.part]}</span>${this.atHome ? '' : `<span class="net${this.P.ok ? ' on' : ''}">${this.P.ok ? 'מחובר' : 'מתחבר'}</span>`}</div>`; this.head.append(this.prog); if (b.type !== 'cover') this.main.append(h(`<h1>${rich(b.title)}</h1>`)); this.v = this['m_' + b.type](b); scroller(this.main).scrollTop = 0; }
    const n = this.head.querySelector('.net'); if (n) { n.className = 'net' + (this.P.ok ? ' on' : ''); n.textContent = this.P.ok ? 'מחובר' : 'מתחבר'; }
    setPiston(this.prog, this.atHome ? (st.b + 1) / BEATS.length : lessonProgress(st).x); this.v.set?.(f, fresh);
    const kc = this.main.querySelector(':scope>.keyc'); if (f.key && !kc) { const e = h(`<div class="keyc"><div class="kt">משפט מפתח</div><p class="k1">${rich(b.key.t)}</p><p class="k2">${rich(b.key.s)}</p></div>`); this.main.append(e); centre(e); } else if (!f.key) kc?.remove();
  }

  /* ----- home: same material, the student leads ----- */
  drawHome() {
    const H = this.home; if (H.b < 0) { this.key = 'toc'; this.v = null; this.foot(null); this.head.innerHTML = `<div class="pn"><span>${LESSON.course}</span><span>${LESSON.meet}</span></div>`; const wrong = i => { const b = BEATS[i]; if (b.type === 'vote' && !b.predict) { const v = this.P.get(b.id); return v !== undefined && v !== b.ok; } return (b.lines || []).some(l => l.ask && this.P.get(l.ask.id) !== undefined && this.P.get(l.ask.id) !== l.ask.ok); };
      const skip = new Set(['cover', 'agenda', 'arrow', 'bye']), t = h('<div class="toc"></div>'); this.main.innerHTML = `<h1>${LESSON.name}</h1><p>כל הפיתוחים צעד אחר צעד, וכל השאלות עם פתרון מלא. הסימון של מה שכדאי לחזור עליו נשמר רק במכשיר הזה.</p>`; this.main.append(t);
      const item = (i, rev) => { const b = BEATS[i], e = h(`<button${rev ? ' class="rev"' : ''}><span>${rich(b.title)}</span><small>${rev ? 'כדאי לחזור' : b.home ? 'לקריאה עצמית' : {vote: 'שאלה', derive: 'פיתוח', exp: 'ניסוי', scene: 'הדגמה', quick: 'בדיקה', info: 'סיכום'}[b.type]}</small></button>`); e.onclick = () => this.open(i); return e; };
      const rev = BEATS.map((_, i) => i).filter(wrong); if (rev.length) { t.append(h('<h2>כדאי לחזור על אלה</h2>'), ...rev.map(i => item(i, true))); }
      const ks = h(`<details class="keys"><summary>משפטי המפתח של המפגש <small>${KEYS.length}</small></summary></details>`); KEYS.forEach(i => { const e = h(`<button><span>${rich(BEATS[i].key.t)}</span><small>${rich(BEATS[i].title)}</small></button>`); e.onclick = () => { this.open(i); this.home.k = frames(BEATS[i]).length - 1; this.drawHome(); }; ks.append(e); }); t.append(ks);
      PARTS.forEach((p, k) => { const L = BEATS.map((_, i) => i).filter(i => BEATS[i].part === k && !skip.has(BEATS[i].id)); if (L.length) t.append(h(`<h2>${p}</h2>`), ...L.map(i => item(i))); });
      t.append(h('<h2>לשחק בתלת-ממד</h2>'), h('<a class="lnk" href="3d/index.html" target="_blank" rel="noopener">שלוש סצנות: המעבדה, נוף האנרגיה, בין המולקולות</a>')); return; }
    const F = frames(BEATS[H.b]); this.show({b: H.b, k: H.k, run: 0}, 'home' + H.b); this.foot(H.k < F.length - 1, F.length > 1 && BEATS[H.b].type !== 'exp');
  }
  open(i) { this.home = {b: i, k: 0}; const b = BEATS[i]; if (b.type === 'vote' && !b.predict && this.P.get(b.id) !== undefined) delete this.P.my[b.id]; this.drawHome(); }
  foot(more, all) {
    this.nav?.remove(); this.nav = null; if (more === null) return; const H = this.home, n = this.nav = h(`<div class="hnav"><button class="btn s" data-a="toc">לרשימה</button>${all ? '<button class="btn s" data-a="all">להציג הכול</button>' : ''}<button class="btn" data-a="next">${more ? 'הצעד הבא' : 'לנושא הבא'}</button></div>`); this.root.append(n);
    n.onclick = e => { const a = e.target.dataset.a, F = frames(BEATS[H.b]); if (!a) return; if (a === 'toc') this.home = {b: -1, k: 0}; else if (a === 'all') H.k = F.length - 1; else if (H.k < F.length - 1) H.k++; else { const j = BEATS.findIndex((b, i) => i > H.b && !['cover', 'agenda', 'arrow', 'bye'].includes(b.id)); this.home = j < 0 ? {b: -1, k: 0} : {b: j, k: 0}; } this.drawHome(); if (this.home.b < 0) scroller(this.main).scrollTop = 0; };
  }
  /* answering at home gives the reply at once */
  answered(q) { if (!this.atHome) return; const H = this.home, F = frames(BEATS[H.b]); if (F[H.k]?.open === q) { H.k++; if (F[H.k].res && F[H.k + 1]?.ok) H.k++; this.drawHome(); } }

  ops(ops, q, okIdx) {
    const e = h('<div class="opts"></div>'), msg = h('<div class="msg" hidden aria-live="polite"></div>'); const B = ops.map((o, i) => { const b = h(`<button class="op ${COL[i]}"><span class="l">${LET[i]}</span><span>${rich(o.t)}</span><span class="n"></span></button>`); b.onclick = () => { if (!this.can) return; this.P.put(q, i); this.answered(q); }; e.append(b); return b; });
    const w = h('<div class="opw" style="display:grid;gap:10px"></div>'); w.append(e, msg);
    w.up = (open, ok, after) => { if (open) this.can = true; const v = this.P.get(q); B.forEach((b, i) => { b.disabled = !open; b.setAttribute('aria-pressed', v === i); b.classList.toggle('me', v === i); b.classList.toggle('good', !!ok && i === okIdx); b.classList.toggle('miss', !!ok && v === i && i !== okIdx); b.classList.toggle('off', !!ok && i !== okIdx && v !== i); });
      let t = '', c = ''; if (open) t = v === undefined ? '' : 'התשובה נקלטה. אפשר לשנות עד שההצבעה נסגרת.'; else if (ok) { if (v === undefined) t = `התשובה היא ${LET[okIdx]}.`; else if (v === okIdx) { t = 'נכון.'; c = 'yes'; } else { t = ops[v].why || ''; c = 'no'; } } else t = after || 'ההצבעה נסגרה. מסתכלים על המקרן.'; msg.hidden = !t; msg.className = 'msg ' + c; msg.innerHTML = rich(t); }; return w;
  }
  m_cover() { this.main.append(h(`<div class="wait"><h2>אתם בפנים</h2><p>הטלפון מתקדם יחד עם המקרן. בכל שאלה בוחרים כאן תשובה. ההצבעה אנונימית.</p></div>`)); return {}; }
  m_info(b) { this.main.append(h(`<div>${rich(b.html)}</div>`)); fit(this.main); return {}; }
  m_vote(b) {
    const q = h(`<div class="vq">${rich(b.q)}</div>`); this.main.append(q); const hint = b.hint && h(`<div class="hint">${rich(b.hint)}</div>`); if (hint) this.main.append(hint); const O = this.ops(b.ops, b.id, b.ok), sol = b.sol && new Lines(b.sol, {page: true}); this.main.append(O); if (b.fig) this.main.append(h(`<div class="figbox figtwo">${figTwo()}</div>`)); if (sol) this.main.append(sol.el);
    return {set: (f, jump) => { O.up(!!f.open, f.ok, b.predict && b.after); if (sol && sol.n !== (f.sol || 0)) sol.set(f.sol || 0, jump); }};
  }
  m_derive(b) {
    this.main.append(h(`<div class="goal">${rich(b.goal)}</div>`)); if (b.given) this.main.append(h(`<div class="given">${rich(b.given)}</div>`)); let fig, ff = -1; if (b.fig) { fig = h('<div class="figbox"></div>'); this.main.append(fig); } const asks = {}, L = new Lines(b.lines, {page: true, ask: (row, a) => { row.append(h(`<div class="aq">${rich(a.q)}</div>`)); const O = this.ops(a.ops, a.id, a.ok); row.append(O); asks[a.id] = O; }}); this.main.append(L.el);
    return {set: (f, jump) => { if (f.n !== L.n) L.set(f.n, jump); for (const [id, O] of Object.entries(asks)) O.up(f.open === id, f.open !== id); if (f.ok && f.ok !== this.seenOk) { const m = asks[f.ok]?.lastElementChild; if (m && !m.hidden) centre(m); } this.seenOk = f.ok; if (fig) { const k = Math.max(0, ...b.lines.slice(0, f.n).map(l => l.f || 0)); if (k !== ff) { ff = k; fig.innerHTML = (b.fig === 'valve' ? figValve : figPV)(k); } } }};
  }
  m_scene(b) {
    const box = h(`<div class="figbox${b.fig === 'lab3d' ? ' dark' : ' ' + b.fig}"></div>`), cap = h('<p></p>'); this.main.append(box, cap); if (b.ph && !this.atHome) this.main.append(h(`<div class="msg">${rich(b.ph)}</div>`)); let free, fr; if (b.fig === 'lab3d') { box.innerHTML = lab3d('?touch'); fr = box.firstElementChild; } if (b.fig === 'free') { free = new Free(); box.append(free.el); free.start(); }
    return {set: (f, jump) => { const s = b.frames[f.s]; cap.innerHTML = rich(s.cap); if (fr && s.f >= 3) driveLab(fr, s.f, jump); else if (fr && jump) driveLab(fr, this.atHome ? 0 : s.f, true); free?.set(s.f); if (b.fig === 'jt') box.innerHTML = figJT(s.f); }};
  }
  m_exp(b) {
    const q = h(`<div class="vq">${rich(b.q)}</div>`), slot = h('<div class="figbox"></div>'), msg = h('<div class="msg" aria-live="polite"></div>'), rowb = h('<div class="rowb"></div>'), ch = h('<div class="figbox"></div>'); this.main.append(q, slot, msg, rowb, ch); let p, open = true;
    const mine = () => this.P.get('exp') || [], say = t => { msg.innerHTML = rich(t); }, chart = () => { const e = this.f?.e || 0; ch.innerHTML = mine().length || e ? figExp([], this.atHome ? (mine().length ? 2 : 0) : e, mine(), true) : ''; };
    const fresh = () => { p = new Pull(r => { this.P.pull(r); if (this.atHome && mine().length >= 3) { const a = mine(); this.P.put('exp', [...a.slice(-2), r], false); } const t = Math.round(r.T), u = r.u < 10 ? r.u.toFixed(1) : Math.round(r.u); say(`שלפתם במהירות $${u}\\ \\mathrm{m/s}$, והגז נגמר ב-$${t}\\ \\mathrm{K}$. ${mine().length < 3 ? 'נסו שוב, במהירות אחרת לגמרי.' : 'שלוש שליפות. מסתכלים על המקרן.'}`); buttons(); chart(); }); slot.replaceChildren(p.el); p.start(); };
    const buttons = () => { rowb.innerHTML = ''; if (!open) return; const again = h('<button class="btn">עוד שליפה</button>'); again.onclick = () => { fresh(); buttons(); }; if (p.over && (this.atHome || mine().length < 3)) rowb.append(again); else if (!p.over) for (const [t, u] of [['לאט מאוד', 8], ['בינוני', 90], ['הכי מהר', 1500]]) { const x = h(`<button class="btn s">${t}</button>`); x.onclick = () => { if (!p.over && !p.busy) p.auto = u; }; rowb.append(x); } };
    fresh(); say(mine().length ? 'אפשר לשלוף שוב.' : 'גררו את הידית הזהובה ימינה עד הקו. מהר, לאט, איך שתרצו. הכפתורים שולפים במקומכם.'); buttons(); chart();
    return {set: f => { if (!this.atHome) { open = !!f.open; if (p) p.locked = !open; if (!open) { rowb.innerHTML = ''; if (f.e) say(b.caps[f.e]); } } chart(); }};
  }
  m_quick(b) {
    this.main.append(h(`<div class="vq">${rich(b.q)}</div>`)); const n = b.items.length, ds = () => { let v = this.P.get(b.id) || 0; return b.items.map(() => { const d = v % 3; v = Math.floor(v / 3); return d; }); };
    const R = b.items.map((it, i) => { const e = h(`<div class="tfr"><div>${rich(it.t)}</div><div class="tfb"><button>נכון</button><button>לא נכון</button></div><div class="a" hidden></div></div>`); e.querySelectorAll('button').forEach((x, j) => x.onclick = () => { if (!this.f.open) return; const d = ds(); d[i] = j + 1; this.P.put(b.id, d.reduceRight((a, c) => a * 3 + c, 0)); if (this.atHome && d.every(Boolean)) this.answered(b.id); }); this.main.append(e); return e; });
    return {set: f => { const d = ds(); R.forEach((e, i) => { const it = b.items[i], B = e.querySelectorAll('button'), a = e.querySelector('.a'); B.forEach((x, j) => { x.setAttribute('aria-pressed', d[i] === j + 1); x.disabled = !f.open; }); a.hidden = !f.ok; if (f.ok) { const right = d[i] && (d[i] === 1) === it.ok; a.innerHTML = `<b class="${it.ok ? 'y' : 'x'}">${it.ok ? 'נכון' : 'לא נכון'}</b>${d[i] ? (right ? 'צדקתם. ' : 'עניתם אחרת. ') : ''}${rich(it.why)}`; } }); }};
  }
}
