// Bibliotheca Alexandrina · Egyptologist: the library building (layout and props), the mentor's outfit and the four lessons.
import * as THREE from '../../three.js';
import { soft } from '../../toon.js';
import { box, cyl, sph, sign, canvasTex, glowMat } from '../../builds.js';
import { LL, EN } from '../../i18n.js';
import { H, FONT, seeded, floorMat, artBits, seatPerson } from '../../rooms.js';
import { judgeDrill, pickDrill, score, shake, peek, readTime, $ } from '../../games.js';
import { sfx } from '../../audio.js';

// ===================== hieroglyphs, drawn once and used on the walls and in the lessons =====================
// Each sign sits in a 40 × 40 box, facing left (so a line of them is read from left to right).
// f: filled shape, s: lines, w: line width, e: little light eyes
const GLY = {
  a: { n: LL('秃鹫', 'vulture'), f: 'M11 8c-3 0-6 2-6 5h5c0 2 1 3 2 4l1 6c1 7 6 11 13 12l10 2-3-5c-5-2-9-6-11-12-2-6-5-11-11-12z', s: 'M17 34l-2 5M22 35v4M12 39h6M20 39h5' },
  b: { n: LL('脚', 'foot'), f: 'M13 4h6v24h11c4 0 6 2 6 5v3H13z' },
  d: { n: LL('手', 'hand'), f: 'M3 17h21c6 0 10 2 12 4 1 2 0 3-2 3h-7v2c0 1-1 2-2 2H3z', s: 'M22 17c1-3 3-5 6-5' },
  f: { n: LL('角蝰蛇', 'horned viper'), f: 'M5 25c0-5 3-7 6-7s6 2 6 6v2h17c2 0 3 1 3 2.5S36 31 34 31H7c-1 0-2-1-2-2z', s: 'M8 19l-2-5M13 18l1-5' },
  i: { n: LL('芦苇叶', 'reed leaf'), f: 'M17 38c-1-11 0-23 4-34 3 6 3 12 2 18-1 6-2 11-3 16z', s: 'M20 16c-4 1-7 4-8 7' },
  k: { n: LL('篮子', 'basket'), f: 'M3 19h30c0 9-7 15-15 15S3 28 3 19z', s: 'M30 21c6 0 7 7 2 9' },
  l: { n: LL('狮子', 'lion'), f: 'M5 32c0-8 3-15 8-15 4 0 6 2 7 5h10c4 0 7 3 7 7v3z', s: 'M36 28c3-2 3-7 0-9M9 18l-1-3' },
  m: { n: LL('猫头鹰', 'owl'), f: 'M14 5c-4 0-7 3-7 7 0 3 1 5 3 6-2 3-3 7-3 11 0 5 3 8 8 8h12l5 2c0-4-2-7-4-10-2-6-5-11-9-14 1-1 1-3 1-4 0-4-3-6-6-6z', e: [[11, 11], [17, 11]], s: 'M14 37v2M19 37v2' },
  n: { n: LL('水波', 'water'), s: 'M3 21l4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4', w: 3.2 },
  p: { n: LL('凳子', 'stool'), f: 'M7 15h26v11H7z' },
  r: { n: LL('嘴巴', 'mouth'), f: 'M4 20c8-7 24-7 32 0-8 7-24 7-32 0z' },
  s: { n: LL('折叠的布', 'folded cloth'), f: 'M16 14h8v23h-8z', s: 'M18 14c-5-2-4-9 2-9s6 6 2 9' },
  t: { n: LL('面包', 'bread'), f: 'M8 30c0-8 5-14 12-14s12 6 12 14z' },
  w: { n: LL('小鹌鹑', 'quail chick'), f: 'M12 8c-3 0-5 2-5 5h4l2 4c-3 3-5 8-3 12 2 4 6 5 11 5h9l-7-7c-1-5-4-10-7-13 0-4-2-6-4-6z', s: 'M16 34l-1 5M21 34l1 5' },
};
const SOUND = { a: 'a', b: 'b', d: 'd', f: 'f', i: 'i', k: 'k', l: 'l', m: 'm', n: 'n', p: 'p', r: 'r', s: 's', t: 't', w: 'w/u' };
// number signs: a stroke is 1, a cattle hobble (∩) 10, a coil of rope 100, a lotus 1,000
const NUM = {
  1: { s: 'M20 6v28', w: 4 },
  10: { s: 'M10 34V20c0-8 4-12 10-12s10 4 10 12v14', w: 4 },
  100: { s: 'M20 37V25c-6 0-10-4-10-9s4-9 10-9 9 4 9 9-3 7-7 7-5-2-5-5 2-4 4-4', w: 3.2 },
  1000: { f: 'M20 4c-5 3-7 8-6 13l6-2 6 2c1-5-1-10-6-13z', s: 'M20 15v22M20 31c-4-1-7-4-8-8M20 27c4 0 7-3 8-6', w: 2.8 },
};
const INK = '#3b2a1a';
const paths = (G, c = INK) => `${G.f ? `<path d="${G.f}" fill="${c}"/>` : ''}${G.s ? `<path d="${G.s}" fill="none" stroke="${c}" stroke-width="${G.w || 2.6}" stroke-linecap="round" stroke-linejoin="round"/>` : ''}${(G.e || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#f6ecd2"/>`).join('')}`;
const glyphAt = (G, x, y, size, c) => `<g transform="translate(${x} ${y}) scale(${size / 40})">${paths(G, c)}</g>`;
// the same signs on a canvas (wall boards in the building)
function glyphTo(x, G, px, py, size, c = INK, eye = '#f6ecd2') {
  x.save(); x.translate(px, py); x.scale(size / 40, size / 40);
  x.fillStyle = c; x.strokeStyle = c; x.lineWidth = G.w || 2.6; x.lineCap = 'round'; x.lineJoin = 'round';
  if (G.f) x.fill(new Path2D(G.f));
  if (G.s) x.stroke(new Path2D(G.s));
  if (G.e) { x.fillStyle = eye; for (const [ex, ey] of G.e) { x.beginPath(); x.arc(ex, ey, 1.8, 0, 7); x.fill(); } }
  x.restore();
}
// a number written the Egyptian way, biggest signs first: [svg, width]
function numSvg(n, x0, y0, s = 1, c = INK) {
  let out = '', x = x0;
  for (const v of [1000, 100, 10, 1]) {
    const k = Math.floor(n / v) % 10;
    for (let i = 0; i < k; i++) { out += glyphAt(NUM[v], x, y0, 40 * s, c); x += (v === 1 ? 11 : v === 10 ? 24 : 28) * s; }
    if (k) x += 8 * s;
  }
  return [out, x - x0];
}
// quick joined-up strokes: how demotic (and hieratic) handwriting looks to a beginner
const DEMOTIC = 'M6 30c6-14 12 6 18-4s4-16 10-6 6 12 12 2M54 18c4 10 10 14 16 6M76 34c6-20 16-20 20-6s6 6 12-4M116 22l6 12c4-10 10-12 16-2M144 30c4-14 16-14 20 0s10 4 14-8M184 16c2 10-2 18 6 18s8-12 14-10M212 32c8-6 6-16 14-14s2 14 10 12';
const GREEK = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'; // i18n-ok: letters drawn on the stone, not words
const glyphKeys = Object.keys(GLY);

// ===================== the building =====================
// A day of old books, round the Great Reading Hall in the middle: ① a torn page is mended in the conservation lab →
// ② it is kept safe in the rare books room → ③ it is photographed in the digitisation lab → ④ researchers read it in
// the ancient texts study → ⑤ translators turn it into today's languages in the reading hall → ⑥ the best finds go on
// show in the scripts gallery → ⑦ and in the lecture corner everyone learns to write like an ancient scribe.
// The reading hall steps up in four wide terraces toward the back, like the real one under its sloping roof.
const TER = [[-1, 0.3], [-5, 0.6], [-9, 0.9], [-13, 1.2]]; // [front edge z, floor height]

export const layout = {
  size: [44, 34], door: 0, wall: '#efe7d8', outer: 'plain', accent: '#3559b8',
  rooms: [
    [LL('入口大厅', 'Entrance Hall'), -10, 7, 10, 17, 'stone', '#e6dfd2'], [LL('讲座角', 'Lecture Corner'), -22, 7, -10, 17, 'wood', '#cfa978'], [LL('文字展厅', 'Scripts Gallery'), 10, 7, 22, 17, 'stone', '#ddd2bf'],
    [LL('手稿珍本室', 'Manuscripts & Rare Books'), -22, -4, -10, 7, 'carpet', '#8a3a44'], [LL('大阅览厅', 'Great Reading Hall'), -10, -17, 10, 7, 'wood', '#c9a57a'], [LL('古文字研究室', 'Ancient Texts Study'), 10, -4, 22, 7, 'wood', '#b99468'],
    [LL('手稿修复室', 'Conservation Lab'), -22, -17, -10, -4, 'tile', '#e6eaea'], [LL('数字化实验室', 'Digitisation Lab'), 10, -17, 22, -4, 'grid', '#cfd3d8'],
  ],
  walls: [
    [-22, 7, 22, 7, -16, 0, 16],
    [-10, -17, -10, 17, 1.5, 12], [10, -17, 10, 17, 1.5, 12],
    [-22, -4, -10, -4, -16], [10, -4, 22, -4, 16],
  ],
  glass: [[-10, 7, 10, 7]],
  // the reading hall's terraces, each a step higher toward the back
  lift: (x, z) => (x > -10 && x < 10 && z < -1 ? (z >= -5 ? 0.3 : z >= -9 ? 0.6 : z >= -13 ? 0.9 : 1.2) : 0),
  props(K) {
    const A = artBits(K), tx = A.text, { at, P, solid, round } = K;
    const step = (x, z, text, bg, ry = 0, y = 2.8) => K.board(x, y, z, { ry, w: 3.2, h: 0.5, text, bg, fg: '#ffffff' });
    const C = ['#8a6a4a', '#7a2f3a', '#2a8c84', '#3559b8', '#c0457a', '#d9a441', '#5aac5f'];
    const brassM = A.brassM, warmM = glowMat('#ffe2a0', 0.8), shadeM = soft({ color: '#2f7a4a', roughness: 0.35 });
    const glassM = soft({ color: '#cfeaf4', transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false });
    const papyrusC = '#e3cf9c', woodC = '#a8784a', darkWood = '#4a2f1e';
    const D = {
      info: { skin: 2, hair: 'none', head: 'tudung', hat: '#3559b8', outfit: '#f4f1ea', pants: '#2b2f3a', jacket: '#3559b8' },
      v1: { skin: 0, hair: 'long', hairColor: '#c9a66b', outfit: '#5fb3a1', pants: '#3a3f4b', hold: 'camera', bag: true },
      v2: { skin: 1, hair: 'short', hairColor: '#2f2523', outfit: '#e8694f', pants: '#2b3445' },
      v3: { skin: 3, hair: 'short', hairColor: '#cfcfcf', outfit: '#f4f1ea', pants: '#5d6d7e', extra: 'glasses' },
      v4: { skin: 2, hair: 'none', head: 'tudung', hat: '#c0457a', outfit: '#f6e3c3', pants: '#4a3f35', bag: true },
      boy: { skin: 2, hair: 'spiky', hairColor: '#2f2523', outfit: '#f2b632', pants: '#2a4d8f', age: 'kid' },
      kids: [
        { skin: 2, hair: 'twin', hairColor: '#2f2523', outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 3, hair: 'short', hairColor: '#2f2523', outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 2, hair: 'none', head: 'tudung', hat: '#ffffff', outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 1, hair: 'spiky', hairColor: '#4a3a33', outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 3, hair: 'long', hairColor: '#2f2523', outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
      ],
      teacher: { skin: 2, hair: 'bun', hairColor: '#2f2523', outfit: '#9fd4c9', pants: '#3a3f4b', hold: 'clipboard' },
      readers: [
        { skin: 2, hair: 'short', hairColor: '#2f2523', outfit: '#4d8ff0', pants: '#2b3445' },
        { skin: 2, hair: 'none', head: 'tudung', hat: '#7a2f5e', outfit: '#f4f1ea', pants: '#3a3f4b' },
        { skin: 3, hair: 'short', hairColor: '#2f2523', outfit: '#f4f1ea', pants: '#3b4252', extra: 'glasses' },
        { skin: 0, hair: 'long', hairColor: '#c9a66b', outfit: '#9b6fe0', pants: '#2b3445' },
        { skin: 1, hair: 'bun', hairColor: '#2f2523', outfit: '#5aac5f', pants: '#3a3f4b', extra: 'glasses' },
        { skin: 4, hair: 'short', hairColor: '#2f2523', outfit: '#e9a21f', pants: '#2b3445' },
        { skin: 2, hair: 'none', head: 'tudung', hat: '#2a8c84', outfit: '#e9e2cf', pants: '#4a3f55' },
        { skin: 3, hair: 'short', hairColor: '#a7a7a7', outfit: '#7a5a3c', pants: '#3b4252', extra: 'glasses' },
      ],
      cons2: { skin: 2, hair: 'long', hairColor: '#2f2523', outfit: '#d7e6f5', pants: '#3b4252', coat: '#ffffff', extra: 'glasses' },
      dig2: { skin: 1, hair: 'short', hairColor: '#4a3a33', outfit: '#2a8c84', pants: '#2b2f3a' },
      tech: { skin: 2, hair: 'none', head: 'tudung', hat: '#3b4252', outfit: '#d7e6f5', pants: '#2b2f3a' },
      scholar: { skin: 3, hair: 'short', hairColor: '#cfcfcf', outfit: '#e9e2cf', pants: '#4a3f35', extra: 'glasses' },
      rare: { skin: 1, hair: 'long', hairColor: '#4a3a33', outfit: '#c94f6d', pants: '#3b4252', extra: 'glasses' },
    };
    // a canvas drawing laid flat on a table or in a case
    const flat = (g, w, d, y, draw, glow = 0) => {
      const t = canvasTex(Math.round(w * 200), Math.round(d * 200), draw);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), soft({ map: t, roughness: 0.7, ...(glow ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow } : {}) }));
      m.rotation.x = -H; m.position.y = y; g.add(m); return m;
    };
    const papyrusBg = (x, w, h, seed = 3) => {
      x.fillStyle = papyrusC; x.fillRect(0, 0, w, h);
      const r = seeded(seed);
      x.lineWidth = 1;
      for (let i = 0; i < 46; i++) { x.strokeStyle = r() < 0.5 ? 'rgba(150,110,50,0.25)' : 'rgba(255,245,215,0.35)'; x.beginPath(); const y = r() * h; x.moveTo(0, y); x.lineTo(w, y + (r() - 0.5) * 4); x.stroke(); }
      for (let i = 0; i < 18; i++) { x.strokeStyle = 'rgba(150,110,50,0.15)'; x.beginPath(); const px = r() * w; x.moveTo(px, 0); x.lineTo(px + (r() - 0.5) * 4, h); x.stroke(); }
    };
    const bookPages = (x, w, h, accent = '#7a2f3a') => {
      // an open old book seen from above: two pages, lines of writing and a painted border
      x.fillStyle = '#5a3a26'; x.fillRect(0, 0, w, h);
      for (const s of [0, 1]) {
        const px = w * (0.04 + s * 0.48), pw = w * 0.44;
        x.fillStyle = '#f1e6c8'; x.fillRect(px, h * 0.08, pw, h * 0.84);
        x.strokeStyle = accent; x.lineWidth = 3; x.strokeRect(px + pw * 0.07, h * 0.15, pw * 0.86, h * 0.7);
        x.fillStyle = '#3b2a1a';
        for (let i = 0; i < 8; i++) x.fillRect(px + pw * 0.14, h * (0.22 + i * 0.075), pw * (i === 7 ? 0.4 : 0.72), 2);
        if (!s) { x.fillStyle = '#d9a441'; x.beginPath(); x.arc(px + pw * 0.2, h * 0.27, h * 0.06, 0, 7); x.fill(); x.fillStyle = '#3559b8'; x.beginPath(); x.arc(px + pw * 0.2, h * 0.27, h * 0.03, 0, 7); x.fill(); }
      }
    };
    const screenOf = draw => { const t = canvasTex(256, 160, draw); return soft({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.4 }); };
    const pageScreen = screenOf((x, w, h) => { x.fillStyle = '#1e2a3a'; x.fillRect(0, 0, w, h); x.save(); x.translate(w * 0.08, h * 0.12); bookPages(x, w * 0.84, h * 0.76, '#d9a441'); x.restore(); });
    const papyrusScreen = screenOf((x, w, h) => { x.fillStyle = '#1e2a3a'; x.fillRect(0, 0, w, h); x.save(); x.translate(w * 0.1, h * 0.15); papyrusBg(x, w * 0.8, h * 0.7, 9); ['m', 'n', 'i', 'w', 'r', 't'].forEach((k, i) => glyphTo(x, GLY[k], i * w * 0.13 + 6, h * 0.18, h * 0.32)); x.restore(); });
    const papyrusPlant = (x, z) => {
      // papyrus, the reed the ancient Egyptians made their writing sheets from
      const g = at(x, z), r = seeded(Math.abs(Math.round(x * 5 + z * 3)) + 40);
      P(g, cyl(0.3, 0.24, 0.5, 12), '#b5832e', 0, 0.25, 0);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9, o = 0.04 + r() * 0.12, hh = 1.0 + r() * 0.7, sx = Math.sin(a) * o, sz = Math.cos(a) * o;
        P(g, cyl(0.012, 0.02, hh, 5), '#4f8f3a', sx, 0.5 + hh / 2, sz);
        P(g, sph(0.16, 8, 6), '#7fbf55', sx, 0.52 + hh, sz, { s: [1, 0.4, 1] });
      }
      round(x, z, 0.32);
    };
    const shelf = (x, z, ry, o = {}) => {
      // shelves of books (or archive boxes); the seed is kept positive so every spine gets a colour
      const { w = 3.2, h = 2.1, d = 0.45, frame = woodC, boxes = false } = o, g = at(x, z, ry), rows = Math.max(2, Math.round(h / 0.48));
      const r = seeded(Math.abs(Math.round(x * 7 + z * 13)) + 3);
      const pal = o.pal || (boxes ? ['#c9b48a', '#d8c49a', '#b9a47a'] : ['#e8694f', '#4d8ff0', '#f2b632', '#2a9d8f', '#9b6fe0', '#7a2f3a']);
      for (const s of [-1, 1]) P(g, box(0.06, h, d), frame, s * (w / 2 - 0.03), h / 2, 0);
      P(g, box(w, h, 0.03), o.back || frame, 0, h / 2, -d / 2 + 0.015);
      for (let i = 0; i <= rows; i++) P(g, box(w, 0.04, d), frame, 0, 0.05 + i * (h - 0.06) / rows, 0);
      if (o.cornice) P(g, box(w + 0.12, 0.1, d + 0.06), frame, 0, h + 0.05, 0);
      for (let i = 0; i < rows; i++) {
        let px = -w / 2 + 0.08; const y0 = 0.07 + i * (h - 0.06) / rows, room = (h - 0.06) / rows - 0.06;
        while (px < w / 2 - (boxes ? 0.5 : 0.16)) {
          const bw = boxes ? 0.34 + r() * 0.08 : 0.07 + r() * 0.06, bh = Math.min(room, boxes ? 0.3 : 0.26 + r() * 0.12);
          P(g, box(bw, bh, d - 0.1), pal[Math.floor(r() * pal.length)], px + bw / 2, y0 + bh / 2, 0.02);
          px += bw + (boxes ? 0.04 : 0.008);
        }
      }
      solid(x, z, w, d, ry);
      return g;
    };
    const oldShelf = (x, z, ry, w = 3.2, h = 2.4) => shelf(x, z, ry, { w, h, frame: darkWood, back: '#3a2518', cornice: true, pal: ['#7a2f3a', '#5a3a26', '#2f5f4a', '#8a6a4a', '#3b3a5a', '#a07a3a'] });
    const lampOn = (g, x, z, y = 0.79) => {
      // the green reading lamp on every desk
      P(g, cyl(0.07, 0.08, 0.03, 10), brassM, x, y + 0.015, z);
      P(g, cyl(0.012, 0.012, 0.26, 6), brassM, x, y + 0.16, z);
      P(g, cyl(0.065, 0.065, 0.34, 12), shadeM, x, y + 0.3, z, { rz: H, s: [1, 1, 0.7] });
      P(g, box(0.3, 0.01, 0.07), warmM, x, y + 0.255, z, { noShadow: true });
    };
    const card = (title, lines, bg = '#fbf7ec', fg = '#3559b8') => (x, w, h) => {
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = fg; x.fillRect(0, 0, w, h * 0.2);
      tx(x, title, w / 2, h * 0.14, h * 0.11, '#ffffff', 900, 'center', w * 0.92);
      lines.forEach((s, i) => tx(x, s, w * 0.07, h * (0.34 + i * 0.17), h * 0.085, '#2b2f3a', 700, 'left', w * 0.88));
    };

    // ---------- the entrance hall ----------
    K.board(-5.6, 2.86, 7.16, { w: 6.4, h: 0.56, text: LL('亚历山大图书馆', 'Bibliotheca Alexandrina'), bg: '#3559b8', fg: '#ffffff' });
    K.board(0, 2.86, 7.16, { w: 3.0, h: 0.5, text: LL('大阅览厅 · 请保持安静', 'Reading Hall · Quiet, Please'), bg: '#2b2f3a', fg: '#ffffff' });
    K.board(5.6, 2.86, 7.16, { w: 6.4, h: 0.56, text: LL('欢迎 · أهلاً وسهلاً · Welcome', 'Welcome · أهلاً وسهلاً · Bienvenue'), bg: '#d9a441', fg: '#2b2f3a' });
    // the granite wall carved with letters from writing systems all over the world, like the library's outside walls
    K.partition(-6.2, 9.2, { w: 5.0, h: 2.6, color: '#7d746a' });
    K.board(-6.2, 1.2, 9.36, { w: 4.8, h: 2.1, frame: '#6b625a', draw: (x, w, h) => {
      x.fillStyle = '#857b70'; x.fillRect(0, 0, w, h);
      const r = seeded(17);
      for (let i = 0; i < 900; i++) { x.fillStyle = ['#6f665c', '#998f84', '#5f574f', '#a89f94'][i % 4]; x.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
      const chars = ['A', 'Ω', 'ب', 'ع', '字', '书', 'Ж', 'א', 'क', 'ᚱ', 'あ', '한', 'Σ', 'ⲁ', 'ሀ', 'ཀ', 'ஐ', 'Ж', 'R', 'ک', 'Ψ', '文', 'ת', 'ॐ']; // i18n-ok: carved letters from many scripts
      chars.forEach((c, i) => {
        const px = w * (0.08 + (i % 8) * 0.12 + (Math.floor(i / 8) % 2) * 0.05), py = h * (0.24 + Math.floor(i / 8) * 0.27), s = h * (0.13 + r() * 0.06);
        x.font = `700 ${s}px ${FONT}`; x.textAlign = 'center';
        x.fillStyle = '#4f4840'; x.fillText(c, px + 2, py + 2); x.fillStyle = '#c9c1b5'; x.fillText(c, px, py);
      });
      ['m', 'a', 'w', 'n'].forEach((k, i) => glyphTo(x, GLY[k], w * (0.1 + i * 0.25), h * 0.8, h * 0.16, '#c9c1b5', '#857b70'));
    } });
    K.board(-6.2, 2.43, 9.36, { w: 3.0, h: 0.3, text: LL('文字之墙', 'The Wall of Scripts'), bg: '#2b2f3a', fg: '#f4efe2' });
    // a model of the library: a great round roof tilted toward the sea, and the planetarium ball beside it
    {
      const g = at(5.4, 11.6);
      P(g, box(2.0, 0.85, 1.5), '#f4f1ea', 0, 0.425, 0);
      P(g, box(1.96, 0.03, 0.42), '#3f8fc0', 0, 0.865, 0.52);
      P(g, box(1.96, 0.03, 1.06), '#d8cdb8', 0, 0.865, -0.22);
      const roofT = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#b9c3c9'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7f8c94'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(i * 12, 0); x.lineTo(i * 12 - 30, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 12); x.lineTo(w, i * 12 + 8); x.stroke(); } x.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 30; i++) x.fillRect((i * 37) % w, (i * 53) % h, 6, 6); });
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 40), [soft({ color: '#8f8578' }), soft({ map: roofT, roughness: 0.4 }), soft({ color: '#8f8578' })]);
      roof.position.set(-0.2, 0.98, -0.2); roof.rotation.x = 0.24; g.add(roof);
      P(g, sph(0.2, 16, 10), '#5d6670', 0.66, 1.06, -0.3);
      P(g, cyl(0.24, 0.24, 0.04, 20), '#cfc4ad', 0.66, 0.9, -0.3);
      sign(g, LL('亚历山大图书馆模型', 'Library Model'), 1.3, 0.2, 0, 0.5, 0.76, { bg: '#fbfaf6', fg: '#3559b8' });
      solid(5.4, 11.6, 2.0, 1.5);
    }
    A.stander(4.0, 13.2, 2.4, D.v1, { arms: -0.3 });
    A.stander(6.9, 13.1, -2.5, D.v2, { arms: -0.6 });
    // the information desk by the glass
    {
      const g = K.counter(4.6, 8.4, { w: 1.9, d: 0.7, color: '#3559b8', top: '#f4efe2' });
      sign(g, LL('咨询台', 'Information'), 1.2, 0.24, 0, 0.75, 0.36, { bg: '#ffffff', fg: '#3559b8' });
      P(g, box(0.3, 0.04, 0.22), '#f4efe2', -0.5, 1.12, 0.1);
      A.stander(4.6, 7.62, 0, D.info, { arms: -0.6 });
    }
    // the journey of an old book, on a stand by the door
    A.poster(-7.6, 15.0, 0.35, 2.4, 1.6, (x, w, h) => {
      x.fillStyle = '#fbf7ec'; x.fillRect(0, 0, w, h);
      tx(x, LL('一本古书的旅程', 'Journey of an Old Book'), w / 2, h * 0.13, h * 0.1, '#3559b8', 900, 'center');
      const S = [LL('① 修复', '① Mend'), LL('② 保存', '② Keep safe'), LL('③ 扫描', '③ Scan'), LL('④ 解读', '④ Read'), LL('⑤ 翻译', '⑤ Translate'), LL('⑥ 展示', '⑥ Display'), LL('⑦ 分享', '⑦ Share')];
      S.forEach((s, i) => {
        const px = w * (0.04 + (i % 4) * 0.24), py = h * (0.24 + Math.floor(i / 4) * 0.36);
        x.fillStyle = C[i]; x.fillRect(px, py, w * 0.21, h * 0.27);
        tx(x, s, px + w * 0.105, py + h * 0.17, h * 0.075, '#ffffff', 800, 'center', w * 0.19);
      });
    });
    K.bench(-4.4, 16.0, { w: 2.2, color: '#8a6a4a' });
    K.bench(7.4, 16.0, { w: 2.2, color: '#8a6a4a' });
    K.plant(-9.3, 16.3); K.plant(9.3, 16.3); K.plant(-9.3, 7.7);
    // the project board: what the team is getting ready next (lesson 4)
    K.board(9.86, 1.65, 8.7, { ry: -H, w: 2.6, h: 1.6, draw: (x, w, h) => {
      x.fillStyle = '#fbf7ec'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#3559b8'; x.fillRect(0, 0, w, h * 0.18);
      tx(x, LL('展览计划：古埃及的文字', 'Exhibition Plan: Writing in Ancient Egypt'), w / 2, h * 0.125, h * 0.085, '#ffffff', 900, 'center', w * 0.94);
      [[LL('必须做', 'Must do'), '#e8694f'], [LL('可以加', 'Extras'), '#f2b632'], [LL('完成', 'Done'), '#5aac5f']].forEach(([t, c], i) => {
        const px = w * (0.03 + i * 0.325);
        tx(x, t, px + w * 0.15, h * 0.3, h * 0.07, '#2b2f3a', 800, 'center');
        for (let k = 0; k < (i === 2 ? 1 : 3); k++) { x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(px + w * 0.03 + 3, h * (0.36 + k * 0.2) + 3, w * 0.24, h * 0.15); x.fillStyle = c; x.fillRect(px + w * 0.03, h * (0.36 + k * 0.2), w * 0.24, h * 0.15); x.fillStyle = 'rgba(43,47,58,0.6)'; x.fillRect(px + w * 0.06, h * (0.42 + k * 0.2), w * 0.16, 3); }
      });
    } });

    // ---------- the Great Reading Hall: wide terraces under a sloping roof full of skylights ----------
    const hall = at(0, 0);
    TER.forEach(([zf, h], i) => {
      const d = zf + 17, back = i < 3 ? TER[i + 1][0] : -17, sd = zf - back;
      P(hall, box(19.7, 0.3, d), '#8a6a4a', 0, h - 0.15, -17 + d / 2);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(19.7, sd), floorMat('wood', '#c9a57a', 19.7, sd));
      top.rotation.x = -H; top.position.set(0, h + 0.004, back + sd / 2); top.receiveShadow = true; hall.add(top);
      P(hall, box(19.7, 0.05, 0.1), brassM, 0, h - 0.02, zf - 0.04);
      P(hall, box(19.7, 0.03, 0.02), warmM, 0, h - 0.14, zf + 0.012, { noShadow: true });
    });
    const R = seeded(23);
    let who = 0;
    TER.forEach(([zf, h], i) => {
      const zr = zf - 1.5;
      [-6.9, -3.6, 3.6, 6.9].forEach(x => {
        const seats = [-0.65, 0.65].map(sx => [sx, R() < 0.32 ? D.readers[who++ % D.readers.length] : null, { arms: -1.0, nod: 0.3 }]);
        const g = A.worker(x, zr, Math.PI, seats, { w: 2.6, d: 0.85, pc: null, color: woodC, chair: '#2f5f4a', items: g => {
          lampOn(g, -0.65, -0.22); lampOn(g, 0.65, -0.22);
          if (seats[0][1]) P(g, box(0.4, 0.03, 0.28), '#f4efe2', -0.65, 0.805, 0.12);
          if (seats[1][1]) P(g, box(0.4, 0.03, 0.28), '#f4efe2', 0.65, 0.805, 0.12);
          P(g, box(0.24, 0.12, 0.18), C[(i + Math.round(x)) & 3 ? 1 : 3], 0.05, 0.85, -0.1);
        } });
        g.position.y = h;
      });
      // slim columns with round tops hold up the roof
      for (const s of [-1, 1]) { const p = K.pillar(s * 5.25, zr, 0.17, '#ece6da'); P(p, sph(0.36, 14, 8), '#f7f2e8', 0, 3.08, 0, { s: [1, 0.35, 1] }); }
      // bookshelves along both side walls, on each terrace
      for (const s of [-1, 1]) { const g = shelf(s * 9.62, zf - 2, -s * H, { w: 3.4, h: 1.8 }); g.position.y = h; }
    });
    for (const x of [-7.4, -2.6, 2.6, 7.4]) { const g = shelf(x, -16.75, 0, { w: 3.6, h: 1.0, d: 0.4 }); g.position.y = 1.2; }
    // the skylights: daylight pours in through the slanting roof
    K.board(0, 2.74, -16.86, { w: 19.4, h: 0.86, glow: 0.75, frame: '#6b5a48', draw: (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#bfe4f7'); gr.addColorStop(1, '#fff3d6'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#6b5a48'; x.lineWidth = 4;
      for (let i = 0; i <= 28; i++) { x.beginPath(); x.moveTo(i * w / 28, 0); x.lineTo(i * w / 28 + 18, h); x.stroke(); }
      x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
    } });
    step(9.86, 5.0, LL('⑤ 翻译 · 把古老的知识带给今天的读者', "⑤ Translate · Old Knowledge for Today's Readers"), C[4], -H);
    // the loans desk at the front of the hall
    {
      const g = K.counter(-5.6, 3.0, { w: 3.2, d: 0.8, color: '#8a6a4a', top: '#e9dcc0' });
      const back = new THREE.Group(); back.rotation.y = Math.PI; g.add(back);
      K.monitor(back, 0.7, 1.12, 0.05, 'code', 0.5);
      P(g, box(0.32, 0.2, 0.24), '#7a2f3a', 0.6, 1.22, 0.05); P(g, box(0.3, 0.14, 0.22), '#2f5f4a', 0.62, 1.39, 0.05);
      sign(g, LL('借书 · 还书', 'Borrow · Return'), 1.5, 0.26, 0, 0.72, 0.41, { bg: '#3559b8', fg: '#ffffff' });
    }
    // the book trolley, waiting to go back on the shelves
    {
      const g = at(-8.6, 4.8, 0.3);
      for (const y of [0.25, 0.7]) P(g, box(1.0, 0.04, 0.45), '#9aa3ad', 0, y, 0);
      for (const sx of [-0.48, 0.48]) P(g, box(0.04, 0.95, 0.04), '#6b7079', sx, 0.48, 0);
      ['#7a2f3a', '#3559b8', '#2f5f4a', '#d9a441', '#8a6a4a', '#9b6fe0'].forEach((c, i) => P(g, box(0.08, 0.3, 0.3), c, -0.4 + i * 0.12, 0.42 + (i % 2) * 0.45, 0, { rz: (i % 3 - 1) * 0.12 }));
      solid(-8.6, 4.8, 1.05, 0.5);
    }
    // the catalogue computers
    K.desk(7.6, 0.6, { w: 1.6, d: 0.7, pc: 'code', chair: false, color: '#e9e4d8' });
    A.stander(7.6, 1.55, Math.PI, D.readers[5], { arms: -0.9 });
    K.plant(9.3, 6.3); K.plant(-9.3, 6.3);

    // ---------- ① the conservation lab: mending torn pages ----------
    step(-19.4, -16.86, LL('① 修复 · 轻轻地，修补能撤回', '① Mend · Gently, and It Can Be Undone'), C[0]);
    K.table(-16.0, -9.0, { w: 2.6, d: 1.2, color: '#e9eef0', items: (g, h) => {
      flat(g, 0.9, 0.62, h + 0.035, (x, w, hh) => { x.fillStyle = '#f1e6c8'; x.fillRect(0, 0, w, hh); x.fillStyle = '#3b2a1a'; for (let i = 0; i < 9; i++) x.fillRect(w * 0.1, hh * (0.12 + i * 0.09), w * 0.8, 3); x.strokeStyle = '#8a6a4a'; x.lineWidth = 5; x.beginPath(); x.moveTo(w * 0.55, 0); x.lineTo(w * 0.48, hh * 0.3); x.lineTo(w * 0.58, hh * 0.55); x.lineTo(w * 0.5, hh); x.stroke(); });
      P(g, box(0.06, 0.004, 0.5), '#fdfbf3', 0.06, h + 0.04, 0, { noShadow: true });
      P(g, cyl(0.06, 0.06, 0.08, 10), '#ffffff', 0.75, h + 0.07, 0.25); P(g, cyl(0.05, 0.05, 0.01, 10), '#e9dcc0', 0.75, h + 0.11, 0.25);
      P(g, box(0.22, 0.015, 0.03), '#c9a66b', 0.7, h + 0.04, -0.1, { ry: 0.5 });
      // a magnifier lamp on an arm
      P(g, cyl(0.08, 0.1, 0.04, 12), '#3b3f4a', -0.9, h + 0.05, -0.4);
      P(g, box(0.03, 0.6, 0.03), '#3b3f4a', -0.9, h + 0.35, -0.4);
      P(g, box(0.5, 0.03, 0.03), '#3b3f4a', -0.66, h + 0.64, -0.3, { ry: -0.4 });
      P(g, new THREE.TorusGeometry(0.13, 0.025, 8, 24), '#3b3f4a', -0.44, h + 0.6, -0.2, { rx: H });
      P(g, cyl(0.12, 0.12, 0.01, 20), glassM, -0.44, h + 0.6, -0.2, { noShadow: true });
    } });
    A.stander(-13.6, -9.3, -H, D.cons2, { arms: -0.8, nod: 0.3 });
    K.table(-12.4, -13.0, { w: 1.6, d: 1.0, color: '#e9eef0', items: (g, h) => {
      P(g, box(1.4, 0.03, 0.8), glowMat('#ffffff', 0.7), 0, h + 0.045, 0, { noShadow: true });
      flat(g, 0.5, 0.36, h + 0.065, (x, w, hh) => papyrusBg(x, w, hh, 5));
    } });
    // the book press: a mended book rests under gentle weight while the paste dries
    {
      const g = at(-20.5, -14.4);
      P(g, box(0.9, 0.8, 0.7), '#8a6a4a', 0, 0.4, 0);
      for (const s of [-1, 1]) P(g, box(0.08, 0.7, 0.08), '#5a3a26', s * 0.38, 1.15, 0);
      P(g, box(0.9, 0.1, 0.16), '#5a3a26', 0, 1.5, 0);
      P(g, cyl(0.04, 0.04, 0.5, 8), '#9aa3ad', 0, 1.3, 0);
      P(g, box(0.6, 0.06, 0.5), '#5a3a26', 0, 1.06, 0);
      P(g, box(0.5, 0.18, 0.4), '#7a2f3a', 0, 0.94, 0);
      sign(g, LL('压书机', 'Book Press'), 0.6, 0.18, 0, 0.55, 0.36, { bg: '#fbf7ec', fg: '#5a3a26' });
      solid(-20.5, -14.4, 0.9, 0.7);
    }
    K.sink(-21.45, -6.8, { ry: H, mirror: false });
    {
      // a drying rack: mended pages rest flat on fine mesh while they dry
      const g = at(-11.3, -16.3);
      for (const sx of [-0.55, 0.55]) for (const sz of [-0.3, 0.3]) P(g, box(0.04, 1.7, 0.04), '#9aa3ad', sx, 0.85, sz);
      for (let i = 0; i < 6; i++) { P(g, box(1.1, 0.02, 0.6), '#c9ced6', 0, 0.3 + i * 0.26, 0); if (i % 2) P(g, box(0.5, 0.01, 0.4), '#f1e6c8', -0.15 + (i % 3) * 0.1, 0.32 + i * 0.26, 0); }
      solid(-11.3, -16.3, 1.2, 0.7);
    }
    shelf(-15.6, -16.7, 0, { w: 3.6, h: 2.0, frame: '#9aa3ad', boxes: true });
    K.board(-21.86, 1.7, -10.6, { ry: H, w: 2.6, h: 1.5, draw: card(LL('修复的规矩', 'Rules for Mending'), [LL('① 先拍照、做记录', '① Photograph and note it first'), LL('② 动作轻，慢慢来', '② Gentle hands, no rushing'), LL('③ 修补要能撤回', '③ Every repair can be undone'), LL('④ 不“改好”古人的字', "④ Never “improve” the writing")], '#fbf7ec', C[0]) });

    // ---------- ② the rare books room: cool, dry and a little dim ----------
    step(-20.0, -3.86, LL('② 保存 · 凉爽、干燥、暗一点', '② Keep Safe · Cool, Dry, a Little Dim'), C[1]);
    oldShelf(-21.7, 4.9, H, 3.2);
    oldShelf(-21.7, 1.3, H, 3.2);
    oldShelf(-21.7, -2.2, H, 3.0);
    for (const [vx, accent] of [[-17.6, '#7a2f3a'], [-13.9, '#3559b8']]) {
      // a glass case with an illuminated manuscript lying open
      const g = at(vx, 4.0);
      P(g, box(1.8, 0.85, 0.9), '#5a3a26', 0, 0.425, 0);
      flat(g, 1.3, 0.62, 0.862, (x, w, h) => bookPages(x, w, h, accent));
      P(g, box(1.7, 0.32, 0.82), glassM, 0, 1.02, 0, { noShadow: true });
      for (const s of [-1, 1]) { P(g, box(1.74, 0.03, 0.03), brassM, 0, 1.19, s * 0.42); P(g, box(0.03, 0.03, 0.86), brassM, s * 0.86, 1.19, 0); }
      solid(vx, 4.0, 1.8, 0.9);
    }
    {
      // a reading desk for rare books: foam wedges hold the book, and only pencils are allowed
      A.worker(-18.2, -0.6, Math.PI, [[0, D.rare, { arms: -0.9, nod: 0.35 }]], { w: 1.8, d: 0.85, pc: null, color: darkWood, chair: '#7a2f3a', items: g => {
        P(g, box(0.3, 0.1, 0.3), '#5d6670', -0.2, 0.84, 0, { rz: 0.3 }); P(g, box(0.3, 0.1, 0.3), '#5d6670', 0.2, 0.84, 0, { rz: -0.3 });
        P(g, box(0.3, 0.02, 0.26), '#f1e6c8', -0.16, 0.9, 0, { rz: 0.3 }); P(g, box(0.3, 0.02, 0.26), '#f1e6c8', 0.16, 0.9, 0, { rz: -0.3 });
        P(g, box(0.16, 0.012, 0.012), '#f2b632', 0.6, 0.8, 0.15, { ry: 0.4 });
        lampOn(g, 0.6, -0.25);
      } });
    }
    {
      // a lectern with a giant atlas
      const g = at(-13.2, -2.4);
      P(g, cyl(0.06, 0.08, 1.0, 8), darkWood, 0, 0.5, 0);
      P(g, box(0.5, 0.04, 0.4), darkWood, 0, 0.02, 0);
      P(g, box(0.8, 0.05, 0.6), darkWood, 0, 1.05, 0, { rx: 0.35 });
      const b = new THREE.Group(); b.position.set(0, 1.1, 0.02); b.rotation.x = 0.35; g.add(b);
      flat(b, 0.72, 0.5, 0.01, (x, w, h) => bookPages(x, w, h, '#2f5f4a'));
      round(-13.2, -2.4, 0.4);
    }
    K.cabinet(-19.8, -3.5, { w: 1.8, h: 0.95, d: 0.6, color: '#5a3a26' });
    K.board(-10.14, 2.0, -2.0, { ry: -H, w: 1.2, h: 0.66, glow: 0.5, draw: (x, w, h) => {
      x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h); x.textAlign = 'center';
      x.fillStyle = '#ffffff'; x.font = `700 ${h * 0.2}px ${FONT}`; x.fillText(LL('温度 · 湿度', 'Temp · Humidity'), w / 2, h * 0.28, w * 0.94);
      x.fillStyle = '#5fd38d'; x.font = `900 ${h * 0.36}px ${FONT}`; x.fillText('18°C · 45%', w / 2, h * 0.76);
    } });
    K.board(-10.14, 2.0, 5.2, { ry: -H, w: 2.2, h: 0.5, text: LL('珍本室 · 只能用铅笔', 'Rare Books · Pencils Only'), bg: '#7a2f3a', fg: '#ffffff' });

    // ---------- ③ the digitisation lab: every page photographed ----------
    step(12.6, -16.86, LL('③ 扫描 · 让全世界在网上读到', '③ Scan · So the World Can Read It Online'), C[2]);
    const scanner = (x, z, ry) => {
      // a book scanner: the book rests open in a V-shaped cradle, a camera looks down, two soft lights shine from the sides
      const g = at(x, z, ry);
      P(g, box(1.3, 0.76, 0.9), '#e9eef0', 0, 0.38, 0);
      for (const s of [-1, 1]) {
        P(g, box(0.5, 0.05, 0.62), '#3b3f4a', s * 0.24, 0.9, 0, { rz: s * 0.45 });
        P(g, box(0.44, 0.02, 0.5), '#f1e6c8', s * 0.24, 0.94, 0, { rz: s * 0.45 });
        P(g, box(0.04, 0.9, 0.04), '#6b7079', s * 0.58, 1.2, -0.38);
        P(g, box(0.5, 0.36, 0.04), glowMat('#ffffff', 0.6), s * 0.62, 1.62, -0.05, { rz: -s * 0.6, ry: s * 0.2 });
      }
      P(g, box(0.06, 1.3, 0.06), '#3b3f4a', 0, 1.4, -0.42);
      P(g, box(0.08, 0.06, 0.5), '#3b3f4a', 0, 2.05, -0.2);
      P(g, box(0.2, 0.16, 0.2), '#2b2f3a', 0, 1.96, 0.02);
      P(g, cyl(0.05, 0.05, 0.06, 10), '#1e2a3a', 0, 1.86, 0.02);
      solid(x, z, 1.3, 0.9, ry);
      return g;
    };
    scanner(12.0, -8.2, 0);
    scanner(12.0, -12.6, 0);
    A.stander(12.0, -13.65, 0, D.dig2, { arms: -1.0, nod: 0.3 });
    A.worker(19.6, -5.6, Math.PI, [[0, D.tech, { arms: -1.1, nod: 0.15 }]], { w: 1.8, d: 0.85, pc: pageScreen, two: pageScreen, color: '#e9eef0' });
    {
      // multispectral imaging: lights of different colours make faded ink show up again
      const g = at(20.4, -10.2);
      P(g, box(1.4, 0.76, 1.0), '#e9eef0', 0, 0.38, 0);
      flat(g, 0.5, 0.36, 0.77, (x, w, h) => papyrusBg(x, w, h, 12));
      P(g, box(0.05, 1.4, 0.05), '#3b3f4a', 0.62, 1.45, -0.42);
      P(g, box(0.7, 0.05, 0.05), '#3b3f4a', 0.3, 2.12, -0.42);
      ['#ff5a4f', '#ffb35c', '#5fd38d', '#4d8ff0', '#9b6fe0', '#ffffff'].forEach((c, i) => { const a = i / 6 * Math.PI * 2; P(g, sph(0.05, 8, 6), glowMat(c, 1.2), Math.cos(a) * 0.32, 1.7, Math.sin(a) * 0.32 - 0.05); });
      P(g, new THREE.TorusGeometry(0.32, 0.02, 6, 30), '#3b3f4a', 0, 1.7, -0.05, { rx: H });
      P(g, box(0.18, 0.18, 0.18), '#2b2f3a', 0, 2.0, -0.05);
      sign(g, LL('多光谱成像', 'Multispectral Imaging'), 1.1, 0.2, 0, 0.55, 0.51, { bg: '#16233a', fg: '#ffffff' });
      solid(20.4, -10.2, 1.4, 1.0);
    }
    {
      // the servers that keep every scan safe
      const g = at(21.2, -14.6, -H), led = glowMat('#5fd38d', 1);
      P(g, box(1.6, 2.1, 0.8), '#2b2f3a', 0, 1.05, 0);
      for (let k = 0; k < 10; k++) P(g, box(0.06, 0.04, 0.02), k % 3 ? led : glowMat('#7fd1ff', 1), -0.6 + (k % 5) * 0.3, 0.5 + Math.floor(k / 5) * 0.9, 0.41);
      sign(g, LL('数字档案', 'Digital Archive'), 1.0, 0.22, 0, 1.9, 0.41, { bg: '#16233a', fg: '#5fd38d' });
      solid(21.2, -14.6, 1.6, 0.8, -H);
    }
    // lesson 2: the scanned account of the workers' rations, waiting to be read
    K.desk(16.0, -16.2, { w: 2.0, d: 0.8, pc: papyrusScreen, chair: false, color: '#e9eef0' });
    K.board(16.0, 1.95, -16.86, { w: 2.8, h: 1.3, glow: 0.4, draw: (x, w, h) => {
      papyrusBg(x, w, h, 21);
      tx(x, LL('扫描件：工人的口粮账本', "Scan: The Workers' Rations"), w / 2, h * 0.15, h * 0.1, '#5a3a26', 900, 'center', w * 0.9);
      [23, 142, 35].forEach((n, i) => {
        const py = h * (0.24 + i * 0.25);
        let px = w * 0.28;
        for (const v of [1000, 100, 10, 1]) { const k = Math.floor(n / v) % 10; for (let j = 0; j < k; j++) { glyphTo(x, NUM[v], px, py, h * 0.22); px += h * (v === 1 ? 0.06 : 0.13); } if (k) px += h * 0.04; }
        x.fillStyle = ['#c98a3c', '#b5652e', '#7f9db5'][i]; x.beginPath(); x.ellipse(w * 0.14, py + h * 0.12, h * 0.09, h * 0.07, 0, 0, 7); x.fill();
      });
    } });

    // ---------- ④ the ancient texts study: reading the signs ----------
    step(12.6, -3.86, LL('④ 解读 · 一个符号一个符号地读', '④ Read · One Sign at a Time'), C[3]);
    shelf(12.6, -3.65, 0, { w: 3.2 });
    shelf(19.6, -3.65, 0, { w: 3.2 });
    K.table(13.8, 4.6, { w: 2.6, d: 1.2, color: woodC, items: (g, h) => {
      // fragments of papyrus under a sheet of glass, and a big magnifier
      const r = seeded(31);
      for (let i = 0; i < 5; i++) flat(g, 0.3 + r() * 0.2, 0.22 + r() * 0.15, h + 0.035 + i * 0.001, (x, w, hh) => { papyrusBg(x, w, hh, 40 + i); glyphTo(x, GLY[glyphKeys[(i * 3) % 14]], w * 0.2, hh * 0.15, hh * 0.6); }).position.set(-0.85 + i * 0.42, h + 0.035 + i * 0.001, (i % 2 ? 0.18 : -0.18));
      P(g, box(2.3, 0.015, 0.9), glassM, 0, h + 0.05, 0, { noShadow: true });
      P(g, cyl(0.07, 0.09, 0.04, 12), brassM, 0.95, h + 0.05, -0.38);
      P(g, box(0.025, 0.4, 0.025), brassM, 0.95, h + 0.25, -0.38);
      P(g, new THREE.TorusGeometry(0.14, 0.02, 8, 24), brassM, 0.8, h + 0.42, -0.25, { rx: 1.1 });
      P(g, cyl(0.13, 0.13, 0.01, 20), glassM, 0.8, h + 0.42, -0.25, { rx: 1.1 - H, noShadow: true });
    } });
    A.worker(19.4, 5.2, Math.PI, [[-0.45, D.scholar, { arms: -1.0, nod: 0.3 }], [0.45, null]], { w: 1.8, d: 0.85, pc: papyrusScreen, color: woodC });
    // lesson 1: the sign chart on the wall
    K.board(21.86, 1.65, 1.5, { ry: -H, w: 3.4, h: 1.9, draw: (x, w, h) => {
      x.fillStyle = '#f6ecd2'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#3559b8'; x.fillRect(0, 0, w, h * 0.16);
      tx(x, LL('象形文字符号表', 'Hieroglyph Sign Chart'), w / 2, h * 0.11, h * 0.085, '#ffffff', 900, 'center');
      glyphKeys.forEach((k, i) => {
        const cx = w * (0.07 + (i % 7) * 0.138), cy = h * (0.21 + Math.floor(i / 7) * 0.4);
        glyphTo(x, GLY[k], cx - h * 0.09, cy, h * 0.18);
        tx(x, SOUND[k], cx, cy + h * 0.29, h * 0.08, '#7a2f3a', 900, 'center');
      });
    } });
    K.plant(21.3, 6.3);
    {
      // two colleagues talk over a puzzling sign at the whiteboard
      const g = at(17.6, -2.4);
      for (const s of [-1, 1]) { P(g, box(0.05, 1.9, 0.05), '#9aa3ad', s * 0.95, 0.95, 0); P(g, box(0.06, 0.04, 0.6), '#9aa3ad', s * 0.95, 0.03, 0); }
      solid(17.6, -2.4, 2.0, 0.6);
      K.board(17.6, 1.35, -2.37, { w: 1.8, h: 1.0, frame: '#c9ced6', draw: (x, w, h) => {
        x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, h);
        glyphTo(x, GLY.w, w * 0.08, h * 0.2, h * 0.55, '#3559b8', '#fbfbf8');
        x.fillStyle = '#fbfbf8'; x.beginPath(); x.ellipse(w * 0.08 + h * 0.3, h * 0.36, h * 0.13, h * 0.09, 0.4, 0, 7); x.fill();
        x.strokeStyle = '#e8694f'; x.lineWidth = 4; x.beginPath(); x.arc(w * 0.08 + h * 0.27, h * 0.47, h * 0.33, 0, 7); x.stroke();
        tx(x, '?', w * 0.5, h * 0.62, h * 0.5, '#e8694f', 900, 'center');
        tx(x, LL('猫头鹰？小鹌鹑？', 'Owl or quail chick?'), w * 0.78, h * 0.4, h * 0.13, '#2b2f3a', 700, 'center', w * 0.42);
        tx(x, LL('查一查其他抄本', 'Check other copies'), w * 0.78, h * 0.7, h * 0.11, '#2b2f3a', 600, 'center', w * 0.4);
      } });
    }
    A.stander(16.8, -1.3, Math.PI - 0.3, D.readers[2], { arms: -0.4 });
    A.stander(18.5, -1.2, Math.PI + 0.4, D.readers[6], { arms: -0.8, tilt: 0.1 });

    // ---------- ⑥ the scripts gallery: the Rosetta Stone and its three scripts ----------
    step(19.5, 7.14, LL('⑥ 展示 · 和大家分享发现', '⑥ Display · Share What We Find'), C[5]);
    {
      // a cast of the Rosetta Stone on a low plinth: hieroglyphs at the top, demotic in the middle, Greek at the bottom
      const g = at(16.0, 9.0);
      P(g, box(1.3, 0.72, 0.7), '#5a4a3e', 0, 0.36, 0);
      P(g, box(0.86, 1.08, 0.26), '#3d3a3a', 0, 1.26, 0);
      P(g, box(0.5, 0.2, 0.26), '#3d3a3a', 0.12, 1.88, 0);
      sign(g, LL('罗塞塔石碑（复制品）', 'Rosetta Stone (Copy)'), 1.0, 0.2, 0, 0.5, 0.36, { bg: '#f4efe2', fg: '#3d3a3a' });
      solid(16.0, 9.0, 1.3, 0.7);
    }
    K.board(16.0, 1.26, 9.15, { w: 0.82, h: 1.02, frame: '#3d3a3a', draw: (x, w, h) => {
      x.fillStyle = '#3d3a3a'; x.fillRect(0, 0, w, h);
      const r = seeded(77), light = '#bdb6aa';
      for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) glyphTo(x, GLY[glyphKeys[Math.floor(r() * 14)]], w * (0.06 + i * 0.13), h * (0.03 + row * 0.085), h * 0.075, light, '#3d3a3a');
      x.fillStyle = '#5a5656'; x.fillRect(0, h * 0.29, w, 2); x.fillRect(0, h * 0.6, w, 2);
      x.strokeStyle = light; x.lineWidth = 1.6;
      for (let row = 0; row < 7; row++) { x.save(); x.translate(w * 0.04, h * (0.31 + row * 0.04)); x.scale(w / 260, 0.5); x.stroke(new Path2D(DEMOTIC)); x.restore(); }
      x.fillStyle = light; x.font = `600 ${h * 0.034}px serif`;
      for (let row = 0; row < 10; row++) { let s = ''; for (let i = 0; i < 26; i++) s += GREEK[Math.floor(r() * GREEK.length)]; x.fillText(s, w * 0.04, h * (0.65 + row * 0.035), w * 0.92); }
    } });
    K.posts(15.0, 10.0, 17.0, 10.0, '#3559b8');
    // the four scripts of ancient Egypt, on the east wall
    [[LL('象形文字', 'Hieroglyphs'), LL('神庙和墓里的神圣雕刻', 'Sacred carvings for temples and tombs'), 'h'],
      [LL('僧侣体', 'Hieratic'), LL('祭司和书吏的快写字', 'Quick handwriting for priests and scribes'), 'q'],
      [LL('世俗体', 'Demotic'), LL('信件、合同、清单的日常字', 'Everyday writing for letters and lists'), 'd'],
      [LL('古希腊文', 'Greek'), LL('托勒密王朝统治者的语言', 'The language of the ruling Ptolemies'), 'g']].forEach(([t, s, kind], i) => {
      K.board(21.86, 1.65, 8.6 + i * 2.4, { ry: -H, w: 2.1, h: 1.5, draw: (x, w, h) => {
        x.fillStyle = '#f6ecd2'; x.fillRect(0, 0, w, h);
        x.fillStyle = C[[3, 0, 1, 2][i]]; x.fillRect(0, 0, w, h * 0.2);
        tx(x, t, w / 2, h * 0.14, h * 0.11, '#ffffff', 900, 'center');
        if (kind === 'h') ['m', 'n', 'a', 'r', 'w'].forEach((k, j) => glyphTo(x, GLY[k], w * (0.06 + j * 0.18), h * 0.28, h * 0.3));
        else if (kind === 'g') { x.fillStyle = INK; x.font = `600 ${h * 0.16}px serif`; x.textAlign = 'center'; x.fillText('ΠΤΟΛΕΜΑΙΟΣ', w / 2, h * 0.5, w * 0.9); }
        else { x.strokeStyle = INK; x.lineWidth = 3; x.save(); x.translate(w * 0.05, h * 0.27); x.scale(w / 260 * (kind === 'q' ? 0.9 : 1), kind === 'q' ? 1.2 : 0.9); x.stroke(new Path2D(DEMOTIC)); x.restore(); if (kind === 'q') ['m', 'a'].forEach((k, j) => glyphTo(x, GLY[k], w * (0.62 + j * 0.16), h * 0.28, h * 0.2)); }
        tx(x, s, w / 2, h * 0.86, h * 0.075, '#2b2f3a', 700, 'center', w * 0.92);
      } });
    });
    {
      // a stela, carved with a winged sun and columns of signs; a torch on a stand lights it from the side
      const g = at(11.2, 8.2, H);
      P(g, box(1.0, 1.4, 0.24), '#d9b98a', 0, 0.7, 0);
      P(g, cyl(0.5, 0.5, 0.22, 24), '#d9b98a', 0, 1.4, 0, { rx: H });
      solid(11.2, 8.2, 1.0, 0.3, H);
      const t = at(11.0, 9.3);
      P(t, cyl(0.02, 0.02, 1.1, 6), '#3b3f4a', 0, 0.55, 0); P(t, cyl(0.2, 0.2, 0.03, 10), '#3b3f4a', 0, 0.02, 0);
      P(t, cyl(0.05, 0.06, 0.2, 10), '#2b2f3a', 0.05, 1.12, -0.06, { rz: 1.2, ry: 0.6 });
      P(t, sph(0.04, 8, 6), glowMat('#fff6d8', 1.2), -0.05, 1.08, -0.12);
      round(11.0, 9.3, 0.22);
    }
    K.board(11.34, 1.1, 8.2, { ry: H, w: 0.84, h: 1.1, frame: '#c9a66b', draw: (x, w, h) => {
      x.fillStyle = '#e0c393'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#b5832e'; x.beginPath(); x.ellipse(w / 2, h * 0.1, w * 0.08, h * 0.05, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(w * 0.1, h * 0.1); x.quadraticCurveTo(w * 0.3, h * 0.02, w * 0.42, h * 0.1); x.quadraticCurveTo(w * 0.3, h * 0.14, w * 0.1, h * 0.1); x.fill();
      x.beginPath(); x.moveTo(w * 0.9, h * 0.1); x.quadraticCurveTo(w * 0.7, h * 0.02, w * 0.58, h * 0.1); x.quadraticCurveTo(w * 0.7, h * 0.14, w * 0.9, h * 0.1); x.fill();
      for (let c = 0; c < 4; c++) for (let rI = 0; rI < 5; rI++) glyphTo(x, GLY[glyphKeys[(c * 5 + rI * 3) % 14]], w * (0.06 + c * 0.23), h * (0.2 + rI * 0.15), w * 0.2, '#7a5a3a', '#e0c393');
    } });
    A.stander(14.2, 12.2, 2.7, D.v3, { arms: -0.4 });
    A.stander(19.6, 11.8, H, D.v4, { arms: -0.3 });
    A.stander(19.6, 12.7, H, D.boy, { arms: -0.6 });
    K.bench(17.0, 15.9, { w: 2.4, color: '#8a6a4a' });
    K.plant(21.3, 16.3);

    // ---------- ⑦ the lecture corner: everyone learns to write like a scribe ----------
    step(-12.2, 7.14, LL('⑦ 分享 · 人人都能学古文字', '⑦ Share · Everyone Can Learn'), C[6]);
    K.board(-21.86, 1.8, 12.2, { ry: H, w: 3.8, h: 2.1, glow: 0.35, draw: (x, w, h) => {
      x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h);
      tx(x, LL('用象形文字写名字', 'Write Your Name in Hieroglyphs'), w / 2, h * 0.14, h * 0.09, '#ffd27a', 900, 'center', w * 0.9);
      x.fillStyle = '#f6ecd2'; x.strokeStyle = '#d9a441'; x.lineWidth = 8;
      x.beginPath(); x.roundRect(w * 0.12, h * 0.24, w * 0.7, h * 0.42, h * 0.21); x.fill(); x.stroke();
      x.fillStyle = '#d9a441'; x.fillRect(w * 0.85, h * 0.25, 10, h * 0.4);
      ['k', 'a', 'r', 'i', 'm'].forEach((k, i) => {
        glyphTo(x, GLY[k], w * (0.18 + i * 0.12), h * 0.31, h * 0.28);
        tx(x, SOUND[k].toUpperCase(), w * (0.18 + i * 0.12) + h * 0.14, h * 0.82, h * 0.09, '#ffffff', 800, 'center');
      });
    } });
    [[-17.8, 0], [-15.9, 1]].forEach(([sx, row]) => {
      const g = K.seats(sx, 12.2, { n: 6, ry: -H, color: '#3559b8' });
      (row ? [[3, D.teacher]] : [[0, D.kids[0]], [1, D.kids[1]], [2, D.kids[2]], [4, D.kids[3]], [5, D.kids[4]]]).forEach(([k, look]) => seatPerson(g, -1.86 + 0.31 + k * 0.62, 0, look, { arms: -0.4, nod: -0.05 }));
    });
    K.table(-12.9, 9.4, { w: 2.2, d: 1.0, color: woodC, items: (g, h) => {
      // making papyrus: fresh stalks, strips laid across each other, a mallet and a finished sheet
      for (let i = 0; i < 4; i++) P(g, cyl(0.025, 0.03, 0.9, 6), '#4f8f3a', -0.55, h + 0.04 + i * 0.03, -0.3 + i * 0.07, { rz: H });
      for (let i = 0; i < 5; i++) { P(g, box(0.5, 0.01, 0.07), '#e9dcae', 0.15, h + 0.035, -0.18 + i * 0.09); P(g, box(0.07, 0.01, 0.46), '#dccf9e', -0.05 + i * 0.1, h + 0.045, 0); }
      P(g, box(0.08, 0.08, 0.3), '#8a6a4a', 0.75, h + 0.07, 0.25, { ry: 0.4 }); P(g, cyl(0.02, 0.02, 0.3, 6), '#5a3a26', 0.75, h + 0.07, 0.05, { rx: H, ry: 0.4 });
      flat(g, 0.4, 0.3, h + 0.036, (x, w, hh) => papyrusBg(x, w, hh, 61)).position.set(0.7, h + 0.036, -0.25);
    } });
    papyrusPlant(-11.0, 16.2); papyrusPlant(-21.2, 16.2); papyrusPlant(-21.2, 7.8);
  },
  spots: {
    start: [0, 15.4, Math.PI],
    mentor: [3.4, 3.6, -0.4],
    staff: {
      epigrapher: [12.4, 9.9, -0.7], papyrologist: [13.8, 3.2, 0], librarian: [-5.6, 2.1, 0], conservator: [-16.0, -10.4, 0],
      digitiser: [13.6, -8.9, -1.3], translator: [-1.2, -6.6, 0.4], archivist: [-15.6, -1.0, 0.5], educator: [-20.4, 12.2, H],
    },
    guests: { student: [2.6, 12.6], writer: [-2.8, 0.6] },
    knows: { ancient: [-3.4, 12.2, 0.2], building: [7.4, 4.4, -0.5], papyrus: [-12.6, 14.6, -0.5], rosetta: [13.0, 14.6, 0.5] },
    posts: [[20.4, 1.5, H], [16.0, -15.0, Math.PI], [16.0, 10.8, Math.PI], [8.4, 8.7, H]],
  },
};

export const mentorLook = { jacket: '#3559b8', outfit: '#f4f1ea', tie: '#d9a441', pants: '#4a3f35', hold: 'book' };

// ===================== the lessons =====================

// Lesson 1: spell three children's names, sound by sound, inside a cartouche.
function sbCartouche(root, done) {
  const KEY = glyphKeys;
  const NAMES = [
    { name: LL('萨米', 'Sami'), sounds: ['s', 'a', 'm', 'i'], msg: LL('写好了！猫头鹰和秃鹫的脸都朝左，所以这个名字从左往右读。', 'Done! The owl and the vulture face left, so this name is read from left to right.') },
    { name: LL('娜迪娅', 'Nadia'), sounds: ['n', 'a', 'd', 'i', 'a'], msg: LL('娜迪娅的名字里有两只秃鹫，因为里面有两个“a”的音。', 'Nadia has two vultures, because her name has two “a” sounds.') },
    { name: LL('卡里姆', 'Karim'), sounds: ['k', 'a', 'r', 'i', 'm'], msg: LL('三个名字都写进了王名圈！古埃及人也是这样把国王的名字圈起来的。', 'All three names are in their cartouches! That is just how the ancient Egyptians ringed the names of their kings.') },
  ];
  let r = 0, pos = 0, mistakes = 0, lock = false, timer = 0;
  root.innerHTML = `
    <div class="g-head"><b id="ctHead"></b><span>${LL('按读音，一个符号一个符号地拼', 'Spell it sound by sound, one sign at a time')}</span></div>
    <div style="display:grid;gap:12px;justify-items:center">
      <p id="ctName" style="margin:0;font-size:18px;text-align:center"></p>
      <svg id="ctCart" viewBox="0 0 380 120" style="width:min(480px,100%);height:auto" role="img" aria-label="${LL('王名圈', 'Cartouche')}"></svg>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:8px;width:min(640px,100%)">
        ${KEY.map(k => `<button class="btn ghost" data-k="${k}" aria-label="${GLY[k].n} ${SOUND[k]}" style="flex-direction:column;gap:0;padding:6px 4px;min-height:0;border-radius:12px"><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">${paths(GLY[k])}</svg><b style="font-size:17px;line-height:1.1">${SOUND[k].toUpperCase()}</b><small style="font-size:11px;font-weight:500;opacity:.75;line-height:1.2">${GLY[k].n}</small></button>`).join('')}
      </div>
      <p class="g-hint" id="ctHint" style="width:100%"></p>
    </div>`;
  const hint = $('#ctHint', root), svg = $('#ctCart', root);
  function draw() {
    const N = NAMES[r], n = N.sounds.length, gw = 52, x0 = 182 - n * gw / 2;
    $('#ctHead', root).textContent = LL(`王名圈 · 第 ${r + 1} / ${NAMES.length} 个名字`, `Cartouche · name ${r + 1} of ${NAMES.length}`);
    $('#ctName', root).innerHTML = LL(`<b>${N.name}</b> 的读音：`, `<b>${N.name}</b> sounds like: `) + N.sounds.map((s, i) => `<b style="display:inline-block;min-width:1.4em;padding:0 2px;border-radius:6px;${i === pos ? 'background:var(--jc);color:#fff' : i < pos ? 'color:#2f9e5b' : 'opacity:.7'}">${s.toUpperCase()}</b>`).join(' · ');
    let s = `<rect x="${x0 - 24}" y="12" width="${n * gw + 36}" height="96" rx="48" fill="#f6ecd2" stroke="#b5832e" stroke-width="5"/><path d="M${x0 + n * gw + 22} 18v84" stroke="#b5832e" stroke-width="8" stroke-linecap="round"/>`;
    N.sounds.forEach((k, i) => {
      const x = x0 + i * gw;
      if (i < pos) s += glyphAt(GLY[k], x + 2, 36, 48);
      else s += `<rect x="${x + 6}" y="40" width="40" height="40" rx="8" fill="none" stroke="${i === pos ? '#3559b8' : '#d6c6a0'}" stroke-width="2.5" stroke-dasharray="6 5"/>`;
    });
    svg.innerHTML = s;
  }
  function pick(k, b) {
    if (lock || r >= NAMES.length) return;
    const N = NAMES[r], want = N.sounds[pos];
    if (k === want) {
      sfx.pop(); pos++; draw();
      if (pos < N.sounds.length) { hint.textContent = LL(`${GLY[k].n} = “${SOUND[k]}”。下一个音是“${N.sounds[pos]}”。`, `${GLY[k].n} = “${SOUND[k]}”. The next sound is “${N.sounds[pos]}”.`); return; }
      lock = true; sfx.good();
      hint.innerHTML = LL(`<b class="okc">${N.name}写好了！</b>${N.msg}`, `<b class="okc">${N.name} is written!</b> ${N.msg}`); peek(hint);
      timer = setTimeout(() => {
        r++; pos = 0; lock = false;
        if (r < NAMES.length) { draw(); hint.textContent = LL('下一个名字。先听读音，再找符号。', 'Next name. Listen to the sounds, then find the signs.'); }
        else done(score(mistakes, 1, 4));
      }, readTime(N.msg));
    } else {
      mistakes++; sfx.bad(); if (b) shake(b);
      hint.textContent = LL(`这是${GLY[k].n}，读“${SOUND[k]}”。现在要的是“${want}”的音：找一找${GLY[want].n}。`, `That is the ${GLY[k].n}, which says “${SOUND[k]}”. You need the sound “${want}”: look for the ${GLY[want].n}.`);
      peek(hint);
    }
  }
  root.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => pick(b.dataset.k, b)));
  const onKey = e => {
    const m = /^Key([A-Z])$/.exec(e.code); if (!m) return;
    let k = m[1].toLowerCase(); if (k === 'u') k = 'w';
    if (GLY[k]) { e.preventDefault(); pick(k, root.querySelector(`[data-k="${k}"]`)); }
  };
  addEventListener('keydown', onKey);
  hint.textContent = LL('看看符号表：每个符号下面写着它的读音。按顺序点出名字里的每个音。', 'Look at the sign chart: each sign has its sound underneath. Tap the sounds of the name in order.');
  draw();
  return () => { clearTimeout(timer); removeEventListener('keydown', onKey); };
}

// Lesson 2: read and write numbers on a papyrus account of the workers' rations.
const ITEM = {
  bread: '<path d="M6 34c0-10 7-18 16-18s16 8 16 18z" fill="#c98a3c"/><path d="M14 24l4 4M22 21l3 5M30 24l-3 4" stroke="#8a5a2a" stroke-width="2" stroke-linecap="round"/>',
  jar: '<path d="M16 6h12v5c6 3 9 9 9 15s-6 12-15 12S7 32 7 26s3-12 9-15z" fill="#b5652e"/><path d="M14 18h16" stroke="#7a3f1a" stroke-width="2"/>',
  fish: '<path d="M4 24c8-10 22-10 28 0-6 10-20 10-28 0zM32 24l8-7v14z" fill="#7f9db5"/><circle cx="11" cy="22" r="2" fill="#2b2f3a"/>',
  brick: '<rect x="4" y="16" width="34" height="16" rx="2" fill="#a0603a"/><path d="M4 24h34M21 16v8M12 24v8M30 24v8" stroke="#7a4426" stroke-width="2"/>',
  onion: '<path d="M22 8c2 6 12 10 12 20s-6 12-12 12-12-2-12-12S20 14 22 8z" fill="#e0b0c8"/><path d="M22 8v-4M18 16c-2 6-2 14 0 22M26 16c2 6 2 14 0 22" stroke="#b07a96" stroke-width="2" fill="none"/>',
};
function sbNumbers(root, done) {
  const VAL = [1000, 100, 10, 1];
  const NUMN = { 1000: LL('莲花', 'Lotus'), 100: LL('绳圈', 'Coil of rope'), 10: LL('绊绳', 'Cattle hobble'), 1: LL('竖线', 'Stroke') };
  const Q = [
    { n: 23, it: 'bread', what: LL('个面包', 'loaves of bread'), opts: [32, 23, 5] },
    { n: 142, it: 'jar', what: LL('罐啤酒', 'jars of beer'), opts: [142, 124, 7] },
    { n: 35, it: 'fish', what: LL('条鱼', 'fish'), write: true },
    { n: 1203, it: 'brick', what: LL('块泥砖', 'mud bricks'), write: true },
    { n: 2150, it: 'onion', what: LL('个洋葱', 'onions'), write: true },
  ];
  const nm = n => (EN ? n.toLocaleString('en-GB') : String(n));
  let r = 0, mistakes = 0, lock = false, timer = 0, cnt = [0, 0, 0, 0];
  const digits = n => VAL.map(v => Math.floor(n / v) % 10);
  function strip(n, it) {
    const [g, wd] = numSvg(n, 0, 0, 1.15);
    const x0 = Math.max(90, 215 - wd / 2);
    return `<rect width="360" height="120" fill="#e3cf9c"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0 ${8 + i * 10}h360" stroke="rgba(150,110,50,.22)"/>`).join('')}
      <g transform="translate(20 34) scale(1.3)">${ITEM[it]}</g>
      <g transform="translate(${x0} 38)">${g}</g>`;
  }
  function render() {
    const T = Q[r];
    lock = false; cnt = [0, 0, 0, 0];
    root.innerHTML = `
      <div class="g-head"><b>${LL(`账本 · 第 ${r + 1} / ${Q.length} 行`, `Account · line ${r + 1} of ${Q.length}`)}</b><span>${T.write ? LL('用古埃及数字写进账本', 'Write it with Egyptian number signs') : LL('读出账本上记的数', 'Read the number on the account')}</span></div>
      <div style="display:grid;gap:12px;justify-items:center">
        <svg id="nbPap" viewBox="0 0 360 120" style="width:min(500px,100%);height:auto;border-radius:12px;border:1.5px solid var(--line)" role="img" aria-label="${LL('纸莎草账本', 'Papyrus account')}">${strip(T.write ? 0 : T.n, T.it)}</svg>
        ${T.write ? `
          <p style="margin:0;font-size:18px">${LL(`要写：<b>${nm(T.n)} ${T.what}</b>`, `Write: <b>${nm(T.n)} ${T.what}</b>`)}</p>
          <ul class="plan-rows" style="width:min(500px,100%)">${VAL.map((v, k) => `
            <li data-k="${k}"><div class="pr-t" style="display:flex;align-items:center;gap:10px"><svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">${paths(NUM[v])}</svg><span><b>${NUMN[v]}</b><span>= ${nm(v)}</span></span></div>
              <div class="stepper"><button class="st-btn" data-d="-1" aria-label="${LL(`${NUMN[v]}减少`, `${NUMN[v]}: fewer`)}">−</button><output id="nbV${k}">0</output><button class="st-btn" data-d="1" aria-label="${LL(`${NUMN[v]}增加`, `${NUMN[v]}: more`)}">+</button></div>
              <em class="pr-ok" aria-hidden="true"></em></li>`).join('')}</ul>
          <div class="row"><button class="btn" id="nbOk">${LL('写好了', 'Write it')}</button><button class="btn ghost" id="nbReset">${LL('清零', 'Reset')}</button></div>`
        : `<div class="jopts" style="--n:3;width:min(500px,100%)">${T.opts.map((o, k) => `<button class="jopt" data-v="${o}" style="--oc:${['#3559b8', '#8a6a4a', '#2a8c84'][k]}"><small>${k + 1}</small><b>${nm(o)}</b></button>`).join('')}</div>`}
        <p class="g-hint" id="nbHint" style="width:100%">${T.write ? LL('大的符号写在前面。每种符号要几个？用 + − 调整，账本上会马上出现。', 'Big signs go first. How many of each sign do you need? Use + and −, and watch the account fill in.') : LL('先数一数每种符号有几个，再加起来。', 'Count how many of each sign there are, then add them up.')}</p>
      </div>`;
    const hint = $('#nbHint', root);
    if (!T.write) {
      root.querySelectorAll('.jopt').forEach(b => b.addEventListener('click', () => {
        if (lock) return;
        const v = +b.dataset.v, d = digits(T.n);
        const how = VAL.map((u, k) => d[k] ? LL(`${d[k]} 个${NUMN[u]}是 ${d[k] * u}`, `${d[k]} × ${NUMN[u].toLowerCase()} = ${d[k] * u}`) : '').filter(Boolean).join(LL('，', ', '));
        if (v === T.n) {
          lock = true; sfx.good(); b.classList.add('right');
          root.querySelectorAll('.jopt').forEach(o => { o.disabled = true; });
          const msg = LL(`${how}，一共 ${T.n}。账本上记着 ${T.n} ${T.what}。`, `${how}: ${nm(T.n)} in all. The account records ${nm(T.n)} ${T.what}.`);
          hint.innerHTML = LL(`<b class="okc">读对了！</b>${msg}`, `<b class="okc">Well read!</b> ${msg}`); peek(hint);
          timer = setTimeout(next, readTime(msg));
        } else {
          mistakes++; sfx.bad(); shake(b); b.disabled = true; b.classList.add('wrong');
          hint.textContent = v < 10 ? LL('不是只数符号的个数哦：每种符号代表的数不一样。', 'Not just how many signs there are: each kind of sign stands for a different amount.')
            : LL(`再看看：哪种符号代表 100，哪种代表 10？大的符号写在前面。`, 'Look again: which sign means 100, and which means 10? The big signs come first.');
          peek(hint);
        }
      }));
      return;
    }
    const pap = $('#nbPap', root);
    const show = () => {
      const n = cnt.reduce((a, c, k) => a + c * VAL[k], 0);
      pap.innerHTML = strip(n, T.it);
      cnt.forEach((c, k) => { $(`#nbV${k}`, root).textContent = c; root.querySelector(`.plan-rows li[data-k="${k}"]`).classList.remove('ok', 'bad'); });
    };
    root.querySelectorAll('.plan-rows li').forEach(li => {
      const k = +li.dataset.k;
      li.querySelectorAll('.st-btn').forEach(b => b.addEventListener('click', () => {
        if (lock) return;
        const v = Math.max(0, Math.min(9, cnt[k] + +b.dataset.d));
        if (v === cnt[k]) return;
        cnt[k] = v; sfx.click(); show();
      }));
    });
    $('#nbReset', root).addEventListener('click', () => { if (lock) return; sfx.click(); cnt = [0, 0, 0, 0]; show(); });
    $('#nbOk', root).addEventListener('click', () => {
      if (lock) return;
      const d = digits(T.n);
      const wrong = d.findIndex((v, k) => v !== cnt[k]);
      d.forEach((v, k) => { const li = root.querySelector(`.plan-rows li[data-k="${k}"]`); li.classList.toggle('ok', v === cnt[k]); li.classList.toggle('bad', v !== cnt[k]); });
      if (wrong < 0) {
        lock = true; sfx.good();
        root.querySelectorAll('.st-btn, #nbOk, #nbReset').forEach(b => { b.disabled = true; });
        const zero = d.includes(0) && T.n > 99 ? LL('没有的位就空着：古埃及数字里没有 0。', 'An empty place is simply left out: Egyptian numbers have no zero.') : '';
        const msg = LL(`${nm(T.n)} ${T.what}，写进账本了。${zero}`, `${nm(T.n)} ${T.what}, written in the account. ${zero}`);
        hint.innerHTML = LL(`<b class="okc">写对了！</b>${msg}`, `<b class="okc">Perfect!</b> ${msg}`); peek(hint);
        timer = setTimeout(next, readTime(msg));
      } else {
        mistakes++; sfx.bad(); shake($('#nbOk', root));
        const v = VAL[wrong];
        hint.textContent = LL(`${NUMN[v]}的个数不对。${nm(T.n)} 里有几个 ${nm(v)}？`, `The number of ${NUMN[v].toLowerCase()} signs isn't right. How many ${nm(v)}s are there in ${nm(T.n)}?`);
        peek(hint);
      }
    });
    show();
  }
  function next() { r++; if (r < Q.length) render(); else done(score(mistakes, 0, 2)); }
  render();
  return () => clearTimeout(timer);
}

