import { ARENA, DT, baseMods, clamp, overlap } from './types.ts';
import type { Attack, Boss, BossDef, Button, Hazard, Hit, Input, Mods, Phase, Player, Rect, Step, World } from './types.ts';

export const RUN = 168, JUMP = -440, GRAV = 1250;
export const ROLL = { t: 0.46, v: 300, i0: 0.03, i1: 0.36 };
/** wind-up, active, recovery, damage, poise damage, stamina */
export const SWINGS = [
  { w: 0.1, a: 0.09, r: 0.2, dmg: 10, poise: 6, sta: 13, reach: 74 },
  { w: 0.1, a: 0.09, r: 0.2, dmg: 11, poise: 6, sta: 13, reach: 74 },
  { w: 0.16, a: 0.11, r: 0.32, dmg: 18, poise: 12, sta: 17, reach: 86 },
];
export const HEAVY = { w: 0.46, a: 0.11, r: 0.36, dmg: 34, poise: 24, sta: 30, reach: 92 };
export const HEAL = { t: 0.95, at: 0.6, hp: 45 };
export const STAGGER = 3.2, CRIT = 1.6, BUFFER = 0.18;

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createWorld(def: BossDef, mods: Mods = baseMods(), seed = 1): World {
  return {
    time: 0, freeze: 0, haz: [], ev: [], mods, rng: mulberry(seed), prev: {}, buf: {}, nextId: 1, over: null,
    p: { x: 230, y: 0, vx: 0, vy: 0, face: 1, state: 'idle', t: 0, combo: 0, landed: false, hp: mods.hp, stamina: mods.stamina, staDelay: 0, flasks: mods.flasks, invuln: 0, blockT: 0, blockCd: 0, healed: false },
    b: { def, x: 620, y: 0, face: -1, hp: def.hp, poise: def.poise, poiseDelay: 0, phase: 1, attack: null, step: 0, t: 0, stepHit: false, state: 'intro', wait: 1.2, last: '', pose: 'idle', poseT: 0, poseDur: 0.3, leapFrom: 0, leapTo: 0, hidden: false, armed: true, walk: 0 },
  };
}

export const playerBox = (p: Player): Rect => ({ x: p.x - 10, y: p.y - 44, w: 20, h: 44 });
export const bossBox = (b: Boss): Rect => ({ x: b.x - b.def.w / 2, y: b.y - b.def.h, w: b.def.w, h: b.def.h });
export const hitBox = (b: Boss, h: Hit): Rect => ({ x: b.face > 0 ? b.x + h.x : b.x - h.x - h.w, y: b.y + h.y, w: h.w, h: h.h });
export const invincible = (p: Player) => p.invuln > 0 || (p.state === 'roll' && p.t >= ROLL.i0 && p.t <= ROLL.i1);
const sfx = (w: World, id: string) => { w.ev.push({ t: 'sfx', id }); };

export function spawn(w: World, kind: string, x: number, y: number, o: Partial<Hazard> = {}) {
  const h: Hazard = { id: w.nextId++, kind, x, y, w: 20, h: 20, vx: 0, vy: 0, g: 0, ax: 0, delay: 0, delay0: 0, life: 6, dmg: 18, red: false, reflect: false, pierce: false, homing: 0, hit: false, friendly: false, fragile: false, ...o };
  h.delay0 = h.delay; w.haz.push(h); return h;
}

function setState(p: Player, s: Player['state']) { p.state = s; p.t = 0; p.landed = false; p.healed = false; }
function pay(p: Player, n: number) { p.stamina = Math.max(0, p.stamina - n); p.staDelay = 0.45; }

