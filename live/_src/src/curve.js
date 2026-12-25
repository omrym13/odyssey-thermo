import {CURVE} from './content.js';
export const curveT = u => { const L = Math.log10(u); for (let i = 1; i < CURVE.length; i++) if (u <= CURVE[i][0]) { const [a, x] = CURVE[i - 1], [b, y] = CURVE[i], k = Math.max(0, (L - Math.log10(a)) / (Math.log10(b) - Math.log10(a))); return x + (y - x) * k; } return 300; };
