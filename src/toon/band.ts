import { bus, music as score, noise, play as base, sounds, tone } from '../view/audio.ts';

/** A small hot-jazz band in D minor: tuba, stride piano, clarinet, muted trumpet and brushes, pressed onto a worn 78. */
const N: Record<string, number> = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, Bb: 10, B: 11 }, hz = (n: string) => 440 * 2 ** ((N[n.slice(0, -1)] - 9) / 12 + +n.slice(-1) - 4);
const CH: Record<string, [string, string, string[]]> = { Dm: ['D2', 'A2', ['F3', 'A3', 'D4']], A7: ['A2', 'E2', ['G3', 'C#4', 'E4']], D7: ['D2', 'A2', ['F#3', 'C4', 'D4']], Gm: ['G2', 'D2', ['G3', 'Bb3', 'D4']], E7: ['E2', 'B2', ['G#3', 'B3', 'D4']] };
const BARS = 'Dm Dm A7 A7 A7 A7 Dm Dm D7 Gm Gm Dm E7 A7 Dm A7'.split(' ');
const LEAD = `A4 . D5 . F5 E5 D5 .|A4 . D5 . F5 . . .|G5 . E5 . C#5 . A4 .|Bb4 B4 C#5 . E5 . . .|A4 . C#5 . G5 F5 E5 .|C#5 . E5 . G5 . . .|F5 . D5 . A4 . F4 .|A4 G#4 A4 . D5 . . .
|F#5 . A5 . C6 . A5 .|Bb5 . G5 . D5 . . .|G5 A5 Bb5 . G5 . D5 .|F5 . A5 . D5 . . .|E5 . G#5 . B5 . G#5 .|A5 G5 E5 . C#5 . A4 .|D5 . F5 . A5 . F5 .|D5 . . . A4 . C#5 .`.split('|').flatMap(b => b.trim().split(/\s+/));
let on = false, bpm = 132, level = 1, i = 0, next = 0, timer = 0, lofi: GainNode | null = null, chorus = 0; const marks: [number, number][] = [];

function press() { // horn-speaker bandwidth, a little grit, and surface crackle
  const b = bus()!, c = b.ac; lofi = c.createGain(); lofi.gain.value = 1.15; const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), sh = c.createWaveShaper(), curve = new Float32Array(257); for (let k = 0; k < 257; k++) curve[k] = Math.tanh((k - 128) / 128 * 1.7) * 0.8; sh.curve = curve; hp.type = 'highpass'; hp.frequency.value = 120; lp.frequency.value = 4300; lofi.connect(hp).connect(sh).connect(lp).connect(b.mus);
}
function horn(f: number, dur: number, vol: number, at: number, kind: 'clar' | 'trp' | 'tuba') {
  const c = bus()!.ac, t = c.currentTime + at, o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = kind === 'trp' ? 'sawtooth' : kind === 'clar' ? 'square' : 'triangle'; o.frequency.setValueAtTime(f * (kind === 'tuba' ? 1.05 : 0.95), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.045); v.frequency.value = 5.8; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * (kind === 'tuba' ? 0 : 0.011), t + dur * 0.7); v.connect(vg).connect(o.frequency);
  fl.type = kind === 'trp' ? 'bandpass' : 'lowpass'; fl.Q.value = kind === 'trp' ? 3 : 0.8; if (kind === 'trp') { fl.frequency.setValueAtTime(700, t); fl.frequency.linearRampToValueAtTime(2100, t + dur * 0.4); fl.frequency.linearRampToValueAtTime(800, t + dur); } else fl.frequency.value = kind === 'clar' ? 1900 : 520;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol * 0.8, t + dur * 0.6); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(fl).connect(g).connect(lofi!); o.start(t); v.start(t); o.stop(t + dur + 0.02); v.stop(t + dur + 0.02);
}
const piano = (n: string, at: number, vol: number) => { const f = hz(n); tone(f, f, 0.26, vol, 'triangle', at, lofi!); tone(f * 1.006, f * 1.006, 0.16, vol * 0.45, 'square', at, lofi!); };
let sober = false, playing: [string | null, number] = [null, 1];
/** Dark looks borrow the original score and effects. */
export function restyle(d: boolean) { if (d === sober) return; sober = d; Object.assign(sounds, d ? plain : comic); const [id, lv] = playing; on = false; score(null); music(id, lv); }
export function music(id: string | null, lv = 1) { playing = [id, lv]; if (sober) { on = false; score(id, lv); return; } level = lv; if (!id) { on = false; return; } bpm = id === 'title' ? 132 : 176 + (lv - 1) * 10; if (!on) { on = true; i = 0; chorus = 0; next = 0; } if (!timer) timer = window.setInterval(tick, 40); }
function tick() {
  const b = bus(); if (!b || !on || b.ac.state !== 'running') return; if (!lofi) press(); const now = b.ac.currentTime; if (next < now - 0.3) next = now + 0.05;
  if (Math.random() < 0.3) noise(0.012, 0.05 + Math.random() * 0.12, 3200, 2400, 'bandpass', Math.random() * 0.04, 2, b.mus);
  while (next < now + 0.16) {
    const at = next - now, e = i % 8, bar = Math.floor(i / 8) % 16, c = CH[BARS[bar]], n = LEAD[i % 128], beat = 60 / bpm; if (e % 2 === 0) { marks.push([next, Math.floor(i / 2)]); if (marks.length > 12) marks.shift(); }
    if (e === 0 || e === 4) horn(hz(c[e ? 1 : 0]), beat * 0.85, 0.5, at, 'tuba'); if (e === 2 || e === 6) c[2].forEach(q => piano(q, at, 0.10)); if (e === 0 || e === 4) piano(c[e ? 1 : 0].replace('2', '3'), at, 0.10);
    if (n !== '.') { let l = 1; while (LEAD[(i + l) % 128] === '.' && l < 4) l++; const d = beat * 0.5 * l * 0.92, k = chorus % 3; if (k !== 1) horn(hz(n), d, 0.13, at, 'clar'); if (k !== 0) horn(hz(n) / (k === 1 ? 1 : 2), d, 0.24, at, 'trp'); if (level > 2) piano(n, at, 0.07); }
    if (level > 1 && (e === 3 || (bar % 4 === 3 && e === 6))) c[2].forEach(q => horn(hz(q) * 2, 0.12, 0.07, at, 'trp')); // brass stabs
    noise(e % 4 === 2 ? 0.11 : 0.05, e % 2 ? 0.07 : 0.11, 6500, 5200, 'highpass', at, 0.7, lofi!); if (e === 2 || e === 6) noise(0.09, 0.2, 1900, 900, 'bandpass', at, 0.8, lofi!); if (level > 1 && e % 4 === 0) tone(120, 48, 0.16, 0.4, 'sine', at, lofi!); if (bar === 15 && e > 3) tone(880 + e * 90, 700, 0.06, 0.14, 'triangle', at, lofi!);
    next += beat * (e % 2 ? 1 / 3 : 2 / 3); if (++i % 128 === 0) chorus++;
  }
}
/** Position in the tune, in beats: everyone on screen keeps time to it. */
export function beat() { const b = bus(); if (b && on && b.ac.state === 'running' && marks.length) { const t = b.ac.currentTime; for (let k = marks.length - 1; k >= 0; k--) if (marks[k][0] <= t) return marks[k][1] + Math.min(1, (t - marks[k][0]) * bpm / 60); } return performance.now() / 1000 * bpm / 60; }

