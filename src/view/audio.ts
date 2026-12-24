/** Everything is synthesised: no audio files, no licences to track. */
let ac: AudioContext | null = null, master: GainNode, sfxBus: GainNode, musBus: GainNode, noiseBuf: AudioBuffer;
let volume = 0.7, muted = false;
export function unlock() {
  if (ac) { if (ac.state === 'suspended') void ac.resume(); return; }
  ac = new AudioContext(); master = ac.createGain(); const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master); musBus = ac.createGain(); musBus.gain.value = 0.42; musBus.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  apply();
}
const apply = () => { if (ac) master.gain.setTargetAtTime(muted ? 0 : volume * volume, ac.currentTime, 0.02); };
export const setVolume = (v: number) => { volume = v; apply(); };
export const toggleMute = () => { muted = !muted; apply(); return muted; };

export const bus = () => (ac ? { ac, mus: musBus } : null);
export function tone(f0: number, f1: number, dur: number, vol: number, type: OscillatorType = 'sine', at = 0, bus = sfxBus) {
  const t = ac!.currentTime + at, o = ac!.createOscillator(), g = ac!.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
export function noise(dur: number, vol: number, f0: number, f1: number, type: BiquadFilterType = 'bandpass', at = 0, q = 0.8, bus = sfxBus) {
  const t = ac!.currentTime + at, s = ac!.createBufferSource(), f = ac!.createBiquadFilter(), g = ac!.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
}
/** Sound effects by name. A view may replace entries. */
export const sounds: Record<string, () => void> = {
  swing: () => noise(0.13, 0.22, 900, 3200), charge: () => { tone(110, 330, 0.4, 0.09, 'sawtooth'); noise(0.4, 0.06, 300, 1500); }, roll: () => noise(0.24, 0.26, 700, 240), jump: () => noise(0.12, 0.14, 500, 1400), land: () => noise(0.09, 0.2, 260, 90, 'lowpass'),
  drink: () => [0, 0.14, 0.28].forEach(a => tone(300 + a * 500, 520 + a * 500, 0.1, 0.1, 'sine', a)), heal: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.5, 0.09, 'triangle', i * 0.06)),
  hit: () => { noise(0.09, 0.4, 2400, 500); tone(210, 70, 0.12, 0.4, 'triangle'); }, heavy: () => { noise(0.2, 0.5, 1800, 200); tone(170, 40, 0.28, 0.6); }, crit: () => tone(1250, 620, 0.22, 0.14, 'square'),
  parry: () => { [1318, 1975, 2637].forEach((f, i) => tone(f, f * 0.995, 0.75 - i * 0.12, 0.2, 'triangle')); noise(0.07, 0.5, 5000, 2500, 'highpass'); tone(140, 50, 0.2, 0.4); },
  block: () => { tone(420, 300, 0.14, 0.24, 'square'); noise(0.1, 0.35, 1500, 500); }, break: () => { noise(0.4, 0.5, 2600, 200); tone(300, 60, 0.4, 0.3, 'sawtooth'); }, hurt: () => { tone(260, 60, 0.26, 0.42, 'sawtooth'); noise(0.16, 0.45, 900, 160, 'lowpass'); }, dodge: () => tone(780, 1240, 0.13, 0.07),
  glintW: () => tone(1568, 1568, 0.3, 0.13, 'triangle'), glintR: () => { tone(233, 220, 0.42, 0.18, 'square'); tone(247, 233, 0.42, 0.14, 'square'); }, whoosh: () => noise(0.22, 0.4, 300, 1300), leap: () => noise(0.5, 0.3, 200, 900),
  boom: () => { tone(110, 28, 0.55, 0.75); noise(0.4, 0.5, 420, 60, 'lowpass'); }, roar: () => { [72, 77, 109].forEach(f => tone(f * 1.5, f * 0.8, 1.1, 0.24, 'sawtooth')); noise(1.1, 0.4, 700, 140); }, stagger: () => { tone(500, 60, 0.5, 0.3, 'square'); noise(0.5, 0.4, 1200, 100); },
  haz_bolt: () => { noise(0.35, 0.6, 5200, 180, 'lowpass'); tone(90, 30, 0.35, 0.4); }, haz_spout: () => noise(0.45, 0.45, 300, 1500), haz_sand: () => noise(0.25, 0.28, 1400, 300), haz_spear: () => noise(0.3, 0.18, 2200, 700), haz_soul: () => tone(420, 800, 0.3, 0.09, 'triangle'), haz_boulder: () => noise(0.3, 0.12, 220, 100, 'lowpass'), haz_bubble: () => tone(320, 700, 0.16, 0.09), catch: () => { tone(330, 240, 0.12, 0.25, 'square'); },
  lose: () => { [220, 207, 174, 146].forEach((f, i) => tone(f, f * 0.98, 1.6, 0.16, 'triangle', i * 0.32)); tone(55, 36, 2.4, 0.4); }, win: () => { [293, 440, 587, 740, 880].forEach((f, i) => tone(f, f, 1.7 - i * 0.18, 0.15, 'triangle', 0.4 + i * 0.13)); }, ui: () => tone(660, 880, 0.07, 0.08, 'triangle'), pick: () => [440, 660, 880].forEach((f, i) => tone(f, f, 0.35, 0.1, 'triangle', i * 0.07)),
};
export const play = (id: string) => { if (ac && !muted) sounds[id]?.(); };

