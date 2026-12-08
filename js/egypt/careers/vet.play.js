// 尼罗河动物医院 · 兽医 / Nile Animal Hospital · Vet: the building, the mentor's look and the four lessons.
// Pets and their owners come in through Reception & Waiting (cats wait in a quiet corner, away from the dogs). Beside it
// are the Consulting Room, where every patient gets a nose-to-tail check, and the Pharmacy. Behind them: the Surgery,
// the Ward with its comfy pens, and the Lab & X-ray room. At the back, a covered yard looks after the working animals
// (donkeys, horses, a camel), and the Mobile Clinic Bay keeps the van that drives out to the villages.
import * as THREE from '../../three.js';
import { soft } from '../../toon.js';
import { box, cyl, sph, sign, glowMat, canvasTex } from '../../builds.js';
import { LL } from '../../i18n.js';
import { H, shade, artBits, seatPerson } from '../../rooms.js';
import { judgeDrill, pickDrill, face, score, shake, peek, shuffle, $ } from '../../games.js';
import { sfx } from '../../audio.js';
import { camel, donkeyCart } from '../props.js';

const VET = '#d4607a';
// a flat canvas drawing as a material (the van's open door, a chart lying on a table)
const drawMat = (w, h, draw, glow = 0) => {
  const t = canvasTex(Math.round(w), Math.round(h), draw);
  return soft({ map: t, roughness: 0.6, ...(glow ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow } : {}) });
};
// a paw print, drawn on a canvas (the hospital's sign)
function paw(x, cx, cy, s, color) {
  x.save(); x.fillStyle = color;
  x.beginPath(); x.ellipse(cx, cy + s * 0.25, s * 0.42, s * 0.34, 0, 0, 7); x.fill();
  for (const [dx, dy, r] of [[-0.42, -0.2, 0.15], [-0.15, -0.44, 0.15], [0.15, -0.44, 0.15], [0.42, -0.2, 0.15]]) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, 7); x.fill(); }
  x.restore();
}

// ---------- the animals, built from soft shapes: each faces +z inside its own little group ----------
function animals(P) {
  const grp = (g, x, y, z, ry, s) => { const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); g.add(m); return m; };
  const ear = (r, h) => new THREE.ConeGeometry(r, h, 5);
  return {
    // a cat sitting up, or curled up asleep; spots for an Egyptian Mau
    cat(g, x, y, z, ry, c, o = {}) {
      const m = grp(g, x, y, z, ry, o.s || 1.15), dk = shade(c, 0.72);
      const [hy, hz] = o.lie ? [0.13, 0.2] : [0.34, 0.05];
      if (o.lie) {
        P(m, sph(1, 10, 7), c, 0, 0.09, 0, { s: [0.14, 0.09, 0.21] });
        P(m, new THREE.TorusGeometry(0.15, 0.028, 5, 12, Math.PI * 1.1), c, 0, 0.03, 0.02, { rx: -H, rz: 0.4 });
      } else {
        P(m, sph(1, 10, 7), c, 0, 0.14, 0, { s: [0.12, 0.15, 0.13] });
        for (const sd of [-1, 1]) P(m, cyl(0.022, 0.022, 0.17, 6), c, sd * 0.05, 0.085, 0.09);
        P(m, cyl(0.022, 0.016, 0.3, 6), c, 0.09, 0.025, -0.06, { rz: H, ry: 0.9 });
      }
      P(m, sph(0.088, 10, 8), c, 0, hy, hz);
      for (const sd of [-1, 1]) {
        P(m, ear(0.036, 0.08), c, sd * 0.05, hy + 0.085, hz - 0.01, { rz: -sd * 0.25 });
        P(m, sph(0.013, 6, 4), o.lie ? dk : '#2b2f3a', sd * 0.034, hy + 0.015, hz + 0.075, o.lie ? { s: [1, 0.3, 1] } : {});
      }
      P(m, sph(0.012, 6, 4), '#e88a9a', 0, hy - 0.012, hz + 0.087);
      if (o.spots) for (let i = 0; i < 7; i++) P(m, sph(0.02, 5, 3), dk, Math.sin(i * 2.4) * 0.09, (o.lie ? 0.15 : 0.22) - (i % 3) * 0.03, -0.08 + (i % 4) * 0.05, { s: [1, 0.5, 1] });
      return m;
    },
    // a dog standing, or lying down (o.cone: the plastic cone that stops it licking its stitches)
    dog(g, x, y, z, ry, c, o = {}) {
      const m = grp(g, x, y, z, ry, o.s || 1.35), dk = shade(c, 0.7), lie = o.lie;
      const by = lie ? 0.15 : 0.36, hy = lie ? 0.27 : 0.56, hz = lie ? 0.3 : 0.33;
      P(m, sph(1, 10, 7), c, 0, by, 0, { s: [0.15, lie ? 0.13 : 0.15, 0.3] });
      if (lie) for (const sd of [-1, 1]) P(m, cyl(0.035, 0.035, 0.22, 6), c, sd * 0.07, 0.04, 0.3, { rx: H });
      else for (const [lx, lz] of [[-0.08, 0.17], [0.08, 0.17], [-0.08, -0.17], [0.08, -0.17]]) P(m, cyl(0.036, 0.03, 0.3, 6), c, lx, 0.15, lz);
      if (!lie) P(m, cyl(0.07, 0.09, 0.2, 8), c, 0, by + 0.12, 0.24, { rx: 0.6 });
      P(m, sph(0.11, 10, 8), c, 0, hy, hz);
      P(m, box(0.09, 0.08, 0.12), shade(c, 1.08), 0, hy - 0.035, hz + 0.1);
      P(m, sph(0.024, 6, 4), '#2b2f3a', 0, hy - 0.005, hz + 0.165);
      for (const sd of [-1, 1]) {
        P(m, sph(0.016, 6, 4), '#2b2f3a', sd * 0.045, hy + 0.035, hz + 0.09);
        P(m, box(0.05, 0.13, 0.08), dk, sd * 0.1, hy - 0.02, hz - 0.01, { rz: sd * 0.25 });
      }
      P(m, cyl(0.02, 0.014, 0.24, 5), c, 0, by + 0.1, -0.33, { rx: lie ? -1.4 : -0.7 });
      if (o.cone) P(m, new THREE.CylinderGeometry(0.2, 0.08, 0.17, 14, 1, true), soft({ color: '#eef6fa', transparent: true, opacity: 0.75, side: THREE.DoubleSide }), 0, hy, hz - 0.02, { rx: H });
      if (o.band) P(m, cyl(0.045, 0.045, 0.1, 8), '#ffffff', -0.08, 0.06, 0.17);
      return m;
    },
    // a donkey or a horse (o.horse): the donkey with its long ears, pale nose and dark stripe down the back
    equine(g, x, y, z, ry, c, o = {}) {
      const m = grp(g, x, y, z, ry, o.s || (o.horse ? 1.3 : 1.1)), horse = o.horse, dk = horse ? shade(c, 0.55) : '#4a4440', pale = horse ? shade(c, 0.85) : '#e6ded4';
      const L = horse ? 0.72 : 0.62, legH = horse ? 0.95 : 0.78, by = legH + 0.14;
      P(m, sph(1, 12, 8), c, 0, by, 0, { s: [horse ? 0.3 : 0.3, 0.3, L] });
      if (!horse) P(m, sph(1, 8, 6), pale, 0, by - 0.12, 0.02, { s: [0.24, 0.18, L * 0.8] });
      for (const [lx, lz] of [[-0.15, L * 0.62], [0.15, L * 0.62], [-0.15, -L * 0.62], [0.15, -L * 0.62]]) {
        P(m, cyl(0.065, 0.05, legH, 6), c, lx, legH / 2, lz);
        P(m, cyl(0.058, 0.07, 0.08, 6), dk, lx, 0.04, lz + (o.longHoof && lz > 0 ? 0.05 : 0), o.longHoof && lz > 0 ? { s: [1, 1, 1.6] } : {});
      }
      P(m, cyl(0.11, 0.17, 0.62, 8), c, 0, by + 0.34, L * 0.88, { rx: 0.62 });
      P(m, box(0.05, 0.56, 0.12), dk, 0, by + 0.42, L * 0.8, { rx: 0.62 });
      const hy = by + 0.6, hz = L * 0.88 + 0.32;
      P(m, sph(1, 10, 8), c, 0, hy, hz, { s: [0.13, 0.15, horse ? 0.34 : 0.3], rx: 0.95 });
      P(m, sph(1, 8, 6), pale, 0, hy - 0.2, hz + 0.18, { s: [0.11, 0.1, 0.12] });
      for (const sd of [-1, 1]) {
        P(m, ear(horse ? 0.04 : 0.055, horse ? 0.14 : 0.32), c, sd * 0.07, hy + (horse ? 0.2 : 0.27), hz - 0.12, { rz: -sd * 0.22, rx: -0.2 });
        P(m, sph(0.024, 6, 4), '#2b2f3a', sd * 0.11, hy + 0.04, hz + 0.02);
      }
      P(m, cyl(0.025, 0.02, 0.5, 5), horse ? dk : c, 0, by - 0.1, -L - 0.02, { rx: 0.25 });
      P(m, sph(horse ? 0.08 : 0.05, 6, 4), dk, 0, by - 0.36, -L - 0.08, { s: horse ? [0.8, 2, 0.8] : 1 });
      if (!horse) P(m, box(0.04, 0.02, L * 1.6), dk, 0, by + 0.295, 0);
      if (o.sore) P(m, sph(1, 6, 4), '#d26a5c', 0.26, by + 0.1, L * 0.45, { s: [0.06, 0.08, 0.1] });
      return m;
    },
  };
}

