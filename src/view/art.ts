import Phaser from 'phaser';
import FRAMES from '../art/frames.json';
import SCENERY from '../art/props.json';
/** Animated scenery: atlas frame, frame count, position, parallax, depth, frame rate, light colour. */
export const PROPS = SCENERY as Record<string, { f: string; n: number; x: number; y: number; s: number; d: number; r?: number; glow?: string }[]>;
const urls = import.meta.glob('../art/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const imgs: Record<string, HTMLImageElement> = {};
/** Images are decoded before Phaser boots, so no loader or network request is involved. */
export async function loadArt() {
  await Promise.all(Object.entries(urls).map(async ([k, u]) => { const i = new Image(); i.src = u; await i.decode(); imgs[k.split('/').pop()!.replace('.webp', '')] = i; }));
}
export function registerArt(t: Phaser.Textures.TextureManager) {
  for (const [k, i] of Object.entries(imgs)) {
    const tex = t.addImage(k, i)!;
    if (k === 'parts') for (const [n, f] of Object.entries(FRAMES)) tex.add(n, 0, f.x, f.y, f.w, f.h);
  }
}
export const pivot = (n: string) => { const f = (FRAMES as Record<string, { w: number; h: number; px: number; py: number }>)[n]; return [f.px / f.w, f.py / f.h] as const; };
