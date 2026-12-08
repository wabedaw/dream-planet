// Painted reliefs for the temple walls, drawn on canvases: kings, queens and gods in the classic Egyptian pose (head and
// legs seen from the side, shoulders from the front), columns of hieroglyphs between them, a frieze along the top and
// a dado below; and the big scenes the temples are known for (a chariot charge and the camp at Kadesh, the god's boat
// carried by priests, Hathor as a cow stepping out of the papyrus, Isis with baby Horus, the plants and animals of
// Thutmose III's "botanical garden", a French inscription from 1799, carved crosses). Plus ceilings (stars, vultures),
// column wraps and the Hathor faces on Nefertari's pillars.
import { canvasTex } from '../builds.js';

const PI = Math.PI, TAU = PI * 2;
const rng = (seed = 1) => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

// the painters' colours
const C = {
  man: '#b4553a', woman: '#e2a95c', amun: '#3d62b3', green: '#4a9b6c', white: '#f4eedb', blue: '#2f6db3', lblue: '#5fa3cf',
  red: '#c4412f', yellow: '#e4b53d', gold: '#e8b93f', black: '#2b211a', wig: '#2a2a3a', ink: 'rgba(86,52,26,0.85)',
};

// ---------- drawing in a figure's own units: feet at (0, 0), top of the head at y = -1, facing +x ----------
function shape(x, pts, fill, k) {
  x.beginPath(); x.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
  x.closePath();
  if (fill) { x.globalAlpha = k; x.fillStyle = fill; x.fill(); x.globalAlpha = 1; }
  x.stroke();
}
function oval(x, cx, cy, rx, ry, fill, k, rot = 0) {
  x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, TAU);
  if (fill) { x.globalAlpha = k; x.fillStyle = fill; x.fill(); x.globalAlpha = 1; }
  x.stroke();
}
function line(x, ...p) { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); }
function ankh(x, cx, cy, s, k) {
  oval(x, cx, cy - 0.06 * s, 0.022 * s, 0.035 * s, null, k);
  shape(x, [cx - 0.008 * s, cy - 0.025 * s, cx + 0.008 * s, cy - 0.025 * s, cx + 0.01 * s, cy + 0.07 * s, cx - 0.01 * s, cy + 0.07 * s], C.gold, k);
  shape(x, [cx - 0.04 * s, cy - 0.03 * s, cx + 0.04 * s, cy - 0.03 * s, cx + 0.04 * s, cy - 0.015 * s, cx - 0.04 * s, cy - 0.015 * s], C.gold, k);
}
function was(x, hx, hy, k) {
  // a tall staff with an animal-head top and a forked foot
  line(x, hx, hy - 0.2, hx, -0.01);
  shape(x, [hx - 0.005, hy - 0.2, hx + 0.04, hy - 0.24, hx + 0.045, hy - 0.215, hx + 0.005, hy - 0.19], C.gold, k);
  line(x, hx, -0.01, hx - 0.015, 0.0); line(x, hx, -0.01, hx + 0.015, 0.0);
}
function sistrum(x, hx, hy, k) {
  line(x, hx, hy, hx, hy - 0.08);
  oval(x, hx, hy - 0.12, 0.028, 0.045, C.gold, k);
  for (const d of [-0.012, 0.012]) line(x, hx - 0.025, hy - 0.12 + d, hx + 0.025, hy - 0.12 + d);
}
function lotus(x, hx, hy, k) {
  line(x, hx, hy, hx + 0.05, hy - 0.12);
  shape(x, [hx + 0.05, hy - 0.12, hx + 0.02, hy - 0.19, hx + 0.05, hy - 0.16, hx + 0.07, hy - 0.2, hx + 0.08, hy - 0.15, hx + 0.1, hy - 0.18], C.lblue, k);
}
function jar(x, hx, hy, k, col = C.red) { shape(x, [hx - 0.025, hy, hx + 0.025, hy, hx + 0.03, hy - 0.04, hx + 0.015, hy - 0.07, hx - 0.015, hy - 0.07, hx - 0.03, hy - 0.04], col, k); }

