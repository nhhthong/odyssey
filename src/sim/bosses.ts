import { ARENA, clamp } from './types.ts';
import type { BossDef, Hit, Step, World } from './types.ts';
import { spawn } from './world.ts';

const hit = (x0: number, x1: number, dmg: number, red = false, h = 100): Hit => ({ x: x0, y: -h, w: x1 - x0, h, dmg, red });
const wind = (pose: string, t: number, red = false, o: Partial<Step> = {}): Step => ({ t, pose, track: true, glint: red ? 'red' : 'white', ...o });
const rest = (t: number, pose = 'idle'): Step => ({ t, pose });
const shake = (w: World, v: number) => { w.ev.push({ t: 'shake', v }, { t: 'sfx', id: 'boom' }); };

const shock = (w: World, dir: number, off = 60, dmg = 16) => spawn(w, 'shock', w.b.x + dir * off, 0, { w: 24, h: 24, vx: dir * 270, life: 1.5, dmg, pierce: true });
const column = (w: World, kind: string, x: number, delay: number, dmg: number, width: number, life = 0.35, height = 230) =>
  spawn(w, kind, clamp(x, 20, ARENA - 20), 0, { w: width, h: height, delay, life, dmg, red: true, pierce: true });

// ------------------------------------------------------------ hazards by boss
const spearRain = (w: World, kind = 'spear', n = 7) => { for (let i = 0; i < n; i++) spawn(w, kind, clamp(w.p.x + (i % 2 ? 1 : -1) * (i ? 20 + i * 34 : 0), 20, ARENA - 20), -300, { w: 12, h: 60, vy: 620, delay: 0.55 + i * 0.13, dmg: 18, red: true }); };
const boulder = (w: World) => { const x = w.b.x + w.b.face * 30, T = 0.95; spawn(w, 'boulder', x, -130, { w: 28, h: 28, vx: clamp((w.p.x - x) / T, -520, 520), g: 700, vy: (130 - 24 - 0.5 * 700 * T * T) / T, dmg: 24, reflect: true }); };
const boulderRain = (w: World) => { for (let i = 0; i < 9; i++) spawn(w, 'boulder', i % 3 === 0 ? clamp(w.p.x + (w.rng() - 0.5) * 60, 20, ARENA - 20) : 40 + w.rng() * (ARENA - 80), -310, { w: 28, h: 28, vy: 80, g: 620, delay: 0.7 + i * 0.22, dmg: 22, reflect: true }); };
const souls = (w: World, n = 3) => { for (let i = 0; i < n; i++) { const a = Math.atan2(-24 + 80, w.p.x - w.b.x) + (i - (n - 1) / 2) * 0.3; spawn(w, 'soul', w.b.x + w.b.face * 24, -80, { w: 18, h: 14, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, delay: i * 0.16, life: 3, homing: 0.9, dmg: 15, reflect: true, fragile: true }); } };
const march = (kind: string, n: number, gap: number, dmg: number, first = 0.42) => (w: World) => { for (let i = 0; i < n; i++) column(w, kind, w.b.x + w.b.face * (70 + i * gap), first + i * 0.13, dmg, 30, 0.3, kind === 'sand' ? 90 : 300); };
const comb = (kind: string, gap: number, dmg: number, delay: number) => (w: World) => { const o = w.rng() * gap; for (let k = 0; k < 2; k++) for (let x = o + (k * gap) / 2 - gap; x < ARENA; x += gap) if (x > 10) column(w, kind, x, delay + k * 0.8, dmg, 34, 0.32, kind === 'sand' ? 90 : 300); };
const chase = (kind: string, n: number, every: number, dmg: number, delay: number): Step[] => Array.from({ length: n }, () => ({ t: every, pose: 'cast', track: true, on: (w: World) => { column(w, kind, w.p.x + w.p.vx * 0.12, delay, dmg, 34, 0.32, 300); } }));
const wave = (from: 'boss' | 1 | -1) => (w: World) => { const dir = from === 'boss' ? w.b.face : -from; spawn(w, 'wave', from === 'boss' ? w.b.x + dir * 40 : from === 1 ? ARENA + 20 : -20, 0, { w: 30, h: 42, vx: dir * 265, life: 4, dmg: 24, red: true, pierce: true }); };
const bubbles = (w: World) => { for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.5; spawn(w, 'bubble', w.b.x, -110, { w: 18, h: 18, vx: Math.cos(a) * 150, vy: Math.sin(a) * 60 - 20, homing: 1.7, life: 4.2, delay: i * 0.12, dmg: 13, reflect: true, fragile: true }); } };
const hammer = (w: World) => { w.b.armed = false; spawn(w, 'hammer', w.b.x + w.b.face * 30, -34, { w: 30, h: 30, vx: w.b.face * 620, ax: -w.b.face * 720, life: 4, dmg: 22, pierce: true }); };
const flame = (w: World, dir: number) => spawn(w, 'flame', w.b.x + dir * 110, -26, { w: 34, h: 26, vx: dir * 430, life: 0.9, dmg: 14, reflect: true });
const crescent = (w: World) => spawn(w, 'crescent', w.b.x + w.b.face * 60, -26, { w: 20, h: 40, vx: w.b.face * 330, life: 1.6, dmg: 14, reflect: true });
/** Two ranks of spears close in from alternating sides, each leaving one gap to stand in. */
const phalanx = (w: World) => { const gap = clamp(w.p.x + (w.rng() - 0.5) * 200, 90, ARENA - 90); for (let k = 0; k < 2; k++) { const g = k ? clamp(gap + (gap > ARENA / 2 ? -150 : 150), 60, ARENA - 60) : gap; for (let x = 20; x < ARENA; x += 38) if (Math.abs(x - g) > 46) spawn(w, 'spear', x, -300, { w: 12, h: 60, vy: 640, delay: 0.95 + k * 0.95, dmg: 20, red: true }); } };
const pack = (w: World) => { const s = w.rng() < 0.5 ? 1 : -1; for (let i = 0; i < 4; i++) { const d = i % 2 ? s : -s; spawn(w, 'ghost', d > 0 ? -30 : ARENA + 30, -20, { w: 44, h: 34, vx: d * 400, delay: 0.3 + i * 0.62, life: 3, dmg: 16, pierce: true }); } };
const blink = (w: World) => { w.ev.push({ t: 'poof', x: w.b.x, y: -60 }); };
const appear = (w: World) => { const side = w.p.x < 130 ? 1 : w.p.x > ARENA - 130 ? -1 : -w.p.face; w.b.x = clamp(w.p.x + side * 66, 40, ARENA - 40); w.b.face = (w.p.x > w.b.x ? 1 : -1); w.ev.push({ t: 'poof', x: w.b.x, y: -60 }); };