// ------------------------------------------------ music: look-ahead step sequencer
interface Song { root: number; bpm: number; scale: number[]; lead: (number | null)[]; bass: number[]; kick: string; snare: string }
const PHR = [0, 1, 4, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], HIJ = [0, 1, 4, 5, 7, 8, 11], AEO = [0, 2, 3, 5, 7, 8, 10];
const _ = null;
const SONGS: Record<string, Song> = {
  title: { root: 146.8, bpm: 76, scale: DOR, lead: [0, _, 2, _, 4, _, _, 3, 2, _, 1, _, 0, _, _, _, 4, _, 5, _, 6, _, _, 4, 5, _, 3, _, 4, _, _, _], bass: [0, 0, 3, 4], kick: '', snare: '' },
  sp: { root: 146.8, bpm: 132, scale: PHR, lead: [0, _, 0, 1, 2, _, 1, 0, _, 4, _, 3, 2, _, 1, _, 0, _, 0, 1, 2, _, 4, 5, 4, _, 3, 2, 1, _, 0, _], bass: [0, 0, 5, 1], kick: 'x..x..x.x..x..x.', snare: '....x.......x.xx' },
  cy: { root: 110, bpm: 100, scale: AEO, lead: [0, _, _, _, 2, _, 1, _, 0, _, _, _, -2, _, _, _, 0, _, _, _, 2, _, 3, _, 4, _, 3, _, 1, _, _, _], bass: [0, 0, 5, 4], kick: 'x.....x.x.......', snare: '........x.....x.' },
  an: { root: 138.6, bpm: 124, scale: HIJ, lead: [0, 1, 2, _, 1, _, 0, _, 4, _, 3, 2, 3, _, 2, _, 1, _, 2, 1, 0, _, _, 0, 6, _, 5, 4, 5, _, 4, _], bass: [0, 0, 1, 0], kick: 'x..x....x.x.....', snare: '....x..x....x..x' },
  th: { root: 123.5, bpm: 140, scale: AEO, lead: [0, _, 0, _, 4, _, _, 3, 2, _, 3, _, 0, _, _, _, 0, _, 0, _, 5, _, _, 4, 2, _, 1, _, 0, _, _, _], bass: [0, 5, 6, 0], kick: 'x.x.x...x.x.x.x.', snare: '....x.......x...' },
  po: { root: 130.8, bpm: 146, scale: HIJ, lead: [4, _, 3, 2, 3, _, 2, 1, 2, _, 1, _, 0, _, 0, 1, 4, _, 5, 4, 7, _, 6, _, 5, 4, 3, 2, 1, _, 0, _], bass: [0, 1, 5, 4], kick: 'x..xx.x.x..xx.x.', snare: '....x..x....x.xx' },
};
let song: Song | null = null, timer = 0, nextT = 0, idx = 0, intensity = 1;
const freq = (s: Song, deg: number, oct = 0) => { const n = s.scale.length, o = Math.floor(deg / n); return s.root * 2 ** ((s.scale[((deg % n) + n) % n] + 12 * (o + oct)) / 12); };
export function music(id: string | null, level = 1) {
  intensity = level; if (!id) { song = null; return; } if (SONGS[id] === song) return; song = SONGS[id]; idx = 0; if (ac) nextT = ac.currentTime + 0.1;
  if (!timer) timer = window.setInterval(tick, 40);
}
function tick() {
  if (!ac || !song || ac.state !== 'running') return; if (nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.14) {
    const s = song, at = nextT - ac.currentTime, i16 = idx % 16, bar = Math.floor(idx / 16), n = s.lead[idx % s.lead.length], six = 15 / s.bpm / (1 + (intensity - 1) * 0.035);
    if (n !== null && (bar % 8 < 6 || i16 % 4 === 0)) { const f = freq(s, n, 1); tone(f, f, 0.34, 0.15, 'triangle', at, musBus); tone(f * 2, f * 2, 0.12, 0.035, 'square', at, musBus); if (intensity > 1) tone(f * 1.5, f * 1.5, 0.2, 0.05, 'sawtooth', at, musBus); }
    const b = s.bass[bar % 4]; if (s.kick ? i16 % (intensity > 1 ? 2 : 4) === 0 : i16 === 0) { const f = freq(s, b, -1); tone(f, f, s.kick ? 0.22 : 2.6, s.kick ? 0.2 : 0.16, s.kick ? 'sawtooth' : 'triangle', at, musBus); }
    if (s.kick[i16] === 'x') tone(130, 42, 0.22, 0.6, 'sine', at, musBus); if (s.snare[i16] === 'x') noise(0.13, 0.22, 1500, 600, 'bandpass', at, 0.7, musBus); if (intensity > 1 && i16 % 2) noise(0.04, 0.07, 7000, 6000, 'highpass', at, 0.7, musBus);
    nextT += six; idx++;
  }
}