/** Resolve one attack against the player. Returns true when it connected in any way. */
export function strikePlayer(w: World, dmg: number, srcX: number, red: boolean, haz?: Hazard): boolean {
  const p = w.p, b = w.b, cx = p.x, cy = p.y - 24;
  if (p.state === 'dead' || w.over) return false;
  if (invincible(p)) { if (p.state === 'roll') w.ev.push({ t: 'dodge', x: cx, y: cy }); return false; }
  const facing = Math.sign(srcX - p.x) === p.face || Math.abs(srcX - p.x) < 14;
  if (p.state === 'block' && facing && !red) {
    if (p.blockT <= w.mods.parry) {
      w.ev.push({ t: 'parry', x: cx + p.face * 16, y: cy }); w.freeze = 0.13; p.stamina = Math.min(w.mods.stamina, p.stamina + 18); p.invuln = 0.25;
      if (w.mods.leech) p.hp = Math.min(w.mods.hp, p.hp + w.mods.leech);
      if (haz) {
        if (haz.reflect) { haz.friendly = true; haz.hit = false; haz.g = 0; haz.homing = 0; haz.ax = 0; const s = Math.sign(b.x - haz.x) || 1; haz.vx = s * 520; haz.vy = 0; haz.life = 2; }
      } else {
        damagePoise(w, 30);
        if (b.state === 'attack') { b.attack = null; b.state = 'think'; b.wait = 0.85; pose(b, 'recoil', 0.12); }
      }
      return true;
    }
    pay(p, dmg * 1.15 * w.mods.guard); p.x -= p.face * 10; w.freeze = 0.05;
    w.ev.push({ t: 'block', x: cx + p.face * 16, y: cy });
    if (p.stamina <= 0) { setState(p, 'broken'); w.ev.push({ t: 'break', x: cx, y: cy }); }
    return true;
  }
  p.hp -= dmg; p.invuln = 0.75; p.vx = Math.sign(p.x - srcX || -p.face) * 190; w.freeze = 0.09;
  w.ev.push({ t: 'hurt', x: cx, y: cy }, { t: 'shake', v: 0.45 });
  if (p.hp <= 0) { p.hp = 0; setState(p, 'dead'); p.vy = -160; w.over = 'lose'; w.ev.push({ t: 'lose' }); }
  else { setState(p, 'hurt'); if (p.y < 0) p.vy = -120; }
  return true;
}

function damagePoise(w: World, n: number) {
  const b = w.b; if (b.state === 'stagger' || b.state === 'roar' || b.state === 'dead') return;
  b.poise -= n; b.poiseDelay = 4;
  if (b.poise <= 0) stagger(w);
}
export function stagger(w: World) {
  const b = w.b; b.poise = 0; b.state = 'stagger'; b.t = 0; b.attack = null; b.hidden = false; b.y = 0; pose(b, 'stagger', 0.18);
  w.ev.push({ t: 'stagger' }, { t: 'shake', v: 0.5 });
}
export function hurtBoss(w: World, dmg: number, poise: number, x: number, y: number, heavy: boolean) {
  const b = w.b; if (b.state === 'dead' || b.state === 'roar' || b.state === 'intro' || b.hidden) return false;
  const crit = b.state === 'stagger'; const d = Math.round(dmg * w.mods.dmg * (crit ? CRIT : 1));
  b.hp = Math.max(0, b.hp - d); w.freeze = heavy ? 0.1 : 0.045;
  w.ev.push({ t: 'hit', x, y, dmg: d, heavy, crit }); if (heavy) w.ev.push({ t: 'shake', v: 0.3 });
  if (b.hp <= 0) {
    b.state = 'dead'; b.t = 0; b.attack = null; b.y = 0; pose(b, 'stagger', 0.4); w.haz = []; w.over = 'win'; w.freeze = 0.35;
    w.ev.push({ t: 'win' }, { t: 'shake', v: 0.9 }); return true;
  }
  if (phaseAt(b) > b.phase && !crit) enterPhase(w); else damagePoise(w, poise);
  return true;
}
/** The phase a boss's health puts it in: one step up for every 25% lost. */
export const phaseAt = (b: Boss) => clamp(5 - Math.ceil((b.hp / b.def.hp) * 4), 1, 4) as Phase;
function enterPhase(w: World) {
  const b = w.b; b.phase = phaseAt(b); b.stepHit = false; b.state = 'roar'; b.t = 0; b.attack = null; b.hidden = false; b.armed = true; b.y = 0; b.poise = b.def.poise; w.haz = []; pose(b, 'roar', 0.35);
  w.ev.push({ t: 'phase', n: b.phase }, { t: 'shake', v: 0.8 });
}
function pose(b: Boss, p: string, dur: number) { b.pose = p; b.poseT = 0; b.poseDur = dur; }