// Lesson 3: which of the Rosetta Stone's three scripts is each card about?
const STONE = band => `<svg viewBox="0 0 90 110" width="70" height="86" aria-hidden="true"><path d="M14 18l20-10 30 4 12 10 4 80H8z" fill="#3d3a3a"/>${band >= 0 ? `<rect x="${band ? 8 : 16}" y="${[16, 44, 74][band]}" width="${band ? 72 : 62}" height="${[26, 28, 30][band]}" fill="#d9a441" opacity=".55"/>` : ''}<path d="M10 44h70M9 74h72" stroke="#6b6868" stroke-width="2"/><text x="45" y="62" text-anchor="middle" font-size="18" fill="#fff" font-weight="900">?</text></svg>`;
function sbRosetta(root, done) {
  const hiero = `<svg viewBox="0 0 300 70" style="width:min(300px,100%);height:auto" aria-hidden="true">${['m', 'n', 'i', 'w', 'r', 'a', 'k'].map((k, i) => glyphAt(GLY[k], 8 + i * 41, 14, 40)).join('')}</svg>`;
  const demotic = `<svg viewBox="0 0 240 50" style="width:min(300px,100%);height:auto" aria-hidden="true"><path d="${DEMOTIC}" transform="translate(0 6)" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`;
  const greek = `<p style="margin:6px 0;font:600 30px/1.2 serif;letter-spacing:3px;color:${INK}">ΠΤΟΛΕΜΑΙΟΣ</p>`; // i18n-ok: Greek letters of the king's name
  const ptolemy = `<svg viewBox="0 0 330 70" style="width:min(320px,100%);height:auto" aria-hidden="true"><rect x="4" y="6" width="310" height="58" rx="29" fill="#f6ecd2" stroke="#b5832e" stroke-width="4"/><path d="M322 10v50" stroke="#b5832e" stroke-width="6" stroke-linecap="round"/>${['p', 't', 'w', 'l', 'm', 'i', 'i', 's'].map((k, i) => glyphAt(GLY[k], 20 + i * 35, 18, 34)).join('')}</svg>`;
  const txt = s => `<p style="margin:8px 0 0;font-size:18px;font-weight:700;line-height:1.45">${s}</p>`;
  const items = [
    { a: 'h', card: hiero + txt(LL('鸟、水波、嘴巴……一个个小图画', 'Birds, water, a mouth… little pictures')), why: LL('这是象形文字：用小图画当符号，刻在神庙、墓室和纪念碑上。', 'These are hieroglyphs: little pictures used as signs, carved on temples, tombs and monuments.') },
    { a: 'g', card: greek + txt(LL('这些字母，1799 年的学者也认识', 'Scholars in 1799 could read these letters')), why: LL('这是古希腊文。学者们读得懂它，所以它成了破解另外两种文字的钥匙。', 'This is ancient Greek. Scholars could read it, so it became the key to the other two scripts.') },
    { a: 'd', card: STONE(1) + txt(LL('石碑中间那一段，用的是当时人们日常写的字', 'The middle band of the stone, in the everyday writing of the time')), why: LL('中间是世俗体：写信、记账、签合同都用它，写起来很快。', 'The middle band is demotic: used for letters, accounts and contracts, and quick to write.') },
    { a: 'h', card: txt(LL('它的名字在古希腊语里的意思是“神圣的雕刻”', 'In Greek, its name means “sacred carvings”')), why: LL('“象形文字”（hieroglyph）来自希腊语：hieros 是“神圣”，glyphein 是“雕刻”。', '“Hieroglyph” comes from Greek: hieros means “sacred” and glyphein means “to carve”.') },
    { a: 'd', card: demotic + txt(LL('连在一起的快写笔画，几乎看不出是图画', 'Quick joined-up strokes that hardly look like pictures')), why: LL('这是世俗体。它的名字意思是“人民的”，因为普通人每天都在用。', 'This is demotic. Its name means “of the people”, because everyday life was written in it.') },
    { a: 'g', card: STONE(2) + txt(LL('石碑最下面一段，是当时统治埃及的托勒密王朝的语言', 'The bottom band: the language of the Ptolemies, who ruled Egypt then')), why: LL('托勒密王朝的国王讲希腊语，所以公告也用古希腊文写了一遍。', 'The Ptolemy kings spoke Greek, so the message was written in Greek too.') },
    { a: 'h', card: ptolemy + txt(LL('商博良对照王名圈里的“托勒密”，发现这些符号也能表示读音', 'Champollion matched “Ptolemy” in a cartouche and found these signs spell sounds')), why: LL('商博良破解的是象形文字！石碑最上面那段破损最多，但王名圈帮了大忙。', 'Champollion cracked the hieroglyphs! The top band is the most broken, but the cartouches helped hugely.') },
  ];
  return judgeDrill(root, done, {
    head: (i, n) => LL(`罗塞塔石碑 · 第 ${i + 1} / ${n} 张卡片`, `Rosetta Stone · card ${i + 1} of ${n}`),
    sub: LL('同一份公告，三种文字', 'One message, three scripts'),
    items,
    opts: [{ id: 'h', name: LL('象形文字', 'Hieroglyphs'), color: '#3559b8' }, { id: 'd', name: LL('世俗体', 'Demotic'), color: '#8a6a4a' }, { id: 'g', name: LL('古希腊文', 'Greek'), color: '#2a8c84' }],
    card: it => it.card, answer: it => it.a, why: it => it.why,
    prompt: () => LL('这张卡片说的是哪一种文字？', 'Which script is this card about?'),
  });
}

