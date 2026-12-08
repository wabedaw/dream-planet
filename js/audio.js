// Dream Planet sound: a small synthesised soundtrack and sound effects (Web Audio only, no audio files).
// The music is a composed loop in C major. Its layers (pad, bass, music box, plucks, light drums)
// fade in and out with what the player is doing: calm on the title screen, fuller while exploring,
// and bouncier inside the mini-games.

const BPM = 88, STEP = 60 / BPM / 4, BAR = STEP * 16;
const opt = { sfx: true, music: true };
let ac = null, out, sfxBus, ambBus, musicBus, verbIn, noiseBuf, started = false;
const layer = {}, level = {};
let scene = 'title', sceneT = 0;

const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const rand = (a, b) => a + Math.random() * (b - a);
const ok = () => ac && opt.sfx && ac.state === 'running';
const now = () => ac.currentTime + 0.01;

// ---------- set-up ----------
export function initAudio() {
  if (!ac) build();
  if (!ac) return;
  started = true;
  if (ac.state === 'suspended' && !document.hidden) ac.resume().then(syncMusic).catch(() => {});
  syncMusic();
}
export const audioRunning = () => !!ac && ac.state === 'running';

function gain(v, to) { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
function filter(type, f, q = 0.7) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

function build() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { ac = new AC(); } catch (e) { ac = null; return; }
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.25;
  out = gain(0.85); out.connect(comp); comp.connect(ac.destination);

  // one soft room shared by the music and the effects
  const verb = ac.createConvolver(); verb.buffer = impulse(2.8);
  verbIn = gain(1); verbIn.connect(verb); verb.connect(gain(0.32, out));

  noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  sfxBus = gain(opt.sfx ? 1 : 0, out); sfxBus.connect(gain(0.2, verbIn));
  ambBus = gain(0, sfxBus);
  musicBus = gain(0, out); musicBus.connect(gain(0.42, verbIn));

  // a tape-like echo behind the music box
  const echo = ac.createDelay(1); echo.delayTime.value = STEP * 3;
  const damp = filter('lowpass', 2400), fb = gain(0.3);
  echo.connect(damp); damp.connect(fb); fb.connect(echo); damp.connect(gain(0.45, musicBus));

  for (const n of ['pad', 'bass', 'bell', 'arp', 'shaker', 'kick', 'clap']) { layer[n] = gain(0, musicBus); level[n] = 0; }
  layer.bell.connect(echo);

  // a quiet breeze under the birdsong
  const wind = ac.createBufferSource(); wind.buffer = noiseBuf; wind.loop = true;
  const wf = filter('bandpass', 420, 0.6), wg = gain(0.012), lfo = ac.createOscillator(), lg = gain(160);
  lfo.frequency.value = 0.07; lfo.connect(lg); lg.connect(wf.frequency);
  wind.connect(wf); wf.connect(wg); wg.connect(ambBus); wind.start(); lfo.start();

  setInterval(ambience, 250);
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend().catch(() => {});
    else if (started) ac.resume().catch(() => {});
  });
  applyScene(0.01);
}

function impulse(sec) {
  const sr = ac.sampleRate, n = Math.floor(sr * sec), b = ac.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.4 * k); // the tail gets darker as it fades
      d[i] = lp * Math.pow(1 - k, 2.6) * Math.min(1, i / (sr * 0.012));
    }
  }
  return b;
}

