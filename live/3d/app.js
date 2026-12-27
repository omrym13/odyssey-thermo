import {THREE, OrbitControls, RoomEnvironment} from './three-bundle.js';

/* ---------- physics: 1 mol, monatomic ideal gas, 300 K, 10 L -> 15 L ---------- */
const R = 8.314, RL = 0.08206, T0 = 300, V0 = 10, V1 = 15;
const Tslow = v => T0 * Math.pow(V0 / v, 2 / 3);           // TV^(2/3) = const
const pOf = (T, v) => RL * T / v;                           // atm
const Wfast = -1.0 * (V1 - V0) * 101.325;                   // against 1.00 atm: -506.6 J
const Tfast = T0 + Wfast / (1.5 * R);                       // 259.4 K
const T2 = Tslow(V1), Wslow = 1.5 * R * (T2 - T0);          // 228.9 K, -886 J

const BARE = document.body.classList.contains('bare');

/* ---------- small helpers ---------- */
const $ = s => document.querySelector(s);
const m = s => `<bdi class="m">${s}</bdi>`;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const stops = [[200, 0x2A6FE0], [230, 0x3F8FF0], [262, 0xA98BD8], [300, 0xF08A3C], [390, 0xE2452B]].map(([t, c]) => [t, new THREE.Color(c)]);
function heat(T, out = new THREE.Color()) {
  if (T <= stops[0][0]) return out.copy(stops[0][1]);
  for (let i = 1; i < stops.length; i++) if (T <= stops[i][0]) return out.lerpColors(stops[i - 1][1], stops[i][1], (T - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return out.copy(stops.at(-1)[1]);
}

/* ---------- renderer shared by the three scenes ---------- */
const stage = $('#stage'), labs = $('#labs'), hint = $('#hint'), panel = $('#panel');
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
catch (e) { $('#load').textContent = 'הדפדפן הזה לא מצליח להציג תלת-ממד. נסו בדפדפן אחר או במכשיר אחר.'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1;
stage.prepend(renderer.domElement);
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

const metal = (c, r = .28) => new THREE.MeshStandardMaterial({color: c, metalness: .85, roughness: r});
const matte = (c, r = .8) => new THREE.MeshStandardMaterial({color: c, metalness: 0, roughness: r});
const glassMat = () => new THREE.MeshPhysicalMaterial({color: 0xDDF1FF, transparent: true, opacity: .17, roughness: .04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false});
const mesh = (g, mt, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); return o; };
const cast = o => { o.castShadow = true; o.receiveShadow = true; return o; };

class Base {
  constructor(pos, target, fit) {
    this.scene = new THREE.Scene(); this.scene.environment = env; this.scene.environmentIntensity = .38;
    this.camera = new THREE.PerspectiveCamera(34, 1, .1, 200);
    this.home = new THREE.Vector3(...pos); this.target = new THREE.Vector3(...target); this.fit = fit;
    this.ctl = new OrbitControls(this.camera, renderer.domElement);
    Object.assign(this.ctl, {enablePan: false, enableDamping: true, dampingFactor: .08, minPolarAngle: .35, maxPolarAngle: 1.52, enabled: false});
    this.ctl.target.copy(this.target);
    const sun = new THREE.DirectionalLight(0xFFF1DC, 1.75); sun.position.set(5, 10, 7); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8}); sun.shadow.bias = -.0006;
    this.scene.add(sun, new THREE.HemisphereLight(0xCFE6FF, 0x1A2B3C, .45));
    this.labels = []; this.t = 0;
  }
  label(cls, pos, vis = () => true) {
    const el = document.createElement('div'); el.className = 'lb ' + cls; const L = {el, pos, vis}; this.labels.push(L); return el;
  }
  resize(w, h) {
    this.camera.aspect = w / h; const k = Math.max(BARE ? 1.13 : 1, this.fit / this.camera.aspect);
    if (!this.placed || this.k !== k) { this.camera.position.copy(this.home).sub(this.target).multiplyScalar(k).add(this.target); this.placed = true; this.k = k; }
    this.ctl.minDistance = this.home.distanceTo(this.target) * k * .55; this.ctl.maxDistance = this.home.distanceTo(this.target) * k * 1.4;
    this.camera.updateProjectionMatrix(); this.ctl.update();
  }
  down() { return false; } move() {} up() {}
}
/* pointer position on a plane that faces the camera and passes through p */
const _pl = new THREE.Plane(), _n = new THREE.Vector3(), _h = new THREE.Vector3();
function onPlane(ray, cam, p) { cam.getWorldDirection(_n); _pl.setFromNormalAndCoplanarPoint(_n, p); return ray.ray.intersectPlane(_pl, _h) ? _h.clone() : null; }

/* ============================================================
   1. LAB: two insulated glass cylinders
   ============================================================ */
