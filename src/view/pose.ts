import RIG from '../art/rig.json';

/**
 * Angles in degrees for a figure facing left. Arms hang at 0 and swing forward and up as they grow; `elb` bends the forearm further
 * the same way. Weapons point up at 0 and tip forward as they go negative.
 */
export interface Pose { arm: number; elb: number; wep: number; armB: number; elbB: number; lean: number; dy: number; head: number }
export type XY = [number, number];
export interface Rig { hip?: XY; thigh?: number; shin?: number; legs?: XY; torso: XY; cape?: XY; head: XY; armF: XY; armB: XY; up: number; fore: number; wl: number; rest: [number, number, number, number] }
export const rigOf = (id: string) => (RIG as unknown as Record<string, Rig>)[id];

const P = (arm: number, elb: number, wep: number, armB: number, elbB: number, lean = 0, dy = 0, head = 0): Pose => ({ arm, elb, wep, armB, elbB, lean, dy, head });
const POSES: Record<string, Pose> = {
  chainBack: P(-14, 30, 20, -70, 40, 9, 4), chain: P(-34, 30, 40, 84, 4, -14, 7),
  raise: P(150, 34, 38, 22, 40, 8, 0, 5), slam: P(50, 12, -134, -30, 24, -16, 9, -5), thrustBack: P(-62, 78, -100, 48, 30, 10, 5), thrust: P(60, 10, -114, -44, 30, -15, 9),
  sweepBack: P(-78, 20, 108, 40, 50, 8, 4), sweep: P(58, 22, -122, -40, 30, -13, 7), shield: P(-30, 50, 6, 58, 34, -12, 8), crouch: P(-44, 60, 34, 16, 60, -12, 18, 8), stomp: P(10, 40, 22, 18, 40, -4, 11),
  charge: P(-52, 40, 62, 40, 60, -24, 9), cast: P(132, 30, -4, 122, 40, 6, 0, 7), point: P(78, 10, -62, 24, 50, -9, 3), roar: P(96, 62, 70, 88, 66, 9, 5, 14), recoil: P(92, 40, 98, 10, 40, 18, 5, 9), stagger: P(6, 22, -108, 8, 24, -22, 19, -18), clap: P(74, 26, -30, 74, 28, -12, 6, -4),
};
export const poseFor = (id: string, name: string): Pose => { const [a, w, b, e] = rigOf(id).rest; return POSES[name] ?? P(a, e, w, b, 18); };
export const lerpPose = (a: Pose, b: Pose, k: number): Pose => { const o = {} as Pose; for (const f of Object.keys(b) as (keyof Pose)[]) o[f] = a[f] + (b[f] - a[f]) * k; return o; };