// ---------- building blocks ----------
function route(node, dest, pan) {
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(dest); }
  else node.connect(dest);
}
// one oscillator with an attack/decay envelope and an optional pitch glide
function voice({ type = 'sine', f, f2, t, a = 0.005, d = 0.2, v = 0.2, dest = sfxBus, pan = 0, lp = 0, detune = 0 }) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  if (detune) o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  if (lp) { const fl = filter('lowpass', lp); o.connect(fl); fl.connect(g); } else o.connect(g);
  route(g, dest, pan);
  o.start(t); o.stop(t + a + d + 0.05);
}
// a burst of filtered noise (whooshes, steps, shakers)
function hiss({ t, d = 0.1, v = 0.1, type = 'bandpass', f = 1000, f2, q = 1, a = 0.003, dest = sfxBus, pan = 0 }) {
  const s = ac.createBufferSource(), fl = filter(type, f, q), g = ac.createGain();
  s.buffer = noiseBuf;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  s.connect(fl); fl.connect(g); route(g, dest, pan);
  s.start(t, Math.random() * 2); s.stop(t + a + d + 0.05);
}
// a music-box tine: a pure tone with a quick metallic shimmer on top
function bell(f, t, v, { d = 1.1, dest = sfxBus, pan = 0 } = {}) {
  voice({ f, t, a: 0.003, d, v, dest, pan });
  voice({ f: f * 2, t, a: 0.002, d: d * 0.4, v: v * 0.22, dest, pan });
  voice({ f: f * 5.4, t, a: 0.001, d: d * 0.12, v: v * 0.07, dest, pan });
}
function sparkle(t, n = 6, v = 0.018) {
  for (let k = 0; k < n; k++) voice({ f: rand(2600, 5200), t: t + rand(0, 0.5), a: 0.002, d: 0.12, v, pan: rand(-0.6, 0.6) });
}
function chord(ms, t, v, d, type = 'triangle') {
  for (const m of ms) voice({ type, f: mtof(m), t, a: 0.08, d, v, lp: 2200, detune: rand(-6, 6) });
}

// ---------- the song ----------
const CH = {
  C: { r: 36, t: [0, 4, 7], c: 11 }, Am: { r: 45, t: [9, 0, 4], c: 7 }, F: { r: 41, t: [5, 9, 0], c: 4 },
  G: { r: 43, t: [7, 11, 2], c: 9 }, Dm: { r: 38, t: [2, 5, 9], c: 0 }, Em: { r: 40, t: [4, 7, 11], c: 2 },
};
const PROG = 'C Am F G C Am Dm G F G Em Am F G C C'.split(' ');
const inRange = (pc, lo) => lo + ((pc - lo % 12 + 12) % 12);
for (const k in CH) {
  const c = CH[k];
  c.pad = [...c.t.map(pc => inRange(pc, 55)), inRange(c.c, 67)].sort((a, b) => a - b);
  const tri = c.t.map(pc => inRange(pc, 64)).sort((a, b) => a - b);
  c.arp = [tri[0], tri[1], tri[2], tri[0] + 12];
}
const ARP = [0, 1, 2, 3, 1, 2, 3, 2];
const SCALE = [67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86, 88];
const RH = [[0, 4, 8, 12], [0, 3, 6, 8, 12], [0, 2, 4, 8, 12], [0, 6, 8, 12, 14], [0, 4, 6, 8, 10], [2, 4, 6, 8, 12]];

