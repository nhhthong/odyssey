import type { World } from '../sim/types.ts';
import { HEAVY, ROLL, SWINGS } from '../sim/world.ts';
import { CLAY, GLAZE, INK, OX, SLIP, look as style, Springs, WHITE, at, blob, cross, dab, ell, flash, glove, hose, line, pie, poly } from './ink.ts';
import type { P } from './ink.ts';

/** Figure facing left, feet at the origin. s: spear hand and angle (0 up, negative forward). d: shield hand. */
type Key = { y: number; sq: number; rot: number; hr: number; sx: number; sy: number; sr: number; dx: number; dy: number; lf: number; lb: number; mouth: number };
const K = (o: Partial<Key> = {}): Key => ({ y: 0, sq: 1, rot: 0, hr: 0, sx: 16, sy: -17, sr: 6, dx: -13, dy: -15, lf: -6, lb: 6, mouth: 0, ...o });
const ease = (k: number) => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;
const RED = '#cf4a34', GOLD = '#f0b84c', FACE = '#ffe0b4';

export class Hero {
  s = new Springs<Key>(K()); private t = 0; private crest = new Springs({ a: 0 }); private shown = K(); private cape = new Springs({ a: 12 });
  tip: P = [0, 0];
  reset() { this.s.set(K()); }
  step(w: World, dt: number, beat: number) {
    this.t += dt; const p = w.p; let k = K(), hz = 5, d = 0.5; const hop = Math.cos(beat * Math.PI * 2);
    switch (p.state) {
      case 'idle': k = K({ sq: 1 + hop * 0.07, y: hop * -0.6, hr: Math.sin(beat * Math.PI) * 6, sy: -17 + hop * 1.4 }); break;
      case 'run': { const r = this.t * 17; k = K({ rot: -13, sq: 1 + 0.08 * Math.cos(r * 2), y: -Math.abs(Math.sin(r)) * 4, lf: Math.cos(r) * 13, lb: -Math.cos(r) * 13, sx: 13 + Math.cos(r) * 5, sy: -16, sr: -52, dx: -12 - Math.cos(r) * 5, hr: Math.sin(r) * 4 }); hz = 9; break; }
      case 'air': k = p.vy < 0 ? K({ sq: 1.2, rot: -6, lf: -5, lb: 7, sx: 15, sy: -26, sr: -20, dy: -24, mouth: 0.6 }) : K({ sq: 1.08, rot: 5, lf: -9, lb: 9, sx: 18, sy: -28, sr: 14, dx: -18, dy: -28, mouth: 1 }); hz = 7; break;
      case 'attack': case 'heavy': {
        const H = p.state === 'heavy', s = H ? HEAVY : SWINGS[p.combo], wd = H ? s.w * w.mods.heavy : s.w;
        if (p.t < wd) { k = p.combo === 1 && !H ? K({ rot: 12, sq: 1.08, sx: 14, sy: -34, sr: 48, dx: -15, mouth: 0.3 }) : K({ rot: 15, sq: 0.86, sx: H ? 25 : 20, sy: -19, sr: -90, dx: -17, dy: -19, lf: -12, lb: 11, mouth: 0.3 }); if (H) k.sx += Math.sin(this.t * 80) * 1.2; hz = H ? 5 : 12; }
        else if (p.t < wd + s.a + s.r * 0.45) { k = p.combo === 1 && !H ? K({ rot: -18, sq: 0.9, sx: -28, sy: -12, sr: -112, dx: 12, lf: -16, lb: 13, mouth: 1 }) : K({ rot: -22, sq: H ? 0.84 : 0.92, sx: H ? -44 : p.combo === 2 ? -38 : -30, sy: -19, sr: -92, dx: 13, dy: -18, lf: -19, lb: 15, mouth: 1 }); hz = 14; d = 0.62; } break;
      }
      case 'block': k = K({ sq: 0.88, rot: 6, dx: -17, dy: -19, sx: 13, sy: -13, sr: 22, lf: -9, lb: 10, mouth: 0.25 }); if (p.blockT < 0.12) k.dx = -22; if (p.vx) { k.lf = Math.cos(this.t * 12) * 9; k.lb = -k.lf; } hz = 11; break;
      case 'hurt': k = K({ rot: 30, sq: 1.16, sx: 18, sy: -34, sr: 60, dx: -20, dy: -32, lf: -12, lb: 4, hr: 24, mouth: 1.2 }); hz = 9; d = 0.4; break;
      case 'broken': k = K({ rot: -12, sq: 0.78, y: 2, sx: 14, sy: -6, sr: 84, dx: -14, dy: -5, hr: -14 + Math.sin(this.t * 7) * 12, mouth: 0.8 }); break;
      case 'heal': k = K({ rot: p.t < 0.6 ? 14 : 0, sq: 1 + 0.08 * Math.sin(p.t * 22), sx: 14, dx: -10, dy: -34, hr: p.t < 0.6 ? 22 : -4, mouth: 0.4 }); hz = 6; break;
      case 'dead': k = K({ sx: 24, sy: -8, sr: 70, dx: -20, dy: -10, lf: -9, lb: 9, mouth: 0.5 }); break;
    }
    this.s.to(k, hz, d, dt); this.crest.to({ a: Math.max(-34, Math.min(46, Math.abs(p.vx) * 0.13 - this.s.v.hr * 0.05 + p.vy * -0.04)) }, 3.6, 0.24, dt); this.cape.to({ a: Math.min(76, 10 + Math.abs(p.vx) * 0.32 + (p.y < -2 ? Math.max(0, p.vy) * 0.12 : 0)) }, 2.8, 0.34, dt);
  }
  expose() { this.shown = { ...this.s.x }; if (style > 1) { this.shown.sx *= 1.35; this.shown.sr += this.s.x.sr > -20 ? 14 : 0; } }