export const layout = {
  size: [44, 34], door: 0, wall: '#f4ece6', outer: 'plain', accent: VET,
  rooms: [
    [LL('接待 · 候诊区', 'Reception & Waiting'), -9, 6, 9, 17, 'terrazzo', '#efe4da'],
    [LL('诊室', 'Consulting Room'), -22, 6, -9, 17, 'tile', '#e4edf0'],
    [LL('药房', 'Pharmacy'), 9, 6, 22, 17, 'tile', '#eceff2'],
    [LL('手术室', 'Surgery'), -22, -4, -9, 6, 'tile', '#d9ebee'],
    [LL('住院部', 'Ward'), -9, -4, 9, 6, 'wood', '#d8b58e'],
    [LL('化验室 · X 光室', 'Lab & X-ray'), 9, -4, 22, 6, 'grid', '#d7dce1'],
    [LL('流动诊疗车库', 'Mobile Clinic Bay'), -22, -17, -9, -4, 'stone', '#bcc0c3'],
    [LL('大动物诊疗棚', 'Working-Animal Yard'), -9, -17, 22, -4, 'sand', '#dcc79d'],
  ],
  walls: [
    [-22, 6, 22, 6, 0, 15.5], [-22, -4, 22, -4, -1.6, 1.6, 15.5],
    [-9, -17, -9, 17, -10.5, 1, 11.5], [9, -4, 9, 17, 1, 11.5],
  ],
  props(K) {
    const A = artBits(K), tx = A.text, P = K.P, Z = animals(P);
    const D = {
      vet: { skin: 2, hair: 'short', hairColor: 0, outfit: VET, pants: '#3b4252', coat: '#ffffff' },
      surg1: { skin: 3, hair: 'none', head: 'cap', hat: '#5aa88a', outfit: '#5aa88a', pants: '#5aa88a' },
      surg2: { skin: 1, hair: 'none', head: 'cap', hat: '#5aa88a', outfit: '#5aa88a', pants: '#5aa88a', extra: 'glasses' },
      pharm: { skin: 2, hair: 'none', head: 'tudung', hat: '#9fd4c9', outfit: '#ffffff', pants: '#3b4252', coat: '#ffffff' },
      owner1: { skin: 2, hair: 'long', hairColor: 0, outfit: '#5fb3a1', pants: '#3a3f4b' },
      owner2: { skin: 3, hair: 'short', hairColor: 0, outfit: '#e8694f', pants: '#2b3445' },
      owner3: { skin: 1, hair: 'none', head: 'tudung', hat: '#9b6fe0', outfit: '#f4f1ea', pants: '#4a3f55' },
      grandpa: { skin: 4, hair: 'short', hairColor: '#d8d8d8', outfit: '#8fa3b8', pants: '#3a3f4b', age: 'senior', extra: 'glasses' },
      kids: [
        { skin: 2, hair: 'twin', hairColor: 0, outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 2, hair: 'none', head: 'tudung', hat: '#ffffff', outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
      ],
    };
    const steelM = soft({ color: '#d9dee3', metalness: 0.55, roughness: 0.3 });
    const waterM = soft({ color: '#5fb0d0', roughness: 0.1, transparent: true, opacity: 0.85 });
    const hayC = '#d9b75a';
    const bale = (g, x, y, z, ry = 0) => { P(g, box(1.0, 0.45, 0.5), hayC, x, y + 0.225, z, { ry }); for (const s of [-0.25, 0.25]) P(g, box(0.03, 0.46, 0.51), '#b8923c', x + Math.cos(ry) * s, y + 0.225, z - Math.sin(ry) * s, { ry }); };
    const trough = (x, z, w = 2.0, ry = 0) => {
      const g = K.at(x, z, ry);
      P(g, box(w, 0.5, 0.6), '#8d939a', 0, 0.25, 0);
      const wm = P(g, box(w - 0.12, 0.02, 0.46), waterM, 0, 0.45, 0); wm.castShadow = false;
      K.solid(x, z, w, 0.6, ry);
    };
    // a plastic pet carrier, wire door at the front; o.cat peeks out
    const carrier = (g, x, y, z, ry, c, cat) => {
      const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
      P(m, box(0.44, 0.3, 0.58), c, 0, 0.15, 0);
      P(m, box(0.46, 0.03, 0.6), shade(c, 0.85), 0, 0.16, 0);
      P(m, box(0.18, 0.04, 0.05), shade(c, 0.7), 0, 0.33, 0);
      P(m, box(0.34, 0.22, 0.02), '#3b3f4a', 0, 0.15, 0.291);
      for (let i = 0; i < 5; i++) P(m, box(0.012, 0.22, 0.012), '#c9ced6', -0.14 + i * 0.07, 0.15, 0.3);
      if (cat) Z.cat(m, 0, 0.07, 0.17, 0, cat, { lie: true, s: 0.75 });
      return m;
    };
    const card = (title, rows, bg = '#ffffff', tc = VET) => (x, w, h) => {
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = tc; x.fillRect(0, 0, w, h * 0.2);
      tx(x, title, w * 0.05, h * 0.14, h * 0.1, '#ffffff', 900);
      const gap = 0.74 / rows.length;
      rows.forEach((r, i) => { const [s, c] = Array.isArray(r) ? r : [r, '#2b2f3a']; tx(x, s, w * 0.05, h * (0.24 + gap * (i + 0.62)), h * Math.min(0.08, gap * 0.55), c, 700); });
    };

    // ---------- Reception & Waiting: the desk, a scale big enough for dogs, a quiet Cat Corner ----------
    const desk = K.counter(4.4, 8.6, { w: 4.2, d: 0.9, color: '#f7e1e7', top: '#ffffff', band: VET });
    K.monitor(desk, -0.8, 1.12, -0.15, 'roster', 0.5);
    P(desk, box(0.3, 0.02, 0.22), '#3b3f4a', 0.6, 1.13, 0.0);
    P(desk, cyl(0.05, 0.06, 0.1, 10), '#9fd3e6', 1.4, 1.17, 0.1);
    K.board(4.4, 2.3, 6.14, { w: 3.4, h: 0.7, draw: (x, w, h) => {
      x.fillStyle = VET; x.fillRect(0, 0, w, h);
      paw(x, h * 0.55, h * 0.52, h * 0.5, '#ffffff');
      tx(x, LL('接待处', 'Reception'), w * 0.58, h * 0.66, h * 0.44, '#ffffff', 900, 'center');
    } });
    K.shelf(7.4, 6.4, { w: 1.8, h: 1.6, fill: 'files', color: '#e9eef0' });
    { // the walk-on scale: big dogs stand on it, cats are weighed in their carriers
      const g = K.at(7.6, 10.8);
      P(g, box(1.1, 0.08, 0.75), '#6b7079', 0, 0.04, 0);
      P(g, box(1.0, 0.02, 0.65), '#2b2f3a', 0, 0.09, 0);
      P(g, box(0.06, 0.9, 0.06), '#9aa3ad', 0.5, 0.45, -0.3);
      P(g, box(0.36, 0.22, 0.06), '#2b2f3a', 0.5, 0.95, -0.3);
      sign(g, '24.0 kg', 0.3, 0.14, 0.5, 0.95, -0.265, { bg: '#16233a', fg: '#5fd38d' });
      K.solid(7.6, 10.8, 1.1, 0.75);
    }
    // the Cat Corner: carriers up on a bench, away from the dogs
    const bench = K.bench(-6.0, 6.6, { w: 3.0, color: '#c9a66b' });
    [['#f2b632', '#f0b27a'], ['#4d8ff0', '#7a7a80'], ['#5aac5f', '#f4f1ea']].forEach(([c, cat], i) => carrier(bench, -1.0 + i * 1.0, 0.49, 0.0, 0, c, cat));
    K.board(-6.0, 2.2, 6.14, { w: 3.4, h: 0.8, draw: (x, w, h) => {
      x.fillStyle = '#7a5a9c'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(h * 0.5, h * 0.62, h * 0.22, h * 0.2, 0, 0, 7); x.fill(); x.beginPath(); x.arc(h * 0.5, h * 0.36, h * 0.15, 0, 7); x.fill();
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(h * 0.5 + s * 0.13 * h, h * 0.3); x.lineTo(h * 0.5 + s * 0.15 * h, h * 0.12); x.lineTo(h * 0.5 + s * 0.03 * h, h * 0.24); x.fill(); }
      tx(x, LL('猫咪角', 'Cat Corner'), w * 0.58, h * 0.45, h * 0.32, '#ffffff', 900, 'center');
      tx(x, LL('请保持安静', 'Quiet please'), w * 0.58, h * 0.82, h * 0.2, '#e9dcf5', 700, 'center');
    } });
    const cs = K.seats(-6.2, 8.2, { n: 4, color: '#c9b3e0' });
    seatPerson(cs, -0.93, 0, D.owner3, { turn: 0.4 });
    seatPerson(cs, 0.93, 0, D.grandpa, { turn: -0.2, nod: 0.15 });
    carrier(cs, 0.31, 0.5, 0.02, 0, '#e8694f', '#d8cba8');
    K.plant(-8.4, 6.75, 0.9);
    // the dog side: owners wait with their dogs on leads
    const ds = K.seats(5.2, 13.7, { n: 4, ry: Math.PI, color: '#f2b2c2' });
    seatPerson(ds, -0.31, 0, D.owner2, { turn: 0.3 });
    seatPerson(ds, 0.93, 0, D.owner1, { turn: -0.2 });
    Z.dog(K.at(4.6, 12.75), 0, 0, 0, 0.4, '#3b302a', { lie: true });
    Z.dog(K.at(6.6, 12.8), 0, 0, 0, -0.3, '#f4ead8', { s: 1.0 });
    K.round(4.6, 12.75, 0.35); K.round(6.6, 12.8, 0.3);
    A.stander(3.4, 10.2, Math.PI, D.owner1, { arms: -0.4 });
    Z.dog(K.at(2.6, 10.4), 0, 0, 0, Math.PI - 0.3, '#c98a4a');
    K.round(2.6, 10.4, 0.3);
    { // a water bowl for thirsty dogs, a rug with paw prints
      const g = K.at(1.6, 13.6);
      P(g, cyl(0.16, 0.13, 0.08, 14), '#4d8ff0', 0, 0.04, 0);
      const w = P(g, cyl(0.13, 0.13, 0.01, 14), waterM, 0, 0.075, 0); w.castShadow = false;
    }
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.4), drawMat(480, 288, (x, w, h) => {
      x.fillStyle = '#f2d6dd'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) paw(x, w * (0.1 + i * 0.1), h * (0.3 + (i % 2) * 0.4), h * 0.14, '#e3a9b8');
    }));
    rug.rotation.x = -H; rug.position.set(-1.4, 0.016, 11.6); K.at(0, 0).add(rug);
    A.poster(-7.6, 14.6, H, 1.6, 1.1, (x, w, h) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#3b6fb0'; x.fillRect(0, 0, w, h * 0.24);
      tx(x, LL('给宠物打疫苗！', 'Vaccinate your pets!'), w / 2, h * 0.17, h * 0.13, '#ffffff', 900, 'center');
      // a syringe, a puppy and a kitten
      x.fillStyle = '#cfe8ef'; x.fillRect(w * 0.12, h * 0.45, w * 0.3, h * 0.1); x.fillStyle = '#3b6fb0'; x.fillRect(w * 0.42, h * 0.48, w * 0.08, h * 0.04); x.fillRect(w * 0.08, h * 0.42, w * 0.04, h * 0.16);
      x.fillStyle = '#c98a4a'; x.beginPath(); x.arc(w * 0.66, h * 0.52, h * 0.12, 0, 7); x.fill();
      x.fillStyle = '#f0b27a'; x.beginPath(); x.arc(w * 0.84, h * 0.52, h * 0.1, 0, 7); x.fill();
      tx(x, LL('小猫小狗约两个月大打第一针', 'First vaccines at about 2 months'), w / 2, h * 0.78, h * 0.08, '#2b2f3a', 700, 'center');
      tx(x, LL('打了疫苗，动物和人都安全', 'Vaccines keep pets and people safe'), w / 2, h * 0.92, h * 0.07, '#5d6d7e', 700, 'center');
    });

    // ---------- the Consulting Room: an exam table, a dog-sized scale, the nose-to-tail chart ----------
    { // the exam table: a steel top on one leg; a patient waits on it, the vet beside it
      const g = K.at(-15.0, 12.0);
      P(g, box(1.7, 0.06, 0.85), steelM, 0, 0.88, 0);
      P(g, cyl(0.12, 0.16, 0.85, 10), '#9aa3ad', 0, 0.43, 0);
      P(g, box(0.9, 0.05, 0.6), '#9aa3ad', 0, 0.03, 0);
      Z.dog(g, -0.1, 0.91, 0, H, '#d9a55a');
      K.solid(-15.0, 12.0, 1.7, 0.85);
    }
    A.stander(-15.0, 13.05, Math.PI, D.vet, { arms: -0.8, nod: 0.25 });
    K.desk(-19.6, 6.75, { w: 1.6, d: 0.8, pc: 'vitals', color: '#f4f1ea', chair: '#d4607a' });
    K.sink(-12.0, 6.48, { w: 1.0 });
    K.shelf(-21.6, 10.5, { w: 2.4, ry: H, fill: 'bottles', color: '#e9eef0' });
    { // the treatment trolley: a stethoscope, a thermometer, cotton wool and bandages
      const g = K.at(-13.2, 12.2);
      for (const y of [0.3, 0.85]) P(g, box(0.7, 0.04, 0.45), steelM, 0, y, 0);
      for (const sx of [-0.33, 0.33]) for (const sz of [-0.2, 0.2]) P(g, cyl(0.015, 0.015, 0.85, 6), '#9aa3ad', sx, 0.43, sz);
      P(g, new THREE.TorusGeometry(0.08, 0.012, 6, 14), '#2b2f3a', -0.15, 0.88, 0, { rx: H });
      P(g, cyl(0.012, 0.012, 0.16, 6), '#ffffff', 0.05, 0.88, 0.1, { rz: H });
      P(g, cyl(0.07, 0.07, 0.1, 10), '#ffffff', 0.2, 0.92, -0.05);
      for (let i = 0; i < 3; i++) P(g, cyl(0.04, 0.04, 0.1, 10), ['#9fd3e6', '#f2b2c2', '#ffffff'][i], -0.2 + i * 0.14, 0.37, 0, { rz: H });
      K.round(-13.2, 12.2, 0.4);
    }
    { // the big floor scale for dogs too heavy to lift
      const g = K.at(-20.2, 15.6);
      P(g, box(1.2, 0.08, 0.8), '#6b7079', 0, 0.04, 0);
      P(g, box(1.1, 0.02, 0.7), '#2b2f3a', 0, 0.09, 0);
      K.solid(-20.2, 15.6, 1.2, 0.8);
    }
    K.board(-21.86, 1.75, 14.4, { ry: H, w: 3.2, h: 1.9, draw: (x, w, h) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
      x.fillStyle = VET; x.fillRect(0, 0, w, h * 0.16);
      tx(x, LL('从鼻子到尾巴检查', 'Nose-to-Tail Check'), w / 2, h * 0.115, h * 0.09, '#ffffff', 900, 'center');
      // a dog in profile with numbered dots
      x.fillStyle = '#d9a55a';
      x.beginPath(); x.ellipse(w * 0.3, h * 0.52, w * 0.16, h * 0.12, 0, 0, 7); x.fill();
      x.beginPath(); x.arc(w * 0.47, h * 0.36, h * 0.09, 0, 7); x.fill();
      x.fillRect(w * 0.53, h * 0.36, w * 0.05, h * 0.05);
      for (const lx of [0.18, 0.24, 0.36, 0.42]) x.fillRect(w * lx, h * 0.58, w * 0.03, h * 0.2);
      x.fillRect(w * 0.1, h * 0.44, w * 0.06, h * 0.025);
      const dots = [[0.5, 0.33, 1], [0.57, 0.39, 2], [0.36, 0.46, 3], [0.3, 0.6, 4], [0.24, 0.45, 5], [0.2, 0.8, 6]];
      for (const [dx, dy, n] of dots) { x.fillStyle = VET; x.beginPath(); x.arc(w * dx, h * dy, h * 0.035, 0, 7); x.fill(); tx(x, String(n), w * dx, h * dy + h * 0.022, h * 0.05, '#ffffff', 900, 'center'); }
      const rows = [LL('① 眼睛和耳朵', '① Eyes & ears'), LL('② 鼻子、牙齿和牙龈', '② Nose, teeth & gums'), LL('③ 心跳和呼吸', '③ Heart & breathing'), LL('④ 摸摸肚子', '④ Feel the tummy'), LL('⑤ 皮肤和毛', '⑤ Skin & coat'), LL('⑥ 腿和爪子 / 蹄子', '⑥ Legs, paws & hooves'), LL('⑦ 量体温 · ⑧ 称体重', '⑦ Temperature · ⑧ Weight')];
      rows.forEach((r, i) => tx(x, r, w * 0.64, h * (0.27 + i * 0.1), h * 0.06, '#2b2f3a', 700, 'left', w * 0.34));
    } });
    K.board(-9.14, 2.4, 15.4, { ry: -H, w: 2.6, h: 0.45, text: LL('先洗手，再轻轻地打招呼', 'Wash your hands, then say a gentle hello'), bg: '#5aac5f', fg: '#ffffff' });

    // ---------- the Pharmacy: medicine shelves, the vaccine fridge, scales and syringes ----------
    K.counter(15.5, 12.6, { w: 4.0, d: 0.8, color: '#e9eef0', top: '#ffffff', band: VET });
    A.stander(15.5, 11.5, 0, D.pharm, { arms: -0.6 });
    for (const [z, fill] of [[8.4, 'bottles'], [11.2, 'boxes'], [14.0, 'bottles']]) K.shelf(21.6, z, { w: 2.4, ry: -H, fill, color: '#e9eef0' });
    K.fridge(10.0, 6.6, { w: 0.9, color: '#f4f6f8' });
    K.board(10.0, 2.3, 6.14, { w: 1.4, h: 0.5, draw: (x, w, h) => {
      x.fillStyle = '#3b6fb0'; x.fillRect(0, 0, w, h);
      tx(x, LL('疫苗冰箱', 'Vaccine Fridge'), w / 2, h * 0.45, h * 0.3, '#ffffff', 900, 'center');
      tx(x, '2–8°C', w / 2, h * 0.85, h * 0.28, '#bfe3ff', 900, 'center');
    } });
    K.table(12.4, 9.0, { w: 1.6, d: 0.8, h: 0.9, color: '#ffffff', leg: '#9aa3ad', items: (g, h) => {
      // kitchen-style scales for tablets, a row of syringes from small to big, a counting tray
      P(g, box(0.3, 0.06, 0.3), '#e9eef0', -0.5, h + 0.03, 0);
      P(g, box(0.16, 0.04, 0.02), '#16233a', -0.5, h + 0.05, 0.15);
      for (let i = 0; i < 4; i++) P(g, cyl(0.012 + i * 0.006, 0.012 + i * 0.006, 0.12 + i * 0.04, 8), '#f4f8fa', -0.1 + i * 0.1, h + 0.02 + i * 0.003, 0.15, { rz: H });
      P(g, box(0.36, 0.03, 0.24), '#5aac5f', 0.45, h + 0.015, -0.05);
      for (let i = 0; i < 5; i++) P(g, sph(0.018, 6, 4), '#ffffff', 0.35 + i * 0.05, h + 0.04, -0.05);
    } });
    K.board(19.4, 1.8, 6.14, { w: 3.6, h: 1.8, draw: (x, w, h) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
      x.fillStyle = VET; x.fillRect(0, 0, w, h * 0.18);
      tx(x, LL('先称体重，再算药量', 'Weigh First, Then Work Out the Dose'), w / 2, h * 0.125, h * 0.09, '#ffffff', 900, 'center');
      const steps = [['⚖️', LL('称体重', 'Weigh')], ['🧮', LL('算一算', 'Work it out')], ['🔁', LL('再核对', 'Check again')], ['💊', LL('给药', 'Give it')]];
      steps.forEach(([e, s], i) => {
        const cx = w * (0.14 + i * 0.24);
        x.fillStyle = '#fde9ee'; x.beginPath(); x.arc(cx, h * 0.46, h * 0.15, 0, 7); x.fill();
        x.font = `${h * 0.14}px sans-serif`; x.textAlign = 'center'; x.fillText(e, cx, h * 0.51);
        tx(x, s, cx, h * 0.72, h * 0.07, '#2b2f3a', 800, 'center', w * 0.22);
        if (i < 3) { x.fillStyle = VET; x.fillRect(cx + h * 0.18, h * 0.455, w * 0.24 - h * 0.36, 5); }
      });
      tx(x, LL('药量永远由兽医决定', 'A vet always decides the real dose'), w / 2, h * 0.9, h * 0.07, '#a6463c', 800, 'center');
    } });
    K.plant(21.3, 16.3, 0.9);
    for (const [px, c] of [[-0.6, '#4d8ff0'], [0.0, '#5aac5f'], [0.6, '#f2b632']]) P(K.at(15.5 + px, 12.6), cyl(0.05, 0.05, 0.16, 8), c, 0, 1.2, 0);

    // ---------- the Surgery: the operating table under its lamp, the anaesthetic machine, scrub sinks ----------
    K.board(-15.5, 2.6, 5.86, { ry: Math.PI, w: 3.4, h: 0.5, text: LL('手术进行中 · 请保持安静', 'Operation in Progress · Quiet Please'), bg: '#5aa88a', fg: '#ffffff' });
    { // the table: a patient asleep under a green cloth; the round lamp on its arm above
      const g = K.at(-15.5, 1.0);
      P(g, box(1.9, 0.08, 0.8), steelM, 0, 0.9, 0);
      P(g, cyl(0.14, 0.18, 0.86, 10), '#9aa3ad', 0, 0.43, 0);
      P(g, box(1.0, 0.06, 0.6), '#9aa3ad', 0, 0.03, 0);
      Z.dog(g, 0.0, 0.94, 0, -H, '#c98a4a', { lie: true });
      P(g, box(1.0, 0.05, 0.62), '#5aa88a', 0.15, 1.08, 0);
      P(g, cyl(0.03, 0.03, 0.75, 6), '#c9ced6', 0, 2.82, 0);
      P(g, cyl(0.42, 0.32, 0.14, 18), '#e9eef0', 0, 2.38, 0);
      P(g, cyl(0.3, 0.3, 0.02, 18), glowMat('#fff6d8', 1.1), 0, 2.3, 0);
      K.solid(-15.5, 1.0, 1.9, 0.8);
    }
    A.stander(-15.6, 2.1, Math.PI, D.surg1, { arms: -0.9, nod: 0.35 });
    A.stander(-15.2, -0.1, 0, D.surg2, { arms: -0.9, nod: 0.35 });
    K.machine(-17.6, 1.0, { w: 0.8, h: 1.3, d: 0.6, ry: H, color: '#e9eef0', panel: '#5fd38d' });
    { // the patient monitor on its pole: heartbeat and breathing
      const g = K.at(-17.4, 2.6);
      P(g, cyl(0.025, 0.025, 1.4, 6), '#9aa3ad', 0, 0.7, 0); P(g, cyl(0.25, 0.25, 0.04, 10), '#6b7079', 0, 0.02, 0);
      K.screenOn(-17.4, 1.55, 2.62, { name: 'vitals', w: 0.62, h: 0.42, ry: 0.6 });
      K.round(-17.4, 2.6, 0.28);
    }
    { // the instrument trolley, laid out in neat rows
      const g = K.at(-13.4, 1.0);
      P(g, box(0.8, 0.04, 0.5), steelM, 0, 0.9, 0);
      for (const sx of [-0.37, 0.37]) for (const sz of [-0.22, 0.22]) P(g, cyl(0.015, 0.015, 0.9, 6), '#9aa3ad', sx, 0.45, sz);
      P(g, box(0.7, 0.01, 0.4), '#9fd3e6', 0, 0.925, 0);
      for (let i = 0; i < 6; i++) P(g, box(0.02, 0.01, 0.18), steelM, -0.25 + i * 0.1, 0.94, 0);
      K.round(-13.4, 1.0, 0.45);
    }
    K.sink(-19.5, 5.55, { ry: Math.PI, w: 1.6 });
    K.shelf(-21.6, -1.5, { w: 2.2, ry: H, fill: 'linen', color: '#e9eef0' });
    K.cabinet(-12.2, 5.6, { w: 1.6, h: 1.0, d: 0.5, ry: Math.PI, color: '#e9eef0' });

    // ---------- the Ward: comfy kennels, cat condos with hiding boxes, a recovery pen ----------
    // a kennel against the wall: tiled back, a soft bed, a water bowl, bars at the front, a name card
    const kennel = (x, z, ry, w, name, fill) => {
      const g = K.at(x, z, ry), d = 1.2, h = 1.0;
      P(g, box(w, 0.06, d), '#e9eef0', 0, 0.03, 0);
      for (const s of [-1, 1]) P(g, box(0.05, h, d), '#e9eef0', s * (w / 2 - 0.025), h / 2, 0);
      P(g, box(w, 0.05, 0.06), '#e9eef0', 0, h, d / 2 - 0.03);
      P(g, box(w, h, 0.05), '#dfe7ea', 0, h / 2, -d / 2 + 0.025);
      for (let i = 1; i < 9; i++) P(g, box(0.02, h - 0.05, 0.02), '#9aa3ad', -w / 2 + i * w / 9, h / 2, d / 2 - 0.02);
      P(g, cyl(0.3, 0.32, 0.12, 14), '#f2b2c2', -0.12, 0.12, -0.1);
      P(g, cyl(0.1, 0.08, 0.06, 10), '#4d8ff0', w / 2 - 0.22, 0.09, 0.3);
      sign(g, name, 0.5, 0.2, w / 2 - 0.35, h - 0.15, d / 2 + 0.012, { bg: '#ffffff', fg: VET });
      fill(g);
      K.solid(x, z, w, d, ry);
    };
    kennel(-7.8, 5.25, Math.PI, 1.7, LL('辛巴', 'Simba'), g => { Z.dog(g, -0.12, 0.16, -0.1, 0.4, '#d9a55a', { lie: true, band: true }); });
    kennel(-6.0, 5.25, Math.PI, 1.7, LL('贝拉', 'Bella'), g => { Z.dog(g, -0.12, 0.16, -0.1, -0.5, '#f4ead8', { lie: true, cone: true }); });
    kennel(-4.2, 5.25, Math.PI, 1.7, LL('空', 'Empty'), () => {});
    // cat condos: two floors each, a hiding box upstairs, a soft bed downstairs
    for (const [x, name, c] of [[3.0, LL('米什米什', 'Mishmish'), '#f0b27a'], [4.6, LL('奶油', 'Cream'), '#f4ead8'], [6.2, LL('影子', 'Shadow'), '#4a4a52']]) {
      const g = K.at(x, 5.45, Math.PI);
      P(g, box(1.4, 1.6, 0.05), '#f4f1ea', 0, 0.8, -0.42);
      for (const sd of [-1, 1]) P(g, box(0.05, 1.6, 0.8), '#f4f1ea', sd * 0.675, 0.8, -0.05);
      for (const y of [0.03, 0.82, 1.58]) P(g, box(1.3, 0.05, 0.78), y > 1 ? '#f4f1ea' : '#e9e2d0', 0, y, -0.04);
      for (let i = 1; i < 8; i++) P(g, box(0.02, 1.5, 0.02), '#9aa3ad', -0.7 + i * 0.175, 0.8, 0.36);
      P(g, box(0.5, 0.4, 0.5), '#c9a66b', -0.35, 1.07, -0.05);
      P(g, box(0.22, 0.2, 0.02), '#3b2f2a', -0.35, 1.05, 0.21);
      P(g, cyl(0.26, 0.28, 0.1, 12), '#9fd3e6', 0.25, 0.12, -0.05);
      Z.cat(g, 0.25, 0.17, -0.05, 0.6, c, { lie: true });
      sign(g, name, 0.5, 0.18, 0.4, 1.45, 0.37, { bg: '#ffffff', fg: VET });
      K.solid(x, 5.45, 1.4, 0.8);
    }
    K.board(8.86, 1.75, -2.0, { ry: -H, w: 2.6, h: 1.5, draw: card(LL('今天的住院病人', "Today's Patients"), [
      LL('辛巴 · 狗 · 爪子换药', 'Simba · dog · new paw bandage'),
      LL('贝拉 · 狗 · 手术后戴头套', 'Bella · dog · after operation, cone on'),
      LL('米什米什 · 小猫 · 滴耳药', 'Mishmish · kitten · ear drops'),
      LL('影子 · 猫 · 多喝水', 'Shadow · cat · more water'),
      [LL('每 4 小时查看一次', 'Check every 4 hours'), '#a6463c'],
    ]) });
    { // the recovery pen: low walls and soft blankets for a patient learning to walk again
      const g = K.at(-6.0, -1.8);
      for (const s of [-1, 1]) { P(g, box(2.4, 0.55, 0.06), '#c9a66b', 0, 0.28, s * 0.9); P(g, box(0.06, 0.55, 1.8), '#c9a66b', s * 1.2, 0.28, 0); }
      P(g, box(2.3, 0.04, 1.7), '#f2d6dd', 0, 0.02, 0);
      P(g, box(1.0, 0.1, 0.7), '#9fd3e6', -0.4, 0.07, 0.1);
      Z.dog(g, -0.4, 0.1, 0.1, 0.8, '#7a5a3c', { lie: true, band: true });
      P(g, cyl(0.1, 0.08, 0.06, 10), '#4d8ff0', 0.8, 0.05, -0.5);
      K.solid(-6.0, -1.8, 2.5, 1.9);
    }
    { // a medicine trolley with the ward round's clipboard
      const g = K.at(-2.6, 1.6);
      for (const y of [0.35, 0.85]) P(g, box(0.8, 0.05, 0.5), '#ffffff', 0, y, 0);
      for (const sx of [-0.37, 0.37]) for (const sz of [-0.22, 0.22]) P(g, cyl(0.015, 0.015, 0.85, 6), '#9aa3ad', sx, 0.43, sz);
      P(g, box(0.24, 0.02, 0.32), '#8a6a4a', -0.15, 0.885, 0);
      for (let i = 0; i < 4; i++) P(g, cyl(0.03, 0.03, 0.09, 8), ['#ffffff', '#f2b632', '#9fd3e6', '#f2b2c2'][i], 0.12 + (i % 2) * 0.1, 0.92, -0.08 + Math.floor(i / 2) * 0.14);
      K.round(-2.6, 1.6, 0.45);
    }
    { // a little statue of a seated cat, like the ones the ancient Egyptians made for the goddess Bastet
      const g = K.at(5.8, 0.6);
      P(g, box(0.5, 0.9, 0.5), '#e9e2d0', 0, 0.45, 0);
      const c = '#2b2f3a';
      P(g, sph(1, 10, 8), c, 0, 1.12, 0, { s: [0.12, 0.2, 0.14] });
      P(g, sph(0.08, 10, 8), c, 0, 1.38, 0.03);
      for (const sd of [-1, 1]) P(g, new THREE.ConeGeometry(0.03, 0.09, 4), c, sd * 0.045, 1.48, 0.02);
      P(g, box(0.16, 0.025, 0.12), '#d9a648', 0, 1.28, 0.08);
      K.solid(5.8, 0.6, 0.5, 0.5);
    }
    K.rug(1.8, 1.2, 3.0, 2.0, '#f2d6dd');

    // ---------- Lab & X-ray: the X-ray table and its lead apron, the microscope bench ----------
    { // the X-ray table: a cat lies still on soft foam, the tube hangs above on its column
      const g = K.at(20.0, 2.6);
      P(g, box(0.9, 0.08, 2.0), '#e9eef0', 0, 0.85, 0);
      P(g, box(0.8, 0.8, 1.6), '#c9ced6', 0, 0.42, 0);
      P(g, box(0.6, 0.06, 0.8), '#9fd3e6', 0, 0.92, 0.1);
      Z.cat(g, 0, 0.95, 0.1, Math.PI, '#d8cba8', { lie: true, spots: true });
      P(g, cyl(0.12, 0.12, 2.5, 10), '#d9dde2', 1.3, 1.25, 0);
      P(g, box(1.3, 0.12, 0.16), '#d9dde2', 0.65, 2.45, 0);
      P(g, box(0.4, 0.3, 0.4), '#e9eef0', 0, 2.2, 0);
      P(g, box(0.3, 0.02, 0.3), glowMat('#fff6d8', 0.6), 0, 2.04, 0);
      K.solid(20.0, 2.6, 0.9, 2.0); K.round(21.3, 2.6, 0.2);
    }
    { // the lead apron on its hanger
      const g = K.at(21.4, 4.9);
      P(g, cyl(0.025, 0.025, 1.8, 6), '#9aa3ad', 0, 0.9, 0); P(g, cyl(0.22, 0.22, 0.04, 10), '#6b7079', 0, 0.02, 0);
      P(g, box(0.45, 0.8, 0.06), '#4a4f5a', 0, 1.3, 0.06);
      K.round(21.4, 4.9, 0.26);
    }
    { // a mobile lead screen the radiographer stands behind
      const g = K.at(17.8, -0.6);
      P(g, box(0.9, 1.7, 0.08), '#8d939a', 0, 1.0, 0);
      P(g, box(0.4, 0.3, 0.09), soft({ color: '#cfeaf4', transparent: true, opacity: 0.5 }), 0, 1.5, 0);
      P(g, box(0.9, 0.06, 0.5), '#6b7079', 0, 0.06, 0);
      K.solid(17.8, -0.6, 0.9, 0.5);
    }
    K.screenOn(19.8, 1.8, 5.84, { ry: Math.PI, name: 'xray', w: 2.0, h: 1.2 });
    K.board(21.86, 2.3, 0.2, { ry: -H, w: 2.8, h: 0.5, text: LL('X 光检查中 · 请勿进入', 'X-ray in Use · Keep Out'), bg: '#f2b632', fg: '#2b2f3a' });
    K.table(11.8, -3.2, { w: 4.0, d: 0.9, h: 0.92, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
      // a microscope, a blood analyser, a little spinning centrifuge, racks of labelled tubes
      P(g, box(0.22, 0.04, 0.3), '#2b2f3a', -1.4, h + 0.02, 0); P(g, box(0.05, 0.35, 0.05), '#e9eef0', -1.4, h + 0.2, -0.1);
      P(g, cyl(0.035, 0.03, 0.2, 10), '#2b2f3a', -1.4, h + 0.38, 0.0, { rx: -0.4 }); P(g, box(0.16, 0.02, 0.16), '#e9eef0', -1.4, h + 0.15, 0.02);
      P(g, box(0.5, 0.4, 0.4), '#f4f6f8', -0.5, h + 0.2, -0.1); P(g, box(0.26, 0.16, 0.02), '#16233a', -0.5, h + 0.28, 0.105);
      P(g, cyl(0.16, 0.18, 0.2, 14), '#d9dde2', 0.3, h + 0.1, 0); P(g, cyl(0.12, 0.12, 0.02, 14), '#3b6fb0', 0.3, h + 0.21, 0);
      for (let i = 0; i < 8; i++) { P(g, cyl(0.014, 0.014, 0.12, 6), ['#c0392b', '#9b6fe0', '#f2b632', '#ffffff'][i % 4], 0.9 + (i % 4) * 0.08, h + 0.08, -0.06 + Math.floor(i / 4) * 0.12); }
      P(g, box(0.4, 0.04, 0.22), '#5d6d7e', 1.02, h + 0.02, 0);
    } });
    K.stool(11.0, -2.3, '#9fd3e6');
    K.table(9.6, 4.4, { w: 2.2, d: 0.85, ry: H, h: 0.9, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
      P(g, box(0.22, 0.04, 0.3), '#2b2f3a', -0.5, h + 0.02, 0); P(g, box(0.05, 0.35, 0.05), '#e9eef0', -0.5, h + 0.2, -0.1);
      P(g, cyl(0.035, 0.03, 0.2, 10), '#2b2f3a', -0.5, h + 0.38, 0.0, { rx: -0.4 });
      for (let i = 0; i < 6; i++) P(g, box(0.08, 0.005, 0.03), '#f4f8fa', 0.2 + (i % 3) * 0.12, h + 0.005, -0.1 + Math.floor(i / 3) * 0.12);
    } });
    K.fridge(21.4, -2.6, { ry: -H, w: 0.9, color: '#f4f6f8' });
    K.board(19.6, 2.3, -3.86, { w: 2.8, h: 0.5, text: LL('每个样本都贴好标签', 'Label Every Sample'), bg: '#3b6fb0', fg: '#ffffff' });

    // ---------- the Mobile Clinic Bay: the van, its supplies, the village map (the supervisor's post) ----------
    { // the van: a white box with the hospital's pink band, its side door open on shelves of supplies
      const g = K.at(-16.0, -13.8), W = 2.0;
      P(g, box(3.8, 2.0, W), '#f7f7f5', -0.6, 1.3, 0);
      P(g, box(1.2, 1.45, W - 0.04), '#f7f7f5', 1.9, 1.02, 0);
      P(g, box(0.06, 0.6, W - 0.3), '#2b3440', 2.5, 1.38, 0);
      for (const s of [-1, 1]) P(g, box(0.8, 0.5, 0.02), '#2b3440', 1.95, 1.4, s * (W / 2 - 0.01));
      P(g, box(3.82, 0.22, W + 0.02), VET, -0.6, 0.95, 0);
      P(g, box(3.8, 0.08, W), '#e9eef0', -0.6, 2.34, 0);
      P(g, cyl(0.12, 0.12, 2.6, 10), '#e8c070', -0.6, 2.5, 0.55, { rz: H });
      for (const sx of [-1.7, 1.7]) for (const s of [-1, 1]) {
        P(g, cyl(0.38, 0.38, 0.24, 14), '#2b2f3a', sx, 0.38, s * (W / 2 - 0.08), { rx: H });
        P(g, cyl(0.16, 0.16, 0.26, 10), '#b9c0c8', sx, 0.38, s * (W / 2 - 0.08), { rx: H });
      }
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.6), drawMat(260, 320, (x, w, h) => {
        x.fillStyle = '#3b3f4a'; x.fillRect(0, 0, w, h);
        for (let r = 0; r < 4; r++) {
          x.fillStyle = '#c9ced6'; x.fillRect(0, h * (0.22 + r * 0.24), w, 6);
          for (let i = 0; i < 6; i++) { x.fillStyle = ['#ffffff', '#9fd3e6', '#f2b632', '#f2b2c2', '#5aac5f'][(i + r) % 5]; x.fillRect(w * (0.05 + i * 0.155), h * (0.08 + r * 0.24), w * 0.11, h * 0.14); }
        }
      }));
      door.position.set(0.55, 1.2, W / 2 + 0.01); g.add(door);
      sign(g, LL('流动诊疗车', 'Mobile Clinic'), 1.7, 0.4, -1.45, 1.75, W / 2 + 0.012, { bg: '#ffffff', fg: VET });
      sign(g, LL('尼罗河动物医院', 'Nile Animal Hospital'), 2.6, 0.4, -0.6, 1.7, -W / 2 - 0.012, { bg: '#ffffff', fg: VET, ry: Math.PI });
      K.solid(-16.0, -13.8, 5.1, 2.1);
    }
    K.table(-15.4, -11.4, { w: 1.6, d: 0.7, h: 0.76, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
      // the vaccine cool box, a box of syringes, a record book
      P(g, box(0.5, 0.34, 0.36), '#3b6fb0', -0.45, h + 0.17, 0); P(g, box(0.52, 0.06, 0.38), '#ffffff', -0.45, h + 0.36, 0);
      P(g, box(0.3, 0.1, 0.2), '#ffffff', 0.15, h + 0.05, 0);
      P(g, box(0.28, 0.03, 0.2), '#d4607a', 0.55, h + 0.015, 0.05);
    } });
    K.shelf(-20.2, -16.6, { w: 2.6, fill: 'boxes', color: '#9aa3ad' });
    A.crate(-12.4, -16.3, 1.0, 0.6, 0.8, 0, LL('饮用水', 'Water'));
    A.crate(-13.6, -16.3, 1.0, 0.6, 0.8, 0, LL('遮阳布', 'Shade Cloth'));
    K.tank(-10.4, -15.9, { r: 0.6, h: 1.8, color: '#7fb8c9', band: '#3b6fb0' });
    K.board(-21.86, 1.7, -10.5, { ry: H, w: 4.0, h: 2.2, draw: (x, w, h) => {
      x.fillStyle = '#e8d9b5'; x.fillRect(0, 0, w, h);
      // green farmland along the river, desert beyond
      x.fillStyle = '#9cc67a'; x.fillRect(w * 0.3, 0, w * 0.4, h);
      x.fillStyle = '#4d8ff0'; x.beginPath(); x.moveTo(w * 0.5, 0); x.bezierCurveTo(w * 0.42, h * 0.3, w * 0.58, h * 0.6, w * 0.48, h); x.lineTo(w * 0.53, h); x.bezierCurveTo(w * 0.63, h * 0.6, w * 0.47, h * 0.3, w * 0.55, 0); x.fill();
      tx(x, LL('尼罗河', 'River Nile'), w * 0.52, h * 0.08, h * 0.05, '#1d4f8f', 800, 'center');
      const vs = [[0.36, 0.24, LL('椰枣村', 'Palm Village')], [0.64, 0.42, LL('运河村', 'Canal Village')], [0.37, 0.66, LL('甘蔗村', 'Sugar Cane Village')], [0.66, 0.86, LL('山脚村', 'Hill Village')]];
      for (const [vx, vy, n] of vs) { x.fillStyle = '#8a5a34'; x.fillRect(w * vx - 10, h * vy - 10, 20, 20); tx(x, n, w * vx + (vx < 0.5 ? -16 : 16), h * vy + 7, h * 0.05, '#2b2f3a', 800, vx < 0.5 ? 'right' : 'left'); }
      x.fillStyle = VET; x.beginPath(); x.arc(w * 0.62, h * 0.12, h * 0.05, 0, 7); x.fill();
      paw(x, w * 0.62, h * 0.12, h * 0.05, '#ffffff');
      tx(x, LL('医院', 'Hospital'), w * 0.66, h * 0.14, h * 0.05, VET, 900, 'left');
      x.strokeStyle = VET; x.lineWidth = 4; x.setLineDash([10, 8]); x.beginPath(); x.moveTo(w * 0.62, h * 0.12); x.lineTo(w * 0.36, h * 0.24); x.lineTo(w * 0.64, h * 0.42); x.lineTo(w * 0.37, h * 0.66); x.stroke(); x.setLineDash([]);
      x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(w * 0.02, h * 0.02, w * 0.25, h * 0.2);
      tx(x, LL('流动诊疗路线', 'Mobile Clinic Route'), w * 0.04, h * 0.1, h * 0.05, '#2b2f3a', 900, 'left', w * 0.22);
      tx(x, LL('中午在阴凉处休息', 'Rest in the shade at midday'), w * 0.04, h * 0.17, h * 0.035, '#a6463c', 700, 'left', w * 0.22);
    } });
    K.board(-15.5, 1.9, -4.14, { ry: Math.PI, w: 3.6, h: 1.4, draw: card(LL('流动诊疗车 · 今天', 'Mobile Clinic · Today'), [
      LL('07:00 装好水、遮阳布和冷藏箱', '07:00 Load water, shade and the cool box'),
      LL('08:00 椰枣村 · 给狗打狂犬疫苗', '08:00 Palm Village · rabies vaccines for dogs'),
      [LL('12:00–14:00 阴凉处休息', '12:00–14:00 Rest in the shade'), '#a6463c'],
      LL('14:00 运河村 · 驴子修蹄', '14:00 Canal Village · donkey hooves'),
    ]) });

    // ---------- the Working-Animal Yard: shade beams, the stocks, the farrier's corner, a camel, troughs and hay ----------
    { // the covered yard: beams of a shade roof, resting on the walls
      const g = K.at(0, 0);
      for (const x of [-6, 0, 6, 12, 18]) P(g, box(0.1, 0.1, 13), '#8a6a4a', x, 3.1, -10.5);
    }
    K.board(6.5, 2.4, -4.14, { ry: Math.PI, w: 4.6, h: 0.6, text: LL('干活的动物：喝水 · 阴凉 · 休息', 'Working Animals: Water · Shade · Rest'), bg: '#8a6a4a', fg: '#ffffff' });
    { // the stocks: a steel stall that keeps a big patient safe and still; Zaytoun the donkey is in for his check-up
      const g = K.at(-4.0, -11.0), c = '#7d8796';
      for (const sx of [-1.2, 1.2]) for (const sz of [-0.55, 0.55]) P(g, cyl(0.05, 0.05, 1.5, 8), c, sx, 0.75, sz);
      for (const sz of [-0.55, 0.55]) for (const y of [0.65, 1.2]) P(g, box(2.4, 0.06, 0.06), c, 0, y, sz);
      Z.equine(g, -0.3, 0, 0, H, '#9c948c', { longHoof: true, sore: true });
      K.solid(-4.0, -11.0, 2.6, 1.3);
    }
    trough(-7.4, -15.9, 2.2);
    { // the farrier's corner: a horse at the tie rail, the anvil, the hoof stand and tool box
      const g = K.at(2.6, -15.9);
      P(g, box(4.0, 0.08, 0.08), '#8a6a4a', 0, 1.1, -0.55);
      for (const sx of [-1.9, 1.9]) P(g, cyl(0.05, 0.05, 1.15, 6), '#8a6a4a', sx, 0.57, -0.55);
      Z.equine(g, 0, 0, 0.1, H, '#a8643a', { horse: true });
      K.solid(2.7, -15.8, 2.9, 1.0);
      const a = K.at(6.9, -15.6);
      P(a, cyl(0.3, 0.34, 0.6, 10), '#8a6a4a', 0, 0.3, 0);
      P(a, box(0.5, 0.18, 0.2), '#3b3f4a', 0, 0.69, 0); P(a, new THREE.ConeGeometry(0.1, 0.24, 6), '#3b3f4a', 0.33, 0.69, 0, { rz: -H });
      K.round(6.9, -15.6, 0.36);
      const st = K.at(5.4, -15.4);
      for (let i = 0; i < 3; i++) P(st, cyl(0.025, 0.025, 0.6, 6), '#6b7079', Math.cos(i * 2.1) * 0.15, 0.28, Math.sin(i * 2.1) * 0.15, { rz: Math.cos(i * 2.1) * 0.3, rx: -Math.sin(i * 2.1) * 0.3 });
      P(st, cyl(0.1, 0.12, 0.06, 10), '#5a3a22', 0, 0.6, 0);
      K.round(5.4, -15.4, 0.25);
      P(K.at(8.0, -16.3), box(0.6, 0.3, 0.35), '#c0392b', 0, 0.15, 0);
      K.solid(8.0, -16.3, 0.6, 0.35);
    }
    { // Jamila the camel, resting in the shade by the trough, with hay to eat
      const g = K.at(16.8, -12.4, -H), cm = camel(0);
      cm.scale.setScalar(1.3); g.add(cm);
      K.solid(16.8, -12.4, 2.6, 1.1);
    }
    trough(18.6, -9.4, 2.0);
    { const g = K.at(0, 0); bale(g, 20.8, 0, -16.2); bale(g, 19.7, 0, -16.2); bale(g, 20.3, 0.45, -16.2); bale(g, 21.2, 0, -14.6, H); }
    K.solid(20.3, -16.2, 2.2, 0.55); K.solid(21.2, -14.6, 0.55, 1.05);
    { // a visitor's donkey cart, parked while the donkey has a drink
      const g = K.at(10.6, -8.9, H), c = donkeyCart(); c.scale.setScalar(1.3); g.add(c);
      K.solid(10.6, -8.9, 2.8, 1.3);
    }
    trough(10.2, -16.3, 2.0);
    // the welfare corner: a harness on a wooden stand, the poster, a school group listening
    {
      const g = K.at(3.2, -8.2);
      for (const s of [-1, 1]) P(g, box(0.06, 0.9, 0.5), '#8a6a4a', s * 0.5, 0.45, 0);
      P(g, box(1.1, 0.1, 0.16), '#8a6a4a', 0, 0.92, 0);
      P(g, new THREE.TorusGeometry(0.3, 0.07, 8, 16, Math.PI), '#6b4a2a', 0, 0.95, 0, { ry: H });
      P(g, new THREE.TorusGeometry(0.3, 0.09, 8, 16, Math.PI * 0.6), '#f2b2c2', 0, 0.95, 0, { ry: H, rz: 0.6 });
      K.solid(3.2, -8.2, 1.2, 0.5);
    }
    A.poster(5.6, -8.4, 0, 2.2, 1.3, (x, w, h) => {
      x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
      tx(x, LL('给挽具垫上软垫', 'Pad the Harness'), w / 2, h * 0.14, h * 0.1, '#5a3a22', 900, 'center');
      for (const [px, good] of [[0.05, 0], [0.53, 1]]) {
        x.fillStyle = good ? '#e3f4e6' : '#fbeceb'; x.fillRect(w * px, h * 0.22, w * 0.42, h * 0.6);
        x.fillStyle = '#9c948c'; x.beginPath(); x.ellipse(w * (px + 0.21), h * 0.55, w * 0.15, h * 0.13, 0, 0, 7); x.fill();
        x.strokeStyle = good ? '#f2b2c2' : '#6b4a2a'; x.lineWidth = good ? 16 : 5; x.beginPath(); x.arc(w * (px + 0.21), h * 0.6, h * 0.16, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
        if (!good) { x.fillStyle = '#d26a5c'; x.beginPath(); x.arc(w * (px + 0.16), h * 0.45, h * 0.035, 0, 7); x.fill(); }
        tx(x, good ? LL('✓ 软软的，很舒服', '✓ Soft and comfy') : LL('✗ 粗绳子会磨破皮', '✗ Rough rope rubs sores'), w * (px + 0.21), h * 0.9, h * 0.065, good ? '#1d6e57' : '#a6463c', 800, 'center', w * 0.44);
      }
    });
    D.kids.forEach((k, i) => A.stander(4.6 + i * 0.95, -6.5 - (i % 2) * 0.25, Math.PI + (i - 1) * 0.25, k, { nod: -0.1 }));
    K.board(21.86, 1.5, -10.6, { ry: -H, w: 4.2, h: 2.6, draw: (x, w, h) => {
      x.fillStyle = '#8a5a34'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#a06a3c'; for (let i = 0; i < 7; i++) x.fillRect(w * (0.04 + i * 0.135), h * 0.08, w * 0.11, h * 0.86);
      x.fillStyle = '#5a3a22'; x.fillRect(0, h * 0.25, w, h * 0.06); x.fillRect(0, h * 0.7, w, h * 0.06);
      x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillRect(w * 0.18, h * 0.38, w * 0.64, h * 0.22);
      tx(x, LL('大动物通道', 'Large-Animal Gate'), w / 2, h * 0.53, h * 0.11, '#5a3a22', 900, 'center');
    } });
  },
  spots: {
    start: [0, 15.4, Math.PI],
    mentor: [-2.6, 13.4, 0.6],
    staff: {
      reception: [4.4, 7.4, 0], nurse: [-15.0, 10.9, 0], ward: [-5.2, 3.6, Math.PI], lab: [11.8, -2.0, Math.PI],
      radio: [18.6, 1.2, H], farrier: [4.8, -14.3, Math.PI], large: [-4.0, -9.5, Math.PI], driver: [-12.8, -11.8, -H],
      educator: [7.6, -7.1, -1.1],
    },
    guests: { jana: [-3.8, 10.4], saber: [8.4, -11.4], suleiman: [14.4, -10.2], rania: [1.4, 3.0] },
    knows: { donkey: [-7.0, -7.0, H], check: [-11.6, 14.6, -H], rabies: [-4.2, 15.4, Math.PI], cats: [3.8, 0.6, 0] },
    posts: [[-18.2, 12.0, H], [1.2, 9.4, H], [15.5, 14.2, Math.PI], [-19.8, -10.5, -H]],
  },
};

