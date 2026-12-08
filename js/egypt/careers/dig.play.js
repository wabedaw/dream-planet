// 帝王谷 · 考古学家 / Valley of the Kings · Archaeologist: the dig site, the mentor's look and the four lessons.
// The valley floor between limestone cliffs: visitors come in at the site entrance. On the left is the dig house, where
// finds are washed, numbered, dated, drawn and photographed; behind it a royal tomb cut into the rock, its painted
// corridor and burial chamber being recorded. In the middle the excavation trench under its grid of strings, on the
// right the sieves and the spoil heap, and a big shade tent where the team drinks water, rests and plans the season.
import * as THREE from '../../three.js';
import { soft } from '../../toon.js';
import { box, cyl, sph, sign, glowMat, canvasTex, live } from '../../builds.js';
import { LL } from '../../i18n.js';
import { H, artBits, seatPerson } from '../../rooms.js';
import { orderDrill, judgeDrill, pickDrill, score, shake, peek, readTime, $, shuffle } from '../../games.js';
import { sfx } from '../../audio.js';

const OCHRE = '#c8742c';
const drawMat = (w, h, draw, glow = 0) => {
  const t = canvasTex(Math.round(w), Math.round(h), draw);
  return soft({ map: t, roughness: 0.8, ...(glow ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow } : {}) });
};
// tomb painting in the style of the royal tombs: a starry band on top, a yellow ground, figures and columns of signs
function tombArt(x, w, h, seed = 0) {
  const r = k => Math.abs(Math.sin(seed * 7.1 + k * 12.9898)) % 1;
  x.fillStyle = '#e9cf8e'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#1f3566'; x.fillRect(0, 0, w, h * 0.14);
  x.fillStyle = '#f2d24a'; for (let i = 0; i < w / 26; i++) { const cx = 13 + i * 26, cy = h * 0.07; x.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - H, rr = k % 2 ? 3 : 7; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); }
  x.fillStyle = '#b0452c'; x.fillRect(0, h * 0.14, w, 4); x.fillRect(0, h * 0.94, w, h * 0.06);
  const n = Math.max(2, Math.round(w / 150));
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * w / n, base = h * 0.92, s = h * 0.006;
    if ((i + seed) % 3 === 2) {
      // the sun's boat sailing through the night
      x.fillStyle = '#8a5a33'; x.beginPath(); x.moveTo(cx - 50 * s, base - 70 * s); x.quadraticCurveTo(cx, base - 30 * s, cx + 50 * s, base - 70 * s); x.lineTo(cx + 40 * s, base - 60 * s); x.quadraticCurveTo(cx, base - 42 * s, cx - 40 * s, base - 60 * s); x.fill();
      x.fillStyle = '#d4402c'; x.beginPath(); x.arc(cx, base - 90 * s, 14 * s, 0, 7); x.fill();
    } else {
      // a figure in profile, the skin painted red-brown, a white kilt, arms held out
      x.fillStyle = '#1d1d1d'; x.beginPath(); x.arc(cx, base - 118 * s, 10 * s, 0, 7); x.fill();
      x.fillStyle = '#a8553a'; x.beginPath(); x.arc(cx + 2 * s, base - 112 * s, 7 * s, 0, 7); x.fill();
      x.fillRect(cx - 7 * s, base - 104 * s, 14 * s, 36 * s);
      x.fillRect(cx + 4 * s, base - 98 * s, 26 * s, 5 * s);
      x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(cx - 9 * s, base - 68 * s); x.lineTo(cx + 9 * s, base - 68 * s); x.lineTo(cx + 13 * s, base - 40 * s); x.lineTo(cx - 11 * s, base - 40 * s); x.fill();
      x.fillStyle = '#a8553a'; x.fillRect(cx - 7 * s, base - 40 * s, 5 * s, 38 * s); x.fillRect(cx + 4 * s, base - 40 * s, 5 * s, 38 * s);
      x.fillStyle = '#2b6cb0'; x.fillRect(cx - 9 * s, base - 106 * s, 18 * s, 5 * s);
    }
    // columns of signs beside each scene
    x.strokeStyle = '#1d1d1d'; x.lineWidth = 1.5;
    for (let c = 0; c < 3; c++) {
      const px = cx + (40 + c * 14) * s * 1.2;
      x.beginPath(); x.moveTo(px - 6 * s, h * 0.2); x.lineTo(px - 6 * s, base - 4 * s); x.stroke();
      for (let k = 0; k < 6; k++) { x.fillStyle = r(c * 7 + k + i) > 0.5 ? '#2b6cb0' : '#1d1d1d'; const py = h * 0.24 + k * (base - h * 0.28) / 6; if (r(k + c + i * 3) > 0.4) { x.beginPath(); x.ellipse(px, py, 4 * s, 2.5 * s, 0, 0, 7); x.fill(); } else x.fillRect(px - 3 * s, py - 4 * s, 6 * s, 8 * s); }
    }
  }
}
// limestone cliffs: pale bands of rock, darker cracks and ledges
function cliffArt(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e9d8b4'); g.addColorStop(1, '#cdb48a');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const bands = ['#dcc59c', '#d2b98d', '#e4d1aa', '#c9ad7f'];
  for (let i = 0; i < 6; i++) { x.fillStyle = bands[i % 4]; x.beginPath(); x.moveTo(0, h * (0.12 + i * 0.15)); for (let k = 0; k <= 20; k++) x.lineTo(k * w / 20, h * (0.12 + i * 0.15) + Math.sin(k * 1.7 + i) * h * 0.02); x.lineTo(w, h * (0.2 + i * 0.15)); x.lineTo(0, h * (0.2 + i * 0.15)); x.fill(); }
  x.strokeStyle = 'rgba(110,80,45,0.45)'; x.lineWidth = 2;
  for (let i = 0; i < w / 40; i++) { const px = (i * 97.3) % w; x.beginPath(); x.moveTo(px, h * 0.1); x.lineTo(px + 8, h * 0.45); x.lineTo(px - 4, h * 0.8); x.stroke(); }
}

