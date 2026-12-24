import type { World } from '../sim/types.ts';
import { CLAY, GLAZE, INK, OX, SLIP, look as style, Springs, WHITE, at, blob, cross, dab, ell, flash, fluff, glove, hose, inside, line, mix, pie, poly, star } from './ink.ts';
import type { P } from './ink.ts';

/**
 * One key drawing, facing left with the feet at the origin. `sq` stretches the body (volume is kept), `rot` leans it, f is the near hand
 * holding the club, b the far one, ca the club's angle (0 up, negative forward). Mouth, lid and brow act the scene.
 */
type Key = { x: number; y: number; sq: number; rot: number; hx: number; hy: number; hr: number; hs: number; fx: number; fy: number; ca: number; bx: number; by: number; lf: number; lb: number; mouth: number; grin: number; lid: number; brow: number };
const K = (o: Partial<Key> = {}): Key => ({ x: 0, y: 0, sq: 1, rot: 0, hx: 0, hy: 0, hr: 0, hs: 1, fx: 42, fy: -50, ca: 24, bx: -42, by: -46, lf: -17, lb: 15, mouth: 0.12, grin: 0.7, lid: 0.34, brow: 0, ...o });
const KEYS: Record<string, Key> = {
  idle: K(),
  raise: K({ x: 9, sq: 1.13, rot: 13, hx: 4, hr: 12, fx: 40, fy: -146, ca: 52, bx: -36, by: -112, lf: -24, lb: 22, mouth: 0.45, grin: 1, lid: 0.1, brow: -0.7 }),
  slam: K({ x: -16, sq: 0.8, rot: -24, hx: -8, hy: 6, hr: -10, fx: -62, fy: -30, ca: -113, bx: 44, by: -74, lf: -42, lb: 30, mouth: 1, grin: -0.4, lid: 0.45, brow: -1 }),
  sweepBack: K({ x: 10, sq: 0.94, rot: 14, hx: -4, hr: -8, fx: 66, fy: -58, ca: 104, bx: -52, by: -78, lf: -26, lb: 26, mouth: 0.3, grin: 1, lid: 0.5, brow: -0.8 }),
  sweep: K({ x: -14, sq: 0.95, rot: -16, hx: -4, hr: 8, fx: -64, fy: -50, ca: -98, bx: 48, by: -58, lf: -40, lb: 32, mouth: 0.95, grin: 0.4, lid: 0.3, brow: -1 }),
  crouch: K({ y: 12, sq: 0.72, rot: -8, hy: 8, hr: 8, hs: 1.08, fx: 50, fy: -36, ca: 58, bx: -44, by: -26, lf: -30, lb: 28, mouth: 0.35, grin: -1, lid: 0.55, brow: -1 }),
  stomp: K({ sq: 0.84, y: 3, hy: 6, hs: 1.05, fx: 62, fy: -92, ca: 46, bx: -62, by: -92, lf: -50, lb: 46, mouth: 1, grin: 0.2, lid: 0, brow: -1 }),
  charge: K({ x: -14, sq: 0.92, rot: -30, hx: -14, hy: 8, hr: 14, fx: 50, fy: -78, ca: 84, bx: 26, by: -56, mouth: 1, grin: -0.8, lid: 0.35, brow: -1 }),
  roar: K({ sq: 1.16, rot: 6, hy: -6, hr: 10, hs: 1.24, fx: 66, fy: -116, ca: 62, bx: -66, by: -112, lf: -34, lb: 32, mouth: 1.3, grin: -0.3, lid: 0, brow: -1 }),
  recoil: K({ x: 20, sq: 1.06, rot: 26, hx: 8, hr: 22, fx: 62, fy: -102, ca: 100, bx: -56, by: -112, lf: -34, lb: 8, mouth: 0.8, grin: -1, lid: 0, brow: 1 }),
  stagger: K({ y: 16, sq: 0.78, rot: 6, hx: -4, hy: 8, hr: -16, fx: 54, fy: -22, ca: 92, bx: -50, by: -14, lf: -44, lb: 40, mouth: 0.6, grin: -1, lid: 0.2, brow: 1 }),
  dead: K({ sq: 0.96, fx: 24, fy: -64, bx: -62, by: -104, lf: -20, lb: 14, hr: -8, mouth: 0.7, grin: -1, lid: 0, brow: 1 }),
  chainBack: K({ x: 10, sq: 0.95, rot: 14, hr: -10, fx: 46, fy: -58, ca: 34, bx: 46, by: -96, lf: -30, lb: 24, mouth: 0.4, grin: 1, lid: 0.45, brow: -0.8 }),
  chain: K({ x: -14, sq: 0.95, rot: -20, hr: 4, fx: 54, fy: -66, ca: 62, bx: -148, by: -30, lf: -44, lb: 32, mouth: 1, grin: 0.8, lid: 0.1, brow: -1 }),
};
const SKIN = ['#eda67c', '#ec9a70', '#e88362', '#e0664e'], LITE = ['#fbd3a8', '#fac79c', '#f8b48e', '#f2997c'];
const CLUB = 62;