// ---------------------------------------------------------------- player
function stepPlayer(w: World, inp: Input) {
  const p = w.p, m = w.mods;
  for (const k of ['jump', 'attack', 'heavy', 'roll', 'heal'] as Button[]) {
    if (inp[k] && !w.prev[k]) w.buf[k] = BUFFER;
    else if (w.buf[k]) w.buf[k] = Math.max(0, w.buf[k]! - DT);
  }
  const want = (k: Button) => (w.buf[k] ?? 0) > 0;
  const take = (k: Button) => { w.buf[k] = 0; };
  p.t += DT; p.invuln = Math.max(0, p.invuln - DT); p.blockCd = Math.max(0, p.blockCd - DT);
  const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  const ground = p.y >= 0;
  if (p.staDelay > 0) p.staDelay -= DT;
  else if (p.state !== 'roll' && p.state !== 'attack' && p.state !== 'heavy') p.stamina = Math.min(m.stamina, p.stamina + m.regen * DT * (p.state === 'block' ? 0.35 : 1));

  const roll = () => { take('roll'); if (dir) p.face = dir as 1 | -1; setState(p, 'roll'); pay(p, m.rollCost); sfx(w, 'roll'); };
  const swing = () => { take('attack'); if (dir) p.face = dir as 1 | -1; setState(p, 'attack'); pay(p, SWINGS[p.combo].sta); sfx(w, 'swing'); };
  const heavy = () => { take('heavy'); if (dir) p.face = dir as 1 | -1; setState(p, 'heavy'); pay(p, HEAVY.sta); sfx(w, 'charge'); };
  const free = p.state === 'idle' || p.state === 'run' || p.state === 'air' || p.state === 'block';

  if (free) {
    if (want('roll') && ground && p.stamina > 0) roll();
    else if (want('attack') && p.stamina > 0) { p.combo = 0; swing(); }
    else if (want('heavy') && ground && p.stamina > 0) heavy();
    else if (want('heal') && ground && p.flasks > 0 && p.hp < m.hp) { take('heal'); setState(p, 'heal'); sfx(w, 'drink'); }
    else if (want('jump') && ground) { take('jump'); p.vy = JUMP; p.y = -0.01; p.state = 'air'; p.t = 0; sfx(w, 'jump'); }
    else if (inp.block && ground) {
      if (p.state !== 'block') { setState(p, 'block'); p.blockT = p.blockCd > 0 ? 9 : 0; p.blockCd = 0.4; }
      else p.blockT += DT;
      p.face = w.b.hidden ? p.face : ((Math.sign(w.b.x - p.x) || p.face) as 1 | -1); p.vx = dir * 62;
    } else {
      p.state = !ground ? 'air' : dir ? 'run' : 'idle'; if (dir) p.face = dir as 1 | -1;
      p.vx += clamp(dir * RUN - p.vx, -2200 * DT, 2200 * DT);
    }
  } else if (p.state === 'roll') {
    p.vx = p.face * ROLL.v * (p.t < 0.34 ? 1 : 0.4);
    if (p.t >= ROLL.t) setState(p, 'idle');
  } else if (p.state === 'attack' || p.state === 'heavy') {
    const s = p.state === 'heavy' ? HEAVY : SWINGS[p.combo]; const wind = p.state === 'heavy' ? s.w * m.heavy : s.w;
    if (ground) p.vx = p.t < wind ? p.vx * 0.8 : p.t < wind + s.a ? p.face * (p.state === 'heavy' ? 190 : 90) : 0;
    if (p.t >= wind && p.t < wind + s.a && !p.landed) {
      const box: Rect = { x: p.face > 0 ? p.x - 6 : p.x + 6 - s.reach, y: p.y - 48, w: s.reach, h: 48 };
      for (const h of w.haz) if (h.fragile && !h.friendly && h.delay <= 0 && overlap(box, hazBox(h))) { h.life = 0; w.ev.push({ t: 'poof', x: h.x, y: h.y }); }
      if (overlap(box, bossBox(w.b)) && hurtBoss(w, s.dmg, s.poise, clamp(p.x + p.face * s.reach * 0.75, w.b.x - w.b.def.w / 2, w.b.x + w.b.def.w / 2), p.y - 28, p.state === 'heavy' || p.combo === 2)) p.landed = true;
    }
    const rec = p.t - wind - s.a;
    if (rec > 0.04 && want('roll') && ground && p.stamina > 0) roll();
    else if (rec > s.r * 0.35 && p.state === 'attack' && p.combo < 2 && want('attack') && p.stamina > 0) { p.combo++; swing(); }
    else if (rec > s.r * 0.6 && inp.block && ground) p.state = 'idle';
    else if (rec >= s.r) setState(p, 'idle');
  } else if (p.state === 'heal') {
    p.vx = dir * 34;
    if (!p.healed && p.t >= HEAL.at) { p.healed = true; p.flasks--; p.hp = Math.min(m.hp, p.hp + HEAL.hp); w.ev.push({ t: 'heal' }); }
    if (p.t >= HEAL.t) setState(p, 'idle'); else if (p.healed && want('roll') && p.stamina > 0) roll();
  } else if (p.state === 'hurt') { p.vx *= 0.9; if (p.t > 0.38) setState(p, 'idle'); }
  else if (p.state === 'broken') { p.vx *= 0.85; if (p.t > 0.95) { setState(p, 'idle'); p.stamina = Math.max(p.stamina, 30); } }
  else if (p.state === 'dead' || p.state === 'win') p.vx *= 0.92;

  if (p.y < 0 || p.vy < 0) {
    if (p.vy < -140 && !inp.jump && p.state === 'air') p.vy = -140; // short hop
    p.vy += GRAV * DT; p.y += p.vy * DT;
    if (p.y >= 0) { p.y = 0; p.vy = 0; sfx(w, 'land'); if (p.state === 'air') setState(p, 'idle'); }
  }
  p.x = clamp(p.x + p.vx * DT, 18, ARENA - 18);
}