// Cartoon sound effects: slide whistles, wood blocks, boings.
const boing = (f: number, at = 0) => { for (let k = 0; k < 5; k++) tone(f * (k % 2 ? 1.35 : 0.8), f * (k % 2 ? 0.8 : 1.35), 0.07, 0.2 - k * 0.03, 'triangle', at + k * 0.06); }, block = (f: number, at = 0, v = 0.35) => tone(f, f * 0.8, 0.07, v, 'triangle', at);
const plain = { ...sounds }, comic: typeof sounds = {
  jump: () => tone(260, 900, 0.2, 0.14), land: () => block(300, 0, 0.2), roll: () => { tone(700, 300, 0.12, 0.1); tone(300, 760, 0.16, 0.1, 'sine', 0.12); }, swing: () => noise(0.12, 0.2, 700, 2600), hit: () => { block(620); noise(0.05, 0.3, 1800, 700); }, heavy: () => { block(380, 0, 0.5); boing(170, 0.04); noise(0.12, 0.4, 1200, 250); }, crit: () => tone(1568, 1568, 0.5, 0.16, 'triangle'),
  parry: () => { [1318, 1661, 1975, 2637].forEach((f, k) => tone(f, f, 0.8, 0.16, 'triangle', k * 0.025)); }, block: () => { block(900); block(700, 0.05); }, hurt: () => { tone(900, 160, 0.34, 0.24, 'triangle'); block(240, 0, 0.5); }, dodge: () => tone(520, 1500, 0.14, 0.09), glintW: () => { tone(2093, 2093, 0.25, 0.12, 'triangle'); tone(3136, 3136, 0.3, 0.07, 'triangle', 0.05); }, glintR: () => { for (const f of [311, 330, 440]) tone(f, f * 0.97, 0.34, 0.12, 'square'); },
  leap: () => tone(200, 1100, 0.55, 0.14), stagger: () => { tone(1100, 180, 0.7, 0.18); [0.72, 0.84, 0.98].forEach(a => tone(2400, 2900, 0.08, 0.1, 'sine', a)); }, roar: () => { [98, 104, 147].forEach(f => tone(f * 1.6, f * 0.8, 1, 0.2, 'sawtooth')); noise(1, 0.25, 600, 160); }, haz_boulder: () => tone(1500, 260, 0.6, 0.09), win: () => { ['D4', 'F4', 'A4', 'D5', 'F5', 'A5', 'D6'].forEach((n, k) => tone(hz(n), hz(n), 0.4, 0.15, 'triangle', 0.3 + k * 0.09)); tone(300, 1800, 1.2, 0.09, 'sine', 1.1); }, lose: () => { ['A3', 'G#3', 'G3', 'F#3'].forEach((n, k) => tone(hz(n), hz(n) * (k === 3 ? 0.9 : 0.99), k === 3 ? 1.1 : 0.36, 0.26, 'sawtooth', k * 0.38)); },
};
Object.assign(sounds, comic);
export const play = base;
