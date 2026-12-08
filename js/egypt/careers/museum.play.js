// 大埃及博物馆 · 文物修复师 / Grand Egyptian Museum · Conservator: the building, the mentor's look and the four lessons.
// The museum is laid out along the journey of an ancient object, round the gallery in the middle: ① it arrives from a
// dig or another museum and is unpacked → ② it rests in the climate-controlled store → ③ it is photographed and its
// records written → ④ scientists look inside it → ⑤ pottery and stone are cleaned and mended → ⑥ wood, linen and
// papyrus are treated → ⑦ a safe mount is made for it → ⑧ and it goes on display. Visitors come in through the
// Grand Hall, where a giant statue of Ramesses II greets them.
import * as THREE from '../../three.js';
import { soft } from '../../toon.js';
import { box, cyl, sph, sign, glowMat, canvasTex } from '../../builds.js';
import { LL } from '../../i18n.js';
import { H, shade, artBits, seatPerson } from '../../rooms.js';
import { orderDrill, judgeDrill, pickDrill, spotDrill, shuffle } from '../../games.js';

const TEAL = '#2a8c84';
// a flat canvas drawing as a material (posters, screens, a papyrus lying on a table)
const drawMat = (w, h, draw, glow = 0) => {
  const t = canvasTex(Math.round(w), Math.round(h), draw);
  return soft({ map: t, roughness: 0.6, ...(glow ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow } : {}) });
};
// little picture-signs in the style of hieroglyphs (an eye, a bird, water, a reed, an ankh, bread), drawn in a row
function glyphs(x, x0, y0, size, n, color, seed = 0) {
  x.save(); x.strokeStyle = color; x.fillStyle = color; x.lineWidth = Math.max(2, size * 0.08); x.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const cx = x0 + i * size * 1.25 + size / 2, cy = y0 + size / 2, k = (i + seed) % 6, s = size / 2;
    x.beginPath();
    if (k === 0) { x.ellipse(cx, cy, s * 0.8, s * 0.38, 0, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, s * 0.22, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - s * 0.2, cy + s * 0.38); x.lineTo(cx - s * 0.35, cy + s * 0.9); x.stroke(); }
    else if (k === 1) { x.ellipse(cx, cy + s * 0.1, s * 0.55, s * 0.32, -0.3, 0, 7); x.fill(); x.beginPath(); x.arc(cx + s * 0.5, cy - s * 0.35, s * 0.2, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - s * 0.1, cy + s * 0.4); x.lineTo(cx - s * 0.2, cy + s * 0.95); x.moveTo(cx + s * 0.15, cy + s * 0.4); x.lineTo(cx + s * 0.1, cy + s * 0.95); x.stroke(); }
    else if (k === 2) { for (let r = 0; r < 3; r++) { x.beginPath(); for (let j = 0; j <= 6; j++) x.lineTo(cx - s * 0.9 + j * s * 0.3, cy - s * 0.5 + r * s * 0.5 + (j % 2 ? -s * 0.14 : s * 0.14)); x.stroke(); } }
    else if (k === 3) { x.moveTo(cx, cy + s * 0.95); x.quadraticCurveTo(cx - s * 0.1, cy, cx + s * 0.15, cy - s * 0.95); x.stroke(); x.beginPath(); x.ellipse(cx + s * 0.25, cy - s * 0.45, s * 0.14, s * 0.42, 0.3, 0, 7); x.fill(); }
    else if (k === 4) { x.ellipse(cx, cy - s * 0.5, s * 0.25, s * 0.38, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx - s * 0.6, cy - s * 0.05); x.lineTo(cx + s * 0.6, cy - s * 0.05); x.moveTo(cx, cy - s * 0.1); x.lineTo(cx, cy + s * 0.95); x.stroke(); }
    else { x.arc(cx, cy + s * 0.5, s * 0.6, Math.PI, 0); x.fill(); }
  }
  x.restore();
}

