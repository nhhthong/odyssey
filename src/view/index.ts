import Phaser from 'phaser';
import { Fight, PX } from './scene.ts';
export { loadArt } from './art.ts';
export { Fight };
export { music } from './audio.ts';
export const start = (scene: Fight) => { new Phaser.Game({ type: Phaser.AUTO, parent: 'game', width: 640 * PX, height: 360 * PX, pixelArt: true, backgroundColor: '#0e0a10', banner: false, scale: { mode: Phaser.Scale.NONE }, input: { keyboard: false, mouse: false, touch: false }, audio: { noAudio: true }, scene }); };
/** Set by views that only hold a single fight. */
export const ONLY: number | null = null;
export const FONT = 'VT323';
/** Touch button icons, when a view brings its own. */
export const ICONS: Record<string, string> | null = null;