// the head: a human face (and wig), a falcon's or an ibis's
function head(x, kind, k, wig = C.wig) {
  if (kind === 'falcon') {
    shape(x, [-0.07, -0.95, 0.04, -0.94, 0.08, -0.88, 0.09, -0.85, 0.06, -0.86, 0.05, -0.82, -0.06, -0.78], C.green, k);
    shape(x, [0.04, -0.9, 0.11, -0.88, 0.085, -0.85], C.yellow, k);
    oval(x, 0.025, -0.9, 0.012, 0.01, C.black, 1);
    line(x, 0.025, -0.89, 0.02, -0.86);
    shape(x, [-0.08, -0.93, -0.02, -0.93, -0.03, -0.72, -0.09, -0.74], C.blue, k);
    return;
  }
  if (kind === 'ibis') {
    oval(x, 0.0, -0.89, 0.05, 0.045, C.black, k);
    x.beginPath(); x.moveTo(0.04, -0.9); x.quadraticCurveTo(0.14, -0.88, 0.17, -0.8); x.stroke();
    shape(x, [-0.08, -0.92, -0.01, -0.9, -0.02, -0.72, -0.09, -0.74], C.blue, k);
    return;
  }
  oval(x, 0.01, -0.87, 0.058, 0.068, kind === 'woman' ? C.woman : kind === 'amun' ? C.amun : kind === 'green' ? C.green : C.man, k);
  shape(x, [0.062, -0.885, 0.085, -0.86, 0.064, -0.85], null, k);
  oval(x, 0.035, -0.89, 0.014, 0.007, C.black, 1);
  if (kind === 'woman') shape(x, [-0.075, -0.95, 0.045, -0.95, 0.055, -0.9, 0.03, -0.9, 0.035, -0.74, 0.0, -0.73, -0.02, -0.82, -0.08, -0.8], wig, k);
  else if (kind === 'shaved') { /* a shaven priest's head */ }
  else shape(x, [-0.068, -0.94, 0.045, -0.94, 0.05, -0.89, 0.025, -0.89, 0.0, -0.8, -0.07, -0.8], wig, k);
}
function crown(x, kind, k) {
  switch (kind) {
    case 'blue':   // the blue war crown, gold dots and a cobra at the front
      shape(x, [-0.07, -0.88, -0.075, -0.98, -0.04, -1.06, 0.03, -1.07, 0.07, -1.0, 0.06, -0.9], C.blue, k);
      x.globalAlpha = k; x.fillStyle = C.gold; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(-0.04 + (i % 3) * 0.035, -0.94 - (i / 3 | 0) * 0.06, 0.008, 0, TAU); x.fill(); } x.globalAlpha = 1;
      shape(x, [0.06, -0.93, 0.085, -0.95, 0.075, -0.9], C.gold, k);
      break;
    case 'white':
      x.beginPath(); x.moveTo(-0.06, -0.9); x.quadraticCurveTo(-0.07, -1.12, -0.01, -1.16); x.quadraticCurveTo(0.05, -1.12, 0.06, -0.9); x.closePath();
      x.globalAlpha = k; x.fillStyle = C.white; x.fill(); x.globalAlpha = 1; x.stroke();
      break;
    case 'double':
      x.beginPath(); x.moveTo(-0.03, -0.98); x.quadraticCurveTo(-0.04, -1.16, 0.0, -1.19); x.quadraticCurveTo(0.04, -1.15, 0.035, -0.98); x.closePath();
      x.globalAlpha = k; x.fillStyle = C.white; x.fill(); x.globalAlpha = 1; x.stroke();
      shape(x, [-0.075, -0.89, -0.075, -1.1, -0.045, -1.1, -0.045, -0.99, 0.06, -0.99, 0.065, -0.89], C.red, k);
      x.beginPath(); x.moveTo(-0.045, -1.0); x.quadraticCurveTo(0.02, -1.04, 0.03, -1.0); x.stroke();
      break;
    case 'nemes':
      shape(x, [-0.08, -0.8, -0.07, -0.93, 0.0, -0.96, 0.06, -0.92, 0.055, -0.88, 0.03, -0.86, 0.04, -0.74, 0.0, -0.74, -0.02, -0.82], C.yellow, k);
      for (let i = 0; i < 4; i++) line(x, -0.07 + i * 0.03, -0.93, -0.075 + i * 0.03, -0.81);
      break;
    case 'plumes':   // Amun's two tall plumes on a flat cap
      shape(x, [-0.06, -0.93, 0.05, -0.93, 0.05, -0.97, -0.06, -0.97], C.red, k);
      for (const px of [-0.035, 0.005]) {
        shape(x, [px, -0.97, px + 0.03, -0.97, px + 0.03, -1.32, px, -1.29], C.yellow, k);
        for (let i = 1; i < 5; i++) line(x, px, -0.97 - i * 0.065, px + 0.03, -0.97 - i * 0.065);
      }
      break;
    case 'disk':     // the sun's red disc with a cobra
      oval(x, -0.005, -1.02, 0.07, 0.07, C.red, k);
      shape(x, [0.05, -0.97, 0.07, -1.0, 0.06, -0.95], C.gold, k);
      break;
    case 'horns':    // cow's horns round the sun's disc (Hathor and Isis)
      oval(x, -0.005, -1.02, 0.055, 0.055, C.red, k);
      x.lineWidth *= 1.6; x.beginPath(); x.moveTo(-0.07, -0.95); x.quadraticCurveTo(-0.11, -1.06, -0.05, -1.1); x.moveTo(0.06, -0.95); x.quadraticCurveTo(0.1, -1.06, 0.04, -1.1); x.stroke(); x.lineWidth /= 1.6;
      break;
    case 'atef':     // Osiris's white crown with a feather each side
      x.beginPath(); x.moveTo(-0.045, -0.92); x.quadraticCurveTo(-0.05, -1.12, 0.0, -1.15); x.quadraticCurveTo(0.05, -1.12, 0.045, -0.92); x.closePath();
      x.globalAlpha = k; x.fillStyle = C.white; x.fill(); x.globalAlpha = 1; x.stroke();
      for (const sd of [-1, 1]) shape(x, [sd * 0.045, -0.93, sd * 0.075, -0.95, sd * 0.07, -1.12, sd * 0.05, -1.1], C.yellow, k);
      break;
    case 'cap':      // Ptah's close blue cap
      x.beginPath(); x.arc(0.0, -0.87, 0.066, PI * 1.0, PI * 2.05); x.closePath(); x.globalAlpha = k; x.fillStyle = C.blue; x.fill(); x.globalAlpha = 1; x.stroke();
      break;
    case 'queen':    // a vulture cap, a ring of cobras, the sun's disc and two tall plumes
      shape(x, [-0.075, -0.93, 0.05, -0.94, 0.06, -0.89, -0.08, -0.84], C.yellow, k);
      shape(x, [-0.05, -0.95, 0.04, -0.95, 0.04, -0.99, -0.05, -0.99], C.lblue, k);
      oval(x, -0.005, -1.03, 0.04, 0.04, C.red, k);
      for (const px of [-0.03, 0.0]) shape(x, [px, -1.0, px + 0.028, -1.0, px + 0.028, -1.27, px, -1.25], C.white, k);
      break;
    case 'throne':
      shape(x, [-0.03, -0.95, 0.03, -0.95, 0.03, -1.05, 0.0, -1.05, 0.0, -1.0, -0.03, -1.0], C.blue, k);
      break;
  }
}