class Lab extends Base {
  constructor() {
    super(BARE ? [0, 4.6, 11.4] : [0, 4.2, 11.4], [0, BARE ? 2.62 : 2.2, 0], 1.42);
    const s = this.scene;
    const top = cast(mesh(new THREE.CylinderGeometry(6.2, 6.2, .3, 80), new THREE.MeshStandardMaterial({color: 0x173349, roughness: .38, metalness: .2}), 0, -.15, 0)); s.add(top);
    this.slow = this.rig(-2.0); this.fast = this.rig(2.0);
    // sand on the slow piston and the pile beside it
    const sand = matte(0xD9A03C, 1);
    this.heap = cast(mesh(new THREE.ConeGeometry(.74, .62, 40), sand)); s.add(this.heap);
    this.pile = cast(mesh(new THREE.ConeGeometry(.8, .62, 40), sand, 0, 0, 1.55)); s.add(this.pile);
    this.grains = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 6, 6), sand, 46); s.add(this.grains);
    this.gph = Array.from({length: 46}, () => [Math.random(), Math.random() - .5, Math.random() - .5]);
    // latch pins that hold the fast piston
    this.pins = [-1, 1].map(d => { const p = cast(mesh(new THREE.CylinderGeometry(.09, .09, .75, 16), metal(0xC0553A, .35))); p.rotation.z = Math.PI / 2; p.userData.d = d; s.add(p); return p; });
    // gold work columns
    this.cols = [[-3.95, -Wslow], [3.95, -Wfast]].map(([x, w]) => {
      const g = new THREE.Group(); g.position.set(x, 0, .5);
      g.add(cast(mesh(new THREE.CylinderGeometry(.42, .46, .12, 32), metal(0x8FA4B5), 0, .06, 0)), mesh(new THREE.CylinderGeometry(.33, .33, 3.7, 32, 1, true), glassMat(), 0, 1.95, 0));
      const f = cast(mesh(new THREE.CylinderGeometry(.27, .27, 1, 32), metal(0xE2A93B, .22))); f.scale.y = .001; g.add(f); s.add(g); return {g, f, w, k: 0};
    });
    const at = (r, dy, dx = 0) => () => new THREE.Vector3(r.x + dx, dy, 1.1);
    this.label('big', () => new THREE.Vector3(this.slow.x, -.5, 1.5)).innerHTML = 'לאט';
    this.label('big', () => new THREE.Vector3(this.fast.x, -.5, 1.5)).innerHTML = 'בבת אחת';
    this.lT = this.label('pill big', at(this.slow, .62)); this.lF = this.label('pill big', at(this.fast, .62));
    for (const r of [this.slow, this.fast]) for (const v of [10, 15]) this.label('', () => new THREE.Vector3(r.x + (r === this.slow ? 1.42 : -1.42), .25 + v * .2, .3)).innerHTML = m(v + ' L');
    this.lW = this.cols.map(c => this.label('gold', () => new THREE.Vector3(c.g.position.x, .45 + c.k * c.w / 1000 * 3.5 + .3, .7), () => c.k > .02));
    this.reset();
  }
  rig(x) {
    const s = this.scene, r = {x, V: V0, T: T0};
    s.add(cast(mesh(new THREE.CylinderGeometry(1.22, 1.28, .25, 56), matte(0xE9E2D2), x, .125, 0)));
    const foam = cast(mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.75, 48, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({color: 0xF0EADC, roughness: 1, side: THREE.DoubleSide}), x, 2.1, 0)); s.add(foam);
    for (const d of [-1, 1]) s.add(cast(mesh(new THREE.BoxGeometry(.17, 3.75, .1), matte(0xE9E2D2), x + d * 1.12, 2.1, 0)));
    const gl = mesh(new THREE.CylinderGeometry(1.03, 1.03, 3.95, 64, 1, true), glassMat(), x, 2.2, 0); gl.renderOrder = 5; s.add(gl);
    for (const v of [10, 15]) { const t = mesh(new THREE.TorusGeometry(1.045, .02, 8, 64), new THREE.MeshBasicMaterial({color: v === 15 ? 0xFFD98A : 0xBFD5E6}), x, .25 + v * .2, 0); t.rotation.x = Math.PI / 2; s.add(t); }
    r.gm = new THREE.MeshStandardMaterial({transparent: true, opacity: .62, roughness: .5, emissiveIntensity: .35, depthWrite: false});
    r.gas = mesh(new THREE.CylinderGeometry(.99, .99, 1, 48), r.gm, x); r.gas.renderOrder = 2; s.add(r.gas);
    r.piston = new THREE.Group();
    r.piston.add(cast(mesh(new THREE.CylinderGeometry(1, 1, .2, 56), metal(0xB9C8D4), 0, .1, 0)), cast(mesh(new THREE.CylinderGeometry(.07, .07, 1.9, 20), metal(0xDCE5EC), 0, 1.1, 0)), cast(mesh(new THREE.TorusGeometry(.26, .075, 16, 36), metal(0xE2A93B, .2), 0, 2.28, 0)));
    r.piston.position.x = x; r.piston.userData.rig = r; s.add(r.piston);
    r.im = new THREE.InstancedMesh(new THREE.SphereGeometry(.045, 10, 8), new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .35}), 70); r.im.renderOrder = 3; r.im.frustumCulled = false; s.add(r.im);
    r.mol = Array.from({length: 70}, () => { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * .85, u = new THREE.Vector3().randomDirection(); return {p: new THREE.Vector3(Math.cos(a) * q, Math.random(), Math.sin(a) * q), v: u}; });
    return r;
  }
  reset() {
    this.goal = V0; this.slow.V = this.fast.V = V0; this.slow.T = this.fast.T = T0; this.fx = null; this.show = false; this.pour = 0; this.pinK = 0; this.cols.forEach(c => { c.k = 0; c.go = false; }); this.watch = null;
  }
  release() { if (!this.fx) this.fx = {t: 0}; }
  down(ray) {
    const h = ray.intersectObject(this.slow.piston, true)[0] || ray.intersectObject(this.heap)[0] || ray.intersectObject(this.slow.gas)[0];
    if (!h) return false; const p = onPlane(ray, this.camera, h.point); this.grab = {y: p.y, V: this.slow.V}; return true;
  }
  move(ray) { const p = onPlane(ray, this.camera, new THREE.Vector3(this.slow.x, 3, 0)); if (p) this.goal = clamp(this.grab.V + (p.y - this.grab.y) / .2, V0, V1); this.onGoal?.(); }
  frame(dt) {
    const S = this.slow, F = this.fast, dv = clamp(this.goal - S.V, -1.7 * dt, 1.7 * dt);
    S.V += dv; S.T = Tslow(S.V); this.pour = lerp(this.pour, Math.abs(dv) > 1e-5 ? Math.sign(dv) : 0, .2);
    if (this.fx) { // the piston leaps against 1 atm until the stop at 15 L
      const f = this.fx; f.t += dt; const q = clamp((f.t - .25) / .38, 0, 1); this.pinK = clamp(f.t / .2, 0, 1);
      F.V = V0 + (V1 - V0) * q * q - (q >= 1 ? .22 * Math.exp(-(f.t - .63) * 9) * Math.abs(Math.sin((f.t - .63) * 26)) : 0);
      F.T = lerp(T0, Tfast, clamp((f.t - .25) / 1.2, 0, 1)); f.calm = f.t > 1.6;
    }
    for (const r of [S, F]) {
      const h = r.V * .2; r.gas.scale.y = h; r.gas.position.y = .25 + h / 2; heat(r.T, r.gm.color); r.gm.emissive.copy(r.gm.color); r.piston.position.y = .25 + h;
      const sp = .95 * Math.sqrt(r.T / T0) * dt * (calm ? .3 : 1), M = new THREE.Matrix4();
      r.mol.forEach((q, i) => { q.p.x += q.v.x * sp; q.p.z += q.v.z * sp; q.p.y += q.v.y * sp / h;
        const d = Math.hypot(q.p.x, q.p.z); if (d > .9) { const nx = q.p.x / d, nz = q.p.z / d, k = q.v.x * nx + q.v.z * nz; if (k > 0) { q.v.x -= 2 * k * nx; q.v.z -= 2 * k * nz; } }
        if (q.p.y < .02) q.v.y = Math.abs(q.v.y); if (q.p.y > .98) q.v.y = -Math.abs(q.v.y);
        r.im.setMatrixAt(i, M.makeTranslation(r.x + q.p.x, .25 + clamp(q.p.y, .02, .98) * h, q.p.z)); });
      r.im.instanceMatrix.needsUpdate = true;
    }
    // the sand left on the piston is what balances p - 1 atm
    const left = clamp((pOf(S.T, S.V) - 1) / (pOf(T0, V0) - 1), 0, 1), a = Math.cbrt(left), b = Math.cbrt(1 - left) + .001;
    this.heap.scale.setScalar(a); this.heap.position.set(S.x, S.piston.position.y + .2 + .31 * a, 0);
    this.pile.scale.setScalar(b); this.pile.position.y = .31 * b;
    const M = new THREE.Matrix4(), y0 = S.piston.position.y + .5;
    this.gph.forEach((g, i) => { g[0] = (g[0] + dt * 1.15 * (this.pour < 0 ? -1 : 1) + 1) % 1; const u = g[0], on = i / 46 < Math.abs(this.pour) ? 1 : 0;
      M.makeScale(on, on, on).setPosition(lerp(S.x + .1, 0, u) + g[1] * .16, y0 + (4.6 - y0) * 4 * u * (1 - u) * (u < .5 ? 1 : 1) * .9 - u * u * (y0 - .3), lerp(.1, 1.55, Math.sqrt(u)) + g[2] * .16); this.grains.setMatrixAt(i, M); });
    this.grains.instanceMatrix.needsUpdate = true;
    this.pins.forEach(p => p.position.set(F.x + p.userData.d * (1.02 + this.pinK * .75), .25 + 2 + .32, 0));
    this.cols.forEach((c, i) => { if (c.go) c.k = Math.min(1, c.k + dt / 1.5); const h = Math.max(.001, c.k * c.w / 1000 * 3.5); c.f.scale.y = h; c.f.position.y = .12 + h / 2; this.lW[i].innerHTML = m(Math.round(c.k * c.w) + ' J') + '<small>העבודה שהגז נתן</small>'; });
    this.lT.innerHTML = this.show || S.V <= V0 + .001 ? m(S.T.toFixed(1) + ' K') : m('? K');
    this.lF.innerHTML = !this.fx ? m('300.0 K') : this.fx.calm ? m(Tfast.toFixed(1) + ' K') : m('—') + '<small>אין שיווי משקל, אין טמפרטורה אחת</small>';
  }
  hint() { return 'גררו למעלה את הבוכנה השמאלית · גררו את הרקע כדי לסובב'; }
  steps() {
    return [
      {t: 'מנחשים', q: `בבת אחת הגז יורד ל-${m('259.4 K')}. ואם מגיעים לאותו נפח לאט, הטמפרטורה בסוף תהיה:`, guess: true,
        ops: ['גבוהה יותר', 'אותה טמפרטורה', 'נמוכה יותר'], after: i => `הניחוש שלכם: ${['גבוהה יותר', 'אותה טמפרטורה', 'נמוכה יותר'][i]}. נבדוק.`},
      {t: 'עושים', body: 'מורידים חול גרגר אחרי גרגר, כך שבכל רגע הלחץ בחוץ שווה ללחץ של הגז. אחר כך משחררים את הבוכנה השנייה בבת אחת.', make: (el, done) => {
        el.insertAdjacentHTML('beforeend', `<label for="vol">הנפח של הבוכנה האיטית: <span id="volv"></span></label><input type="range" id="vol" min="10" max="15" step="0.05" value="${this.goal}"><button class="act" id="rel" style="width:100%">לשחרר את התפס בבת אחת</button>`);
        const r = el.querySelector('#vol'), sh = () => { r.value = this.goal; el.querySelector('#volv').innerHTML = m(this.goal.toFixed(1) + ' L'); };
        r.oninput = () => { this.goal = +r.value; sh(); }; this.onGoal = sh; sh();
        el.querySelector('#rel').onclick = e => { this.release(); e.target.disabled = true; };
        this.watch = () => { if (this.slow.V > 14.98 && this.fx?.calm) { this.watch = null; done(`שתי הבוכנות ב-${m('15 L')}. המד של הבוכנה האיטית עוד מוסתר, ועכשיו מחשבים אותו.`); } };
      }},
      {t: 'בוחרים מה נשמר', q: 'מה נשאר קבוע לאורך הדרך האיטית?', ok: 0,
        ops: [m('TV<sup>γ−1</sup>'), m('pV'), m('T')],
        why: ['', 'זו האיזותרמה. כאן הכלי מבודד, ואין מי שיחזיר לגז את האנרגיה שהוא נותן בעבודה.', 'הטמפרטורה קבועה רק אם נכנס חום. כאן לא נכנס חום, והעבודה באה מהאנרגיה הפנימית.'],
        after: () => `נכון. מ-${m('dU = −p dV')} יוצאת משוואת פואסון.`},
      num(),
      {t: 'מגלים', enter: () => { this.show = true; this.cols.forEach(c => c.go = true); }, body: `המד נחשף: ${m('228.9 K')}. העמודות הזהובות מראות כמה עבודה נתן כל גז: ${m('886 J')} לאט, ${m('507 J')} בבת אחת.`,
        q: 'למה הגז האיטי התקרר יותר?', ok: 1, ops: ['כי היה לו יותר זמן לאבד חום', 'כי הוא דחף בכל רגע בלחץ שלו עצמו, ונתן יותר עבודה', 'כי הנפח הסופי שלו גדול יותר'],
        why: ['הכלי מבודד. שום חום לא יצא, גם לא לאט.', '', 'הנפח הסופי זהה: 15 ליטר בשתיהן.'], after: () => 'נכון. יותר עבודה החוצה, פחות אנרגיה פנימית, טמפרטורה נמוכה יותר.'}
    ];
  }
}