export const layout = {
  size: [44, 34], door: 0, wall: '#efe7d8', outer: 'plain', accent: TEAL,
  rooms: [
    [LL('大厅', 'Grand Hall'), -10, 7, 10, 17, 'stone', '#e6dccb'], [LL('文物到达区', 'Arrivals Bay'), 10, 7, 22, 17, 'stone', '#c3c6c8'], [LL('展托工坊', 'Mount Workshop'), -22, 7, -10, 17, 'wood', '#d6b48c'],
    [LL('有机文物修复室', 'Organic Lab'), -22, -4, -10, 7, 'tile', '#e6eaea'], [LL('展厅', 'Gallery'), -10, -4, 10, 7, 'stone', '#7a6a5c'], [LL('恒温恒湿库房', 'Climate-Controlled Store'), 10, -4, 22, 7, 'grid', '#ccc7bd'],
    [LL('陶器与石器修复室', 'Pottery & Stone Lab'), -22, -17, -10, -4, 'tile', '#e3e6e2'], [LL('科学实验室', 'Science Lab'), -10, -17, 10, -4, 'terrazzo', '#dfe3e6'], [LL('摄影与档案室', 'Photo & Records Room'), 10, -17, 22, -4, 'tile', '#d9dcdf'],
  ],
  walls: [
    [-22, 7, 22, 7, -16, 0, 16], [-22, -4, 22, -4, -16, -5.5, 16],
    [-10, -17, -10, 17, -10.5, 1.5, 14], [10, -17, 10, 17, -10.5, 1.5, 14],
  ],
  glass: [[-10, 7, 10, 7]],
  props(K) {
    const A = artBits(K), tx = A.text, P = K.P;
    const step = (x, z, text, bg, ry = 0, y = 2.8) => K.board(x, y, z, { ry, w: 3.2, h: 0.5, text, bg, fg: '#ffffff' });
    const C = ['#5d6d7e', '#8a6a4a', '#3559b8', '#7a2f5e', '#b8693f', '#2a8c84', '#5aac5f', '#c0457a'];
    const NAMES = [LL('到达', 'Arrive'), LL('入库', 'Store'), LL('拍照', 'Photograph'), LL('检测', 'Test'), LL('修陶石', 'Pottery'), LL('修木布', 'Wood & Linen'), LL('做展托', 'Mount'), LL('展出', 'Display')];
    const D = {
      cons: { skin: 1, hair: 'long', hairColor: 0, outfit: '#d7e6f5', pants: '#3b4252', coat: '#ffffff', extra: 'glasses' },
      cons2: { skin: 3, hair: 'short', hairColor: 0, outfit: '#e9eef4', pants: '#3b4252', coat: '#ffffff' },
      cons3: { skin: 2, hair: 'none', head: 'tudung', hat: '#5d6d7e', outfit: '#e9eef4', pants: '#3b4252', coat: '#ffffff' },
      mover1: { skin: 3, hair: 'short', hairColor: 0, outfit: '#3b4a5f', pants: '#2b2f3a', vest: '#f2b632' },
      mover2: { skin: 2, hair: 'short', hairColor: 0, outfit: '#3b4a5f', pants: '#2b2f3a', vest: '#f2b632', head: 'cap', hat: '#3b4a5f' },
      desk: { skin: 2, hair: 'none', head: 'tudung', hat: '#ffffff', outfit: '#ffffff', pants: '#2b2f3a', jacket: TEAL },
      clerk: { skin: 1, hair: 'bun', hairColor: 0, outfit: '#f2e6d8', pants: '#4a3f55' },
      teacher: { skin: 2, hair: 'short', hairColor: 0, outfit: '#9fd4c9', pants: '#3a3f4b', hold: 'clipboard' },
      kids: [
        { skin: 2, hair: 'twin', hairColor: 0, outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 2, hair: 'none', head: 'tudung', hat: '#ffffff', outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 1, hair: 'spiky', hairColor: 0, outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
      ],
      fan: { skin: 0, hair: 'long', hairColor: '#c9a66b', outfit: '#5fb3a1', pants: '#3a3f4b', hold: 'camera' },
      dad: { skin: 3, hair: 'short', hairColor: 0, outfit: '#4d8ff0', pants: '#2b3445' },
      boy: { skin: 3, hair: 'spiky', hairColor: 0, outfit: '#f2b632', pants: '#2a4d8f', age: 'kid' },
      maker: { skin: 1, hair: 'short', hairColor: '#6e4027', outfit: '#3b4a5f', pants: '#2b2f3a', apron: '#8a6a4a' },
    };
    // shared materials, so the repeated glass, lights and clay bake into one mesh each
    const glassM = soft({ color: '#dff3fb', transparent: true, opacity: 0.22, roughness: 0.08, depthWrite: false });
    const lightM = glowMat('#fff1c4', 1.0), padM = soft({ color: '#f4f1ea', roughness: 0.95 });
    const clayM = soft({ color: '#a65a3a', side: THREE.DoubleSide }), marlM = soft({ color: '#d8c3a0', side: THREE.DoubleSide });
    const jarPts = [[0, 0], [0.09, 0], [0.15, 0.05], [0.2, 0.18], [0.21, 0.3], [0.17, 0.42], [0.1, 0.5], [0.085, 0.56], [0.11, 0.6]];
    const jarGeo = (s = 1, phi = Math.PI * 2) => new THREE.LatheGeometry(jarPts.map(([a, b]) => new THREE.Vector2(a * s, b * s)), 18, 0, phi);
    const flat = (g, w, d, x, y, z, draw, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), drawMat(w * 220, d * 220, draw)); m.rotation.set(-H, 0, ry); m.position.set(x, y, z); g.add(m); return m; };
    const card = (title, rows, bg = '#fffaf0', tc = '#1f5a55') => (x, w, h) => {
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      tx(x, title, w * 0.06, h * 0.2, h * 0.13, tc, 900);
      const gap = 0.7 / rows.length;
      rows.forEach((r, i) => { const [s, c] = Array.isArray(r) ? r : [r, '#2b2f3a']; tx(x, s, w * 0.06, h * (0.36 + gap * (i + 0.55)), h * Math.min(0.085, gap * 0.6), c, 700); });
    };

    // ---------- the models: statues, a painted coffin, cases, lab equipment ----------
    // a king carved in stone: the striped royal headcloth, a false beard, a broad collar; striding or seated on a throne
    function king(g, s, c, seated = false) {
      const m = new THREE.Group(); m.scale.setScalar(s); g.add(m);
      const dk = shade(c, 0.8), hip = seated ? 1.02 : 1.55;
      if (seated) {
        P(m, box(0.9, 1.0, 0.86), c, 0, 0.5, -0.12);
        P(m, box(0.92, 1.25, 0.12), dk, 0, 0.62, -0.5);
        P(m, box(0.66, 0.22, 0.62), c, 0, 0.96, 0.3);
        for (const sx of [-0.17, 0.17]) { P(m, box(0.24, 0.86, 0.26), c, sx, 0.43, 0.5); P(m, box(0.26, 0.1, 0.4), c, sx, 0.05, 0.6); }
        for (const sx of [-1, 1]) { P(m, box(0.18, 0.46, 0.22), c, sx * 0.47, hip + 0.42, 0.02); P(m, box(0.17, 0.15, 0.52), c, sx * 0.22, hip + 0.1, 0.3); }
      } else {
        P(m, box(0.44, 2.75, 0.26), dk, 0, 1.38, -0.32);
        P(m, box(0.26, 1.12, 0.34), c, -0.17, 0.56, 0.18); P(m, box(0.3, 0.1, 0.5), c, -0.17, 0.05, 0.3);
        P(m, box(0.26, 1.12, 0.34), c, 0.17, 0.56, -0.08); P(m, box(0.3, 0.1, 0.46), c, 0.17, 0.05, 0.02);
        P(m, box(0.8, 0.52, 0.5), c, 0, 1.3, 0.04);
        for (const sx of [-1, 1]) { P(m, box(0.2, 0.92, 0.24), c, sx * 0.5, hip + 0.32, 0); P(m, cyl(0.07, 0.07, 0.2, 8), dk, sx * 0.5, hip - 0.18, 0.04, { rx: H }); }
      }
      P(m, box(0.82, 0.07, 0.52), dk, 0, hip - 0.02, 0.04);
      P(m, box(0.8, 0.78, 0.42), c, 0, hip + 0.39, 0);
      P(m, cyl(0.31, 0.31, 0.05, 18), dk, 0, hip + 0.74, 0.04, { s: [1, 1, 0.75] });
      P(m, cyl(0.1, 0.1, 0.14, 10), c, 0, hip + 0.82, 0);
      P(m, box(0.58, 0.46, 0.38), dk, 0, hip + 1.07, -0.06);
      P(m, box(0.36, 0.42, 0.36), c, 0, hip + 1.02, 0.04);
      for (const sx of [-1, 1]) P(m, box(0.14, 0.44, 0.08), dk, sx * 0.25, hip + 0.74, 0.14);
      P(m, box(0.07, 0.17, 0.07), dk, 0, hip + 0.74, 0.2);
      P(m, new THREE.ConeGeometry(0.045, 0.14, 8), dk, 0, hip + 1.3, 0.2);
      return m;
    }
    // a painted wooden coffin lid, gold-yellow, a face, a broad collar in stripes and a column of writing
    function coffin(g, x, y, z, ry = 0, s = 1) {
      const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); g.add(m);
      P(m, box(0.5, 0.2, 1.45), '#d9a648', 0, 0.1, 0.12);
      P(m, sph(0.27, 14, 10), '#d9a648', 0, 0.1, -0.7, { s: [1, 0.75, 1.1] });
      P(m, box(0.22, 0.06, 0.2), '#e8b98f', 0, 0.21, -0.76);
      for (const sx of [-0.13, 0.13]) P(m, box(0.06, 0.02, 0.02), '#2b2f3a', sx * 0.5, 0.245, -0.8);
      for (let i = 0; i < 4; i++) P(m, box(0.04, 0.03, 0.34), i % 2 ? '#2b6cb0' : '#d9a648', -0.22 + i * 0.03, 0.17, -0.7);
      for (let i = 0; i < 4; i++) P(m, box(0.04, 0.03, 0.34), i % 2 ? '#2b6cb0' : '#d9a648', 0.13 + i * 0.03, 0.17, -0.7);
      ['#2b6cb0', '#c0392b', TEAL, '#2b6cb0', '#c0392b'].forEach((c, i) => P(m, box(0.5, 0.02, 0.055), c, 0, 0.205, -0.47 + i * 0.06));
      P(m, box(0.1, 0.012, 0.7), '#f4ead0', 0, 0.206, 0.4);
      for (let i = 0; i < 6; i++) P(m, box(0.05, 0.01, 0.05), '#2b2f3a', 0, 0.213, 0.1 + i * 0.11);
      P(m, box(0.42, 0.18, 0.22), '#d9a648', 0, 0.12, 0.92);
      return m;
    }
    // a museum case: a dark plinth with a linen deck, a glass hood, a little light; fill(g, y) puts the objects inside
    function vitrine(x, z, w, d, fill, ry = 0, label = '') {
      const g = K.at(x, z, ry);
      P(g, box(w, 0.9, d), '#3a2f2a', 0, 0.45, 0);
      P(g, box(w + 0.04, 0.04, d + 0.04), '#c9a66b', 0, 0.92, 0);
      P(g, box(w - 0.08, 0.03, d - 0.08), '#e9dcc0', 0, 0.955, 0);
      const gl = P(g, box(w, 0.8, d), glassM, 0, 1.37, 0); gl.castShadow = false;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, box(0.025, 0.8, 0.025), '#9aa3ad', sx * (w / 2 - 0.012), 1.37, sz * (d / 2 - 0.012));
      fill(g, 0.97);
      if (label) sign(g, label, Math.min(1.3, w - 0.1), 0.2, 0, 0.7, d / 2 + 0.012, { bg: '#e9dcc0', fg: '#3a2f2a' });
      K.solid(x, z, w, d, ry);
      return g;
    }
    function scope(g, x, y, z, ry = 0) {
      // a microscope: base, pillar, stage, the tube angled up to the eyepiece
      const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
      P(m, box(0.2, 0.04, 0.26), '#2b2f3a', 0, 0.02, 0);
      P(m, box(0.05, 0.34, 0.06), '#e9eef0', 0, 0.19, -0.09);
      P(m, box(0.15, 0.02, 0.15), '#2b2f3a', 0, 0.14, 0.02);
      P(m, cyl(0.035, 0.035, 0.22, 10), '#e9eef0', 0, 0.3, -0.02, { rx: 0.45 });
      P(m, cyl(0.022, 0.022, 0.1, 8), '#2b2f3a', 0, 0.43, -0.07, { rx: -0.7 });
      return m;
    }
    function magnifier(g, x, y, z) {
      // a magnifier lamp on its arm: a ring of light round a big lens
      P(g, cyl(0.1, 0.12, 0.05, 12), '#3b3f4a', x, y + 0.025, z);
      P(g, cyl(0.018, 0.018, 0.7, 6), '#3b3f4a', x, y + 0.35, z);
      P(g, cyl(0.018, 0.018, 0.6, 6), '#3b3f4a', x + 0.26, y + 0.7, z + 0.1, { rz: 1.2 });
      P(g, new THREE.TorusGeometry(0.15, 0.03, 8, 20), '#3b3f4a', x + 0.5, y + 0.6, z + 0.18, { rx: H });
      P(g, cyl(0.13, 0.13, 0.01, 18), lightM, x + 0.5, y + 0.6, z + 0.18);
    }
    function tripod(x, z, ry) {
      // a camera on a tripod, pointing along ry
      const g = K.at(x, z, ry);
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; P(g, cyl(0.015, 0.015, 1.45, 5), '#2b2f3a', Math.sin(a) * 0.2, 0.7, Math.cos(a) * 0.2, { rx: -Math.cos(a) * 0.28, rz: Math.sin(a) * 0.28 }); }
      P(g, box(0.12, 0.1, 0.12), '#2b2f3a', 0, 1.44, 0);
      P(g, box(0.22, 0.16, 0.14), '#3b3f4a', 0, 1.57, 0);
      P(g, cyl(0.055, 0.055, 0.16, 12), '#1e2a3a', 0, 1.57, 0.14, { rx: H });
      K.round(x, z, 0.32);
    }
    function softbox(x, z, ry) {
      // a photographer's soft light: a pole on three feet and a glowing white box
      const g = K.at(x, z, ry);
      P(g, cyl(0.02, 0.02, 1.7, 6), '#2b2f3a', 0, 0.85, 0);
      for (let k = 0; k < 3; k++) P(g, box(0.04, 0.03, 0.4), '#2b2f3a', 0, 0.03, 0, { ry: k * 2.094 });
      P(g, box(0.72, 0.56, 0.26), '#2b2f3a', 0, 1.78, 0);
      P(g, box(0.66, 0.5, 0.02), glowMat('#ffffff', 0.9), 0, 1.78, 0.14);
      K.round(x, z, 0.3);
    }
    function trapAt(x, z) { const g = K.at(x, z, 0.6); for (const s of [-1, 1]) P(g, box(0.16, 0.005, 0.1), '#f2d21b', 0, 0.05, s * 0.04, { rx: s * 0.9 }); }
    function standSign(x, z, text, bg, ry = 0) { const g = K.at(x, z, ry); P(g, cyl(0.03, 0.03, 1.5, 6), '#3b3f4a', 0, 0.75, 0); P(g, cyl(0.16, 0.16, 0.04, 10), '#3b3f4a', 0, 0.02, 0); P(g, box(1.5, 0.36, 0.03), bg, 0, 1.55, 0); sign(g, text, 1.4, 0.3, 0, 1.55, 0.02, { bg, fg: '#ffffff' }); sign(g, text, 1.4, 0.3, 0, 1.55, -0.02, { ry: Math.PI, bg, fg: '#ffffff' }); K.round(x, z, 0.16); }

    // ---------- the Grand Hall: Ramesses II, a school trip, the information desk ----------
    K.board(0, 2.75, 16.8, { ry: Math.PI, w: 5.4, h: 0.6, text: LL('大埃及博物馆 · 欢迎光临', 'Grand Egyptian Museum · Welcome'), bg: TEAL, fg: '#ffffff' });
    {
      const g = K.at(4.6, 11.2);
      P(g, box(2.2, 0.7, 2.2), '#d8cdb8', 0, 0.35, 0);
      P(g, box(2.3, 0.08, 2.3), '#b9ab90', 0, 0.71, 0);
      const s = king(g, 1.15, '#a65e4e'); s.position.y = 0.75;
      sign(g, LL('拉美西斯二世巨像 · 三千多年前', 'King Ramesses II · over 3,000 years old'), 1.9, 0.26, 0, 0.42, 1.112, { bg: '#f4ead0', fg: '#5a3b2b' });
      K.solid(4.6, 11.2, 2.2, 2.2);
      K.posts(3.0, 12.9, 6.2, 12.9, TEAL);
    }
    A.stander(2.0, 12.4, 2.3, D.teacher, { arms: 0.6, nod: -0.1 });
    [[3.1, 13.6, 2.9], [4.0, 14.0, 3.1], [5.1, 14.1, -3.0], [6.1, 13.8, -2.7]].forEach(([x, z, ry], i) => A.stander(x, z, ry, D.kids[i], { arms: i === 1 ? 0.9 : -0.3, nod: -0.35 }));
    K.counter(-8.4, 9.6, { ry: H, w: 2.6, d: 0.8, color: TEAL, top: '#f3efe8', band: '#d9a648' });
    K.monitor(K.at(-8.5, 9.0, H), 0, 1.12, 0, 'map', 0.34);
    A.stander(-9.4, 10.2, H, D.desk, { arms: -0.6 });
    K.board(-9.86, 2.4, 9.6, { ry: H, w: 2.6, h: 0.5, text: LL('问询处 · 语音导览', 'Information · Audio Guides'), bg: TEAL, fg: '#ffffff' });
    A.stander(-7.4, 9.0, -H, D.dad, { arms: -0.4 });
    A.stander(-7.3, 9.9, -H + 0.3, D.boy, { arms: -0.3, nod: -0.2 });
    { const g = K.bench(-5.6, 15.9, { w: 2.4, color: '#7a5a3c' }); seatPerson(g, -0.5, 0, D.fan, { arms: -0.7, nod: 0.3 }, 0.49, -0.25); }
    A.poster(-4.6, 7.85, 0, 3.8, 1.6, (x, w, h) => {
      x.fillStyle = '#fbf7f0'; x.fillRect(0, 0, w, h);
      tx(x, LL('一件文物的旅程', "An Object's Journey"), w / 2, h * 0.16, h * 0.12, '#1f5a55', 900, 'center');
      tx(x, LL('从古墓里出土，到走进展厅，要经过多少双手？', 'From the ground to the gallery: how many hands look after it?'), w / 2, h * 0.27, h * 0.06, '#5d6d7e', 700, 'center');
      const cw = w / 8;
      NAMES.forEach((s, i) => {
        const cx = cw * (i + 0.5), cy = h * 0.47;
        x.fillStyle = C[i]; x.beginPath(); x.arc(cx, cy, h * 0.09, 0, 7); x.fill();
        tx(x, String(i + 1), cx, cy + h * 0.035, h * 0.1, '#ffffff', 900, 'center');
        tx(x, s, cx, h * 0.67, h * 0.07, '#1f5a55', 700, 'center', cw * 0.94);
        if (i < 7) { x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(cx + cw * 0.36, cy - h * 0.03); x.lineTo(cx + cw * 0.36 + h * 0.045, cy); x.lineTo(cx + cw * 0.36, cy + h * 0.03); x.fill(); }
      });
      x.fillStyle = '#e3f1ef'; x.fillRect(w * 0.04, h * 0.76, w * 0.92, h * 0.16);
      tx(x, LL('修复师的规矩：先看清楚，少做一点，做的每一步都能撤回、都有记录', "Conservators' rules: look first, do as little as needed, keep it reversible, record it all"), w / 2, h * 0.87, h * 0.06, '#1f5a55', 700, 'center');
    });
    K.plant(-9.3, 16.3); K.plant(9.3, 16.3); K.plant(9.3, 7.8);

    // ---------- ① the arrivals bay: crates come in from digs and other museums, and are opened with care ----------
    step(19.6, 7.14, LL('① 文物到达 · 开箱检查', '① Objects Arrive · Unpack & Check'), C[0]);
    K.board(21.86, 1.6, 12.6, { ry: -H, w: 4.4, h: 3.0, draw: (x, w, h) => {
      x.fillStyle = '#b9c0c8'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#9aa3ad'; for (let i = 0; i < 18; i++) x.fillRect(0, i * h / 18, w, 3);
      x.fillStyle = '#f2b632'; x.fillRect(0, h - 14, w, 14);
      tx(x, LL('卸货门', 'Loading Door'), w / 2, h * 0.2, h * 0.1, '#3b3f4a', 900, 'center');
    } });
    A.crate(19.6, 15.6, 2.0, 1.4, 1.0, 0, LL('此面向上 ↑', 'This Way Up ↑'));
    A.crate(21.0, 9.0, 1.0, 1.0, 1.0, 0, LL('小心轻放', 'Fragile'));
    A.stander(18.2, 14.5, 0.5, D.mover1, { arms: -0.9, nod: 0.1 });
    A.stander(21.1, 14.5, -0.5, D.mover2, { arms: -0.9, nod: 0.1 });
    { // a pallet jack with a crate on it
      const g = K.at(20.4, 12.6, -H); P(g, box(1.0, 0.1, 1.2), '#e2483d', 0, 0.1, 0); P(g, box(0.08, 1.0, 0.08), '#e2483d', 0, 0.55, -0.7, { rx: 0.3 }); P(g, box(0.3, 0.05, 0.05), '#2b2f3a', 0, 1.0, -0.85);
      P(g, box(0.9, 0.7, 0.9), '#c9a66b', 0, 0.5, 0.05); K.solid(20.4, 12.6, 1.4, 1.2);
    }
    // the unpacking table: an opened crate lined with foam, a small stone head resting in it, gloves and the report
    K.table(15.0, 10.2, { w: 2.6, d: 1.3, h: 0.86, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
      P(g, box(1.2, 0.36, 0.9), '#c9a66b', -0.5, h + 0.18, 0);
      P(g, box(1.06, 0.06, 0.76), padM, -0.5, h + 0.33, 0);
      const hd = new THREE.Group(); hd.position.set(-0.5, h + 0.36, 0); hd.rotation.z = H; g.add(hd);
      P(hd, box(0.2, 0.24, 0.22), '#bcb3a4', 0, 0.12, 0); P(hd, box(0.3, 0.26, 0.24), '#a89f90', 0, 0.14, -0.04);
      P(g, box(1.3, 0.5, 0.05), '#c9a66b', -0.5, h + 0.42, -0.62, { rx: 0.5 });
      for (const dz of [-0.2, 0.05]) P(g, box(0.12, 0.03, 0.2), '#ffffff', 0.55, h + 0.015, dz, { ry: 0.3 });
      P(g, box(0.3, 0.02, 0.4), '#fbfaf6', 0.9, h + 0.01, 0.1);
    } });
    K.board(12.2, 2.2, 7.14, { w: 2.8, h: 0.5, text: LL('戴手套 · 先检查 · 再登记', 'Gloves On · Check · Then Log'), bg: '#8a6a4a', fg: '#ffffff' });

    // ---------- ② the store: steady air, rows of shelves, every box numbered; new arrivals wait in quarantine ----------
    step(19.6, 6.86, LL('② 入库保存 · 恒温恒湿', '② Into the Store · Steady Climate'), C[1], Math.PI);
    for (const z of [4.6, 1.4, -1.8]) K.shelf(21.45, z, { w: 2.6, ry: -H, fill: 'boxes', color: '#9aa3ad' });
    K.shelf(18.4, 2.4, { w: 3.6, ry: -H, fill: 'boxes', color: '#9aa3ad' });
    K.shelf(18.9, 2.4, { w: 3.6, ry: H, fill: 'boxes', color: '#9aa3ad' });
    A.crate(19.0, -2.6, 1.6, 0.6, 1.0, 0, '');
    K.board(10.14, 1.7, 5.2, { ry: H, w: 2.4, h: 1.3, glow: 0.4, draw: (x, w, h) => {
      x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h);
      tx(x, LL('库房温湿度', 'Store Climate'), w * 0.06, h * 0.22, h * 0.13, '#ffe9b0', 900);
      tx(x, LL('温度  20°C', 'Temp  20°C'), w * 0.06, h * 0.5, h * 0.15, '#ffffff', 900); tx(x, LL('湿度  50%', 'Humidity  50%'), w * 0.06, h * 0.75, h * 0.15, '#ffffff', 900);
      tx(x, LL('稳定 ✓', 'Steady ✓'), w * 0.94, h * 0.62, h * 0.15, '#5fd38d', 900, 'right');
      tx(x, LL('灯光：只在有人时打开', 'Lights: on only when people are here'), w * 0.06, h * 0.93, h * 0.07, '#9fb3c8', 700);
    } });
    K.machine(10.9, -2.6, { w: 1.0, h: 1.3, d: 0.7, ry: H, color: '#e9eef0', panel: '#4d8ff0' });
    sign(K.at(11.27, -2.6, H), LL('除湿机', 'Dehumidifier'), 0.6, 0.16, 0, 1.05, 0.01, { bg: '#e9eef0', fg: '#3b4252' });
    // the quarantine square: new crates wrapped in plastic until they're checked for insects
    for (const [x0, z0, x1, z1] of [[11.6, -3.6, 14.0, -3.6], [11.6, -1.2, 14.0, -1.2], [11.6, -3.6, 11.6, -1.2], [14.0, -3.6, 14.0, -1.2]]) { const m = P(K.at((x0 + x1) / 2, (z0 + z1) / 2), box(Math.abs(x1 - x0) + 0.1, 0.01, Math.abs(z1 - z0) + 0.1), '#f2b632', 0, 0.012, 0); m.castShadow = false; }
    { const g = A.crate(12.8, -2.5, 1.3, 0.8, 1.0, 0, ''); const w = P(g, box(1.36, 0.86, 1.06), glassM, 0, 0.43, 0); w.castShadow = false; }
    standSign(13.4, -0.6, LL('隔离区 · 先查虫子', 'Quarantine · Insect Check'), '#c0392b');
    for (const [x, z] of [[10.5, 6.5], [21.0, 6.5], [10.5, -3.5], [16.8, -3.5]]) trapAt(x, z);

    // ---------- ③ photo and records: a grey backdrop, soft lights, before-and-after pictures, the archive ----------
    step(12.6, -4.14, LL('③ 拍照记录 · 修复前后', '③ Photograph & Record · Before and After'), C[2], Math.PI);
    { const g = K.at(21.0, -13.4); P(g, box(0.06, 2.4, 3.6), '#8d939a', 0.72, 1.2, 0); P(g, box(1.5, 0.02, 3.6), '#8d939a', 0, 0.012, 0); K.solid(21.72, -13.4, 0.1, 3.6); }
    K.table(20.2, -13.4, { r: 0.45, h: 0.8, color: '#5d6670', leg: '#3b3f4a', items: (g, h) => {
      P(g, cyl(0.3, 0.3, 0.04, 24), '#2b2f3a', 0, h + 0.05, 0);
      const j = P(g, jarGeo(0.85), marlM, 0, h + 0.07, 0); j.castShadow = true;
      for (let i = 0; i < 3; i++) P(g, cyl(0.17 - i * 0.012, 0.17 - i * 0.012, 0.02, 18), '#3b6fb0', 0, h + 0.2 + i * 0.07, 0);
      P(g, box(0.3, 0.02, 0.05), '#ffffff', 0, h + 0.075, 0.3);
      for (let i = 0; i < 3; i++) P(g, box(0.05, 0.022, 0.052), '#2b2f3a', -0.1 + i * 0.1, h + 0.076, 0.3);
    } });
    softbox(18.8, -15.4, 0.61); softbox(18.8, -11.4, 2.53);
    tripod(17.7, -13.4, H);
    K.board(20.0, 1.7, -4.14, { ry: Math.PI, w: 3.0, h: 1.4, draw: (x, w, h) => {
      x.fillStyle = '#2b2f3a'; x.fillRect(0, 0, w, h);
      for (const [px, lab, broken] of [[0.04, LL('修复前', 'Before'), 1], [0.52, LL('修复后', 'After'), 0]]) {
        x.fillStyle = '#8d939a'; x.fillRect(w * px, h * 0.08, w * 0.44, h * 0.72);
        x.fillStyle = '#d8c3a0'; x.beginPath(); x.ellipse(w * (px + 0.22), h * 0.47, w * 0.1, h * 0.26, 0, 0, 7); x.fill();
        x.fillStyle = '#3b6fb0'; x.fillRect(w * (px + 0.13), h * 0.4, w * 0.18, h * 0.04);
        if (broken) { x.strokeStyle = '#2b2f3a'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * (px + 0.16), h * 0.25); x.lineTo(w * (px + 0.22), h * 0.45); x.lineTo(w * (px + 0.18), h * 0.6); x.lineTo(w * (px + 0.27), h * 0.72); x.stroke(); }
        x.fillStyle = '#ffffff'; x.fillRect(w * (px + 0.03), h * 0.72, w * 0.12, h * 0.03);
        tx(x, lab, w * (px + 0.22), h * 0.93, h * 0.1, '#ffffff', 900, 'center');
      }
    } });
    A.worker(12.8, -16.3, 0, [[0, D.clerk, { arms: -1.1, nod: 0.12 }]], { w: 1.8, pc: 'roster', color: '#e9eef0' });
    K.shelf(15.6, -16.55, { w: 2.4, fill: 'files', color: '#c9ced6' });
    for (const z of [-5.0, -6.3]) K.cabinet(10.45, z, { w: 1.2, h: 1.3, ry: H, color: '#c9ced6' });
    K.board(10.14, 2.2, -14.6, { ry: H, w: 2.6, h: 0.5, text: LL('每件文物都有一份档案', 'Every Object Has a File'), bg: C[2], fg: '#ffffff' });

    // ---------- ④ the science lab: X-rays to see inside, microscopes, the lab plan (the supervisor's post) ----------
    step(3.2, -4.14, LL('④ 科学检测 · 看到里面', '④ Science · See Inside'), C[3], Math.PI);
    { // the scanner: a ring the coffin slides through on its bed, the pictures on the wall screen
      const g = K.at(5.8, -14.2);
      P(g, box(0.9, 0.5, 2.0), '#e9eef0', 1.8, 0.25, 0);
      P(g, new THREE.TorusGeometry(0.8, 0.3, 12, 28), '#f4f6f8', 1.8, 1.3, 0, { ry: H });
      P(g, new THREE.TorusGeometry(0.52, 0.025, 6, 28), glowMat('#7fd1ff', 0.9), 1.5, 1.3, 0, { ry: H });
      P(g, box(0.6, 0.86, 0.5), '#c9ced6', -0.8, 0.43, 0);
      P(g, box(3.4, 0.1, 0.62), '#e9eef0', 0.4, 0.9, 0);
      coffin(g, 0.2, 0.95, 0, H, 0.8);
      K.solid(6.0, -14.2, 4.6, 2.2);
    }
    K.screenOn(9.85, 1.7, -14.2, { ry: -H, name: 'xray', w: 2.2, h: 1.3 });
    K.board(9.86, 2.75, -14.2, { ry: -H, w: 2.6, h: 0.45, text: LL('X 光检查中 · 请勿进入', 'X-ray in Use · Keep Out'), bg: '#f2b632', fg: '#2b2f3a' });
    A.worker(-6.8, -16.4, 0, [[0, D.cons3, { arms: -0.9, nod: 0.45 }]], { w: 1.8, pc: false, color: '#e9eef0', items: g => {
      scope(g, -0.1, 0.79, -0.1);
      K.monitor(g, 0.55, 0.79, -0.2, 'detect', 0.42);
    } });
    K.shelf(-3.0, -16.55, { w: 2.4, fill: 'bottles', color: '#c9ced6' });
    { // the fume cupboard: a glass front that slides down, air pulled away up the duct
      const g = K.at(-9.4, -6.4, H);
      P(g, box(1.4, 0.9, 0.8), '#e9eef0', 0, 0.45, 0);
      P(g, box(1.4, 1.2, 0.8), '#d9dde2', 0, 1.5, 0);
      const f = P(g, box(1.3, 0.7, 0.02), glassM, 0, 1.3, 0.41); f.castShadow = false;
      P(g, box(0.4, 1.2, 0.4), '#c9ced6', 0, 2.7, -0.1);
      K.solid(-9.4, -6.4, 1.4, 0.8, H);
    }
    K.table(-1.0, -10.4, { w: 2.8, d: 1.2, h: 0.86, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
      scope(g, -0.9, h, 0);
      P(g, box(0.5, 0.03, 0.36), '#3b3f4a', 0.1, h + 0.015, 0.05);
      P(g, box(0.48, 0.3, 0.02), '#2b2f3a', 0.1, h + 0.17, -0.13, { rx: -0.2 });
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.26), drawMat(176, 104, (x, w, hh) => {
        x.fillStyle = '#0d1a2b'; x.fillRect(0, 0, w, hh);
        x.fillStyle = '#2d6fd6'; x.fillRect(w * 0.1, hh * 0.2, w * 0.35, hh * 0.6);
        x.fillStyle = '#7fd1ff'; for (let i = 0; i < 9; i++) x.fillRect(w * (0.12 + (i % 3) * 0.1), hh * (0.25 + Math.floor(i / 3) * 0.18), w * 0.06, hh * 0.1);
        x.strokeStyle = '#5fd38d'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 10; i++) x.lineTo(w * (0.55 + i * 0.04), hh * (0.7 - Math.sin(i * 0.9) * 0.25)); x.stroke();
      }, 0.6));
      sc.position.set(0.1, h + 0.17, -0.115); sc.rotation.x = -0.2; g.add(sc);
      for (let i = 0; i < 6; i++) P(g, cyl(0.025, 0.025, 0.12, 8), ['#f2b632', '#3b6fb0', '#c0392b'][i % 3], 0.75 + (i % 3) * 0.08, h + 0.06, -0.1 + Math.floor(i / 3) * 0.12);
    } });
    K.board(1.8, 1.65, -16.86, { w: 4.2, h: 2.0, draw: (x, w, h) => {
      x.fillStyle = '#163a37'; x.fillRect(0, 0, w, h);
      tx(x, LL('修复室本周计划', 'This Week in the Lab'), w * 0.04, h * 0.14, h * 0.1, '#ffd27a', 900);
      const days = [LL('周一', 'Mon'), LL('周二', 'Tue'), LL('周三', 'Wed'), LL('周四', 'Thu'), LL('周五', 'Fri')];
      const cw = w * 0.92 / 5;
      days.forEach((d, i) => { x.fillStyle = i % 2 ? '#1f4a46' : '#245652'; x.fillRect(w * 0.04 + i * cw, h * 0.2, cw - 4, h * 0.62); tx(x, d, w * 0.04 + i * cw + cw / 2, h * 0.3, h * 0.07, '#ffffff', 900, 'center'); });
      [[0, 2, '#d9a648', LL('修陶罐', 'Mend jar')], [2, 1, '#c0392b', LL('查虫子', 'Insect check')], [0, 1, '#4d8ff0', LL('库房巡查', 'Store check'), 1], [3, 2, '#5aac5f', LL('写报告', 'Reports'), 1], [1, 2, '#9b6fe0', LL('做展托', 'Mounts'), 2]].forEach(([d0, n, c, s, row = 0]) => {
        const px = w * 0.04 + d0 * cw + 4, py = h * (0.38 + row * 0.14);
        x.fillStyle = c; x.fillRect(px, py, n * cw - 12, h * 0.11);
        tx(x, s, px + 6, py + h * 0.08, h * 0.06, '#ffffff', 700, 'left', n * cw - 20);
      });
      tx(x, LL('先排必须做的：答应好的、规定要查的、要记录的', 'Musts first: promises, required checks and records'), w / 2, h * 0.93, h * 0.06, '#c9e3df', 700, 'center');
    } });

    // ---------- ⑤ pottery and stone: a jar rebuilt in a sandbox, a carved stone cleaned bit by bit ----------
    step(-10.14, -6.2, LL('⑤ 修复陶器和石器', '⑤ Mend Pottery & Stone'), C[4], -H);
    K.table(-16.0, -12.0, { w: 2.4, d: 1.4, h: 0.86, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
      // the sandbox holds the jar upright while the glue sets; numbered pieces wait on foam
      P(g, box(0.8, 0.16, 0.8), '#8a6a4a', -0.5, h + 0.08, 0);
      P(g, box(0.72, 0.02, 0.72), '#e3cf9f', -0.5, h + 0.16, 0);
      P(g, jarGeo(1.1, Math.PI * 1.45), clayM, -0.5, h + 0.12, 0, { ry: 0.6 });
      P(g, box(1.0, 0.04, 0.9), padM, 0.55, h + 0.02, 0);
      const r = (i, a) => Math.sin(i * 12.9898 + a) * 0.5 + 0.5;
      for (let i = 0; i < 8; i++) {
        const px = 0.2 + (i % 4) * 0.22, pz = -0.25 + Math.floor(i / 4) * 0.42;
        P(g, box(0.13 + r(i, 1) * 0.06, 0.02, 0.09 + r(i, 2) * 0.05), clayM, px, h + 0.05, pz, { ry: r(i, 3) * 3 });
        P(g, box(0.06, 0.005, 0.04), '#ffffff', px + 0.04, h + 0.06, pz + 0.1);
      }
      magnifier(g, 0.9, h, -0.5);
    } });
    K.table(-18.3, -16.3, { w: 2.6, d: 0.8, h: 0.9, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
      // the cleaning bench: soft brushes, cotton swabs, a tiny vacuum, bottles of water and gentle solvents
      for (let i = 0; i < 5; i++) P(g, cyl(0.006, 0.006, 0.16, 4), '#ffffff', -0.9 + i * 0.05, h + 0.01, 0.1, { rx: H });
      for (let i = 0; i < 3; i++) P(g, cyl(0.012, 0.012, 0.2, 6), '#a87d55', -0.5 + i * 0.06, h + 0.015, 0.15, { rx: H });
      P(g, cyl(0.07, 0.07, 0.18, 10), '#cfe8ef', 0.1, h + 0.09, -0.1); P(g, cyl(0.06, 0.06, 0.16, 10), '#f4f1ea', 0.3, h + 0.08, -0.15);
      P(g, box(0.3, 0.16, 0.18), '#5d6d7e', 0.8, h + 0.08, -0.1); P(g, cyl(0.02, 0.02, 0.5, 6), '#3b3f4a', 0.6, h + 0.06, 0.1, { rz: H, ry: 0.5 });
    } });
    K.sink(-20.9, -16.4, { w: 1.1, mirror: false });
    A.worker(-12.8, -16.3, 0, [[0, D.cons2, { arms: -0.9, nod: 0.45 }]], { w: 1.6, pc: false, color: '#e9eef0', items: g => {
      // a carved stone slab lying on padding, half cleaned
      P(g, box(0.8, 0.02, 0.5), padM, 0, 0.8, -0.05);
      const st = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42), drawMat(210, 126, (x, w, hh) => {
        x.fillStyle = '#d8cdb8'; x.fillRect(0, 0, w, hh); glyphs(x, w * 0.08, hh * 0.15, hh * 0.3, 4, '#8a7a62');
        x.fillStyle = 'rgba(110,84,50,0.55)'; x.fillRect(0, 0, w / 2, hh);
      }));
      st.rotation.x = -H; st.position.set(0, 0.83, -0.05); g.add(st);
      for (let i = 0; i < 4; i++) P(g, cyl(0.006, 0.006, 0.14, 4), '#ffffff', 0.5 + i * 0.04, 0.8, 0.15, { rx: H });
    } });
    A.easel(-21.2, -8.0, H, 1.4, 1.0, (x, w, h) => {
      x.fillStyle = '#d8cdb8'; x.fillRect(0, 0, w, h);
      // a figure in profile carved in the stone, offering a lotus
      x.fillStyle = '#c4b79e'; x.beginPath(); x.arc(w * 0.3, h * 0.28, h * 0.09, 0, 7); x.fill();
      x.fillRect(w * 0.25, h * 0.36, w * 0.1, h * 0.36); x.fillRect(w * 0.33, h * 0.42, w * 0.18, h * 0.04);
      x.fillStyle = '#5b8fc9'; x.beginPath(); x.arc(w * 0.53, h * 0.42, h * 0.04, 0, 7); x.fill();
      glyphs(x, w * 0.6, h * 0.14, h * 0.16, 3, '#8a7a62', 2); glyphs(x, w * 0.6, h * 0.42, h * 0.16, 3, '#8a7a62', 4);
      x.fillStyle = 'rgba(110,84,50,0.55)'; x.fillRect(0, 0, w / 2, h * 0.8);
      x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, h * 0.8, w, h * 0.2);
      tx(x, LL('清洁前', 'Before'), w * 0.25, h * 0.94, h * 0.12, '#ffffff', 900, 'center'); tx(x, LL('清洁后', 'After'), w * 0.75, h * 0.94, h * 0.12, '#ffffff', 900, 'center');
    });
    K.shelf(-21.45, -12.6, { w: 2.4, ry: H, fill: 'boxes', color: '#c9ced6' });
    K.board(-21.86, 2.55, -12.6, { ry: H, w: 2.4, h: 0.5, text: LL('先在不显眼的地方试一试', 'Test a Hidden Spot First'), bg: C[4], fg: '#ffffff' });

    // ---------- ⑥ the organic lab: a painted coffin, a painted chest, papyrus between glass, linen on a new backing ----------
    step(-20.2, 6.86, LL('⑥ 修复木器、麻布和纸莎草', '⑥ Wood, Linen & Papyrus'), C[5], Math.PI);
    K.table(-20.0, 2.0, { w: 1.4, d: 2.6, h: 0.86, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
      P(g, box(1.2, 0.04, 2.3), padM, 0, h + 0.02, 0);
      coffin(g, 0, h + 0.04, 0, 0, 1);
      // a microscope on a long arm, swung over the coffin's face
      P(g, cyl(0.03, 0.03, 1.2, 8), '#e9eef0', 0.62, h + 0.6, -0.9);
      P(g, box(0.7, 0.05, 0.05), '#e9eef0', 0.3, h + 1.2, -0.9);
      P(g, cyl(0.05, 0.04, 0.24, 10), '#2b2f3a', 0, h + 1.06, -0.9);
    } });
    K.table(-20.4, -2.2, { ry: H, w: 1.6, d: 1.1, h: 0.86, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
      // the painted chest from Lesson 1, waiting for its check-up
      P(g, box(1.3, 0.03, 0.9), padM, 0, h + 0.015, 0);
      P(g, box(0.9, 0.5, 0.55), '#a8743f', 0, h + 0.28, 0);
      P(g, box(0.96, 0.1, 0.6), '#9a6a3a', 0, h + 0.58, 0);
      for (const s of [-1, 1]) {
        const f = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.38), drawMat(240, 114, (x, w, hh) => {
          x.fillStyle = '#f1e4c4'; x.fillRect(0, 0, w, hh);
          ['#2b6cb0', '#c0392b', TEAL, '#e0b040'].forEach((c, i) => { for (let k = i; k < 16; k += 4) { x.fillStyle = c; x.fillRect(k * w / 16, 0, w / 16, hh * 0.12); } });
          glyphs(x, w * 0.06, hh * 0.22, hh * 0.24, 5, '#22427a', 1);
          for (let k = 0; k < 3; k++) { x.fillStyle = '#2b6cb0'; x.beginPath(); x.moveTo(w * (0.15 + k * 0.12), hh * 0.92); x.lineTo(w * (0.1 + k * 0.12), hh * 0.62); x.lineTo(w * (0.2 + k * 0.12), hh * 0.62); x.fill(); }
        }));
        f.position.set(0, h + 0.28, s * 0.278); if (s < 0) f.rotation.y = Math.PI; g.add(f);
      }
    } });
    K.table(-12.2, 5.0, { w: 2.2, d: 1.1, h: 0.86, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
      // a papyrus flattened between two sheets of glass
      flat(g, 1.6, 0.6, 0, h + 0.035, 0, (x, w, hh) => {
        x.fillStyle = '#e3cf9f'; x.fillRect(0, 0, w, hh);
        x.strokeStyle = 'rgba(150,120,70,0.35)'; x.lineWidth = 1; for (let i = 0; i < 30; i++) { x.beginPath(); x.moveTo(0, i * hh / 30); x.lineTo(w, i * hh / 30); x.stroke(); }
        for (let c = 0; c < 6; c++) glyphs(x, w * (0.05 + c * 0.16), hh * 0.15, hh * 0.18, 1, '#2b2f3a', c);
        x.fillStyle = '#c0392b'; x.fillRect(w * 0.05, hh * 0.5, w * 0.12, hh * 0.05);
        for (let c = 0; c < 12; c++) glyphs(x, w * (0.05 + (c % 6) * 0.16), hh * (0.6 + Math.floor(c / 6) * 0.2), hh * 0.14, 1, '#2b2f3a', c + 2);
      });
      const gg = P(g, box(1.7, 0.03, 0.7), glassM, 0, h + 0.05, 0); gg.castShadow = false;
      for (let i = 0; i < 3; i++) P(g, box(0.06, 0.03, 0.06), '#2b2f3a', 0.95, h + 0.02, -0.2 + i * 0.2);
    } });
    { // the humidity chamber: a clear box where a rolled papyrus slowly softens before it is opened
      const g = K.at(-12.2, -2.4);
      P(g, box(1.6, 0.8, 0.9), '#c9ced6', 0, 0.4, 0);
      const c = P(g, box(1.4, 0.6, 0.8), glassM, 0, 1.1, 0); c.castShadow = false;
      P(g, cyl(0.06, 0.06, 0.6, 12), '#d9c08c', 0, 0.9, 0, { rz: H });
      P(g, box(0.3, 0.18, 0.02), '#16233a', 0.45, 0.6, 0.46);
      sign(g, LL('湿度  65%', 'RH  65%'), 0.26, 0.12, 0.45, 0.6, 0.472, { bg: '#16233a', fg: '#5fd38d' });
      K.solid(-12.2, -2.4, 1.6, 0.9);
    }
    { // a linen tunic stitched onto a new backing cloth, a fine needle and thread
      const g = K.at(-20.0, 5.6); P(g, box(1.8, 0.86, 0.9), '#e9eef0', 0, 0.43, 0); P(g, box(1.6, 0.02, 0.7), '#c9b89a', 0, 0.87, 0); P(g, box(1.1, 0.012, 0.56), '#f4ead0', 0, 0.886, 0); for (let i = 0; i < 6; i++) P(g, box(1.0, 0.004, 0.01), '#d9c08c', 0, 0.894, -0.24 + i * 0.1); P(g, cyl(0.004, 0.004, 0.2, 4), '#b9c0c8', 0.6, 0.9, 0.1, { rz: H }); K.solid(-20.0, 5.6, 1.8, 0.9); }

    // ---------- ⑦ the mount workshop: brass bent to fit, padded where it touches, painted to disappear ----------
    step(-20.2, 7.14, LL('⑦ 做展托 · 稳稳托住', '⑦ Make a Mount · Hold It Safely'), C[6]);
    K.table(-21.3, 12.0, { w: 1.0, d: 3.0, h: 0.9, color: '#a87d55', leg: '#6b5a48', items: (g, h) => {
      P(g, box(0.3, 0.16, 0.2), '#5d6d7e', 0.2, h + 0.08, -1.1);
      for (let i = 0; i < 6; i++) P(g, cyl(0.008, 0.008, 0.9, 5), '#d9b46a', -0.1 + i * 0.05, h + 0.01, 0.2, { rx: H });
      P(g, cyl(0.06, 0.06, 0.12, 10), '#f2b632', 0.2, h + 0.06, 0.9); P(g, cyl(0.06, 0.06, 0.12, 10), '#a65e4e', 0.05, h + 0.06, 1.05);
    } });
    K.board(-21.86, 1.9, 12.0, { ry: H, w: 3.0, h: 1.2, draw: (x, w, h) => {
      x.fillStyle = '#d9c09c'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#b89a74'; for (let i = 1; i < 12; i++) for (let j = 1; j < 6; j++) x.fillRect(i * w / 12 - 2, j * h / 6 - 2, 4, 4);
      x.strokeStyle = '#3b3f4a'; x.lineWidth = 8;
      [[0.1, 0.2, 0.1, 0.75], [0.2, 0.2, 0.24, 0.7], [0.34, 0.25, 0.34, 0.8], [0.62, 0.2, 0.62, 0.6], [0.72, 0.2, 0.8, 0.55]].forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(w * a, h * b); x.lineTo(w * c, h * d); x.stroke(); });
      x.strokeStyle = '#d9b46a'; x.lineWidth = 6; x.beginPath(); x.arc(w * 0.48, h * 0.5, h * 0.2, 0, 7); x.stroke();
      x.strokeStyle = '#e2483d'; x.beginPath(); x.moveTo(w * 0.88, h * 0.2); x.lineTo(w * 0.88, h * 0.8); x.stroke();
    } });
    K.shelf(-21.45, 8.6, { w: 1.8, ry: H, fill: 'bottles', color: '#a87d55' });
    K.table(-15.6, 12.4, { w: 2.4, d: 1.2, h: 0.86, color: '#d6b48c', leg: '#6b5a48', items: (g, h) => {
      // a small statue held by its new brass mount, the claws padded with soft tubing
      P(g, box(0.4, 0.06, 0.4), '#3a2f2a', -0.4, h + 0.03, 0);
      P(g, cyl(0.015, 0.015, 0.5, 6), '#d9b46a', -0.4, h + 0.3, -0.12);
      for (const s of [-1, 1]) P(g, box(0.16, 0.02, 0.02), '#d9b46a', -0.4 + s * 0.08, h + 0.36, -0.06);
      const s = king(g, 0.22, '#2f6f8f'); s.position.set(-0.4, h + 0.06, 0);
      P(g, cyl(0.04, 0.04, 0.7, 8), '#d9b46a', 0.5, h + 0.04, 0.2, { rz: H });
      P(g, box(0.3, 0.02, 0.4), '#fbfaf6', 0.6, h + 0.01, -0.2);
    } });
    K.machine(-12.0, 16.2, { w: 1.2, h: 1.1, d: 0.8, color: '#d9dde2', panel: '#f2b632' });
    { // the earthquake-safe base: a heavy plinth on a base that lets the ground shake underneath it
      const g = K.at(-12.4, 9.0);
      P(g, box(1.0, 0.16, 1.0), '#5d6d7e', 0, 0.08, 0);
      for (const sx of [-0.3, 0.3]) for (const sz of [-0.3, 0.3]) P(g, sph(0.07, 8, 6), '#b9c0c8', sx, 0.2, sz);
      P(g, box(0.9, 0.8, 0.9), '#fbfaf6', 0, 0.66, 0);
      const s = king(g, 0.32, '#3b3a3f'); s.position.y = 1.06;
      sign(g, LL('防震底座', 'Earthquake-Safe Base'), 0.8, 0.16, 0, 0.5, 0.455, { bg: '#fbfaf6', fg: '#3b4252' });
      K.solid(-12.4, 9.0, 1.0, 1.0);
    }
    A.stander(-20.3, 12.6, -H, D.maker, { arms: -0.9, nod: 0.3 });

    // ---------- ⑧ the gallery: a seated king, cases of jewellery, amulets, a papyrus and a model boat ----------
    step(9.86, 5.2, LL('⑧ 走进展厅 · 和观众见面', '⑧ On Display · Meet the Visitors'), C[7], -H);
    {
      const g = K.at(0, -2.4);
      P(g, box(1.6, 0.5, 1.5), '#d8cdb8', 0, 0.25, 0);
      const s = king(g, 1.0, '#3b3a3f', true); s.position.y = 0.5;
      sign(g, LL('国王坐像 · 黑色花岗岩', 'Seated King · Black Granite'), 1.4, 0.22, 0, 0.27, 0.752, { bg: '#f4ead0', fg: '#3a2f2a' });
      K.solid(0, -2.4, 1.6, 1.5);
    }
    vitrine(-6.5, 4.6, 1.4, 0.9, (g, y) => {
      // a broad collar of faience beads in rows, and a few amulets
      ['#2b6cb0', '#d9a648', TEAL, '#c0392b', '#2b6cb0'].forEach((c, i) => P(g, new THREE.TorusGeometry(0.12 + i * 0.045, 0.02, 6, 20, Math.PI), c, -0.2, y + 0.02, -0.1, { rx: -H }));
      for (let i = 0; i < 4; i++) P(g, box(0.06, 0.04, 0.1), ['#3fb6a8', '#d9a648'][i % 2], 0.25 + (i % 2) * 0.16, y + 0.02, -0.15 + Math.floor(i / 2) * 0.2);
    }, 0, LL('宽项圈和护身符', 'Broad Collar & Amulets'));
    vitrine(6.5, 4.6, 1.4, 0.9, (g, y) => {
      for (let i = 0; i < 6; i++) P(g, sph(0.06, 10, 8), i % 3 ? '#2f6fb0' : '#3fb6a8', -0.45 + (i % 3) * 0.3, y + 0.03, -0.15 + Math.floor(i / 3) * 0.25, { s: [1, 0.5, 1.35] });
    }, 0, LL('圣甲虫', 'Scarab Beetles'));
    vitrine(-7.0, -1.2, 1.8, 0.9, (g, y) => {
      flat(g, 1.5, 0.5, 0, y + 0.01, 0, (x, w, hh) => {
        x.fillStyle = '#e3cf9f'; x.fillRect(0, 0, w, hh);
        x.fillStyle = '#c0392b'; x.fillRect(w * 0.06, hh * 0.1, w * 0.88, hh * 0.04);
        for (let c = 0; c < 4; c++) { x.fillStyle = ['#2b6cb0', '#5aac5f', '#d9a648', '#c0392b'][c]; x.fillRect(w * (0.08 + c * 0.1), hh * 0.25, w * 0.06, hh * 0.45); }
        for (let c = 0; c < 8; c++) glyphs(x, w * (0.5 + (c % 4) * 0.11), hh * (0.22 + Math.floor(c / 4) * 0.32), hh * 0.18, 1, '#2b2f3a', c);
      });
    }, 0, LL('纸莎草书卷 · 灯光调暗', 'Papyrus Scroll · Dim Light'));
    vitrine(6.5, -1.2, 1.6, 0.9, (g, y) => {
      // a painted wooden model boat with its little rowers
      P(g, box(0.9, 0.08, 0.2), '#c9a66b', 0, y + 0.07, 0);
      for (const s of [-1, 1]) P(g, box(0.14, 0.12, 0.16), '#c9a66b', s * 0.48, y + 0.1, 0, { rz: s * 0.5 });
      P(g, box(0.2, 0.12, 0.14), '#f4ead0', -0.05, y + 0.17, 0);
      for (let i = 0; i < 4; i++) { P(g, box(0.035, 0.1, 0.035), '#8a5a33', -0.3 + i * 0.12, y + 0.16, 0.06); P(g, sph(0.025, 6, 4), '#2b2f3a', -0.3 + i * 0.12, y + 0.23, 0.06); }
    }, 0, LL('木船模型', 'Wooden Model Boat'));
    for (const [x, z, art] of [[-9.86, 4.6, 0], [-9.86, -1.6, 3], [9.86, -1.6, 5]]) K.board(x, 1.7, z, { ry: x < 0 ? H : -H, w: 2.6, h: 1.4, draw: (c, w, h) => {
      c.fillStyle = '#3a2f2a'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#d9a648'; c.fillRect(0, h * 0.08, w, 4); c.fillRect(0, h * 0.92 - 4, w, 4);
      glyphs(c, w * 0.06, h * 0.18, h * 0.22, 6, '#e9dcc0', art); glyphs(c, w * 0.06, h * 0.55, h * 0.22, 6, '#e9dcc0', art + 3);
    } });

  },
  spots: {
    start: [0, 15.4, Math.PI],
    mentor: [-2.4, 13.0, 0.5],
    staff: {
      registrar: [17.4, 10.2, -H], objects: [-13.6, -12.0, -H], textile: [-18.4, 2.0, -H], scientist: [-1.0, -8.8, Math.PI],
      photo: [17.2, -12.0, 2.2], mount: [-15.6, 14.0, Math.PI], store: [12.8, 3.6, -1.0], guide: [-4.2, 3.2, -0.9],
    },
    guests: { student: [1.8, 9.4], visitor: [4.0, 1.6], reporter: [14.4, 13.6] },
    knows: { gem: [-5.6, 11.6, 0.3], climate: [13.4, 1.0, -H], light: [3.4, -2.8, -0.4], science: [3.0, -6.6, -0.3] },
    posts: [[-18.8, -2.2, -H], [-16.0, -10.2, Math.PI], [11.6, 5.2, -H], [1.8, -15.0, Math.PI]],
  },
};

