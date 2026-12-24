import { ARENA, DT, clamp } from '../sim/types.ts';
import type { Ev, Hazard, Input, World } from '../sim/types.ts';
import { step } from '../sim/world.ts';
import { GLAZE, INK, OX, SLIP, look, setLook, WHITE, at, blob, boil, burst, cross, dab, ell, flash, fluff, hose, inside, line, pen, pie, poly, star } from './ink.ts';
import type { P } from './ink.ts';
import { Cyclops } from './cyclops.ts';
import { Hero } from './hero.ts';
import { beat, music, play, restyle } from './band.ts';

const W = 640, H = 360, GROUND = 300, CEL = 1 / 24;
const urls = import.meta.glob('./art/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const art: Record<string, HTMLImageElement> = {};
export async function loadArt() { await Promise.all(Object.entries(urls).map(async ([k, u]) => { const i = new Image(); i.src = u; await i.decode(); art[k.split('/').pop()!.replace('.webp', '')] = i; })); }

/** Short-lived drawings: puffs, stars, sweat, sparks. */
interface Bit { kind: 'puff' | 'star' | 'drop' | 'pop' | 'dash'; x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; r: number; col: string; rot: number }
interface Num { x: number; y: number; v: string; life: number; big: boolean }
interface Smear { a: P; b: P; life: number; hero: boolean }

/** The same contract as the pixel view, drawn with a pen instead of sprites. */
export class Fight {
  world: World | null = null; running = false; attract = true;
  read: () => Input = () => ({}); onEvent: (e: Ev) => void = () => {}; onFrame: () => void = () => {}; onReady: () => void = () => {};
  private cv = document.createElement('canvas'); private g = this.cv.getContext('2d', { alpha: false })!; private q = 2; private acc = 0; private clock = 0; private slow = 1; private trauma = 0; private camX = 130; private cel = 0; private drawings = 0; private late = 0; lite = false;
  private boss = new Cyclops(); private hero = new Hero(); private bits: Bit[] = []; private nums: Num[] = []; private smears: Smear[] = []; private hurtB = 0; private hurtP = 0; private glint = 9; private glintRed = false; private redT = 0; private wash: [string, number] = ['#fff', 0]; private iris = 1; private irisTo = 1; private scare = 0; private gasp = 0;

  mount() { this.size(2); document.getElementById('game')!.append(this.cv); this.onReady(); let last = performance.now(); const loop = (now: number) => { const ms = now - last; last = now; this.update(ms); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  /** Style test: 0 rubber hose, 1 dark hand-drawn, 2 silhouette. */
  setStyle(n: number) { setLook(n); document.body.dataset.look = String(n); restyle(n > 0); }
  private motes() { if (look === 3) return; const g = this.g, t = this.clock; g.setTransform(this.q, 0, 0, this.q, 0, 0); g.fillStyle = look === 1 ? '#d8f0ee' : '#ffffff'; for (let i = 0; i < 34; i++) { const z = 0.4 + (i % 7) / 7, x = ((i * 97.3 + t * (5 + i % 5) - this.camX * z) % 680 + 680) % 680 - 20, y = (i * 53.7 + Math.sin(t * 0.5 + i) * 14 - t * (3 + i % 4) + 7200) % 330; g.globalAlpha = (0.25 + 0.25 * Math.sin(t * 1.3 + i * 2)) * (look === 1 ? 1 : 0.6); g.beginPath(); g.arc(x, y, z * (look === 1 ? 1.7 : 1.3), 0, 7); g.fill(); } g.globalAlpha = 1; }
  private haze(x: number, y: number, r: number, c: string, a: number) { if (look === 3) return; const g = this.g, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }
  private size(q: number) { this.q = q; this.cv.width = W * q; this.cv.height = H * q; }
  setWorld(w: World) { this.world = w; this.acc = 0; this.slow = 1; this.trauma = 0; this.redT = 0; this.glint = 9; this.bits = []; this.nums = []; this.smears = []; this.boss.reset(); this.hero.reset(); this.iris = this.attract ? 1 : 0; this.irisTo = 1; this.scare = this.gasp = 0; }

  private update(ms: number) {
    const w = this.world; if (!w) return; const dt = Math.min(0.05, ms / 1000); this.clock += dt;
    if (!this.lite && ms < 250) { this.late = Math.max(0, this.late + (ms > 22 ? Math.min(ms, 60) : -ms * 2)); if (this.late > 1800) { this.lite = true; this.size(1); } } // slow device: a quarter of the pixels
    if (this.running) { this.acc += dt * this.slow; let n = 0; while (this.acc >= DT && n++ < 5) { this.acc -= DT; step(w, this.read()); for (const e of w.ev) this.react(e); w.ev.length = 0; } if (this.slow < 1) this.slow = Math.min(1, this.slow + dt * 0.45); }
    if (this.running || this.attract) {
      const d = this.attract ? dt : dt * this.slow; this.fx(d); const k = w.freeze > 0 ? 0 : d; if (k) { this.boss.step(w, k, beat()); this.hero.step(w, k, beat()); }
      this.cel += d; if (this.cel >= (look === 3 ? 1 / 15 : CEL)) { this.cel = 0; this.drawings++; this.boss.expose(); this.hero.expose(); }
    }
    this.draw(w); this.onFrame();
  }

  private react(e: Ev) {
    const w = this.world!, b = w.b;
    switch (e.t) {
      case 'sfx': play(e.id); if (e.id === 'roll' || e.id === 'land') this.puffs(w.p.x, -2, 4, 40, 5); if (e.id === 'boom') this.scare = 1; break;
      case 'hit': play(e.heavy ? 'heavy' : 'hit'); if (e.crit) play('crit'); this.hurtB = 0.07; this.bit('pop', e.x, e.y, 0, 0, 0, 0.2, e.heavy ? 26 : 17, e.crit ? '#ffd65a' : WHITE); for (let i = 0; i < (e.heavy ? 6 : 3); i++) this.fling('star', e.x, e.y, 190, 5, '#ffd65a'); this.nums.push({ x: e.x + (Math.random() - 0.5) * 22, y: b.y - b.def.h * 0.74, v: String(e.dmg), life: 0.75, big: e.crit || e.heavy }); break;
      case 'parry': play('parry'); this.wash = ['#fff3c4', 0.55]; this.trauma = Math.max(this.trauma, 0.35); this.bit('pop', e.x, e.y, 0, 0, 0, 0.32, 40, '#ffd65a'); for (let i = 0; i < 9; i++) this.fling('star', e.x, e.y, 260, 6, i % 2 ? WHITE : '#ffd65a'); break;
      case 'block': play('block'); this.bit('pop', e.x, e.y, 0, 0, 0, 0.16, 14, '#f0b84c'); break;
      case 'break': play('break'); this.bit('pop', e.x, e.y, 0, 0, 0, 0.3, 30, WHITE); break;
      case 'hurt': play('hurt'); this.hurtP = 0.12; this.gasp = 0.9; this.wash = ['#d8402c', 0.34]; this.bit('pop', e.x, e.y, 0, 0, 0, 0.24, 28, '#ff7a4c'); for (let i = 0; i < 5; i++) this.fling('drop', e.x, e.y - 10, 150, 4, '#bfe4e0'); break;
      case 'dodge': play('dodge'); break;
      case 'poof': this.puffs(e.x, e.y, 7, 90, 8); break;
      case 'glint': this.glint = 0; this.glintRed = e.red; if (e.red) this.redT = 0.35; play(e.red ? 'glintR' : 'glintW'); break;
      case 'shake': this.trauma = Math.min(1, this.trauma + e.v); this.scare = 1; if (e.v >= 0.3 && b.state === 'attack') { this.puffs(b.x + b.face * 100, -2, 6, 130, 9); this.puffs(b.x, -2, 3, 90, 7); } break;
      case 'phase': this.wash = ['#ff8a5a', 0.55]; music('cy', e.n); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; this.bit('dash', b.x + Math.cos(a) * 60, -80 + Math.sin(a) * 60, Math.cos(a) * 230, Math.sin(a) * 230, 0, 0.4, 16, INK, a); } break;
      case 'stagger': play('stagger'); this.wash = ['#fff3c4', 0.35]; break;
      case 'heal': play('heal'); for (let i = 0; i < 6; i++) this.bit('star', w.p.x + (Math.random() - 0.5) * 34, w.p.y - 10 - Math.random() * 30, 0, -46, 0, 0.7, 4, '#ffd65a'); break;
      case 'win': play('win'); music(null); this.slow = 0.25; this.wash = [WHITE, 0.8]; for (let i = 0; i < 14; i++) this.fling('star', b.x, -70, 300, 7, i % 2 ? '#ffd65a' : WHITE); break;
      case 'lose': play('lose'); music(null); this.slow = 0.4; this.irisTo = 0.2; break;
    }
    this.onEvent(e);
  }

  private bit(kind: Bit['kind'], x: number, y: number, vx: number, vy: number, g: number, life: number, r: number, col: string, rot = Math.random() * 6) { if (this.bits.length < 120) this.bits.push({ kind, x, y, vx, vy, g, life, max: life, r, col, rot }); }
  private fling(k: Bit['kind'], x: number, y: number, v: number, r: number, col: string) { const a = -Math.random() * Math.PI, s = v * (0.5 + Math.random() * 0.7); this.bit(k, x, y, Math.cos(a) * s, Math.sin(a) * s, 520, 0.5 + Math.random() * 0.25, r, col); }
  private puffs(x: number, y: number, n: number, v: number, r: number) { for (let i = 0; i < n; i++) this.bit('puff', x + (Math.random() - 0.5) * r * 2, y, (i / (n - 1 || 1) - 0.5) * 2 * v, -12 - Math.random() * 34, 0, 0.32 + Math.random() * 0.26, r * (0.7 + Math.random() * 0.6), '#f3e8cc'); }

  private fx(dt: number) {
    this.hurtB -= dt; this.hurtP -= dt; this.glint += dt; this.redT -= dt; this.trauma = Math.max(0, this.trauma - dt * 1.7); this.wash[1] = Math.max(0, this.wash[1] - dt * 1.7); this.scare = Math.max(0, this.scare - dt * 1.5); this.gasp -= dt;
    this.iris += clamp(this.irisTo - this.iris, -dt * (this.irisTo < this.iris ? 1.8 : 9), dt * 1.15); const b = this.world!.b; if (b.state === 'dead' && b.t > 2.7) this.irisTo = 0;
    this.bits = this.bits.filter(q => { q.life -= dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.kind === 'puff') q.vx *= 1 - dt * 4; q.rot += dt * 5; if (q.g && q.y > 0) { q.y = 0; q.vy *= -0.4; } return q.life > 0; }); this.nums = this.nums.filter(n => { n.life -= dt; n.y -= dt * 30; return n.life > 0; }); this.smears = this.smears.filter(s => (s.life -= dt) > 0);
    if (b.state === 'attack' && b.pose === 'charge' && Math.random() < dt * 22) this.puffs(b.x - b.face * 30, -2, 2, 30, 7); if (this.world!.p.state === 'run' && Math.random() < dt * 7) this.puffs(this.world!.p.x - this.world!.p.face * 8, -1, 1, 0, 3.4);
    if (b.state === 'attack' && b.phase > 2 && Math.random() < dt * 5) this.fling('drop', b.x, -110, 110, 3.6, '#bfe4e0');
  }

  // ---------------------------------------------------------------- one frame
  private draw(w: World) {
    const p = w.p, b = w.b, g = this.g, focus = this.attract ? 430 : clamp((p.x * 1.25 + b.x) / 2.25 + p.face * 14, 0, ARENA); this.camX += (clamp(focus - W / 2, 0, ARENA - W) - this.camX) * 0.09;
    const s = this.trauma ** 2 * 9, wv = this.drawings, cam = this.camX + Math.sin(this.clock * 71) * s + Math.sin(wv * 1.7) * 0.22, cy = Math.sin(this.clock * 93) * s * 0.7 + Math.sin(wv * 2.3) * 0.22; // gate weave: the film never sits quite still
    const layer = (n: string, sf: number, y = 0) => { const i = art[['', 'ink_', 'fog_', 'clay_'][look] + n]; g.setTransform(this.q / 2, 0, 0, this.q / 2, 0, 0); const sx = clamp(cam * sf * 2, 0, i.width - W * 2); g.drawImage(i, sx, 0, W * 2, i.height, 0, (y - cy) * 2, W * 2, i.height); }, plane = (sf: number, y = 0) => g.setTransform(this.q, 0, 0, this.q, -cam * sf * this.q, (y - cy) * this.q);
    pen(g, Math.floor(this.clock * 9)); boil(0.28); const eyes = (x: number, y: number): P => [p.x - x, GROUND + p.y - 24 - y];
    layer('far', 0.35); plane(0.35); if (!look) this.moon(eyes(cam * 0.65 + 408, 104)); layer('mid', 0.55); plane(0.68); if (!look) for (const [i, x] of [[0, 128], [1, 188], [2, 246]] as const) this.sheep(x, i, b.x); layer('near', 0.8); plane(0.8); if (!look) this.fire(498); layer('ground', 1, GROUND); if (look) { g.setTransform(this.q, 0, 0, this.q, 0, 0); this.haze(b.x - cam, 215, 190, look === 1 ? '#7fb6c6' : '#e8ebe8', look === 1 ? 0.3 : 0.42); this.haze(p.x - cam, 270, 90, look === 1 ? '#7fb6c6' : '#e8ebe8', look === 1 ? 0.28 : 0.35); this.motes(); }
    plane(1, GROUND); this.shadow(p.x, 14, p.y); this.shadow(b.x + (b.state === 'dead' ? -b.face * 40 * Math.min(1, b.t * 2) : 0), b.state === 'dead' ? 74 : 50, 0); for (const h of w.haz) if (h.delay > 0 && h.y < -200) this.mark(h);
    const m = b.face > 0 ? -1 : 1, red = this.redT > 0 && Math.floor(this.redT * 24) % 2 === 0; at(b.x, b.y, 0, () => this.boss.draw(w, [(p.x - b.x) * m, p.y - 24 + 105], red, this.hurtB > 0), m, 1);
    const st = b.attack?.steps[b.step], chain = b.attack?.id === 'chain', tip: P = [b.x + (chain ? this.boss.hand[0] : this.boss.tip[0]) * m, b.y + (chain ? this.boss.hand[1] : this.boss.tip[1])];
    if (st?.hits && b.t < 0.22 && b.pose !== 'charge' && b.pose !== 'stomp' && !chain) this.smears.push({ a: [b.x, -78], b: tip, life: 0.13, hero: false });
    const pm = p.face > 0 ? -1 : 1, blink = p.invuln > 0 && p.state !== 'dead' && this.hurtP <= 0 && this.drawings % 3 === 0; g.globalAlpha = blink ? 0.4 : 1; at(p.x, p.y, 0, () => this.hero.draw(w, [(b.x - p.x) * pm, -70 - p.y], this.hurtP > 0, p.state === 'block' && p.blockT <= 0.05), pm, 1); g.globalAlpha = 1;
    if ((p.state === 'attack' && p.t > 0.1 && p.t < 0.26) || (p.state === 'heavy' && p.t > 0.44 && p.t < 0.6)) { const t: P = [p.x + this.hero.tip[0] * pm, p.y + this.hero.tip[1]]; if (p.combo === 1 && p.state === 'attack') this.smears.push({ a: [p.x, p.y - 20], b: t, life: 0.1, hero: true }); else for (const y of [-6, 0, 6]) line([[t[0] - p.face * (52 + y), t[1] + y], [t[0] - p.face * 14, t[1] + y * 0.7]], 1.7); }
    this.smear(false); this.smear(true); for (const h of w.haz) if (h.delay <= 0) this.hazard(h);
    for (const q of this.bits) this.doodle(q);
    if (this.glint < 0.34) { const r = Math.sin(this.glint / 0.34 * Math.PI), at0 = st?.pose === 'crouch' ? [b.x + this.boss.eye[0] * m, this.boss.eye[1]] as P : tip; burst(clamp(at0[0], cam + 14, cam + W - 14), clamp(at0[1], -286, -8), 24 * r, 0.24, this.glintRed ? '#ff4a30' : WHITE, 2, 4, this.glint * 3); }
    g.textAlign = 'center'; if (!look) for (const n of this.nums) { g.font = `${n.big ? 27 : 19}px Ranchers`; g.globalAlpha = Math.min(1, n.life * 4); g.lineWidth = 5; g.strokeStyle = INK; g.strokeText(n.v, n.x, n.y); g.fillStyle = n.big ? '#ffd65a' : WHITE; g.fillText(n.v, n.x, n.y); } g.globalAlpha = 1;
    layer('front', look === 3 ? 0 : 1.3); g.setTransform(this.q, 0, 0, this.q, 0, 0); if (this.wash[1] > 0) { g.globalAlpha = this.wash[1]; g.fillStyle = this.wash[0]; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (!look) this.film(); if (this.iris < 0.999) { const f = this.irisTo === 0 ? b : p, r = this.iris ** 1.6 * 460; g.fillStyle = '#120c0e'; g.beginPath(); g.rect(0, 0, W, H); g.moveTo(f.x - cam + r, GROUND + f.y - 30); g.arc(f.x - cam, GROUND + f.y - 30, r, 0, 7, true); g.fill('evenodd'); }
    if (new URLSearchParams(location.search).has('boxes')) { plane(1, GROUND); g.strokeStyle = 'red'; g.lineWidth = 1; for (const h of st?.hits ?? []) g.strokeRect(b.face > 0 ? b.x + h.x : b.x - h.x - h.w, h.y, h.w, h.h); }
  }
  /** Dust, hairs and scratches. Paper grain is a CSS layer, so it costs nothing here. */
  private film() { const g = this.g, r = (i: number) => { const v = Math.sin(this.drawings * 91.7 + i * 47.3) * 9999; return v - Math.floor(v); }; g.fillStyle = '#fff6dc'; g.globalAlpha = 0.5; if (r(1) < 0.3) g.fillRect(r(2) * W, r(3) * H, 1 + r(4) * 1.4, 1 + r(5) * 1.6); g.fillStyle = INK; if (r(6) < 0.22) g.fillRect(r(7) * W, r(8) * H, 1.5, 1.2); g.globalAlpha = 0.1; if (Math.sin(this.clock * 0.7) > 0.55) g.fillRect(140 + Math.sin(this.clock * 0.31) * 120 + r(9) * 0.8, 0, 0.7, H); g.globalAlpha = 1; }
  private shadow(x: number, r: number, y: number) { const s = clamp(1 + y / 260, 0.35, 1); dab([[x - r * s, 3], [x, 0.4], [x + r * s, 3], [x, 6]], '#2a2024', 0.42); }
  /** Swing smear: the drawings between two poses fused into one crescent, always sweeping over the top. */
  private smear(hero: boolean) {
    const s = this.smears.filter(q => q.hero === hero), n = s.length; if (n < 2) return; const f = s[n - 1], c = f.a, pol = (t: P): P => { let a = Math.atan2(t[1] - c[1], t[0] - c[0]); if (a > Math.PI / 2) a -= Math.PI * 2; return [a, Math.hypot(t[0] - c[0], t[1] - c[1])]; };
    const [a0, r0] = pol(s[0].b), [a1, r1] = pol(f.b); if (Math.abs(a1 - a0) < 0.3) return; const N = 16, arc = (k: number, taper: number, from = 0) => Array.from({ length: N + 1 }, (_, i): P => { const u = from + (1 - from) * i / N, a = a0 + (a1 - a0) * u, r = (r0 + (r1 - r0) * u) * (k + (1 - k) * (1 - u) * taper); return [c[0] + Math.cos(a) * r, Math.min(2, c[1] + Math.sin(a) * r)]; });
    if (look === 3) { for (const [k, u, lw] of [[1.03, 0, 4.4], [0.93, 0.15, 2.6], [0.84, 0.35, 1.6]]) line(arc(k, 0, u), hero ? lw * 0.6 : lw, hero ? SLIP : OX); return; }
    if (look) { const g = this.g; g.fillStyle = '#f4f8f6'; g.globalAlpha = 0.85; g.beginPath(); [...arc(1.03, 0), ...arc(hero ? 0.8 : 0.74, 1).reverse()].forEach(q => g.lineTo(...q)); g.fill(); g.globalAlpha = 1; return; }
    poly([...arc(1.03, 0), ...arc(hero ? 0.7 : 0.6, 1).reverse()], hero ? '#fff6dc' : '#dba36c', 0); line(arc(1.03, 0), hero ? 1.6 : 2.4); for (const [k, u] of hero ? [[0.86, 0.3]] : [[0.9, 0.25], [0.78, 0.45], [0.66, 0.62]]) line(arc(k, 0, u), 1.6);
  }

  // ---------------------------------------------------------------- the supporting cast
  private moon(look: P) {
    const h = Math.sin(beat() * Math.PI) * 5, y = 104 + Math.cos(beat() * Math.PI * 2) * 1.6, L = Math.hypot(...look) || 1, win = this.world!.b.state === 'dead';
    at(408, y, h, () => { ell(0, 0, 33, 33, '#fbeec2', 1.8); inside([[-33, 0], [0, -33], [33, 0], [0, 33]], () => {}); dab([[12, -30], [31, -10], [28, 18], [8, 31], [20, 12], [22, -10]], '#d8b878', 0.5); ell(-19, 13, 4, 3, '#ecd49c', 0); ell(16, -19, 5, 4, '#ecd49c', 0); ell(20, 11, 4.6, 3.4, '#f0a890', 0);
      if (this.clock % 5.3 < 0.13 || win) { line([[-13, -4], [-8, -7], [-3, -4]], 1.8); line([[4, -4], [9, -7], [14, -4]], 1.8); } else { pie(-8, -5, 4.6, 7, look[0] / L, look[1] / L, 0.7, WHITE, 1.4); pie(8.4, -5, 4.6, 7, look[0] / L, look[1] / L, 0.7, WHITE, 1.4); }
      ell(0, 5, 3.4, 2.6, '#f2d08c', 1.3); if (this.gasp > 0) ell(0, 15, 4, 5, '#4a1a22', 1.5); else line([[-12, 11], [-5, 17], [5, 17], [12, 11]], 1.9); line([[-14, 9], [-10, 11.6]], 1.4); line([[14, 9], [10, 11.6]], 1.4); });
  }
  private sheep(x: number, i: number, bx: number) {
    const f = beat() + i * 0.5, hop = Math.abs(Math.sin(f * Math.PI)), jump = Math.sin(Math.min(1, this.scare) * Math.PI) * 24, y = 266 - hop * 7 - jump, sq = 1 + (0.5 - hop) * -0.16, d = bx - this.camX * 0.32 > x ? 1 : -1, fear = this.scare > 0.15;
    at(x, y, Math.sin(f * Math.PI) * 5, () => {
      for (const [a, c] of [[-12, 1], [-5, -1], [6, 1], [13, -1]]) hose([a, 10], [a + Math.sin(f * Math.PI) * 4 * c, 27 + (jump ? 0 : hop * 7)], 19, c, 3.4, '#4a3c40', 1.3); fluff([[-18, 0, 9], [-9, -9, 10], [5, -10, 11], [17, -3, 9], [14, 8, 9], [0, 10, 10], [-13, 9, 9], [0, 0, 14]], '#e2dcc0', 1.6); line([[-8, 2], [-4, -1], [-1, 2], [-4, 4]], 1.3, '#9c9478');
      at(d * 23, -9, d * Math.sin(f * Math.PI) * 8, () => { for (const e of [-1, 1]) at(e * 7, -4, e * (24 - hop * 40), () => blob([[0, -2.6], [e * 9, -3], [e * 11, 1], [e * 7, 3], [0, 2.6]], '#4a3c40', 1.4)); blob([[-7, -9], [0, -11], [7, -9], [8, 0], [5, 10], [0, 12], [-5, 10], [-8, 0]], '#5a4a4c', 1.6); fluff([[-5, -11, 4], [0, -13, 5], [5, -11, 4]], '#e2dcc0', 1.3); for (const e of [-3.4, 3.4]) pie(e, -2, 2.7, fear ? 5 : 3.8, d, 0.2, fear ? 0.4 : 0.7, '#f4ecd0', 1.1); if (fear) ell(0, 7, 2.4, 3, '#2a1216', 1); else line([[-3, 6], [0, 8], [3, 6]], 1.2); });
    }, 1 / sq, sq);
  }
  private fire(x: number) {
    const f = beat() * Math.PI, s = Math.sin(f) * 5, t = this.clock * 7, w = (i: number) => Math.sin(t + i * 2.1) * 2.6; for (const r of [-14, 14]) at(x, 300, r, () => blob([[-19, -4], [19, -4], [20, 2], [-19, 2]], '#7a4c34', 1.8));
    at(x, 298, 0, () => { blob([[-15, -3], [-17, -16], [-11 + s * 0.4, -26 + w(0)], [-8 + s, -20], [-3 + s * 1.4, -45 + w(1)], [5 + s, -27], [10 + s, -35 + w(2)], [15, -18], [14, -3], [0, 1]], '#ef7a3c', 2); blob([[-8, -4], [-9, -14], [-3 + s * 0.7, -27 + w(3)], [4 + s * 0.4, -18], [9, -12], [8, -4], [0, -1]], '#ffd65a', 0); pie(-4.6 + s * 0.3, -13, 2.4, 4, -1, 0, 0.7, WHITE, 1.2); pie(3.4 + s * 0.3, -13, 2.4, 4, -1, 0, 0.7, WHITE, 1.2); if (this.scare > 0.2) ell(-0.6, -5.6, 2.4, 2.6, INK, 0); else line([[-5, -7], [-0.6, -4.4], [4, -7]], 1.5); });
  }

  // ---------------------------------------------------------------- hazards and doodles
  private mark(h: Hazard) { const q = 1 - h.delay / h.delay0, on = this.drawings % 4 < 2; dab([[h.x - 18 * q - 5, 4], [h.x, 0.5], [h.x + 18 * q + 5, 4], [h.x, 7.5]], on ? '#e0442c' : '#5a2420', 0.85); if (q > 0.35) at(h.x, -13 - Math.abs(Math.sin(this.clock * 9)) * 4, 0, () => { blob([[-2.6, -14], [2.6, -14], [1.4, -4], [-1.4, -4]], '#ff5a3c', 1.8); ell(0, 1, 2.3, 2.3, '#ff5a3c', 1.8); }); }
  private hazard(h: Hazard) {
    const m = h.vx > 0 ? -1 : 1, t = this.clock;
    if (h.kind === 'boulder') {
      const v = Math.hypot(h.vx, h.vy), a = Math.atan2(h.vy, h.vx) * 180 / Math.PI, k = 1 + Math.min(0.26, v / 2600); for (const y of [-10, 0, 10]) at(h.x, h.y, a, () => line([[-24, y], [-42 - Math.sin(t * 40 + y) * 7, y]], 1.7)); flash(h.friendly ? '#ffe070' : null);
      at(h.x, h.y, a, () => at(0, 0, -a, () => at(0, 0, Math.sin(t * 9 + h.id) * 26, () => { blob([[-17, -3], [-13, -14], [-1, -18], [12, -14], [18, -2], [14, 11], [3, 17], [-10, 15]], '#9aa396', 2.4); dab([[-12, -4], [-8, -12], [2, -14], [-4, -8]], '#d8dcc8', 0.9); line([[8, -12], [11, -7], [9, -4]], 1.4); line([[-12, 9], [-8, 10]], 1.4); if (look) return; pie(-6, -2, 4, 5.6, 0, 1, 0.42, WHITE, 1.6); pie(4, -2, 4.4, 6, 0, 1, 0.42, WHITE, 1.6); line([[-11, -10], [-5, -8.6]], 2.2); line([[9, -11], [2, -8.6]], 2.2); ell(-1, 9, 4.6, 4, '#4a1a22', 1.7); })), k, 1 / k); flash(null);
    } else if (h.kind === 'shock' && look === 3) { const sp = (x: number, r: number): P[] => Array.from({ length: 16 }, (_, i) => { const a = Math.PI * 0.9 - i * 0.52 - t * 9, q = r * (1 - i / 19); return [x + Math.cos(a) * q, -r + Math.sin(a) * q]; }); at(h.x, 0, 0, () => { for (const [x, r] of [[13, 7], [-4, 13]]) { ell(x, -r, r + 1.5, r + 1.5, OX, 1.4); line(sp(x, r), 3.4, SLIP); } }, m, 1);
    } else if (h.kind === 'shock' && look) { const s = Math.sin(t * 30) * 2; at(h.x, 0, 0, () => { this.haze(0, -8, 26, '#f4f8f6', 0.5); blob([[-15, 2], [-17, -12 + s], [-9, -8], [-6, -25 - s], [1, -10], [7, -17 + s], [10, -5], [20, 2]], '#dfe7e4', look === 1 ? 1.8 : 0); }, m, 1);
    } else if (h.kind === 'shock') {
      const q = Math.sin(t * 18) * 1.4; at(h.x, 0, 0, () => { fluff([[14, -6, 6], [8, -11 + q, 8], [-3, -15 - q, 10], [-12, -9 + q, 8], [-14, -3, 5], [2, -5, 9]], '#f3e8cc', 2.1); line([[-11, -20 - q], [-3, -23 - q], [2, -18], [-3, -14], [-7, -17]], 1.7); pie(-10, -10 + q, 2.6, 3.8, -1, 0.3, 0.7, WHITE, 1.3); pie(-3, -10 + q, 2.8, 4, -1, 0.3, 0.7, WHITE, 1.3); line([[-14, -16], [-9, -14]], 1.9); line([[1, -16.6], [-4, -14]], 1.9); for (const y of [-20, -12, -4]) line([[24, y], [34 + q * 2, y]], 1.5); }, m, 1);
    } else { ell(h.x, h.y, h.w / 2, h.h / 2, '#ef7a3c', 2); cross(h.x, h.y, 4); }
  }
  private doodle(q: Bit) {
    const k = q.life / q.max;
    if (q.kind === 'puff') { const r = q.r * (0.5 + 0.7 * Math.sin(Math.min(1, (1 - k) * 1.6) * 1.57)) * Math.min(1, k * 2.2); if (r > 0.8 && look === 3) { const sw: P[] = Array.from({ length: 10 }, (_, i) => [q.x + Math.cos(q.rot + i * 0.6) * r * (1 - i / 12), q.y - r * 0.6 + Math.sin(q.rot + i * 0.6) * r * (1 - i / 12)]); line(sw, 1.8, GLAZE); } else if (r > 0.8 && look) this.haze(q.x, q.y - r * 0.6, r * 2, look === 1 ? '#b8d4dc' : '#f0f2f0', 0.45 * k); else if (r > 0.8) { ell(q.x, q.y - r * 0.6, r, r * 0.9, q.col, 1.6); line([[q.x - r * 0.4, q.y - r * 0.4], [q.x, q.y - r * 0.2], [q.x + r * 0.4, q.y - r * 0.6]], 1); } }
    else if (q.kind === 'star') star(q.x, q.y, q.r * Math.min(1, k * 2.4), q.col, q.rot); else if (q.kind === 'pop') { const r = q.r * (1.25 - k * 0.7); burst(q.x, q.y, r, k > 0.5 ? 0.5 : 0.62, k > 0.35 ? q.col : '#ef7a3c', 2.2, 9, q.rot); if (k < 0.7) burst(q.x, q.y, r * 0.5, 0.5, WHITE, 1.4, 7, q.rot + 0.4); }
    else if (q.kind === 'drop') at(q.x, q.y, Math.atan2(q.vy, q.vx) * 180 / Math.PI + 90, () => blob([[0, -q.r * 1.7], [q.r, q.r * 0.4], [0, q.r * 1.2], [-q.r, q.r * 0.4]], q.col, 1.4)); else line([[q.x, q.y], [q.x + Math.cos(q.rot) * q.r, q.y + Math.sin(q.rot) * q.r]], 2.4 * k);
  }
}