/* ============================================================
   2. LANDSCAPE: the surface U(T,V)
   ============================================================ */
const VA = 9, VB = 16, TA = 180, TB = 320;
const hId = (V, T) => 7 * (T / 300 - .6), hPh = (V, T) => 1.6 * (V / 10) * Math.pow(T / 300, 4);
const LX = V => (V - VA) / (VB - VA) * 7.6 - 3.8, LZ = T => 2.7 - (T - TA) / (TB - TA) * 5.4;
class Land extends Base {
  constructor() {
    super([-5.4, 7.2, 9.6], [.1, 1.05, .15], 1.42);
    this.mk = 0; this.mg = 0; const s = this.scene, NX = 56, NZ = 44; this.NX = NX; this.NZ = NZ;
    s.add(cast(mesh(new THREE.BoxGeometry(8.6, .3, 6.4), matte(0x15304A, .6), 0, -.42, 0)));
    this.geo = new THREE.BufferGeometry(); const n = (NX + 1) * (NZ + 1), idx = [];
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, d, a, d, b); }
    this.geo.setIndex(idx); this.surf = cast(new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({vertexColors: true, roughness: .62, metalness: .02, side: THREE.DoubleSide}))); s.add(this.surf);
    this.skirt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({color: 0x7A5A34, roughness: .95, side: THREE.DoubleSide})); this.skirt.castShadow = true; s.add(this.skirt);
    this.grid = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: 0x0F2E4C, transparent: true, opacity: .3})); s.add(this.grid);
    this.iso = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: 0xffffff, transparent: true, opacity: .9})); s.add(this.iso);
    this.build();
    this.gate = mesh(new THREE.PlaneGeometry(5.4, 4.1), new THREE.MeshBasicMaterial({color: 0xFFD98A, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false}), LX(15), 1.8, 0); this.gate.rotation.y = Math.PI / 2; s.add(this.gate);
    this.ball = cast(mesh(new THREE.SphereGeometry(.2, 32, 24), metal(0xF2B53F, .16))); s.add(this.ball);
    this.flag = new THREE.Group(); this.flag.add(cast(mesh(new THREE.CylinderGeometry(.035, .035, 1.5, 12), metal(0xffffff), 0, .75, 0)), cast(mesh(new THREE.SphereGeometry(.12, 20, 16), metal(0xC0553A, .3), 0, 1.52, 0)));
    const fl = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(.72, -.2), new THREE.Vector2(0, -.42)]); const cl = cast(new THREE.Mesh(new THREE.ShapeGeometry(fl), new THREE.MeshStandardMaterial({color: 0xD9573A, side: THREE.DoubleSide, roughness: .7}))); cl.position.y = 1.42; this.flag.add(cl);
    this.flag.add(mesh(new THREE.CylinderGeometry(.42, .42, 1.8, 12), new THREE.MeshBasicMaterial({visible: false}), 0, .85, 0)); s.add(this.flag);
    this.trails = new THREE.Group(); this.marks = new THREE.Group(); s.add(this.trails, this.marks);
    this.label('', () => new THREE.Vector3(LX(12.6), -.95, 3.5)).innerHTML = '<span class="wd">הנפח </span>' + m('V [L]');
    for (const v of [10, 12, 14, 15]) this.label(v === 15 ? 'gold' : '', () => new THREE.Vector3(LX(v), -.1, 2.95)).innerHTML = m(v);
    this.label('', () => new THREE.Vector3(-5.3, -.35, .75)).innerHTML = '<span class="wd">הטמפרטורה<br></span>' + m('T [K]');
    for (const t of [200, 250, 300]) this.label('', () => new THREE.Vector3(-4.12, -.05, LZ(t))).innerHTML = m(t);
    this.label('gold', () => new THREE.Vector3(1.2, 4.35, -2.7)).innerHTML = 'הגובה הוא האנרגיה הפנימית ' + m('U');
    this.lG = this.label('pill', () => this.flag.position.clone().add(new THREE.Vector3(0, 1.95, 0)), () => this.flag.visible);
    this.lB = this.label('pill big', () => this.ball.position.clone().add(new THREE.Vector3(0, .62, 0)));
    this.lH = this.label('gold', () => new THREE.Vector3(LX(15) - .2, this.h(15, 300) + .55, LZ(T2)), () => this.drop && this.mk < .01); this.lH.innerHTML = 'הגובה שאבד: ' + m('886 J') + '<small>זו העבודה שהגז נתן</small>';
    this.reset();
  }
  h(V, T) { return lerp(hId(V, T), hPh(V, T), this.mk); }
  build() {
    const {NX, NZ} = this, P = this.geo.attributes.position, C = this.geo.attributes.color, c = new THREE.Color(), ramp = [0x1F5FA8, 0x1F9486, 0xE3C878, 0xDF8A2C, 0xB93A20].map(x => new THREE.Color(x));
    let k = 0; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++, k++) { const V = lerp(VA, VB, i / NX), T = lerp(TA, TB, 1 - j / NZ), y = this.h(V, T); P.setXYZ(k, LX(V), y, LZ(T)); const u = clamp(y / 3.35, 0, .999) * 4, q = Math.floor(u); c.lerpColors(ramp[q], ramp[q + 1], u - q); C.setXYZ(k, c.r, c.g, c.b); }
    // rows run from hot (far) to cold (near) so that the faces point up
    P.needsUpdate = C.needsUpdate = true; this.geo.computeVertexNormals();
    const w = [], seg = (a, b) => { const [x1, y1, z1] = a, [x2, y2, z2] = b; w.push(x1, y1, z1, x2, y2, z2, x2, -.28, z2, x1, y1, z1, x2, -.28, z2, x1, -.28, z1); }, pt = (V, T) => [LX(V), this.h(V, T), LZ(T)];
    for (let i = 0; i < 40; i++) { const a = lerp(VA, VB, i / 40), b = lerp(VA, VB, (i + 1) / 40), t = lerp(TA, TB, i / 40), u = lerp(TA, TB, (i + 1) / 40); seg(pt(a, TA), pt(b, TA)); seg(pt(a, TB), pt(b, TB)); seg(pt(VA, t), pt(VA, u)); seg(pt(VB, t), pt(VB, u)); }
    this.skirt.geometry.dispose(); this.skirt.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); this.skirt.geometry.computeVertexNormals();
    const g = [], L = (f, a, b, q = 36) => { for (let i = 0; i < q; i++) { const p = f(lerp(a, b, i / q)), r = f(lerp(a, b, (i + 1) / q)); g.push(p[0], p[1] + .015, p[2], r[0], r[1] + .015, r[2]); } };
    for (let v = VA; v <= VB; v++) L(t => pt(v, t), TA, TB); for (let t = TA; t <= TB; t += 20) L(v => pt(v, t), VA, VB);
    this.grid.geometry.dispose(); this.grid.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(g, 3));
    const o = []; if (this.mk < .001 || this.mk > .999) for (let q = 1; q <= 7; q++) { const H = q * .42; let last = null; for (let i = 0; i <= 90; i++) { const V = lerp(VA, VB, i / 90), T = this.mk < .5 ? 300 * (H / 7 + .6) : 300 * Math.pow(H / 1.6 * 10 / V, .25), p = T >= TA && T <= TB ? [LX(V), H + .025, LZ(T)] : null; if (p && last) o.push(...last, ...p); last = p; } }
    this.iso.geometry.dispose(); this.iso.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(o, 3));
  }
  at(V, T, up = .2) { return new THREE.Vector3(LX(V), this.h(V, T) + up, LZ(T)); }
  reset() { this.V = V0; this.T = T0; this.guess = 262; this.flag.visible = true; this.locked = false; this.drop = false; this.walk = null; this.trails.clear(); this.marks.clear(); this.mg = 0; this.steps1 = {}; }
  tube(pts, col, r = .055) { const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .02), g = new THREE.TubeGeometry(c, pts.length * 4, r, 8), t = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: col, emissive: col, emissiveIntensity: .35, roughness: .4})); t.castShadow = true; t.userData.n = g.index.count; g.setDrawRange(0, 0); this.trails.add(t); return t; }
  go(path, col, dur, then) { // path: [[V,T],...]
    const pts = path.map(([v, t]) => this.at(v, t, .05)); this.walk = {path, t: 0, dur: calm ? .3 : dur, tube: this.tube(pts, col), then};
  }
  euler(n) { const a = [[V0, T0]], d = (V1 - V0) / n; let V = V0, T = T0; for (let i = 0; i < n; i++) { const t1 = T - 2 / 3 * T * d / V, k = Math.max(1, Math.round(60 / n)); for (let j = 1; j <= k; j++) a.push([V + d * j / k, lerp(T, t1, j / k)]); V += d; T = t1; } return a; }
  exact(f, v1 = V1) { return Array.from({length: 61}, (_, i) => { const V = lerp(V0, v1, i / 60); return [V, f(V)]; }); }
  mark(V, T, col, txt) { const o = mesh(new THREE.SphereGeometry(.1, 16, 12), new THREE.MeshBasicMaterial({color: col})); o.position.copy(this.at(V, T, .06)); this.marks.add(o); }
  bracket() { const a = this.at(15, T2, .06), b = a.clone(); b.y = this.h(15, 300) + .06; const c = this.at(10, 300, .06); const g = new THREE.BufferGeometry().setFromPoints([a, b, b, c]); const l = new THREE.LineSegments(g, new THREE.LineDashedMaterial({color: 0xFFE3A6, dashSize: .14, gapSize: .09})); l.computeLineDistances(); this.marks.add(l); this.marks.add(cast(mesh(new THREE.CylinderGeometry(.05, .05, b.y - a.y, 12), metal(0xE2A93B, .2), a.x, (a.y + b.y) / 2, a.z))); this.drop = true; }
  down(ray) { if (this.locked) return false; const h = ray.intersectObject(this.flag, true)[0] || ray.intersectObject(this.gate)[0]; if (!h) return false; this.move(ray); return true; }
  move(ray) { const p = new THREE.Plane(new THREE.Vector3(1, 0, 0), -LX(15)), q = new THREE.Vector3(); if (ray.ray.intersectPlane(p, q)) { this.guess = clamp(TA + (2.7 - q.z) / 5.4 * (TB - TA), 185, 318); this.onGuess?.(); } }
  frame(dt) {
    if (Math.abs(this.mg - this.mk) > .0005) { this.mk = Math.abs(this.mg - this.mk) < .012 ? this.mg : lerp(this.mk, this.mg, 1 - Math.exp(-dt * 5)); this.build(); }
    const w = this.walk; if (w) { w.t += dt / w.dur; const u = clamp(w.t, 0, 1), k = u * (w.path.length - 1), i = Math.min(w.path.length - 2, Math.floor(k)); this.V = lerp(w.path[i][0], w.path[i + 1][0], k - i); this.T = lerp(w.path[i][1], w.path[i + 1][1], k - i);
      if (w.tube) w.tube.geometry.setDrawRange(0, Math.floor(w.tube.userData.n * u / 48) * 48); if (u >= 1) { this.walk = null; w.then?.(); } }
    const j = this.jump; if (j) { j.t += dt / 1.1; const u = clamp(j.t, 0, 1); this.ball.scale.setScalar(Math.abs(u - .5) * 2 + .001); this.V = u < .5 ? 10 : 15; this.T = 300; if (u >= 1) { this.jump = null; this.ball.scale.setScalar(1); j.then(); } }
    this.ball.position.copy(this.at(this.V, this.T)); this.flag.position.copy(this.at(15, this.guess, 0));
    this.lB.innerHTML = m(this.T.toFixed(1) + ' K') + `<small>${m(this.V.toFixed(1) + ' L')}</small>`; this.lG.innerHTML = 'הניחוש: ' + m(Math.round(this.guess) + ' K');
  }
  hint() { return this.locked ? 'גררו את הסצנה כדי לסובב · צבטו או גללו כדי להתקרב' : 'גררו את הדגל לאורך השער הזהוב'; }
  steps() {
    const back = () => { this.V = V0; this.T = T0; };
    return [
      {t: 'מנחשים', body: `הכדור עומד ב-${m('10 L')} וב-${m('300 K')}. הוא ילך לאט, בכלי מבודד, עד השער ב-${m('15 L')}. היכן הוא יחצה אותו? גררו את הדגל.`, make: (el, done) => {
        el.insertAdjacentHTML('beforeend', `<label for="gs">הניחוש: <span id="gv"></span></label><input type="range" id="gs" min="185" max="318" value="${this.guess}"><button class="act" id="gl" style="width:100%">נועלים את הניחוש</button>`);
        const r = el.querySelector('#gs'), sh = () => { r.value = this.guess; el.querySelector('#gv').innerHTML = m(Math.round(this.guess) + ' K'); }; this.onGuess = sh; sh(); r.oninput = () => { this.guess = +r.value; sh(); };
        el.querySelector('#gl').onclick = () => { this.locked = true; setHint(); done(`הדגל נעול על ${m(Math.round(this.guess) + ' K')}.`); }; }},
      {t: 'קובעים את חוק ההליכה', q: 'הכלי מבודד והתהליך הפיך. כמה גובה מאבדים על כל ליטר של התפשטות?', ok: 1, ops: ['אפס, הולכים באותו גובה', `בדיוק ${m('p')}, הלחץ באותו רגע`, 'כמות קבועה לכל אורך הדרך'],
        why: ['זה נכון כשנכנס חום שמחזיר את האנרגיה, באיזותרמה. כאן אין מי שיחזיר.', '', 'הלחץ יורד תוך כדי התפשטות, ולכן השיפוע מתמתן בכל צעד.'], after: () => `נכון: ${m('dU = −p dV')}. הלחץ הוא השיפוע של הדרך.`},
      {t: 'הולכים', body: 'בכל צעד יורדים לפי הלחץ שבתחילת הצעד. כמה צעדים צריך?', make: (el, done) => {
        el.insertAdjacentHTML('beforeend', `<div class="row">${[[1, 'צעד אחד'], [5, '5 צעדים'], [50, '50 צעדים'], [0, 'אינסוף צעדים']].map(([n, t]) => `<button class="act" data-n="${n}" id="e${n}" ${n ? '' : 'disabled'}>${t}</button>`).join('')}</div><div class="fb" id="er" hidden></div>`);
        const out = el.querySelector('#er'), res = this.steps1, C = {1: 0xE0674A, 5: 0xF0B848, 50: 0x55D0C0, 0: 0xffffff};
        el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { if (this.walk) return; const n = +b.dataset.n, path = n ? this.euler(n) : this.exact(Tslow), end = path.at(-1)[1]; back();
          this.go(path, C[n], n === 1 ? 1.2 : 2.4, () => { this.mark(15, end, C[n]); res[n] = end; b.disabled = true; out.hidden = false; out.innerHTML = [[1, 'צעד אחד'], [5, '5 צעדים'], [50, '50 צעדים'], [0, 'אינסוף']].filter(([k]) => res[k]).map(([k, t]) => `${t}: ${m(res[k].toFixed(1) + ' K')}`).join(' · ');
            if (res[1] && res[5] && res[50]) el.querySelector('#e0').disabled = false; if (!n) { this.bracket(); done(`כשהצעדים קטנים עד אינסוף הסכום הופך לאינטגרל, והוא נותן ${m('TV<sup>2/3</sup> = const')} ואת ${m('228.9 K')}. הניחוש שלכם היה במרחק ${m(Math.abs(this.guess - T2).toFixed(0) + ' K')}.`); } }); }); }},
      {t: 'משווים להתפשטות חופשית', body: 'עכשיו פותחים מחיצה אל ריק: אין עבודה ואין חום, ולכן נשארים באותו גובה.', make: (el, done) => {
        el.insertAdjacentHTML('beforeend', `<div class="row"><button class="act" id="jmp">התפשטות חופשית</button><button class="act" id="isw">איזותרמה, לאט</button></div>`); let a = 0, b = 0; const chk = () => { if (a && b) done(`שני התהליכים נגמרו באותה נקודה, ${m('300 K')} ו-${m('15 L')}.`); };
        this.flag.visible = false; el.querySelector('#jmp').onclick = () => { if (this.walk || this.jump) return; back(); this.jump = {t: 0, then: () => { a = 1; this.mark(15, 300, 0xFFE3A6); chk(); }}; };
        el.querySelector('#isw').onclick = () => { if (this.walk || this.jump) return; back(); this.go(this.exact(() => 300), 0xB9A6F0, 2, () => { b = 1; chk(); }); }; }},
      {t: 'מסיקים', q: 'אז התפשטות חופשית היא תהליך איזותרמי?', ok: 1, ops: ['כן, הטמפרטורה זהה בהתחלה ובסוף', 'לא, באמצע אין לגז נקודה על המשטח בכלל'], why: ['בדקו מה קרה לכדור באמצע הדרך. באיזותרמה הוא הלך על הקו. ובקפיצה?', ''], after: () => 'נכון. הקצוות שווים, אבל בהתפשטות חופשית אין מסלול. הכדור נעלם מנקודה אחת והופיע באחרת.'},
      {t: 'מחליפים חומר', body: 'אותה הליכה, על נוף אחר. לגז פוטונים הגובה תלוי גם בנפח.', make: (el, done) => {
        el.insertAdjacentHTML('beforeend', `<div class="row"><button class="act" id="sph">גז פוטונים</button><button class="act" id="sid">גז אידיאלי</button></div><div class="fb" id="sm" hidden></div>`);
        const f = ph => { if (this.walk) return; this.mg = ph; this.trails.clear(); this.marks.clear(); back(); const g = ph ? v => T0 * Math.cbrt(V0 / v) : Tslow; setTimeout(() => { if (cur !== this) return; this.go(this.exact(g), ph ? 0x55D0C0 : 0xffffff, 2.4, () => { const o = el.querySelector('#sm'); if (o) { o.hidden = false; o.innerHTML = ph ? `גז פוטונים: ${m('VT<sup>3</sup> = const')}, ומגיעים ל-${m('262.1 K')}. נוף אחר, אותו חוק הליכה.` : `גז אידיאלי: ${m('228.9 K')}.`; } if (ph) done(''); }); }, 1100); };
        el.querySelector('#sph').onclick = () => f(1); el.querySelector('#sid').onclick = () => f(0); }, keep: true}
    ];
  }
}

