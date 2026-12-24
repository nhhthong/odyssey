import { BOSSES, BOONS } from '../src/sim/bosses.ts';
import { baseMods } from '../src/sim/types.ts';
import { fight } from './bot.ts';
const N = 60;
for (const [i, def] of BOSSES.entries()) {
  const mods = baseMods(); ['heart', 'bronze', 'nectar', 'wind'].slice(0, i).forEach(id => BOONS.find(b => b.id === id)!.apply(mods));
  const row = (label: string, skill: number, style: 'mixed' | 'mash' | 'turtle') => {
    const r = Array.from({ length: N }, (_, s) => fight(def, s + 1, skill, mods, style)); const win = r.filter(x => x.won);
    const by: Record<string, number> = {}; r.forEach(x => Object.entries(x.by).forEach(([k, v]) => { by[k] = (by[k] ?? 0) + v / N; }));
    console.log(`${def.name.padEnd(11)} ${label.padEnd(12)} win ${String(Math.round(win.length / N * 100)).padStart(3)}%  t ${(r.reduce((a, x) => a + x.time, 0) / N).toFixed(0).padStart(3)}s  boss left ${Math.round(r.reduce((a, x) => a + x.bossHp, 0) / N * 100)}%  ${style === 'mixed' && skill === .8 ? Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + v.toFixed(0)).join(' ') : ''}`);
  };
  row('mash', 0, 'mash'); row('turtle', 0, 'turtle'); row('novice .6', 0.6, 'mixed'); row('ok .8', 0.8, 'mixed'); row('expert .97', 0.97, 'mixed');
}