export const mentorLook = { coat: '#ffffff', outfit: TEAL, pants: '#34405e', hold: 'brush' };

// ===================== the four lessons =====================

// Lesson 1: a condition check. Find the five problems on a painted wooden chest before anyone treats it.
function msCheck(root, done) {
  const hs = (k, label, body) => `<g class="hs" data-k="${k}" tabindex="0" role="button" aria-label="${label}">${body}</g>`;
  const band = Array.from({ length: 16 }, (_, i) => `<rect x="${106 + i * 16.75}" y="132" width="16.75" height="10" fill="${['#2b6cb0', '#c0392b', '#2a8c84', '#e0b040'][i % 4]}"/>`).join('');
  const svg = `<svg viewBox="0 0 480 300" role="img" aria-label="${LL('一只彩绘木箱', 'A painted wooden chest')}">
    <rect width="480" height="300" fill="#eef1f2"/><rect y="236" width="480" height="64" fill="#cfd6db"/><rect y="232" width="480" height="8" fill="#f4f1ea"/>
    <rect x="104" y="226" width="22" height="12" fill="#8a5a33"/><rect x="354" y="226" width="22" height="12" fill="#8a5a33"/>
    <rect x="92" y="118" width="296" height="110" rx="4" fill="#a8743f"/>
    <rect x="106" y="132" width="268" height="86" fill="#f1e4c4"/>${band}
    <path d="M80 120L400 120L392 90L88 90Z" fill="#9a6a3a"/><rect x="92" y="96" width="296" height="12" fill="#f1e4c4"/>
    <path d="M92 102h296" stroke="#2b6cb0" stroke-width="3" stroke-dasharray="10 8"/>
    ${hs('hiero', LL('一排象形文字', 'A row of hieroglyphs'), '<g fill="#22427a" stroke="#22427a" stroke-width="2.5" stroke-linecap="round"><ellipse cx="130" cy="160" rx="11" ry="6" fill="none"/><circle cx="130" cy="160" r="3"/><path d="M127 166l-3 7"/><ellipse cx="160" cy="161" rx="9" ry="6"/><circle cx="168" cy="153" r="3.5"/><path d="M157 167l-1 7M162 167l-1 7" fill="none"/><path d="M184 152l5 4 5-4 5 4 5-4 5 4M184 160l5 4 5-4 5 4 5-4 5 4" fill="none"/><ellipse cx="226" cy="152" rx="4" ry="6" fill="none"/><path d="M218 159h16M226 159v14" fill="none"/></g>')}
    ${hs('lotus', LL('彩绘的莲花', 'Painted lotus flowers'), '<g><path d="M132 212v-16M162 212v-16M192 212v-16" stroke="#3d7a4a" stroke-width="3"/><path d="M122 196l10-16 10 16z" fill="#2b6cb0"/><path d="M152 196l10-16 10 16z" fill="#2b6cb0"/><path d="M182 196l10-16 10 16z" fill="#2b6cb0"/><path d="M127 196l5-10 5 10z" fill="#e0b040"/><path d="M157 196l5-10 5 10z" fill="#e0b040"/><path d="M187 196l5-10 5 10z" fill="#e0b040"/></g>')}
    ${hs('knob', LL('盖子上的小圆钮', 'The knob on the lid'), '<g><rect x="236" y="104" width="8" height="10" fill="#7a4a2a"/><ellipse cx="240" cy="104" rx="11" ry="6" fill="#8a5a33" stroke="#5a3a1a" stroke-width="2"/></g>')}
    ${hs('number', LL('箱子侧面的小字', 'Small writing on the side'), `<g><rect x="94" y="219" width="58" height="9" fill="transparent"/><text x="97" y="226.5" font-size="8" font-weight="700" fill="#1d1d1d">${LL('编号 4271', 'No. 4271')}</text></g>`)}
    ${hs('crack', LL('盖子右边', 'The right side of the lid'), '<g><rect x="296" y="90" width="90" height="30" fill="transparent"/><path d="M300 94l12 8-6 6 14 4-4 6M320 112l18-4 10 8 14-6 12 6" stroke="#3a2210" stroke-width="3" fill="none" stroke-linejoin="round"/></g>')}
    ${hs('tape', LL('盖子左边', 'The left side of the lid'), '<g><path d="M104 94l52 10-3 12-52-10z" fill="#e8cf6a" opacity=".9"/><path d="M104 94l-6 -6 4 14z" fill="#d9bd55"/><path d="M110 100l40 8M112 106l38 7" stroke="#c4a84a" stroke-width="1.5"/></g>')}
    ${hs('flake', LL('箱子右边的彩绘', 'The paint on the right of the chest'), '<g><rect x="286" y="174" width="70" height="40" fill="#b98a55"/><path d="M290 176l14 2 2 10-14 1zM312 186l16-2 3 12-15 3zM334 178l16 3-1 11-15-1zM296 200l14-2 3 10-14 3zM322 202l18 1-2 9-16-1z" fill="#f1e4c4" stroke="#7a5a3a" stroke-width="1.5"/><path d="M304 178l4-6M328 184l4-7M350 181l5-5M310 200l4-6" stroke="#7a5a3a" stroke-width="1.5"/></g>')}
    ${hs('salt', LL('箱子底部', 'The bottom of the chest'), '<g fill="#ffffff" stroke="#d9dfe3" stroke-width="1"><circle cx="206" cy="222" r="5"/><circle cx="214" cy="218" r="4"/><circle cx="222" cy="223" r="6"/><circle cx="232" cy="219" r="4"/><circle cx="240" cy="224" r="5"/><circle cx="249" cy="220" r="4"/><circle cx="257" cy="223" r="5"/><circle cx="218" cy="228" r="3"/><circle cx="236" cy="229" r="3"/><circle cx="252" cy="229" r="3"/></g>')}
    ${hs('holes', LL('右边的箱脚', 'The right leg'), '<g><rect x="350" y="186" width="56" height="64" fill="transparent"/><g fill="#2b1a0c"><circle cx="380" cy="196" r="2.2"/><circle cx="383" cy="206" r="2"/><circle cx="378" cy="214" r="2.4"/><circle cx="361" cy="230" r="1.8"/><circle cx="368" cy="233" r="2"/></g><path d="M374 248q12-12 24 0z" fill="#d9b98a"/></g>')}
  </svg>`;
  return spotDrill(root, done, {
    head: LL('文物体检 · 彩绘木箱', 'Condition check · Painted chest'), sub: LL('点出要写进状况报告的问题', 'Tap the problems that go in the condition report'), count: 5, svg,
    intro: LL('这只木箱刚送到修复室。先别动手，仔细看：它哪里受了伤？', "This chest has just come to the lab. Don't touch it yet. Look closely: where is it damaged?"),
    outro: LL('五个问题都写进了状况报告，再拍好照片，修复师就知道先做什么了。', "All five problems are in the condition report. Add the photos, and the conservators know what to do first."),
    bad: {
      crack: LL('盖子上有一道裂缝：量一量有多长，拍下照片，以后就能看出它有没有变长。', 'A crack runs across the lid. Measure it and take a photo, so you can tell later if it grows.'),
      tape: LL('以前修补时贴的旧胶带，已经发黄了。它的胶会弄脏木头、扯掉颜料，要请修复师小心地去掉。', 'Old sticky tape from a repair long ago. It has turned yellow, and its glue can stain the wood and pull off paint, so a conservator will remove it carefully.'),
      flake: LL('颜料正一片片翘起来，一碰就会掉。动其他地方之前，要先用特别的胶把它们轻轻粘回去。', 'The paint is lifting in flakes and could fall off at a touch. Before anything else, it must be gently fixed down with a special glue.'),
      salt: LL('白色的小结晶：是从木头里冒出来的盐。盐会越长越多，把颜料顶掉，要小心地清除。', 'White fluffy crystals: salt coming out of the wood. Salt grows and pushes paint off, so it must be removed with care.'),
      holes: LL('小圆洞，还有一小堆粉末：有虫子在蛀木头！要查清楚虫子还在不在，并把木箱和别的文物隔开。', 'Tiny round holes and a little heap of powder: insects have been eating the wood! Check whether they are still there, and keep the chest away from other objects.'),
    },
    fine: {
      hiero: LL('这是古埃及的象形文字，写的是木箱主人的名字，本来就有。', "These are hieroglyphs, the writing of ancient Egypt. They give the owner's name, and they're meant to be there."),
      lotus: LL('这是彩绘的莲花，是古埃及人最喜欢的花纹，颜色还很好。', 'Painted lotus flowers, a favourite pattern in ancient Egypt. The colours are still good.'),
      knob: LL('盖子上的圆钮是用来系绳子、把盖子绑紧的，好好的。', 'The knob was for tying the lid shut with string. It is fine.'),
      number: LL('这是博物馆的编号，写得又小又整齐，以后也能去掉，本来就该有。', "That's the museum number, written small and neat so it can be removed later. It's meant to be there."),
    },
  });
}