/* ============================================================
   3. INSIDE: molecules and a piston that you pull
   ============================================================ */
const N = 300, A = 5, MS = 21.64; // 1 unit/s of the model = 21.64 m/s, so 20 units/s = 432.8 m/s = v_rms of argon at 300 K
class Inside extends Base {
  constructor() {
    super([4.5, 4.2, 11.4], [.45, .2, 0], 1.55);
    const s = this.scene, g = this.g = new THREE.Group(); g.scale.setScalar(.54); g.position.set(-4.75, -1.35, -1.35); s.add(g);
    s.add(cast(mesh(new THREE.BoxGeometry(12, .25, 5.4), matte(0x15304A, .5), .5, -1.66, 0)));
    const box = (w, x) => mesh(new THREE.BoxGeometry(w, A, A), glassMat(), x, A / 2, A / 2);
    const full = box(15.3, 7.65); full.renderOrder = 6; g.add(full);
    g.add(Object.assign(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(15.3, A, A)), new THREE.LineBasicMaterial({color: 0xCFE6FA, transparent: true, opacity: .7}))).translateX(7.65).translateY(A / 2).translateZ(A / 2));
    g.add(cast(mesh(new THREE.BoxGeometry(.35, A + .5, A + .5), matte(0xE9E2D2), -.18, A / 2, A / 2)));
    this.gm = new THREE.MeshBasicMaterial({transparent: true, opacity: .13, depthWrite: false}); this.gas = mesh(new THREE.BoxGeometry(1, A - .06, A - .06), this.gm, 5, A / 2, A / 2); g.add(this.gas);
    this.pist = new THREE.Group(); const plate = cast(mesh(new THREE.BoxGeometry(.3, A - .1, A - .1), new THREE.MeshStandardMaterial({color: 0xC4D2DD, metalness: .7, roughness: .3, transparent: true, opacity: .82}), .15, A / 2, A / 2));
    const rod = cast(mesh(new THREE.CylinderGeometry(.16, .16, 5.2, 16), metal(0xDCE5EC), 2.8, A / 2, A / 2)); rod.rotation.z = Math.PI / 2; const knob = cast(mesh(new THREE.SphereGeometry(.62, 28, 20), metal(0xE2A93B, .2), 5.7, A / 2, A / 2)); this.pist.add(plate, rod, knob); g.add(this.pist);
    this.im = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 12, 9), new THREE.MeshStandardMaterial({roughness: .35, emissive: 0xffffff, emissiveIntensity: .06}), N); this.im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); this.im.frustumCulled = false; g.add(this.im);
    this.star = mesh(new THREE.SphereGeometry(.27, 24, 18), new THREE.MeshStandardMaterial({color: 0xFFD35C, emissive: 0xFFB52E, emissiveIntensity: .9, roughness: .3})); g.add(this.star);
    this.trail = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(70 * 3), 3)), new THREE.LineBasicMaterial({color: 0xFFD98A, transparent: true, opacity: .85})); this.trail.frustumCulled = false; g.add(this.trail);
    const W = (x, y, z) => g.localToWorld(new THREE.Vector3(x, y, z));
    this.lT = this.label('pill big', () => W(this.L / 2, A + 1.3, A / 2)); this.lS = this.label('gold', () => W(this.P[0].x, this.P[0].y + .95, this.P[0].z));
    this.lV = this.label('', () => W((this.L + 15.3) / 2, .9, A), () => this.L < 13.4 && !this.pull); this.lV.innerHTML = 'ריק';
    this.lD = this.label('big gold', () => W(this.L - .6, A * .78, A / 2), () => this.flash > 0);
    for (const v of [0, 10, 15]) if (v) this.label('', () => W(v, -.75, A + .3)).innerHTML = m(v + ' L');
    this.dots = []; this.reset();
  }
  fill() {
    const G = () => Math.sqrt(-2 * Math.log(Math.random() + 1e-12)) * Math.cos(6.283185 * Math.random()), q = 20 / Math.sqrt(3); this.L = 10; this.flash = 0;
    this.P = Array.from({length: N}, () => ({x: Math.random() * 10, y: Math.random() * A, z: Math.random() * A, a: G() * q, b: G() * q, c: G() * q}));
    const st = this.P[0], v = 21 / Math.hypot(st.a, st.b, st.c); st.a *= v; st.b *= v; st.c *= v; const k = Math.sqrt((400 * N - 441) / (this.E() * N - 441)); this.P.forEach((p, i) => { if (i) { p.a *= k; p.b *= k; p.c *= k; } }); this.tr = [];
  }
  E() { let e = 0; for (const p of this.P) e += p.a * p.a + p.b * p.b + p.c * p.c; return e / N; }
  Temp() { return 300 * this.E() / 400; }
  reset() { this.fill(); this.pull = null; this.goal = null; this.dots = []; }
  rough(p, ax, sg) { const v = Math.hypot(p.a, p.b, p.c), c = Math.sqrt(Math.random()), t = Math.sqrt(1 - c * c), f = 6.283185 * Math.random(), d = [0, 0, 0]; d[ax] = sg * c; d[(ax + 1) % 3] = t * Math.cos(f); d[(ax + 2) % 3] = t * Math.sin(f); p.a = d[0] * v; p.b = d[1] * v; p.c = d[2] * v; }
  tick(dt, u) {
    const L0 = this.L; this.L = clamp(this.L + u * dt, 10, 15); const w = (this.L - L0) / dt, L = this.L;
    this.P.forEach((p, i) => { p.x += p.a * dt; p.y += p.b * dt; p.z += p.c * dt;
      if (p.x > L && p.a > w) { if (!i && Math.abs(w) > .01) { const s0 = Math.hypot(p.a, p.b, p.c), s1 = Math.hypot(2 * w - p.a, p.b, p.c); if (Math.abs(s1 - s0) * MS > 2) { this.flash = .9; this.lD.innerHTML = m((s1 > s0 ? '+' : '−') + Math.abs(Math.round((s1 - s0) * MS)) + ' m/s'); } } p.a = 2 * w - p.a; p.x = 2 * L - p.x; }
      if (p.x > L) p.x = L; if (p.x < 0) { p.x = -p.x; this.rough(p, 0, 1); }
      if (p.y < 0) { p.y = -p.y; this.rough(p, 1, 1); } else if (p.y > A) { p.y = 2 * A - p.y; this.rough(p, 1, -1); }
      if (p.z < 0) { p.z = -p.z; this.rough(p, 2, 1); } else if (p.z > A) { p.z = 2 * A - p.z; this.rough(p, 2, -1); } });
  }
  start(ms) { this.fill(); this.goal = null; const u = ms / MS; this.pull = {u, ms, fast: u < 1 ? 2 : 1, wait: 0}; }
  down(ray) { const h = ray.intersectObject(this.pist, true)[0]; if (!h) return false; this.pull = null; const p = onPlane(ray, this.camera, h.point); this.pt = h.point.clone(); this.grab = {x: p.x, L: this.L}; this.goal = this.L; return true; }
  move(ray) { const p = onPlane(ray, this.camera, this.pt); if (p) this.goal = clamp(this.grab.L + (p.x - this.grab.x) / .54 * 1.1, 10, 15); }
  up() { this.goal = null; }
  frame(dt) {
    dt = Math.min(dt, 1 / 30); const P = this.pull, f = P ? P.fast : 1, n = 3 * f;
    for (let i = 0; i < n; i++) { let u = 0; if (P && this.L < 15) u = P.u; else if (this.goal != null) u = clamp((this.goal - this.L) / (dt / n * n), -2.5, 120); this.tick(dt * f / n, u); }
    if (P && this.L >= 15) { P.wait += dt; if (P.wait > .8) { this.dots.push([P.ms, this.Temp()]); this.pull = null; this.onDot?.(); } }
    const M = new THREE.Matrix4(), c = new THREE.Color(); this.P.forEach((p, i) => { this.im.setMatrixAt(i, i ? M.makeTranslation(p.x, p.y, p.z) : M.makeScale(0, 0, 0)); heat(200 + (p.a * p.a + p.b * p.b + p.c * p.c) / 400 * 100, c); this.im.setColorAt(i, c); });
    this.im.instanceMatrix.needsUpdate = this.im.instanceColor.needsUpdate = true;
    const s = this.P[0]; this.star.position.set(s.x, s.y, s.z); this.tr.unshift([s.x, s.y, s.z]); this.tr.length = Math.min(this.tr.length, 70); const ta = this.trail.geometry.attributes.position; this.tr.forEach((q, i) => ta.setXYZ(i, ...q)); ta.needsUpdate = true; this.trail.geometry.setDrawRange(0, this.tr.length);
    this.pist.position.x = this.L; this.gas.scale.x = this.L; this.gas.position.x = this.L / 2; heat(this.Temp(), this.gm.color); this.flash -= dt;
    this.lT.innerHTML = m(Math.round(this.Temp()) + ' K') + `<small>${m(this.L.toFixed(1) + ' L')}</small>`; this.lS.innerHTML = m(Math.round(Math.hypot(s.a, s.b, s.c) * MS) + ' m/s');
  }
  hint() { return 'גררו את הידית הזהובה · גררו את הרקע כדי לסובב'; }
  chart() {
    const X = v => 40 + (Math.log10(v) - .5) / 3 * 250, Y = t => 140 - (t - 215) / 95 * 120;
    return `<svg viewBox="0 0 310 182" width="100%" role="img" aria-label="הטמפרטורה בסוף מול מהירות השליפה">
      <path d="M40 14V140H298" fill="none" stroke="currentColor" opacity=".6"/>${[[300, 'אין עבודה'], [T2, 'פואסון']].map(([t, n]) => `<path d="M40 ${Y(t)}H296" stroke="#C0553A" stroke-dasharray="5 4"/><text x="${t === 300 ? 46 : 294}" y="${Y(t) - 6}" direction="ltr" style="text-anchor:${t === 300 ? 'start' : 'end'}">${n}</text>`).join('')}
      ${[230, 300].map(t => `<text x="34" y="${Y(t) + 4}" text-anchor="start" direction="ltr" style="text-anchor:end">${t}</text>`).join('')}
      ${[10, 100, 1000].map(v => `<text x="${X(v)}" y="156" direction="ltr" style="text-anchor:middle">${v}</text>`).join('')}<text x="168" y="176" style="text-anchor:middle">מהירות השליפה, מטר לשנייה</text>
      ${this.dots.map(([v, t]) => `<circle cx="${X(v)}" cy="${Y(t)}" r="6.5" fill="#2A9D8F" stroke="#fff" stroke-width="1.5"/>`).join('')}</svg>`;
  }
  steps() {
    const G = ['נמוכה מאוד', `קצת מתחת ל-${m('300 K')}`, `בדיוק ${m('300 K')}`];
    return [
      {t: 'מנחשים', q: 'שולפים את הבוכנה מהר יותר מכל המולקולות. מה תהיה הטמפרטורה בסוף?', guess: true, ops: G, after: i => `הניחוש שלכם: ${G[i]}.`},
      {t: 'שולפים', body: 'עקבו אחרי המולקולה הזהובה, ובעיקר אחרי מה שקורה לה כשהיא פוגעת בבוכנה שמתרחקת.', make: (el, done) => {
        el.insertAdjacentHTML('beforeend', `<div class="row">${[[6.5, 'לאט'], [130, 'מהר'], [2000, 'שליפה']].map(([v, t]) => `<button class="act" data-v="${v}" id="p${Math.round(v)}">${t}<br>${m(v + ' m/s')}</button>`).join('')}</div><div id="ch"></div>`);
        const ch = el.querySelector('#ch'); ch.innerHTML = this.chart(); el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => this.start(+b.dataset.v));
        this.onDot = () => { ch.innerHTML = this.chart(); const h = v => this.dots.some(d => d[0] === v); if (h(6.5) && h(130) && h(2000) && !el.dataset.ok) { el.dataset.ok = 1; done('ככל ששולפים מהר יותר הגז מתקרר פחות. בשליפה הוא לא מתקרר בכלל.'); } }; }, keep: true},
      {t: 'מסבירים', q: 'מי האט את המולקולות?', ok: 2, ops: ['הנפח הגדול יותר', 'ההתנגשויות בדפנות הקבועות', 'הבוכנה שמתרחקת מהן'], why: ['בשליפה הנפח גדל באותה מידה, והגז לא התקרר.', 'מדופן קבועה מולקולה חוזרת באותה מהירות. עקבו אחרי הזהובה.', ''],
        after: () => 'נכון. כדור שפוגע בקיר נסוג חוזר לאט יותר, וזו העבודה. בשליפה אף מולקולה לא הספיקה לפגוע בבוכנה: זו התפשטות חופשית.'},
      num(() => { const d = this.dots.filter(x => x[0] === 6.5).at(-1); return d ? ` 300 המולקולות בשליפה האיטית נתנו ${m(Math.round(d[1]) + ' K')}. ככל ששולפים לאט יותר מתקרבים לתוצאה של הנוסחה.` : ''; })
    ];
  }
}