export const mentorLook = { coat: '#ffffff', outfit: VET, pants: '#3b4252', hold: 'clipboard' };

// ===================== the four lessons =====================
const small = (kind, fur, happy = false) => face(kind, fur, happy).replace('class="face"', 'class="face" style="width:84px;height:88px;margin:0 auto 4px;display:block"');

// Lesson 1: a gentle check-up. Look over each patient from nose to tail and tap the signs that show a problem.
function vtCheck(root, done) {
  const PTS = [
    { who: LL('米什米什', 'Mishmish'), kind: 'cat', fur: '#f0b27a', owner: LL('贾娜', 'Jana'),
      say: LL('米什米什总是摇头，还一直抓耳朵。', 'Mishmish keeps shaking her head and scratching her ears.'),
      tip: LL('动作慢一点，先让它闻闻你的手。然后从鼻子到尾巴看一遍。', 'Move slowly and let her sniff your hand first. Then look from nose to tail.'),
      signs: [
        [LL('眼睛又亮又清', 'Eyes bright and clear'), 0, LL('眼睛明亮清澈，这是健康的样子。', 'Bright, clear eyes are a good sign.')],
        [LL('两只耳朵里都有黑黑的、碎碎的耳屎', 'Dark, crumbly wax in both ears'), 1, LL('找到了！黑色碎屑一样的耳屎加上耳朵痒，可能是耳螨。可以取一点送去化验室，在显微镜下看看。', 'Found it! Dark, crumbly wax and itchy ears can mean ear mites. A little wax can go to the lab to check under the microscope.')],
        [LL('体温 38.6°C', 'Temperature 38.6°C'), 0, LL('猫的正常体温大约是 38°C 到 39°C，38.6°C 很正常。', "A cat's normal temperature is about 38°C to 39°C, so 38.6°C is fine.")],
        [LL('肚子软软的，摸的时候还呼噜呼噜', 'Soft tummy, and she purrs when you feel it'), 0, LL('肚子软、不怕摸，说明肚子不疼。', "A soft tummy that doesn't hurt to touch is healthy.")],
      ],
      next: LL('显微镜下果然有耳螨。兽医开了滴耳液，贾娜回家后每天给它滴。', 'The microscope shows ear mites. The vet gives ear drops, and Jana will put them in at home every day.'),
      thanks: LL('谢谢你！我滴药的时候会很轻很轻。', "Thank you! I'll be very gentle with the drops.") },
    { who: LL('辛巴', 'Simba'), kind: 'dog', fur: '#d9a55a', owner: LL('辛巴的主人', "Simba's owner"),
      say: LL('我们在运河边散步回来，辛巴的前爪就一瘸一拐的。', 'After our walk by the canal, Simba started limping on his front paw.'),
      tip: LL('狗在医院会紧张。说话轻一点，手放在它看得见的地方。', "Dogs can be nervous at the vet. Speak softly and keep your hand where he can see it."),
      signs: [
        [LL('鼻子湿湿的，尾巴摇个不停', 'Wet nose, waggy tail'), 0, LL('摇尾巴、鼻子正常，都是好信号。', 'A waggy tail and a normal nose are good signs.')],
        [LL('心跳有力又整齐', 'Heartbeat strong and steady'), 0, LL('心跳有力、整齐，很健康。', 'A strong, steady heartbeat is healthy.')],
        [LL('脚趾中间扎着一根刺，爪子又热又肿', 'A thorn between his toes; the paw is hot and swollen'), 1, LL('找到了！这根刺让它一走路就疼。兽医会轻轻拔出来，清洗干净，再包扎好。', 'Found it! The thorn hurts every time he walks. The vet will gently take it out, clean the paw and bandage it.')],
        [LL('牙齿干净，牙龈是粉红色的', 'Clean teeth and pink gums'), 0, LL('牙齿干净、牙龈粉红，很健康。', 'Clean teeth and pink gums are healthy.')],
      ],
      next: LL('兽医拔出了刺，清洗了爪子，包上绷带。辛巴要休息几天，少走路。', 'The vet takes out the thorn, cleans the paw and puts on a bandage. Simba must rest it for a few days.'),
      thanks: LL('看，它又摇尾巴了！谢谢你！', "Look, he's wagging his tail again! Thank you!") },
    { who: LL('宰通', 'Zaytoun'), kind: 'donkey', fur: '#b8b0a8', owner: LL('萨伯尔叔叔', 'Uncle Saber'),
      say: LL('宰通最近拉车走得很慢。它是头好驴子，从来不叫苦。', "Zaytoun has been slow pulling the cart lately. He's a good donkey, he never complains."),
      tip: LL('驴子很会忍着疼，要看得特别仔细。别忘了看看蹄子，还有挽具压着的地方。这头驴有两个问题！', "Donkeys hide pain, so look extra carefully. Check the hooves and where the harness sits. This donkey has two problems!"),
      signs: [
        [LL('蹄子太长，前面都翘起来了', 'Hooves too long, curling up at the front'), 1, LL('找到了！蹄子太长，每走一步都会疼。蹄铁匠会帮它修好。', 'Found one! Long hooves make every step hurt. The farrier will trim them.')],
        [LL('挽具压着的地方磨破了一块皮', 'A sore, rubbed patch where the harness sits'), 1, LL('找到了！挽具把皮肤磨破了。要清洗伤口，还要给挽具垫上软垫。', 'Found one! The harness has rubbed his skin sore. The sore needs cleaning, and the harness needs soft padding.')],
        [LL('吃干草吃得很香', 'Eating hay happily'), 0, LL('胃口好，是个好信号。', 'Eating well is a good sign.')],
        [LL('耳朵竖着，眼睛有神', 'Ears up, eyes bright'), 0, LL('耳朵竖起、眼睛明亮，说明它很精神。', 'Alert ears and bright eyes are healthy.')],
      ],
      next: LL('蹄铁匠修好了蹄子，兽医清洗了伤口，加达教萨伯尔叔叔给挽具垫上软布。宰通先休息几天。', "The farrier trims Zaytoun's hooves, the vet cleans the sore, and Ghada shows Uncle Saber how to pad the harness. Zaytoun rests for a few days."),
      thanks: LL('谢谢！以后我每天早上都检查它的挽具。', "Thank you! I'll check his harness every morning.") },
    { who: LL('贾米拉', 'Jamila'), kind: 'camel', fur: '#d2a86e', owner: LL('苏莱曼', 'Suleiman'),
      say: LL('贾米拉的腿被铁丝网划了一下。', 'Jamila caught her leg on some fence wire.'),
      tip: LL('骆驼又高又壮。请主人扶好它，大家都用平静、轻轻的声音说话。', 'Camels are big and strong. Ask her owner to hold her, and keep everyone calm and quiet.'),
      signs: [
        [LL('安安静静地反刍', 'Chewing the cud calmly'), 0, LL('骆驼会把吃下去的食物再嚼一遍，叫反刍。平静地反刍是好信号。', 'Camels bring their food back up and chew it again. Calm chewing is a good sign.')],
        [LL('腿上有一道小伤口，里面有沙子', 'A small cut on her leg, with sand in it'), 1, LL('找到了！伤口里有沙子，容易感染。兽医会冲洗干净、消毒，过几天再来复查。', 'Found it! Sand in a cut can cause an infection. The vet will wash it out, clean it and check it again in a few days.')],
        [LL('驼峰又结实又饱满', 'Hump firm and full'), 0, LL('驼峰结实，说明它吃得好。驼峰里存的是脂肪，不是水！', "A firm hump shows she's well fed. The hump stores fat, not water!")],
        [LL('喝水喝得很好', 'Drinking well'), 0, LL('喝水正常，是个好信号。', 'Drinking normally is a good sign.')],
      ],
      next: LL('兽医冲洗了伤口，消好毒。苏莱曼过几天再带贾米拉来复查。', 'The vet washes out the cut and cleans it. Suleiman will bring Jamila back in a few days for a check.'),
      thanks: LL('谢谢你，小兽医！贾米拉也在谢谢你呢。', 'Thank you, little vet! Jamila says thank you too.') },
  ];
  let pi = 0, mistakes = 0;
  function render() {
    const p = PTS[pi], need = p.signs.filter(s => s[1]).length;
    let found = 0;
    root.innerHTML = `
      <div class="g-head"><b>${LL(`第 ${pi + 1} / ${PTS.length} 位小病人 · ${p.who}`, `Patient ${pi + 1} of ${PTS.length} · ${p.who}`)}</b><span>${LL('从鼻子到尾巴检查一遍，点出有问题的地方', 'Check from nose to tail and tap the signs of a problem')}</span></div>
      <div class="clinic">
        <div class="patient">${face(p.kind, p.fur, false)}<div class="say"><b>${p.owner}</b>${p.say}</div></div>
        <div class="choices">
          <p class="q">${LL(`你发现了什么？还有 <b id="cLeft">${need}</b> 个问题没找到`, `What do you find? Problems still to find: <b id="cLeft">${need}</b>`)}</p>
          ${shuffle(p.signs.map((s, i) => [s, i])).map(([s, i]) => `<button class="choice" data-i="${i}">${s[0]}</button>`).join('')}
          <p class="g-hint" id="cHint">${p.tip}</p>
        </div>
      </div>`;
    root.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
      const s = p.signs[+b.dataset.i], hint = $('#cHint', root);
      b.disabled = true;
      if (s[1]) {
        found++; sfx.good(); b.classList.add('right');
        $('#cLeft', root).textContent = need - found;
        hint.textContent = s[2];
        if (found === need) finish(p, s[2]);
      } else {
        mistakes++; sfx.bad(); shake(b);
        b.innerHTML = `${s[0]} <small>· ${LL('健康', 'healthy')}</small>`;
        hint.textContent = s[2];
      }
    }));
  }
  function finish(p, last) {
    root.querySelector('.patient').innerHTML = `${face(p.kind, p.fur, true)}<div class="say"><b>${p.owner}</b>${p.thanks}</div>`;
    root.querySelector('.choices').innerHTML = `<p class="found ok">${LL('检查完成！', 'Check-up done!')}</p><p class="found">${last}</p><p class="found">${p.next}</p>
      <button class="btn" id="cNext">${pi < PTS.length - 1 ? LL('下一位小病人', 'Next patient') : LL('完成体检', 'Finish')}</button>`;
    peek($('#cNext', root));
    $('#cNext', root).addEventListener('click', () => { sfx.click(); pi++; pi < PTS.length ? render() : done(score(mistakes, 1, 3)); });
  }
  render();
}

