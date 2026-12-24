import { createWorld, step, hitBox, playerBox, hazBox, isColumn, bossTempo, ROLL } from '../src/sim/world.ts';
import { baseMods, overlap, ARENA, DT } from '../src/sim/types.ts';
import type { BossDef, Input, Mods, World } from '../src/sim/types.ts';

/** skill 0..1: chance to react to a given threat at all, plus a human-size timing error. */
export function fight(def: BossDef, seed: number, skill: number, mods: Mods = baseMods(), style: 'mixed' | 'mash' | 'turtle' = 'mixed') {
  const w = createWorld(def, mods, seed); const rnd = createWorld(def, mods, seed + 999).rng;
  let seen = '', plan: 'roll' | 'block' | 'jump' | 'fail' = 'roll', err = 0; const hz = new Map<number, { ok: boolean; err: number }>(); let hold = 0, rollCd = 0; const by: Record<string, number> = {}; let hp = w.p.hp;
  for (let i = 0; i < 60 * 400 && !w.over; i++) {
    const p = w.p, b = w.b, inp: Input = {}; const dx = b.x - p.x, ad = Math.abs(dx), to = dx > 0 ? 'right' : 'left', away = dx > 0 ? 'left' : 'right'; rollCd -= DT;
    const press = (k: keyof Input) => { if (!w.prev[k]) inp[k] = true; };
    if (style === 'mash') { if (ad > 50) inp[to] = true; press('attack'); }
    else if (style === 'turtle') { inp.block = b.state !== 'stagger' && !(b.state === 'think' && b.wait > 0.4); if (!inp.block) press('attack'); if (ad > 60) inp[to] = true; }
    else {
      let danger = false;
      if (b.state === 'attack' && b.attack) {
        const s = b.attack.steps[b.step], n = b.attack.steps[b.step + 1];
        const act = s.hits && !b.stepHit ? s : n?.hits ? n : null, eta = act === s ? 0 : (s.t - b.t) / bossTempo(b);
        if (act) {
          const key = `${b.attack.id}${b.step + (act === s ? 0 : 1)}${b.last}${Math.floor(w.time - b.t)}`;
          if (key !== seen) { seen = key; err = (rnd() - 0.5) * 0.16 * (1.35 - skill); const red = act.hits![0].red; plan = rnd() > skill ? 'fail' : act.hits![0].h < 30 ? 'jump' : red || p.stamina < 25 ? 'roll' : rnd() < 0.4 ? 'block' : 'roll'; }
          const reachable = act.hits!.some(h => { const r = hitBox(b, h); r.w += (act.move ?? 0) * act.t; if (b.face < 0) r.x -= (act.move ?? 0) * act.t; return overlap(r, playerBox(p)); });
          if (reachable) { danger = true; const lead = plan === 'jump' ? 0.14 : 0.09; if (eta < lead + err) { if (plan === 'roll' && rollCd <= 0) { inp[to] = true; press('roll'); rollCd = 0.5; } if (plan === 'block') hold = 0.3; if (plan === 'jump') inp.jump = true; } }
        }
      }
      for (const h of w.haz) {
        if (!hz.has(h.id)) hz.set(h.id, { ok: rnd() < skill, err: (rnd() - 0.5) * 0.12 * (1.35 - skill) }); const k = hz.get(h.id)!; if (!k.ok || h.hit || h.friendly) continue;
        const box = hazBox(h), rel = h.vx - p.vx, gap = Math.abs(h.x - p.x) - h.w / 2 - 10; const over = Math.abs(h.x - p.x) < h.w / 2 + 14;
        const eta = h.delay > 0 && isColumn(h.kind) && !h.vx ? (over ? h.delay : 9) : h.delay > 0 ? 9 : h.vx && Math.sign(p.x - h.x) === Math.sign(h.vx) ? gap / Math.max(60, Math.abs(rel)) : over && h.vy > 0 ? (-44 - (box.y + box.h)) / h.vy : over && !h.vx ? 0 : 9;
        if (eta < 0.55 && over && !h.vx) danger = true;
        if (eta < 0.5 && isColumn(h.kind) && !h.vx && over) { inp[p.x > h.x ? 'right' : 'left'] = true; if (eta < 0.12 && rollCd <= 0) { press('roll'); rollCd = 0.5; } }
        else if (eta < 0.1 + k.err && rollCd <= 0) { danger = true; inp[h.vx > 0 ? 'left' : 'right'] = true; press('roll'); rollCd = 0.5; }
      }
      if (hold > 0) { hold -= DT; inp.block = true; }
      else if (!danger && !inp.roll) {
        const open = b.state === 'stagger' || (b.state === 'think' && b.wait > 0.35) || (b.state === 'attack' && b.step === b.attack!.steps.length - 1 && b.attack!.steps[b.step].t - b.t > 0.35);
        if (p.hp < 50 && p.flasks && (open || ad > 220)) press('heal');
        else if (b.hidden) { /* wait */ }
        else if (ad > 64) inp[to] = true;
        else if (open && p.stamina > 22) { if (p.face !== Math.sign(dx)) inp[to] = true; b.state === 'stagger' && b.t < 2.3 && p.stamina > 40 ? press('heavy') : press('attack'); }
        else if (!open && b.state === 'think' && ad < 50) inp[away] = true;
      }
    }
    const atk = b.attack?.id; step(w, inp);
    if (w.p.hp < hp) { const k = atk ?? 'haz'; by[k] = (by[k] ?? 0) + hp - w.p.hp; } hp = w.p.hp; w.ev.length = 0;
  }
  return { won: w.over === 'win', time: w.time, hp: w.p.hp, bossHp: w.b.hp / def.hp, by, w };
}