function mulberry(a) {
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function toChord(i, pcs) {
  for (const o of [0, -1, 1, -2, 2, -3, 3]) { const j = i + o; if (j >= 0 && j < SCALE.length && pcs.includes(SCALE[j] % 12)) return j; }
  return i;
}
// a melody with four-bar phrases: bars 5–7 of each phrase reuse the rhythm of bars 1–3 so it stays hummable
function compose(seed) {
  const rnd = mulberry(seed), bars = [];
  let i = 5;
  PROG.forEach((name, b) => {
    const ch = CH[name], p = b % 8, end = p === 3 || p === 7;
    const rh = end ? (p === 7 ? [0, 8] : [0, 4, 8]) : p >= 4 ? bars[b - 4].rh : RH[Math.floor(rnd() * RH.length)];
    const notes = {};
    rh.forEach((s, k) => {
      const lean = (i > 9 ? -1 : 0) + (i < 3 ? 1 : 0);
      i = Math.max(0, Math.min(SCALE.length - 1, i + [-2, -1, -1, 1, 1, 2, 0, -3, 3][Math.floor(rnd() * 9)] + lean));
      const last = k === rh.length - 1;
      // downbeats sit on the chord; the other beats may add its colour note; off-beats pass freely
      if (s % 8 === 0 || (end && last)) i = toChord(i, b === PROG.length - 1 && last ? [0] : ch.t);
      else if (s % 4 === 0) i = toChord(i, [...ch.t, ch.c]);
      notes[s] = { m: SCALE[i], d: (rh[k + 1] ?? 16) - s };
    });
    bars.push({ rh, notes });
  });
  return bars.map(x => x.notes);
}
const MEL = [compose(11), compose(29)];

// instruments (each plays into its layer so the scene fades reach notes already scheduled)
function padNote(m, t, len) {
  for (const det of [-7, 7]) {
    const o = ac.createOscillator(), g = ac.createGain(), fl = filter('lowpass', 1100);
    o.type = 'triangle'; o.frequency.value = mtof(m); o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.03, t + 0.9);
    g.gain.setValueAtTime(0.03, t + len);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 1.4);
    o.connect(fl); fl.connect(g); g.connect(layer.pad);
    o.start(t); o.stop(t + len + 1.5);
  }
}
const bassNote = (m, t, d) => { voice({ f: mtof(m), t, a: 0.01, d, v: 0.24, dest: layer.bass, lp: 500 }); voice({ type: 'triangle', f: mtof(m), t, a: 0.01, d: d * 0.6, v: 0.06, dest: layer.bass, lp: 900 }); };
const pluck = (m, t, pan) => voice({ type: 'triangle', f: mtof(m), t, a: 0.003, d: 0.3, v: 0.05, dest: layer.arp, pan, lp: 2800 });
const kick = t => voice({ f: 150, f2: 46, t, a: 0.003, d: 0.26, v: 0.34, dest: layer.kick });
const shaker = (t, v) => hiss({ t, d: 0.045, v, type: 'highpass', f: 6500, dest: layer.shaker, pan: 0.2 });
function clap(t) {
  for (const o of [0, 0.011, 0.023]) hiss({ t: t + o, d: 0.02, v: 0.1, f: 1400, q: 0.8, dest: layer.clap });
  hiss({ t: t + 0.03, d: 0.13, v: 0.07, f: 1300, q: 0.8, dest: layer.clap });
}
const live = n => level[n] > 0 || ac.currentTime - sceneT < 4;

let timer = 0, nextT = 0, stepI = 0;
function playStep(i, t) {
  const s = i % 16, barN = Math.floor(i / 16), bar = barN % PROG.length, cycle = Math.floor(barN / PROG.length) % 4, ch = CH[PROG[bar]];
  if (s === 0 && live('pad')) for (const m of ch.pad) padNote(m, t, BAR);
  if (live('bass')) {
    if (s === 0) bassNote(ch.r, t, STEP * 7);
    else if (s === 8) bassNote(ch.r + 7, t, STEP * 4);
    else if (s === 14) bassNote(ch.r + 12, t, STEP * 1.5);
  }
  // every fourth time round the melody rests and the plucks carry the tune
  if (cycle !== 3 && live('bell')) {
    const n = MEL[cycle % 2][bar][s];
    if (n) bell(mtof(n.m), t, 0.085, { d: Math.min(1.6, n.d * STEP + 0.6), dest: layer.bell, pan: rand(-0.25, 0.25) });
  }
  if (s % 2 === 0 && live('arp')) pluck(ch.arp[ARP[s / 2]] + (cycle === 3 ? 12 : 0), t, s % 4 ? 0.35 : -0.35);
  if (live('shaker')) { if (s % 4 === 2) shaker(t, 0.07); else if (s % 2) shaker(t, 0.025); }
  if ((s === 0 || s === 8) && live('kick')) kick(t);
  if ((s === 4 || s === 12) && live('clap')) clap(t);
}
function tick() {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime;
  if (nextT < t - 0.2) nextT = t + 0.05; // the tab was busy: skip ahead instead of rushing
  while (nextT < t + 0.2) { playStep(stepI++, nextT); nextT += STEP; }
}
function syncMusic() {
  if (!ac) return;
  const t = ac.currentTime;
  musicBus.gain.cancelScheduledValues(t);
  musicBus.gain.setTargetAtTime(opt.music ? 0.6 : 0, t, 0.5);
  if (opt.music && !timer) { nextT = t + 0.15; timer = setInterval(tick, 30); }
  if (!opt.music && timer) { clearInterval(timer); timer = 0; }
}

