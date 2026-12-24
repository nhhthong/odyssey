import Phaser from 'phaser';
import './style.css';
import { BOONS, BOSSES } from './sim/bosses.ts';
import type { Boon } from './sim/bosses.ts';
import { createWorld } from './sim/world.ts';
import type { Phase } from './sim/types.ts';
import { baseMods } from './sim/types.ts';
import type { Ev, World } from './sim/types.ts';
import { loadArt } from './view/art.ts';
import { Fight, PX } from './view/scene.ts';
import { clear, listen, pad, read } from './input.ts';
import * as touch from './touch.ts';
import * as audio from './view/audio.ts';

// ---------------------------------------------------------------- save
interface Save { v: 1; stage: number; boons: string[]; deaths: number; time: number; best: Record<string, number>; reached: number; clears: number; vol: number }
const KEY = 'nostos.save'; const fresh = (): Save => ({ v: 1, stage: 0, boons: [], deaths: 0, time: 0, best: {}, reached: 0, clears: 0, vol: 0.7 });
let save = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s?.v === 1) save = { ...save, ...s }; } catch { /* storage blocked: play without saving */ }
save.stage = Math.min(BOSSES.length - 1, Math.max(0, save.stage | 0)); save.boons = save.boons.filter(id => BOONS.some(b => b.id === id));
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* same */ } };
const mods = () => { const m = baseMods(); for (const id of save.boons) BOONS.find(b => b.id === id)!.apply(m); return m; };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------------------------------------------------------------- dom
const ui = document.getElementById('ui')!; const el = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const hud = el(`<div class="hud" hidden><div class="you"><div class="bar hp"><i class="lag"></i><i class="fill"></i></div><div class="bar st"><i class="fill"></i></div><div class="fl"></div></div>
<div class="foe"><div class="n"><b></b><span></span></div><div class="bar bh"><i class="lag"></i><i class="fill"></i><u></u><u></u><u></u></div><div class="bar po"><i class="fill"></i></div></div></div>`);
const toast = el('<div class="toast"></div>'), hint = el('<div class="hint"></div>'); const screen = el('<div class="screen" hidden></div>'); ui.append(hud, hint, toast, screen);
const $ = (s: string) => hud.querySelector(s) as HTMLElement; const scale = (e: HTMLElement, k: number) => { e.style.transform = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(4)})`; };
const E = { hp: $('.hp .fill'), hpl: $('.hp .lag'), st: $('.st .fill'), stb: $('.st'), fl: $('.fl'), bh: $('.bh .fill'), bhl: $('.bh .lag'), po: $('.po .fill'), name: $('.n b'), title: $('.n span') };

let mode: 'title' | 'fight' | 'pause' | 'dead' | 'boon' | 'end' = 'title', practice = -1, lagP = 1, lagB = 1, timers: number[] = [], flasks = '';
const later = (f: () => void, ms: number) => { timers.push(window.setTimeout(f, ms)); }; const cancel = () => { timers.forEach(clearTimeout); timers = []; };
const scene = new Fight(); const world = () => scene.world as World;
let shownAt = 0;
function show(cls: string, html: string) { toast.classList.remove('on'); hint.classList.remove('on'); touch.root.hidden = true; shownAt = performance.now(); screen.className = 'screen ' + cls; screen.innerHTML = html; screen.hidden = false; (screen.querySelector('[data-first]') as HTMLElement | null)?.focus(); }
function on(sel: string, f: (b: HTMLButtonElement) => void) { screen.querySelectorAll<HTMLButtonElement>(sel).forEach(b => b.addEventListener('click', () => { audio.unlock(); audio.play('ui'); f(b); })); }
function say(big: string, small = '', ms = 1500) { hint.classList.remove('on'); toast.innerHTML = `${big}<small>${small}</small>`; toast.classList.add('on'); later(() => toast.classList.remove('on'), ms); }

const keys = () => touch.active ? `<div class="keys"><b>Left half</b><span>drag to move</span><b>Attack</b><span>spear combo (3 hits)</span><b>Roll</b><span>dodges everything</span><b>Heavy</b><span>breaks poise</span><b>Shield</b><span>hold to block, time it to parry</span><b>Nectar</b><span>heals</span></div>` : `<div class="keys"><b>A D</b><span>move</span><b>J / left click</b><span>spear combo (3 hits)</span><b>W / Space</b><span>jump</span><b>K / right click</b><span>heavy attack</span><b>L / Shift</b><span>dodge roll</span><b>I / S (hold)</b><span>block, time it to parry</span><b>E</b><span>drink nectar</span><b>Esc</b><span>pause</span></div>`;

function title() {
  cancel(); mode = 'title'; practice = -1; hud.hidden = true; hint.classList.remove('on'); toast.classList.remove('on'); scene.running = false; scene.attract = true;
  scene.setWorld(createWorld(BOSSES[save.stage], mods())); world().p.x = 270; world().b.x = 590; audio.music('title');
  const going = save.stage > 0 || save.deaths > 0;
  show('title', `<div><h1>NOSTOS</h1><p style="font-size:calc(var(--u)*3.4)">The Road to Ithaca</p></div>
  <div class="row"><button data-first id="go">${going ? `Continue: ${BOSSES[save.stage].name}` : 'Set Sail'}</button>${going ? '<button id="new">New Journey</button>' : ''}</div>
  <div>${keys()}</div>
  <div class="foes">${BOSSES.map((b, i) => `<button data-i="${i}" ${i <= save.reached ? '' : 'disabled'} class="${save.best[b.id] ? 'done' : ''}">${i <= save.reached ? b.name : '???'}${save.best[b.id] ? ' ' + clock(save.best[b.id]) : ''}</button>`).join('')}</div>`);
  on('#go', () => begin(true)); on('#new', () => { const { best, reached, clears, vol } = save; save = { ...fresh(), best, reached, clears, vol }; store(); begin(true); });
  on('.foes button', b => { practice = +b.dataset.i!; begin(true); });
}
function begin(first: boolean) {
  cancel(); audio.unlock(); clear(); void touch.immersive(); const i = practice >= 0 ? practice : save.stage, def = BOSSES[i]; mode = 'fight'; screen.hidden = true; hud.hidden = false; toast.classList.remove('on'); (document.activeElement as HTMLElement)?.blur();
  const w = createWorld(def, mods(), (Math.random() * 1e9) | 0); w.b.wait = first ? 2.4 : 0.8; scene.setWorld(w); touch.root.hidden = !touch.active; scene.attract = false; scene.running = true; lagP = lagB = 1; flasks = '';
  E.name.textContent = def.name; E.title.textContent = def.title; audio.music(def.id, 1);
  if (first) say(def.name, `${def.title} · ${def.realm}<br>${def.intro}`, 2300);
  if (i === 0) { hint.innerHTML = '<b>White flash</b>: block, parry or roll &nbsp; <i>Red flash</i>: dodge only'; later(() => hint.classList.add('on'), first ? 2700 : 100); later(() => hint.classList.remove('on'), 9500); } else hint.classList.remove('on');
}
function pause() {
  if (mode !== 'fight' || world().over) return; mode = 'pause'; scene.running = false; clear();
  show('', `<h2>Paused</h2>${keys()}<label>Volume <input type="range" min="0" max="1" step="0.05" value="${save.vol}"></label><div class="row"><button data-first id="res">Resume</button><button id="re">Restart Fight</button><button id="quit">Main Menu</button></div>`);
  screen.querySelector('input')!.addEventListener('input', e => { save.vol = +(e.target as HTMLInputElement).value; audio.setVolume(save.vol); store(); });
  on('#res', resume); on('#re', () => begin(false)); on('#quit', title);
}
function resume() { mode = 'fight'; screen.hidden = true; touch.root.hidden = !touch.active; clear(); (document.activeElement as HTMLElement)?.blur(); scene.running = true; }

function lost() {
  save.deaths++; if (practice < 0) save.time += world().time; store(); const left = Math.ceil(world().b.hp / world().b.def.hp * 100);
  later(() => { mode = 'dead'; show('death', `<h2>YOU HAVE FALLEN</h2><p>${world().b.def.name} had ${left}% health left</p><div class="row"><button data-first id="re">Rise Again</button><button id="quit">Main Menu</button></div>`); on('#re', () => begin(false)); on('#quit', title); }, 1300);
}
function won() {
  const def = world().b.def, t = world().time, old = save.best[def.id]; save.best[def.id] = old ? Math.min(old, t) : t; const isPractice = practice >= 0; if (!isPractice) save.time += t; const last = save.stage === BOSSES.length - 1;
  if (!isPractice && !last) { save.reached = Math.max(save.reached, save.stage + 1); } store();
  later(() => say('VICTORY', def.outro, 2600), 900);
  later(() => { if (isPractice) return title(); if (last) return ending(); boon(); }, 4200);
}
function boon() {
  mode = 'boon'; scene.running = false; const pool = BOONS.filter(b => !save.boons.includes(b.id)); const pick: Boon[] = []; while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  show('', `<h2>Choose a Boon</h2><p>Next: ${BOSSES[save.stage + 1].name}, ${BOSSES[save.stage + 1].realm}</p><div class="row">${pick.map((b, i) => `<button class="boon" data-id="${b.id}" ${i ? '' : 'data-first'}><b>${b.name}</b><span>${b.text}</span></button>`).join('')}</div>`);
  on('.boon', b => { audio.play('pick'); save.boons.push(b.dataset.id!); save.stage++; store(); begin(true); });
}
function ending() {
  mode = 'end'; scene.running = false; const { deaths, time } = save; save = { ...fresh(), best: save.best, reached: BOSSES.length - 1, clears: save.clears + 1, vol: save.vol }; store(); audio.music('title');
  show('', `<h1 style="font-size:calc(var(--u)*10)">ITHACA</h1><p>Old Argos wags his tail one last time. Penelope lays down her loom.</p><p>Deaths: ${deaths} · Time in battle: ${clock(time)}</p><button data-first id="t">Main Menu</button>`); on('#t', title);
}
/** Names what the boss just gained, so a new move is never a silent surprise. */
function announce(n: Phase) {
  const got = world().b.def.attacks.filter(a => a.from === n), list = (up: boolean) => got.filter(a => !!a.up === up).map(a => a.name).join(', ');
  say(`PHASE ${['', 'I', 'II', 'III', 'IV'][n]}`, [list(false) && `New: ${list(false)}`, list(true) && `Upgraded: ${list(true)}`].filter(Boolean).join('<br>'), 2100);
}
function event(e: Ev) {
  if (e.t === 'hurt') touch.buzz(45); else if (e.t === 'parry') touch.buzz([15, 25, 15]);
  if (e.t === 'phase') announce(e.n); else if (e.t === 'stagger') say('', 'Staggered! Strike now', 1100); else if (e.t === 'lose' || e.t === 'win') { cancel(); hint.classList.remove('on'); toast.classList.remove('on'); e.t === 'lose' ? lost() : won(); }
}
function frame() {
  if (hud.hidden) return; const { p, b, mods: m } = world(); const h = p.hp / m.hp, bh = b.hp / b.def.hp; lagP = Math.max(h, lagP - 0.006); lagB = Math.max(bh, lagB - 0.004);
  scale(E.hp, h); scale(E.hpl, lagP); scale(E.st, p.stamina / m.stamina); E.stb.classList.toggle('low', p.stamina < 20); scale(E.bh, bh); scale(E.bhl, lagB); scale(E.po, b.state === 'stagger' ? 0 : b.poise / b.def.poise);
  const f = `${p.flasks}/${m.flasks}`; if (f !== flasks) { flasks = f; touch.setFlasks(p.flasks); E.fl.innerHTML = Array.from({ length: m.flasks }, (_, i) => `<b class="${i < p.flasks ? '' : 'no'}"></b>`).join(''); }
}

// ---------------------------------------------------------------- menus by keyboard and pad
function move(d: number) { const b = [...screen.querySelectorAll<HTMLElement>('button:not(:disabled)')]; if (!b.length) return; b[(b.indexOf(document.activeElement as HTMLElement) + d + b.length) % b.length].focus(); }
addEventListener('keydown', e => {
  audio.unlock(); if (e.code === 'KeyM') return void audio.toggleMute(); if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'fight') pause(); else if (mode === 'pause') resume(); return; }
  if (screen.hidden || (e.target as HTMLElement).tagName === 'INPUT') return; if (['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'].includes(e.code)) { e.preventDefault(); move(1); } else if (['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(e.code)) { e.preventDefault(); move(-1); }
  else if (e.code === 'KeyJ' && !e.repeat && performance.now() - shownAt > 600) // ignore attack presses left over from the fight
    (document.activeElement as HTMLElement)?.click?.();
});
addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
let held = new Set<number>(); setInterval(() => { const g = pad(); if (!g) return; const now = new Set(g.buttons.flatMap((b, i) => (b.pressed ? [i] : []))); const hit = (n: number) => now.has(n) && !held.has(n); if (hit(9)) mode === 'pause' ? resume() : pause(); if (!screen.hidden) { if (hit(15) || hit(13)) move(1); if (hit(14) || hit(12)) move(-1); if (hit(0)) (document.activeElement as HTMLElement)?.click?.(); } held = now; }, 33);

// ---------------------------------------------------------------- boot
await loadArt(); await document.fonts.load('20px VT323', 'Ithaca 0123'); listen(document.getElementById('stage')!); document.body.classList.toggle('touch', touch.active);
touch.mount(pause, () => { document.body.classList.add('touch'); touch.root.hidden = mode !== 'fight'; if (mode === 'title') title(); }); addEventListener('pointerdown', audio.unlock); audio.setVolume(save.vol);
scene.read = read; scene.onEvent = event; scene.onFrame = frame; scene.onReady = title;
new Phaser.Game({ type: Phaser.AUTO, parent: 'game', width: 640 * PX, height: 360 * PX, pixelArt: true, backgroundColor: '#0e0a10', banner: false, scale: { mode: Phaser.Scale.NONE }, input: { keyboard: false, mouse: false, touch: false }, audio: { noAudio: true }, scene });
if (location.hash === '#test') Object.assign(window, { __nostos: { scene, get save() { return save; }, set stage(i: number) { save.stage = save.reached = i; title(); }, get mode() { return mode; } } });