// a standing figure H tall with its feet at (cx, base), facing dir (1 = right). who: king, queen, amun, ra, horus,
// isis, hathor, mut, ptah, osiris, thoth, priest. o: { crown, hold, paint }
const WHO = {
  king: { body: 'man', head: 'man', crown: 'blue', hold: 'offer' },
  queen: { body: 'woman', head: 'woman', crown: 'queen', hold: 'sistrum', dress: C.white },
  amun: { body: 'man', head: 'amun', crown: 'plumes', hold: 'was', skin: C.amun },
  ra: { body: 'man', head: 'falcon', crown: 'disk', hold: 'was' },
  horus: { body: 'man', head: 'falcon', crown: 'double', hold: 'was' },
  isis: { body: 'woman', head: 'woman', crown: 'horns', hold: 'ankh', dress: C.red },
  hathor: { body: 'woman', head: 'woman', crown: 'horns', hold: 'ankh', dress: C.green },
  mut: { body: 'woman', head: 'woman', crown: 'double', hold: 'ankh', dress: C.red },
  ptah: { body: 'mummy', head: 'green', crown: 'cap', hold: 'staff', skin: C.green, wrap: '#e4dcc0' },
  osiris: { body: 'mummy', head: 'green', crown: 'atef', hold: 'crook', skin: C.green, wrap: C.white },
  thoth: { body: 'man', head: 'ibis', crown: null, hold: 'palette' },
  priest: { body: 'man', head: 'shaved', crown: null, hold: 'incense' },
};
export function figure(x, cx, base, H, dir, who, o = {}) {
  const w = WHO[who] || WHO.king, k = o.paint == null ? 0.85 : o.paint, skin = w.skin || (w.body === 'woman' ? C.woman : C.man), hold = o.hold || w.hold;
  x.save(); x.translate(cx, base); x.scale(dir * H, H);
  x.strokeStyle = C.ink; x.lineWidth = 0.011; x.lineJoin = x.lineCap = 'round';
  if (w.body === 'mummy') {
    shape(x, [-0.07, 0, 0.09, 0, 0.1, -0.4, 0.08, -0.76, -0.08, -0.76, -0.09, -0.4], w.wrap, k);
    for (let i = 1; i < 6; i++) line(x, -0.085, -i * 0.12, 0.095, -i * 0.12 - 0.02);
    shape(x, [0.05, -0.66, 0.12, -0.66, 0.12, -0.6, 0.05, -0.6], skin, k);
    if (hold === 'staff') { line(x, 0.14, -0.02, 0.14, -0.8); shape(x, [0.125, -0.8, 0.155, -0.8, 0.155, -0.86, 0.125, -0.86], C.blue, k); ankh(x, 0.14, -0.7, 1, k); }
    else { x.beginPath(); x.moveTo(0.08, -0.62); x.lineTo(0.08, -0.82); x.arc(0.105, -0.82, 0.025, PI, 0); x.stroke(); line(x, 0.06, -0.62, 0.0, -0.8); }
    shape(x, [-0.11, -0.8, 0.1, -0.8, 0.09, -0.74, -0.1, -0.74], C.lblue, k);
  } else if (w.body === 'woman') {
    // the back arm, the long dress, shoulders, the front arm
    shape(x, [-0.09, -0.76, -0.06, -0.76, -0.07, -0.5, -0.1, -0.5], skin, k);
    shape(x, [-0.075, -0.02, 0.085, -0.02, 0.075, -0.4, 0.085, -0.6, 0.1, -0.7, -0.08, -0.72, -0.085, -0.4], o.dress || w.dress || C.white, k);
    shape(x, [-0.07, -0.02, 0.0, -0.02, 0.0, 0.0, -0.08, 0.0], skin, k); shape(x, [0.02, -0.02, 0.11, -0.02, 0.12, 0.0, 0.02, 0.0], skin, k);
    shape(x, [-0.08, -0.7, 0.085, -0.7, 0.1, -0.79, -0.1, -0.79], skin, k);
    shape(x, [-0.1, -0.8, 0.1, -0.8, 0.09, -0.75, -0.09, -0.75], C.lblue, k);
    shape(x, [0.08, -0.77, 0.11, -0.76, 0.22, -0.64, 0.2, -0.62], skin, k);
  } else {
    // the back arm, legs, the white kilt, the torso, the broad collar, the front arm
    shape(x, [-0.11, -0.76, -0.07, -0.76, -0.09, -0.5, -0.12, -0.5], skin, k);
    shape(x, [-0.07, 0, -0.02, 0, 0.0, -0.4, -0.08, -0.4], skin, k);
    shape(x, [0.07, 0, 0.13, 0, 0.07, -0.4, 0.0, -0.4], skin, k);
    shape(x, [-0.12, -0.025, -0.01, -0.025, -0.01, 0, -0.12, 0], skin, k); shape(x, [0.05, -0.025, 0.17, -0.025, 0.17, 0, 0.05, 0], skin, k);
    shape(x, [-0.1, -0.36, 0.17, -0.37, 0.07, -0.56, -0.07, -0.56], C.white, k);
    line(x, 0.02, -0.54, 0.12, -0.39); line(x, 0.0, -0.54, 0.07, -0.38);
    shape(x, [-0.07, -0.56, 0.06, -0.56, 0.06, -0.53, -0.07, -0.53], C.yellow, k);
    shape(x, [-0.08, -0.55, 0.07, -0.55, 0.12, -0.78, -0.12, -0.78], skin, k);
    shape(x, [-0.12, -0.8, 0.11, -0.8, 0.1, -0.73, -0.11, -0.73], C.lblue, k);
    line(x, -0.11, -0.765, 0.1, -0.765);
    if (hold === 'offer' || hold === 'incense' || hold === 'palette') shape(x, [0.09, -0.77, 0.12, -0.76, 0.24, -0.66, 0.26, -0.73, 0.28, -0.72, 0.25, -0.62, 0.21, -0.62], skin, k);
    else shape(x, [0.09, -0.77, 0.12, -0.76, 0.2, -0.6, 0.17, -0.58], skin, k);
  }
  shape(x, [-0.025, -0.83, 0.035, -0.83, 0.035, -0.77, -0.025, -0.77], skin, k);
  head(x, w.head, k);
  if (w.body !== 'woman' && w.head !== 'falcon' && w.head !== 'ibis' && w.head !== 'shaved') shape(x, [0.04, -0.82, 0.06, -0.82, 0.065, -0.76, 0.045, -0.76], C.black, k);
  crown(x, o.crown || w.crown, k);
  // what they hold
  if (hold === 'offer') { jar(x, 0.27, -0.73, k); }
  else if (hold === 'incense') { line(x, 0.25, -0.66, 0.38, -0.66); jar(x, 0.38, -0.66, k, C.gold); x.globalAlpha = 0.4; line(x, 0.38, -0.74, 0.36, -0.82, 0.39, -0.9); x.globalAlpha = 1; }
  else if (hold === 'palette') { shape(x, [0.24, -0.76, 0.3, -0.76, 0.3, -0.62, 0.24, -0.62], C.white, k); }
  else if (hold === 'was') { was(x, 0.2, -0.6, k); ankh(x, -0.12, -0.46, 1, k); }
  else if (hold === 'ankh') { ankh(x, -0.1, -0.46, 1, k); ankh(x, 0.21, -0.58, 0.8, k); }
  else if (hold === 'sistrum') { sistrum(x, 0.21, -0.63, k); }
  else if (hold === 'flowers') { lotus(x, 0.21, -0.63, k); }
  x.restore();
}