// Lesson 2: mend a broken jar, in the right order.
const msJar = (root, done) => orderDrill(root, done, {
  head: LL('拼好一只破陶罐', 'Mend a broken jar'), sub: LL('按正确的顺序排好 6 个步骤', 'Put the 6 steps in the right order'),
  intro: LL('这只陶罐很久以前就碎成了好多片。修复它的第一步是什么？', 'This jar broke into pieces long ago. What is the first step to mend it?'),
  outro: LL('陶罐又站起来了，每一步也都记了下来，留给以后的修复师。', 'The jar stands again, and every step is written down for the conservators who come after you.'),
  steps: [
    { text: LL('给每一块碎片拍照、编号', 'Photograph the pieces and number each one'),
      tip: LL('对了！先记下碎片送来时的样子。', 'Right! First record how the pieces arrived.'),
      clue: LL('动手之前，先记录：碎片送来时是什么样子？', 'Before you change anything, make a record: how did the pieces arrive?') },
    { text: LL('用软毛刷轻轻清理碎片的断口', 'Gently clean the broken edges with a soft brush'),
      tip: LL('对了！断口干净，才能拼得严丝合缝。', 'Right! Clean edges fit together snugly.'),
      clue: LL('断口上有泥土，碎片拼不严。拼之前要做什么？', "Dirt on the edges stops the pieces fitting. What do you do before fitting them?") },
    { text: LL('不用胶水，先像拼图一样试着拼一遍', 'Dry-fit the pieces like a jigsaw, with no glue'),
      tip: LL('对了！先试拼，才知道每一片放在哪里。', 'Right! A dry fit shows where every piece goes.'),
      clue: LL('还不知道每片碎片该放哪里，就粘胶水，很容易粘错。', "If you glue before you know where each piece goes, it's easy to get it wrong.") },
    { text: LL('从底部开始，用以后能溶掉的胶一片片粘好，放在沙盘里扶稳', 'Glue piece by piece from the base, with a glue that can be undone, held steady in a sandbox'),
      tip: LL('对了！沙盘扶着陶罐，胶慢慢变干。', 'Right! The sandbox holds the jar while the glue sets.'),
      clue: LL('位置都试好了，现在可以粘了吗？', 'Every piece has its place now. Is it time for the glue?') },
    { text: LL('用颜色相近、但走近能看出来的材料补上缺口', 'Fill the gaps with a material close in colour, but easy to spot up close'),
      tip: LL('对了！补上的部分不冒充原物。', "Right! The new filling doesn't pretend to be ancient."),
      clue: LL('罐子粘好了，可还有几个缺口。下一步呢？', 'The jar is glued, but there are still a few gaps. What next?') },
    { text: LL('再拍照，写好修复报告', 'Photograph it again and write the treatment report'),
      clue: LL('修好了还不算完：做了什么，要留下记录。', "Mended isn't finished: what you did must be recorded.") },
  ],
});

