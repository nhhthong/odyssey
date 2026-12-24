import RIG from '../art/rig.json';

/** Angles in degrees for a figure facing left. Arms hang at 0 and swing forward-up as they grow; weapons point up at 0 and tip forward as they go negative. */
export interface Pose { arm: number; wep: number; armB: number; lean: number; dy: number; head: number }
type Joint = [number, number, number];
export type Rig = Record<string, Joint>;
export const rigOf = (id: string) => (RIG as unknown as Record<string, Rig>)[id];

const P = (arm: number, wep: number, armB: number, lean = 0, dy = 0, head = 0): Pose => ({ arm, wep, armB, lean, dy, head });
const POSES: Record<string, Pose> = {
  raise: P(165, 35, 30, 7, 0, 4), slam: P(56, -136, -20, -14, 4, -4), thrustBack: P(-45, -106, 50, 9, 2), thrust: P(64, -117, -30, -13, 3),
  sweepBack: P(-70, 105, 40, 7, 1), sweep: P(66, -124, -30, -12, 3), shield: P(-20, 8, 62, -10, 3), crouch: P(-30, 30, 25, -8, 12, 6), stomp: P(20, 20, 20, -4, 6),
  charge: P(-45, 60, 45, -20, 4), cast: P(150, 0, 140, 5, 0, 6), point: P(85, -60, 40, -8, 0), roar: P(120, 60, 110, 8, 0, 12), recoil: P(100, 95, 20, 16, 0, 8), stagger: P(12, -104, 14, -22, 12, -16),
};
export const poseFor = (id: string, name: string): Pose => { const r = rigOf(id); return POSES[name] ?? P(r.armF[2], r.weapon[2], r.armB[2]); };
export const lerpPose = (a: Pose, b: Pose, k: number): Pose => { const o = {} as Pose; for (const f of Object.keys(b) as (keyof Pose)[]) o[f] = a[f] + (b[f] - a[f]) * k; return o; };
