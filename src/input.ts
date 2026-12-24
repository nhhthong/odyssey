import type { Button, Input } from './sim/types.ts';
const KEYS: Record<string, Button> = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'jump', Space: 'jump', ArrowUp: 'jump', KeyJ: 'attack', KeyK: 'heavy', KeyL: 'roll', ShiftLeft: 'roll', ShiftRight: 'roll', KeyI: 'block', KeyS: 'block', ArrowDown: 'block', KeyE: 'heal', KeyH: 'heal',
};
const down = new Set<string>(); const tapped = new Set<Button>(); let mouse = 0;
export function listen(el: HTMLElement) {
  addEventListener('keydown', e => { if (e.code in KEYS && !e.ctrlKey && !e.metaKey) { if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat) tapped.add(KEYS[e.code]); down.add(e.code); } });
  addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', clear);
  el.addEventListener('mousedown', e => { if (matchMedia('(pointer: coarse)').matches || (e.target as HTMLElement).closest('button,input')) return; mouse |= 1 << e.button; tapped.add(e.button === 2 ? 'block' : e.button === 1 ? 'heavy' : 'attack'); if (e.button === 1) e.preventDefault(); });
  addEventListener('mouseup', e => { mouse &= ~(1 << e.button); }); el.addEventListener('contextmenu', e => e.preventDefault());
}
const fingers = new Set<Button>();
export const touchDown = (b: Button, tap = true) => { fingers.add(b); if (tap) tapped.add(b); };
export const touchUp = (b: Button) => { fingers.delete(b); };
export function clear() { down.clear(); tapped.clear(); fingers.clear(); mouse = 0; }
export const pad = () => navigator.getGamepads?.().find(g => g && g.mapping === 'standard') ?? null;
/** A tap shorter than one step still registers once. */
export function read(): Input {
  const i: Input = {}; for (const c of down) i[KEYS[c]] = true; for (const b of fingers) i[b] = true; for (const b of tapped) i[b] = true; tapped.clear();
  if (mouse & 1) i.attack = true; if (mouse & 2) i.heavy = true; if (mouse & 4) i.block = true;
  const g = pad(); if (g) { const b = (n: number) => g.buttons[n]?.pressed, x = g.axes[0] ?? 0; if (x < -0.35 || b(14)) i.left = true; if (x > 0.35 || b(15)) i.right = true; if (b(0)) i.jump = true; if (b(2) || b(5)) i.attack = true; if (b(3) || b(7)) i.heavy = true; if (b(1)) i.roll = true; if (b(4) || b(6)) i.block = true; if (b(12)) i.heal = true; }
  return i;
}