// Lesson 2: triage. The waiting room is full: who must the vet see right now, who soon, and who can wait a turn?
function vtTriage(root, done) {
  const ITEMS = shuffle([
    { kind: 'dog', fur: '#3b302a', who: LL('拉布拉多犬', 'A Labrador'), say: LL('它一小时前吃掉了一整块黑巧克力！', 'He ate a whole bar of dark chocolate an hour ago!'), see: LL('坐立不安，一直喘气', 'Restless and panting'), a: 'now',
      why: LL('巧克力对狗有毒。越早治疗，越安全。', 'Chocolate is poisonous to dogs. The sooner the vet treats him, the safer he is.') },
    { kind: 'cat', fur: '#7a7a80', who: LL('一只公猫', 'A tomcat'), say: LL('它一次次跑去猫砂盆，可什么也尿不出来，还在叫。', "He keeps going to the litter tray, but nothing comes out, and he's crying."), see: LL('使劲用力，肚子绷得紧紧的', 'Straining, with a tight tummy'), a: 'now',
      why: LL('猫尿不出来是急症，可能是尿道堵住了，要马上救治。', "A cat who can't wee is an emergency. Something may be blocking the way out, and he needs help straight away.") },
    { kind: 'donkey', fur: '#b8b0a8', who: LL('一头驴', 'A donkey'), say: LL('它一直躺下打滚，什么都不吃。', "She keeps lying down and rolling, and she won't eat."), see: LL('出汗，老是回头看肚子', 'Sweating and looking round at her tummy'), a: 'now',
      why: LL('这可能是绞痛，是很危险的肚子疼。驴子平时很会忍，表现出来就说明很严重。', "This could be colic, a dangerous tummy pain. Donkeys usually hide pain, so when they show it, it's serious.") },
    { kind: 'dog', fur: '#f4ead8', who: LL('一只牧羊犬', 'A sheepdog'), say: LL('从昨天起，它后腿就有点瘸。', 'He has been limping on a back leg since yesterday.'), see: LL('吃东西、摇尾巴，可那条腿不敢着地', "Eating and wagging, but won't put weight on the leg"), a: 'soon',
      why: LL('腿疼，今天一定要看。可它很平静，也在吃东西，所以排在急症后面。', "His leg hurts, so he must be seen today. But he's calm and eating, so the emergencies go first.") },
    { kind: 'camel', fur: '#d2a86e', who: LL('一头骆驼', 'A camel'), say: LL('它今天早上在石头上刮伤了腿。', 'She scraped her leg on a rock this morning.'), see: LL('一道小伤口，走路正常', 'A small cut, walking normally'), a: 'soon',
      why: LL('伤口今天要洗干净，免得感染。不过它没有危险。', "The cut should be cleaned today so it doesn't get infected, but she isn't in danger.") },
    { kind: 'bunny', fur: '#f3efe9', who: LL('一只兔子', 'A rabbit'), say: LL('它一直打喷嚏，眼睛水汪汪的。', 'He keeps sneezing and his eyes are runny.'), see: LL('还在吃干草，呼吸很顺', 'Still eating hay, breathing easily'), a: 'soon',
      why: LL('它生病了，今天要看。不过它还在吃东西、呼吸也顺，可以排在急症后面。', "He's poorly and should be seen today. But he's eating and breathing easily, so the emergencies go first.") },
    { kind: 'dog', fur: '#c98a4a', who: LL('一只小狗', 'A puppy'), say: LL('今天来打第一针疫苗。', "She's here for her first vaccination."), see: LL('活蹦乱跳，很健康', 'Bouncy and healthy'), a: 'wait',
      why: LL('健康的小狗可以按顺序排队。打疫苗很重要，可它是提前约好的，不是急症。', "A healthy puppy can wait her turn. Vaccines are important, but they're planned, not an emergency.") },
    { kind: 'cat', fur: '#f0b27a', who: LL('一只小猫', 'A kitten'), say: LL('来做第一次体检，再植入芯片。', 'Here for her first check-up and a microchip.'), see: LL('玩得很开心，吃得也好', 'Playful and eating well'), a: 'wait',
      why: LL('健康的小猫可以等一等，按顺序来。', 'A healthy kitten can wait for her turn.') },
    { kind: 'turtle', fur: '#8fbf6a', who: LL('一只陆龟', 'A tortoise'), say: LL('它是来做每年一次的体检的。', "He's here for his yearly check-up."), see: LL('眼睛明亮，正在吃菜叶', 'Bright eyes, munching his greens'), a: 'wait',
      why: LL('每年的体检是提前约好的。它很健康，可以按顺序排队。', "A yearly check-up is planned ahead. He's healthy, so he can wait his turn.") },
  ]);
  return judgeDrill(root, done, {
    head: (i, n) => LL(`分诊 · 第 ${i + 1} / ${n} 位`, `Triage · patient ${i + 1} of ${n}`),
    sub: LL('候诊室满了！谁要马上看，谁可以等一等？', 'The waiting room is full! Who needs the vet right now, and who can wait?'),
    items: ITEMS, fine: 2,
    opts: [
      { id: 'now', name: LL('马上看', 'See now'), sub: LL('急症！', 'Emergency!'), color: '#d9473c' },
      { id: 'soon', name: LL('尽快看', 'See soon'), sub: LL('今天一定要看', 'Needs a vet today'), color: '#e9a21f' },
      { id: 'wait', name: LL('可以等', 'Can wait'), sub: LL('按顺序排队', 'Waits its turn'), color: '#2f9e5b' },
    ],
    card: o => `<div class="qa">${small(o.kind, o.fur)}<h4>${o.who}</h4><dl><dt>${LL('主人说', 'Owner says')}</dt><dd>${o.say}</dd><dt>${LL('你看到', 'You see')}</dt><dd class="v">${o.see}</dd></dl></div>`,
    answer: o => o.a,
    why: o => o.why,
    prompt: () => LL('它有多急？', 'How urgent is it?'),
  });
}

