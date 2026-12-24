import Phaser from 'phaser';
import { ARENA, DT, clamp } from '../sim/types.ts';
import type { Ev, Hazard, Input, World } from '../sim/types.ts';
import { HEAVY, ROLL, SWINGS, hazBox, isColumn, step } from '../sim/world.ts';
import { PROPS, pivot, registerArt } from './art.ts';
import { lerpPose, poseFor, rigOf } from './pose.ts';
import type { Pose } from './pose.ts';
import { music, play } from './audio.ts';

export const GROUND = 300; const W = 640, H = 360, RAD = Math.PI / 180;
/** Art holds two pixels per world unit, so sprites are drawn at half size under a 2x camera and snap to half units. */
export const PX = 2; const K = 1 / PX, snap = (v: number) => Math.round(v * PX) / PX;
/** Backdrop layers: texture suffix, parallax, depth. `sway` drifts on its own; `front` passes before the fighters. */
const LAYERS: [string, number, number][] = [['far', 0.35, 0], ['sway', 0.45, 0.3], ['mid', 0.55, 0.6], ['near', 0.8, 1], ['ground', 1, 2], ['front', 1.3, 46]];
const FRAMES_OF: Record<string, number> = { soul: 6, flame: 6, ghost: 6, shock: 3, spout: 6, wave: 4, bolt: 3 };
/** Hazards that cast light: colour, size, height above the sprite's origin. */
const LIGHT: Record<string, [number, number, number]> = { soul: [0x3ce6d8, 0.9, 0], flame: [0xff7a2a, 1.3, 0], ghost: [0x3ce6d8, 1.7, 0], bolt: [0x3a8ae0, 1.7, 20], crescent: [0x3ce6d8, 1.4, 0], trident: [0x3ce6f0, 1.2, 0], hammer: [0x5ac8ff, 1.2, 0] };
type Img = Phaser.GameObjects.Image;
interface Bit { img: Img; vx: number; vy: number; g: number; life: number; max: number; spin: number }
interface Seg { ax: number; ay: number; bx: number; by: number; life: number }
/** Whole-figure transform: feet position, facing, spin around a pivot, squash. */
interface Root { x: number; y: number; face: number; rot: number; py: number; sx: number; sy: number }
const ease = (k: number) => 1 - (1 - clamp(k, 0, 1)) ** 3;
const HAZ_FRAME: Record<string, string> = { shock: 'x_shock', wave: 'x_wave', spout: 'x_spout', bolt: 'x_bolt', sand: 'x_sand', boulder: 'x_boulder', soul: 'x_soul', bubble: 'x_bubble', spear: 'sp_weapon', hammer: 'th_weapon_r', trident: 'po_weapon_r', flame: 'x_flame', crescent: 'x_crescent', ghost: 'x_ghost' };
const HAZ_COL: Record<string, number> = { sand: 0xffd070, bolt: 0x9ff4ff, spout: 0x6cc8d8, boulder: 0xff7a4a, spear: 0xff5a3a, trident: 0x3ce6f0, ghost: 0x4ff0e0 };
/** Draw order, far to near. */
const ORDER = ['cape', 'armB', 'foreB', 'shield', 'legs', 'thighB', 'shinB', 'thighF', 'shinF', 'torso', 'head', 'weapon', 'armF', 'foreF'];
const AURA: Record<string, number[]> = { sp: [0xffb04a, 0xff601e], cy: [0xffa07a, 0xdc2828], an: [0xe6fffa, 0x28dcd2], th: [0xffffff, 0x5ac8ff], po: [0xebffff, 0x3ce6f0] };

export class Fight extends Phaser.Scene {
  world: World | null = null; running = false; attract = true;
  read: () => Input = () => ({}); onEvent: (e: Ev) => void = () => {}; onFrame: () => void = () => {}; onReady: () => void = () => {};
  private acc = 0; private clock = 0; private slow = 1; private trauma = 0; private camX = 130; private flashB = 0; private flashP = 0; private flashCol = 0xffffff; private glint = 9; private glintRed = false; private redT = 0;
  private bg: Img[] = []; private props: { img: Img; f: string; n: number; r: number; glow?: Img }[] = []; private sway: Img | null = null; private aura!: Img; private lit = new Map<number, Img>(); private strips: { img: Img; f: string; n: number; t: number; fps: number }[] = []; private hero: Record<string, Img> = {}; private boss: Record<string, Img> = {}; private bossId = '';
  private haz = new Map<number, Img>(); private bits: Bit[] = []; private segs: Seg[] = []; private from!: Pose; private cur!: Pose; private poseKey = '';
  private under!: Phaser.GameObjects.Graphics; private over!: Phaser.GameObjects.Graphics; private star!: Img; private veil!: Phaser.GameObjects.Rectangle; private nums: { t: Phaser.GameObjects.Text; life: number }[] = []; private weather = 0;
  constructor() { super('fight'); }