export const layout = {
  size: [44, 34], door: 0, wall: '#d9c7a3', outer: 'plain', accent: OCHRE,
  rooms: [
    [LL('发掘营地 · 文物整理室', 'Dig House · Finds Room'), -22, 1, -8, 9, 'tile', '#e6dcc8'], [LL('发掘营地 · 绘图摄影室', 'Dig House · Drawing Office'), -22, 9, -8, 17, 'wood', '#cdb08a'],
    [LL('工地入口', 'Site Entrance'), -8, 1, 7, 17, 'sand', '#e3cf9f'], [LL('遮阳帐篷', 'Shade Tent'), 7, 1, 22, 17, 'sand', '#dcc79a'],
    [LL('墓道', 'Tomb Corridor'), -22, -6, -8, 1, 'stone', '#a08e70'], [LL('墓室', 'Burial Chamber'), -22, -17, -8, -6, 'stone', '#8f7d62'],
    [LL('发掘区', 'Excavation Area'), -8, -17, 10, 1, 'sand', '#d9c08c'], [LL('过筛和土堆区', 'Sieving & Spoil'), 10, -17, 22, 1, 'sand', '#e0c897'],
  ],
  walls: [
    [-22, 9, -8, 9, -15], [-22, 1, -8, 1], [-8, 1, -8, 17, 5, 13],
    [-8, -17, -8, 1, -2.5], [-22, -6, -8, -6, -18],
  ],
  props(K) {
    const A = artBits(K), tx = A.text, P = K.P;
    const D = {
      digger1: { skin: 4, hair: 'none', head: 'turban', hat: '#f4f1ea', outfit: '#8a7a68', pants: '#8a7a68' },
      digger2: { skin: 3, hair: 'none', head: 'turban', hat: '#e9e2d0', outfit: '#6f8f5a', pants: '#8a7a68' },
      digger3: { skin: 3, hair: 'short', hairColor: 0, outfit: '#5d6d7e', pants: '#6b5a48', head: 'cap', hat: OCHRE },
      washer: { skin: 3, hair: 'none', head: 'tudung', hat: '#9b6fe0', outfit: '#f2efe6', pants: '#4a3f35' },
      reg: { skin: 1, hair: 'short', hairColor: '#6e4027', outfit: '#f2efe6', pants: '#4a3f35', extra: 'glasses' },
      drawer: { skin: 0, hair: 'bun', hairColor: '#c9a66b', outfit: '#9fd4c9', pants: '#4a3f35' },
      inspector: { skin: 2, hair: 'short', hairColor: '#a7a7a7', outfit: '#ffffff', pants: '#2b2f3a', jacket: '#3b4a5f', tie: '#c0392b' },
      tourGuide: { skin: 3, hair: 'short', hairColor: 0, outfit: '#f2efe6', pants: '#2b2f3a', head: 'sunhat', hat: '#e9d9b8', hold: 'book' },
      tourists: [
        { skin: 0, hair: 'long', hairColor: '#c9a66b', outfit: '#5fb3a1', pants: '#3a3f4b', head: 'sunhat', hat: '#ffffff', hold: 'camera' },
        { skin: 1, hair: 'short', hairColor: 0, outfit: '#e8694f', pants: '#2b3445', head: 'cap', hat: '#ffffff' },
        { skin: 4, hair: 'bun', hairColor: 0, outfit: '#f2b632', pants: '#3a3f4b', head: 'sunhat', hat: '#f2e3c4' },
      ],
      copyist: { skin: 2, hair: 'long', hairColor: 0, outfit: '#f6e3c3', pants: '#4a3f35', extra: 'glasses' },
    };
    const wallArt = (x, y, z, ry, w, h, draw, ppm = 40) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), drawMat(w * ppm, h * ppm, draw)); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; K.at(0, 0).add(m); return m; };
    const glassM = soft({ color: '#dff3fb', transparent: true, opacity: 0.22, roughness: 0.08, depthWrite: false });
    const lampM = glowMat('#ffe2a8', 1.1), basketM = soft({ color: '#2b2f3a', roughness: 0.9 });
    const sherdC = ['#a65a3a', '#c98a5a', '#d8c3a0', '#8a4a2a'];
    function boulder(x, z, s = 1) { const g = K.at(x, z); P(g, sph(0.6 * s, 10, 8), '#cdb48a', 0, 0.3 * s, 0, { s: [1.2, 0.7, 1] }); P(g, sph(0.4 * s, 8, 6), '#d9c39a', 0.4 * s, 0.2 * s, 0.3 * s); K.round(x, z, 0.62 * s); }
    function basket(g, x, z, full = true) { P(g, cyl(0.22, 0.17, 0.26, 12), basketM, x, 0.13, z); if (full) P(g, sph(0.2, 8, 6), '#d2b98d', x, 0.24, z, { s: [1, 0.4, 1] }); }
    function barrow(x, z, ry) {
      // a wheelbarrow with a load of soil
      const g = K.at(x, z, ry);
      P(g, box(0.62, 0.3, 0.9), '#3b6fb0', 0, 0.5, 0); P(g, sph(0.3, 8, 6), '#c9ad7f', 0, 0.66, 0, { s: [1, 0.4, 1.3] });
      P(g, cyl(0.18, 0.18, 0.08, 12), '#2b2f3a', 0, 0.18, 0.62, { rz: H });
      for (const s of [-1, 1]) { P(g, box(0.04, 0.04, 1.0), '#5d6d7e', s * 0.28, 0.42, -0.4); P(g, box(0.04, 0.34, 0.04), '#5d6d7e', s * 0.25, 0.2, -0.3); }
      K.round(x, z, 0.6);
    }
    function lampStand(x, z) { const g = K.at(x, z); P(g, cyl(0.025, 0.025, 1.7, 6), '#2b2f3a', 0, 0.85, 0); for (let k = 0; k < 3; k++) P(g, box(0.04, 0.03, 0.4), '#2b2f3a', 0, 0.03, 0, { ry: k * 2.094 }); P(g, box(0.3, 0.22, 0.12), '#2b2f3a', 0, 1.75, 0); P(g, box(0.26, 0.18, 0.02), lampM, 0, 1.75, 0.07); K.round(x, z, 0.2); }
    function stake(x, z, text, bg, ry = 0) { const g = K.at(x, z, ry); P(g, box(0.06, 1.1, 0.06), '#8a6a4a', 0, 0.55, 0); P(g, box(0.9, 0.34, 0.03), bg, 0, 1.0, 0); sign(g, text, 0.84, 0.28, 0, 1.0, 0.02, { bg, fg: '#ffffff' }); sign(g, text, 0.84, 0.28, 0, 1.0, -0.02, { ry: Math.PI, bg, fg: '#ffffff' }); K.round(x, z, 0.12); }

    // ---------- the valley's cliffs, on the walls round the open-air parts of the site ----------
    wallArt(7.0, 1.6, -16.86, 0, 29.6, 3.2, cliffArt);
    wallArt(21.86, 1.6, 0, -H, 33.6, 3.2, cliffArt);

    // ---------- the site entrance: the gate, the signpost, a tour group on its way to Tutankhamun's tomb ----------
    K.board(0, 2.75, 16.8, { ry: Math.PI, w: 5.4, h: 0.6, text: LL('帝王谷 · 考古发掘工地', 'Valley of the Kings · Excavation'), bg: OCHRE, fg: '#ffffff' });
    for (const sx of [-2.2, 2.2]) { const g = K.at(sx, 16.4); P(g, box(0.6, 1.6, 0.6), '#d9c39a', 0, 0.8, 0); P(g, box(0.7, 0.1, 0.7), '#cdb48a', 0, 1.65, 0); K.solid(sx, 16.4, 0.6, 0.6); }
    {
      const g = K.at(4.6, 11.0);
      P(g, cyl(0.05, 0.05, 2.6, 8), '#6b5a48', 0, 1.3, 0); P(g, cyl(0.2, 0.2, 0.06, 10), '#6b5a48', 0, 0.03, 0);
      [[LL('← 发掘营地', '← Dig House'), 2.3, '#5d6d7e', -0.25], [LL('↑ 发掘区 · 古墓', '↑ Dig & Tomb'), 1.95, OCHRE, 0], [LL('→ 遮阳帐篷', '→ Shade Tent'), 1.6, '#2a8c84', 0.25], [LL('KV62 图坦卡蒙墓 →', 'KV62 Tutankhamun →'), 1.25, '#7a2f5e', 0.25]].forEach(([t, y, c, dx]) => {
        P(g, box(1.6, 0.3, 0.04), c, dx, y, 0); sign(g, t, 1.5, 0.26, dx, y, 0.025, { bg: c, fg: '#ffffff' }); sign(g, t, 1.5, 0.26, dx, y, -0.025, { ry: Math.PI, bg: c, fg: '#ffffff' });
      });
      K.round(4.6, 11.0, 0.2);
    }
    A.poster(-4.6, 14.4, 0, 3.4, 1.5, (x, w, h) => {
      x.fillStyle = '#fbf3e4'; x.fillRect(0, 0, w, h);
      tx(x, LL('考古队的一天', 'A Day on the Dig'), w / 2, h * 0.16, h * 0.12, '#7a4a1f', 900, 'center');
      [['06:00', LL('太阳升起就开工，趁凉快挖掘', 'Start at sunrise, while it is cool'), '#f2b632'], ['09:00', LL('一层一层地挖，发现先别拿起来', 'Dig layer by layer; leave finds in place'), OCHRE], ['12:00', LL('太热了：回营地给发现编号、拍照', 'Too hot: number and photograph finds'), '#c0392b'], ['16:00', LL('写发掘日记，画地层图', 'Write the dig diary, draw the layers'), '#3559b8']].forEach(([t, s, c], i) => {
        const y = h * (0.32 + i * 0.17);
        x.fillStyle = c; x.fillRect(w * 0.05, y - h * 0.08, w * 0.17, h * 0.12);
        tx(x, t, w * 0.135, y + h * 0.01, h * 0.08, '#ffffff', 900, 'center');
        tx(x, s, w * 0.26, y + h * 0.01, h * 0.075, '#3b2f2a', 700, 'left', w * 0.7);
      });
    });
    A.stander(5.6, 6.2, H + 0.3, D.tourGuide, { arms: 0.5 });
    [[6.4, 5.2, -2.4], [6.6, 7.0, -2.2], [6.1, 4.2, -2.6]].forEach(([x, z, ry], i) => A.stander(x, z, ry, D.tourists[i], { arms: i ? -0.3 : -0.6, nod: -0.1 }));
    K.posts(-7.4, 2.0, -1.8, 2.0, OCHRE); K.posts(1.8, 2.0, 5.4, 2.0, OCHRE);
    stake(-2.4, 2.6, LL('发掘队员通道', 'Dig Team Only'), '#7a4a1f');
    boulder(6.2, 15.6, 1.1); boulder(-7.0, 16.0, 0.8); boulder(-6.8, 7.6, 0.7);

    // ---------- the shade tent: water, first aid, a tea break, and the season plan (the supervisor's post) ----------
    {
      const poles = [8.4, 14.6, 20.8], rows = [2.6, 9.0, 15.4];
      for (const x of poles) for (const z of rows) { const g = K.at(x, z); P(g, cyl(0.06, 0.06, 2.9, 8), '#8a6a4a', 0, 1.45, 0); K.round(x, z, 0.12); }
      // the canopy fades away while you are under it, so you can see the people inside
      const can = live(K.at(14.6, 9.0));
      const canM = soft({ map: canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f2e3c4' : OCHRE; x.fillRect(i * w / 8, 0, w / 8, h); } }), roughness: 0.9, side: THREE.DoubleSide });
      P(can, box(13.0, 0.05, 13.4), canM, 0, 2.95, 0);
      for (const s of [-1, 1]) { P(can, box(13.0, 0.3, 0.03), canM, 0, 2.78, s * 6.7); P(can, box(0.03, 0.3, 13.4), canM, s * 6.5, 2.78, 0); }
      K.fades.push({ group: can, test: (px, pz) => px > 8.0 && px < 21.2 && pz > 2.2 && pz < 15.8 });
    }
    { // the season plan on a whiteboard on legs
      const g = K.at(14.6, 5.0);
      for (const s of [-1, 1]) { P(g, box(0.05, 2.0, 0.05), '#9aa3ad', s * 1.55, 1.0, 0); P(g, box(0.05, 0.05, 0.6), '#9aa3ad', s * 1.55, 0.03, 0); }
      K.board(14.6, 1.45, 5.0, { w: 3.0, h: 1.5, draw: (x, w, h) => {
        x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, h);
        tx(x, LL('发掘季计划', 'Season Plan'), w * 0.04, h * 0.14, h * 0.11, '#7a4a1f', 900);
        const months = [LL('10月', 'Oct'), LL('11月', 'Nov'), LL('12月', 'Dec'), LL('1月', 'Jan'), LL('2月', 'Feb'), LL('3月', 'Mar'), LL('4月', 'Apr')];
        const cw = w * 0.92 / 7;
        months.forEach((m, i) => { x.fillStyle = i % 2 ? '#f4ead0' : '#efe2c4'; x.fillRect(w * 0.04 + i * cw, h * 0.2, cw - 2, h * 0.62); tx(x, m, w * 0.04 + i * cw + cw / 2, h * 0.28, h * 0.06, '#7a4a1f', 900, 'center'); });
        [[0, 1, '#5d6d7e', LL('许可和安全', 'Permit & safety')], [1, 4, OCHRE, LL('挖 1 号探方', 'Dig Trench 1')], [1, 5, '#3559b8', LL('记录每件发现', 'Record every find'), 1], [6, 1, '#5aac5f', LL('保护和报告', 'Protect & report'), 2]].forEach(([m0, n, c, s, row = 0]) => {
          const px = w * 0.04 + m0 * cw + 2, py = h * (0.36 + row * 0.14);
          x.fillStyle = c; x.fillRect(px, py, n * cw - 6, h * 0.11);
          tx(x, s, px + 5, py + h * 0.08, h * 0.06, '#ffffff', 700, 'left', n * cw - 12);
        });
        x.fillStyle = '#c0392b'; x.fillRect(w * 0.04 + 6 * cw, h * 0.2, 3, h * 0.62);
        tx(x, LL('天热了 → 发掘季结束', 'Getting hot → season ends'), w * 0.96, h * 0.92, h * 0.06, '#c0392b', 700, 'right');
      } });
      K.solid(14.6, 5.0, 3.2, 0.5);
    }
    K.table(18.8, 7.6, { w: 2.0, d: 1.0, h: 0.76, color: '#e9dcc0', items: (g, h) => {
      P(g, box(0.5, 0.01, 0.36), '#fbfaf6', -0.4, h + 0.01, 0.1, { ry: 0.2 }); P(g, box(0.4, 0.01, 0.3), '#fbfaf6', 0.2, h + 0.01, 0.15, { ry: -0.1 });
      P(g, box(0.7, 0.012, 0.5), '#cfe3d4', 0.5, h + 0.01, -0.15);
      P(g, cyl(0.04, 0.04, 0.12, 8), '#ffffff', -0.8, h + 0.06, -0.2);
    } });
    A.seat(18.4, 8.5, Math.PI, D.inspector, { arms: -0.9, nod: 0.3 }, '#3b6fb0');
    A.seat(19.4, 8.5, Math.PI, null, {}, '#3b6fb0');
    sign(K.at(18.8, 7.1), LL('文物部门督察', 'Antiquities Inspector'), 1.0, 0.18, 0, 0.9, 0, { ry: Math.PI, bg: '#3b4a5f', fg: '#ffffff' });
    K.table(20.6, 12.6, { w: 1.6, d: 0.8, h: 0.8, color: '#e9eef0', items: (g, h) => {
      for (const dx of [-0.5, -0.1]) { P(g, cyl(0.17, 0.17, 0.45, 14), '#4d8ff0', dx, h + 0.23, 0); P(g, cyl(0.05, 0.05, 0.08, 8), '#ffffff', dx, h + 0.49, 0); }
      for (let i = 0; i < 4; i++) P(g, cyl(0.03, 0.025, 0.08, 8), '#ffffff', 0.15 + i * 0.07, h + 0.04, 0.22);
      P(g, box(0.32, 0.22, 0.2), '#2f9e5b', 0.55, h + 0.11, -0.05);
      P(g, box(0.16, 0.05, 0.005), '#ffffff', 0.55, h + 0.12, 0.052); P(g, box(0.05, 0.16, 0.005), '#ffffff', 0.55, h + 0.12, 0.052);
    } });
    sign(K.at(20.6, 13.05), LL('饮用水 · 急救箱', 'Drinking Water · First Aid'), 1.4, 0.24, 0, 1.45, 0, { bg: '#2f9e5b', fg: '#ffffff' });
    { const g = K.bench(10.8, 12.0, { w: 2.4, color: '#8a6a4a' }); seatPerson(g, -0.55, 0, D.digger1, { arms: -0.4, nod: 0.1 }, 0.49, -0.25); seatPerson(g, 0.55, 0, D.digger2, { arms: -0.6, nod: -0.1, turn: -0.4 }, 0.49, -0.25); }
    K.table(10.8, 13.3, { r: 0.4, h: 0.5, color: '#c9a66b', items: (g, h) => {
      P(g, cyl(0.1, 0.12, 0.16, 12), '#b9c0c8', 0, h + 0.1, 0); P(g, cyl(0.02, 0.02, 0.14, 6), '#b9c0c8', 0.12, h + 0.12, 0, { rz: -0.8 });
      for (let i = 0; i < 3; i++) P(g, cyl(0.03, 0.025, 0.07, 8), '#f2d0a0', -0.2 + i * 0.1, h + 0.035, 0.22);
    } });
    { const g = A.crate(9.4, 15.8, 1.2, 0.5, 0.8, 0, ''); for (let i = 0; i < 6; i++) P(g, cyl(0.05, 0.05, 0.26, 8), '#9fd3e6', -0.4 + (i % 3) * 0.4, 0.63, -0.18 + Math.floor(i / 3) * 0.36); }

    // ---------- the excavation: Trench 1 under its string grid; the total station measures every find ----------
    {
      const x0 = -4, x1 = 5, z0 = -12, z1 = -5, bh = 0.55, t = 0.4, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const g = K.at(0, 0);
      const fl = P(g, box(x1 - x0, 0.02, z1 - z0), '#bba57c', cx, 0.012, cz); fl.castShadow = false;
      const strata = ['#ece4d2', '#9c8f7e', '#cdb894'];
      const bank = (x, z, w, d, face) => {
        P(g, box(w, bh, d), '#e3cf9f', x, bh / 2, z);
        strata.forEach((c, i) => { const y = 0.09 + i * 0.16; if (face === 'n' || face === 's') P(g, box(w - 0.02, 0.15, 0.01), c, x, y, z + (face === 'n' ? -d / 2 - 0.005 : d / 2 + 0.005)); else P(g, box(0.01, 0.15, d - 0.02), c, x + (face === 'w' ? d * 0 + w / 2 + 0.005 : -w / 2 - 0.005), y, z); });
      };
      bank(cx, z1 + t / 2, x1 - x0 + 2 * t, t, 'n');
      bank(cx, z0 - t / 2, x1 - x0 + 2 * t, t, 's');
      bank(x0 - t / 2, cz, t, z1 - z0, 'w');
      bank(x1 + t / 2, cz, t, z1 - z0, 'e');
      // a deeper test pit in one corner, showing the layers going down
      P(g, box(1.6, 0.012, 1.4), '#8f7d62', 3.8, 0.02, -10.9);
      // the string grid, tied to pegs along the banks
      const xs = [-4, -2.2, -0.4, 1.4, 3.2, 5], zs = [-12, -10.25, -8.5, -6.75, -5];
      for (const x of xs) { P(g, box(0.012, 0.012, z1 - z0 + 0.8), '#ffffff', x, bh + 0.08, cz); for (const z of [z0 - 0.2, z1 + 0.2]) P(g, box(0.05, 0.25, 0.05), '#8a6a4a', x, bh + 0.08, z); }
      for (const z of zs) { P(g, box(x1 - x0 + 0.8, 0.012, 0.012), '#ffffff', cx, bh + 0.08, z); for (const x of [x0 - 0.2, x1 + 0.2]) P(g, box(0.05, 0.25, 0.05), '#8a6a4a', x, bh + 0.08, z); }
      // shoring boards hold up the deepest side
      for (let i = 0; i < 6; i++) P(g, box(0.25, bh + 0.05, 0.04), '#a87d55', -3.2 + i * 0.3, (bh + 0.05) / 2, z0 + 0.03);
      for (const [x, z, full] of [[0.4, -10.8, 1], [3.6, -9.8, 1], [-2.8, -6.0, 0], [-3.0, -6.5, 1]]) basket(g, x, z, full);
      K.solid(cx, cz, x1 - x0 + 2 * t, z1 - z0 + 2 * t);
    }
    A.stander(-1.6, -9.2, 2.6, D.digger3, { arms: -1.1, nod: 0.55 });
    A.stander(2.6, -7.0, -2.2, D.digger2, { arms: -1.0, nod: 0.5 });
    A.ladder(-3.4, -11.2, 0.3);
    stake(-4.9, -4.1, LL('1 号探方', 'Trench 1'), OCHRE, 0.4);
    { // the total station on its tripod, a yellow instrument that measures angles and distances with a beam of light
      const g = K.at(7.4, -5.0, -2.4);
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.4; P(g, cyl(0.016, 0.016, 1.4, 5), '#c9a66b', Math.sin(a) * 0.22, 0.68, Math.cos(a) * 0.22, { rx: -Math.cos(a) * 0.3, rz: Math.sin(a) * 0.3 }); }
      P(g, box(0.2, 0.06, 0.2), '#2b2f3a', 0, 1.38, 0);
      P(g, box(0.22, 0.32, 0.18), '#f2b632', 0, 1.58, 0); P(g, cyl(0.06, 0.06, 0.2, 10), '#2b2f3a', 0, 1.64, 0.1, { rx: H });
      P(g, box(0.14, 0.1, 0.01), glowMat('#7fd1ff', 0.6), 0, 1.5, -0.095);
      K.round(7.4, -5.0, 0.34);
    }
    { const g = K.at(5.9, -12.9); for (let i = 0; i < 5; i++) P(g, cyl(0.025, 0.025, 0.4, 6), i % 2 ? '#ffffff' : '#c0392b', 0, 0.2 + i * 0.4, 0); P(g, sph(0.06, 8, 6), '#b9c0c8', 0, 2.05, 0); K.round(5.9, -12.9, 0.12); }
    barrow(-6.0, -10.8, 0.4);
    // flood walls either side of the tomb door keep flash-flood water out of the tomb
    for (const z of [-4.5, -0.5]) { const g = K.at(-7.05, z); P(g, box(1.6, 0.6, 0.3), '#cdb48a', 0, 0.3, 0); P(g, box(1.66, 0.06, 0.36), '#b89a74', 0, 0.62, 0); K.solid(-7.05, z, 1.6, 0.3); }
    sign(K.at(-6.25, -0.34), LL('挡水墙', 'Flood Wall'), 0.9, 0.18, 0, 0.42, 0, { bg: '#5d6d7e', fg: '#ffffff' });
    K.board(-7.86, 1.6, -5.8, { ry: H, w: 2.6, h: 0.7, text: LL('请勿触摸墙壁 · 不要用闪光灯', "Please Don't Touch · No Flash"), bg: '#7a2f5e', fg: '#ffffff' });

    // ---------- sieving and the spoil heap: every bucket of soil is shaken through a sieve ----------
    for (const z of [-5.6, -9.6]) {
      const g = K.at(13.0, z, H);
      for (const s of [-1, 1]) { P(g, box(0.06, 1.0, 0.06), '#8a6a4a', s * 0.6, 0.5, -0.3, { rx: 0.15 }); P(g, box(0.06, 1.0, 0.06), '#8a6a4a', s * 0.6, 0.5, 0.3, { rx: -0.15 }); }
      P(g, box(1.3, 0.1, 0.9), '#a87d55', 0, 0.95, 0, { rx: 0.18 });
      P(g, box(1.16, 0.02, 0.76), soft({ color: '#9aa3ad', roughness: 0.6 }), 0, 0.96, 0, { rx: 0.18 });
      P(g, sph(0.3, 8, 6), '#d2b98d', 0, 0.98, 0.05, { s: [1.3, 0.3, 1] });
      P(g, sph(0.5, 10, 8), '#cdb48a', 0, 0.05, 0.9, { s: [1.4, 0.4, 1] });
      basket(g, -0.9, -0.5); basket(g, 0.9, -0.6, false);
      K.solid(13.0, z, 1.4, 1.0, H);
    }
    A.stander(11.4, -9.6, H, D.digger1, { arms: -0.4, nod: 0.4 });
    { const g = K.at(18.6, -12.4); P(g, sph(1, 18, 10), '#d2b98d', 0, 0, 0, { s: [3.0, 1.5, 2.6] }); P(g, sph(1, 12, 8), '#c9ad7f', -1.0, 0.4, 0.6, { s: [1.4, 0.9, 1.2] }); K.round(18.6, -12.4, 2.8); }
    barrow(15.0, -10.4, 1.9);
    K.table(17.0, -3.4, { w: 2.2, d: 1.0, h: 0.8, color: '#e9dcc0', items: (g, h) => {
      // finds trays: each square and layer has its own tray, its own label
      for (let i = 0; i < 4; i++) {
        const px = -0.78 + i * 0.52;
        P(g, box(0.46, 0.05, 0.7), '#5d6d7e', px, h + 0.025, 0);
        P(g, box(0.3, 0.005, 0.1), '#ffffff', px, h + 0.054, 0.25);
        for (let k = 0; k < 4; k++) P(g, box(0.07, 0.02, 0.05), sherdC[(i + k) % 4], px - 0.1 + (k % 2) * 0.18, h + 0.06, -0.15 + Math.floor(k / 2) * 0.18, { ry: k });
      }
    } });
    stake(18.6, -2.4, LL('小发现托盘', 'Small Finds Trays'), '#5d6d7e');

    // ---------- the dig house: the finds room (washing, sorting, numbering) ----------
    for (const x of [-20.6, -19.2]) { const g = K.at(x, 2.3); P(g, cyl(0.42, 0.36, 0.36, 16), '#4d8ff0', 0, 0.18, 0); P(g, cyl(0.38, 0.38, 0.02, 16), soft({ color: '#7fb8c9', roughness: 0.2 }), 0, 0.32, 0); K.round(x, 2.3, 0.44); }
    A.stander(-19.9, 3.3, Math.PI, D.washer, { arms: -1.0, nod: 0.5 });
    {
      const g = K.at(-21.3, 6.6, H);
      for (const sx of [-0.95, 0.95]) for (const sz of [-0.3, 0.3]) P(g, box(0.05, 1.5, 0.05), '#8a6a4a', sx, 0.75, sz);
      for (let i = 0; i < 3; i++) {
        P(g, box(2.0, 0.04, 0.66), '#b9a07a', 0, 0.4 + i * 0.45, 0);
        for (let k = 0; k < 6; k++) P(g, box(0.12, 0.02, 0.09), sherdC[(i + k) % 4], -0.8 + k * 0.32, 0.43 + i * 0.45, (k % 2) * 0.2 - 0.1, { ry: k + i });
      }
      K.solid(-21.3, 6.6, 2.0, 0.7, H);
    }
    K.table(-16.0, 3.4, { w: 3.2, d: 1.2, h: 0.86, color: '#e9dcc0', leg: '#8a6a4a', items: (g, h) => {
      // trays of washed sherds being sorted, a scale, labels, and the Lesson 3 finds waiting to be dated
      for (let i = 0; i < 3; i++) {
        const px = -1.0 + i * 0.75;
        P(g, box(0.6, 0.05, 0.8), '#c9a66b', px, h + 0.025, 0);
        for (let k = 0; k < 6; k++) P(g, box(0.1, 0.02, 0.08), sherdC[(i * 2 + k) % 4], px - 0.18 + (k % 3) * 0.18, h + 0.06, -0.2 + Math.floor(k / 3) * 0.3, { ry: k * 1.3 });
        P(g, box(0.2, 0.004, 0.06), '#ffffff', px, h + 0.054, 0.33);
      }
      P(g, box(0.28, 0.06, 0.22), '#e9eef0', 1.2, h + 0.03, -0.2); P(g, box(0.2, 0.01, 0.16), '#b9c0c8', 1.2, h + 0.065, -0.2);
      P(g, cyl(0.04, 0.04, 0.05, 10), '#b8864b', 1.25, h + 0.025, 0.25);
      P(g, box(0.16, 0.02, 0.1), '#f4efe2', 1.0, h + 0.01, 0.3, { ry: 0.4 });
    } });
    A.worker(-11.2, 8.35, Math.PI, [[0, D.reg, { arms: -1.1, nod: 0.12 }]], { w: 1.8, pc: 'roster', color: '#e9dcc0' });
    K.shelf(-11.8, 1.45, { w: 2.4, fill: 'boxes', color: '#a87d55' });
    K.board(-11.8, 2.55, 1.14, { w: 2.6, h: 0.45, text: LL('每件发现都有编号', 'Every Find Gets a Number'), bg: '#7a4a1f', fg: '#ffffff' });
    K.board(-19.6, 1.7, 8.86, { ry: Math.PI, w: 3.4, h: 1.6, draw: (x, w, h) => {
      x.fillStyle = '#fbf3e4'; x.fillRect(0, 0, w, h);
      tx(x, LL('看陶器，猜年代', 'Pottery Through Time'), w / 2, h * 0.14, h * 0.1, '#7a4a1f', 900, 'center');
      [[LL('新王国', 'New Kingdom'), LL('约 3,300 年前', '~3,300 years ago'), '#d8c3a0', '#3b6fb0'], [LL('罗马时期', 'Roman times'), LL('约 2,000 年前', '~2,000 years ago'), '#b8693f', '#7a3a1f'], [LL('近现代', 'Modern'), LL('约 100 年前', '~100 years ago'), '#9aa3ad', '#5d6d7e']].forEach(([n, t, c, d], i) => {
        const cx = w * (0.18 + i * 0.32), cy = h * 0.5;
        x.fillStyle = c;
        if (i === 0) { x.beginPath(); x.ellipse(cx, cy, w * 0.06, h * 0.18, 0, 0, 7); x.fill(); x.fillStyle = d; x.fillRect(cx - w * 0.055, cy - h * 0.05, w * 0.11, h * 0.035); x.fillRect(cx - w * 0.05, cy + h * 0.04, w * 0.1, h * 0.025); }
        else if (i === 1) { x.beginPath(); x.moveTo(cx - w * 0.035, cy - h * 0.2); x.lineTo(cx + w * 0.035, cy - h * 0.2); x.lineTo(cx + w * 0.06, cy - h * 0.05); x.lineTo(cx, cy + h * 0.22); x.lineTo(cx - w * 0.06, cy - h * 0.05); x.fill(); x.fillStyle = d; x.fillRect(cx - w * 0.07, cy - h * 0.18, w * 0.02, h * 0.1); x.fillRect(cx + w * 0.05, cy - h * 0.18, w * 0.02, h * 0.1); }
        else { x.fillRect(cx - w * 0.045, cy - h * 0.14, w * 0.09, h * 0.3); x.fillStyle = d; x.fillRect(cx - w * 0.045, cy - h * 0.04, w * 0.09, h * 0.08); }
        tx(x, n, cx, h * 0.83, h * 0.075, '#3b2f2a', 900, 'center', w * 0.3); tx(x, t, cx, h * 0.93, h * 0.06, '#7a4a1f', 700, 'center', w * 0.3);
      });
    } });

    // ---------- the drawing office: plans and sections to scale, pottery drawings, a copy stand for photos ----------
    {
      const g = K.at(-17.6, 12.2);
      for (const sx of [-0.7, 0.7]) for (const sz of [-0.4, 0.4]) P(g, box(0.05, 0.9, 0.05), '#8a6a4a', sx, 0.45, sz);
      P(g, box(1.6, 0.05, 1.0), '#cdb08a', 0, 0.92, 0, { rx: 0.35 });
      const d = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), drawMat(260, 160, (x, w, h) => {
        x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, h);
        x.strokeStyle = '#d7e6f5'; x.lineWidth = 1; for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo(i * 10, 0); x.lineTo(i * 10, h); x.stroke(); } for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(0, i * 10); x.lineTo(w, i * 10); x.stroke(); }
        x.strokeStyle = '#1d1d1d'; x.lineWidth = 2; x.beginPath(); x.moveTo(w * 0.5, h * 0.1); x.lineTo(w * 0.5, h * 0.9); x.stroke();
        x.beginPath(); x.moveTo(w * 0.5, h * 0.12); x.lineTo(w * 0.62, h * 0.14); x.quadraticCurveTo(w * 0.56, h * 0.3, w * 0.72, h * 0.55); x.quadraticCurveTo(w * 0.7, h * 0.82, w * 0.5, h * 0.88); x.stroke();
        x.fillStyle = '#1d1d1d'; x.beginPath(); x.moveTo(w * 0.5, h * 0.12); x.lineTo(w * 0.38, h * 0.14); x.quadraticCurveTo(w * 0.44, h * 0.3, w * 0.28, h * 0.55); x.quadraticCurveTo(w * 0.3, h * 0.82, w * 0.5, h * 0.88); x.lineTo(w * 0.5, h * 0.84); x.quadraticCurveTo(w * 0.33, h * 0.8, w * 0.31, h * 0.55); x.quadraticCurveTo(w * 0.47, h * 0.3, w * 0.4, h * 0.16); x.lineTo(w * 0.5, h * 0.15); x.fill();
        tx(x, '1:2', w * 0.92, h * 0.92, h * 0.08, '#1d1d1d', 700, 'right'); // i18n-ok: a drawing scale, the same in both languages
      }));
      d.position.set(0, 0.95, 0.012); d.rotation.x = 0.35 - H; g.add(d);
      K.solid(-17.6, 12.2, 1.6, 1.0);
    }
    A.worker(-11.2, 10.0, 0, [[0, D.drawer, { arms: -0.9, nod: 0.45 }]], { w: 1.6, pc: false, color: '#cdb08a', items: g => {
      P(g, box(0.7, 0.005, 0.5), '#fbfaf6', 0, 0.795, 0); for (let i = 0; i < 4; i++) P(g, box(0.5, 0.006, 0.01), ['#e3cf9f', '#9c8f7e', '#ece4d2', '#cdb894'][i], 0, 0.8, -0.15 + i * 0.1);
      P(g, cyl(0.008, 0.008, 0.16, 6), '#f2b632', 0.45, 0.8, 0.1, { rz: H, ry: 0.4 });
    } });
    K.table(-20.6, 15.8, { w: 1.4, d: 1.0, h: 0.86, color: '#e9eef0', items: (g, h) => {
      // the copy stand: a camera on a column, looking straight down at a sherd, a light on each side
      P(g, box(0.5, 0.01, 0.5), '#ffffff', 0, h + 0.005, 0);
      P(g, box(0.14, 0.02, 0.1), '#c98a5a', 0, h + 0.02, 0); P(g, box(0.2, 0.005, 0.02), '#1d1d1d', 0, h + 0.02, 0.12);
      P(g, box(0.05, 1.0, 0.05), '#2b2f3a', 0, h + 0.5, -0.38); P(g, box(0.05, 0.05, 0.36), '#2b2f3a', 0, h + 0.82, -0.2);
      P(g, box(0.18, 0.12, 0.14), '#3b3f4a', 0, h + 0.75, 0); P(g, cyl(0.04, 0.04, 0.08, 10), '#1e2a3a', 0, h + 0.66, 0);
      for (const s of [-1, 1]) { P(g, cyl(0.015, 0.015, 0.5, 6), '#2b2f3a', s * 0.55, h + 0.25, 0); P(g, box(0.2, 0.16, 0.06), lampM, s * 0.5, h + 0.52, 0, { ry: s * 0.6 }); }
    } });
    K.shelf(-21.45, 11.4, { w: 2.4, ry: H, fill: 'books', color: '#a87d55' });
    K.board(-21.86, 1.7, 14.0, { ry: H, w: 2.4, h: 1.5, draw: (x, w, h) => {
      x.fillStyle = '#efe2c4'; x.fillRect(0, 0, w, h);
      tx(x, LL('帝王谷地图', 'Map of the Valley'), w * 0.05, h * 0.14, h * 0.1, '#7a4a1f', 900);
      x.strokeStyle = '#c9ad7f'; x.lineWidth = 18; x.lineCap = 'round'; x.beginPath(); x.moveTo(w * 0.1, h * 0.85); x.quadraticCurveTo(w * 0.4, h * 0.6, w * 0.55, h * 0.45); x.lineTo(w * 0.85, h * 0.3); x.moveTo(w * 0.55, h * 0.45); x.lineTo(w * 0.6, h * 0.85); x.stroke();
      [[0.22, 0.72, 'KV2'], [0.38, 0.6, 'KV9'], [0.52, 0.5, 'KV62'], [0.7, 0.36, 'KV17'], [0.6, 0.72, 'KV8'], [0.82, 0.3, 'KV34']].forEach(([px, py, t]) => { // i18n-ok: tomb numbers are the same in both languages
        x.fillStyle = t === 'KV62' ? '#c0392b' : '#3b2f2a'; x.beginPath(); x.arc(w * px, h * py, 5, 0, 7); x.fill();
        tx(x, t, w * px + 8, h * py - 6, h * 0.07, x.fillStyle, 900);
      });
    } });
    K.board(-19.2, 1.8, 9.14, { w: 3.6, h: 1.6, draw: (x, w, h) => {
      x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, h);
      tx(x, LL('1 号探方 · 剖面图（1:20）', 'Trench 1 · Section (1:20)'), w * 0.04, h * 0.13, h * 0.09, '#7a4a1f', 900);
      const L = [['#e8d5a6', LL('沙土', 'Sand')], ['#cdb894', LL('旧发掘的土', 'Old dig soil')], ['#9c8f7e', LL('山洪泥', 'Flood mud')], ['#ece4d2', LL('石灰岩碎片', 'Limestone chips')], ['#c9b48a', LL('基岩', 'Bedrock')]];
      L.forEach(([c, n], i) => { const y = h * (0.2 + i * 0.15); x.fillStyle = c; x.beginPath(); x.moveTo(w * 0.04, y); for (let k = 0; k <= 10; k++) x.lineTo(w * (0.04 + k * 0.06), y + Math.sin(k + i) * 4); x.lineTo(w * 0.64, y + h * 0.15); x.lineTo(w * 0.04, y + h * 0.15); x.fill(); x.strokeStyle = '#3b2f2a'; x.lineWidth = 1.5; x.stroke(); tx(x, n, w * 0.68, y + h * 0.1, h * 0.07, '#3b2f2a', 700); });
    } });

    // ---------- the tomb: a long painted corridor behind glass, then the burial chamber with its stone sarcophagus ----------
    for (let i = 0; i < 12; i++) { const m = P(K.at(-9.0 - i, -2.5), box(0.95, 0.06, 2.2), '#a87d55', 0, 0.03, 0); m.castShadow = false; }
    for (const [x0, x1, z] of [[-20.8, -9.0, 0.35], [-15.8, -9.0, -5.35], [-21.6, -20.0, -5.35]]) {
      const g = K.at((x0 + x1) / 2, z); const p = P(g, box(x1 - x0, 2.0, 0.04), glassM, 0, 1.1, 0); p.castShadow = false;
      P(g, box(x1 - x0, 0.06, 0.08), '#5d6d7e', 0, 0.08, 0); P(g, box(x1 - x0, 0.06, 0.08), '#5d6d7e', 0, 2.1, 0);
      K.solid((x0 + x1) / 2, z, x1 - x0, 0.3);
    }
    wallArt(-14.6, 1.55, 0.86, Math.PI, 11.6, 2.3, (x, w, h) => tombArt(x, w, h, 1), 120);
    wallArt(-12.2, 1.55, -5.86, 0, 6.8, 2.3, (x, w, h) => tombArt(x, w, h, 2), 120);
    wallArt(-20.8, 1.55, -5.86, 0, 1.6, 2.3, (x, w, h) => tombArt(x, w, h, 4), 120);
    for (let i = 0; i < 5; i++) for (const z of [-3.9, -1.1]) { const m = P(K.at(-9.6 - i * 2.4, z), box(0.18, 0.08, 0.18), lampM, 0, 0.04, 0); m.castShadow = false; }
    // the burial chamber: four painted pillars round an empty granite sarcophagus
    for (const [x, z] of [[-18.4, -9.6], [-11.6, -9.6], [-18.4, -13.6], [-11.6, -13.6]]) {
      const g = K.at(x, z);
      P(g, box(0.8, 3.0, 0.8), '#e9cf8e', 0, 1.5, 0);
      for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 2.4), drawMat(84, 288, (c, w, h) => tombArt(c, w, h, k + x))); f.position.set(Math.sin(k * H) * 0.41, 1.5, Math.cos(k * H) * 0.41); f.rotation.y = k * H; g.add(f); }
      K.solid(x, z, 0.8, 0.8);
    }
    {
      const g = K.at(-15.0, -11.6);
      P(g, box(1.3, 1.0, 2.8), '#b0786a', 0, 0.5, 0);
      P(g, box(1.1, 0.05, 2.6), '#5a3a32', 0, 1.0, 0);
      P(g, box(1.36, 0.22, 2.0), '#b0786a', 0.25, 1.12, 0.7, { ry: 0.25 });
      sign(g, LL('石棺 · 里面是空的', 'Stone Sarcophagus · Empty'), 1.1, 0.2, 0, 0.5, 1.405, { bg: '#f4ead0', fg: '#5a3a32' });
      K.solid(-15.0, -11.6, 1.4, 2.9);
    }
    K.posts(-16.4, -9.85, -13.6, -9.85, '#7a2f5e');
    wallArt(-21.86, 1.55, -11.5, H, 8.0, 2.3, (x, w, h) => tombArt(x, w, h, 3), 120);
    wallArt(-15.0, 1.55, -16.86, 0, 10.0, 2.3, (x, w, h) => tombArt(x, w, h, 5), 120);
    wallArt(-8.14, 1.55, -11.5, -H, 7.0, 2.3, (x, w, h) => tombArt(x, w, h, 6), 120);
    lampStand(-20.8, -16.0); lampStand(-9.2, -7.2); lampStand(-21.0, -7.0);
    K.table(-10.0, -15.7, { w: 1.2, d: 0.7, h: 0.76, color: '#cdb08a', items: (g, h) => { P(g, box(0.7, 0.01, 0.5), '#fbfaf6', 0, h + 0.005, 0); for (let i = 0; i < 4; i++) P(g, box(0.06, 0.006, 0.3), '#1d1d1d', -0.2 + i * 0.12, h + 0.012, 0); } });
    A.seat(-10.0, -14.9, Math.PI, D.copyist, { arms: -1.0, nod: 0.4 }, '#5d6d7e');
  },
  spots: {
    start: [0, 15.4, Math.PI],
    mentor: [2.2, 12.8, -0.5],
    staff: {
      surveyor: [8.6, -6.8, -2.2], photo: [-5.4, -12.9, 0.75], illustrator: [-17.6, 13.5, Math.PI], pottery: [-13.6, 3.4, -H],
      conservator: [-12.4, -0.7, 0], rais: [-3.0, -3.4, 2.6], worker: [14.6, -7.6, -H], egyptologist: [-20.2, -12.6, -H], geologist: [-5.6, 0.4, -2.2],
    },
    guests: { student: [1.6, -14.4], kid: [-2.4, 8.0], reporter: [16.6, 13.4] },
    knows: { valley: [-3.4, 10.6, 0.3], layers: [-6.4, -7.2, H], context: [8.2, -13.0, -0.5], quftis: [11.0, 8.4, 0.6] },
    posts: [[0.5, -3.6, Math.PI], [6.6, -9.4, -H], [-16.0, 5.0, Math.PI], [14.6, 6.6, Math.PI]],
  },
};