// ---------- big scenes, each in a box of width W and height H with its ground at base ----------
function horse(x, k, col = '#d9c7a8') {
  // a horse in profile, facing +x, its hooves at y = 0, about 1 long and 0.75 high
  shape(x, [-0.45, -0.42, 0.25, -0.45, 0.42, -0.72, 0.52, -0.68, 0.38, -0.4, 0.3, -0.25, -0.35, -0.25, -0.5, -0.35], col, k);
  for (const lx of [-0.38, -0.28, 0.18, 0.28]) shape(x, [lx, -0.28, lx + 0.05, -0.28, lx + 0.04, 0, lx - 0.01, 0], col, k);
  shape(x, [0.32, -0.72, 0.42, -0.8, 0.4, -0.7], C.red, k);
  line(x, 0.3, -0.62, 0.15, -0.45);
}
function chariot(x, cx, base, H, dir, k) {
  x.save(); x.translate(cx, base); x.scale(dir * H, H); x.strokeStyle = C.ink; x.lineWidth = 0.008; x.lineJoin = x.lineCap = 'round';
  x.save(); x.translate(0.35, 0); horse(x, k, '#e8dcc4'); x.translate(0.08, 0.02); horse(x, k, '#c99a66'); x.restore();
  // the chariot: a wheel with six spokes, the car, the king drawing his bow
  oval(x, -0.35, -0.17, 0.17, 0.17, null, k);
  for (let i = 0; i < 3; i++) { const a = i * PI / 3; line(x, -0.35 - Math.cos(a) * 0.17, -0.17 - Math.sin(a) * 0.17, -0.35 + Math.cos(a) * 0.17, -0.17 + Math.sin(a) * 0.17); }
  shape(x, [-0.5, -0.2, -0.2, -0.2, -0.18, -0.45, -0.45, -0.42], C.gold, k);
  line(x, -0.2, -0.25, 0.1, -0.35);
  x.save(); x.translate(-0.33, -0.42); x.scale(0.62, 0.62); figure(x, 0, 0, 1, 1, 'king', { hold: 'none', paint: k, crown: 'blue' }); x.restore();
  x.beginPath(); x.arc(-0.12, -0.85, 0.22, -PI * 0.45, PI * 0.45); x.stroke();
  line(x, -0.07, -1.05, -0.07, -0.65);
  x.restore();
}
function soldiers(x, cx, base, H, dir, n, k) {
  for (let i = 0; i < n; i++) {
    x.save(); x.translate(cx + (i - (n - 1) / 2) * H * 0.26, base); x.scale(dir * H * 0.7, H * 0.7); x.strokeStyle = C.ink; x.lineWidth = 0.014;
    figure(x, 0, 0, 1, 1, 'priest', { hold: 'none', paint: k });
    shape(x, [0.12, -0.72, 0.24, -0.72, 0.24, -0.45, 0.18, -0.4, 0.12, -0.45], C.yellow, k);
    line(x, 0.3, -1.05, 0.3, -0.05);
    x.restore();
  }
}
function camp(x, cx, base, W, H, k) {
  // the camp at Kadesh: a wall of shields round tents, horses at their feed, the king's lion asleep
  x.save(); x.strokeStyle = C.ink; x.lineWidth = Math.max(1, H * 0.012);
  const x0 = cx - W / 2, y0 = base - H * 0.95;
  x.globalAlpha = k * 0.35; x.fillStyle = '#e9d6aa'; x.fillRect(x0, y0, W, H * 0.95); x.globalAlpha = 1;
  for (let i = 0; i < W / (H * 0.09); i++) for (const yy of [y0, base - H * 0.08]) oval(x, x0 + (i + 0.5) * H * 0.09, yy + H * 0.04, H * 0.04, H * 0.045, i % 2 ? C.yellow : C.red, k);
  for (let i = 0; i < 3; i++) { const tx = x0 + W * (0.2 + i * 0.3), ty = base - H * 0.5; shape(x, [tx - H * 0.12, ty, tx + H * 0.12, ty, tx + H * 0.08, ty - H * 0.2, tx - H * 0.08, ty - H * 0.2], C.white, k); }
  x.save(); x.translate(x0 + W * 0.65, base - H * 0.12); x.scale(H * 0.3, H * 0.3); x.lineWidth = 0.03; horse(x, k, '#d8b483'); x.restore();
  x.save(); x.translate(x0 + W * 0.25, base - H * 0.12); x.scale(-H * 0.3, H * 0.3); x.lineWidth = 0.03; horse(x, k, '#f0e6d2'); x.restore();
  // the lion
  x.save(); x.translate(x0 + W * 0.45, base - H * 0.62); x.scale(H * 0.2, H * 0.2); x.lineWidth = 0.05;
  shape(x, [-0.5, 0, 0.4, 0, 0.55, -0.2, 0.5, -0.35, 0.3, -0.4, 0.2, -0.25, -0.45, -0.22], C.yellow, k);
  oval(x, 0.45, -0.3, 0.18, 0.2, '#c98a3a', k);
  x.restore();
  x.restore();
}
function boat(x, cx, base, H, k, dir = 1) {
  // the god's boat with a shrine in the middle and ram heads at both ends, carried on poles by priests
  x.save(); x.translate(cx, base); x.scale(dir * H, H); x.strokeStyle = C.ink; x.lineWidth = 0.01; x.lineJoin = 'round';
  for (let i = 0; i < 5; i++) { x.save(); x.translate(-0.55 + i * 0.27, 0); x.scale(0.55, 0.55); x.lineWidth = 0.018; figure(x, 0, 0, 1, 1, 'priest', { hold: 'none', paint: k }); x.restore(); }
  shape(x, [-0.8, -0.5, 0.8, -0.5, 0.8, -0.47, -0.8, -0.47], C.gold, k);
  x.beginPath(); x.moveTo(-0.75, -0.6); x.quadraticCurveTo(0, -0.48, 0.75, -0.6); x.lineTo(0.7, -0.68); x.quadraticCurveTo(0, -0.58, -0.7, -0.68); x.closePath(); x.globalAlpha = k; x.fillStyle = C.gold; x.fill(); x.globalAlpha = 1; x.stroke();
  for (const sd of [-1, 1]) { oval(x, sd * 0.78, -0.72, 0.06, 0.05, C.gold, k); x.beginPath(); x.arc(sd * 0.78, -0.71, 0.04, 0, PI * 1.5); x.stroke(); }
  shape(x, [-0.2, -0.6, 0.2, -0.6, 0.2, -0.9, -0.2, -0.9], C.blue, k);
  shape(x, [-0.24, -0.9, 0.24, -0.9, 0.2, -0.95, -0.2, -0.95], C.gold, k);
  for (let i = 0; i < 4; i++) line(x, -0.15 + i * 0.1, -0.62, -0.15 + i * 0.1, -0.88);
  x.restore();
}
function cow(x, cx, base, H, k, dir = 1) {
  // Hathor as a cow, the sun between her horns, stepping out of the papyrus; the king stands under her chin
  x.save(); x.translate(cx, base); x.scale(dir * H, H); x.strokeStyle = C.ink; x.lineWidth = 0.01; x.lineJoin = 'round';
  for (let i = 0; i < 9; i++) { const px = -0.8 + i * 0.1; line(x, px, 0, px + 0.02, -0.75); shape(x, [px - 0.05, -0.75, px + 0.08, -0.75, px + 0.02, -0.88], C.green, k); }
  shape(x, [-0.4, -0.28, 0.25, -0.3, 0.35, -0.52, 0.5, -0.56, 0.58, -0.45, 0.5, -0.38, 0.35, -0.3, 0.3, -0.15, -0.3, -0.15, -0.45, -0.3], '#d9b55a', k);
  for (const lx of [-0.3, -0.2, 0.15, 0.25]) shape(x, [lx, -0.17, lx + 0.05, -0.17, lx + 0.04, 0, lx - 0.01, 0], '#d9b55a', k);
  x.globalAlpha = k * 0.6; x.fillStyle = C.black; for (const [a, b] of [[-0.2, -0.24], [0.05, -0.25], [-0.05, -0.2]]) { x.beginPath(); x.arc(a, b, 0.035, 0, TAU); x.fill(); } x.globalAlpha = 1;
  oval(x, 0.47, -0.72, 0.07, 0.07, C.red, k);
  x.beginPath(); x.moveTo(0.42, -0.56); x.quadraticCurveTo(0.35, -0.7, 0.43, -0.8); x.moveTo(0.52, -0.56); x.quadraticCurveTo(0.6, -0.7, 0.52, -0.8); x.stroke();
  x.save(); x.translate(0.52, 0); x.scale(0.42, 0.42); x.lineWidth = 0.024; figure(x, 0, 0, 1, 1, 'king', { hold: 'none', paint: k, crown: 'nemes' }); x.restore();
  x.restore();
}
function marsh(x, cx, base, H, k) {
  // Isis seated among the papyrus with baby Horus on her lap
  x.save(); x.translate(cx, base); x.scale(H, H); x.strokeStyle = C.ink; x.lineWidth = 0.01; x.lineJoin = 'round';
  for (let i = 0; i < 12; i++) { const px = -0.6 + i * 0.11; if (Math.abs(px) < 0.22) continue; line(x, px, 0, px + 0.02, -0.85); shape(x, [px - 0.06, -0.85, px + 0.09, -0.85, px + 0.02, -0.98], C.green, k); }
  shape(x, [-0.18, 0, -0.02, 0, -0.02, -0.3, -0.18, -0.3], C.blue, k);
  shape(x, [-0.16, -0.3, 0.1, -0.3, 0.12, -0.36, -0.14, -0.38, -0.12, -0.62, -0.02, -0.64, 0.0, -0.38], C.red, k);
  shape(x, [0.06, -0.3, 0.1, -0.3, 0.1, -0.02, 0.06, -0.02], C.woman, k);
  x.save(); x.translate(-0.02, -0.04); x.scale(0.72, 0.72); head(x, 'woman', k); crown(x, 'horns', k); x.restore();
  oval(x, 0.05, -0.42, 0.05, 0.07, C.man, k);
  oval(x, 0.06, -0.52, 0.035, 0.035, C.man, k);
  x.restore();
}
function plants(x, x0, x1, base, H, k, seed) {
  // the "botanical garden": a sampler of plants, birds and beasts in rows
  const r = rng(seed);
  x.save(); x.strokeStyle = C.ink; x.lineWidth = Math.max(1, H * 0.012);
  for (let px = x0 + H * 0.15; px < x1 - H * 0.1; px += H * (0.22 + r() * 0.12)) {
    const t = r() * 6 | 0, s = H * (0.5 + r() * 0.35);
    x.save(); x.translate(px, base); x.scale(s, s); x.lineWidth = 0.02;
    if (t === 0) { line(x, 0, 0, 0, -0.8); for (let i = 0; i < 5; i++) shape(x, [0, -0.3 - i * 0.1, 0.18 * (i % 2 ? 1 : -1), -0.42 - i * 0.1, 0.02, -0.36 - i * 0.1], C.green, k); }
    else if (t === 1) { line(x, 0, 0, 0.02, -0.7); shape(x, [-0.12, -0.7, 0.16, -0.7, 0.02, -0.92], C.green, k); }
    else if (t === 2) { line(x, 0, 0, 0, -0.6); oval(x, 0, -0.68, 0.08, 0.1, C.red, k); oval(x, -0.07, -0.62, 0.05, 0.08, C.lblue, k); }
    else if (t === 3) { shape(x, [-0.04, 0, 0.04, 0, 0.03, -0.45, -0.03, -0.45], '#8a5a34', k); oval(x, 0, -0.65, 0.22, 0.22, C.green, k); }
    else if (t === 4) { oval(x, 0, -0.35, 0.16, 0.09, C.lblue, k); oval(x, 0.15, -0.45, 0.05, 0.05, C.lblue, k); shape(x, [0.19, -0.46, 0.27, -0.44, 0.19, -0.43], C.yellow, k); line(x, -0.02, -0.27, -0.03, 0); line(x, 0.04, -0.27, 0.05, 0); }
    else { shape(x, [-0.25, -0.35, 0.15, -0.38, 0.25, -0.55, 0.3, -0.5, 0.25, -0.3, -0.2, -0.22], '#d6a865', k); for (const lx of [-0.2, -0.12, 0.12, 0.2]) line(x, lx, -0.25, lx, 0); line(x, 0.25, -0.55, 0.2, -0.7); line(x, 0.27, -0.55, 0.3, -0.7); }
    x.restore();
  }
  x.restore();
}
function table(x, cx, base, H, k) {
  // an offering table piled with bread, fruit, a duck and lotus flowers
  x.save(); x.translate(cx, base); x.scale(H, H); x.strokeStyle = C.ink; x.lineWidth = 0.012;
  shape(x, [-0.02, 0, 0.02, 0, 0.02, -0.3, -0.02, -0.3], C.yellow, k);
  shape(x, [-0.16, -0.3, 0.16, -0.3, 0.16, -0.33, -0.16, -0.33], C.yellow, k);
  oval(x, -0.08, -0.37, 0.05, 0.035, '#d9a35e', k); oval(x, 0.05, -0.37, 0.06, 0.035, '#d9a35e', k);
  oval(x, -0.02, -0.43, 0.05, 0.03, C.green, k); oval(x, 0.08, -0.45, 0.03, 0.03, C.red, k);
  shape(x, [-0.12, -0.47, -0.02, -0.5, 0.0, -0.46, -0.1, -0.44], C.white, k);
  lotus(x, -0.12, -0.33, k);
  x.restore();
}
function cartouche(x, cx, cy, H, r, k) {
  x.save(); x.strokeStyle = C.ink; x.lineWidth = Math.max(1, H * 0.04);
  const w = H * 0.32;
  x.beginPath(); x.ellipse(cx, cy, w / 2, H / 2, 0, 0, TAU); x.globalAlpha = k * 0.5; x.fillStyle = C.white; x.fill(); x.globalAlpha = 1; x.stroke();
  line(x, cx - w / 2, cy + H / 2 + H * 0.04, cx + w / 2, cy + H / 2 + H * 0.04);
  for (let i = 0; i < 3; i++) glyph(x, cx, cy - H * 0.3 + i * H * 0.3, H * 0.11, r, k);
  x.restore();
}
// one little hieroglyph, s across, in a painter's colour
const GLYPH_COL = [C.blue, C.red, C.green, C.black, C.blue, C.yellow];
function glyph(x, cx, cy, s, r, k) {
  const t = r() * 12 | 0, col = GLYPH_COL[r() * GLYPH_COL.length | 0];
  x.save(); x.translate(cx, cy); x.scale(s, s); x.lineWidth = 0.14; x.strokeStyle = C.ink; x.fillStyle = col; x.globalAlpha = Math.max(0.55, k);
  switch (t) {
    case 0: x.beginPath(); x.arc(0, 0, 0.7, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.arc(0, 0, 0.15, 0, TAU); x.stroke(); break;            // sun
    case 1: x.beginPath(); x.moveTo(-0.9, 0.2); for (let i = 0; i < 6; i++) x.lineTo(-0.9 + (i + 0.5) * 0.3, i % 2 ? 0.2 : -0.2); x.stroke(); break;     // water
    case 2: x.beginPath(); x.ellipse(0, 0.2, 0.5, 0.7, 0, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.moveTo(0.4, -0.3); x.lineTo(0.8, -0.6); x.stroke(); break;   // bird
    case 3: x.fillRect(-0.12, -0.9, 0.24, 1.8); x.beginPath(); x.moveTo(-0.12, -0.9); x.lineTo(0.5, -0.5); x.stroke(); break;                    // reed
    case 4: x.beginPath(); x.arc(0, 0.3, 0.8, PI, 0); x.closePath(); x.fill(); x.stroke(); break;                                                  // bread
    case 5: x.beginPath(); x.ellipse(0, 0, 0.8, 0.35, 0, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, 0, 0.22, 0, TAU); x.fill(); break;              // eye
    case 6: x.beginPath(); x.moveTo(-0.6, 0.8); x.quadraticCurveTo(-0.6, -0.6, 0.2, -0.6); x.quadraticCurveTo(0.6, -0.4, 0.3, -0.1); x.stroke(); break;   // cobra
    case 7: x.beginPath(); x.ellipse(0, -0.45, 0.28, 0.35, 0, 0, TAU); x.stroke(); x.fillRect(-0.1, -0.1, 0.2, 1.0); x.fillRect(-0.55, -0.1, 1.1, 0.2); break;   // ankh
    case 8: x.fillRect(-0.8, -0.2, 1.6, 0.4); x.strokeRect(-0.8, -0.2, 1.6, 0.4); break;                                                            // mat
    case 9: for (const a of [-0.45, 0, 0.45]) x.fillRect(a - 0.1, -0.8, 0.2, 1.6); break;                                                         // three strokes
    case 10: x.beginPath(); x.moveTo(-0.7, 0.7); x.lineTo(0, -0.8); x.lineTo(0.7, 0.7); x.closePath(); x.fill(); x.stroke(); break;                    // hill
    default: x.beginPath(); x.moveTo(-0.8, 0.5); x.lineTo(0.8, 0.5); x.moveTo(0, 0.5); x.lineTo(0, -0.7); x.arc(0, -0.45, 0.25, -PI / 2, PI * 1.5); x.stroke(); break;
  }
  x.restore();
}
function glyphColumns(x, cx, top, bottom, n, s, r, k) {
  x.save(); x.strokeStyle = 'rgba(86,52,26,0.5)'; x.lineWidth = Math.max(1, s * 0.08);
  for (let c = 0; c < n; c++) {
    const gx = cx + (c - (n - 1) / 2) * s * 2.1;
    line(x, gx - s, top, gx - s, bottom);
    for (let y = top + s * 1.2; y < bottom - s * 0.6; y += s * 2.3) glyph(x, gx, y, s * 0.8, r, k);
  }
  line(x, cx + ((n - 1) / 2) * s * 2.1 + s, top, cx + ((n - 1) / 2) * s * 2.1 + s, bottom);
  x.restore();
}
function frenchText(x, x0, x1, top, H, k) {
  // the inscription French soldiers cut in the gateway at Philae: lines of capitals
  const L = ["L'AN 6 DE LA RÉPUBLIQUE, LE 13 MESSIDOR,", 'UNE ARMÉE FRANÇAISE, COMMANDÉE PAR BONAPARTE,', 'EST DESCENDUE À ALEXANDRIE ...', 'DESAIX ... AU-DELÀ DES CATARACTES ...'];
  x.save(); x.fillStyle = `rgba(70,46,26,${0.75 * Math.max(0.6, k)})`; x.textBaseline = 'top';
  const fs = Math.max(8, Math.floor(H / 7)); x.font = `600 ${fs}px Georgia, "Times New Roman", serif`;
  L.forEach((t, i) => { let s = fs; while (x.measureText(t).width > x1 - x0 && s > 6) { s--; x.font = `600 ${s}px Georgia, serif`; } x.fillText(t, x0, top + i * fs * 1.5); x.font = `600 ${fs}px Georgia, serif`; });
  x.restore();
}
function crosses(x, W, top, bottom, n, r) {
  x.save(); x.strokeStyle = 'rgba(80,50,30,0.75)'; x.lineWidth = Math.max(2, (bottom - top) * 0.012);
  for (let i = 0; i < n; i++) {
    const cx = W * (0.1 + 0.8 * r()), cy = top + (bottom - top) * (0.2 + 0.6 * r()), s = (bottom - top) * 0.05;
    line(x, cx - s, cy, cx + s, cy); line(x, cx, cy - s, cx, cy + s);
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) line(x, cx + a * s - b * s * 0.3, cy + b * s - a * s * 0.3, cx + a * s + b * s * 0.3, cy + b * s + a * s * 0.3);
  }
  x.restore();
}

// ---------- a whole wall ----------
// spec: { w, h (metres), seed, paint (0..1 how much colour is left), tone, frieze ('kheker' | 'stars' | null),
//   rows: [[item, ...], ...] from the top register down; items: ['fig', who, dir, hold?] | ['glyphs', n] | ['table'] |
//   ['chariot', dir] | ['soldiers', n, dir] | ['camp'] | ['boat', dir] | ['cow', dir] | ['marsh'] | ['plants'] |
//   ['cartouche'] | ['text'] | ['gap'], crosses: n (carved crosses over it all) }
const WIDTH = { fig: 0.42, glyphs: 0.1, table: 0.34, chariot: 1.5, soldiers: 0.26, camp: 2.2, boat: 1.8, cow: 1.4, marsh: 1.3, plants: 3, cartouche: 0.36, text: 4, gap: 0.25 };
const TONES = { sand: ['#e3c99b', '#d2b47f'], pale: ['#eadcc0', '#d7c4a0'], rock: ['#dba873', '#c98f5a'], granite: ['#c98a78', '#b07064'] };
export function mural(spec) {
  const pxm = spec.pxm || 64, W = Math.min(1024, Math.round(spec.w * pxm)), H = Math.min(1024, Math.max(64, Math.round(W * spec.h / spec.w)));
  return canvasTex(W, H, (x) => {
    const r = rng(spec.seed || 7), k = spec.paint == null ? 0.8 : spec.paint, [bg, bg2] = TONES[spec.tone || 'sand'];
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    for (let i = 0; i < W * H / 900; i++) { x.fillStyle = r() < 0.5 ? 'rgba(110,80,50,.07)' : 'rgba(255,250,235,.12)'; x.fillRect(r() * W, r() * H, 4 + r() * 22, 2 + r() * 8); }
    // the dado: a plain band at the foot, with coloured stripes on top
    const dado = H * (spec.dado == null ? 0.14 : spec.dado), fr = spec.frieze ? Math.min(H * 0.09, 40) : 0;
    x.fillStyle = bg2; x.fillRect(0, H - dado, W, dado);
    [C.red, C.white, C.blue].forEach((c, i) => { x.globalAlpha = k * 0.8; x.fillStyle = c; x.fillRect(0, H - dado - (i + 1) * 3, W, 3); });
    x.globalAlpha = 1;
    if (spec.frieze === 'kheker') {
      for (let i = 0; i < W / (fr * 0.5); i++) {
        const fx = i * fr * 0.5;
        x.globalAlpha = k; x.fillStyle = [C.blue, C.red, C.green][i % 3]; x.fillRect(fx + fr * 0.08, 0, fr * 0.34, fr * 0.8); x.globalAlpha = 1;
        x.strokeStyle = C.ink; x.lineWidth = 1; x.strokeRect(fx + fr * 0.08, 0, fr * 0.34, fr * 0.8);
        x.beginPath(); x.arc(fx + fr * 0.25, fr * 0.8, fr * 0.12, 0, TAU); x.stroke();
      }
    } else if (spec.frieze === 'stars') {
      x.globalAlpha = k; x.fillStyle = C.blue; x.fillRect(0, 0, W, fr); x.globalAlpha = 1;
      for (let i = 0; i < W / fr; i++) star(x, (i + 0.5) * fr, fr / 2, fr * 0.3, C.yellow, k);
    }
    // the registers between
    const rows = spec.rows || [], top = fr + H * 0.03, bottom = H - dado - 12, rh = (bottom - top) / Math.max(1, rows.length);
    rows.forEach((row, ri) => {
      const base = top + rh * (ri + 1) - rh * 0.04, fh = rh * 0.84;
      x.strokeStyle = C.ink; x.lineWidth = 1.5; line(x, 0, base + 1, W, base + 1);
      const ws = row.map(it => (WIDTH[it[0]] || 0.4) * (it[0] === 'glyphs' ? it[1] || 2 : it[0] === 'soldiers' ? it[1] || 4 : 1) * fh);
      const sum = ws.reduce((a, b) => a + b, 0), gap = Math.max(fh * 0.06, (W - sum) / (row.length + 1));
      let cx = gap;
      row.forEach((it, i) => {
        const w = Math.min(ws[i], W), mid = cx + w / 2;
        switch (it[0]) {
          case 'fig': figure(x, mid - (it[2] || 1) * fh * 0.05, base, fh * (it[4] || 1), it[2] || 1, it[1], { hold: it[3], paint: k }); break;
          case 'glyphs': glyphColumns(x, mid, base - fh, base - fh * 0.05, it[1] || 2, fh * 0.045, r, k); break;
          case 'table': table(x, mid, base, fh * 0.9, k); break;
          case 'chariot': chariot(x, mid, base, fh * 0.95, it[1] || 1, k); break;
          case 'soldiers': soldiers(x, mid, base, fh, it[2] || 1, it[1] || 4, k); break;
          case 'camp': camp(x, mid, base, w, fh, k); break;
          case 'boat': boat(x, mid, base, fh, k, it[1] || 1); break;
          case 'cow': cow(x, mid, base, fh, k, it[1] || 1); break;
          case 'marsh': marsh(x, mid, base, fh, k); break;
          case 'plants': plants(x, cx, cx + w, base, fh, k, (spec.seed || 1) + ri * 7); break;
          case 'cartouche': cartouche(x, mid, base - fh * 0.5, fh * 0.7, r, k); break;
          case 'text': frenchText(x, cx, cx + w, base - fh * 0.9, fh, k); break;
        }
        cx += w + gap;
      });
    });
    if (spec.crosses) crosses(x, W, top, bottom, spec.crosses, r);
    // a few chips and worn patches
    for (let i = 0; i < (spec.worn || 0) * W / 40; i++) { x.fillStyle = `rgba(${200 + r() * 30 | 0},${175 + r() * 30 | 0},${135 + r() * 30 | 0},${0.35 + r() * 0.4})`; x.beginPath(); x.ellipse(r() * W, r() * H, 3 + r() * 14, 2 + r() * 8, r() * 3, 0, TAU); x.fill(); }
  });
}
function star(x, cx, cy, s, col, k) {
  x.save(); x.globalAlpha = Math.max(0.6, k); x.fillStyle = col; x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, rr = i % 2 ? s * 0.42 : s; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  x.closePath(); x.fill(); x.restore();
}
// a ceiling: yellow stars on blue (tiles), or the vultures of the goddess Nekhbet flying down the middle with
// outspread wings
export function ceilingTex(kind, k = 0.85) {
  if (kind === 'vultures') return canvasTex(256, 512, (x, W, H) => {
    x.fillStyle = '#2e5aa0'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) {
      const cy = H * (i + 0.5) / 3;
      x.save(); x.translate(W / 2, cy); x.strokeStyle = C.ink; x.lineWidth = 2;
      for (const sd of [-1, 1]) for (let f = 0; f < 4; f++) {
        x.globalAlpha = k; x.fillStyle = [C.yellow, C.red, C.lblue, C.green][f]; x.beginPath();
        x.moveTo(sd * 14, -14 + f * 9); x.lineTo(sd * (W * 0.47), -40 + f * 16); x.lineTo(sd * (W * 0.47), -30 + f * 16); x.lineTo(sd * 14, -6 + f * 9); x.closePath(); x.fill(); x.globalAlpha = 1; x.stroke();
      }
      oval(x, 0, 0, 16, 30, C.yellow, k); oval(x, 0, -34, 9, 9, C.white, k);
      shape(x, [5, -36, 16, -32, 6, -28], C.yellow, k);
      for (const sd of [-1, 1]) { x.save(); x.translate(sd * 22, 34); ankh(x, 0, 0, 120, k); x.restore(); }
      x.restore();
    }
    x.fillStyle = C.yellow; x.globalAlpha = 0.85; x.fillRect(0, 0, 6, H); x.fillRect(W - 6, 0, 6, H); x.globalAlpha = 1;
  }, true);
  return canvasTex(256, 256, (x, W, H) => {
    x.fillStyle = kind === 'night' ? '#1f3570' : '#2f5ea6'; x.fillRect(0, 0, W, H);
    const r = rng(3);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) star(x, (i + 0.5 + (j % 2) * 0.5) * W / 4 % W, (j + 0.5) * H / 4, 12 + r() * 3, C.yellow, k);
  }, true);
}
// the wrap of a column: papyrus leaves at its foot, scenes and cartouches round the middle, bands of colour at the top
export function columnTex(seed = 1, k = 0.7, tone = 'sand') {
  return canvasTex(512, 512, (x, W, H) => {
    const r = rng(seed), [bg] = TONES[tone];
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 500; i++) { x.fillStyle = r() < 0.5 ? 'rgba(110,80,50,.07)' : 'rgba(255,250,235,.1)'; x.fillRect(r() * W, r() * H, 4 + r() * 20, 2 + r() * 6); }
    // bands at the top
    [C.blue, C.red, C.green, C.yellow, C.blue].forEach((c, i) => { x.globalAlpha = k; x.fillStyle = c; x.fillRect(0, i * 9, W, 7); });
    x.globalAlpha = 1;
    // a register of figures, and one of cartouches
    for (let i = 0; i < 4; i++) figure(x, (i + 0.5) * W / 4, H * 0.5, H * 0.32, i % 2 ? -1 : 1, ['king', 'amun', 'king', 'mut'][i], { paint: k });
    for (let i = 0; i < 6; i++) cartouche(x, (i + 0.5) * W / 6, H * 0.66, H * 0.12, r, k);
    // papyrus leaves round the foot
    x.strokeStyle = C.ink; x.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) { const cx = (i + 0.5) * W / 12; shape(x, [cx - W / 26, H, cx, H * 0.8, cx + W / 26, H], i % 2 ? C.green : '#d8b47a', k * 0.8); }
  }, true);
}
// the Hathor face on the top of one of Nefertari's pillars: the goddess's calm face with cow's ears and a curled wig,
// a little shrine on her head like the top of a sistrum
export function hathorTex(k = 0.75) {
  return canvasTex(256, 512, (x, W, H) => {
    x.fillStyle = '#e4b987'; x.fillRect(0, 0, W, H);
    x.strokeStyle = C.ink; x.lineWidth = 3;
    const cx = W / 2, cy = H * 0.3;
    shape(x, [cx - 60, cy - 120, cx + 60, cy - 120, cx + 60, cy - 60, cx - 60, cy - 60], C.yellow, k);
    for (let i = 0; i < 3; i++) shape(x, [cx - 40 + i * 30, cy - 112, cx - 20 + i * 30, cy - 112, cx - 20 + i * 30, cy - 68, cx - 40 + i * 30, cy - 68], C.blue, k);
    x.beginPath(); x.moveTo(cx - 70, cy - 55); x.quadraticCurveTo(cx - 95, cy + 60, cx - 55, cy + 110); x.quadraticCurveTo(cx - 80, cy + 120, cx - 75, cy + 95);
    x.moveTo(cx + 70, cy - 55); x.quadraticCurveTo(cx + 95, cy + 60, cx + 55, cy + 110); x.quadraticCurveTo(cx + 80, cy + 120, cx + 75, cy + 95); x.stroke();
    shape(x, [cx - 70, cy - 58, cx + 70, cy - 58, cx + 66, cy + 90, cx + 52, cy + 112, cx + 40, cy + 70, cx - 40, cy + 70, cx - 52, cy + 112, cx - 66, cy + 90], C.wig, k * 0.9);
    oval(x, cx, cy + 10, 44, 58, '#e8b07a', k);
    for (const sd of [-1, 1]) { oval(x, cx + sd * 56, cy - 20, 14, 26, '#e8b07a', k, sd * 0.5); oval(x, cx + sd * 17, cy, 11, 5, C.white, 1); oval(x, cx + sd * 17, cy, 4, 4, C.black, 1); line(x, cx + sd * 6, cy - 12, cx + sd * 30, cy - 14); }
    line(x, cx, cy + 4, cx - 4, cy + 26, cx + 4, cy + 28); line(x, cx - 12, cy + 42, cx + 12, cy + 42);
    shape(x, [cx - 52, cy + 72, cx + 52, cy + 72, cx + 46, cy + 92, cx - 46, cy + 92], C.lblue, k);
    // a column of glyphs down the shaft below
    const r = rng(9);
    for (let y = cy + 140; y < H - 20; y += 38) glyph(x, cx, y, 14, r, k);
    x.strokeStyle = 'rgba(86,52,26,0.5)'; line(x, cx - 26, cy + 120, cx - 26, H); line(x, cx + 26, cy + 120, cx + 26, H);
  });
}
