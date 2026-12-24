import type { Button } from './sim/types.ts';
import { touchDown, touchUp } from './input.ts';

/** 11x11 pixel icons: # is drawn, everything else is empty. */
const ICON: Record<string, string> = {
  attack: '.........##|........###|.......###.|......###..|#....###...|##..###....|.#####.....|..###......|.#####.....|##..##.....|#..........',
  heavy: '#....#....#|.#...#...#.|..#..#..#..|....###....|...#####...|####.#.####|...#####...|....###....|..#..#..#..|.#...#...#.|#....#....#',
  roll: '...#####...|..##...##..|.##.....##.|.#.......#.|.#.....#.#.|.#....#####|.##....###.|..##....#..|...##......|....####...|...........',
  block: '###########|#....#....#|#....#....#|#....#....#|###########|#....#....#|#....#....#|.#...#...#.|..#..#..#..|...#.#.#...|....###....',
  jump: '.....#.....|....###....|...#####...|..#######..|.####.####.|.....#.....|....###....|...##.##...|...........|..#######..|...........',
  heal: '...#####...|....#.#....|....#.#....|...##.##...|..##...##..|.##.....##.|.#########.|.#########.|.#########.|..#######..|...........',
  pause: '...........|..##...##..|..##...##..|..##...##..|..##...##..|..##...##..|..##...##..|..##...##..|..##...##..|..##...##..|...........',
};
const icon = (n: string) => `<svg viewBox="0 0 11 11" shape-rendering="crispEdges" aria-hidden="true">${ICON[n].split('|').flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [`<rect x="${x}" y="${y}" width="1" height="1"/>`] : []))).join('')}</svg>`;
const NAMES: [Button, string][] = [['attack', 'Attack'], ['heavy', 'Heavy'], ['roll', 'Roll'], ['block', 'Shield'], ['jump', 'Jump'], ['heal', 'Nectar']];

export const root = document.createElement('div'); root.id = 'touch'; root.hidden = true;
root.innerHTML = `<div class="zone"><div class="stick"><i></i></div></div>${NAMES.map(([b, t]) => `<div class="tb ${b}" role="button" aria-label="${t}">${icon(b)}<span>${t}</span></div>`).join('')}<div class="tb pause" role="button" aria-label="Pause">${icon('pause')}</div>`;
export let active = matchMedia('(pointer: coarse)').matches;
const flasks = root.querySelector('.heal span')!; export const setFlasks = (n: number) => { flasks.textContent = `×${n}`; root.querySelector('.heal')!.classList.toggle('off', n === 0); };
/** Swap the button icons for another art style. */
export const setIcons = (m: Record<string, string>) => { for (const [k, v] of Object.entries(m)) root.querySelector(`.tb.${k} svg`)!.outerHTML = v; };
export const buzz = (ms: number | number[]) => { if (active) navigator.vibrate?.(ms); };

export function mount(onPause: () => void, onActive: () => void) {
  document.body.append(root); const enable = () => { if (!active) { active = true; onActive(); } }; addEventListener('touchstart', enable, { passive: true });
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'contextmenu']) root.addEventListener(ev, e => e.preventDefault(), { passive: false });
  for (const [b] of NAMES) {
    const e = root.querySelector<HTMLElement>('.tb.' + b)!; const up = () => { e.classList.remove('on'); touchUp(b); };
    e.addEventListener('pointerdown', p => { e.setPointerCapture(p.pointerId); e.classList.add('on'); touchDown(b); }); for (const x of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(x, up);
  }
  root.querySelector('.pause')!.addEventListener('pointerdown', onPause);
  // Floating stick: it appears under the thumb and drags along, so reversing direction never needs a long slide back.
  const zone = root.querySelector<HTMLElement>('.zone')!, stick = zone.querySelector<HTMLElement>('.stick')!, knob = stick.querySelector('i')!; let id = -1, ox = 0;
  const set = (dx: number) => { touchUp('left'); touchUp('right'); if (dx < -9) touchDown('left', false); if (dx > 9) touchDown('right', false); knob.style.transform = `translateX(${dx}px)`; };
  const end = (p: PointerEvent) => { if (p.pointerId !== id) return; id = -1; stick.style.cssText = ''; stick.classList.remove('on'); set(0); };
  zone.addEventListener('pointerdown', p => { if (id >= 0) return; id = p.pointerId; zone.setPointerCapture(id); const b = zone.getBoundingClientRect(); ox = p.clientX; stick.style.cssText = `left:${ox - b.left}px;top:${p.clientY - b.top}px;bottom:auto`; stick.classList.add('on'); });
  zone.addEventListener('pointermove', p => { if (p.pointerId !== id) return; const M = 34; let dx = p.clientX - ox; if (Math.abs(dx) > M) { ox += dx - Math.sign(dx) * M; dx = Math.sign(dx) * M; stick.style.left = `${ox - zone.getBoundingClientRect().left}px`; } set(dx); });
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
}
/** Best effort: Android goes full screen and turns sideways; iPhone Safari refuses, which is fine. */
export async function immersive() { if (!active || document.fullscreenElement) return; try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'); } catch { /* unsupported */ } }