/* ---------- the shared calculation step, with a reply to each typical mistake ---------- */
function num(extra = () => '') {
  const bad = [[300, 'זו הטמפרטורה באיזותרמה. כאן הגז נתן עבודה, ואף אחד לא החזיר לו חום.'], [259.4, 'זו התוצאה של ״בבת אחת״. בדרך ההפיכה הלחץ משתנה לאורך הדרך.'],
    [393.1, 'היחס הפוך. הגז התפשט, ולכן הוא חייב להתקרר: הנפח הקטן במונה.'], [200, 'חסרה החזקה. היחס בין הנפחים עולה בחזקת ' + m('2/3') + '.'], [152.6, 'השתמשתם ב-' + m('γ') + ' במקום ב-' + m('γ−1') + '.']];
  return {t: 'מחשבים', body: `לגז חד אטומי ${m('γ = 5/3')}. הציבו ומצאו את הטמפרטורה בסוף.<div class="eq">T<sub>2</sub> = 300 K × (10 / 15)<sup>γ−1</sup></div>`, make: (el, done) => {
    el.insertAdjacentHTML('beforeend', `<form class="num"><label for="t2">${m('T<sub>2</sub>')} =</label><input id="t2" inputmode="decimal" autocomplete="off"><span>${m('K')}</span><button class="act" id="t2b">בדיקה</button></form><div class="fb no" hidden></div><button class="link" type="button" id="t2h">רמז</button>`);
    const fb = el.querySelector('.fb'), say = t => { fb.hidden = false; fb.innerHTML = t; }; let k = 0;
    el.querySelector('#t2h').onclick = () => say([`החזקה היא ${m('γ − 1 = 5/3 − 1 = 2/3')}.`, `${m('10/15 = 0.6667')}, ובחזקת ${m('2/3')} זה ${m('0.7631')}.`, `${m('300 × 0.7631 = 228.9')}`][Math.min(k++, 2)]);
    el.querySelector('form').onsubmit = e => { e.preventDefault(); const v = parseFloat(el.querySelector('#t2').value.replace(',', '.')); if (!isFinite(v)) return say('כתבו מספר, למשל 250.'); if (Math.abs(v - T2) < .7) return done(`נכון: ${m('228.9 K')}.` + extra());
      const b = bad.find(x => Math.abs(x[0] - v) < 1); say(b ? b[1] : v > 300 ? 'הגז התפשט ונתן עבודה. ייתכן שהוא התחמם?' : 'עוד לא. בדקו את החזקה ואת היחס בין הנפחים, או פתחו רמז.'); }; }};
}