export const BOSSES: BossDef[] = [
  {
    id: 'sp', name: 'ENYALIOS', title: 'The Spartan Colossus', realm: 'Greece · The Hot Gates',
    intro: 'Ten years of war were not enough. A son of Ares bars the road to Ithaca.', outro: 'The greatest spear in Greece is broken.',
    hp: 460, poise: 95, w: 54, h: 134, speed: 62, reach: 92, think: [0.55, 1.0],
    attacks: [
      { id: 'thrust', name: 'Heartpiercer', range: [0, 190], weight: 3, steps: [wind('thrustBack', 0.58), { t: 0.16, pose: 'thrust', move: 420, hits: [hit(-20, 118, 20)] }, rest(0.5, 'thrust')] },
      { id: 'slam', name: 'Spear Cleave', range: [0, 160], weight: 2.4, steps: [wind('raise', 0.74), { t: 0.13, pose: 'slam', move: 120, hits: [hit(-20, 112, 26)], on: w => { shock(w, w.b.face, 80); shake(w, 0.45); } }, rest(0.72, 'slam')] },
      { id: 'double', name: 'Twin Slash', range: [0, 150], weight: 2.4, steps: [wind('sweepBack', 0.52), { t: 0.14, pose: 'sweep', move: 160, hits: [hit(-30, 116, 16)] }, wind('sweepBack', 0.4), { t: 0.14, pose: 'sweep', move: 200, hits: [hit(-30, 116, 18)] }, rest(0.6, 'sweep')] },
      { id: 'bash', name: 'Shield Bash', range: [110, 420], weight: 2, steps: [wind('shield', 0.64, true), { t: 0.55, pose: 'shield', move: 440, hits: [hit(-20, 48, 24, true)] }, rest(0.85)] },
      { id: 'leap', name: 'Skyfall', range: [170, 600], weight: 2.2, steps: [wind('crouch', 0.5), { t: 0.68, pose: 'raise', leap: 120 }, { t: 0.13, pose: 'slam', hits: [hit(-60, 80, 26)], on: w => { shock(w, 1); shock(w, -1); shake(w, 0.6); } }, rest(0.78, 'slam')] },
      { id: 'triple', name: 'Triple Thrust', from: 2, range: [0, 230], weight: 3, steps: [wind('thrustBack', 0.55), { t: 0.14, pose: 'thrust', move: 420, hits: [hit(-20, 118, 16)] }, wind('thrustBack', 0.32), { t: 0.14, pose: 'thrust', move: 420, hits: [hit(-20, 118, 16)] }, wind('thrustBack', 0.56), { t: 0.18, pose: 'thrust', move: 560, hits: [hit(-20, 118, 24)] }, rest(0.75, 'thrust')] },
      { id: 'rain', name: 'Spear Rain', from: 3, range: [100, 900], weight: 2.4, steps: [{ ...wind('roar', 0.7, true), on: w => spearRain(w) }, rest(0.8, 'cast')] },
      { id: 'thrust2', up: 'thrust', name: 'Heartpiercer: Fire Wave', from: 2, range: [0, 230], weight: 3, steps: [wind('thrustBack', 0.56), { t: 0.17, pose: 'thrust', move: 480, hits: [hit(-20, 124, 22)], on: w => { flame(w, w.b.face); } }, rest(0.52, 'thrust')] },
      { id: 'slam2', up: 'slam', name: 'Spear Cleave: Earthquake', from: 3, range: [0, 190], weight: 2.6, steps: [wind('raise', 0.74), { t: 0.13, pose: 'slam', move: 140, hits: [hit(-20, 118, 26)], on: w => { shock(w, 1, 80); shock(w, -1, 40); shake(w, 0.6); } }, { t: 0.34, pose: 'slam', on: w => shock(w, w.b.face, 80) }, { t: 0.34, pose: 'slam', on: w => shock(w, w.b.face, 80) }, rest(0.6, 'slam')] },
      { id: 'leap2', up: 'leap', name: 'Skyfall: Double Drop', from: 4, range: [120, 700], weight: 2.6, steps: [wind('crouch', 0.46), { t: 0.62, pose: 'raise', leap: 120 }, { t: 0.13, pose: 'slam', hits: [hit(-60, 80, 22)], on: w => { shock(w, 1); shock(w, -1); shake(w, 0.6); } }, wind('crouch', 0.4), { t: 0.6, pose: 'raise', leap: 140 }, { t: 0.13, pose: 'slam', hits: [hit(-60, 80, 26)], on: w => { shock(w, 1); shock(w, -1); shake(w, 0.8); } }, rest(0.95, 'slam')] },
      { id: 'phalanx', name: 'Phalanx of Death', from: 4, range: [0, 900], weight: 2.4, steps: [{ ...wind('roar', 0.6, true), on: phalanx }, { t: 1.7, pose: 'cast' }, rest(0.5)] },
    ],
  },
  {
    id: 'cy', name: 'POLYPHEMUS', title: 'The One-Eyed', realm: 'Greece · Cave of the Cyclops',
    intro: '“My name is Nobody.” The beast ate six of your men, and it is still hungry.', outro: 'The eye has closed. Poseidon hears his son scream.',
    hp: 560, poise: 120, w: 80, h: 132, speed: 52, reach: 88, think: [0.6, 1.1],
    attacks: [
      { id: 'slam', name: 'Club Smash', range: [0, 170], weight: 3, steps: [wind('raise', 0.84), { t: 0.13, pose: 'slam', move: 100, hits: [hit(-10, 122, 30)], on: w => { shock(w, w.b.face, 100, 18); shake(w, 0.6); } }, rest(0.85, 'slam')] },
      { id: 'sweep', name: 'Club Sweep', range: [0, 170], weight: 2.6, steps: [wind('sweepBack', 0.62), { t: 0.16, pose: 'sweep', move: 150, hits: [hit(-40, 124, 24)] }, rest(0.66, 'sweep')] },
      { id: 'stomp', name: 'Ground Stomp', range: [0, 90], weight: 2.4, steps: [wind('crouch', 0.56, true), { t: 0.14, pose: 'stomp', hits: [hit(-95, 95, 22, true, 22)], on: w => shake(w, 0.6) }, rest(0.55)] },
      { id: 'boulder', name: 'Boulder Throw', range: [170, 900], weight: 3, steps: [wind('raise', 0.66), { t: 0.2, pose: 'slam', on: boulder }, rest(0.5)] },
      { id: 'charge', name: 'Raging Charge', range: [150, 900], weight: 2.4, steps: [wind('crouch', 0.8, true), { t: 1.35, pose: 'charge', move: 400, wallStun: true, hits: [hit(-30, 58, 28, true)] }, rest(0.8)] },
      { id: 'triple', name: 'Triple Smash', from: 3, range: [0, 220], weight: 3, steps: [wind('raise', 0.66), { t: 0.12, pose: 'slam', move: 260, hits: [hit(-10, 122, 22)], on: w => shake(w, 0.4) }, wind('raise', 0.46), { t: 0.12, pose: 'slam', move: 260, hits: [hit(-10, 122, 22)], on: w => shake(w, 0.4) }, wind('raise', 0.85), { t: 0.13, pose: 'slam', move: 200, hits: [hit(-10, 122, 34)], on: w => { shock(w, 1, 90, 18); shock(w, -1, 60, 18); shake(w, 0.8); } }, rest(1.0, 'slam')] },
      { id: 'rain', name: 'Cave-In', from: 4, range: [0, 900], weight: 2, steps: [{ ...wind('crouch', 0.5, true) }, { t: 0.2, pose: 'stomp', on: w => { shake(w, 0.8); boulderRain(w); } }, rest(1.1, 'roar')] },
      { id: 'boulder2', up: 'boulder', name: 'Boulder Throw: Barrage', from: 2, range: [150, 900], weight: 3, steps: [wind('raise', 0.62), { t: 0.2, pose: 'slam', on: boulder }, wind('raise', 0.36), { t: 0.2, pose: 'slam', on: boulder }, wind('raise', 0.5), { t: 0.2, pose: 'slam', on: boulder }, rest(0.6)] },
      { id: 'chain', name: 'Shackle Lash', from: 2, range: [0, 210], weight: 2.2, steps: [wind('chainBack', 0.6, true), { t: 0.18, pose: 'chain', move: 200, hits: [hit(-20, 170, 20, true, 60)] }, rest(0.75, 'chain')] },
      { id: 'charge2', up: 'charge', name: 'Raging Charge: Turnabout', from: 3, range: [130, 900], weight: 2.4, steps: [wind('crouch', 0.74, true), { t: 0.95, pose: 'charge', move: 430, wallStun: true, hits: [hit(-30, 58, 26, true)] }, wind('crouch', 0.5, true), { t: 1.2, pose: 'charge', move: 450, wallStun: true, hits: [hit(-30, 58, 28, true)] }, rest(0.85)] },
      { id: 'stomp2', up: 'stomp', name: 'Ground Stomp: Aftershock', from: 4, range: [0, 130], weight: 2.6, steps: [wind('crouch', 0.52, true), { t: 0.14, pose: 'stomp', hits: [hit(-95, 95, 20, true, 22)], on: w => { shake(w, 0.6); shock(w, 1, 70); shock(w, -1, 70); } }, wind('crouch', 0.62, true), { t: 0.14, pose: 'stomp', hits: [hit(-105, 105, 22, true, 22)], on: w => { shake(w, 0.8); shock(w, 1, 70); shock(w, -1, 70); } }, rest(0.7)] },
    ],
  },
  {
    id: 'an', name: 'ANUBIS', title: 'The Weigher of Souls', realm: 'Egypt · Temple of Sand',
    intro: 'Storms drove your ship to the Nile. Here your heart must weigh less than a feather.', outro: 'The scales tip toward the living.',
    hp: 560, poise: 95, w: 46, h: 126, speed: 88, reach: 86, think: [0.4, 0.8],
    attacks: [
      { id: 'combo', name: 'Blade Flurry', range: [0, 150], weight: 3, steps: [wind('raise', 0.46), { t: 0.12, pose: 'slam', move: 220, hits: [hit(-20, 104, 15)] }, wind('sweepBack', 0.3), { t: 0.12, pose: 'sweep', move: 220, hits: [hit(-20, 104, 15)] }, wind('raise', 0.52), { t: 0.12, pose: 'slam', move: 280, hits: [hit(-20, 104, 22)] }, rest(0.6, 'slam')] },
      { id: 'dash', name: 'Sand Dash', range: [120, 480], weight: 2.6, steps: [wind('sweepBack', 0.54), { t: 0.3, pose: 'sweep', move: 920, hits: [hit(-20, 80, 22)] }, rest(0.58, 'sweep')] },
      { id: 'blink', name: 'Vanish', range: [90, 900], weight: 2.6, steps: [{ t: 0.5, pose: 'cast', hide: true, on: blink }, { ...wind('raise', 0.46), on: appear }, { t: 0.12, pose: 'slam', move: 160, hits: [hit(-20, 104, 22)] }, rest(0.62, 'slam')] },
      { id: 'souls', name: 'Summon Souls', range: [150, 900], weight: 2.2, steps: [wind('cast', 0.6), { t: 0.5, pose: 'point', on: w => souls(w) }, rest(0.45)] },
      { id: 'sand', name: 'Sand Spikes', range: [60, 700], weight: 2, steps: [{ ...wind('cast', 0.5, true) }, { t: 0.5, pose: 'point', on: march('sand', 9, 48, 20) }, rest(0.5)] },
      { id: 'judge', name: 'Judgement', from: 3, range: [0, 900], weight: 2.4, steps: [{ ...wind('roar', 0.5, true), on: comb('sand', 116, 20, 0.85) }, { t: 1.3, pose: 'cast' }, rest(0.4)] },
      { id: 'blink2', up: 'blink', name: 'Double Vanish', from: 3, range: [0, 900], weight: 2.8, steps: [{ t: 0.42, pose: 'cast', hide: true, on: blink }, { ...wind('raise', 0.44), on: appear }, { t: 0.12, pose: 'slam', move: 160, hits: [hit(-20, 104, 16)] }, rest(0.16, 'slam'), { t: 0.4, pose: 'cast', hide: true, on: blink }, { ...wind('sweepBack', 0.48), on: appear }, { t: 0.13, pose: 'sweep', move: 260, hits: [hit(-20, 104, 22)] }, rest(0.75, 'sweep')] },
      { id: 'souls2', up: 'souls', name: 'Summon Souls: Five Shades', from: 2, range: [130, 900], weight: 2.2, steps: [wind('cast', 0.55), { t: 0.6, pose: 'point', on: w => souls(w, 5) }, rest(0.5)] },
      { id: 'cross', name: 'Cross Slash', from: 2, range: [0, 170], weight: 2.4, steps: [wind('raise', 0.5), { t: 0.12, pose: 'slam', move: 300, hits: [hit(-20, 108, 16)], on: w => crescent(w) }, wind('sweepBack', 0.38), { t: 0.12, pose: 'sweep', move: 200, hits: [hit(-20, 108, 16)], on: w => crescent(w) }, rest(0.62, 'sweep')] },
      { id: 'dash2', up: 'dash', name: 'Sand Dash: Triple Shadow', from: 4, range: [90, 700], weight: 2.8, steps: [wind('sweepBack', 0.5), { t: 0.28, pose: 'sweep', move: 940, hits: [hit(-20, 80, 16)] }, wind('sweepBack', 0.42), { t: 0.28, pose: 'sweep', move: 940, hits: [hit(-20, 80, 16)] }, wind('sweepBack', 0.5), { t: 0.3, pose: 'sweep', move: 960, hits: [hit(-20, 80, 22)] }, rest(0.85, 'sweep')] },
      { id: 'pack', name: 'Hounds of Duat', from: 4, range: [0, 900], weight: 2.4, steps: [{ ...wind('roar', 0.6), on: pack }, { t: 1.8, pose: 'cast' }, rest(0.45)] },
    ],
  },
  {
    id: 'th', name: 'THOR', title: 'The Thunderer', realm: 'The North · Peaks of Jötunheim',
    intro: 'The north wind carried you too far. Odin’s son has never lost a challenge.', outro: '“Well fought, man of Ithaca.” The thunder falls silent.',
    hp: 680, poise: 130, w: 62, h: 126, speed: 70, reach: 74, think: [0.45, 0.9],
    attacks: [
      { id: 'hammer', name: 'Hammer Throw', range: [140, 900], weight: 2.8, steps: [wind('sweepBack', 0.58), { t: 0.2, pose: 'sweep', on: hammer }, rest(1.3, 'point')] },
      { id: 'slam', name: 'Thunder Slam', range: [0, 130], weight: 3, steps: [wind('raise', 0.7), { t: 0.13, pose: 'slam', move: 300, hits: [hit(-20, 88, 26)], on: w => { shake(w, 0.5); march('bolt', 3, 60, 18, 0.45)(w); } }, rest(0.75, 'slam')] },
      { id: 'spin', name: 'Hammer Spin', range: [0, 200], weight: 2.4, steps: [wind('sweepBack', 0.56), { t: 0.15, pose: 'sweep', move: 260, hits: [hit(-50, 84, 14)] }, { t: 0.2, pose: 'sweepBack', move: 180 }, { t: 0.15, pose: 'sweep', move: 260, hits: [hit(-50, 84, 14)] }, { t: 0.2, pose: 'sweepBack', move: 180 }, { t: 0.15, pose: 'sweep', move: 260, hits: [hit(-50, 84, 18)] }, rest(0.8, 'sweep')] },
      { id: 'leap', name: 'Thunderfall', range: [160, 700], weight: 2.4, steps: [wind('crouch', 0.5, true), { t: 0.7, pose: 'raise', leap: 150 }, { t: 0.13, pose: 'slam', hits: [hit(-70, 88, 30, true)], on: w => { shake(w, 0.8); column(w, 'bolt', w.b.x + 110, 0.4, 18, 30, 0.3, 300); column(w, 'bolt', w.b.x - 110, 0.4, 18, 30, 0.3, 300); } }, rest(0.85, 'slam')] },
      { id: 'bolts', name: 'Call Lightning', range: [100, 900], weight: 2.2, steps: [{ ...wind('cast', 0.5, true) }, ...chase('bolt', 4, 0.42, 20, 0.6), rest(0.6)] },
      { id: 'storm', name: 'Lightning Storm', from: 3, range: [0, 900], weight: 2.4, steps: [{ ...wind('roar', 0.6, true), on: comb('bolt', 130, 22, 0.95) }, { t: 1.4, pose: 'cast' }, rest(0.35)] },
      { id: 'combo', up: 'slam', name: 'Thunder Combo', from: 3, range: [0, 170], weight: 3.2, steps: [wind('raise', 0.5), { t: 0.12, pose: 'slam', move: 300, hits: [hit(-20, 88, 18)] }, wind('sweepBack', 0.34), { t: 0.13, pose: 'sweep', move: 320, hits: [hit(-30, 88, 18)] }, wind('raise', 0.7), { t: 0.13, pose: 'slam', move: 360, hits: [hit(-20, 88, 28)], on: w => { shake(w, 0.7); march('bolt', 5, 60, 18, 0.4)(w); } }, rest(0.9, 'slam')] },
      { id: 'hammer2', up: 'hammer', name: 'Hammer Throw: Lightning Rod', from: 2, range: [120, 900], weight: 2.8, steps: [wind('sweepBack', 0.56), { t: 0.2, pose: 'sweep', on: hammer }, { t: 0.5, pose: 'point' }, { t: 0.4, pose: 'point', on: w => { column(w, 'bolt', w.p.x, 0.6, 18, 34, 0.32, 300); } }, rest(0.5, 'point')] },
      { id: 'clap', name: 'Thunderclap', from: 2, range: [0, 150], weight: 2.2, steps: [wind('cast', 0.6, true), { t: 0.16, pose: 'clap', hits: [hit(-90, 90, 20, true)], on: w => { shake(w, 0.7); w.ev.push({ t: 'poof', x: w.b.x, y: -30 }); } }, rest(0.7, 'clap')] },
      { id: 'spin2', up: 'spin', name: 'Hammer Spin: Gale', from: 4, range: [0, 260], weight: 2.6, steps: [wind('sweepBack', 0.54), ...Array.from({ length: 4 }, (_, i): Step[] => [{ t: 0.15, pose: 'sweep', move: 330, hits: [hit(-50, 90, 13)], on: i % 2 ? w => column(w, 'bolt', w.b.x + w.b.face * 120, 0.5, 16, 30, 0.3, 300) : undefined }, { t: 0.21, pose: 'sweepBack', move: 220, track: i === 1 }]).flat(), { t: 0.15, pose: 'sweep', move: 330, hits: [hit(-50, 90, 20)] }, rest(0.95, 'sweep')] },
      { id: 'ragnarok', name: 'Ragnarök', from: 4, range: [0, 900], weight: 2.6, steps: [{ ...wind('crouch', 0.6, true) }, { t: 0.5, pose: 'raise', leap: 240 }, { t: 0.14, pose: 'slam', hits: [hit(-80, 92, 32, true)], on: w => { shake(w, 1); for (let i = 1; i <= 5; i++) { column(w, 'bolt', w.b.x + i * 88, 0.36 + i * 0.12, 20, 34, 0.3, 300); column(w, 'bolt', w.b.x - i * 88, 0.36 + i * 0.12, 20, 34, 0.3, 300); } } }, rest(1.15, 'slam')] },
    ],
  },
  {
    id: 'po', name: 'POSEIDON', title: 'The Earth-Shaker', realm: 'The Last Sea · Sunken Temple',
    intro: 'Ithaca is on the horizon. Between you and home lies all the fury of the sea.', outro: 'The sea is calm. After twenty years, Odysseus comes home.',
    hp: 690, poise: 125, w: 66, h: 128, speed: 72, reach: 92, think: [0.4, 0.8],
    attacks: [
      { id: 'thrust', name: 'Twin Trident', range: [0, 200], weight: 3, steps: [wind('thrustBack', 0.52), { t: 0.15, pose: 'thrust', move: 460, hits: [hit(-20, 122, 22)] }, wind('thrustBack', 0.42), { t: 0.15, pose: 'thrust', move: 460, hits: [hit(-20, 122, 22)] }, rest(0.6, 'thrust')] },
      { id: 'sweep', name: 'Tidal Sweep', range: [0, 160], weight: 2.4, steps: [wind('sweepBack', 0.6), { t: 0.15, pose: 'sweep', move: 180, hits: [hit(-50, 122, 20)] }, wind('raise', 0.52), { t: 0.13, pose: 'slam', move: 180, hits: [hit(-20, 118, 23)], on: w => shake(w, 0.5) }, rest(0.7, 'slam')] },
      { id: 'wave', name: 'Raging Wave', range: [120, 900], weight: 2.6, steps: [{ ...wind('cast', 0.6, true) }, { t: 0.55, pose: 'point', on: wave('boss') }, { t: 0.45, pose: 'point', on: wave('boss') }, rest(0.45)] },
      { id: 'spouts', name: 'Waterspout', range: [90, 900], weight: 2.2, steps: [{ ...wind('cast', 0.45, true) }, ...chase('spout', 4, 0.44, 22, 0.62), rest(0.5)] },
      { id: 'bubbles', name: 'Sea Bubbles', range: [130, 900], weight: 2, steps: [wind('cast', 0.55), { t: 0.6, pose: 'roar', on: bubbles }, rest(0.6)] },
      { id: 'flood', name: 'Flood Rush', range: [140, 560], weight: 2.4, steps: [wind('crouch', 0.58, true), { t: 0.48, pose: 'thrust', move: 680, hits: [hit(-30, 100, 26, true)] }, rest(0.8, 'thrust')] },
      { id: 'maelstrom', name: 'Maelstrom', from: 3, range: [0, 900], weight: 2.4, steps: [{ ...wind('roar', 0.7, true) }, { t: 0.95, pose: 'cast', on: wave(1) }, { t: 0.95, pose: 'cast', on: wave(-1) }, { t: 0.95, pose: 'cast', on: wave(1) }, { t: 0.7, pose: 'cast', on: w => { wave(-1)(w); } }, rest(0.6)] },
      { id: 'pillars', name: 'Nine Pillars', from: 2, range: [0, 900], weight: 2.2, steps: [{ ...wind('roar', 0.6, true), on: comb('spout', 124, 22, 0.95) }, { t: 1.4, pose: 'cast' }, rest(0.35)] },
      { id: 'fury', up: 'thrust', name: 'Wrath of the Sea', from: 3, range: [0, 220], weight: 3, steps: [wind('thrustBack', 0.5), { t: 0.14, pose: 'thrust', move: 440, hits: [hit(-20, 122, 18)] }, wind('sweepBack', 0.36), { t: 0.14, pose: 'sweep', move: 260, hits: [hit(-50, 122, 18)] }, wind('raise', 0.66), { t: 0.13, pose: 'slam', move: 260, hits: [hit(-20, 118, 30)], on: w => { shake(w, 0.8); march('spout', 4, 74, 20, 0.45)(w); } }, rest(0.95, 'slam')] },
      { id: 'spouts2', up: 'spouts', name: 'Waterspout: Twins', from: 2, range: [70, 900], weight: 2.2, steps: [{ ...wind('cast', 0.45, true) }, ...Array.from({ length: 4 }, (_, i): Step => ({ t: 0.5, pose: 'cast', track: true, on: w => { column(w, 'spout', w.p.x, 0.64, 20, 34, 0.32, 300); column(w, 'spout', w.p.x + (i % 2 ? 1 : -1) * 92, 0.64, 20, 34, 0.32, 300); } })), rest(0.5)] },
      { id: 'wave2', up: 'wave', name: 'Raging Wave: Three Swells', from: 4, range: [90, 900], weight: 2.6, steps: [{ ...wind('cast', 0.55, true) }, { t: 0.6, pose: 'point', on: wave('boss') }, { t: 0.85, pose: 'point', on: wave('boss') }, { t: 0.5, pose: 'point', on: wave('boss') }, rest(0.45)] },
      { id: 'tridents', name: 'Trident Rain', from: 4, range: [0, 900], weight: 2.4, steps: [{ ...wind('roar', 0.6, true), on: w => spearRain(w, 'trident', 9) }, { t: 1.2, pose: 'cast' }, rest(0.4)] },
    ],
  },
];

