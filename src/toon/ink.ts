/** Ink-and-paint helpers. Every line is redrawn slightly off its mark a few times a second, the way hand-traced cels wobble. */
export const INK = '#1c1518', CREAM = '#fff6dc', WHITE = '#fffdf2';
export type P = readonly [number, number];
let g: CanvasRenderingContext2D, seed = 0, tint: string | null = null, n = 0, amp = 0.3;
export const pen = (c: CanvasRenderingContext2D, frame: number) => { g = c; seed = frame % 6; n = 0; g.lineJoin = g.lineCap = 'round'; };
/** Paint everything in one flat colour until reset: hit flashes and warnings. */
export const flash = (c: string | null) => { tint = c; };
export const boil = (a: number) => { amp = a; };
/** 0 rubber hose, 1 dark hand-drawn, 2 back-lit silhouette, 3 black-figure vase. */
export let look = 0; export const setLook = (n: number) => { look = n; };
const SIGNAL = new Set(['#ff4a30', '#e0442c', '#ff5a3c', '#ffe070', '#ffe9a0']), RAW = new Set(['#1f2744', '#2f3b60', '#dfe7e4', '#b4c3c8', '#5c2f45', '#f4f8f6', '#0b0e1a']), graded = new Map<string, string>();
const RAMP: [number, string][] = [[0, '#0b0e1a'], [0.4, '#1c2440'], [0.62, '#33426a'], [0.82, '#7a93ac'], [1, '#dfe7e4']];
function grade(c: string) { let o = graded.get(c); if (o) return o; if (c[0] !== '#' || c.length < 7) return c; const v = (i: number) => parseInt(c.slice(i, i + 2), 16) / 255, L = v(1) * 0.3 + v(3) * 0.59 + v(5) * 0.11; let i = 1; while (i < 4 && RAMP[i][0] < L) i++; const [a, p] = RAMP[i - 1], [b, q] = RAMP[i]; o = mix(p, q, Math.max(0, Math.min(1, (L - a) / (b - a)))); graded.set(c, o); return o; }
export const GLAZE = '#1b1311', CLAY = '#e0884a', OX = '#96301f', SLIP = '#f3dfb4';
/** Vase painters had four colours: black glaze, bare clay, purple-red and cream. */
const VASE: Record<string, string> = { '#b0764a': OX, '#dba36c': OX, '#c48a50': GLAZE, '#cf4a34': OX, '#5c2f45': OX, '#f0b84c': OX, '#1f2744': GLAZE, '#2f3b60': GLAZE, '#8a5636': GLAZE, '#5a8a86': SLIP, '#7a4630': CLAY, '#8a7458': GLAZE, '#eef0e4': GLAZE };
const vase = (c: string) => { if (Object.values(VASE).includes(c) || c === CLAY) return c; if (VASE[c]) return VASE[c]; if (c[0] !== '#' || c.length < 7) return c; const v = (i: number) => parseInt(c.slice(i, i + 2), 16); return v(1) * 0.3 + v(3) * 0.59 + v(5) * 0.11 > 205 ? SLIP : GLAZE; };
const VSIG: Record<string, string> = { '#ff5a3c': '#d0180c', '#ff4a30': '#d0180c', '#e0442c': '#d0180c' };
const col = (c: string) => (look === 3 ? VSIG[tint ?? c] ?? tint ?? vase(c) : tint ?? (!look || SIGNAL.has(c) ? c : look === 2 ? '#050607' : RAW.has(c) ? c : grade(c))), edge = () => (look === 3 ? CLAY : look === 1 ? '#080b17' : look === 2 ? tint ?? '#050607' : INK);
const j = () => { if (look) return 0; const s = Math.sin(++n * 12.9898 + seed * 78.233) * 43758.5453; return (s - Math.floor(s) - 0.5) * 2 * amp; };
export const at = (x: number, y: number, rot: number, f: () => void, sx = 1, sy = sx) => { g.save(); g.translate(x, y); g.rotate(rot * Math.PI / 180); g.scale(sx, sy); f(); g.restore(); };
/** Smooth curve through points. */
function trace(p: readonly P[], closed: boolean) {
  const q = p.map(([x, y]) => [x + j(), y + j()] as const), N = q.length, w = (i: number) => (closed ? q[(i + N) % N] : q[Math.max(0, Math.min(N - 1, i))]); g.beginPath(); g.moveTo(...q[0]);
  for (let i = 0; i < (closed ? N : N - 1); i++) { const a = w(i - 1), b = w(i), c = w(i + 1), d = w(i + 2); g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
  if (closed) g.closePath();
}
/** Fill, then ink the current path. The line swells on the lower right, like a brush. */
function cel(fill: string | null, lw: number) { if (look === 3) lw *= 0.55; if (lw && look !== 3) { g.strokeStyle = edge(); g.lineWidth = lw; g.save(); g.translate(lw * 0.22, lw * 0.28); g.stroke(); g.restore(); } if (fill) { g.fillStyle = col(fill); g.fill(); } if (lw) { g.strokeStyle = edge(); g.lineWidth = lw * 0.72; g.stroke(); } }
export const blob = (p: readonly P[], fill: string | null, lw = 2) => { trace(p, true); cel(fill, lw); };
export const line = (p: readonly P[], lw = 1.6, c = INK) => { trace(p, false); g.strokeStyle = c === INK ? edge() : col(c); g.lineWidth = look === 3 && c === INK ? lw * 0.6 : lw; g.stroke(); };
export const ell = (x: number, y: number, rx: number, ry: number, fill: string | null, lw = 2, rot = 0) => { g.beginPath(); g.ellipse(x + j(), y + j(), Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, 7); cel(fill, lw); };
/** Unlined shape, for highlights and shadows. */
export const dab = (p: readonly P[], c: string, a = 1) => { g.save(); g.globalAlpha *= a; trace(p, true); g.fillStyle = col(c); g.fill(); g.restore(); };
export const inside = (p: readonly P[], f: () => void) => { g.save(); trace(p, true); g.clip(); f(); g.restore(); };
export const poly = (p: readonly P[], fill: string | null, lw = 2) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); cel(fill, lw); };