/* ---------- step engine ---------- */
function play(scene) {
  const S = scene.steps(); let i = 0; panel.innerHTML = '';
  const els = S.map(s => { const e = document.createElement('section'); e.className = 'st next'; e.innerHTML = `<h3>${s.t}</h3><div></div>`; panel.append(e); return e; });
  const open = () => { if (i >= S.length) { const b = document.createElement('button'); b.className = 'act'; b.id = 'again'; b.textContent = 'שוב מההתחלה'; b.onclick = () => { scene.reset(); play(scene); setHint(); }; panel.append(b); return; }
    const s = S[i], e = els[i], d = e.lastElementChild; e.className = 'st now'; s.enter?.(); const box = document.createElement('div'); box.className = s.keep ? '' : 'ask'; d.append(box); if (s.body) box.insertAdjacentHTML('beforeend', `<p>${s.body}</p>`);
    let closed = false; const done = t => { if (closed) return; closed = true; e.className = 'st done'; if (t) d.insertAdjacentHTML('beforeend', `<div class="fb yes">${t}</div>`); i++; open(); if (innerWidth <= 860) els[Math.min(i, els.length - 1)].scrollIntoView({block: 'nearest', behavior: calm ? 'auto' : 'smooth'}); };
    if (s.q) { box.insertAdjacentHTML('beforeend', `<p class="q">${s.q}</p><div class="ops">${s.ops.map((o, k) => `<button type="button" data-o="${k}" id="s${i}o${k}">${o}</button>`).join('')}</div><div class="fb no" hidden></div>`); const fb = box.querySelector('.fb');
      box.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const k = +b.dataset.o; if (s.guess || k === s.ok) done(s.after(k)); else { b.classList.add('bad'); fb.hidden = false; fb.innerHTML = s.why[k]; } }); }
    s.make?.(box, done); };
  open();
}

