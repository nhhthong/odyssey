import './toon.css';
import { Fight } from './scene.ts';
export { loadArt } from './scene.ts';
export { Fight };
export { music } from './band.ts';
export const start = (s: Fight) => {
  s.mount(); const bar = document.createElement('div'), names = ['Rubber hose', 'Dark hand-drawn', 'Silhouette', 'Greek vase']; bar.className = 'looks'; bar.innerHTML = names.map((n, i) => `<button tabindex="-1">${i + 1}<span> ${n}</span></button>`).join(''); document.body.append(bar);
  const set = (n: number) => { s.setStyle(n); [...bar.children].forEach((b, i) => b.classList.toggle('on', i === n)); }; [...bar.children].forEach((b, i) => b.addEventListener('click', () => { set(i); (b as HTMLElement).blur(); }));
  addEventListener('keydown', e => { const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (n >= 0) set(n); }); set(3);
};
/** The trial holds one fight; `only` is its index in BOSSES. */
export const ONLY: number | null = 1;
export const FONT = 'Ranchers';
const I = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONS: Record<string, string> | null = {
  attack: I('<path d="M3 21 15 9M13 5l8-2-2 8-4-2z"/>'), heavy: I('<path d="m12 2 2.6 6 6.4-1-3.800 5.200L21 18l-6.400-1L12 22l-2.600-5L3 18l3.800-5.800L3 7l6.400 1z"/>'), roll: I('<path d="M20 12a8 8 0 1 1-2.600-5.900M20 3v5h-5"/>'),
  block: I('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.600"/>'), jump: I('<path d="M12 18V4M6 10l6-6 6 6M5 21h14"/>'), heal: I('<path d="M9 3h6M10 3v4C6 9 5 12 5 15c0 4 3 6 7 6s7-2 7-6c0-3-1-6-5-8V3M6 14h12"/>'), pause: I('<path d="M9 5v14M15 5v14"/>'),
};