  draw(w: World, look: P, hit: boolean, gold: boolean) {
    const p = w.p, k = this.shown; flash(hit ? WHITE : gold ? '#ffe9a0' : null);
    if (p.state === 'roll') { const q = ease(p.t / (ROLL.t * 0.92)); at(0, -15 - Math.sin(q * 3.1) * 7, -400 * q, () => { ell(0, 0, 14.5, 13, RED, 2.2); at(-2, -2, 0, () => this.head(w, look, 0.7, 0.5)); for (const a of [100, 135]) at(0, 0, a, () => blob([[9, -4], [16, -4], [20, 0], [16, 4], [9, 4]], '#8a5636', 1.8)); }); for (const y of [-26, -16, -6]) line([[20, y], [32 + Math.sin(y + this.t * 40) * 7, y]], 1.7); flash(null); return; }
    const dead = p.state === 'dead', fall = dead ? ease(p.t / 0.5) : 0;
    at(fall * 10, fall * -7, fall * 90, () => {
      const R = k.rot * Math.PI / 180, wx = 1 / Math.sqrt(k.sq), B = (x: number, y: number): P => { const X = x * wx, Y = (y + 11) * k.sq; return [X * Math.cos(R) - Y * Math.sin(R), -11 + k.y + X * Math.sin(R) + Y * Math.cos(R)]; };
      const [cx, cy] = B(4, -23), a = this.cape.x.a, wv = Math.sin(this.t * 13) * 3; at(cx, cy, -a, () => blob([[-7, -2], [5, -2], [9 + wv * 0.4, 9], [8 + wv, 21], [2, 18], [-3 + wv, 22], [-7, 17], [-8, 8]], RED, 2));
      const sB = B(-5, -21), sF = B(6, -21), dH: P = [k.dx, k.dy], sH: P = [k.sx, k.sy], lift = (o: number) => (p.state === 'run' ? Math.max(0, Math.sin(this.t * 17 + o)) * 7 : 0);
      const leg = (x: number, o: number, h: P) => { const f: P = [x, -2.6 - lift(o)]; hose(h, [f[0] + 1, f[1] - 2], 12.5, 0.7, 4.4, FACE, 1.5); at(f[0], f[1], p.state === 'run' ? Math.sin(this.t * 17 + o) * 20 : p.state === 'air' ? -20 : 0, () => blob([[5, -4], [-1, -5.6], [-8, -3.4], [-9.4, 0.4], [-5, 2.6], [5, 2.6], [6.6, 0]], '#a8623c', 1.7)); };
      leg(k.lb, Math.PI, B(3, -11)); leg(k.lf, 0, B(-3, -11));
      blob([B(-6, -25), B(6, -25), B(8, -14), B(10, -7), B(0, -5.4), B(-10, -7), B(-8, -14)], '#f3ead0', 2); line([B(-8.4, -13.6), B(0, -12.4), B(8.4, -13.6)], 2.8, '#5a8a86'); for (const x of [-5, 0, 5]) line([B(x, -10), B(x * 1.2, -7)], 1.2);
      const jug = p.state === 'heal'; hose(sB, dH, 14, -0.8, 3.8, FACE, 1.5);
      const [hx, hy] = B(-1, -28); at(hx, hy - 7, k.hr + k.rot * 0.4, () => this.head(w, look, 1, k.mouth));
      if (jug) at(dH[0] - 1, dH[1] - 2, p.t < 0.6 ? 62 : 8, () => { blob([[-3, -9], [3, -9], [2.4, -6], [6, -1], [4.6, 6], [-4.6, 6], [-6, -1], [-2.4, -6]], '#cc7844', 1.8); line([[-5, 1], [5, 1]], 1.6); }); 
      else at(dH[0] * (style === 2 ? 1.25 : 1), dH[1], 0, () => { ell(0, 0, 8.2 + (p.state === 'block' ? 2.4 : 0), 11.4 + (p.state === 'block' ? 2.6 : 0), GOLD, 2.1); ell(0, 0, 5.8, 8.4, RED, 1.3); blob([[0, -5], [1.4, -1.4], [4, 0], [1.4, 1.4], [0, 5], [-1.4, 1.4], [-4, 0], [-1.4, -1.4]], '#fff0c8', 0); });
      if (!dead) { at(sH[0], sH[1], k.sr, () => { const v = Math.max(-5, Math.min(5, this.s.v.sr * -0.006)); line([[0, 15], [v * 0.2, -8], [v, -30]], 4.6); line([[0, 14.6], [v * 0.2, -8], [v, -30]], 2.2, '#c48a50'); poly([[v, -44], [v + 4.6, -32], [v, -28], [v - 4.6, -32]], '#eef0e4', 1.9); line([[v, -41], [v, -31]], 1); }); }
      const r = hose(sF, sH, 15, 0.9, 3.8, FACE, 1.5); glove(sH[0], sH[1], dead ? r : k.sr + 180, 0.52, 'fist'); const q = k.sr * Math.PI / 180; this.tip = [sH[0] + Math.sin(q) * 42, sH[1] - Math.cos(q) * 42];
    });
    flash(null);
  }
  private head(w: World, look: P, s: number, mouth: number) {
    if (style === 3) { const c = this.crest.x.a, d = look[0] > 0 ? -1 : 1; // Corinthian helmet in profile
      at(0, 0, 0, () => { at(2, -10, c * 0.5, () => { blob([[-16, 0], [-15, -9], [-4, -16], [9, -14], [18 + c * 0.1, -4], [21 + c * 0.1, 12 + c * 0.1], [14, 10], [10, 0], [0, -6], [-9, -4]], OX, 2); for (let i = 0; i < 6; i++) line([[-11 + i * 5, -4 + Math.abs(i - 1.6) * 1.1 - 1.5], [-13 + i * 5.6, -9 + Math.abs(i - 2) * 1.6 - 2]], 1.6); });
        blob([[-12, -6], [-6, -13], [4, -13], [11, -6], [12, 5], [10, 12], [4, 11], [1, 5], [-3, 6], [-4, 14], [-10, 13], [-12, 4]], GLAZE, 2); blob([[-3, 6], [2, 6], [3, 12], [-2, 18], [-6, 16]], OX, 1.6); line([[-11, -5], [-4, -7], [2, -5]], 1.8); blob([[-10, -1.5], [-6, -4], [0, -2], [-5, 1]], SLIP, 0); if (w.p.state === 'dead') line([[-9, -1.5], [-1, -1.5]], 1.4, GLAZE); else ell(-5.6, -1.6, 1.6, 1.9, GLAZE, 0); line([[4, -10], [9, -4], [10, 4]], 1.4, CLAY); }, s * (d ? 1 : 1)); return; }
    if (style) { const L = Math.hypot(...look) || 1, c = this.crest.x.a, off = w.p.state === 'dead', q = look[0] / L * 1.2;
      at(0, 0, 0, () => { at(1, -9, c * 0.6, () => blob([[-9, 2], [-8, -8], [0, -14], [10, -13], [20 + c * 0.1, -5], [24 + c * 0.1, 8 + c * 0.1], [15, 3], [8, 0]], '#5c2f45', 1.8)); blob([[-12, -3], [-7, -12], [3, -13], [12, -6], [12, 6], [5, 13], [-5, 14], [-11, 7]], '#dfe7e4', 2); if (style === 1) dab([[5, -12], [12, -5], [11, 6], [4, 13], [7, 0]], '#b4c3c8', 0.8);
        if (off) line([[-9, 2], [2, 2]], 2, style === 2 ? '#ffe9a0' : INK); else for (const [x, r] of [[-6.4, 2.8], [2.6, 3.2]]) ell(x + q, 1, style === 2 ? 1.5 : r, style === 2 ? 1.8 : r * 1.55, style === 2 ? '#ffe9a0' : '#0b0e1a', 0); }, s); return; }
    const p = w.p, bad = p.state === 'dead', ow = p.state === 'hurt', L = Math.hypot(...look) || 1, c = this.crest.x.a;
    at(0, 0, 0, () => {
      at(1, -10, c * 0.5, () => blob([[-13, 3], [-13, -6], [-5, -14], [6, -14], [14 + c * 0.06, -6], [18 + c * 0.1, 6 + c * 0.08], [12, 7], [7, -1], [0, -4], [-7, -2]], RED, 2.1));
      for (let i = 0; i < 4; i++) at(1, -10, c * 0.5, () => line([[-8 + i * 6, -5.6 - Math.sin(i + 0.6) * 2], [-8.6 + i * 6.6, -10 - Math.sin(i + 0.6) * 2.4]], 1.2));
      ell(0, 0, 12.5, 12, FACE, 2.2); blob([[-10.6, 7.6], [-9.4, 12.4], [-4, 17], [2.6, 15.4], [8.4, 10.6], [9.6, 4], [5.6, 8.4], [0, 9.4], [-5, 8.6]], '#9a5a38', 1.8); // beard
      blob([[-13.4, -3.4], [-10, -11], [0, -14], [10, -11], [14, -2], [13.6, 7], [9.6, 11], [6.4, 6], [6.6, -2], [0, -4], [-7, -3.4]], GOLD, 2.2); dab([[-9, -8], [-2, -12], [3, -11.6], [-5, -8]], '#fff0b8', 0.9); line([[8.8, -1], [11.6, -0.4]], 1.4);
      if (bad) { cross(-7.4, 1, 2.6, 2); cross(1.4, 1, 2.6, 2); } else if (ow) { line([[-10.6, -1.6], [-6, 1], [-10.6, 3.4]], 2); line([[4.6, -1.6], [0, 1], [4.6, 3.4]], 2); }
      else if (this.t % 2.9 < 0.09 || (p.state === 'heal' && p.t < 0.6)) { line([[-10.4, 1.4], [-7.4, 2.8], [-4.8, 1.4]], 1.8); line([[-1, 1.4], [1.6, 2.8], [4.4, 1.4]], 1.8); }
      else { pie(-7.4, 0.8, 3, 4.6, look[0] / L, look[1] / L, 0.74, WHITE, 1.6); pie(1.4, 0.8, 3.5, 5, look[0] / L, look[1] / L, 0.72, WHITE, 1.6); if (['attack', 'heavy', 'block'].includes(p.state)) { line([[-12, -4.6], [-5, -2.4]], 2.2); line([[6, -5], [-1.4, -2.4]], 2.2); } }
      ell(-5, 6.4, 3.4, 2.7, '#f0a07c', 1.7); if (mouth > 0.2) ell(-3.4, 11.4 + mouth, 2.6 + mouth, 1.2 + mouth * 2, '#4a1a22', 1.4); else line([[-7, 10.4], [-3.4, 12], [0.6, 10]], 1.5, INK);
    }, s);
  }
}
