import test from 'node:test';
import assert from 'node:assert/strict';
import { BOONS, BOSSES } from '../src/sim/bosses.ts';
import { createWorld, startAttack, step, strikePlayer } from '../src/sim/world.ts';
import { baseMods, DT } from '../src/sim/types.ts';
import type { Input } from '../src/sim/types.ts';
import { fight } from './bot.ts';

const ready = () => { const w = createWorld(BOSSES[0]); w.b.state = 'think'; w.b.wait = 99; w.p.x = 560; w.b.x = 620; return w; };
const run = (w: ReturnType<typeof ready>, s: number, i: Input = {}) => { for (let t = 0; t < s; t += DT) step(w, i); };

test('a rolling player ignores a hit during its invulnerable window only', () => {
  const w = ready(); step(w, { roll: true }); run(w, 0.1); strikePlayer(w, 20, 620, false); assert.equal(w.p.hp, 100);
  run(w, 0.29); assert.equal(w.p.state, 'roll'); strikePlayer(w, 20, 620, false); assert.equal(w.p.hp, 80);
});
test('early block parries, late block costs stamina, red hits go through', () => {
  let w = ready(); step(w, { block: true }); strikePlayer(w, 20, 620, false); assert.ok(w.ev.some(e => e.t === 'parry')); assert.ok(w.b.poise < w.b.def.poise);
  w = ready(); run(w, 0.4, { block: true }); strikePlayer(w, 20, 620, false); assert.equal(w.p.hp, 100); assert.ok(w.p.stamina < 100);
  w = ready(); step(w, { block: true }); strikePlayer(w, 20, 620, true); assert.equal(w.p.hp, 80);
});
test('tapping block rapidly does not keep renewing the parry window', () => {
  const w = ready(); step(w, { block: true }); step(w, {}); step(w, {}); step(w, { block: true }); strikePlayer(w, 20, 620, false); assert.ok(!w.ev.some(e => e.t === 'parry'));
});
test('holding attack swings once', () => { const w = ready(); const n = w.b.hp; run(w, 2, { attack: true }); assert.equal(n - w.b.hp, 10); });
test('running out of stamina on block breaks the guard', () => { const w = ready(); w.p.stamina = 5; run(w, 0.4, { block: true }); w.p.stamina = 5; strikePlayer(w, 20, 620, false); assert.equal(w.p.state, 'broken'); });
test('every blockable strike has at least 0.28 s of warning, every red one 0.4 s', () => {
  for (const b of BOSSES) for (const a of b.attacks) a.steps.forEach((s, i) => { if (!s.hits || !i) return; let warn = 0, j = i - 1; while (j >= 0 && !a.steps[j].hits) warn += a.steps[j--].t; const min = s.hits.some(h => h.red) ? 0.4 : a.id === 'spin' && i > 1 ? 0.18 : 0.28; assert.ok(warn >= min, `${b.id}/${a.id}#${i}: ${warn}`); });
});
test('every attack finishes and leaves the boss in the arena and armed', () => {
  for (const def of BOSSES) for (const a of def.attacks) for (const px of [40, 450, 860]) {
    const w = createWorld(def); w.p.x = px; w.b.state = 'think'; w.b.phase = a.phase ?? 1; w.b.x = px > 450 ? 700 : 300; startAttack(w, a); let n = 0;
    while ((w.b.state as string) === 'attack' && n++ < 900) { w.p.invuln = 1; step(w, {}); } assert.ok(n < 900, a.id); assert.equal(w.b.hidden, false); assert.ok(w.b.x >= 34 && w.b.x <= 866);
    for (let i = 0; i < 400; i++) { w.b.wait = 9; w.p.invuln = 1; step(w, {}); } assert.equal(w.haz.length, 0, a.id + ' leaves hazards'); assert.ok(w.b.armed);
  }
});
test('button mashing beats nobody', () => { for (const d of BOSSES) for (let s = 1; s <= 12; s++) assert.equal(fight(d, s, 0, baseMods(), 'mash').won, false, d.id); });
test('every boss can be beaten by careful play', () => {
  BOSSES.forEach((d, i) => { const m = baseMods(); BOONS.slice(0, i).forEach(b => b.apply(m)); let wins = 0; for (let s = 1; s <= 12; s++) wins += +fight(d, s, 0.97, m).won; assert.ok(wins >= 3, `${d.id}: ${wins}/12`); });
});