/* ---------- tabs, pointer, loop ---------- */
const make = {lab: Lab, land: Land, in: Inside}, made = {}; let cur = null, W = 0, H = 0;
function setHint() { hint.textContent = BARE ? '' : cur.hint(); }
function show(k) {
  if (!make[k]) k = 'lab'; if (cur) cur.ctl.enabled = false; const fresh = !made[k]; cur = made[k] ||= new make[k](); cur.ctl.enabled = true; labs.replaceChildren(...cur.labels.map(l => l.el));
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.k === k)); if (!fresh) cur.reset(); if (!BARE) play(cur); setHint(); W = 0; size();
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { show(b.dataset.k); try { history.replaceState(null, '', '#' + b.dataset.k); } catch (e) {} });
function size() { const w = stage.clientWidth || 600, h = stage.clientHeight || 480; if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false); cur.resize(w, h); }
const ray = new THREE.Raycaster(), cv = renderer.domElement; let held = null;
const aim = e => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cur.camera); };
cv.addEventListener('pointerdown', e => { aim(e); if (cur.down(ray)) { held = e.pointerId; cur.ctl.enabled = false; e.stopImmediatePropagation(); try { cv.setPointerCapture(held); } catch (x) {} } }, true);
cv.addEventListener('pointermove', e => { if (held === e.pointerId) { aim(e); cur.move(ray); e.stopImmediatePropagation(); } }, true);
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (held === e.pointerId) { held = null; cur.up(); cur.ctl.enabled = true; } }, true);
const v = new THREE.Vector3(); let last = 0;
function loop(t) {
  requestAnimationFrame(loop); if (document.hidden) return; const dt = clamp((t - last) / 1000, 0, .05); last = t; size(); cur.frame(dt); cur.watch?.(); if (cur.ctl.enabled) cur.ctl.update(); renderer.render(cur.scene, cur.camera);
  for (const l of cur.labels) { const on = l.vis(); l.el.style.display = on ? '' : 'none'; if (!on) continue; v.copy(l.pos()).project(cur.camera); const hw = l.el.offsetWidth / 2 + 4, x = clamp((v.x + 1) / 2 * W, hw, Math.max(hw, W - hw)), y = clamp((1 - v.y) / 2 * H, 14, H - 14); l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
}
addEventListener('hashchange', () => show(location.hash.slice(1)));
show(BARE ? 'lab' : location.hash.slice(1) || 'lab'); $('#load').remove(); if (BARE) bare(); requestAnimationFrame(loop);
self.__demo = () => cur; // used by the automatic check

/* the lesson moves this scene: 0 start, 1 slow piston up, 2 release, 3 gauge shown, 4 work columns */
function bare() {
  const vol = $('#vol'), rel = $('#rel');
  const to = (f, now) => { const S = cur.slow; if (f === 0) cur.reset(); if (f >= 1) { cur.goal = V1; if (now && f >= 1) S.V = V1; } if (f >= 2) { if (!cur.fx) cur.fx = {t: now ? 9 : 0}; } if (f < 2) { cur.fx = null; cur.fast.V = V0; cur.fast.T = T0; cur.pinK = 0; } cur.show = f >= 3; cur.cols.forEach(c => { c.go = f >= 4; if (f < 4) c.k = 0; }); if (vol) vol.value = cur.goal; if (/stage/.test(location.search)) document.body.classList.toggle('touch', f < 3); };
  addEventListener('message', e => { if (e.source === parent && e.data && Number.isInteger(e.data.lab)) to(e.data.lab, e.data.instant); });
  if (vol) { vol.oninput = () => { cur.goal = +vol.value; }; cur.onGoal = () => { vol.value = cur.goal; }; 
    // one button, two jobs: release the right-hand piston, then put both back so it can be done again
    const again = () => { cur.goal = V0; cur.slow.V = cur.fast.V = V0; cur.slow.T = cur.fast.T = T0; cur.fx = null; cur.pour = cur.pinK = 0; vol.value = V0; };
    rel.onclick = () => cur.fx ? again() : cur.release();
    const tick = () => { const t = cur.fx ? 'להחזיר להתחלה' : 'לשחרר בבת אחת'; if (rel.textContent !== t) rel.textContent = t; requestAnimationFrame(tick); }; tick();
    if (parent !== self) addEventListener('pointerup', () => setTimeout(() => { document.activeElement?.blur?.(); parent.focus(); }, 0)); // the arrow keys stay with the lesson
  }
  parent.postMessage('lab-ready', '*');
}