/** A boneless limb: a tube of fixed length that bows when its ends come together and thins when pulled. */
export function hose(a: P, b: P, len: number, bow: number, w: number, fill: string, lw = 2, stripe?: string) {
  if (look === 3) lw *= 0.4; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, s = Math.sqrt(Math.max(0, len * len - d * d)) * 0.62 * bow, nx = -dy / d, ny = dx / d; w *= Math.max(0.5, Math.min(1, (len * 1.15 / d) ** 0.6));
  const c1: P = [a[0] + dx * 0.22 + nx * s + j(), a[1] + dy * 0.22 + ny * s + j()], c2: P = [a[0] + dx * 0.78 + nx * s + j(), a[1] + dy * 0.78 + ny * s + j()];
  g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...c1, ...c2, ...b); g.lineCap = 'butt'; g.strokeStyle = edge(); g.lineWidth = w + lw * 2; g.stroke(); g.lineCap = 'round'; g.strokeStyle = col(fill); g.lineWidth = w; g.stroke();
  if (stripe && !look) { g.strokeStyle = col(stripe); g.lineWidth = w * 0.24; g.save(); g.translate(-w * 0.2, -w * 0.16); g.stroke(); g.restore(); }
  return Math.atan2(b[1] - c2[1], b[0] - c2[0]) * 180 / Math.PI; // direction the tube arrives from
}
/** White glove. Drawn with the wrist at the origin and the fingers toward +x. */
export function glove(x: number, y: number, rot: number, k: number, mode: 'fist' | 'open' | 'point', up = 1) {
  if (look) { at(x, y, rot, () => { blob([[-4, -5], [4, -6.4], [9, -3], [9, 3], [4, 6.4], [-4, 5]], '#1f2744', 1.8); for (const a of mode === 'open' ? [-34, -4, 26] : [10]) at(6, 0, a, () => blob([[0, -2.6], [8, -1.8], [14, 0.6], [7, 2.4], [0, 2.6]], '#1f2744', 1.4)); }, k); return; }
  at(x, y, rot, () => {
    if (mode === 'open') { for (const [a, l] of [[-34, 11], [-4, 13], [26, 11]] as const) at(5, 0, a, () => blob([[0, -3.1], [l, -3], [l + 3, 0], [l, 3], [0, 3.1]], WHITE, 1.8)); at(1, -4 * up, -78 * up, () => blob([[0, -2.8], [7, -2.6], [9.6, 0], [7, 2.6], [0, 2.8]], WHITE, 1.8)); ell(4.5, 0, 6.6, 7, WHITE, 0); }
    else { blob([[-1, -6.4], [6, -8], [12, -5.6], [13.4, 0], [12, 5.6], [6, 8], [-1, 6.4]], WHITE, 2); for (const q of [-3, 1.6]) line([[13, q], [9.4, q + 0.3]], 1.5); blob([[1, -5 * up], [6, -8.4 * up], [10.6, -5 * up], [7.4, -1.6 * up], [3, -1.2 * up]], WHITE, 1.7); }
    for (const q of [-2.6, 0.2, 3]) line([[1.8, q * 1.1], [5.2, q]], 1.1);
    blob([[-4.6, -6.4], [-1.4, -7.4], [0.6, -5], [0.6, 5], [-1.4, 7.4], [-4.6, 6.4], [-5.6, 0]], WHITE, 1.9);
  }, k);
}
/** Pie-cut eye. The missing slice points the way it is looking. */
export function pie(x: number, y: number, rx: number, ry: number, lx: number, ly: number, pupil = 0.62, fill = WHITE, lw = 2) {
  ell(x, y, rx, ry, fill, lw); g.save(); g.beginPath(); g.ellipse(x, y, rx * 0.97, ry * 0.97, 0, 0, 7); g.clip(); const px = x + lx * rx * 0.36, py = y + ly * ry * 0.34, a = Math.atan2(ly, lx || -0.01) - 0.2; g.beginPath(); g.moveTo(px, py); g.ellipse(px, py, rx * pupil, ry * pupil, 0, a + 0.42, a - 0.42 + Math.PI * 2); g.closePath(); g.fillStyle = INK; g.fill(); g.restore();
}
export const cross = (x: number, y: number, r: number, lw = 2.6) => { line([[x - r, y - r], [x + r, y + r]], lw); line([[x + r, y - r], [x - r, y + r]], lw); };
/** Impact star with uneven points. */
export function burst(x: number, y: number, r: number, k: number, fill: string, lw = 2, pts = 9, rot = 0) { const p: P[] = []; if (look) { const sig = SIGNAL.has(fill); if (!sig) fill = '#f4f8f6'; k *= 0.5; lw = 0; if (look === 3) { g.fillStyle = GLAZE; g.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = rot + i * Math.PI / pts, q = (i % 2 ? r * k * 1.5 : r * 1.35); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); fill = sig ? '#ff3a1c' : SLIP; } } for (let i = 0; i < pts * 2; i++) { const a = rot + i * Math.PI / pts, q = i % 2 ? r * k : r * (0.8 + 0.35 * Math.abs(Math.sin(i * 2.7 + rot))); p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } if (look) { g.fillStyle = fill; g.beginPath(); p.forEach(([a, c]) => g.lineTo(a, c)); g.fill(); } else poly(p, fill, lw); }
export function star(x: number, y: number, r: number, fill: string, rot = 0, lw = 1.6) { if (look) { g.fillStyle = '#f4f8f6'; g.beginPath(); g.arc(x, y, r * 0.42, 0, 7); g.fill(); return; } const p: P[] = []; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(p, fill, lw); }
/** Row of curls that reads as wool, foam or smoke. */
export function fluff(cs: readonly (readonly [number, number, number])[], fill: string, lw = 2) { for (const [x, y, r] of cs) { g.beginPath(); g.arc(x + j(), y + j(), r, 0, 7); g.strokeStyle = edge(); g.lineWidth = look === 3 ? lw : lw * 2; g.stroke(); } for (const [x, y, r] of cs) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col(fill); g.fill(); } }
export const mix = (a: string, b: string, k: number) => { const f = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map(i => Math.round(f(a, i) + (f(b, i) - f(a, i)) * k).toString(16).padStart(2, '0')).join(''); };

/** A set of springs. Low damping gives the overshoot and settle that sells weight. */
export class Springs<T extends Record<string, number>> {
  v: Record<string, number> = {}; x: T;
  constructor(x: T) { this.x = { ...x }; for (const k in x) this.v[k] = 0; }
  to(t: T, hz: number, damp: number, dt: number) { const w = 6.283 * hz, n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (const k in t) for (let i = 0; i < n; i++) { this.v[k] += (w * w * (t[k] - this.x[k]) - 2 * damp * w * this.v[k]) * h; (this.x as Record<string, number>)[k] += this.v[k] * h; } }
  set(t: T) { this.x = { ...t }; for (const k in t) this.v[k] = 0; }
}