// Lesson 3: weigh first, then work out the dose. Pretend medicines with made-up numbers, for practice only.
function vtDose(root, done) {
  const PTS = [
    { who: LL('米什米什', 'Mishmish'), kind: 'cat', fur: '#f0b27a',
      weigh: LL('米什米什待在宠物包里，一起放上秤：<b class="big-num">3 kg</b>。空宠物包重 1 kg。', 'Mishmish is weighed in her carrier: <b class="big-num">3 kg</b>. The empty carrier weighs 1 kg.'),
      kg: [2, [1, 2, 3], LL('从总重量里减去宠物包：3 − 1 = 2 kg。', 'Take away the carrier: 3 − 1 = 2 kg.')],
      rule: LL('蓝色糖浆（假装的药）：每 2 kg 用 1 ml', 'Blue syrup (pretend): 1 ml for every 2 kg'),
      dose: ['1 ml', ['1 ml', '2 ml', '4 ml'], LL('2 kg 里只有一个 2 kg，所以是 1 ml。', 'There is one lot of 2 kg in 2 kg, so it is 1 ml.')] },
    { who: LL('辛巴', 'Simba'), kind: 'dog', fur: '#d9a55a',
      weigh: LL('辛巴不肯自己站在秤上，护士希琳抱着它一起称：<b class="big-num">84 kg</b>。希琳自己重 60 kg。', "Simba won't stay on the scale alone, so nurse Shereen holds him and stands on it: <b class=\"big-num\">84 kg</b>. Shereen on her own weighs 60 kg."),
      kg: [24, [24, 60, 144], LL('减去希琳的体重：84 − 60 = 24 kg。', "Take away Shereen's weight: 84 − 60 = 24 kg.")],
      rule: LL('绿色药片（假装的药）：每 8 kg 吃 1 片', 'Green tablets (pretend): 1 tablet for every 8 kg'),
      dose: [LL('3 片', '3 tablets'), [LL('2 片', '2 tablets'), LL('3 片', '3 tablets'), LL('4 片', '4 tablets')], LL('24 ÷ 8 = 3，所以吃 3 片。', '24 ÷ 8 = 3, so it is 3 tablets.')] },
    { who: LL('宰通', 'Zaytoun'), kind: 'donkey', fur: '#b8b0a8',
      weigh: LL('宰通背着驮袋走上大秤：<b class="big-num">175 kg</b>。两个驮袋一共 15 kg。', 'Zaytoun walks onto the big scale wearing his saddle bags: <b class="big-num">175 kg</b>. The bags weigh 15 kg.'),
      kg: [160, [150, 160, 190], LL('减去驮袋：175 − 15 = 160 kg。', 'Take away the bags: 175 − 15 = 160 kg.')],
      rule: LL('黄色药粉（假装的药）：每 40 kg 用 1 勺', 'Yellow powder (pretend): 1 scoop for every 40 kg'),
      dose: [LL('4 勺', '4 scoops'), [LL('3 勺', '3 scoops'), LL('4 勺', '4 scoops'), LL('5 勺', '5 scoops')], LL('160 ÷ 40 = 4，所以用 4 勺。', '160 ÷ 40 = 4, so it is 4 scoops.')] },
    { who: LL('露露', 'Lulu'), kind: 'bunny', fur: '#f3efe9',
      weigh: LL('兔子露露坐在小篮子里称：<b class="big-num">5 kg</b>。空篮子重 3 kg。', 'Lulu the rabbit sits in a basket on the scale: <b class="big-num">5 kg</b>. The empty basket weighs 3 kg.'),
      kg: [2, [2, 3, 8], LL('减去篮子：5 − 3 = 2 kg。', 'Take away the basket: 5 − 3 = 2 kg.')],
      rule: LL('粉色药水（假装的药）：每 1 kg 滴 2 滴', 'Pink drops (pretend): 2 drops for every 1 kg'),
      dose: [LL('4 滴', '4 drops'), [LL('2 滴', '2 drops'), LL('4 滴', '4 drops'), LL('8 滴', '8 drops')], LL('2 kg × 2 滴 = 4 滴。', '2 kg × 2 drops = 4 drops.')] },
  ];
  let pi = 0, mistakes = 0;
  function render(stage) {
    const p = PTS[pi], [want, opts, how] = stage === 'kg' ? p.kg : p.dose;
    const label = v => (stage === 'kg' ? `${v} kg` : v);
    root.innerHTML = `
      <div class="g-head"><b>${LL(`第 ${pi + 1} / ${PTS.length} 位 · ${p.who}`, `Patient ${pi + 1} of ${PTS.length} · ${p.who}`)}</b><span>${LL('假装的药，数字是编的，只为练习。真正的药量永远由兽医决定。', 'Pretend medicines with made-up numbers, just for practice. A vet always decides the real dose.')}</span></div>
      <div class="clinic">
        <div class="patient">${face(p.kind, p.fur, false)}<div class="say"><b>${LL('称体重', 'Weighing')}</b>${p.weigh}</div></div>
        <div class="choices">
          ${stage === 'dose' ? `<p class="found">${LL(`${p.who}的体重：<b>${p.kg[0]} kg</b>`, `${p.who} weighs <b>${p.kg[0]} kg</b>`)}</p><p class="ref"><b>${LL('练习药卡', 'Practice card')}</b><span>${p.rule}</span></p>` : ''}
          <p class="q">${stage === 'kg' ? LL(`${p.who}自己有多重？`, `How heavy is ${p.who} on their own?`) : LL('应该给多少？', 'How much should you give?')}</p>
          <div class="v-opts">${opts.map(v => `<button class="choice" data-v="${v}">${label(v)}</button>`).join('')}</div>
          <p class="g-hint" id="mHint">${stage === 'kg' ? LL('秤上的数字包括了别的东西，要先减掉。', 'The scale is weighing something else too. Take it away first.') : LL('用体重和练习药卡算一算。', 'Use the weight and the practice card to work it out.')}</p>
        </div>
      </div>`;
    root.querySelectorAll('.v-opts .choice').forEach(b => b.addEventListener('click', () => {
      const ok = b.dataset.v === String(want);
      root.querySelectorAll('.v-opts .choice').forEach(x => { x.disabled = true; if (x.dataset.v === String(want)) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      if (ok) sfx.good(); else { mistakes++; sfx.bad(); }
      const last = stage === 'dose' && pi === PTS.length - 1;
      const btn = stage === 'kg' ? LL('下一步：算药量', 'Next: the dose') : last ? LL('完成', 'Finish') : LL('下一位', 'Next patient');
      $('#mHint', root).innerHTML = `${ok ? LL('<b class="okc">对了！</b>', '<b class="okc">Right!</b> ') : LL('<b class="noc">再看看：</b>', '<b class="noc">Look again:</b> ')}${how} <button class="btn small" id="mNext">${btn}</button>`;
      if (stage === 'dose') root.querySelector('.patient').innerHTML = `${face(p.kind, p.fur, true)}<div class="say"><b>${p.who}</b>${LL('称好了，算好了，再请兽医核对一遍。', 'Weighed, worked out, and checked again by the vet.')}</div>`;
      peek($('#mNext', root));
      $('#mNext', root).addEventListener('click', () => {
        sfx.click();
        if (stage === 'kg') return render('dose');
        pi++; pi < PTS.length ? render('kg') : done(score(mistakes, 0, 2));
      });
    }));
  }
  render('kg');
}

// Supervisor course: plan the mobile clinic's day round the villages, then plan again when an emergency call comes in.
const vtRound = (root, done) => pickDrill(root, done, {
  unit: '小时', qty: n => `${n} hour${n === 1 ? '' : 's'}`, // i18n-ok: unit only builds the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('星期二：去尼罗河边的村子', 'Tuesday: the villages by the Nile'), sub: LL('团队今天工作 8 小时（早上 7 点到下午 3 点）', 'The team works 8 hours today (7 am to 3 pm)'), cap: 8, slack: 1,
      tip: LL('先选必须做的：答应好的事、复查、安全规定。再用剩下的时间挑最有用的事。', 'Pick the musts first: promises, follow-ups and safety rules. Then fill the rest with the most useful jobs.'),
      cards: [
        { name: LL('给椰枣村的狗打狂犬疫苗', 'Rabies vaccines for the dogs of Palm Village'), why: LL('上个月答应过村民', 'Promised to the village last month'), cost: 2, must: LL('答应的事要做到，而且狗打了疫苗，人也更安全。', 'Promises must be kept, and vaccinated dogs keep people safe too.') },
        { name: LL('装好水、遮阳布和疫苗冷藏箱', 'Load water, shade cloths and the vaccine cool box'), why: LL('出发之前', 'Before we leave'), cost: 1, must: LL('疫苗要一直保持低温，没有水和阴凉，谁都不能干活。', 'Vaccines must stay cool, and nobody can work without water and shade.') },
        { name: LL('中午在阴凉处休息（12 点到 2 点）', 'Midday rest in the shade (12 to 2)'), why: LL('规定：最热的时候不干重活', 'Rule: no hard work in the hottest hours'), cost: 2, must: LL('夏天中午太热，人和动物都可能中暑。要在阴凉处喝水休息。', 'In the summer heat, people and animals can get heatstroke. Rest in the shade and drink water.') },
        { name: LL('复查宰通的蹄子和伤口', "Check Zaytoun's hooves and sore again"), why: LL('治疗后的复查', 'Follow-up after his treatment'), cost: 1, must: LL('复查才知道治疗有没有效果。', 'A follow-up shows whether the treatment is working.') },
        { name: LL('给村里的驴子修蹄', 'Trim hooves for the village donkeys'), why: LL('好多驴子需要修', 'Many donkeys need a trim'), cost: 2 },
        { name: LL('去村里的学校讲怎样照顾驴子', 'A talk at the village school about caring for donkeys'), why: LL('老师邀请了我们', 'The teacher invited us'), cost: 1 },
        { name: LL('给农场的山羊驱虫', 'Deworm the goats at a farm'), why: LL('这个月该做了', 'Due this month'), cost: 2 },
        { name: LL('开车去很远的村子看一只健康的猫', 'Drive to a far village to see one healthy cat'), why: LL('主人也可以带它来医院', 'The owner could bring it to the hospital'), cost: 3 },
      ],
      done: LL('必须做的都排上了，剩下的时间也用得很好。', 'All the musts are in, and the rest of the day is put to good use.') },
    { title: LL('电话来了：运河村有一匹马绞痛！', 'Phone call: a horse with colic in Canal Village!'), sub: LL('还是 8 小时，可计划要改一改', 'Still 8 hours, but the plan has to change'), cap: 8, slack: 1,
      tip: LL('急症先去！再保住答应的事和安全规定。不那么急的事，可以改天或打个电话。', 'Emergencies first! Then keep the promises and the safety rules. Less urgent jobs can move to another day or become a phone call.'),
      cards: [
        { name: LL('马上去看绞痛的马', 'Go to the horse with colic straight away'), why: LL('急症：一直打滚，不吃东西', 'Emergency: rolling and not eating'), cost: 2, must: LL('绞痛可能要命，急症永远排第一。', 'Colic can kill. Emergencies always come first.') },
        { name: LL('给椰枣村的狗打狂犬疫苗', 'Rabies vaccines for the dogs of Palm Village'), why: LL('上个月答应过村民', 'Promised to the village last month'), cost: 2, must: LL('村民们已经带着狗在等了，答应的事要做到。', 'The villagers are already waiting with their dogs, and a promise must be kept.') },
        { name: LL('装好水、遮阳布和疫苗冷藏箱', 'Load water, shade cloths and the vaccine cool box'), why: LL('出发之前', 'Before we leave'), cost: 1, must: LL('没有它们，今天什么都做不成。', "Without them, nothing else today can happen.") },
        { name: LL('中午在阴凉处休息（12 点到 2 点）', 'Midday rest in the shade (12 to 2)'), why: LL('规定：最热的时候不干重活', 'Rule: no hard work in the hottest hours'), cost: 2, must: LL('再忙也要休息：中暑的兽医救不了动物。', "However busy it gets, rest: a vet with heatstroke can't help any animal.") },
        { name: LL('打电话问问宰通怎么样了', 'Phone Uncle Saber about Zaytoun'), why: LL('复查改到明天，今天先问问', 'The visit moves to tomorrow; ask today'), cost: 1 },
        { name: LL('给村里的驴子修蹄', 'Trim hooves for the village donkeys'), why: LL('好多驴子需要修', 'Many donkeys need a trim'), cost: 2 },
        { name: LL('去村里的学校讲怎样照顾驴子', 'A talk at the village school about caring for donkeys'), why: LL('老师邀请了我们', 'The teacher invited us'), cost: 1 },
        { name: LL('给农场的山羊驱虫', 'Deworm the goats at a farm'), why: LL('这个月该做了', 'Due this month'), cost: 2 },
      ] },
  ],
  outro: LL('急症第一，答应的事做到，热的时候大家都休息——这就是流动诊疗队队长安排一天的办法。', "Emergencies first, promises kept, and everyone rests in the heat: that's how a mobile clinic leader plans the day."),
});