export interface Boon { id: string; name: string; text: string; apply: (m: import('./types.ts').Mods) => void }
export const BOONS: Boon[] = [
  { id: 'heart', name: 'Heart of Ithaca', text: '+30 max health', apply: m => { m.hp += 30; } },
  { id: 'wind', name: 'Aeolus’ Bag of Winds', text: '+30 stamina, 15% faster recovery', apply: m => { m.stamina += 30; m.regen *= 1.15; } },
  { id: 'nectar', name: 'Calypso’s Nectar', text: '+1 nectar flask', apply: m => { m.flasks += 1; } },
  { id: 'bronze', name: 'Hephaestus’ Spearhead', text: '+20% damage', apply: m => { m.dmg *= 1.2; } },
  { id: 'aegis', name: 'Shard of the Aegis', text: '45% wider parry window', apply: m => { m.parry *= 1.45; } },
  { id: 'hermes', name: 'Sandals of Hermes', text: 'Rolls cost 35% less stamina', apply: m => { m.rollCost *= 0.65; } },
  { id: 'ares', name: 'Wrath of Ares', text: 'Heavy attacks wind up 35% faster', apply: m => { m.heavy *= 0.65; } },
  { id: 'athena', name: 'Athena’s Whisper', text: 'Parries restore 9 health', apply: m => { m.leech += 9; } },
  { id: 'ajax', name: 'Ajax’s Tower Shield', text: 'Blocking costs 40% less stamina', apply: m => { m.guard *= 0.6; } },
];
