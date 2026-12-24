/** Units: pixels and seconds. x runs 0..ARENA; y is 0 at the ground and negative upward. */
export const ARENA = 900;
export const DT = 1 / 60;

export interface Rect { x: number; y: number; w: number; h: number }
export const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Held buttons for one step. The sim finds the press edges itself. */
export interface Input { left?: boolean; right?: boolean; jump?: boolean; attack?: boolean; heavy?: boolean; roll?: boolean; block?: boolean; heal?: boolean }
export type Button = keyof Input;

/** x is measured forward from the boss's centre. `red` cannot be blocked or parried. */
export interface Hit extends Rect { dmg: number; red?: boolean }

export interface Step {
  t: number;
  pose: string;
  /** Forward speed in px/s. */
  move?: number;
  /** Keep turning toward the player. */
  track?: boolean;
  /** Telegraph: white can be blocked or parried, red must be dodged. */
  glint?: 'white' | 'red';
  hits?: Hit[];
  /** Jump arc of this height that ends on the player's position. */
  leap?: number;
  hide?: boolean;
  /** Running into a wall during this step stuns the boss. */
  wallStun?: boolean;
  on?: (w: World) => void;
}

/** 1: full health, 2: under 75%, 3: under 50%, 4: under 25%. */
export type Phase = 1 | 2 | 3 | 4;

export interface Attack {
  id: string;
  /** Distances to the player at which the boss will start it. */
  range: [number, number];
  weight: number;
  /** Shown to the player when the skill arrives. */
  name: string;
  /** First and last phase it is used in. A skill with `up` replaces that skill from its first phase on. */
  from?: Phase;
  up?: string;
  steps: Step[];
}

export interface BossDef {
  id: string; name: string; title: string; realm: string; intro: string; outro: string;
  hp: number; poise: number; w: number; h: number; speed: number; reach: number;
  /** Seconds of thought between attacks: [min, max]. */
  think: [number, number];
  attacks: Attack[];
}

export interface Hazard {
  id: number; kind: string; x: number; y: number; w: number; h: number;
  vx: number; vy: number; g: number; ax: number;
  /** Telegraph time left before it can hurt. */
  delay: number; delay0: number; life: number;
  dmg: number; red: boolean; reflect: boolean; pierce: boolean; homing: number;
  hit: boolean; friendly: boolean; fragile: boolean;
}

export interface Mods { hp: number; stamina: number; flasks: number; dmg: number; parry: number; rollCost: number; heavy: number; leech: number; regen: number; guard: number }
export const baseMods = (): Mods => ({ hp: 100, stamina: 100, flasks: 3, dmg: 1, parry: 0.16, rollCost: 20, heavy: 1, leech: 0, regen: 46, guard: 1 });

export type PState = 'idle' | 'run' | 'air' | 'roll' | 'attack' | 'heavy' | 'block' | 'hurt' | 'heal' | 'broken' | 'dead' | 'win';
export interface Player {
  x: number; y: number; vx: number; vy: number; face: 1 | -1;
  state: PState; t: number; combo: number; landed: boolean;
  hp: number; stamina: number; staDelay: number; flasks: number; invuln: number;
  blockT: number; blockCd: number; healed: boolean;
}
export interface Boss {
  def: BossDef; x: number; y: number; face: 1 | -1; hp: number; poise: number; poiseDelay: number;
  phase: Phase; attack: Attack | null; step: number; t: number; stepHit: boolean;
  state: 'intro' | 'think' | 'attack' | 'stagger' | 'roar' | 'dead';
  wait: number; last: string; pose: string; poseT: number; poseDur: number;
  leapFrom: number; leapTo: number; hidden: boolean; armed: boolean; walk: number;
}
export type Ev =
  | { t: 'sfx'; id: string }
  | { t: 'hit'; x: number; y: number; dmg: number; heavy: boolean; crit: boolean }
  | { t: 'parry' | 'block' | 'hurt' | 'dodge' | 'poof' | 'break'; x: number; y: number }
  | { t: 'glint'; red: boolean }
  | { t: 'shake'; v: number }
  | { t: 'phase'; n: Phase }
  | { t: 'stagger' | 'win' | 'lose' | 'heal' };

export interface World {
  time: number; freeze: number; p: Player; b: Boss; haz: Hazard[]; ev: Ev[]; mods: Mods;
  rng: () => number; prev: Input; buf: Partial<Record<Button, number>>; nextId: number; over: 'win' | 'lose' | null;
}