export class Cyclops {
  s = new Springs<Key>(K()); private t = 0; private ghost = 0; private club = new Springs({ bend: 0 }); private ear = new Springs({ a: 0 }); private heat = 0; private lastCa = 24; private shown: Key = K();
  /** Club head in world units relative to the feet, facing left. */
  tip: P = [0, 0]; hand: P = [0, 0]; eye: P = [0, 0];
  reset() { this.s.set(K()); this.ghost = 0; this.heat = 0; }

  step(w: World, dt: number, beat: number) {
    const b = w.b; this.t += dt; const k: Key = { ...(b.state === 'dead' ? KEYS.dead : KEYS[b.pose] ?? KEYS.idle) }, strike = !!b.attack?.steps[b.step]?.hits || b.pose === 'recoil', wound = b.state === 'attack' && !strike && !!b.attack?.steps[b.step]?.track; this.heat += ((b.phase - 1) / 3 - this.heat) * Math.min(1, dt * 3);
    const hop = Math.cos(beat * Math.PI * 2);
    if (b.state === 'think' && b.walk && b.pose === 'idle') { const p = this.t * 8.5; k.lf = Math.cos(p) * 22 - 2; k.lb = -Math.cos(p) * 22 + 2; k.y = -Math.abs(Math.sin(p)) * 7; k.sq = 1 + 0.05 * Math.cos(p * 2); k.rot = Math.sin(p) * 5 - 4; k.fx += Math.cos(p) * 8; k.bx -= Math.cos(p) * 12; k.by -= Math.abs(Math.cos(p)) * 8; k.hr = -Math.sin(p) * 7; }
    else if (b.pose === 'idle') { k.sq += hop * 0.055; k.y += hop * -1.5; k.hr = Math.sin(beat * Math.PI) * 7; k.hy = hop * -2.5; k.rot = Math.sin(beat * Math.PI) * 2.5; k.by += hop * 5; k.fy += hop * 3; k.mouth += 0.06 * hop; }
    if (b.phase > 1 && b.pose === 'idle') { k.grin = 0.2 - (b.phase - 2) * 0.6; k.brow = -0.4 - b.phase * 0.15; k.mouth = 0.3; }
    if (b.pose === 'charge') { const p = this.t * 26; k.lf = Math.cos(p) * 30; k.lb = -Math.cos(p) * 30; k.y = -Math.abs(Math.sin(p)) * 6; k.fy += Math.sin(p) * 12; k.by += Math.cos(p) * 12; }
    if (wound) { const q = b.poseT / b.poseDur; if (q > 0.55) { k.x += Math.sin(this.t * 70) * 1.4; k.hr += Math.sin(this.t * 55) * 1.6; } k.sq += (k.sq > 1 ? 0.05 : -0.05) * q; }
    if (b.state === 'stagger') { k.hx += Math.cos(this.t * 4) * 7; k.hr += Math.sin(this.t * 4) * 13; k.rot += Math.sin(this.t * 4) * 5; }
    if (b.state === 'roar') { k.hx += Math.sin(this.t * 60) * 2; k.hs += Math.sin(this.t * 38) * 0.05; }
    if (b.state === 'dead') this.ghost += dt;
    const [hz, d] = strike ? [11.5, 0.6] : b.state === 'attack' ? [wound ? 2.7 : 3.2, 0.5] : b.state === 'roar' ? [3.4, 0.36] : [3, 0.46]; this.s.to(k, hz, d, dt);
    const ca = this.s.x.ca, vel = (ca - this.lastCa) / Math.max(dt, 1e-3); this.lastCa = ca; this.club.to({ bend: Math.max(-26, Math.min(26, vel * -0.028)) }, 5, 0.3, dt); this.ear.to({ a: Math.max(-50, Math.min(50, -this.s.v.hr * 0.12)) }, 3.4, 0.22, dt);
  }
  /** Hold each drawing for the length of a cel. */
  expose() { this.shown = { ...this.s.x }; }