// Lesson 4 (supervisor): plan an exhibition and a publication within the weeks you have.
const sbPlan = (root, done) => pickDrill(root, done, {
  unit: '周', qty: n => `${n} week${n === 1 ? '' : 's'}`, // i18n-ok: unit builds the Chinese amounts, qty the English ones
  rounds: [
    { title: LL('新展览“古埃及的文字”', 'New show: “Writing in Ancient Egypt”'), sub: LL('三个月后开幕，准备时间一共 10 周', 'It opens in three months: you have 10 weeks to prepare'), cap: 10, slack: 1,
      tip: LL('先找出不能少的工作（看卡片上的理由），再用剩下的时间挑选精彩内容。', 'First find the jobs you cannot skip (read the reasons on the cards), then fill the time left with extras.'),
      cards: [
        { name: LL('修复师检查每件展品', 'Conservator checks every object'), why: LL('脆弱的纸莎草要确认能安全展出', 'Fragile papyri must be safe to show'), cost: 2, must: LL('展品要先确认安全，才能放进展柜。', 'Objects must be checked as safe before they go on show.') },
        { name: LL('写阿拉伯语和英语的说明牌', 'Labels in Arabic and English'), why: LL('本地观众和外国游客都要看得懂', 'Local visitors and tourists all need to read them'), cost: 2, must: LL('观众要能读懂每件展品是什么。', 'Visitors must be able to read what each object is.') },
        { name: LL('请另一位专家核对译文', 'A second expert checks the translations'), why: LL('展出的翻译不能有错', 'Translations on show must be right'), cost: 1, must: LL('墙上的错误会被成千上万的人读到。', 'A mistake on the wall would be read by thousands of people.') },
        { name: LL('“写你的名字”互动角', '“Write your name” corner'), why: LL('小朋友亲手用象形文字写名字', 'Children write their names in hieroglyphs'), cost: 2 },
        { name: LL('商博良的故事短片', 'Short film about Champollion'), why: LL('讲他怎样读懂象形文字', 'How he cracked the hieroglyphs'), cost: 3 },
        { name: LL('巨型古代图书馆模型', 'Giant model of the ancient library'), why: LL('很壮观，但要做很久', 'Amazing, but slow to build'), cost: 5 },
        { name: LL('语音导览', 'Audio guide'), why: LL('一边走一边听故事', 'Stories to listen to as you walk'), cost: 2 },
      ],
      done: LL('必须做的工作都在，再加上你挑的精彩内容，正好在开幕前完成！', 'All the must-dos plus the extras you chose, finished just in time for opening!') },
    { title: LL('发表一份新读懂的纸莎草', 'Publishing a newly read papyrus'), sub: LL('纸莎草文献学家读懂了一封古代家书。你有 6 周时间', 'A papyrologist has read an ancient family letter. You have 6 weeks'), cap: 6, slack: 1,
      tip: LL('学者发表成果之前，要确认读得对、记录得清楚。', 'Before scholars publish, they make sure the reading is right and the record is clear.'),
      cards: [
        { name: LL('用特殊光线拍高清照片', 'Photograph it under special light'), why: LL('褪色的墨迹也能看清', 'So faded ink shows up'), cost: 2, must: LL('别的学者要能看照片，自己检查读得对不对。', 'Other scholars need the photos to check the reading for themselves.') },
        { name: LL('请第二位专家核对释读', 'A second expert checks the reading'), why: LL('两双眼睛比一双更可靠', 'Two pairs of eyes are better than one'), cost: 1, must: LL('发表之前一定要有人复核。', 'Work must be checked before it is published.') },
        { name: LL('写出译文和注释', 'Write the translation and notes'), why: LL('说明每个难词是怎么读出来的', 'Explain how each tricky word was read'), cost: 2, must: LL('这就是要发表的成果本身！', 'This is the result you are publishing!') },
        { name: LL('办一场公开讲座', 'Give a public talk'), why: LL('和大家分享这封信的故事', 'Share the story of the letter with everyone'), cost: 1 },
        { name: LL('写一本儿童绘本', "Write a children's picture book"), why: LL('很棒，但要花很多时间', 'Lovely, but it takes a long time'), cost: 3 },
        { name: LL('拍一部纪录片', 'Make a documentary'), why: LL('需要摄制组，时间太长', 'It needs a film crew and lots of time'), cost: 4 },
      ] },
  ],
  outro: LL('照片、复核、译文都安排好了。项目负责人就是这样：先保证准确，再把知识分享给大家。', 'Photos, checks and translation: all planned. That is what a project leader does: get it right first, then share it with everyone.'),
});