export const mentorLook = { outfit: '#f2efe6', vest: OCHRE, pants: '#8a6a4a', hold: 'brush' };

// ===================== the four lessons =====================

// Lesson 1: dig the trench from the top down, one layer at a time, then put the finds in order from oldest to newest.
function dgLayers(root, done) {
  const LAY = [
    { name: LL('松散的沙土', 'Loose sand and dust'), c: '#e8d5a6', find: LL('塑料瓶盖', 'Plastic bottle cap'), what: LL('一个塑料瓶盖', 'a plastic bottle cap'),
      icon: (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#3b82c4" stroke="#1f5a8f" stroke-width="2"/><circle cx="${x}" cy="${y}" r="4" fill="#5fa0dd"/>` },
    { name: LL('以前发掘时堆的土', 'Soil from an old dig'), c: '#cdb894', find: LL('生锈的铁皮罐头', 'Rusty tin can'), what: LL('一个生锈的铁皮罐头', 'a rusty tin can'),
      icon: (x, y) => `<rect x="${x - 9}" y="${y - 11}" width="18" height="22" rx="2" fill="#9a5a2e" stroke="#6b3a1a" stroke-width="2"/><path d="M${x - 9} ${y - 4}h18M${x - 9} ${y + 4}h18" stroke="#6b3a1a" stroke-width="1.5"/>` },
    { name: LL('山洪冲来的泥', 'Flood mud'), c: '#9c8f7e', find: LL('罗马时代的铜币', 'Roman coin'), what: LL('一枚罗马时代的铜币', 'a Roman coin'),
      icon: (x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="#b8864b" stroke="#7a5a2b" stroke-width="2"/><circle cx="${x + 1}" cy="${y - 2}" r="4" fill="#8a6a3b"/><path d="M${x - 4} ${y + 5}h9" stroke="#8a6a3b" stroke-width="2"/>` },
    { name: LL('凿墓时留下的石灰岩碎片', 'Limestone chips from cutting the tomb'), c: '#ece4d2', find: LL('画着草图的石灰岩片', 'Limestone flake with a sketch'), what: LL('一块画着草图的石灰岩片', 'a limestone flake with a sketch on it'),
      icon: (x, y) => `<path d="M${x - 14} ${y - 8}l12-5 15 4 2 11-10 7-17-3z" fill="#f7f2e6" stroke="#8a7a62" stroke-width="2"/><path d="M${x - 8} ${y + 3}q4-8 8-2t8-3M${x - 4} ${y - 4}h3" stroke="#b0452c" stroke-width="2" fill="none"/>` },
  ];
  const TOP = 46, LH = 50, BED = TOP + LH * 4, FX = [210, 200, 220, 180];
  let dug = 0, mistakes = 0, timer = 0, inner = null, phase1 = 3;
  root.innerHTML = `
    <div class="g-head"><b>${LL('一层一层地挖 · 1 号探方', 'Dig in layers · Trench 1')}</b><span>${LL('从上往下，一次只挖一层', 'From the top down, one layer at a time')}</span></div>
    <div class="hang">
      <svg viewBox="0 0 420 300" role="img" aria-label="${LL('探方的剖面：一层层的土', 'A section through the trench: layers of soil')}" id="lySvg"></svg>
      <div class="hang-side">
        <p class="hg-read" id="lyBag"></p>
        <p class="g-hint" id="lyHint">${LL('点一层土把它挖开。想一想：应该先挖哪一层？', 'Tap a layer to dig it. Think: which layer should you dig first?')}</p>
      </div>
    </div>`;
  const svg = $('#lySvg', root), hint = $('#lyHint', root), bag = $('#lyBag', root);
  const tag = k => LL(`第 ${k + 1} 层`, `Layer ${k + 1}`);
  function draw() {
    let s = `<rect width="420" height="${TOP}" fill="#f6e7c8"/><circle cx="380" cy="20" r="12" fill="#f2b632"/><text x="10" y="${TOP - 8}" style="font-size:13px">${LL('地面', 'Ground surface')} ↓</text>`;
    LAY.forEach((l, k) => {
      const y = TOP + k * LH, open = k < dug;
      const fill = open ? '#fbf6ea' : l.c;
      let tex = '';
      if (!open) {
        if (k === 0) for (let i = 0; i < 26; i++) tex += `<circle cx="${(i * 37) % 410 + 6}" cy="${y + 8 + (i * 13) % 36}" r="1.6" fill="#c9b07a"/>`;
        if (k === 1) for (let i = 0; i < 12; i++) tex += `<ellipse cx="${(i * 53) % 400 + 12}" cy="${y + 12 + (i * 17) % 28}" rx="6" ry="4" fill="#b39d74"/>`;
        if (k === 2) for (let i = 0; i < 5; i++) tex += `<path d="M0 ${y + 8 + i * 9}q105 -4 210 0t210 0" stroke="#8a7d6c" stroke-width="1.2" fill="none"/>`;
        if (k === 3) for (let i = 0; i < 16; i++) { const cx = (i * 47) % 400 + 10, cy = y + 10 + (i * 19) % 30; tex += `<path d="M${cx} ${cy}l7-4 6 5-5 5z" fill="#d9cfb8" stroke="#bfb397" stroke-width="1"/>`; }
      }
      s += `<g class="hs${open ? ' found' : ''}" data-k="${k}" tabindex="0" role="button" style="cursor:${open ? 'default' : 'pointer'}" aria-label="${tag(k)}: ${l.name}">
        <rect x="0" y="${y}" width="420" height="${LH}" fill="${fill}" ${open ? 'stroke="#c9b07a" stroke-dasharray="6 4"' : ''}/>${tex}
        <text x="10" y="${y + 19}" style="font-size:14px;fill:${k === 2 && !open ? '#ffffff' : '#3b2f2a'}">${tag(k)}${open ? ' · ' + LL('已挖', 'dug') + ' ✓' : ''}</text>
        ${open ? `${l.icon(FX[k], y + LH / 2)}<text x="${FX[k] + 18}" y="${y + LH / 2 + 5}" style="font-size:14px">${l.find}</text>` : ''}</g>`;
    });
    s += `<g class="hs" data-k="4" tabindex="0" role="button" style="cursor:pointer" aria-label="${LL('基岩', 'Bedrock')}"><rect x="0" y="${BED}" width="420" height="${300 - BED}" fill="#c9b48a"/>`;
    for (let i = 0; i < 14; i++) s += `<path d="M${i * 32} ${BED + 6}l14 ${300 - BED - 12}" stroke="#b39d74" stroke-width="2"/>`;
    s += `<text x="10" y="${BED + 24}" style="font-size:14px">${LL('基岩（整块的岩石）', 'Bedrock (solid rock)')}</text></g>`;
    if (dug) s += `<path d="M0 ${TOP}h420" stroke="#7a4a1f" stroke-width="2"/>`;
    svg.innerHTML = s;
    svg.querySelectorAll('.hs').forEach(h => {
      h.addEventListener('click', () => hit(+h.dataset.k));
      h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(+h.dataset.k); } });
    });
    bag.innerHTML = `<b>${LL('发现袋', 'Finds bags')}</b><br>${dug ? LAY.slice(0, dug).map((l, k) => `${tag(k)} · ${l.find}`).join('<br>') : LL('还是空的', 'Still empty')}`;
  }
  function hit(k) {
    if (timer || dug >= LAY.length || k < dug) return;
    if (k > dug) {
      mistakes++; sfx.bad(); shake(svg);
      hint.textContent = k === 4
        ? LL(`基岩在最下面，上面还盖着第 ${dug + 1} 层呢。从上往下挖！`, `The bedrock is at the very bottom, and Layer ${dug + 1} still covers it. Dig from the top down!`)
        : LL(`第 ${k + 1} 层上面还盖着第 ${dug + 1} 层。要是先挖下面的，各层的东西就会混在一起！`, `Layer ${dug + 1} is still on top of Layer ${k + 1}. Dig deeper first and the finds from different layers get mixed up!`);
      peek(hint); return;
    }
    dug++; sfx.good(); draw();
    const l = LAY[k];
    let msg = LL(`挖开了${tag(k)}：${l.name}。找到了${l.what}！把它和写着“${tag(k)}”的标签一起装进袋子。`, `${tag(k)} dug: ${l.name}. You found ${l.what}! It goes in a bag labelled “${tag(k)}”.`);
    if (dug === LAY.length) {
      msg += LL('下面就是基岩了，人们没在岩石里埋过东西，这个探方挖完了！', ' Below is bedrock: nobody buried anything in solid rock, so the trench is finished!');
      phase1 = score(mistakes, 0, 1);
      timer = setTimeout(order, readTime(msg));
    }
    hint.innerHTML = `<b class="okc">${LL('挖开了！', 'Dug!')}</b> ${msg}`; peek(hint);
  }
  function order() {
    const step = (k, tip, clue) => ({ text: `${LAY[k].find} · ${tag(k)}`, tip, clue });
    inner = orderDrill(root, s2 => done(Math.round((phase1 + s2) / 2)), {
      head: LL('从最老排到最新', 'Oldest to newest'), sub: LL('按地层给 4 件发现排队', 'Put the 4 finds in order, using their layers'),
      intro: LL('越深的地层通常越古老。哪件发现最老？', 'Deeper layers are usually older. Which find is the oldest?'),
      outro: LL('最深的最老，最上面的最新：你像读历史书一样读懂了地层。', "Deepest is oldest, top is newest: you've read the layers like a history book."),
      fine: 1,
      steps: [
        step(3, LL('对了！这片石灰岩约有 3,300 年了：凿墓的工匠在上面画了草图。', 'Right! The limestone flake is about 3,300 years old: a tomb builder sketched on it.'), LL('最老的发现，在最深的那一层。', 'The oldest find is in the deepest layer.')),
        step(2, LL('对了！这枚铜币来自约 2,000 年前的罗马时代，被山洪的泥埋住了。', 'Right! The coin is from Roman times, about 2,000 years ago, buried by a flash flood.'), LL('接下来，是最深那层上面的一层。', 'Next comes the layer just above the deepest one.')),
        step(1, LL('对了！这个罐头是大约 100 年前的发掘队留下的。', 'Right! The tin can was left by excavators about 100 years ago.'), LL('哪一层就在最上面那层的下面？', 'Which layer is just below the top one?')),
        step(0, '', LL('最新的东西在最上面一层。', 'The newest thing is in the top layer.')),
      ],
    });
  }
  draw();
  return () => { clearTimeout(timer); if (inner) inner(); };
}

// Lesson 2: record three finds before they are lifted: square, layer, and the right thing to do first.
function dgRecord(root, done) {
  const COLS = 'ABCDE', CW = 64, RH = 56, GX = 56, GY = 40;
  const LAYERS = [[LL('第 1 层 · 沙土', 'Layer 1 · Sand'), 0, 20], [LL('第 2 层 · 山洪泥', 'Layer 2 · Flood mud'), 20, 50], [LL('第 3 层 · 石灰岩碎片', 'Layer 3 · Limestone chips'), 50, 90]];
  const FINDS = [
    { no: '031', sq: 'C2', depth: 12, name: LL('蓝色釉陶珠', 'Blue faience bead'), icon: (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#3fb6a8" stroke="#1f7a70" stroke-width="2"/><circle cx="${x}" cy="${y}" r="3" fill="#d9c08c"/>`,
      q: LL('拿起它之前，先做什么？', 'Before you lift it, what comes first?'),
      opts: [[LL('和编号牌、比例尺、指北箭头一起拍照', 'Photograph it with its number board, a scale and a north arrow'), ''], [LL('先放进口袋，免得弄丢', "Put it in your pocket so it isn't lost"), LL('发现属于埃及。放进口袋，它就没有记录，也丢掉了自己的故事。', 'Finds belong to Egypt. In a pocket, a find has no record and loses its story.')], [LL('放进水桶里洗一洗', 'Wash it in the water bucket'), LL('清洗是回到营地以后的事，而且不是每件发现都能洗。先拍照记录。', 'Washing comes later at the dig house, and not every find can be washed. Photograph and record it first.')]],
      ok: LL('拍好了：编号、比例尺和北箭头，一样不少。', 'Photographed with its number, a scale and a north arrow.') },
    { no: '032', sq: 'A4', depth: 34, name: LL('彩绘陶片', 'Painted pottery sherd'), icon: (x, y) => `<path d="M${x - 12} ${y - 6}l10-6 14 3 0 12-12 6-12-4z" fill="#d8c3a0" stroke="#8a6a4a" stroke-width="2"/><path d="M${x - 8} ${y}h16" stroke="#3b6fb0" stroke-width="3"/>`,
      q: LL('陶片上的蓝色颜料正在起翘，一碰就会掉。怎么办？', 'The blue paint on it is lifting and could fall off at a touch. What do you do?'),
      opts: [[LL('请工地修复师先来加固', 'Call the site conservator to strengthen it first'), ''], [LL('趁它还没碎，赶快拔出来', 'Pull it out quickly before it breaks'), LL('用力一拔，起翘的颜料就掉光了。脆弱的发现要先请修复师处理。', 'Pull hard and the lifting paint falls off. Fragile finds need the conservator first.')], [LL('用刷子使劲刷，看清颜色', 'Brush it hard to see the colours'), LL('使劲刷会把颜料刷掉。脆弱的东西要最温和地对待。', 'Brushing hard would wipe the paint away. Fragile things need the gentlest care.')]],
      ok: LL('修复师莫娜给颜料加固好了，现在可以安全地拿起来。', 'Mona the conservator has strengthened the paint, so it can be lifted safely.') },
    { no: '033', sq: 'E1', depth: 64, name: LL('印着图章的泥封', 'Clay jar sealing with a stamp'), icon: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="9" fill="#8a5a3a" stroke="#5a3a1a" stroke-width="2"/><rect x="${x - 6}" y="${y - 4}" width="12" height="8" fill="none" stroke="#d9c08c" stroke-width="1.5"/>`,
      q: LL('拍好照了，可以拿起来了。把它装进哪里？', "It's photographed and ready to lift. Where does it go?"),
      opts: [[LL('写好编号、探方格和地层的袋子', 'A bag labelled with its find number, square and layer'), ''], [LL('不写标签的袋子，反正记得住', "A bag with no label: you'll remember"), LL('几百件发现以后，谁也记不住。没有标签，它的位置就永远丢了。', "After hundreds of finds, nobody remembers. With no label, where it came from is lost for ever.")], [LL('和别的发现混在一个大箱子里', 'A big box, mixed with all the other finds'), LL('混在一起，就分不清哪件来自哪里了。每件都要单独装、单独标。', "Mixed together, nobody can tell where each came from. Every find is bagged and labelled on its own.")]],
      ok: LL('装进了标好的袋子，可以送回发掘营地了。', 'Into a labelled bag, ready for the dig house.') },
  ];
  let f = 0, stage = 0, mistakes = 0, timer = 0, lock = false;
  root.innerHTML = `
    <div class="g-head"><b id="rcHead"></b><span>${LL('先记录，再拿起：每件发现都要知道它从哪里来', 'Record first, lift second: every find must keep its place')}</span></div>
    <div class="hang">
      <svg viewBox="0 0 420 300" role="img" aria-label="${LL('从上面看探方：绳子把它分成方格', 'The trench from above: strings divide it into squares')}" id="rcSvg"></svg>
      <div class="hang-side">
        <p class="hg-read" id="rcCard"></p>
        <p class="g-hint" id="rcQ"></p>
        <div class="choices" id="rcOpts"></div>
      </div>
    </div>`;
  const svg = $('#rcSvg', root), card = $('#rcCard', root), qEl = $('#rcQ', root), optsEl = $('#rcOpts', root);
  const sqXY = sq => [GX + COLS.indexOf(sq[0]) * CW + CW / 2, GY + (+sq[1] - 1) * RH + RH / 2];
  function drawMap() {
    let s = `<rect width="420" height="300" fill="#e8d5a6"/><rect x="${GX}" y="${GY}" width="${CW * 5}" height="${RH * 4}" fill="#cdb894" stroke="#8a6a4a" stroke-width="3"/>`;
    for (let i = 0; i <= 5; i++) s += `<path d="M${GX + i * CW} ${GY - 6}v${RH * 4 + 12}" stroke="#ffffff" stroke-width="1.5"/>`;
    for (let i = 0; i <= 4; i++) s += `<path d="M${GX - 6} ${GY + i * RH}h${CW * 5 + 12}" stroke="#ffffff" stroke-width="1.5"/>`;
    for (let i = 0; i < 5; i++) s += `<text x="${GX + i * CW + CW / 2}" y="${GY - 12}" text-anchor="middle" style="font-size:14px">${COLS[i]}</text>`;
    for (let i = 0; i < 4; i++) s += `<text x="${GX - 16}" y="${GY + i * RH + RH / 2 + 5}" text-anchor="middle" style="font-size:14px">${i + 1}</text>`;
    s += `<g transform="translate(396 60)"><path d="M0 -22l8 18h-16z" fill="#c0392b"/><path d="M0 -4v24" stroke="#3b2f2a" stroke-width="2"/><text x="0" y="34" text-anchor="middle" style="font-size:12px">${LL('北', 'N')}</text></g>`;
    FINDS.forEach((d, i) => {
      if (i > f) return;
      const [x, y] = sqXY(d.sq);
      s += d.icon(x, y);
      if (i < f) s += `<text x="${x}" y="${y + 24}" text-anchor="middle" style="font-size:12px">${d.no} ✓</text>`;
      else s += `<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="#c8742c" stroke-width="2.5" stroke-dasharray="5 4"/>`;
    });
    svg.innerHTML = s;
  }
  function render() {
    const d = FINDS[f];
    $('#rcHead', root).textContent = LL(`记录发现 · 第 ${f + 1} / ${FINDS.length} 件`, `Recording · find ${f + 1} of ${FINDS.length}`);
    const val = (k, v) => (stage > k ? `<b>${v}</b>` : LL('？', '?')), row = (k, v) => `<br>${k}${LL('：', ': ')}${v}`;
    const L = LAYERS.find(([, a, b]) => d.depth >= a && d.depth < b);
    card.innerHTML = `${LL('发现编号', 'Find no.')} <b>${d.no}</b> · ${d.name}` + row(LL('探方格', 'Square'), val(0, d.sq)) + row(LL('深度', 'Depth'), `${d.depth} ${LL('厘米', 'cm')}`) + row(LL('地层', 'Layer'), val(1, L[0]));
    let opts, q;
    if (stage === 0) {
      q = LL('它在哪一格？先看上面的字母，再看左边的数字。', 'Which square is it in? Read the letter along the top, then the number down the side.');
      const c = COLS.indexOf(d.sq[0]), r = +d.sq[1];
      const near = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1], [c + 1, r + 1], [c - 1, r - 1]].filter(([a, b]) => a >= 0 && a < 5 && b >= 1 && b <= 4).slice(0, 3).map(([a, b]) => COLS[a] + b);
      opts = shuffle([[d.sq, ''], ...near.map(s => [s, LL(`不对，${s} 不是它所在的格子。看看它正上方的字母和左边的数字。`, `Not ${s}. Look straight up to its letter, then across to its number.`)])]);
    } else if (stage === 1) {
      q = LL(`它在地面下 ${d.depth} 厘米。属于哪一层？（第 1 层 0–20 厘米，第 2 层 20–50 厘米，第 3 层 50–90 厘米）`, `It is ${d.depth} cm below the surface. Which layer is that? (Layer 1: 0–20 cm, Layer 2: 20–50 cm, Layer 3: 50–90 cm)`);
      opts = LAYERS.map(([n, a, b]) => [n, d.depth >= a && d.depth < b ? '' : LL(`${n}是 ${a}–${b} 厘米。${d.depth} 厘米在哪个范围里？`, `${n} is ${a}–${b} cm. Which range does ${d.depth} cm fall in?`)]);
    } else { q = d.q; opts = shuffle(d.opts.slice()); }
    qEl.textContent = q;
    optsEl.innerHTML = opts.map(([t, why], i) => `<button class="choice" data-i="${i}">${t}</button>`).join('');
    optsEl.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => pick(b, opts[+b.dataset.i][1])));
    lock = false;
  }
  function pick(b, why) {
    if (lock || b.disabled) return;
    if (why) { mistakes++; sfx.bad(); shake(b); b.classList.add('wrong'); b.disabled = true; qEl.textContent = why; peek(qEl); return; }
    lock = true; sfx.good(); b.classList.add('right');
    optsEl.querySelectorAll('.choice').forEach(x => { x.disabled = true; });
    const d = FINDS[f];
    if (stage < 2) { stage++; timer = setTimeout(render, 700); return; }
    const last = f === FINDS.length - 1, msg = d.ok + (last ? LL('三件发现都记录好了：在哪一格、哪一层、怎样拿起，一清二楚。', ' All three finds are recorded: square, layer and how they were lifted.') : '');
    qEl.innerHTML = `<b class="okc">${LL('记录完成！', 'Recorded!')}</b> ${msg}`; peek(qEl);
    timer = setTimeout(() => { if (last) { done(score(mistakes, 0, 2)); return; } f++; stage = 0; drawMap(); render(); }, readTime(msg));
  }
  drawMap(); render();
  return () => clearTimeout(timer);
}

// Lesson 3: date the finds from their clues.
function dgDate(root, done) {
  const ITEMS = shuffle([
    { name: LL('泥封', 'Clay jar sealing'), clue: LL('上面印着国王拉美西斯二世的名字', 'Stamped with the name of King Ramesses II'), a: 'nk', why: LL('拉美西斯二世是新王国时期的国王，离现在三千多年。', 'Ramesses II was a New Kingdom king, over 3,000 years ago.') },
    { name: LL('陶罐碎片', 'Pottery sherd'), clue: LL('淡黄色的陶土，画着蓝色的花纹', 'Pale clay painted with blue patterns'), a: 'nk', why: LL('画蓝色花纹的陶器，是新王国时期流行的款式。', 'Blue-painted pottery was a New Kingdom fashion.') },
    { name: LL('石灰岩片', 'Limestone flake'), clue: LL('上面有修墓工匠画的草图和记的账', "A tomb builder's sketch and notes on it"), a: 'nk', why: LL('修建帝王陵墓的工匠生活在新王国时期，他们常把石灰岩片当作草稿纸。', 'The workmen who built the royal tombs lived in the New Kingdom. They used limestone flakes like notepads.') },
    { name: LL('铜币', 'Coin'), clue: LL('一面印着罗马皇帝的头像', "A Roman emperor's head on one side"), a: 'gr', why: LL('印着罗马皇帝头像的钱币，来自罗马时期。', "Coins with a Roman emperor's head come from Roman times.") },
    { name: LL('墓墙上刻的字', 'Words scratched on a tomb wall'), clue: LL('用古希腊文写的一个旅行者的名字', "A traveller's name written in ancient Greek"), a: 'gr', why: LL('两千多年前，希腊和罗马的游客就来参观这些墓，还刻下了自己的名字。', 'Over 2,000 years ago, Greek and Roman tourists visited these tombs and scratched their names on the walls.') },
    { name: LL('陶油灯', 'Clay oil lamp'), clue: LL('小小的圆形陶灯，有一个放灯芯的嘴', 'A small round clay lamp with a spout for the wick'), a: 'gr', why: LL('这种小陶油灯在罗马时期很常见。', 'Little clay oil lamps like this were common in Roman times.') },
    { name: LL('一页旧报纸', 'A page of newspaper'), clue: LL('印着 1920 年代的日期', 'Printed with a date in the 1920s'), a: 'mod', why: LL('它来自大约 100 年前的发掘时期，那时也有很多考古队在这里工作。', 'It comes from the time of the big excavations here, about 100 years ago.') },
    { name: LL('塑料瓶盖', 'Plastic bottle cap'), clue: LL('蓝色的塑料', 'Made of blue plastic'), a: 'mod', why: LL('塑料一百多年前才被发明出来。这是最近有人掉的！', 'Plastic was only invented a little over 100 years ago. Someone dropped this recently!') },
  ]);
  return judgeDrill(root, done, {
    head: (i, n) => LL(`给发现定年代 · 第 ${i + 1} / ${n} 件`, `Dating the finds · find ${i + 1} of ${n}`),
    sub: LL('看线索，判断它来自哪个时期', 'Use the clue to decide which time it comes from'),
    items: ITEMS, fine: 2,
    opts: [
      { id: 'nk', name: LL('新王国时期', 'New Kingdom'), sub: LL('约 3,500–3,000 年前', 'about 3,500–3,000 years ago'), color: OCHRE },
      { id: 'gr', name: LL('希腊罗马时期', 'Greek & Roman times'), sub: LL('约 2,300–1,600 年前', 'about 2,300–1,600 years ago'), color: '#3559b8' },
      { id: 'mod', name: LL('近现代', 'Modern times'), sub: LL('最近 200 年', 'the last 200 years'), color: '#5d6d7e' },
    ],
    card: o => `<div class="qa"><p class="qa-k">${LL('发掘营地 · 文物整理室', 'Dig house · Finds room')}</p><h4>${o.name}</h4><dl><dt>${LL('线索', 'Clue')}</dt><dd class="v">${o.clue}</dd></dl></div>`,
    answer: o => o.a,
    why: o => o.why,
    prompt: () => LL('这件发现来自哪个时期？', 'Which time does this find come from?'),
  });
}

// Supervisor course: plan a dig season, then its end when the heat arrives.
const dgSeason = (root, done) => pickDrill(root, done, {
  unit: '周', qty: n => `${n} week${n === 1 ? '' : 's'}`, // i18n-ok: unit only builds the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('凉爽的发掘季开始了', 'The cool season begins'), sub: LL('从秋天到春天，一共 10 周', '10 weeks, from autumn to spring'), cap: 10, slack: 1,
      tip: LL('先选必须做的：许可、安全、发掘和记录。再用剩下的时间挑别的。', 'Pick the musts first: the permit, safety, the dig itself and recording. Then fill the rest.'),
      cards: [
        { name: LL('拿到许可，和文物部门的督察商定计划', 'Get the permit and agree the plan with the antiquities inspector'), why: LL('规定：挖之前必须做', 'Rule: before any digging'), cost: 1, must: LL('没有许可就不能挖。在埃及，每次发掘都要得到文物部门的批准。', "No permit, no digging. Every dig in Egypt needs permission from the antiquities authority.") },
        { name: LL('搭好遮阳棚，准备饮用水和急救箱', 'Set up shade, drinking water and first aid'), why: LL('队员要在沙漠里工作', 'The team works in the desert'), cost: 1, must: LL('在沙漠的烈日下，大家的安全永远第一。', "In the desert sun, everyone's safety comes first.") },
        { name: LL('一层一层地挖 1 号探方', 'Dig Trench 1, layer by layer'), why: LL('许可批准的工作', 'The work the permit is for'), cost: 4, must: LL('这是整个发掘季计划要做的工作。', 'This is the work the whole season was planned for.') },
        { name: LL('给每件发现编号、拍照、入库', 'Number, photograph and store every find'), why: LL('每件发现都要有记录', 'Every find needs a record'), cost: 2, must: LL('没有记录的发现，就丢了它的故事。', 'A find without a record loses its story.') },
        { name: LL('再开一个 2 号探方', 'Open a second trench'), why: LL('很诱人，但工作量很大', 'Exciting, but a big job'), cost: 3 },
        { name: LL('拍一部发掘的电视节目', 'Film a TV programme about the dig'), why: LL('电视台想来拍', 'A TV crew asked to come'), cost: 2 },
        { name: LL('给卢克索的学生办开放日', 'Open day for pupils from Luxor'), why: LL('当地学校想来参观', 'Local schools want to visit'), cost: 1 },
        { name: LL('帮修复师检查墓里的壁画', 'Help the conservators check the tomb paintings'), why: LL('对古墓很有用', 'Useful for the tomb'), cost: 2 },
      ],
      done: LL('必须做的都排上了，发掘季还留出了一点有意义的事。', 'All the musts are in, and the season still has room for something worthwhile.') },
    { title: LL('春天到了，天越来越热', "Spring: it's getting hot"), sub: LL('这个发掘季只剩 4 周了', 'Only 4 weeks left this season'), cap: 4, slack: 1,
      tip: LL('发掘季要安全地收尾。大家回家之前，什么事一定要做完？', 'The season must end safely. What has to be done before the team goes home?'),
      cards: [
        { name: LL('把探方盖好、保护起来', 'Cover and protect the trench'), why: LL('大风和山洪会毁掉敞开的探方', 'Wind and floods damage open trenches'), cost: 1, must: LL('敞开的探方会被风沙、山洪和行人破坏，要保护到下个发掘季。', 'An open trench can be damaged by wind, floods and people. Protect it until next season.') },
        { name: LL('把发现装箱，清单交给督察', 'Pack the finds and give the list to the inspector'), why: LL('文物属于埃及', 'The finds belong to Egypt'), cost: 1, must: LL('每件发现都留在埃及的库房里，完整的清单要交给文物部门的督察。', "Every find stays in Egypt, in a store, with a full list for the antiquities inspector.") },
        { name: LL('写好发掘季报告', 'Write the season report'), why: LL('把发现分享给大家', 'Share what was found'), cost: 1, must: LL('报告让大家知道这一季发现了什么，知识才不会丢失。', "The report tells everyone what was found, so the knowledge isn't lost.") },
        { name: LL('挖完 1 号探方的最后一层', 'Finish the last layer in Trench 1'), why: LL('就差一点了', 'Nearly done'), cost: 1 },
        { name: LL('开始寻找一座新的墓门', 'Start searching for a new tomb door'), why: LL('工作量很大', 'A big job'), cost: 3 },
        { name: LL('给卢克索的学生办开放日', 'Open day for pupils from Luxor'), why: LL('当地学校想来参观', 'Local schools want to visit'), cost: 1 },
      ] },
  ],
  outro: LL('许可和安全第一，每件发现都有记录，工地也保护好了——这就是发掘领队安排发掘季的办法。', "Permit and safety first, every find recorded, the site protected: that's how a field director runs a season."),
});

export const courses = [
  { name: LL('一层一层地挖', 'Dig in Layers'), tag: LL('发掘探方', 'Excavation Trench'), run: dgLayers,
    rank: LL('见习考古队员', 'Dig Trainee'), quiz: { q: LL('考古学家为什么一次只挖一层？', 'Why do archaeologists dig one layer at a time?'), opts: [LL('让每一层的发现和它们的故事分开', "To keep each layer's finds and their story apart"), LL('因为这样挖得最快', "Because it's the fastest way"), LL('为了让探方看起来整齐', 'To make the trench look tidy')], a: 0, why: LL('每一层代表一段不同的时间。混在一起挖，故事就乱了。', 'Each layer is a different time. Mix them up and the story gets mixed up too.') },
    learn: LL('泥土和沙子会一层层地堆起来，就像一本书的书页：最老的在最下面，最新的在最上面。考古学家从上往下，一次只挖一层，把每一层的发现分开装好。这样就能知道哪些东西更老、哪些更新。', 'Layers pile up over time like the pages of a book: the oldest at the bottom, the newest on top. Archaeologists dig from the top down, one layer at a time, and keep the finds from each layer apart. Then they can tell which finds are older and which are newer.'),
    task: LL('从上往下，一层一层地挖开探方。再把找到的发现从最老排到最新。', 'Dig the trench from the top down, one layer at a time. Then put the finds in order from oldest to newest.'),
    recap: LL('从上往下，一次一层。一般来说，越深越古老。', 'Top down, one layer at a time. Deeper usually means older.') },
  { name: LL('记录一件发现', 'Record a Find'), tag: LL('探方网格', 'String Grid'), run: dgRecord,
    rank: LL('现场记录员', 'Site Recorder'), quiz: { q: LL('你在探方里发现了一颗漂亮的珠子。第一件事做什么？', 'You find a beautiful bead in the trench. What do you do first?'), opts: [LL('先别动它，记下它在哪里', 'Leave it in place and record where it is'), LL('拿起来给朋友们看', 'Pick it up and show your friends'), LL('放进口袋，免得弄丢', "Put it in your pocket so it's safe")], a: 0, why: LL('它在哪里也是它故事的一部分。先记下探方格、深度，拍好照片，然后才拿起来。', "Where it lies is part of its story. Record the square and depth and take a photo first. Only then lift it.") },
    learn: LL('一件发现离开泥土之前，考古队要先记下它的准确位置：在绳子网格的哪一格、有多深、属于哪一层。然后和编号牌、比例尺、指北箭头一起拍照，再小心地拿起来，装进写好标签的袋子。没有记录的发现，就丢了一半的故事。', 'Before a find leaves the ground, the team records exactly where it was: which square of the string grid, how deep, and which layer. It is photographed with its find number, a scale and a north arrow, then lifted carefully into a labelled bag. A find with no record has lost half its story.'),
    task: LL('记录 3 件发现：它在哪一格、哪一层，拿起来之前该做什么。', 'Record 3 finds: their square, their layer, and what to do before lifting them.'),
    recap: LL('探方格 → 地层 → 带编号、比例尺和北箭头拍照 → 装进标好的袋子。', 'Square → layer → photo with number, scale and north arrow → labelled bag.') },
  { name: LL('给发现定年代', 'Date the Finds'), tag: LL('发掘营地', 'Dig House'), run: dgDate,
    rank: LL('田野考古学家', 'Field Archaeologist'), quiz: { q: LL('你在一层土里找到一枚罗马皇帝头像的铜币。这说明这一层……', "You find a coin with a Roman emperor's head in a layer. What does that tell you about the layer?"), opts: [LL('是罗马时期或者更晚才形成的', 'It formed in Roman times or later'), LL('比金字塔还古老', 'It is older than the pyramids'), LL('铜币什么也说明不了', 'A coin tells you nothing')], a: 0, why: LL('一层土不可能比它里面最新的东西更老。里面有罗马铜币，它就是罗马时期或者更晚形成的。', "A layer can't be older than the newest thing in it. With a Roman coin inside, it formed in Roman times or later.") },
    learn: LL('发现是判断年代的线索。国王的名字这样的文字能告诉我们时间；陶器的流行款式、印着统治者头像的钱币也能；塑料这样的现代材料，一看就知道是最近的。考古学家会把很多线索放在一起比较，再判断一层土是什么时候形成的。', "Finds are clues to age. Writing, like a king's name, can give a date; so can fashions in pottery and coins with rulers' heads; and modern materials like plastic are clearly recent. Archaeologists compare many clues before deciding when a layer formed."),
    task: LL('看 8 件发现和它们的线索：它们来自哪个时期？', 'Look at 8 finds and their clues. Which time does each come from?'),
    recap: LL('国王的名字、陶器的款式、钱币、文字、塑料和报纸：每件发现都是时间的线索。', "Kings' names, pottery fashions, coins, writing, plastic and newspaper: every find is a clue to its time.") },
  { name: LL('安排发掘季', 'Plan the Season'), tag: LL('发掘季计划', 'Season Planning'), run: dgSeason,
    rank: LL('发掘领队', 'Field Director'), quiz: { q: LL('在帝王谷，考古队一般什么时候发掘？', 'When does a dig team in the Valley of the Kings usually work?'), opts: [LL('一年里比较凉爽的几个月', 'In the cooler months of the year'), LL('夏天最热的几个星期', 'In the hottest weeks of summer'), LL('只在半夜', 'Only at midnight')], a: 0, why: LL('夏天太热，在户外挖掘不安全。大部分发掘季都安排在凉爽的月份，而且太阳一升起就开工。', "Summer is too hot to dig safely. Most seasons run in the cooler months, starting at sunrise.") },
    learn: LL('发掘领队要安排整个发掘季。先排必须做的：拿到许可、和文物部门的督察商定计划；保证安全（遮阳、饮水、急救）；记录和保存每件发现。发掘季结束前，一定要保护好探方、交好清单、写好报告。剩下的时间，才留给别的好主意。', 'The field director plans the whole season. The musts come first: the permit and a plan agreed with the antiquities inspector; safety (shade, water, first aid); and recording and storing every find. Before the season ends, the trench must be protected, the finds list handed over and a report written. Only then do other good ideas get time.'),
    task: LL('排两份发掘季计划：必须做的不能漏，时间也不能超。', "Plan two parts of a dig season: leave out no must, and don't go over the weeks you have."),
    recap: LL('许可和安全第一，每件发现都要记录，收尾时保护好工地，再安排其他好主意。', 'Permit and safety first, record every find, protect the site at the end, then add what fits.') },
];