// Lesson 3: preventive conservation. Read the light and humidity for each object: safe, or what's wrong?
function msClimate(root, done) {
  const lux = n => LL(`灯光 ${n} 勒克斯`, `Light ${n} lux`), rh = n => LL(`湿度 ${n}%`, `Humidity ${n}%`);
  const dimNeed = LL('怕光：灯光要暗，约 50 勒克斯', 'Fragile colours: keep the light dim, about 50 lux');
  const ITEMS = shuffle([
    { obj: LL('纸莎草书卷', 'Papyrus scroll'), where: LL('展厅里的暗柜', 'A dim gallery case'), need: dimNeed, read: [50, 50], a: 'ok', why: LL('灯光暗、湿度稳：纸莎草在这里很安全。', 'Dim light and steady air: the papyrus is safe here.') },
    { obj: LL('麻布长衫', 'Linen tunic'), where: LL('阳光照进来的窗边', 'By a sunny window'), need: dimNeed, read: [600, 50], a: 'bright', why: LL('阳光会让麻布褪色、变脆。要离开窗边，换到暗一点的地方。', 'Sunlight fades linen and makes it brittle. Move it away from the window, somewhere dim.') },
    { obj: LL('青铜猫像', 'Bronze cat statue'), where: LL('库房的柜子里', 'A cupboard in the store'), need: LL('金属：空气要干燥，湿度低于 40%', 'Metal: dry air, humidity below 40%'), read: [100, 65], a: 'damp', why: LL('空气太潮，青铜会长出绿色的锈斑。金属喜欢干燥的空气。', 'Damp air makes bronze grow green spots of corrosion. Metals like dry air.') },
    { obj: LL('彩绘木棺', 'Painted wooden coffin'), where: LL('暖气旁边', 'Next to a heater'), need: LL('木头：湿度要稳定，约 50%', 'Wood: steady humidity, about 50%'), read: [50, 25], a: 'dry', why: LL('空气太干，木头会收缩、开裂，彩绘也会一片片掉下来。', 'In very dry air, wood shrinks and cracks, and the paint can flake off.') },
    { obj: LL('花岗岩雕像', 'Granite statue'), where: LL('明亮的大厅', 'The bright Grand Hall'), need: LL('石头：不怕光', 'Stone: not harmed by light'), read: [400, 50], a: 'ok', why: LL('石头不怕光，可以照得亮亮的，让大家看清楚。', "Stone isn't harmed by light, so it can be lit brightly for everyone to see.") },
    { obj: LL('皮革凉鞋', 'Leather sandals'), where: LL('地下室的一个箱子', 'A box in the basement'), need: LL('皮革：湿度要稳定，约 50%', 'Leather: steady humidity, about 50%'), read: [0, 75], a: 'damp', why: LL('太潮了，皮革上会长霉。这里要除湿。', 'Too damp: mould will grow on the leather. The air here needs drying.') },
    { obj: LL('彩绘纸莎草', 'Painted papyrus'), where: LL('射灯正下方', 'Right under a spotlight'), need: dimNeed, read: [300, 50], a: 'bright', why: LL('射灯太亮，纸莎草上的颜色会慢慢褪掉，再也回不来。', "The spotlight is too bright. The papyrus's colours will slowly fade, and they never come back.") },
  ]);
  return judgeDrill(root, done, {
    head: (i, n) => LL(`环境检查 · 第 ${i + 1} / ${n} 件文物`, `Climate check · object ${i + 1} of ${n}`),
    sub: LL('看看读数：这件文物待得安全吗？', 'Check the readings: is this object safe?'),
    items: ITEMS, fine: 2,
    opts: [
      { id: 'ok', name: LL('安全', 'Safe'), sub: LL('保持现在这样', 'Leave it as it is'), color: '#2f9e5b' },
      { id: 'bright', name: LL('太亮', 'Too bright'), sub: LL('把灯调暗', 'Dim the light'), color: '#e9a21f' },
      { id: 'damp', name: LL('太潮', 'Too damp'), sub: LL('让空气干一点', 'Dry the air'), color: '#4d8ff0' },
      { id: 'dry', name: LL('太干', 'Too dry'), sub: LL('让空气湿一点', 'Add a little moisture'), color: '#c0457a' },
    ],
    card: o => `<div class="qa"><p class="qa-k">${o.where}</p><h4>${o.obj}</h4><dl><dt>${LL('需要', 'Needs')}</dt><dd>${o.need}</dd><dt>${LL('读数', 'Reading')}</dt><dd class="v">${lux(o.read[0])} · ${rh(o.read[1])}</dd></dl></div>`,
    answer: o => o.a,
    why: o => o.why,
    prompt: () => LL('对照它的需要，读数怎么样？', 'Compare the reading with what it needs. What do you find?'),
  });
}

