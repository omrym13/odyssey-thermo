import {h, heat, canvas, clamp, calm} from './core.js';
/* 300 molecules behind a piston that the finger pulls out, into vacuum.
   Fixed walls return a molecule at the same speed in a random direction; the moving piston takes energy.
   One litre on the screen is one unit; the r.m.s. speed 20 units/s stands for 433 m/s (argon-like, 300 K). */
const N = 300, A = 5, MS = 21.64;
export class Pull {
  constructor(done) {
    this.done = done; this.el = h(`<div class="pull"><canvas aria-label="גז מאחורי בוכנה. גוררים את הידית ימינה."></canvas><div class="gauge"><span class="gT"></span><span class="gV"></span></div></div>`);
    this.c = this.el.firstElementChild; this.gT = this.el.querySelector('.gT'); this.gV = this.el.querySelector('.gV'); this.fill();
    const at = e => { const r = this.c.getBoundingClientRect(); return (e.clientX - r.left - this.x0) / this.k; };
    this.c.addEventListener('pointerdown', e => { if (this.busy || this.over || this.locked) return; const x = at(e); if (Math.abs(x - this.L - 1.2) > 2.6) return; this.hold = {d: x - this.L}; this.goal = this.L; try { this.c.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    this.c.addEventListener('pointermove', e => { if (this.hold) this.goal = clamp(at(e) - this.hold.d, this.L, 15); });
    for (const t of ['pointerup', 'pointercancel']) this.c.addEventListener(t, () => { this.hold = null; });
  }
  fill() { const G = () => Math.sqrt(-2 * Math.log(Math.random() + 1e-12)) * Math.cos(6.283185 * Math.random()), q = 20 / Math.sqrt(3); this.P = Array.from({length: N}, () => [Math.random() * 10, Math.random() * A, Math.random() * A, G() * q, G() * q, G() * q]); const k = Math.sqrt(400 / this.E()); this.P.forEach(p => { p[3] *= k; p[4] *= k; p[5] *= k; }); this.L = this.goal = 10; this.time = 0; this.busy = 0; this.over = false; this.auto = 0; }
  E() { let e = 0; for (const p of this.P) e += p[3] * p[3] + p[4] * p[4] + p[5] * p[5]; return e / N; }
  get T() { return 300 * this.E() / 400; }
  rough(p, ax, sg) { const v = Math.hypot(p[3], p[4], p[5]), c = Math.sqrt(Math.random()), t = Math.sqrt(1 - c * c), f = 6.283185 * Math.random(); p[3 + ax] = sg * c * v; p[3 + (ax + 1) % 3] = t * Math.cos(f) * v; p[3 + (ax + 2) % 3] = t * Math.sin(f) * v; }
  tick(dt, w) { this.L = Math.min(15, this.L + w * dt); const L = this.L; for (const p of this.P) { p[0] += p[3] * dt; p[1] += p[4] * dt; p[2] += p[5] * dt;
    if (p[0] > L && p[3] > w) { p[3] = 2 * w - p[3]; p[0] = 2 * L - p[0]; } if (p[0] > L) p[0] = L; if (p[0] < 0) { p[0] = -p[0]; this.rough(p, 0, 1); }
    for (const j of [1, 2]) if (p[j] < 0) { p[j] = -p[j]; this.rough(p, j, 1); } else if (p[j] > A) { p[j] = 2 * A - p[j]; this.rough(p, j, -1); } } }
  step(dt) { let w = 0; if (this.L < 15) w = this.auto ? this.auto / MS : clamp((this.goal - this.L) / dt, 0, 400); if (w < .02) w = 0; if (w) this.time += Math.min(dt, (15 - this.L) / w);
    const n = Math.max(3, Math.ceil(dt * 240)); for (let i = 0; i < n; i++) this.tick(dt / n, this.L < 15 ? w : 0);
    if (this.L > 14.985 && !this.busy && !this.over) { this.L = 15; this.busy = 1e-6; }
    if (this.busy) { this.busy += dt; if (this.busy > 1) { this.busy = 0; this.over = true; this.hold = null; this.done({u: 5 / Math.max(this.time, .002) * MS, T: this.T}); } } }
  draw() { const [g, w, hh] = canvas(this.c), k = this.k = (w - 16) / 19.4, x0 = this.x0 = 8, H = Math.min(hh - 16, k * 9), y0 = (hh - H) / 2, X = x => x0 + x * k;
    g.fillStyle = '#0F2E4C'; g.beginPath(); g.roundRect(x0, y0, 15 * k, H, 8); g.fill(); g.strokeStyle = '#D9A441'; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(X(15), y0 - 5); g.lineTo(X(15), y0 + H + 5); g.stroke(); g.setLineDash([]);
    g.globalAlpha = .2; g.fillStyle = heat(this.T); g.fillRect(X(0), y0, this.L * k, H); g.globalAlpha = 1;
    for (const p of this.P) { g.fillStyle = heat(200 + (p[3] * p[3] + p[4] * p[4] + p[5] * p[5]) / 4); g.beginPath(); g.arc(X(p[0]), y0 + 3 + p[1] / A * (H - 6), 2.6, 0, 7); g.fill(); }
    const px = X(this.L); g.fillStyle = '#C4D2DD'; g.fillRect(px, y0 + 1, .55 * k, H - 2); g.fillStyle = '#8FA4B5'; g.fillRect(px + .55 * k, hh / 2 - 4, 1.4 * k, 8); g.fillStyle = this.over ? '#B9B2A2' : '#D9A441'; g.beginPath(); g.arc(px + 2.3 * k, hh / 2, Math.max(15, 1.15 * k), 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
    this.gT.textContent = Math.round(this.T) + ' K'; this.gV.textContent = this.L.toFixed(1) + ' L'; }
  start() { let last = 0; const go = t => { if (last && !this.el.isConnected) return; const dt = clamp((t - last) / 1000 || 0, 0, .05); last = t; if (dt) this.step(dt); this.draw(); requestAnimationFrame(go); }; requestAnimationFrame(go); }
}