// ---------------------------------------------------------------- boss
export const bossTempo = (b: Boss) => 1 + (b.phase - 1) * 0.04;
/** Skills in use during a phase: everything unlocked, minus those an unlocked upgrade replaces. */
export function skills(def: BossDef, phase: Phase): Attack[] {
  const open = def.attacks.filter(a => (a.from ?? 1) <= phase), old = new Set(open.map(a => a.up));
  return open.filter(a => !old.has(a.id));
}
export function chooseAttack(w: World): Attack {
  const b = w.b, d = Math.abs(w.p.x - b.x);
  const all = skills(b.def, b.phase);
  let pool = all.filter(a => d >= a.range[0] && d <= a.range[1] && a.id !== b.last);
  if (!pool.length) pool = all.filter(a => d >= a.range[0] && d <= a.range[1]);
  if (!pool.length) pool = all;
  let r = w.rng() * pool.reduce((s, a) => s + a.weight, 0);
  for (const a of pool) if ((r -= a.weight) <= 0) return a;
  return pool[pool.length - 1];
}
function enterStep(w: World) {
  const b = w.b, s = b.attack!.steps[b.step]; b.t = 0; b.stepHit = false; pose(b, s.pose, s.t); b.hidden = !!s.hide;
  if (s.track) face(w);
  if (s.leap) { b.leapFrom = b.x; b.leapTo = clamp(w.p.x, 50, ARENA - 50); face(w); sfx(w, 'leap'); }
  if (s.glint) w.ev.push({ t: 'glint', red: s.glint === 'red' });
  if (s.hits) sfx(w, 'whoosh');
  s.on?.(w);
}
const face = (w: World) => { w.b.face = (Math.sign(w.p.x - w.b.x) || w.b.face) as 1 | -1; };
export function startAttack(w: World, a: Attack) { const b = w.b; b.state = 'attack'; b.attack = a; b.last = a.id; b.step = 0; enterStep(w); }