  draw(w: World, look: P, red: boolean, hit: boolean) {
    const b = w.b, k = this.shown, h = Math.min(3, Math.floor(this.heat * 3)), f = this.heat * 3 - h, skin = style ? '#1f2744' : mix(SKIN[h], SKIN[Math.min(3, h + 1)], f), lite = style ? '#2f3b60' : mix(LITE[h], LITE[Math.min(3, h + 1)], f), dead = b.state === 'dead', dizzy = b.state === 'stagger';
    flash(hit ? WHITE : red ? '#ff5a3c' : null);
    const fall = dead ? Math.min(1, b.t / 0.55) ** 2 : 0, bounce = dead && b.t > 0.55 ? Math.abs(Math.sin((b.t - 0.55) * 9)) * Math.exp(-(b.t - 0.55) * 5) * 14 : 0;
    at(fall * 34, -bounce - fall * 37, fall * 88, () => {
      const R = k.rot * Math.PI / 180, base = -40 + k.y, sx = 1 / Math.sqrt(k.sq), body = (x: number, y: number): P => { const X = x * sx, Y = (y + 40) * k.sq; return [k.x + X * Math.cos(R) - Y * Math.sin(R), base + X * Math.sin(R) + Y * Math.cos(R)]; };
      const run = b.pose === 'charge' && !dead, foot = (x: number, far: boolean) => { const p = this.t * 26 + (far ? 3.1 : 0), lift = run ? Math.max(0, Math.sin(p)) * 18 : b.walk && b.state === 'think' ? Math.max(0, Math.sin(this.t * 8.5 + (far ? Math.PI : 0))) * 11 : 0; return [x, -5 - lift] as P; };
      const leg = (hip: P, x: number, far: boolean) => { const p = foot(x, far), c = far ? dim : skin; hose(hip, [p[0], p[1] - 5], 40, far ? -0.8 : 0.8, 13, c, 2.2); this.shoe(p, lift(p), c); }; const lift = (p: P) => (p[1] < -7 ? -18 : 0);
      const sF = body(27, -84), sB = body(-25, -86), hF: P = [k.fx, k.fy], hB: P = [k.bx, k.by], reach = Math.hypot(hB[0] - sB[0], hB[1] - sB[1]) > 78;
      // far side
      const dim = style ? '#0b0e1a' : mix(skin, '#8a4a40', 0.32); if (!reach) this.arm(sB, hB, dim, -0.9, 'open', b.phase > 1);
      leg(body(-13, -38), k.lb, true); leg(body(13, -38), k.lf + 4, false);
      // body: a pear
      const pear = ([[-20, -98], [0, -106], [20, -98], [31, -76], [41, -52], [30, -32], [0, -27], [-32, -32], [-43, -52], [-31, -76]] as P[]).map(([x, y]) => body(x, y)); blob(pear, skin, 2.6);
      inside(pear, () => { dab(([[-24, -78], [-4, -86], [12, -72], [12, -48], [-8, -36], [-34, -44], [-36, -62]] as P[]).map(([x, y]) => body(x, y)), lite, 0.9); dab(([[22, -100], [50, -60], [44, -20], [0, -20], [26, -44], [28, -74]] as P[]).map(([x, y]) => body(x, y)), '#a8483c', 0.22); }); blob(pear, null, 2.2);
      if (!style) line([body(-15, -50), body(-12, -47.4), body(-9.4, -50)], 1.8); if (!style) for (const [x, y] of [[-26, -84], [-22, -82], [-24, -79]]) line([body(x, y), body(x - 1.6, y + 4)], 1.4);
      const wool = [-38, -27, -15, -2, 11, 24, 36].map((x, i) => [...body(x, -37 + Math.abs(x) * -0.10 + (i % 2) * 3), 9.5] as const); fluff([...wool, ...[-28, -14, 1, 16, 28].map(x => [...body(x, -29), 8] as const)], '#f6e8c4', 2.1); for (const x of [-30, -12, 6, 25]) { const [a, c] = body(x, -33); line([[a - 3, c], [a, c - 2.6], [a + 2.6, c], [a + 0.6, c + 1.6]], 1.2, '#8a7458'); }
      // head
      const [nx, ny] = body(-5, -103); at(nx + k.hx, ny - 14 + k.hy, k.hr + k.rot * 0.35, () => (style === 3 ? this.vase(b.phase, k, look, dead || dizzy) : style ? this.mask(b.phase, k, look, dead || dizzy) : this.head(b.phase, skin, lite, k, look, dead, dizzy)), k.hs * (style ? 1.12 : 1)); this.eye = [nx + k.hx - 10, ny - 20 + k.hy];
      if (reach) this.arm(sB, hB, skin, -0.4, 'open', true);
      // club, then the near arm over it
      const a = k.ca * Math.PI / 180; this.tip = [hF[0] + Math.sin(a) * CLUB, hF[1] - Math.cos(a) * CLUB]; this.hand = hB; if (!dead) at(hF[0], hF[1], k.ca, () => this.drawClub(b.phase)); this.arm(sF, hF, skin, 0.95, 'fist', false, k.ca);
      if (b.phase > 2 && !dead && !style) { const q = (this.t * 1.7) % 1; for (const d of [-1, 1]) fluff([[nx + k.hx + d * (26 + q * 16), ny - 26 - q * 16, 3 + q * 5]], '#f4ecd8', 1.4 * (1 - q) + 0.3); }
      if (dizzy) for (let i = 0; i < 5; i++) { const q = this.t * 4.2 + i * 1.257, z = Math.sin(q); star(nx + k.hx + Math.cos(q) * 36, ny - 44 + z * 8, 5 + z * 1.2, '#ffd65a', q); }
    });
    if (dead && !style) this.spirit(b.t);
    flash(null);
  }
  private shoe([x, y]: P, rot: number, c: string) { at(x, y, rot, () => { blob([[11, -7], [3, -11], [-10, -8], [-21, -5], [-24, 1], [-18, 5], [10, 5], [14, 0]], c, 2.3); for (const q of [-19, -13.5, -8]) line([[q, 4], [q + 0.6, -0.4]], 1.4); line([[-9, -8], [-4, -2], [-3, 5]], 3.4, '#7a4630'); line([[6, -10], [7, -3], [6, 5]], 3.4, '#7a4630'); }); }
  private arm(s: P, h: P, c: string, bow: number, mode: 'fist' | 'open', cuff: boolean, ca = 0) {
    const r = hose(s, h, 70, bow, 12.5, c, 2.2, mix(c, '#fff0d0', 0.4)); if (cuff) at(h[0], h[1], r, () => { blob([[-13, -8.6], [-5, -8.6], [-5, 8.6], [-13, 8.6]], '#8fa3a4', 2); for (let i = 0; i < 3; i++) ell(-10 - i * 1.5 + Math.sin(this.t * 9 + i) * 1.5, 12 + i * 5.4, 2.8, 3.6, null, 2); });
    if (mode === 'fist') glove(h[0], h[1], ca + 178 + (ca < -40 ? 0 : 0), 1.02, 'fist', 1); else glove(h[0], h[1], r, 1.08, 'open', s[0] > h[0] ? 1 : -1);
  }
  private drawClub(phase: number) {
    const B = this.club.x.bend, q = (x: number, t: number): P => [x + B * t * t, -t * CLUB]; const o = [q(-3.6, -0.24), q(-4, 0.1), q(-6.5, 0.38), q(-13, 0.68), q(-15.5, 0.95), q(-11, 1.16), q(0, 1.22), q(11, 1.16), q(15.5, 0.95), q(13, 0.68), q(6.5, 0.38), q(4, 0.1), q(3.6, -0.24)];
    if (phase > 1) for (const [x, t, r] of [[-15, 0.8, -90], [15.5, 0.86, 90], [-10, 1.14, -30], [10, 1.14, 30]]) at(q(x, t)[0], q(x, t)[1], r, () => blob([[-3.4, 2], [0, -9], [3.4, 2]], '#e8e0cc', 1.8));
    blob(o, '#b0764a', 2.5); inside(o, () => { dab([q(-12, 0.6), q(-15, 0.95), q(-9, 1.14), q(-6, 0.95), q(-6, 0.6), q(-2.5, 0.1), q(-4.5, 0.1)], '#dba36c', 0.85); }); line([q(2, 0.55), q(4, 0.7), q(3, 0.84)], 1.5); line([q(-7, 0.72), q(-7.4, 0.86)], 1.5); const [kx, ky] = q(4.4, 0.99); ell(kx, ky, 4, 3.2, '#8a5636', 1.6); ell(kx, ky, 1.6, 1.2, null, 1.2); line([q(-6.4, 0.44), q(0, 0.41), q(6.8, 0.44)], 3.6, '#5a8a86');
  }
  /** Black-figure profile: straight brow and nose, pointed beard, and an eye-cup eye. */
  private vase(phase: number, k: Key, look: P, out: boolean) {
    const mo = Math.max(0, k.mouth - 0.15) * 9, L = Math.hypot(...look) || 1, e = this.ear.x.a * 0.2;
    at(16, 6, e, () => { for (let i = 0; i < 4; i++) blob([[-8 + i * 5, -8], [-3 + i * 5, -8], [-1 + i * 6, 12], [1 + i * 6.5, 27 - i * 2], [-3 + i * 6, 25 - i * 2], [-7 + i * 5, 10]], GLAZE, 2); }); // locks
    at(0, mo * 0.4, mo * -1.2, () => { blob([[-22, 10], [-8, 8], [10, 2], [17, 10], [8, 26], [-8, 38], [-24, 46], [-26, 34], [-27, 20]], OX, 2.2); for (const i of [0, 1, 2, 3]) line([[-18 + i * 7, 14 - i], [-21 + i * 7, 26 - i], [-24 + i * 5.4, 38 - i * 3]], 1.7); });
    if (mo > 1) { poly([[-27, 10], [-6, 6], [-8, 9 + mo], [-26, 12 + mo]], SLIP, 0); for (const x of [-22, -17, -12]) line([[x, 8], [x + 0.4, 12 + mo]], 1.6, GLAZE); }
    blob([[-24, 10], [-26, 5], [-37, 3], [-35, -3], [-27, -14], [-24, -24], [-8, -31], [12, -29], [25, -16], [26, 2], [17, 12], [2, 9], [-8, 10]], GLAZE, 2.2);
    for (let i = 0; i < 8; i++) { const a = -2.75 + i * 0.36; ell(1 + Math.cos(a) * 27, -5 + Math.sin(a) * 25.5, 4, 4, GLAZE, 1.7); } line([[-25, -17], [-8, -23], [10, -21], [25, -9]], 3.4, OX); line([[-26, -14], [-8, -20], [10, -18], [25, -6]], 1.6);
    line([[16, -4], [22, -6], [23, 1], [18, 4], [16, 1]], 1.7); line([[-33, 1], [-30, 2.4]], 1.5);
    if (out) { line([[-22, -5], [-10, -1], [4, -6]], 2.6, SLIP); return; } const s = 1 - k.lid * 0.55, ex = -9 + look[0] / L * 2, ey = -5 + look[1] / L * 1.6;
    blob([[-25, -4], [-17, -5 - 9 * s], [-7, -5 - 10 * s], [3, -5 - 6 * s], [11, -2], [2, -5 + 7 * s], [-9, -5 + 9.5 * s], [-18, -5 + 7 * s]], SLIP, 1.4); inside([[-24, -4], [-17, -5 - 9 * s], [-7, -5 - 10 * s], [3, -5 - 6 * s], [10, -2], [2, -5 + 7 * s], [-9, -5 + 9.5 * s], [-18, -5 + 7 * s]], () => { ell(ex, ey, 8.6, 8.6, GLAZE, 0); ell(ex, ey, 6, 6, phase > 2 ? '#ff5a3c' : OX, 0); ell(ex, ey, 3.2, 3.2, GLAZE, 0); }); line([[-26, -10 - 8 * s + k.brow * -3], [-10, -10 - 9 * s], [8, -9 - 5 * s]], 2.4, CLAY);
  }
  /** The sober face for the dark looks: a bone mask, one hollow eye, ram's horns. */
  private mask(phase: number, k: Key, look: P, out: boolean) {
    const e = this.ear.x.a * 0.15, mo = Math.max(0, k.mouth - 0.25), L = Math.hypot(...look) || 1, bone = '#dfe7e4', fog = style === 2;
    for (const [d, s] of [[1, 0.86], [-1, 1]] as const) at(d * 13, -18, d * 10 + e, () => blob([[-7 * d, 5], [-3 * d, -13], [9 * d, -27], [25 * d, -29], [35 * d, -17], [31 * d, -5], [29 * d, -15], [21 * d, -19], [13 * d, -14], [8 * d, 3]], '#b4c3c8', 2.2), s);
    const o: P[] = [[-25, -10], [-16, -24], [0, -28], [16, -24], [25, -10], [23, 7], [13, 20 + mo * 5], [0, 29 + mo * 9], [-14, 20 + mo * 5], [-25, 7]]; blob(o, bone, 2.4); if (!fog) dab([[10, -26], [26, -10], [24, 8], [12, 22], [3, 28], [13, 8], [15, -10]], '#b4c3c8', 0.75);
    const hot = phase > 2 ? '#ff5a3c' : '#f4f8f6', ex = -6 + look[0] / L * 3, ey = -5 + look[1] / L * 2;
    if (out) line([[-17, -4], [-6, 0], [6, -4]], 3, fog ? '#ffe9a0' : INK); else if (fog) ell(ex, ey, 7.4, 7.4 * (1 - k.lid * 0.7), phase > 2 ? '#ff5a3c' : '#ffe9a0', 0); else { ell(-6, -4, 11.5, 14.5 * (1 - k.lid * 0.45), '#0b0e1a', 0); ell(ex - 3, ey, 2.6, 2.6, hot, 0); }
    if (!fog) { line([[9, -24], [5, -17], [10, -12], [6, -7]], 1.5); if (phase > 1) line([[-20, 6], [-14, 10], [-15, 16]], 1.5); if (phase > 3) line([[14, 2], [18, 8], [13, 14]], 1.5); }
    if (mo > 0.1) { const y = 15, h = 4 + mo * 13; poly([[-14, y], [-9, y + 3], [-5, y], [0, y + 4], [5, y], [9, y + 2], [11, y - 1], [6, y + h * 0.8], [0, y + h * 0.6], [-5, y + h], [-10, y + h * 0.6]], fog ? '#ffe9a0' : '#0b0e1a', 0); }
  }
  private head(phase: number, skin: string, lite: string, k: Key, look: P, dead: boolean, dizzy: boolean) {
    const e = this.ear.x.a, mo = Math.max(0.02, k.mouth), jaw = 1 + mo * 0.24;
    at(25, 2, 20 + e, () => { blob([[-4, -6], [8, -13], [17, -13], [13, -1], [4, 7], [-4, 6]], skin, 2.3); dab([[2, -4], [9, -8], [11, -7], [7, 0], [2, 3]], '#c86a58', 0.6); ell(9, 6, 3.6, 3.6, null, 2.2); });
    at(2, -24, e * 0.9 + 6, () => { for (const [x, r] of [[-5, -24], [1, 2], [7, 28]]) at(x, 2, r + e * 0.4, () => blob([[-3, 2], [-2.4, -9], [2, -15], [3.4, -7], [3, 2]], '#4a2c30', 1.8)); });
    at(17, -20, 24, () => { blob([[-6, 4], [-4.6, -8], [2, -17], [4.4, -7], [6, 4]], '#f4e6c0', 2.1); line([[-4.8, -3], [0, -1.4], [5, -3]], 1.2); });
    const o: P[] = [[-27, -8], [-20, -23], [-1, -29], [19, -23], [28, -5], [26, 12 * jaw], [14, 22 * jaw], [-6, 25 * jaw], [-24, 19 * jaw], [-30, 6]]; blob(o, skin, 2.6);
    inside(o, () => { dab([[-34, 6], [-14, 0], [12, 4], [19, 14 * jaw], [8, 30 * jaw], [-14, 32 * jaw], [-36, 24]], lite, 0.95); dab([[20, -28], [34, -4], [30, 26], [14, 30], [22, 8]], '#a8483c', 0.2); dab([[-18, -19], [-6, -25], [4, -24], [-6, -20], [-16, -13]], '#fff0d0', 0.55); }); blob(o, null, 2.2);
    // the mouth goes behind the nose
    const g = k.grin, m: P[] = [[-25, 10 - g * 4], [-14, 9 + mo], [2, 9 + mo], [17, 8 - g * 5], [13, 12 + mo * 10 * jaw], [-2, 13 + mo * 13], [-17, 12.5 + mo * 11]];
    if (dead || dizzy || mo > 0.2) { blob(m, '#4a1a22', 2.2); inside(m, () => { dab([[-16, 12 + mo * 10], [-4, 9 + mo * 9], [10, 12 + mo * 8], [4, 30], [-14, 30]], '#d8564a'); for (const [x, s] of [[-19, 1], [6, 0.8]]) blob([[x, 6], [x + 7 * s, 6], [x + 6 * s, 14 + 2 * s], [x + 1, 14 + 2 * s]], WHITE, 1.4); if (phase > 2) for (const x of [-12, -4, 12]) blob([[x, 6], [x + 6, 6], [x + 3, 13]], WHITE, 1.3); }); }
    else { line([[-25, 9 - g * 4], [-14, 13 + g * 1.5], [2, 14 + g * 1.5], [17, 8 - g * 5]], 2.4); blob([[-13, 13], [-6, 14], [-7, 20], [-11.4, 19.6]], WHITE, 1.6); }
    line([[16, 5 - g * 5], [19.6, 7 - g * 5], [20, 11 - g * 5]], 1.8);
    if (dead || dizzy) { ell(-7, -8, 14.5, 14, WHITE, 2.4); if (dead) cross(-7, -8, 7.5, 3.4); else { const p: P[] = []; for (let i = 0; i < 22; i++) { const a = i * 0.72 - this.t * 9, r = i * 0.54; p.push([-7 + Math.cos(a) * r, -8 + Math.sin(a) * r]); } line(p, 2); } }
    else {
      const L = Math.hypot(...look) || 1; pie(-7, -8, 14.5, 14, look[0] / L, look[1] / L, phase > 3 ? 0.4 : 0.6 - 0.1 * (phase - 1) * 0.5, phase > 2 ? '#fff0c0' : WHITE, 2.4); if (phase > 1) for (const [a, c] of [[0.5, 0.2], [1.9, -0.2], [3.6, 0.2]].slice(0, phase)) line([[-7 + Math.cos(a) * 13.6, -8 + Math.sin(a) * 13], [-7 + Math.cos(a + c) * 11, -8 + Math.sin(a + c) * 10.6], [-7 + Math.cos(a) * 8.6, -8 + Math.sin(a) * 8.4]], 1.2, '#d0402c');
      const blink = this.t % 3.4 < 0.1 ? 1 : k.lid, y = -22.6 + blink * 27; if (blink > 0.04) inside([[-7, -23.4], [4.2, -18.6], [8.4, -8], [4.2, 2.6], [-7, 7], [-18.2, 2.6], [-22.4, -8], [-18.2, -18.6]], () => { blob([[-26, -30], [12, -30], [12, y - k.brow * 4], [-7, y + 2.4], [-26, y + k.brow * -1.5]], skin, 2.3); });
    }
    at(-7, -25 - Math.max(0, k.brow) * 5, k.brow * -9, () => blob([[-15, 1], [-9, -4.6], [0, -3 - k.brow * -1.5], [10, -5], [16, 0], [9, 2.6], [0, 3.4], [-9, 2.8]], '#4a2c30', 1.6));
    blob([[-21, 5], [-26, 0], [-36, 0], [-41, 7], [-37, 14], [-28, 14.6], [-21, 11]], mix(skin, '#d0503c', 0.42), 2.3); dab([[-36, 3], [-31, 1.8], [-30, 4], [-35, 6]], '#fff0d8', 0.8);
    if (phase > 3 && !dead) { line([[8, -20], [12, -17], [11, -13], [15, -10]], 1.8, '#a02c2c'); }
    if (dead) blob([[-12, 18], [-4, 18], [-6, 36], [-13, 38], [-17, 32]], '#d8564a', 2);
  }
  /** His soul leaves with a harp. */
  private spirit(t: number) {
    const q = t - 0.9; if (q < 0) return; const y = -40 - q * 42, x = 30 + Math.sin(q * 3) * 12, fl = Math.sin(q * 16) * 24;
    at(x, y, Math.sin(q * 3) * 6, () => { for (const d of [-1, 1]) at(d * 15, -4, d * (fl - 10), () => blob([[0, 5], [d * 8, -9], [d * 24, -15], [d * 27, -5], [d * 20, 0], [d * 18, 5], [d * 10, 5]], WHITE, 2)); ell(0, -36, 12, 3.6, null, 2.6); blob([[-17, -12], [0, -28], [17, -12], [19, 12], [10, 26], [3, 18], [-5, 28], [-12, 18], [-20, 24], [-20, 6]], '#fbf4dc', 2.3); ell(-4, -10, 7.4, 7.4, WHITE, 2); line([[-10, -9], [-4, -7], [2, -9]], 2); line([[-10, 4], [-3, 8], [5, 4]], 2); star(17, 8, 0.1, INK); });
  }
}