  create() {
    registerArt(this.textures); this.cameras.main.setOrigin(0, 0).setZoom(PX);
    this.under = this.add.graphics().setDepth(5); this.over = this.add.graphics().setDepth(40);
    this.star = this.part('x_glint', 45).setVisible(false); this.aura = this.glow(0, 0, 0xffffff, 9).setVisible(false); this.veil = this.add.rectangle(0, 0, W, H, 0xffffff, 0).setOrigin(0).setScrollFactor(0).setDepth(60);
    ['h_cape', 'h_plume', 'h_legL', 'h_legR', 'h_body', 'h_shield', 'h_spear', 'h_hand'].forEach((n, i) => { this.hero[n] = this.part(n === 'h_cape' || n === 'h_plume' ? n + 0 : n, 30 + i); });
    this.onReady();
  }
  private part(n: string, depth: number): Img { const [px, py] = pivot(n); return this.add.image(0, 0, 'parts', n).setOrigin(px, py).setDepth(depth).setScale(K); }
  private glow(x: number, y: number, col: number, depth: number): Img { return this.part('x_glow', depth).setPosition(x, y).setTint(col).setBlendMode(Phaser.BlendModes.ADD); }

  setWorld(w: World) {
    this.world = w; this.acc = 0; this.slow = 1; this.trauma = 0; this.redT = 0; this.glint = 9; this.poseKey = ''; this.segs = [];
    for (const i of this.haz.values()) i.destroy(); this.haz.clear(); for (const i of this.lit.values()) i.destroy(); this.lit.clear(); for (const a of this.strips) a.img.destroy(); this.strips = []; for (const b of this.bits) b.img.destroy(); this.bits = []; for (const n of this.nums) n.t.destroy(); this.nums = [];
    const id = w.b.def.id; this.cur = this.from = poseFor(id, 'idle');
    if (this.bossId !== id) {
      this.bossId = id; Object.values(this.boss).forEach(i => i.destroy()); this.boss = {}; this.bg.forEach(i => i.destroy());
      for (const q of this.props) { q.img.destroy(); q.glow?.destroy(); }
      this.bg = []; this.sway = null;
      for (const [n, sf, d] of LAYERS) { if (!this.textures.exists(`${id}_${n}`)) continue; const i = this.add.image(0, n === 'ground' ? GROUND : 0, `${id}_${n}`).setOrigin(0).setScale(K).setScrollFactor(sf, 1).setDepth(d); this.bg.push(i); if (n === 'sway') this.sway = i; }
      this.props = (PROPS[id] ?? []).map(q => ({ img: this.part(q.n > 1 ? q.f + 0 : q.f, q.d).setPosition(q.x, q.y).setScrollFactor(q.s, 1), f: q.f, n: q.n, r: q.r ?? 0, glow: q.glow ? this.glow(q.x, q.y - 14, parseInt(q.glow, 16), q.d + 0.1).setScrollFactor(q.s, 1) : undefined }));
      ORDER.forEach((n, i) => { const f = `${id}_${n}` + (n === 'cape' || n === 'legs' ? '0' : ''); if (this.textures.getFrame('parts', f)?.name === f) this.boss[n] = this.part(f, 10 + i); });
    }
  }

  private late = 0; private lite = false;
  /** Slow devices: after about two seconds below 45 fps, render a quarter of the pixels rather than let the fight run in slow motion. */
  private pace(ms: number) {
    if (this.lite || ms > 250) return; this.late = Math.max(0, this.late + (ms > 22 ? Math.min(ms, 60) : -ms * 2)); if (this.late < 1800) return;
    this.lite = true; this.scale.resize(W, H); this.cameras.main.setZoom(1);
  }

  override update(_t: number, ms: number) {
    const w = this.world; if (!w) return; const dt = Math.min(0.05, ms / 1000); this.clock += dt; this.pace(ms);
    if (this.running) {
      this.acc += dt * this.slow; let n = 0;
      while (this.acc >= DT && n++ < 5) { this.acc -= DT; step(w, this.read()); for (const e of w.ev) this.react(e); w.ev.length = 0; }
      if (this.slow < 1) this.slow = Math.min(1, this.slow + dt * 0.45);
    }
    if (this.running || this.attract) this.fx(this.attract ? dt : dt * this.slow);
    this.draw(w); this.onFrame();
  }