export const courses = [
  { name: LL('写象形文字', 'Writing Hieroglyphs'), tag: LL('古文字研究室', 'Ancient Texts Study'), run: sbCartouche,
    rank: LL('见习研究员', 'Research Trainee'),
    quiz: { q: LL('一行象形文字，应该从哪边开始读？', 'Where do you start reading a line of hieroglyphs?'), opts: [LL('永远从左边开始', 'Always from the left'), LL('从人和动物的脸朝着的那一边开始', 'From the side the people and animals face'), LL('从中间开始', 'From the middle')], a: 1, why: LL('象形文字可以从左往右写，也可以从右往左写。看看人和动物的脸朝哪边，就从那一边开始读。', 'Hieroglyphs can run left to right or right to left. See which way the people and animals face, and start reading from that side.') },
    learn: LL('象形文字不只是图画。很多符号代表一个读音：猫头鹰读“m”，水波读“n”，嘴巴读“r”。古埃及人写字时常常省略元音；国王和王后的名字写在一个椭圆形的圈里，叫作“王名圈”。今天，我们也能用这些符号拼出自己的名字。', 'Hieroglyphs are more than pictures. Many signs stand for a sound: the owl says “m”, the water ripple says “n” and the mouth says “r”. Scribes usually left out the vowels, and the names of kings and queens were written inside an oval loop called a cartouche. Today we can use the same signs to spell our own names.'),
    task: LL('看着符号表，按读音把 3 个小朋友的名字写进王名圈。', "Use the sign chart to spell 3 children's names, sound by sound, inside a cartouche."),
    recap: LL('猫头鹰 = m，水波 = n，嘴巴 = r，面包 = t。名字写在王名圈里，符号的脸朝向开始读的那一边。', 'Owl = m, water = n, mouth = r, bread = t. Names go inside a cartouche, and the signs face the side where reading starts.') },
  { name: LL('古埃及数字', 'Egyptian Numbers'), tag: LL('数字化实验室', 'Digitisation Lab'), run: sbNumbers,
    rank: LL('纸莎草文献学家', 'Papyrologist'),
    quiz: { q: LL('用古埃及数字写 12，要用哪些符号？', 'How do you write 12 in Egyptian numbers?'), opts: [LL('12 条竖线', '12 strokes'), LL('1 卷绳子和 2 个 ∩', 'One coil of rope and two ∩'), LL('1 个 ∩ 和 2 条竖线', 'One ∩ and two strokes')], a: 2, why: LL('∩ 代表 10，竖线代表 1：10 + 1 + 1 = 12。', '∩ means 10 and a stroke means 1: 10 + 1 + 1 = 12.') },
    learn: LL('古埃及人用不同的符号表示 1、10、100 和 1000：竖线是 1，∩（绊牛的绳子）是 10，一卷绳子是 100，一朵莲花是 1000。把符号加起来，就是这个数。工人领了多少面包和啤酒，都记在纸莎草账本上。一份刚扫描好的账本，正等着你来读。', 'The ancient Egyptians used different signs for 1, 10, 100 and 1,000: a stroke is 1, a ∩ (a hobble for tying cattle) is 10, a coil of rope is 100 and a lotus flower is 1,000. Add the signs up to get the number. How much bread and beer the workers received was written in papyrus accounts, and a newly scanned one is waiting for you.'),
    task: LL('读出账本上的 2 个数，再用符号写出 3 个数。', 'Read 2 numbers on the account, then write 3 numbers with the signs.'),
    recap: LL('竖线 1，∩ 10，绳圈 100，莲花 1000。古埃及数字没有 0：没有的位，就什么都不写。', 'Stroke 1, ∩ 10, coil 100, lotus 1,000. There is no zero sign: an empty place is simply left out.') },
  { name: LL('罗塞塔石碑', 'The Rosetta Stone'), tag: LL('文字展厅', 'Scripts Gallery'), run: sbRosetta,
    rank: LL('埃及学家', 'Egyptologist'),
    quiz: { q: LL('罗塞塔石碑上刻着哪三种文字？', 'Which three scripts are on the Rosetta Stone?'), opts: [LL('象形文字、世俗体和古希腊文', 'Hieroglyphs, demotic and Greek'), LL('阿拉伯文、英文和法文', 'Arabic, English and French'), LL('象形文字、中文和拉丁文', 'Hieroglyphs, Chinese and Latin')], a: 0, why: LL('同一份公告写了三遍：象形文字、世俗体和古希腊文。学者看得懂古希腊文，才能对照着破解另外两种。', 'The same message was written three times: in hieroglyphs, demotic and Greek. Scholars could read the Greek, so they could crack the other two by comparing.') },
    learn: LL('罗塞塔石碑上的同一份公告，用三种文字写了三遍：最上面是象形文字，中间是世俗体，最下面是古希腊文。埃及学家要能认出不同的文字，也要知道每种文字是谁、在什么时候用的。', 'The Rosetta Stone carries one message written three times: hieroglyphs at the top, demotic in the middle and Greek at the bottom. Egyptologists need to recognise each script, and know who used it and when.'),
    task: LL('看 7 张卡片，判断每张说的是哪一种文字。', 'Look at 7 cards and decide which script each one is about.'),
    recap: LL('象形文字：神圣的雕刻；世俗体：日常手写；古希腊文：当时统治者的语言，也是读懂石碑的钥匙。', "Hieroglyphs: sacred carvings. Demotic: everyday handwriting. Greek: the rulers' language, and the key to reading the stone.") },
  { name: LL('策划研究项目', 'Planning a Project'), tag: LL('研究与展览', 'Research & Exhibitions'), run: sbPlan,
    rank: LL('项目负责人', 'Project Leader'),
    quiz: { q: LL('开幕前一天，你发现一块说明牌上有个错误。怎么办？', 'The day before opening, you spot a mistake on a label. What do you do?'), opts: [LL('没关系，没人会注意', 'Leave it: nobody will notice'), LL('马上改正，再请人核对一遍', 'Fix it straight away and have it checked again'), LL('把那件展品撤下来', 'Take the object out of the show')], a: 1, why: LL('说明牌要准确：发现错误就马上改，再请同事核对，观众才能学到对的知识。', 'Labels must be right. Fix a mistake as soon as you find it and have a colleague check it, so visitors learn the right thing.') },
    learn: LL('项目负责人带领修复师、研究员、设计师和教育员，一起完成展览或研究项目。时间有限：先排好保证准确和安全的工作，再挑观众会喜欢的内容。', 'A project leader guides conservators, researchers, designers and educators to finish an exhibition or a research project. Time is limited: first plan the work that keeps things accurate and safe, then choose what visitors will love.'),
    task: LL('给两个项目做计划：必须做的不能漏，时间也不能超。', "Plan two projects: leave out no must-do, and don't go over time."),
    recap: LL('先保证准确和安全，再分享精彩的故事。', 'Accuracy and safety first, then share great stories.') },
];