// how loud each layer is in each part of the game
const MIX = {
  title: { pad: 0.9, bass: 0.45, bell: 0.85, arp: 0, shaker: 0, kick: 0, clap: 0, amb: 0.5 },
  explore: { pad: 0.75, bass: 0.85, bell: 1, arp: 0.5, shaker: 0.55, kick: 0.4, clap: 0, amb: 1 },
  game: { pad: 0.55, bass: 1, bell: 0.7, arp: 1, shaker: 1, kick: 1, clap: 0.75, amb: 0 },
  menu: { pad: 0.8, bass: 0.5, bell: 0.6, arp: 0.25, shaker: 0, kick: 0, clap: 0, amb: 0.4 },
  inside: { pad: 0.8, bass: 0.7, bell: 0.85, arp: 0.4, shaker: 0.3, kick: 0.2, clap: 0, amb: 0 },
};
function applyScene(tc = 0.7) {
  if (!ac) return;
  const mix = MIX[scene] || MIX.title, t = ac.currentTime;
  sceneT = t;
  for (const n in layer) { level[n] = mix[n]; layer[n].gain.setTargetAtTime(mix[n], t, tc); }
  ambBus.gain.setTargetAtTime(mix.amb, t, 1.2);
}
export function setMusicScene(name) {
  if (name === scene) return;
  scene = name;
  applyScene();
}

// birds now and then while the player is outdoors
let nextBird = 0;
function ambience() {
  if (!ok() || (MIX[scene] || MIX.title).amb <= 0) return;
  const t = ac.currentTime;
  if (t < nextBird) return;
  nextBird = t + rand(3.5, 9);
  const pan = rand(-0.8, 0.8), base = rand(2300, 3500), n = 2 + Math.floor(Math.random() * 4), up = Math.random() < 0.5;
  for (let k = 0; k < n; k++) {
    voice({ f: base * rand(0.95, 1.1), f2: base * (up ? 1.4 : 0.72), t: t + 0.05 + k * rand(0.07, 0.12), a: 0.008, d: 0.055, v: 0.03, dest: ambBus, pan });
  }
}

