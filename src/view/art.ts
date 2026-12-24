import Phaser from 'phaser';
import FRAMES from '../art/frames.json';
const urls = import.meta.glob('../art/*.png', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const imgs: Record<string, HTMLImageElement> = {};
/** Images are decoded before Phaser boots, so no loader or network request is involved. */
export async function loadArt() {
  await Promise.all(Object.entries(urls).map(async ([k, u]) => { const i = new Image(); i.src = u; await i.decode(); imgs[k.split('/').pop()!.replace('.png', '')] = i; }));
}
export function registerArt(t: Phaser.Textures.TextureManager) {
  for (const [k, i] of Object.entries(imgs)) {
    const tex = t.addImage(k, i)!;
    if (k === 'parts') for (const [n, f] of Object.entries(FRAMES)) tex.add(n, 0, f.x, f.y, f.w, f.h);
  }
}
export const pivot = (n: string) => { const f = (FRAMES as Record<string, { w: number; h: number; px: number; py: number }>)[n]; return [f.px / f.w, f.py / f.h] as const; };