  private react(e: Ev) {
    const w = this.world!, b = w.b;
    switch (e.t) {
      case 'sfx': play(e.id); break;
      case 'hit': play(e.heavy ? 'heavy' : 'hit'); if (e.crit) play('crit'); this.flashB = 0.08; this.burst(e.x, e.y, e.heavy ? 16 : 8, [0xfff2c0, 0xfcc758, 0xe8603a], 190); this.anim('x_hit', e.x, e.y, 5, 26, e.heavy || e.crit ? 1.5 : 1, 43, true); this.number(e.x, b.y - b.def.h * 0.72, e.dmg, e.crit); break;
      case 'parry': play('parry'); this.burst(e.x, e.y, 22, [0xffffff, 0xfff2c0, 0xfcc758], 280); this.anim('x_hit', e.x, e.y, 5, 20, 2, 43, true); this.flash(0xfff6d8, 0.3); this.trauma = Math.max(this.trauma, 0.35); break;
      case 'block': play('block'); this.burst(e.x, e.y, 7, [0xffffff, 0xfcc758], 140); this.anim('x_hit', e.x, e.y, 5, 30, 0.7, 43, true); break;
      case 'break': play('break'); this.flash(0xffffff, 0.2); break;
      case 'hurt': play('hurt'); this.flashP = 0.12; this.burst(e.x, e.y, 12, [0xcc3621, 0x821a16], 170); this.flash(0xa01010, 0.28); break;
      case 'dodge': play('dodge'); if (w.p.y > -4) this.anim('x_dust', w.p.x, 0, 5, 14, 0.8, 29); break;
      case 'poof': this.burst(e.x, e.y, 14, [0xe0d4b8, 0x9a8c78, 0x5a5260], 120); break;
      case 'glint': this.glint = 0; this.glintRed = e.red; if (e.red) this.redT = 0.35; play(e.red ? 'glintR' : 'glintW'); break;
      case 'shake': this.trauma = Math.min(1, this.trauma + e.v); if (e.v >= 0.3 && b.y > -8) { this.anim('x_dust', b.x + b.face * b.def.w * 0.7, 0, 5, 11, 1.5, 27); this.anim('x_dust', b.x - b.face * b.def.w * 0.3, 0, 5, 9, 1.2, 9); } break;
      case 'phase': this.flash(AURA[b.def.id][0], 0.45); music(b.def.id, e.n); for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; this.bit(b.x, -b.def.h * 0.5, Math.cos(a) * 260, Math.sin(a) * 200, 0, 0.55, AURA[b.def.id][i % 2], 1.6); } break;
      case 'stagger': play('stagger'); this.flash(0xfff2c0, 0.25); break;
      case 'heal': play('heal'); for (let i = 0; i < 12; i++) this.bit(w.p.x + (Math.random() - 0.5) * 30, w.p.y - Math.random() * 40, 0, -50 - Math.random() * 40, 0, 0.7, i % 2 ? 0xfcc758 : 0x9fe08a); break;
      case 'win': play('win'); this.slow = 0.18; this.flash(0xffffff, 0.8); for (let i = 0; i < 60; i++) this.bit(b.x + (Math.random() - 0.5) * b.def.w, -Math.random() * b.def.h, (Math.random() - 0.5) * 160, -60 - Math.random() * 190, 260, 1.4, [0xfcc758, 0xffffff, 0xe8603a][i % 3]); music(null); break;
      case 'lose': play('lose'); this.slow = 0.3; music(null); break;
    }
    this.onEvent(e);
  }

  // ---------------------------------------------------------------- effects
  private flash(c: number, a: number) { this.veil.setFillStyle(c, a); }
  /** A one-shot strip of atlas frames. */
  private anim(f: string, x: number, y: number, n: number, fps: number, size: number, depth: number, spin = false) { const img = this.part(f + 0, depth).setPosition(snap(x), snap(GROUND + y)).setScale(K * size); if (spin) img.setRotation(Math.random() * 6.283); this.strips.push({ img, f, n, t: 0, fps }); }
  private bit(x: number, y: number, vx: number, vy: number, g: number, life: number, tint: number, scale = 1) { if (this.bits.length > 260) return; const img = this.add.image(x, GROUND + y, 'parts', 'x_px').setDepth(42).setScale(scale * K).setTint(tint).setTintMode(Phaser.TintModes.FILL); this.bits.push({ img, vx, vy, g, life, max: life, spin: 0 }); }
  private burst(x: number, y: number, n: number, cols: number[], v: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = v * (0.35 + Math.random() * 0.75); this.bit(x, y, Math.cos(a) * s, Math.sin(a) * s - 40, 420, 0.25 + Math.random() * 0.3, cols[i % cols.length]); } }
  private number(x: number, y: number, v: number, crit: boolean) { const t = this.add.text(x + (Math.random() - 0.5) * 24, GROUND + y, String(v), { fontFamily: 'VT323', fontSize: crit ? '56px' : '40px', color: crit ? '#fcc758' : '#ffffff', stroke: '#0e0a10', strokeThickness: 7 }).setOrigin(0.5).setScale(K).setDepth(50); this.nums.push({ t, life: 0.7 }); }
  private fx(dt: number) {
    this.flashB -= dt; this.flashP -= dt; this.glint += dt; this.redT -= dt; this.trauma = Math.max(0, this.trauma - dt * 1.7); this.veil.setAlpha(Math.max(0, this.veil.alpha - dt * 1.6)); if (this.veil.alpha <= 0) this.veil.setFillStyle(0xffffff, 0).setAlpha(1);
    this.bits = this.bits.filter(b => { b.life -= dt; b.vy += b.g * dt; b.img.x += b.vx * dt; b.img.y += b.vy * dt; if (b.g > 0 && b.img.y > GROUND) { b.img.y = GROUND; b.vy *= -0.3; b.vx *= 0.6; } b.img.setAlpha(Math.min(1, b.life / b.max * 2)); if (b.life > 0) return true; b.img.destroy(); return false; });
    this.nums = this.nums.filter(n => { n.life -= dt; n.t.y -= dt * 34; n.t.setAlpha(Math.min(1, n.life * 3)); if (n.life > 0) return true; n.t.destroy(); return false; });
    this.segs = this.segs.filter(s => (s.life -= dt) > 0);
    this.strips = this.strips.filter(a => { a.t += dt * a.fps; if (a.t < a.n) { a.img.setFrame(a.f + Math.floor(a.t), true, false); return true; } a.img.destroy(); return false; });
    // The angrier the boss, the more its body burns.
    const b = this.world!.b; if (b.phase > 1 && b.state !== 'dead' && !b.hidden && Math.random() < dt * 14 * (b.phase - 1)) this.bit(b.x + (Math.random() - 0.5) * b.def.w * 1.3, b.y - Math.random() * b.def.h, (Math.random() - 0.5) * 20, -40 - Math.random() * 50, 0, 0.7, AURA[b.def.id][Math.random() < 0.5 ? 0 : 1], 0.8);
    // Weather sets the realm: embers, drips, sand, snow, rain.
    this.weather += dt; const gap = { sp: 0.12, cy: 0.35, an: 0.07, th: 0.05, po: 0.025 }[this.bossId] ?? 1;
    while (this.weather > gap) { this.weather -= gap; const x = this.camX + Math.random() * (W + 80) - 40;
      if (this.bossId === 'sp') this.bit(x, 0, 14, -30 - Math.random() * 30, 0, 3, 0xe8803a, 0.5); else if (this.bossId === 'cy') this.bit(x, -290, 0, 60, 380, 1.3, 0x5a8c90, 0.5); else if (this.bossId === 'an') this.bit(this.camX - 10, -Math.random() * 200, 190, 6, 0, 3.4, 0xb08a5e, 0.5); else if (this.bossId === 'th') this.bit(x, -300, 30 * Math.sin(this.clock), 70 + Math.random() * 30, 0, 4, 0xe0f0f8, 0.6); else { this.bit(x + 60, -300, -90, 560, 0, 0.53, 0x8cc4cc, 1); this.bits.at(-1)?.img.setScale(K * 0.17, K * 3.4).setRotation(0.16); } }
  }

  // ---------------------------------------------------------------- drawing
  private place(img: Img, r: Root, x: number, y: number, rot: number) {
    x *= r.sx; y *= r.sy; const c = Math.cos(r.rot * RAD), s = Math.sin(r.rot * RAD), dy = y - r.py; const X = x * c - dy * s, Y = x * s + dy * c + r.py; const m = r.face > 0 ? -1 : 1;
    img.setPosition(snap(r.x + X * m), snap(GROUND + r.y + Y)).setRotation((rot + r.rot) * RAD * m).setScale(r.sx * m * K, r.sy * K).setVisible(true);
  }
  private world2(r: Root, x: number, y: number) { const c = Math.cos(r.rot * RAD), s = Math.sin(r.rot * RAD), dy = y - r.py; return { x: r.x + (x * c - dy * s) * (r.face > 0 ? -1 : 1), y: GROUND + r.y + x * s + dy * c + r.py }; }
  private trail(r: Root, hx: number, hy: number, rot: number, a: number, b: number) { const c = Math.sin(rot * RAD), s = -Math.cos(rot * RAD); const p = this.world2(r, hx + c * a, hy + s * a), q = this.world2(r, hx + c * b, hy + s * b); this.segs.push({ ax: p.x, ay: p.y, bx: q.x, by: q.y, life: 0.11 }); }
  private tint(parts: Record<string, Img>, on: boolean, col: number) { for (const i of Object.values(parts)) if (on) i.setTint(col).setTintMode(Phaser.TintModes.FILL); else i.clearTint(); }

  private draw(w: World) {
    const p = w.p, b = w.b, cam = this.cameras.main; const focus = this.attract ? 430 : clamp((p.x * 1.25 + b.x) / 2.25 + p.face * 14, 0, ARENA);
    this.camX += (clamp(focus - W / 2, 0, ARENA - W) - this.camX) * 0.09; const k = this.trauma ** 2 * 9; cam.setScroll(snap(this.camX + Math.sin(this.clock * 71) * k), snap(Math.sin(this.clock * 93) * k * 0.7));
    for (const q of this.props) { if (q.n > 1) q.img.setFrame(q.f + (Math.floor(this.clock * q.r + q.img.x) % q.n), true, false); q.glow?.setScale(K * (2.5 + Math.sin(this.clock * 13 + q.img.x) * 0.12 + Math.sin(this.clock * 29) * 0.08)).setAlpha(0.5); }
    this.sway?.setX(snap(-14 + Math.sin(this.clock * 0.35) * 14));
    this.aura.setVisible(b.phase > 1 && !b.hidden && b.state !== 'dead'); if (this.aura.visible) this.aura.setPosition(b.x, GROUND + b.y - b.def.h * 0.5).setTint(AURA[b.def.id][1]).setScale(K * b.def.h / 48 * (1.25 + Math.sin(this.clock * 5) * 0.06)).setAlpha(0.1 + 0.09 * b.phase);
    this.under.clear(); this.over.clear();
    this.shadow(p.x, 15, p.y); if (!b.hidden) this.shadow(b.x, b.def.w * 0.62, b.y);
    this.drawBoss(w); this.drawHero(w); this.drawHazards(w);
    // Weapon arc: four bands, brightest at the cutting edge, fading with age.
    for (let i = 1; i < this.segs.length; i++) { const s = this.segs[i - 1], t = this.segs[i]; if (Math.hypot(s.bx - t.bx, s.by - t.by) > 90) continue; const at = (u: Seg, q: number) => [u.ax + (u.bx - u.ax) * q, u.ay + (u.by - u.ay) * q] as const;
      for (let n = 0; n < 4; n++) { const a = 1 - (4 - n) * 0.17, z = 1 - (3 - n) * 0.17, p1 = at(s, a), p2 = at(s, z), p3 = at(t, z), p4 = at(t, a); this.over.fillStyle(n === 3 ? 0xffffff : 0xffe2a8, Math.min(1, t.life * 9) * [0.1, 0.2, 0.36, 0.7][n]); this.over.beginPath(); this.over.moveTo(...p1); this.over.lineTo(...p2); this.over.lineTo(...p3); this.over.lineTo(...p4); this.over.closePath(); this.over.fillPath(); } }
  }
  private shadow(x: number, r: number, y: number) { const s = clamp(1 + y / 260, 0.35, 1); this.under.fillStyle(0x08060a, 0.42); this.under.fillEllipse(x, GROUND + 4, r * 2 * s, 7 * s); }

  private drawBoss(w: World) {
    const b = w.b, id = b.def.id, rig = rigOf(id), pk = b.pose + b.step + b.state; if (pk !== this.poseKey) { this.poseKey = pk; this.from = this.cur; }
    const strike = !!b.attack?.steps[b.step]?.hits; const k = ease(b.poseT / (strike ? Math.min(0.07, b.poseDur) : Math.max(0.12, b.poseDur * 0.72)));
    const breathe = Math.sin(this.clock * (1.9 + b.phase * 0.5)), walk = b.state === 'think' && b.walk ? Math.sin(this.clock * 7.5) : 0; const c = (this.cur = lerpPose(this.from, poseFor(id, b.pose), k));
    const windup = b.state === 'attack' && !strike && b.attack!.steps[b.step].track ? Math.sin(this.clock * 60) * (b.poseT / b.poseDur > 0.75 ? 1 : 0) : 0;
    const dead = b.state === 'dead' ? Math.min(1, b.t * 1.1) : 0; const r: Root = { x: b.x + windup, y: b.y, face: b.face, rot: 0, py: 0, sx: 1, sy: 1 };
    const dy = c.dy + breathe * 1.2 + Math.abs(walk) * -2 + dead * 20, lean = c.lean - dead * 26, hip = rig.torso;
    const up = (j: readonly number[], extra = 0) => { const a = lean * RAD, x = j[0] - hip[0], y = j[1] - hip[1]; return [hip[0] + x * Math.cos(a) - y * Math.sin(a), hip[1] + x * Math.sin(a) + y * Math.cos(a) + dy + extra] as const; };
    const parts = this.boss, wob = Math.floor(this.clock * 10) % 6, look = (n: string, from: number) => { const f = `${id}_${n}${b.phase >= from ? '_r' : ''}`; if (parts[n].frame.name !== f) parts[n].setFrame(f, true, false); };
    look('weapon', 2); look('torso', 3); look('head', 4);
    if (rig.cape) { const [x, y] = up(rig.cape); parts.cape.setFrame(`${id}_cape${wob}`, true, false); this.place(parts.cape, r, x, y, lean * 0.4 - 2 + breathe - Math.abs(walk) * 5 - (b.attack?.steps[b.step]?.move ? 20 : 0)); }
    if (rig.legs) { parts.legs.setFrame(`${id}_legs${wob}`, true, false); this.place(parts.legs, r, rig.legs[0], rig.legs[1] + dy * 0.6, walk * 3); }
    else if (rig.hip) {
      // Feet stay planted; two-bone IK finds the knees, so crouches and strides bend the legs.
      const T = rig.thigh!, S = rig.shin!, stride = this.clock * 7.5, air = b.y < -4, spread = strike || dy > 7 ? 9 : 0;
      for (const [q, m] of [['F', -1], ['B', 1]] as const) {
        const hx = m * rig.hip[0], hy = rig.hip[1] + Math.min(dy, 22), ph = stride + (m > 0 ? Math.PI : 0); let fx = hx + m * spread * (m < 0 ? 1.5 : 1), fy = 0; if (walk) { fx += Math.cos(ph) * 13; fy = -Math.max(0, Math.sin(ph)) * 9; } if (air) { fx = hx + 7 + m * 3; fy = -13; } else if (!walk) fy = -Math.abs(fx - hx) * 0.35;
        const vx = fx - hx, vy = fy - hy, d = clamp(Math.hypot(vx, vy), 8, T + S - 0.2), base = Math.atan2(-vx, vy), c1 = Math.acos(clamp((T * T + d * d - S * S) / (2 * T * d), -1, 1)), th = base + c1, kx = hx - Math.sin(th) * T, ky = hy + Math.cos(th) * T, sh = Math.atan2(kx - fx, fy - ky);
        this.place(parts['thigh' + q], r, hx, hy, th / RAD); this.place(parts['shin' + q], r, kx, ky, sh / RAD);
      }
    }
    this.place(parts.torso, r, rig.torso[0], rig.torso[1] + dy, lean); { const [x, y] = up(rig.head, breathe * 0.6); this.place(parts.head, r, x, y, lean * 0.5 + c.head); }
    const arm = (q: string, j: number[], a1: number, bend: number) => { const [x, y] = up(j), A = a1 * RAD, B = (a1 + bend) * RAD, ex = x - Math.sin(A) * rig.up, ey = y + Math.cos(A) * rig.up; this.place(parts['arm' + q], r, x, y, a1); this.place(parts['fore' + q], r, ex, ey, a1 + bend); return [ex - Math.sin(B) * rig.fore, ey + Math.cos(B) * rig.fore] as const; };
    const [bx, by] = arm('B', rig.armB, c.armB + lean * 0.4 + breathe * 2 + walk * 6, c.elbB); if (parts.shield) this.place(parts.shield, r, bx, by, lean * 0.5);
    const [hx, hy] = arm('F', rig.armF, c.arm + breathe * 2 - walk * 6, c.elb), wl = rig.wl; this.place(parts.weapon, r, hx, hy, c.wep); if (!b.armed) parts.weapon.setVisible(false);
    if (strike && b.armed && k < 1.01 && b.t < 0.2) this.trail(r, hx, hy, c.wep, wl * 0.45, wl);
    // Polyphemus's broken shackle: iron links from the empty hand out to the edge of the hitbox.
    if (c.armB > 50 && b.attack?.id === 'chain') { const h0 = this.world2(r, bx, by), out = strike ? clamp(b.t / 0.07, 0, 1) : clamp(1 - b.t / 0.3, 0, 1), end = b.x + b.face * 170, n = Math.floor((Math.abs(end - h0.x) * out) / 8); for (let i = 0; i <= n; i++) { const x = Math.round(h0.x + b.face * i * 8), y = Math.round(h0.y + (-26 + GROUND - h0.y) * Math.min(1, (i * 8) / Math.abs(end - h0.x)) + Math.sin(i * 0.9 + this.clock * 30) * 2), end1 = i === n, rx = end1 ? 15 : i % 2 ? 11 : 9, ry = end1 ? 13 : i % 2 ? 7 : 3;
      this.over.lineStyle(4.5, 0x0e0a10, 1); this.over.strokeEllipse(x, y, rx, ry); this.over.lineStyle(2.5, end1 ? 0xcadce6 : 0x7f93ac, 1); this.over.strokeEllipse(x, y, rx, ry); this.over.lineStyle(0.8, 0xf2fbff, 0.9); this.over.beginPath(); this.over.arc(x, y - ry * 0.12, rx / 2, 3.5, 5.4); this.over.strokePath(); } }
    const hide = b.hidden; for (const i of Object.values(this.boss)) { i.setAlpha(hide ? 0 : b.state === 'dead' ? clamp(2.6 - b.t, 0, 1) : 1); }
    const red = this.redT > 0 && Math.floor(this.redT * 24) % 2 === 0; this.tint(this.boss, this.flashB > 0 || red, red ? 0xff4030 : 0xffffff);
    const tip = this.world2(r, hx + Math.sin(c.wep * RAD) * wl, hy - Math.cos(c.wep * RAD) * wl); this.star.setVisible(this.glint < 0.32 && !hide);
    if (this.glint < 0.32) { const s = Math.sin((this.glint / 0.32) * Math.PI) * 2.6; this.star.setPosition(tip.x, clamp(tip.y, 24, 290)).setScale(s * K).setRotation(this.glint * 5).setTint(this.glintRed ? 0xff3a28 : 0xffffff).setTintMode(Phaser.TintModes.FILL); }
    if (b.state === 'stagger') for (let i = 0; i < 3; i++) { const q = this.clock * 4 + i * 2.1; this.over.fillStyle(0xfcc758, 1); this.over.fillRect(Math.round(b.x + Math.cos(q) * 26 + b.face * 30), Math.round(GROUND - b.def.h + 14 + Math.sin(q) * 6), 4, 4); }
  }

  private drawHero(w: World) {
    const p = w.p, h = this.hero, r: Root = { x: p.x, y: p.y + 1, face: p.face, rot: 0, py: -22, sx: 1, sy: 1 }; let sp = [-17, -16, -8], sh = [11, -11, 0], bob = Math.sin(this.clock * 3) * 0.7, tilt = 0, leg = 0, wep = false;
    const run = this.clock * 15;
    if (p.state === 'run') { leg = Math.sin(run) * 4; bob = -Math.abs(Math.cos(run)) * 2.4; tilt = -7; sp = [-14, -15 + bob, -38]; }
    else if (p.state === 'air') { leg = 3; tilt = p.vy < 0 ? -5 : 4; r.sy = p.vy < -100 ? 1.07 : 1; sp = [-16, -18, -25]; }
    else if (p.state === 'roll') { r.rot = -360 * ease(p.t / (ROLL.t * 0.92)); r.sy = r.sx = 0.86; sp = [-6, -14, -80]; sh = [-4, -14, 0]; if (Math.random() < 0.4) this.bit(p.x - p.face * 10, -2, -p.face * 30, -20, 60, 0.3, 0x9a8c78, 0.8); }
    else if (p.state === 'attack' || p.state === 'heavy') {
      const s = p.state === 'heavy' ? HEAVY : SWINGS[p.combo], wd = p.state === 'heavy' ? s.w * w.mods.heavy : s.w; const a = ease(p.t / wd), q = p.t < wd ? 0 : ease((p.t - wd) / 0.06), back = p.t > wd + s.a ? ease((p.t - wd - s.a) / s.r) : 0; wep = q > 0 && back < 0.3;
      if (p.state === 'attack' && p.combo === 1) { const rot = -8 + 40 * a - 150 * q + 60 * back; sp = [-12 - 10 * q + 6 * back, -22 + 6 * q, rot]; tilt = 5 * a - 15 * q + 10 * back; }
      else { const reach = p.state === 'heavy' ? 36 : p.combo === 2 ? 30 : 22; sp = [-10 + 14 * a - (reach + 14) * q + reach * back, -20, -8 - 84 * a + 34 * back]; tilt = 8 * a - 20 * q + 12 * back; }
      leg = 4 * q * (1 - back); sh = [11 + 3 * a, -12, 0];
      if (p.state === 'heavy' && p.t < wd) { const g = p.t / wd; if (Math.random() < g) this.bit(p.x + p.face * 24 + (Math.random() - 0.5) * 30, -20 + (Math.random() - 0.5) * 30, -p.face * 30, 0, 0, 0.2, 0xfcc758); }
    } else if (p.state === 'block') { sh = [-13, -15, 0]; sp = [4, -14, 14]; tilt = -4; bob = 1; leg = p.vx ? Math.sin(run * 0.6) * 3 : 0; }
    else if (p.state === 'hurt' || p.state === 'broken') { tilt = 16; sp = [-14, -20, 24]; sh = [14, -8, 20]; if (p.state === 'broken') { tilt = -12; bob = 4; sp = [-14, -8, -70]; } }
    else if (p.state === 'heal') { tilt = 8 * Math.sin(Math.min(1, p.t * 2.4) * Math.PI / 2); bob = 2; sp = [4, -14, 10]; }
    else if (p.state === 'dead') { r.rot = 88 * ease(p.t / 0.6); r.py = -4; r.y += 6 * ease(p.t / 0.6); sp = [-20, -4, -60]; sh = [16, -6, 40]; }
    const wob = Math.floor(this.clock * (p.vx ? 16 : 8)) % 6, t = tilt * RAD, lean = (x: number, y: number) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t) + bob] as const;
    const cp = lean(5, -22), pl = lean(-2, -43); h.h_cape.setFrame(`h_cape${wob}`, true, false); h.h_plume.setFrame(`h_plume${wob}`, true, false); this.place(h.h_cape, r, cp[0], cp[1], tilt * 0.5 - Math.min(38, Math.abs(p.vx) * 0.16)); this.place(h.h_plume, r, pl[0], pl[1], tilt - Math.min(14, Math.abs(p.vx) * 0.05));
    this.place(h.h_legL, r, -7 + leg, -5 - Math.max(0, leg) * 0.6, 0); this.place(h.h_legR, r, 5 - leg, -5 - Math.max(0, -leg) * 0.6, 0); this.place(h.h_body, r, 0, bob, tilt);
    const s2 = lean(sh[0], sh[1]); this.place(h.h_shield, r, s2[0], s2[1], sh[2]); const s1 = lean(sp[0], sp[1]); this.place(h.h_spear, r, s1[0], s1[1], sp[2]); this.place(h.h_hand, r, s1[0], s1[1], sp[2] * 0.3);
    if (wep) this.trail(r, s1[0], s1[1], sp[2], 26, 41);
    const blink = p.invuln > 0 && p.state !== 'dead' && this.flashP <= 0 && Math.floor(this.clock * 22) % 2 === 0; for (const i of Object.values(h)) i.setAlpha(blink ? 0.45 : 1);
    this.tint(h, this.flashP > 0 || (p.state === 'block' && p.blockT <= 0.05), 0xffffff);
    if (p.state === 'roll' && p.t < 0.34 && this.running) { this.over.fillStyle(0xcc3621, 0.22); this.over.fillEllipse(p.x - p.face * 14, GROUND + p.y - 20, 30, 26); }
  }

  private drawHazards(w: World) {
    const live = new Set<number>();
    for (const h of w.haz) {
      live.add(h.id); const fn = FRAMES_OF[h.kind], frame = HAZ_FRAME[h.kind] + (fn ? Math.floor(this.clock * 14 + h.id) % fn : ''); let i = this.haz.get(h.id); if (!i) { i = this.part(frame, isColumn(h.kind) ? 26 : 38); this.haz.set(h.id, i); }
      const lit = LIGHT[h.kind]; let l = this.lit.get(h.id); if (lit && !l) { l = this.glow(0, 0, lit[0], 25).setVisible(false); this.lit.set(h.id, l); }
      const m = h.vx > 0 ? -1 : 1, still = isColumn(h.kind) && !h.vx;
      if (h.delay > 0) {
        i.setVisible(false); const q = 1 - h.delay / h.delay0, col = HAZ_COL[h.kind];
        if (h.kind === 'ghost' && h.delay < 0.55) { const x = h.vx > 0 ? this.camX + 10 : this.camX + W - 10; this.under.fillStyle(col, Math.sin(this.clock * 30) > 0 ? 0.9 : 0.35); this.under.fillTriangle(x, GROUND - 34, x, GROUND - 6, x + Math.sign(h.vx) * 20, GROUND - 20); }
        if (still || h.y < -200) { const ww = still ? h.w : 26; if (q > 0) { this.under.fillStyle(col, 0.16 + 0.3 * q); this.under.fillRect(h.x - ww / 2, GROUND - (still ? 6 + 26 * q : 0), ww, still ? 6 + 26 * q : 4); this.under.fillStyle(col, Math.sin(this.clock * (14 + 26 * q)) > 0 ? 0.95 : 0.45); this.under.fillRect(h.x - (ww / 2) * q, GROUND - 1, ww * q, 4); } }
        continue;
      }
      if (!still && h.g + Math.abs(h.vy) > 200 && h.y < -60 && !h.friendly) { this.under.fillStyle(HAZ_COL[h.kind] ?? 0xff7a4a, 0.7); this.under.fillRect(h.x - 13, GROUND, 26, 3); }
      const wob = Math.sin(this.clock * 22) * 0.06; i.setVisible(true).setPosition(snap(h.x), snap(GROUND + h.y)); if (fn) i.setFrame(frame, true, false);
      l?.setVisible(true).setPosition(h.x, GROUND + h.y - lit[2]).setScale(K * lit[1] * (1 + wob)).setAlpha(still ? clamp(h.life * 4, 0, 0.55) : 0.6);
      if (still) { const age = Math.min(1, (0.32 - h.life) / 0.06 + 0.35); i.setScale(h.kind === 'sand' || this.clock * 20 % 2 > 1 ? K : -K, clamp(age, 0.3, 1) * K).setAlpha(clamp(h.life * 9, 0, 1)); }
      else if (h.kind === 'spear' || h.kind === 'trident') i.setRotation(Math.PI).setPosition(h.x, GROUND + h.y + 4);
      else if (h.kind === 'hammer') i.setOrigin(0.5, 0.25).setRotation(this.clock * 24 * -m);
      else if (h.kind === 'boulder') i.setRotation(this.clock * 7 * -m);
      else if (h.kind === 'soul') i.setRotation(Math.atan2(h.vy, h.vx) + Math.PI);
      else i.setScale(m * K * (1 + (fn ? 0 : wob)), K * (1 - (fn ? 0 : wob)));
      if (h.friendly) i.setTint(0xffe9a0).setTintMode(Phaser.TintModes.FILL);
    }
    for (const [id, i] of this.haz) if (!live.has(id)) { i.destroy(); this.haz.delete(id); this.lit.get(id)?.destroy(); this.lit.delete(id); }
    if (new URLSearchParams(location.search).has('boxes')) { this.over.lineStyle(1, 0xff0000); for (const h of w.haz) { const x = hazBox(h); this.over.strokeRect(x.x, GROUND + x.y, x.w, x.h); } }
  }
}