// ---------- effects ----------
export const sfx = {
  click() { if (!ok()) return; voice({ type: 'triangle', f: 1100, f2: 650, t: now(), a: 0.002, d: 0.05, v: 0.09 }); },
  pop() {
    if (!ok()) return; const t = now();
    voice({ f: 380, f2: 980, t, a: 0.004, d: 0.09, v: 0.16 });
    voice({ f: 1500, t: t + 0.04, a: 0.002, d: 0.05, v: 0.03 });
  },
  dice() {
    if (!ok()) return; const t = now();
    for (let k = 0; k < 4; k++) voice({ type: 'triangle', f: 600 + k * 160, t: t + k * 0.06, a: 0.002, d: 0.03, v: 0.07, pan: k % 2 ? 0.3 : -0.3 });
    voice({ f: 420, f2: 1100, t: t + 0.26, a: 0.004, d: 0.1, v: 0.16 });
  },
  // fireworks: a rocket whistling up, the soft thump of the burst, then sparkles crackling as they fall
  whistle(pan = 0) { if (!ok()) return; const t = now(); voice({ type: 'sine', f: 700, f2: 1900, t, a: 0.05, d: 0.9, v: 0.035, pan }); hiss({ t, d: 0.8, v: 0.03, f: 2500, f2: 5000, q: 2, pan }); },
  boom(pan = 0, big = 1) {
    if (!ok()) return; const t = now();
    voice({ f: 95 * (0.85 + Math.random() * 0.3), f2: 38, t, a: 0.004, d: 0.7 * big, v: 0.22 * big, lp: 600, pan });
    hiss({ t, d: 0.5 * big, v: 0.1 * big, type: 'lowpass', f: 900, f2: 120, pan });
    for (let k = 0; k < 10; k++) hiss({ t: t + 0.35 + Math.random() * 0.9, d: 0.03, v: 0.025, f: 3500 + Math.random() * 2500, q: 4, pan: pan + rand(-0.4, 0.4) });
  },
  coin() { if (!ok()) return; const t = now(); bell(1568, t, 0.09, { d: 0.45 }); bell(2093, t + 0.07, 0.1, { d: 0.8 }); },
  good() {
    if (!ok()) return; const t = now();
    [72, 76, 79].forEach((m, k) => bell(mtof(m), t + k * 0.07, 0.12, { d: 0.8 }));
    voice({ type: 'triangle', f: mtof(84), t: t + 0.21, a: 0.005, d: 0.5, v: 0.07 });
  },
  bad() {
    if (!ok()) return; const t = now();
    voice({ type: 'triangle', f: 330, f2: 300, t, a: 0.01, d: 0.12, v: 0.12, lp: 1500 });
    voice({ type: 'triangle', f: 262, f2: 220, t: t + 0.15, a: 0.01, d: 0.2, v: 0.12, lp: 1500 });
  },
  win() {
    if (!ok()) return; const t = now();
    [72, 76, 79, 84].forEach((m, k) => { bell(mtof(m), t + k * 0.1, 0.12, { d: 0.9 }); voice({ type: 'triangle', f: mtof(m - 12), t: t + k * 0.1, d: 0.25, v: 0.05 }); });
    chord([60, 64, 67, 72], t + 0.4, 0.05, 1.3);
    sparkle(t + 0.4);
  },
  // the result stars pop in one by one (see .stars.big in the CSS): ring a chime with each earned star
  result(stars) {
    if (!ok()) return; const t = now();
    for (let k = 0; k < stars; k++) { bell(mtof([79, 84, 88][k]), t + 0.22 + k * 0.18, 0.13, { d: 1 }); sparkle(t + 0.22 + k * 0.18, 3); }
    const end = t + 0.3 + stars * 0.18;
    chord(stars === 3 ? [60, 64, 67, 72, 76] : [60, 64, 67], end, 0.045, 1.5);
    if (stars === 3) [84, 88, 91, 96].forEach((m, k) => bell(mtof(m), end + 0.1 + k * 0.08, 0.06, { d: 0.9 }));
  },
  talk(voiceN = 0) {
    if (!ok()) return; const t = now(), base = 430 * Math.pow(2, voiceN / 12), n = 3 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) voice({ f: base * rand(0.9, 1.3), f2: base * rand(0.8, 1.4), t: t + k * 0.085, a: 0.01, d: 0.06, v: 0.09, lp: 2200 });
  },
  friend() { if (!ok()) return; const t = now() + 0.4; [79, 84, 88, 91].forEach((m, k) => bell(mtof(m), t + k * 0.07, 0.08, { d: 0.7 })); },
  step(surface = 'grass', side = 0) {
    if (!ok()) return; const t = now(), pan = side ? 0.12 : -0.12, r = rand(0.85, 1.15);
    if (surface === 'stone') { hiss({ t, d: 0.03, v: 0.04, f: 1900 * r, q: 2.5, pan }); voice({ f: 170 * r, f2: 120, t, a: 0.002, d: 0.05, v: 0.04, pan }); }
    else if (surface === 'path') hiss({ t, d: 0.06, v: 0.04, f: 2600 * r, q: 0.8, pan });
    else if (surface === 'sand') hiss({ t, d: 0.09, v: 0.055, type: 'lowpass', f: 1500 * r, pan });
    else { hiss({ t, d: 0.07, v: 0.1, type: 'lowpass', f: 900 * r, pan }); hiss({ t: t + 0.01, d: 0.04, v: 0.02, type: 'highpass', f: 4500, pan }); }
  },
  door() {
    if (!ok()) return; const t = now();
    hiss({ t, d: 0.35, v: 0.07, f: 300, f2: 2200, q: 0.7 });
    bell(mtof(84), t + 0.18, 0.09, { d: 0.9 }); bell(mtof(91), t + 0.27, 0.07, { d: 1 });
  },
  close() { if (!ok()) return; hiss({ t: now(), d: 0.25, v: 0.11, f: 1800, f2: 350, q: 0.7 }); },
  page() {
    if (!ok()) return; const t = now();
    hiss({ t, d: 0.06, v: 0.06, type: 'highpass', f: 2500, q: 0.5 });
    hiss({ t: t + 0.09, d: 0.08, v: 0.05, f: 3500, q: 0.6 });
  },
  lantern() {
    if (!ok()) return; const t = now(), notes = [84, 86, 88, 91, 93, 96, 98, 100];
    for (let k = 0; k < 10; k++) bell(mtof(notes[Math.floor(Math.random() * notes.length)]), t + k * 0.09, 0.05, { d: 0.9, pan: rand(-0.5, 0.5) });
    chord([60, 64, 67, 71], t, 0.035, 1.8, 'sine');
  },
  discover() {
    if (!ok()) return; const t = now();
    chord([57, 64, 69, 71], t, 0.04, 2.2, 'sine');
    [93, 88, 84, 81, 76].forEach((m, k) => bell(mtof(m), t + 0.2 + k * 0.16, 0.07, { d: 1.2, pan: k % 2 ? 0.3 : -0.3 }));
  },
  finale() {
    if (!ok()) return; const t = now();
    sfx.win();
    [72, 76, 79, 84, 88, 91, 96].forEach((m, k) => bell(mtof(m), t + 0.9 + k * 0.08, 0.08, { d: 1 }));
    chord([60, 64, 67, 72, 76, 79], t + 1.5, 0.04, 2.2);
    sparkle(t + 1.4, 14);
  },
  launch() {
    if (!ok()) return; const t = now();
    hiss({ t, a: 0.6, d: 2, v: 0.25, type: 'lowpass', f: 140, f2: 900, q: 0.8 });
    voice({ f: 55, f2: 40, t, a: 0.4, d: 1.8, v: 0.18 });
    hiss({ t: t + 0.8, a: 0.2, d: 1.3, v: 0.07, f: 400, f2: 3200, q: 0.6 });
  },
  // the Wonder Door opening: a rising shimmer over a soft whoosh
  portal() {
    if (!ok()) return; const t = now();
    hiss({ t, a: 0.3, d: 1.2, v: 0.08, f: 400, f2: 4200, q: 0.7 });
    [72, 76, 79, 83, 86, 91, 95, 98].forEach((m, k) => bell(mtof(m), t + 0.15 + k * 0.07, 0.055, { d: 1.1, pan: k % 2 ? 0.35 : -0.35 }));
    chord([60, 67, 71, 76], t + 0.6, 0.03, 2.2, 'sine');
  },
  blip(k = 0) { if (!ok()) return; voice({ type: 'square', f: 660 + k * 55, t: now(), a: 0.003, d: 0.05, v: 0.035, lp: 3000 }); },
};

// ---------- switches ----------
export function setSound(v) {
  opt.sfx = !!v;
  if (ac) sfxBus.gain.setTargetAtTime(opt.sfx ? 1 : 0, ac.currentTime, 0.05);
}
export function setMusic(v) {
  opt.music = !!v;
  syncMusic();
}
export const soundOn = () => opt.sfx;
export const musicOn = () => opt.music;