export const courses = [
  { name: LL('温柔的体检', 'Gentle Check-up'), tag: LL('诊室', 'Consulting Room'), run: vtCheck,
    rank: LL('兽医助理', 'Vet Assistant'), quiz: { q: LL('一只小猫在检查台上很紧张。你先做什么？', 'A kitten is nervous on the exam table. What do you do first?'), opts: [LL('动作放慢、声音放轻，让它闻闻你的手', 'Move slowly, speak softly and let her sniff your hand'), LL('把它高高举起来看肚子', 'Lift her up high to look at her tummy'), LL('拍拍手让它注意你', 'Clap your hands so she pays attention')], a: 0, why: LL('动物害怕的时候，慢一点、轻一点，它才会放心让你检查。', "When an animal is scared, slow and gentle helps it feel safe enough to be checked.") },
    learn: LL('动物不会说哪里疼，所以兽医要靠眼睛、耳朵和双手找线索。先听主人说，再温柔地打招呼，然后从鼻子到尾巴按顺序检查：眼睛、耳朵、牙齿、心跳和呼吸、肚子、皮毛、腿和爪子或蹄子，再量体温、称体重。健康的样子要认得，不对劲的地方才找得出来。', "Animals can't tell us where it hurts, so vets look for clues with their eyes, ears and hands. First listen to the owner, then say a gentle hello, and check in order from nose to tail: eyes, ears, teeth, heart and breathing, tummy, skin and coat, legs and paws or hooves, then temperature and weight. Know what healthy looks like, and you can spot what isn't right."),
    task: LL('给 4 位小病人做体检，点出每一位身上有问题的地方。', 'Give 4 patients a check-up and tap the signs of a problem on each one.'),
    recap: LL('先听主人说 → 温柔地打招呼 → 从鼻子到尾巴按顺序检查 → 找出不对劲的地方。', 'Listen to the owner → a gentle hello → check from nose to tail → spot what is not right.') },
  { name: LL('谁先看病？', 'Who Goes First?'), tag: LL('接待 · 候诊区', 'Reception & Waiting'), run: vtTriage,
    rank: LL('分诊护士', 'Triage Nurse'), quiz: { q: LL('下面哪位病人应该最先看？', 'Which patient should the vet see first?'), opts: [LL('刚吃了一块巧克力的狗', 'A dog that has just eaten a bar of chocolate'), LL('来打疫苗的健康小狗', 'A healthy puppy here for a vaccine'), LL('来剪指甲的狗', 'A dog here for a nail clip')], a: 0, why: LL('巧克力对狗有毒，越早治疗越好。另外两位很健康，可以排队等一等。', 'Chocolate is poisonous to dogs, so the sooner the better. The other two are healthy and can wait their turn.') },
    learn: LL('候诊室里来的病人很多，可不是先来就先看。护士会快速看一遍每位病人，按危险程度分成三种：急症要马上看；生病但不危险的，今天尽快看；健康的、提前约好的，可以按顺序等。这叫“分诊”，能让最危险的动物最先得到帮助。', "When the waiting room is full, it isn't first come, first served. A nurse quickly checks every patient and sorts them by how much danger they are in: emergencies are seen right now; animals that are ill but not in danger are seen soon, today; healthy animals with planned visits wait their turn. This is called triage, and it makes sure the animals in most danger get help first."),
    task: LL('看看 9 位病人的情况：马上看、尽快看，还是可以等？', 'Read about 9 patients: see now, see soon, or can wait?'),
    recap: LL('有危险的马上看，生病不危险的尽快看，健康的按顺序等。', 'In danger: see now. Ill but not in danger: see soon. Healthy: wait your turn.') },
  { name: LL('先称体重，再算药量', 'Weigh, Then Work It Out'), tag: LL('药房', 'Pharmacy'), run: vtDose,
    rank: LL('初级兽医', 'Junior Vet'), quiz: { q: LL('兽医给动物用药前，为什么要先称体重？', 'Why do vets weigh an animal before giving medicine?'), opts: [LL('药量要按体重来定', 'The right amount depends on its weight'), LL('看看它要不要减肥', 'To see if it needs to go on a diet'), LL('因为秤很好玩', 'Because scales are fun')], a: 0, why: LL('同一种药，大狗和小猫用的量差得很远。按体重算，才不会给多或给少。', "A big dog and a little kitten need very different amounts of the same medicine. Working it out by weight means not too much and not too little.") },
    learn: LL('很多药是按体重给的：动物越重，用的药越多。所以兽医要先称准体重。称不了的时候也有办法：把宠物包和小猫一起称，再减去空宠物包；或者护士抱着小狗一起称，再减去护士的体重。算好以后，还要再核对一遍。这一课的药都是假装的，数字是编出来练习的；真正的药量永远由兽医决定，千万不要自己给动物吃人的药。', "Many medicines are given by weight: the heavier the animal, the more it needs. So vets weigh it carefully first. If an animal won't sit on the scale, there are tricks: weigh the kitten in her carrier, then take away the empty carrier; or the nurse holds the puppy on the scale, then takes away her own weight. Then the sum is checked again. In this lesson the medicines are pretend and the numbers are made up for practice. A vet always decides real doses, and you must never give an animal people's medicine."),
    task: LL('给 4 位病人称体重，再用练习药卡算出给多少。', 'Weigh 4 patients, then use the practice card to work out how much to give.'),
    recap: LL('称体重 → 减掉别的东西 → 按药卡算 → 请兽医再核对。', 'Weigh → take away anything else on the scale → work it out from the card → the vet checks it again.') },
  { name: LL('流动诊疗车的一天', 'Mobile Clinic Day'), tag: LL('流动诊疗车库', 'Mobile Clinic Bay'), run: vtRound,
    rank: LL('流动诊疗队队长', 'Mobile Clinic Leader'), quiz: { q: LL('夏天下午一点，村子里非常热。驴子应该做什么？', "It's 1 pm on a hot summer day in the village. What should the donkeys be doing?"), opts: [LL('在阴凉处喝水休息', 'Resting in the shade with water'), LL('拉最重的货', 'Pulling the heaviest loads'), LL('跑步比赛', 'Running races')], a: 0, why: LL('最热的时候干重活，动物和人都可能中暑。要在阴凉处喝水休息。', 'Hard work in the hottest hours can give animals and people heatstroke. Rest in the shade and drink water.') },
    learn: LL('很多村子离医院很远，农民没法把水牛、骆驼带进城，所以流动诊疗车开到村子里去。队长要安排好一天：先装好水、遮阳布和装疫苗的冷藏箱；答应村民的疫苗要打；治疗过的动物要复查；中午最热的时候，人和动物都在阴凉处休息。如果突然来了急症，就要马上改计划。', "Many villages are far from the hospital, and farmers can't bring a water buffalo or a camel into town, so the mobile clinic drives out to them. The leader plans the day: load water, shade cloths and the cool box of vaccines; give the vaccines promised to the village; check animals that were treated before; and rest in the shade, people and animals, in the hottest part of the day. If an emergency call comes in, the plan changes straight away."),
    task: LL('排两份流动诊疗车的计划：必须做的不能漏，时间也不能超。', "Plan two days for the mobile clinic: leave out no must, and don't go over the time."),
    recap: LL('急症第一，再做答应的事和复查，热的时候要休息，然后挑最有用的事。', 'Emergencies first, then promises and follow-ups, rest in the heat, then the most useful of the rest.') },
];