// Supervisor course: plan the lab's week, then plan again when a pipe bursts in the store.
const msWeek = (root, done) => pickDrill(root, done, {
  unit: '天', qty: n => `${n} day${n === 1 ? '' : 's'}`, // i18n-ok: unit only builds the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('这周的修复室计划', "This week's lab plan"), sub: LL('2 位修复师 × 5 天 = 10 天的工作', '2 conservators × 5 days = 10 days of work'), cap: 10, slack: 1,
      tip: LL('先选必须做的：答应好的事、规定要做的检查、要写的记录。再用剩下的时间挑别的。', 'Pick the musts first: promises, checks the rules require, and records. Then fill the rest of the time.'),
      cards: [
        { name: LL('修好新展厅要的陶罐', 'Finish the jar for the new gallery'), why: LL('答应过：下周就开展', 'Promised: the gallery opens next week'), cost: 3, must: LL('展厅在等它，答应的事要做到。', 'The gallery is waiting for it, and a promise must be kept.') },
        { name: LL('检查新到的文物有没有虫子', 'Check new arrivals for insects'), why: LL('规定：进库房之前要查', 'Rule: before anything goes into the store'), cost: 1, must: LL('虫子一旦进了库房，会伤害成千上万件文物。', 'Once insects get into the store, they can harm thousands of objects.') },
        { name: LL('每周的库房温湿度和粘虫板检查', 'Weekly store check: climate and insect traps'), why: LL('规定：每周一次', 'Rule: every week'), cost: 1, must: LL('定期检查，小问题才不会变成大问题。', "Regular checks stop small problems growing into big ones.") },
        { name: LL('写修复报告、拍修复后的照片', 'Write reports and take "after" photos'), why: LL('每次修复都要记录', 'Every treatment is recorded'), cost: 2, must: LL('没有记录的修复，不算完成。', "A treatment with no record isn't finished.") },
        { name: LL('清洁一具大彩绘木棺', 'Clean a large painted coffin'), why: LL('大工程，不着急', 'A big job, not urgent'), cost: 4 },
        { name: LL('给新的护身符做展托', 'Make mounts for new amulets'), why: LL('下个月的展览要用', 'For a show next month'), cost: 2 },
        { name: LL('带学校的同学参观修复室', 'Show a school group round the lab'), why: LL('同学们来信想参观', 'The pupils wrote asking to visit'), cost: 1 },
        { name: LL('试用一种新的清洁凝胶', 'Try out a new cleaning gel'), why: LL('以后可能用得上', 'Might be useful later'), cost: 2 },
      ],
      done: LL('必须做的都排上了，剩下的时间也没有浪费。', 'All the musts are in, and the rest of the week is put to good use.') },
    { title: LL('周二晚上：库房的水管漏水了！', 'Tuesday night: a pipe leaks in the store!'), sub: LL('这周只剩 7 天的工作了', 'Only 7 days of work left this week'), cap: 7, slack: 1,
      tip: LL('出了意外，计划就要改。先救有危险的文物。', 'An emergency changes the plan. Objects in danger come first.'),
      cards: [
        { name: LL('搬出湿箱子，让文物慢慢阴干', 'Move out the wet boxes and dry the objects slowly'), why: LL('水还在往架子上滴', 'Water is still dripping onto the shelves'), cost: 2, must: LL('湿了的木头和纸莎草，几天就会发霉。', 'Wet wood and papyrus can go mouldy within days.') },
        { name: LL('检查漏水处附近的每件文物，拍照记录', 'Check and photograph every object near the leak'), why: LL('记下发生了什么', 'Record what happened'), cost: 1, must: LL('每件文物出了什么事，都要有记录。', 'There must be a record of what happened to each object.') },
        { name: LL('请人修好水管，装上漏水报警器', 'Get the pipe mended and fit a water alarm'), why: LL('别让它再发生', "So it can't happen again"), cost: 1, must: LL('不修好水管，同样的事还会再发生。', "If the pipe isn't fixed, the same leak can happen again.") },
        { name: LL('修好新展厅要的陶罐', 'Finish the jar for the new gallery'), why: LL('还是答应在下周开展', 'Still promised for next week'), cost: 2, must: LL('展厅还是下周开展，答应的事要做到。', 'The gallery still opens next week, and a promise must be kept.') },
        { name: LL('带学校的同学参观修复室', 'Show a school group round the lab'), why: LL('同学们来信想参观', 'The pupils wrote asking to visit'), cost: 1 },
        { name: LL('清洁一具大彩绘木棺', 'Clean a large painted coffin'), why: LL('大工程，不着急', 'A big job, not urgent'), cost: 4 },
        { name: LL('给新的护身符做展托', 'Make mounts for new amulets'), why: LL('下个月的展览要用', 'For a show next month'), cost: 2 },
      ] },
  ],
  outro: LL('文物安全第一，答应的事做到，每一步都有记录——这就是修复部主任排计划的办法。', "Objects' safety first, promises kept, everything recorded: that's how a head of conservation plans."),
});