function stepBoss(w: World) {
  const b = w.b, d = DT * bossTempo(b); b.t += d; b.poseT += d;
  if (b.poiseDelay > 0) b.poiseDelay -= DT; else if (b.state !== 'stagger' && b.poise < b.def.poise) b.poise = Math.min(b.def.poise, b.poise + 14 * DT);
  if (b.state === 'dead') return;
  if (w.p.state === 'dead') { if (b.pose !== 'idle' && b.state !== 'attack') pose(b, 'idle', 0.4); if (b.state !== 'attack') return; }
  if (b.state === 'intro') { if ((b.wait -= DT) <= 0) { b.state = 'think'; b.wait = 0.4; } return; }
  if (b.state === 'stagger') { if (b.t > STAGGER) { b.state = 'think'; b.wait = 0.35; b.poise = b.def.poise; pose(b, 'idle', 0.3); if (phaseAt(b) > b.phase) enterPhase(w); } return; }
  if (b.state === 'roar') {
    if (b.t > 0.35 && !b.stepHit) { b.stepHit = true; sfx(w, 'roar'); if (Math.abs(w.p.x - b.x) < 150 && w.p.state !== 'roll') { w.p.vx = (Math.sign(w.p.x - b.x) || 1) * 420; setState(w.p, 'hurt'); w.p.invuln = 0.6; } }
    if (b.t > 1.35) { b.state = 'think'; b.wait = 0.25; pose(b, 'idle', 0.3); } return;
  }
  if (b.state === 'think') {
    b.wait -= d; const dist = w.p.x - b.x, ad = Math.abs(dist);
    if (b.wait < 0.6) face(w);
    b.walk = 0;
    if (b.pose !== 'recoil' || b.poseT > 0.5) {
      if (b.pose !== 'idle') pose(b, 'idle', 0.28);
      if (ad > b.def.reach) { b.walk = Math.sign(dist); b.x += b.walk * b.def.speed * d; }
    }
    if (b.wait <= 0 && b.armed) startAttack(w, chooseAttack(w));
    return;
  }
  // attack
  const s: Step = b.attack!.steps[b.step];
  if (s.track && b.t < s.t * 0.7) face(w);
  if (s.leap) { const k = clamp(b.t / s.t, 0, 1); b.x = b.leapFrom + (b.leapTo - b.leapFrom) * k; b.y = -4 * s.leap * k * (1 - k); }
  else b.y = 0;
  if (s.move) {
    b.x += b.face * s.move * d;
    if (s.wallStun && (b.x < b.def.w / 2 + 6 || b.x > ARENA - b.def.w / 2 - 6)) { b.x = clamp(b.x, 40, ARENA - 40); sfx(w, 'boom'); stagger(w); return; }
  }
  if (s.hits && !b.stepHit) for (const h of s.hits) if (overlap(hitBox(b, h), playerBox(w.p))) {
    // Being inside the boss counts as facing it, so a block works at point-blank range.
    const src = Math.abs(w.p.x - b.x) < b.def.w / 2 ? w.p.x + w.p.face : b.x;
    if (strikePlayer(w, h.dmg, src, !!h.red)) { b.stepHit = true; if ((b.state as string) !== 'attack') return; break; }
  }
  b.x = clamp(b.x, 34, ARENA - 34);
  if (b.t >= s.t) {
    if (++b.step >= b.attack!.steps.length) { b.attack = null; b.state = 'think'; b.hidden = false; const [lo, hi] = b.def.think; b.wait = (lo + (hi - lo) * w.rng()) * (1.06 - b.phase * 0.08); }
    else enterStep(w);
  }
}