export const courses = [
  { name: LL('文物体检', 'Condition Check'), tag: LL('有机文物修复室', 'Organic Lab'), run: msCheck,
    rank: LL('见习修复师', 'Conservation Trainee'), quiz: { q: LL('一只彩绘木箱刚送到修复室。第一件事做什么？', 'A painted chest has just arrived at the lab. What do you do first?'), opts: [LL('仔细看、拍照，写一份状况报告', 'Look closely, photograph it and write a condition report'), LL('放进温水里洗一洗', 'Wash it in warm water'), LL('把褪色的地方重新涂上颜色', 'Paint over the faded parts')], a: 0, why: LL('先看清楚、拍下照片、全部写下来，然后才决定要不要修、怎么修。', 'First look, take photos and write everything down. Only then decide whether and how to treat it.') },
    learn: LL('修复师动手之前，先要给文物做一次仔细的“体检”：用放大镜、显微镜看清楚它是用什么做的，有哪些裂缝、起翘、污渍和虫洞，全部写进状况报告，再拍下照片。这样，大家都知道文物修复前是什么样子。', "Before a conservator touches an object, they give it a careful check-up. With a magnifier or microscope they work out what it is made of and find every crack, flake, stain and insect hole. It all goes into a condition report, with photos, so everyone knows what the object was like before treatment."),
    task: LL('仔细看这只彩绘木箱，点出要写进状况报告的 5 个问题。', 'Look carefully at this painted chest and tap the 5 problems for the condition report.'),
    recap: LL('仔细看 → 拍照 → 写状况报告。先了解文物，再动手。', 'Look closely → photograph → write a condition report. Know the object before you touch it.') },
  { name: LL('拼好破陶罐', 'Mend a Broken Jar'), tag: LL('陶器与石器修复室', 'Pottery & Stone Lab'), run: msJar,
    rank: LL('器物修复师', 'Objects Conservator'), quiz: { q: LL('修古代陶罐时，修复师应该用哪种胶？', 'Which glue should a conservator use to mend an ancient jar?'), opts: [LL('以后能溶掉、能撤回的胶', 'A glue that can be dissolved and undone later'), LL('最强的胶，永远拆不开', 'The strongest glue, so it never comes apart'), LL('透明胶带', 'Sticky tape')], a: 0, why: LL('修复要“可逆”：以后也许会有更好的办法，碎片要能再拆开，而且不受伤。', 'Repairs should be reversible: one day there may be a better way, and the pieces must be able to come apart again without harm.') },
    learn: LL('陶器是埃及最常见的出土文物。碎成好几片的陶罐，要由器物修复师像拼立体拼图一样拼回去。规矩是：每一步都要记录；先试拼，再上胶；用以后能撤回的胶；补上的地方要让人走近看得出来，不冒充原物。', 'Pottery is one of the most common finds in Egypt. When a jar arrives in pieces, an objects conservator puts it back together like a 3D jigsaw. The rules: record every step, fit before you glue, use a glue that can be undone later, and make any new filling easy to spot up close, so it never pretends to be ancient.'),
    task: LL('把修复一只破陶罐的 6 个步骤排成正确的顺序。', 'Put the 6 steps for mending a broken jar in the right order.'),
    recap: LL('拍照编号 → 清理断口 → 试拼 → 用可逆的胶粘好 → 补缺口 → 写报告。', 'Photograph and number → clean the edges → dry-fit → glue (reversibly) → fill → write the report.') },
  { name: LL('守护环境', 'Safe Climate'), tag: LL('恒温恒湿库房', 'Climate-Controlled Store'), run: msClimate,
    rank: LL('预防性保护专员', 'Preventive Conservator'), quiz: { q: LL('一尊青铜像身上长出了绿色的斑点。它最可能需要什么？', 'A bronze statue is growing green spots. What does it most likely need?'), opts: [LL('更干燥的空气', 'Drier air'), LL('更亮的灯光', 'Brighter light'), LL('在水池里洗个澡', 'A wash in the sink')], a: 0, why: LL('潮湿的空气会让铜和青铜生锈。空气干燥一点，锈就长得慢。', 'Damp air makes copper and bronze corrode. Drier air slows it down.') },
    learn: LL('“预防性保护”就是在文物受伤之前，先把危险挡住。每种材料的需要不一样：纸莎草、麻布和彩绘怕强光；金属在潮湿的空气里会生锈；木头和皮革太干会开裂，太潮会发霉；石头和陶器不怕光。展柜和库房里的仪器会测量光的亮度（勒克斯）和空气的湿度（%）。', "Preventive conservation means stopping damage before it starts. Every material has its own needs: papyrus, linen and paint are harmed by bright light; metals corrode in damp air; wood and leather crack when the air is too dry and go mouldy when it's too damp; stone and pottery don't mind light. Sensors in cases and stores measure light (in lux) and humidity (how damp the air is, in %)."),
    task: LL('看看 7 件文物的读数：安全、太亮、太潮还是太干？', 'Check the readings for 7 objects: safe, too bright, too damp or too dry?'),
    recap: LL('怕光的：灯要暗。金属：空气要干。木头和皮革：湿度要稳，不太潮也不太干。石头和陶器：可以亮一些。', 'Fragile colours: dim light. Metal: dry air. Wood and leather: steady air, not too damp or too dry. Stone and pottery: brighter light is fine.') },
  { name: LL('修复室的一周', 'Lab Week'), tag: LL('修复室计划', 'Lab Planning'), run: msWeek,
    rank: LL('修复部主任', 'Head of Conservation'), quiz: { q: LL('库房里，水正滴到一架木制文物上。你先做什么？', 'Water is dripping onto a shelf of wooden objects in the store. What do you do first?'), opts: [LL('把文物搬到干燥安全的地方', 'Move the objects somewhere dry and safe'), LL('先把茶喝完', 'Finish your cup of tea first'), LL('用热风吹风机快速吹干', 'Dry them fast with a hot hairdryer')], a: 0, why: LL('先让文物离开危险，再让它们慢慢阴干：太快加热，木头会裂开。', 'Get the objects out of danger first, then let them dry slowly: fast heat can crack wood.') },
    learn: LL('修复部主任要安排整个修复室一周的工作。时间总是不够，所以要先排必须做的：答应好的事、规定要做的检查、要写的记录。遇到漏水这样的意外，先救有危险的文物，计划也要跟着改。', "The head of conservation plans the whole lab's week. There's never enough time, so the musts go first: promises, checks the rules require, and records. When something goes wrong, like a leak, objects in danger come first and the plan changes."),
    task: LL('排两份修复室的计划：必须做的不能漏，时间也不能超。', "Plan two lab weeks: leave out no must, and don't go over the time."),
    recap: LL('先救有危险的文物，再排规定和承诺，然后挑最有用的事。', 'Objects in danger first, then rules and promises, then the most useful of the rest.') },
];