// ---------------------------------------------------------------- hazards
/** Hazards are anchored at bottom-centre when grounded columns/waves, centre otherwise. */
const COLUMN = new Set(['shock', 'wave', 'spout', 'bolt', 'sand']);
export const isColumn = (k: string) => COLUMN.has(k);
export const hazBox = (h: Hazard): Rect => ({ x: h.x - h.w / 2, y: isColumn(h.kind) ? h.y - h.h : h.y - h.h / 2, w: h.w, h: h.h });
function stepHazards(w: World) {
  const p = w.p;
  for (const h of w.haz) {
    if (h.delay > 0) { h.delay -= DT; if (h.delay <= 0) sfx(w, 'haz_' + h.kind); continue; }
    h.life -= DT; h.vx += h.ax * DT; h.vy += h.g * DT;
    if (h.homing && !h.friendly) {
      const a = Math.atan2(p.y - 24 - h.y, p.x - h.x), c = Math.atan2(h.vy, h.vx); let da = a - c; da = Math.atan2(Math.sin(da), Math.cos(da));
      const n = c + clamp(da, -h.homing * DT, h.homing * DT), v = Math.hypot(h.vx, h.vy); h.vx = Math.cos(n) * v; h.vy = Math.sin(n) * v;
    }
    h.x += h.vx * DT; h.y += h.vy * DT;
    if (h.friendly) { if (overlap(hazBox(h), bossBox(w.b)) && hurtBoss(w, 20, 20, h.x, h.y, true)) h.life = 0; continue; }
    if (h.kind === 'hammer') {
      if (h.ax * h.vx > 0 && Math.abs(h.x - w.b.x) < 24) { h.life = 0; w.b.armed = true; sfx(w, 'catch'); }
      if (h.x < 8 || h.x > ARENA - 8) { h.x = clamp(h.x, 8, ARENA - 8); h.vx = 0; }
      if (Math.abs(h.vx) < 12) h.hit = false; // the return trip can hit again
    }
    if (!h.hit && overlap(hazBox(h), playerBox(p)) && strikePlayer(w, h.dmg, h.vx ? h.x - Math.sign(h.vx) * 20 : p.x + p.face, h.red, h)) { h.hit = true; if (!h.pierce && !h.friendly) h.life = 0; }
    if (!isColumn(h.kind) && h.y > -6 && h.kind !== 'hammer' && h.kind !== 'ghost' && h.life > 0 && !h.friendly) { h.life = 0; w.ev.push({ t: 'poof', x: h.x, y: -4 }); if (h.kind === 'boulder') { sfx(w, 'boom'); w.ev.push({ t: 'shake', v: 0.2 }); } }
    if (h.x < -60 || h.x > ARENA + 60) h.life = 0;
  }
  w.haz = w.haz.filter(h => h.life > 0);
  if (!w.b.armed && !w.haz.some(h => h.kind === 'hammer')) w.b.armed = true;
}

export function step(w: World, inp: Input) {
  if (w.freeze > 0) { // hit-stop still records presses, so nothing the player does is lost
    w.freeze -= DT; for (const k of ['jump', 'attack', 'heavy', 'roll', 'heal'] as Button[]) if (inp[k] && !w.prev[k]) w.buf[k] = BUFFER;
    w.prev = { ...inp }; return;
  }
  if (!w.over) w.time += DT;
  stepPlayer(w, w.over === 'lose' ? {} : inp); stepBoss(w); stepHazards(w); w.prev = { ...inp };
}
