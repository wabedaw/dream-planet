// 锡瓦绿洲农场 · 农业工程师 / Siwa Oasis Farm · Agricultural Engineer: the building, the mentor's look and the four lessons.
// Visitors come in through the Farm Office. On one side is the Soil Lab, where soil samples are tested; on the other,
// the Engineer's Workshop, where new drip systems are designed. Behind them: the Store (pipes, pumps, compost), the
// Date-Packing Shed and the Olive Press. Out at the back is the farm itself: the Date Palm Grove round an old spring,
// and the olive rows, watered drop by drop from a solar pump and a tall tank.
import * as THREE from '../../three.js';
import { soft } from '../../toon.js';
import { box, cyl, sph, sign, glowMat, canvasTex } from '../../builds.js';
import { palmTrunk, frondGeo, PALM_TOP } from '../../nature.js';
import { LL } from '../../i18n.js';
import { H, shade, artBits, seatPerson } from '../../rooms.js';
import { orderDrill, judgeDrill, planDrill, score, shake, peek, svgEl, $ } from '../../games.js';
import { sfx } from '../../audio.js';
import { donkeyCart } from '../props.js';

const FARM = '#5f9a3a';
// a flat canvas drawing as a material (the drip plan on the drafting table, the solar cells)
const drawMat = (w, h, draw, glow = 0) => {
  const t = canvasTex(Math.round(w), Math.round(h), draw);
  return soft({ map: t, roughness: 0.6, ...(glow ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow } : {}) });
};
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

export const layout = {
  size: [44, 34], door: 0, wall: '#efe3c8', outer: 'plain', accent: FARM,
  rooms: [
    [LL('农场办公室', 'Farm Office'), -9, 6, 9, 17, 'terrazzo', '#eadfca'],
    [LL('土壤实验室', 'Soil Lab'), -22, 6, -9, 17, 'tile', '#e3ebe2'],
    [LL('工程师工作室', "Engineer's Workshop"), 9, 6, 22, 17, 'wood', '#d6b48a'],
    [LL('仓库', 'Store'), -22, -4, -9, 6, 'grid', '#d3d6d0'],
    [LL('椰枣包装棚', 'Date-Packing Shed'), -9, -4, 9, 6, 'stone', '#d8ccb4'],
    [LL('橄榄榨油坊', 'Olive Press'), 9, -4, 22, 6, 'stone', '#cfc7b4'],
    [LL('椰枣林', 'Date Palm Grove'), -22, -17, -2, -4, 'sand', '#dcc79d'],
    [LL('橄榄园 · 太阳能水泵', 'Olive Rows & Solar Pump'), -2, -17, 22, -4, 'sand', '#d9c69a'],
  ],
  walls: [
    [-22, 6, 22, 6, -15.5, 0, 15.5], [-22, -4, 22, -4, -15.5, -1.6, 1.6, 15.5],
    [-9, -4, -9, 17, 1, 11.5], [9, -4, 9, 17, 1, 11.5],
  ],
  props(K) {
    const A = artBits(K), tx = A.text, P = K.P;
    const D = {
      clerk: { skin: 2, hair: 'none', head: 'tudung', hat: '#e9a21f', outfit: '#f4f1ea', pants: '#3b4252' },
      designer: { skin: 1, hair: 'short', hairColor: 0, outfit: '#3d6b8c', pants: '#3a3f4b', extra: 'glasses' },
      elder: { skin: 4, hair: 'none', head: 'turban', hat: '#ffffff', outfit: '#e9e2d0', pants: '#8a7a62', age: 'senior' },
      farmer: { skin: 2, hair: 'short', hairColor: 0, outfit: '#8fb36a', pants: '#4a4f5a' },
      sorters: [
        { skin: 2, hair: 'none', head: 'tudung', hat: FARM, outfit: '#e9e2d0', pants: '#4a3f55', apron: '#ffffff' },
        { skin: 3, hair: 'none', head: 'tudung', hat: '#c94f6d', outfit: '#f4f1ea', pants: '#2b3445', apron: '#ffffff' },
        { skin: 3, hair: 'short', hairColor: 0, outfit: '#8fa3b8', pants: '#3a3f4b', apron: '#ffffff' },
        { skin: 4, hair: 'short', hairColor: 0, head: 'cap', hat: '#ffffff', outfit: '#e8694f', pants: '#3a3530', apron: '#ffffff' },
      ],
      climber: { skin: 3, hair: 'short', hairColor: 0, outfit: '#e9e2d0', pants: '#8a7a62', shoes: '#8a6a4a' },
      teacher: { skin: 2, hair: 'none', head: 'tudung', hat: '#4d8ff0', outfit: '#f4f1ea', pants: '#3b4252', hold: 'book' },
      kids: [
        { skin: 2, hair: 'twin', hairColor: 0, outfit: '#4d8ff0', pants: '#2c4a8a', age: 'kid' },
        { skin: 3, hair: 'short', hairColor: 0, outfit: '#4d8ff0', pants: '#2c4a8a', age: 'kid', head: 'sunhat', hat: '#f2b632' },
      ],
    };
    const waterM = soft({ color: '#5fb0d0', roughness: 0.1, transparent: true, opacity: 0.85 });
    const steelM = soft({ color: '#d9dee3', metalness: 0.55, roughness: 0.3 });
    const flat = (x, z, w, d, c, y = 0.012, ry = 0) => { const m = P(K.at(x, z, ry), box(w, 0.006, d), c, 0, y, 0); m.castShadow = false; return m; };
    const card = (title, rows, bg = '#ffffff', tc = FARM) => (x, w, h) => {
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = tc; x.fillRect(0, 0, w, h * 0.22);
      tx(x, title, w * 0.05, h * 0.155, h * 0.11, '#ffffff', 900);
      const gap = 0.72 / rows.length;
      rows.forEach((r, i) => { const [s, c] = Array.isArray(r) ? r : [r, '#2b2f3a']; tx(x, s, w * 0.05, h * (0.26 + gap * (i + 0.62)), h * Math.min(0.085, gap * 0.55), c, 700); });
    };
    // a row of steps joined by arrows (the drip diagram, the olive press)
    const flow = (x, w, h, y, steps, colors) => {
      const n = steps.length, bw = w * 0.9 / n, gap = w * 0.1 / (n + 1);
      steps.forEach((s, i) => {
        const bx = gap + i * (bw + gap);
        x.fillStyle = colors[i % colors.length]; x.fillRect(bx, y, bw, h * 0.42);
        tx(x, s, bx + bw / 2, y + h * 0.26, h * 0.12, '#ffffff', 800, 'center', bw * 0.92);
        if (i < n - 1) { x.fillStyle = '#5a4a32'; x.beginPath(); x.moveTo(bx + bw + gap * 0.15, y + h * 0.15); x.lineTo(bx + bw + gap * 0.85, y + h * 0.21); x.lineTo(bx + bw + gap * 0.15, y + h * 0.27); x.fill(); }
      });
    };
    // a shelf of jars or bottles in chosen colours (soil samples, olive oil)
    const jarShelf = (x, z, ry, w, colors, o = {}) => {
      const g = K.at(x, z, ry), h = o.h || 1.8, d = 0.45, wood = o.wood || '#c9b08a', rows = 4;
      for (const s of [-1, 1]) P(g, box(0.05, h, d), wood, s * (w / 2 - 0.025), h / 2, 0);
      P(g, box(w, h, 0.03), shade(wood, 0.85), 0, h / 2, -d / 2 + 0.015);
      for (let i = 0; i <= rows; i++) P(g, box(w, 0.04, d), wood, 0, 0.05 + i * (h - 0.06) / rows, 0);
      for (let i = 0; i < rows; i++) {
        const y0 = 0.07 + i * (h - 0.06) / rows;
        for (let k = 0, px = -w / 2 + 0.16; px < w / 2 - 0.12; k++, px += 0.17) {
          const c = colors[(k + i * 2) % colors.length];
          if (o.bottles) { P(g, cyl(0.055, 0.06, 0.24, 8), c, px, y0 + 0.12, 0.04); P(g, cyl(0.02, 0.02, 0.08, 6), c, px, y0 + 0.28, 0.04); P(g, cyl(0.024, 0.024, 0.03, 6), '#2b2f3a', px, y0 + 0.33, 0.04); }
          else { P(g, cyl(0.065, 0.065, 0.2, 8), c, px, y0 + 0.1, 0.04); P(g, cyl(0.07, 0.07, 0.035, 8), '#f4f1ea', px, y0 + 0.215, 0.04); }
        }
      }
      K.solid(x, z, w, d, ry);
      return g;
    };

    // ---------- trees: date palms (with bunches, or with net bags over them) and olive trees ----------
    const TRUNK = palmTrunk(), FROND = frondGeo(), [ptx, pty] = PALM_TOP;
    const frondM = ['#5e8a3a', '#6f9a44', '#557f34'].map(c => soft({ color: c, side: THREE.DoubleSide }));
    const bagM = soft({ color: '#efe6d0', roughness: 0.9 });
    const palm = (x, z, s = 1.3, o = {}) => {
      const g = K.at(x, z, o.ry || 0); g.scale.setScalar(s);
      P(g, TRUNK, '#9a8565');
      P(g, sph(0.13, 8, 6), '#5e7a30', ptx, pty + 0.02, 0);
      const n = o.young ? 8 : 12;
      for (let i = 0; i < n; i++) {
        const f = P(g, FROND, frondM[i % 3], ptx, pty, 0, { s: 0.95 + (i % 3) * 0.12 });
        f.rotation.set(-0.32 + (i % 4) * 0.17, i / n * Math.PI * 2 + (i % 2) * 0.2, 0, 'YXZ');
      }
      if (!o.young) for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.5, bx = ptx + Math.cos(a) * 0.2, bz = Math.sin(a) * 0.2;
        if (o.bags) P(g, sph(0.13, 8, 6), bagM, bx, pty - 0.3, bz, { s: [1, 1.6, 1] });
        else {
          P(g, cyl(0.012, 0.012, 0.3, 4), '#c9a24a', bx, pty - 0.12, bz);
          for (let k = 0; k < 6; k++) P(g, sph(0.045, 5, 4), k % 2 ? '#b5652a' : '#8a3f1c', bx + Math.cos(k * 2.1) * 0.06, pty - 0.25 - (k % 3) * 0.07, bz + Math.sin(k * 2.1) * 0.06);
        }
      }
      K.round(x, z, Math.max(0.15, 0.3 * s / 1.3));
      return g;
    };
    const olive = (x, z, s = 1.15, ry = 0) => {
      const g = K.at(x, z, ry); g.scale.setScalar(s);
      P(g, cyl(0.08, 0.15, 0.85, 7), '#7a6650', 0, 0.42, 0, { rz: 0.12 });
      P(g, cyl(0.05, 0.08, 0.5, 6), '#7a6650', 0.12, 0.95, 0.05, { rz: -0.5 });
      P(g, cyl(0.05, 0.08, 0.5, 6), '#7a6650', -0.12, 0.92, -0.04, { rz: 0.55 });
      for (const [bx, by, bz, r, c] of [[0, 1.3, 0, 0.55, '#7f9a62'], [0.38, 1.12, 0.1, 0.4, '#8aa66e'], [-0.36, 1.15, -0.08, 0.42, '#738f58'], [0.05, 1.55, 0.05, 0.36, '#8aa66e']]) P(g, sph(r, 9, 7), c, bx, by, bz, { s: [1, 0.72, 1] });
      for (let i = 0; i < 9; i++) P(g, sph(0.035, 5, 4), i % 3 ? '#3b3a2a' : '#6b7a2a', Math.cos(i * 1.9) * 0.5, 1.05 + (i % 3) * 0.12, Math.sin(i * 1.9) * 0.45);
      K.round(x, z, 0.3);
      return g;
    };
    // a drip line along a row: the thin black pipe, a blue dripper by each plant and a damp patch under it
    const dripRow = (x0, x1, z, xs) => {
      K.pipe(x0, 0.04, z, x1, 0.04, z, 0.025, '#262a30');
      const g = K.at(0, 0);
      for (const ex of xs) {
        P(g, sph(0.065, 8, 6), '#2f8fe0', ex, 0.08, z);
        const m = P(g, cyl(0.45, 0.45, 0.006, 16), '#8a6a44', ex, 0.016, z - 0.15); m.castShadow = false;
      }
    };

    // ---------- Farm Office: the farm map, this week's water plan, a meeting table, dates and oil from the farm ----------
    K.board(-5.2, 1.85, 6.14, { w: 4.4, h: 2.4, draw: (x, w, h) => {
      x.fillStyle = '#ecd9a8'; x.fillRect(0, 0, w, h);
      x.fillStyle = FARM; x.fillRect(0, 0, w, h * 0.16);
      tx(x, LL('锡瓦绿洲农场 · 地图', 'Siwa Oasis Farm · Map'), w / 2, h * 0.115, h * 0.085, '#ffffff', 900, 'center');
      x.fillStyle = '#cfe6ee'; x.beginPath(); x.ellipse(w * 0.89, h * 0.6, w * 0.09, h * 0.27, 0, 0, 7); x.fill();
      tx(x, LL('盐湖', 'Salt lake'), w * 0.89, h * 0.62, h * 0.055, '#3a6a80', 800, 'center', w * 0.16);
      x.fillStyle = '#cfe0a8'; x.fillRect(w * 0.04, h * 0.22, w * 0.36, h * 0.5);
      x.fillStyle = '#5e8a3a';
      for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(w * (0.08 + (i % 6) * 0.055), h * (0.32 + Math.floor(i / 6) * 0.25), h * 0.045, 0, 7); x.fill(); }
      x.fillStyle = '#5fb0d0'; x.beginPath(); x.arc(w * 0.33, h * 0.44, h * 0.06, 0, 7); x.fill();
      tx(x, LL('泉水', 'Spring'), w * 0.33, h * 0.57, h * 0.05, '#1f5f7a', 800, 'center');
      tx(x, LL('椰枣林', 'Date palms'), w * 0.2, h * 0.69, h * 0.055, '#3d5a22', 800, 'center');
      x.fillStyle = '#dbe5c0'; x.fillRect(w * 0.44, h * 0.22, w * 0.32, h * 0.5);
      for (let r = 0; r < 4; r++) {
        x.strokeStyle = '#2b2f3a'; x.lineWidth = 2; x.beginPath(); x.moveTo(w * 0.45, h * (0.3 + r * 0.1) + 6); x.lineTo(w * 0.75, h * (0.3 + r * 0.1) + 6); x.stroke();
        x.fillStyle = '#7f9a62'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(w * (0.47 + i * 0.05), h * (0.3 + r * 0.1), h * 0.03, 0, 7); x.fill(); }
      }
      tx(x, LL('橄榄园 · 滴灌', 'Olives · drip lines'), w * 0.6, h * 0.69, h * 0.055, '#3d5a22', 800, 'center');
      x.fillStyle = '#2b4a7a'; x.fillRect(w * 0.7, h * 0.76, w * 0.1, h * 0.06);
      x.fillStyle = '#f2b632'; x.beginPath(); x.arc(w * 0.66, h * 0.79, h * 0.035, 0, 7); x.fill();
      tx(x, LL('太阳能水泵', 'Solar pump'), w * 0.75, h * 0.92, h * 0.05, '#2b2f3a', 800, 'center');
      x.fillStyle = '#9a9488'; x.fillRect(w * 0.2, h * 0.78, w * 0.36, h * 0.13);
      tx(x, LL('农场的房子', 'Farm buildings'), w * 0.38, h * 0.87, h * 0.055, '#ffffff', 800, 'center');
    } });
    K.board(5.2, 1.85, 6.14, { w: 4.4, h: 2.4, draw: (x, w, h) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#3b6fb0'; x.fillRect(0, 0, w, h * 0.16);
      tx(x, LL('本周用水计划', "This Week's Water"), w / 2, h * 0.115, h * 0.085, '#ffffff', 900, 'center');
      tx(x, LL('泉水每天 16 箱 · 太阳能水泵最多 12 箱', 'Spring: 16 tanks a day · Solar pump: up to 12'), w / 2, h * 0.25, h * 0.055, '#3b4252', 700, 'center');
      const days = [LL('一', 'Mon'), LL('二', 'Tue'), LL('三', 'Wed'), LL('四', 'Thu'), LL('五', 'Fri'), LL('六', 'Sat'), LL('日', 'Sun')];
      days.forEach((d, i) => {
        const cx = w * (0.1 + i * 0.13), solar = i === 3 ? 6 : 12, unit = h * 0.0165, base = h * 0.88;
        x.fillStyle = '#5fb0d0'; x.fillRect(cx - w * 0.04, base - 16 * unit, w * 0.08, 16 * unit);
        x.fillStyle = '#f2b632'; x.fillRect(cx - w * 0.04, base - (16 + solar) * unit, w * 0.08, solar * unit);
        if (i === 3) { x.strokeStyle = '#a07a4a'; x.lineWidth = 3; for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(cx - w * 0.04, h * (0.33 + k * 0.04)); x.bezierCurveTo(cx - w * 0.01, h * (0.3 + k * 0.04), cx + w * 0.01, h * (0.36 + k * 0.04), cx + w * 0.04, h * (0.33 + k * 0.04)); x.stroke(); } }
        else { x.fillStyle = '#f2b632'; x.beginPath(); x.arc(cx, h * 0.35, h * 0.03, 0, 7); x.fill(); }
        tx(x, `${16 + solar}`, cx, base - (16 + solar) * unit - h * 0.015, h * 0.05, '#2b2f3a', 800, 'center');
        tx(x, d, cx, h * 0.95, h * 0.05, '#3b4252', 700, 'center');
      });
    } });
    { // the meeting table: two farmers going over a field plan
      K.table(-3.6, 10.6, { w: 2.4, d: 1.2, color: '#c9a66b', items: (g, h) => {
        P(g, box(0.9, 0.01, 0.6), '#f4f8fb', -0.3, h + 0.035, 0.05, { ry: 0.2 });
        P(g, cyl(0.05, 0.05, 0.7, 8), '#f4f1ea', 0.6, h + 0.08, -0.25, { rz: H });
        P(g, cyl(0.07, 0.07, 0.18, 8), '#8a6a4a', 0.75, h + 0.12, 0.25);
        P(g, box(0.26, 0.02, 0.18), '#2b2f3a', 0.25, h + 0.04, 0.3);
      } });
      for (const [cx, cz, ry, look] of [[-4.3, 11.55, Math.PI, D.elder], [-2.9, 11.55, Math.PI, null], [-4.3, 9.65, 0, null], [-2.9, 9.65, 0, D.farmer]]) {
        const c = K.chairIn(K.at(cx, cz), 0, 0, ry, '#8a6a4a');
        if (look) seatPerson(c, 0, 0, look, { arms: -1.1, nod: 0.1 }, 0.52);
        K.round(cx, cz, 0.3);
      }
    }
    A.worker(-8.2, 15.2, H, [[0, D.clerk]], { pc: 'chart', color: '#e2d3b8' });
    K.table(-5.6, 15.6, { r: 0.5, color: '#c9a66b', items: (g, h) => {
      P(g, cyl(0.3, 0.22, 0.2, 14), '#d9b97a', 0, h + 0.13, 0);
      for (let i = 0; i < 12; i++) P(g, sph(0.045, 5, 4), i % 2 ? '#8a3f1c' : '#b5652a', Math.cos(i * 1.3) * 0.18 * (i % 3 ? 1 : 0.5), h + 0.25, Math.sin(i * 1.3) * 0.18 * (i % 3 ? 1 : 0.5));
    } });
    K.board(8.86, 2.1, 15.2, { ry: -H, w: 2.6, h: 1.0, draw: (x, w, h) => {
      x.fillStyle = FARM; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#f7e9c4'; x.lineWidth = 5; x.beginPath(); x.moveTo(h * 0.5, h * 0.9); x.quadraticCurveTo(h * 0.52, h * 0.5, h * 0.45, h * 0.32); x.stroke();
      x.fillStyle = '#f7e9c4'; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.5; x.beginPath(); x.ellipse(h * 0.45 + Math.cos(a) * h * 0.17, h * 0.32 + Math.sin(a) * h * 0.13, h * 0.17, h * 0.045, a, 0, 7); x.fill(); }
      tx(x, LL('锡瓦绿洲农场', 'Siwa Oasis Farm'), w * 0.58, h * 0.5, h * 0.26, '#ffffff', 900, 'center', w * 0.7);
      tx(x, LL('欢迎参观', 'Welcome, visitors'), w * 0.58, h * 0.8, h * 0.16, '#e4f0d4', 700, 'center', w * 0.7);
    } });
    jarShelf(8.6, 15.2, -H, 1.8, ['#c9a24a', '#a8a03a', '#8a3f1c', '#b5652a'], { bottles: true, h: 1.3, wood: '#a87d55' });
    K.plant(-8.3, 7.0, 0.9); K.plant(8.3, 7.0, 0.9); K.plant(8.3, 16.4, 0.8);
    K.rug(0, 12.4, 3.2, 4.4, '#c98a4a');

    // ---------- Soil Lab: a long lab bench, the testing table, jars of soil from every field ----------
    { const g = K.counter(-21.3, 12.0, { w: 4.4, d: 0.9, ry: H, color: '#e9eef0', top: '#f7f9fa', band: FARM });
      // (in the bench's own frame: x runs along the bench, +z faces the room)
      K.monitor(g, 1.5, 1.12, -0.15, 'chart', 0.5);
      for (let i = 0; i < 5; i++) { // beakers of soil mixed with water, ready for the salt meter
        P(g, cyl(0.07, 0.06, 0.18, 10), soft({ color: '#eaf4f8', transparent: true, opacity: 0.5 }), -1.6 + i * 0.24, 1.21, 0.1);
        P(g, cyl(0.062, 0.055, 0.1, 10), ['#8a6a4a', '#b39468', '#7a5a3a', '#c9b48e', '#9a7a54'][i], -1.6 + i * 0.24, 1.17, 0.1);
      }
      P(g, box(0.24, 0.12, 0.16), '#2b2f3a', -0.2, 1.18, 0.05);
      sign(g, '2.4', 0.18, 0.06, -0.2, 1.2, 0.132, { bg: '#16233a', fg: '#5fd38d' });
      P(g, cyl(0.01, 0.01, 0.3, 5), '#9aa3ad', -0.2, 1.3, -0.02, { rx: -0.3 });
      P(g, box(0.36, 0.08, 0.28), '#c9d6dc', 0.6, 1.16, 0.05);
    }
    K.table(-15.5, 12.4, { w: 2.8, d: 1.2, color: '#f2f4f5', items: (g, h) => {
      const m = new THREE.Group(); m.position.set(-0.9, h + 0.03, 0); g.add(m); // a microscope
      P(m, box(0.22, 0.04, 0.28), '#2b2f3a', 0, 0.02, 0); P(m, box(0.06, 0.34, 0.06), '#2b2f3a', 0, 0.19, -0.1);
      P(m, box(0.16, 0.02, 0.14), '#2b2f3a', 0, 0.16, 0.02); P(m, cyl(0.035, 0.035, 0.22, 10), '#e9eef0', 0, 0.34, 0, { rx: 0.5 });
      // the moisture meter: a probe on a cable and a little screen
      P(g, box(0.2, 0.08, 0.14), '#f2b632', -0.2, h + 0.07, 0.15);
      sign(g, '2 / 10', 0.14, 0.05, -0.2, h + 0.08, 0.221, { bg: '#16233a', fg: '#5fd38d' });
      P(g, cyl(0.012, 0.012, 0.42, 6), '#b9c0c8', 0.1, h + 0.05, 0.25, { rz: H });
      // soil cores in a tray, a sieve and a trowel
      P(g, box(0.7, 0.04, 0.3), '#c9ced6', 0.6, h + 0.05, -0.2);
      for (let i = 0; i < 3; i++) P(g, cyl(0.04, 0.04, 0.6, 8), ['#8a6a4a', '#b39468', '#7a5a3a'][i], 0.6, h + 0.1, -0.3 + i * 0.1, { rz: H });
      P(g, cyl(0.18, 0.18, 0.06, 16), '#9aa3ad', 0.9, h + 0.06, 0.25);
      P(g, cyl(0.16, 0.16, 0.01, 16), '#b39468', 0.9, h + 0.09, 0.25);
    } });
    jarShelf(-19.4, 6.4, 0, 2.2, ['#8a6a4a', '#b39468', '#7a5a3a', '#c9b48e', '#9a7a54', '#e6d8b8']);
    K.board(-11.6, 2.0, 6.14, { w: 3.6, h: 1.6, draw: (x, w, h) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
      x.fillStyle = FARM; x.fillRect(0, 0, w, h * 0.2);
      tx(x, LL('给土壤做体检', 'Soil Test'), w / 2, h * 0.14, h * 0.11, '#ffffff', 900, 'center');
      tx(x, LL('湿度', 'Moisture'), w * 0.04, h * 0.34, h * 0.075, '#2b2f3a', 800);
      for (let i = 0; i < 10; i++) { x.fillStyle = i < 3 ? '#d9b36a' : i < 7 ? '#5fae5a' : '#4a8fc9'; x.fillRect(w * (0.28 + i * 0.068), h * 0.26, w * 0.06, h * 0.1); tx(x, `${i + 1}`, w * (0.31 + i * 0.068), h * 0.34, h * 0.06, '#ffffff', 800, 'center'); }
      tx(x, LL('1–3 太干', '1–3 dry'), w * 0.38, h * 0.46, h * 0.06, '#9a7a3a', 700, 'center');
      tx(x, LL('4–7 刚好', '4–7 good'), w * 0.6, h * 0.46, h * 0.06, '#2f7a3a', 700, 'center');
      tx(x, LL('8–10 太湿', '8–10 soggy'), w * 0.84, h * 0.46, h * 0.06, '#2f5f9a', 700, 'center');
      tx(x, LL('盐分：地上有白壳 = 太咸 → 洗盐、排水', 'Salt: a white crust = too salty → flush it down + drain'), w * 0.04, h * 0.66, h * 0.07, '#3b4252', 700, 'left', w * 0.92);
      tx(x, LL('养分：叶子发黄、长得小 = 加堆肥', 'Goodness: pale leaves, small plants = add compost'), w * 0.04, h * 0.86, h * 0.07, '#3b4252', 700, 'left', w * 0.92);
    } });
    K.sink(-21.3, 15.6, { ry: H, w: 1.0 });
    K.machine(-10.4, 16.3, { w: 1.2, h: 1.2, d: 0.8, color: '#e9eef0', panel: '#e8694f' });
    sign(K.at(-10.4, 16.3), LL('烘干箱', 'Drying oven'), 0.7, 0.16, 0, 1.0, 0.41, { bg: '#fbfaf3', fg: '#3b4252' });
    K.plant(-9.8, 6.7, 0.8);

    // ---------- Engineer's Workshop: the drafting table, a drip demo bed, the pump workbench ----------
    K.table(15.0, 12.6, { w: 2.0, d: 1.1, h: 0.9, color: '#e9e2d0', items: (g, h) => {
      P(g, box(1.9, 0.04, 1.0), '#a87d55', 0, h + 0.2, 0, { rx: 0.45 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.92), drawMat(360, 184, (x, w, hh) => {
        x.fillStyle = '#eef4f8'; x.fillRect(0, 0, w, hh);
        x.strokeStyle = '#cdd9e2'; x.lineWidth = 1; for (let i = 0; i < w; i += 18) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, hh); x.stroke(); } for (let i = 0; i < hh; i += 18) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
        tx(x, LL('7 号地 · 滴灌设计图', 'Field 7 · drip plan'), w * 0.04, hh * 0.14, hh * 0.1, '#2b4a7a', 900);
        x.strokeStyle = '#2b4a7a'; x.lineWidth = 4; x.beginPath(); x.moveTo(w * 0.08, hh * 0.25); x.lineTo(w * 0.08, hh * 0.92); x.stroke();
        for (let r = 0; r < 4; r++) {
          const y = hh * (0.32 + r * 0.18);
          x.strokeStyle = '#3b9ad9'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.08, y); x.lineTo(w * 0.95, y); x.stroke();
          for (let i = 0; i < 8; i++) { x.fillStyle = '#7f9a62'; x.beginPath(); x.arc(w * (0.16 + i * 0.105), y - hh * 0.05, hh * 0.035, 0, 7); x.fill(); x.fillStyle = '#2b4a7a'; x.beginPath(); x.arc(w * (0.16 + i * 0.105), y, 3, 0, 7); x.fill(); }
        }
      }));
      m.position.set(0, h + 0.235, 0.015); m.rotation.x = -H + 0.45; g.add(m);
      P(g, cyl(0.012, 0.012, 0.3, 5), '#e8694f', 0.7, h + 0.06, 0.45, { rz: H, ry: 0.4 });
    } });
    K.chair(15.0, 13.6, Math.PI, '#5d6d7e');
    K.table(21.3, 11.8, { w: 3.6, d: 0.9, ry: H, color: '#a87d55', items: (g, h) => { // the pump workbench
      P(g, cyl(0.18, 0.18, 0.5, 14), '#3b6fb0', -1.0, h + 0.21, 0, { rz: H });
      P(g, box(0.3, 0.3, 0.3), '#2b2f3a', -0.6, h + 0.18, 0);
      for (let i = 0; i < 2; i++) P(g, new THREE.TorusGeometry(0.22, 0.04, 6, 18), '#262a30', 0.2 + i * 0.06, h + 0.07 + i * 0.07, 0.05, { rx: H });
      for (let i = 0; i < 6; i++) P(g, cyl(0.03, 0.03, 0.08, 6), ['#3b9ad9', '#2b2f3a', '#e9a21f'][i % 3], 0.8 + (i % 3) * 0.12, h + 0.07, -0.15 + Math.floor(i / 3) * 0.2);
      P(g, box(0.5, 0.03, 0.35), '#1f3a6b', 1.3, h + 0.05, 0.0);
    } });
    K.board(21.86, 2.0, 11.8, { ry: -H, w: 3.0, h: 0.9, draw: card(LL('水泵修理台', 'Pump Bench'), [LL('先关电，再动手', 'Switch off first, then fix'), LL('螺丝放在托盘里', 'Keep screws in the tray')], '#ffffff', '#3b6fb0') });
    { // the drip demo bed: a little row of plants with a drip line and drops of water
      const g = K.at(12.4, 9.6);
      P(g, box(1.8, 0.5, 1.0), '#a87d55', 0, 0.25, 0);
      P(g, box(1.7, 0.04, 0.9), '#d9c49a', 0, 0.51, 0);
      K.pipe(11.55, 0.56, 9.75, 13.25, 0.56, 9.75, 0.02, '#262a30');
      for (let i = 0; i < 4; i++) {
        const px = -0.6 + i * 0.4;
        P(g, cyl(0.012, 0.016, 0.22, 5), '#5a7a3a', px, 0.64, -0.05);
        P(g, sph(0.1, 7, 5), '#6fae4a', px, 0.78, -0.05, { s: [1, 0.7, 1] });
        P(g, sph(0.03, 6, 4), '#3b9ad9', px, 0.58, 0.15);
        const m = P(g, cyl(0.12, 0.12, 0.006, 12), '#a88a5e', px, 0.535, 0.08); m.castShadow = false;
      }
      sign(g, LL('滴灌小样板', 'Drip demo'), 0.8, 0.18, 0, 0.3, 0.505, { bg: '#fbfaf3', fg: '#2b4a7a' });
      K.solid(12.4, 9.6, 1.8, 1.0);
    }
    A.worker(12.0, 6.75, 0, [[0, D.designer]], { pc: 'design', color: '#e2d3b8' });
    K.board(12.0, 2.2, 6.14, { w: 3.4, h: 1.3, draw: (x, w, h) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#3b6fb0'; x.fillRect(0, 0, w, h * 0.24);
      tx(x, LL('滴灌是怎样工作的', 'How Drip Irrigation Works'), w / 2, h * 0.17, h * 0.13, '#ffffff', 900, 'center');
      flow(x, w, h, h * 0.36, [LL('水箱', 'Tank'), LL('过滤器', 'Filter'), LL('主管', 'Main pipe'), LL('滴灌管', 'Drip line'), LL('滴头', 'Dripper'), LL('根', 'Roots')], ['#3b6fb0', '#2a9d8f', '#3b6fb0', '#262a30', '#3b9ad9', '#8a6a4a']);
      tx(x, LL('一滴一滴，正好落在根旁边', 'Drop by drop, right by the roots'), w / 2, h * 0.93, h * 0.1, '#3b4252', 700, 'center');
    } });
    K.shelf(18.8, 6.4, { w: 2.0, h: 1.8, fill: 'boxes', color: '#a87d55' });
    K.plant(21.3, 16.3, 0.9);

    // ---------- Store: reels of drip pipe, pumps, compost, the tool wall and a pump being mended ----------
    for (const z of [3.6, 2.2]) { // reels of drip pipe
      const g = K.at(-21.2, z);
      P(g, cyl(0.55, 0.55, 0.5, 20), '#262a30', 0, 0.3, 0);
      P(g, cyl(0.6, 0.6, 0.04, 20), '#e9a21f', 0, 0.04, 0); P(g, cyl(0.6, 0.6, 0.04, 20), '#e9a21f', 0, 0.56, 0);
      P(g, cyl(0.18, 0.18, 0.52, 10), '#e9a21f', 0, 0.3, 0);
      K.round(-21.2, z, 0.6);
    }
    K.board(-21.86, 1.7, -1.2, { ry: H, w: 3.0, h: 1.6, draw: (x, w, h) => {
      x.fillStyle = '#c9a66b'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#a07e4a'; for (let i = 0; i < 14; i++) for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(w * (0.04 + i * 0.07), h * (0.08 + k * 0.14), 2.5, 0, 7); x.fill(); }
      const lab = (s, px) => { x.fillStyle = '#fbfaf3'; x.fillRect(w * (px - 0.09), h * 0.82, w * 0.18, h * 0.12); tx(x, s, w * px, h * 0.91, h * 0.06, '#5a3a22', 800, 'center', w * 0.17); };
      x.strokeStyle = '#8a6a4a'; x.lineWidth = 8; x.beginPath(); x.ellipse(w * 0.11, h * 0.42, w * 0.06, h * 0.28, 0, 0, 7); x.stroke(); lab(LL('攀爬绳带', 'Climbing belt'), 0.11);
      x.fillStyle = '#f4f1ea'; x.beginPath(); x.moveTo(w * 0.25, h * 0.2); x.lineTo(w * 0.35, h * 0.2); x.lineTo(w * 0.37, h * 0.7); x.lineTo(w * 0.23, h * 0.7); x.fill(); lab(LL('花粉袋', 'Pollen bag'), 0.3);
      x.fillStyle = '#8a6a4a'; x.fillRect(w * 0.48, h * 0.12, w * 0.02, h * 0.6); x.fillStyle = '#6b7079'; x.fillRect(w * 0.44, h * 0.62, w * 0.1, h * 0.08); lab(LL('锄头', 'Hoe'), 0.49);
      x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(w * 0.62, h * 0.2); x.lineTo(w * 0.74, h * 0.62); x.lineTo(w * 0.69, h * 0.64); x.lineTo(w * 0.6, h * 0.24); x.fill(); x.fillStyle = '#e8694f'; x.fillRect(w * 0.6, h * 0.12, w * 0.04, h * 0.1); lab(LL('修枝锯', 'Pruning saw'), 0.67);
      x.fillStyle = '#f2b632'; x.fillRect(w * 0.82, h * 0.15, w * 0.07, h * 0.14); x.fillStyle = '#9aa3ad'; x.fillRect(w * 0.845, h * 0.29, w * 0.02, h * 0.42); lab(LL('湿度探针', 'Moisture probe'), 0.86);
    } });
    { // compost sacks against the wall
      const g = K.at(-19.6, 5.3);
      for (const [sx, sy, ry] of [[-0.55, 0.18, 0.05], [0.55, 0.18, -0.05], [0, 0.5, 0.1]]) P(g, box(1.0, 0.32, 0.55), '#7a5a3a', sx, sy, 0, { ry });
      sign(g, LL('堆肥', 'Compost'), 0.6, 0.16, 0, 0.5, 0.285, { bg: '#e9dcc0', fg: '#5a3a22' });
      K.solid(-19.6, 5.3, 2.1, 0.6);
    }
    { // new pumps on a pallet
      const g = K.at(-11.4, 5.2);
      P(g, box(1.6, 0.14, 1.0), '#c9a66b', 0, 0.07, 0);
      for (const sx of [-0.4, 0.4]) { P(g, cyl(0.2, 0.2, 0.55, 14), '#3b6fb0', sx, 0.44, 0, { rx: H }); P(g, box(0.3, 0.3, 0.3), '#2b2f3a', sx, 0.44, -0.38); }
      sign(g, LL('新水泵', 'New pumps'), 0.7, 0.16, 0, 0.3, 0.505, { bg: '#fbfaf3', fg: '#2b4a7a' });
      K.solid(-11.4, 5.2, 1.6, 1.0);
    }
    { // a wheelbarrow of compost
      const g = K.at(-17.4, 1.0, 0.6);
      P(g, box(0.7, 0.3, 0.9), '#5aac5f', 0, 0.5, 0.05);
      P(g, box(0.62, 0.06, 0.82), '#5a4030', 0, 0.63, 0.05);
      P(g, cyl(0.18, 0.18, 0.08, 12), '#2b2f3a', 0, 0.18, 0.55, { rz: H });
      for (const s of [-1, 1]) { P(g, box(0.05, 0.05, 1.0), '#8a6a4a', s * 0.25, 0.45, -0.4); P(g, box(0.05, 0.35, 0.05), '#6b7079', s * 0.25, 0.18, -0.25); }
      K.solid(-17.4, 1.0, 1.0, 1.4, 0.6);
    }
    K.shelf(-18.8, -3.58, { w: 2.2, h: 1.8, fill: 'boxes' });
    K.crate(-21.2, -3.2, { w: 0.9, h: 0.7, d: 0.7, label: LL('滴头', 'Drippers') });
    K.table(-11.6, -3.1, { w: 2.4, d: 0.9, color: '#a87d55', items: (g, h) => { // a pump in pieces
      P(g, cyl(0.17, 0.17, 0.45, 14), '#3b6fb0', -0.5, h + 0.2, 0, { rz: H });
      P(g, cyl(0.12, 0.12, 0.08, 12), '#9aa3ad', 0.05, h + 0.07, 0.15);
      P(g, cyl(0.07, 0.07, 0.04, 10), '#c9ced6', 0.3, h + 0.05, -0.1);
      P(g, box(0.4, 0.04, 0.25), '#c9ced6', 0.7, h + 0.05, 0.05);
      P(g, box(0.25, 0.03, 0.05), '#9aa3ad', 0.4, h + 0.045, 0.25, { ry: 0.5 });
    } });
    K.lamp(-9.8, -3.3);

    // ---------- Date-Packing Shed: sorting tables, crates of dates, palm-leaf baskets ----------
    const dateHeap = (g, h, x0, w) => { for (let i = 0; i < 26; i++) P(g, sph(0.05, 5, 4), i % 3 ? '#8a3f1c' : '#b5652a', x0 + ((i * 37) % 100) / 100 * w - w / 2, h + 0.06 + (i % 4) * 0.015, ((i * 53) % 100) / 100 * 0.5 - 0.25, { s: [1, 0.8, 1.4] }); };
    for (const sx of [-4.6, 4.6]) {
      K.table(sx, 3.4, { w: 3.2, d: 1.1, h: 0.88, color: '#d9c9a8', items: (g, h) => {
        dateHeap(g, h, 0, 1.2);
        [['#e9a21f', -1.2], ['#c98a4a', 1.0], ['#8a9a6a', 1.4]].forEach(([c, px], i) => { P(g, box(0.36, 0.08, 0.5), c, px - (i === 0 ? 0 : 0.05), h + 0.07, 0); for (let k = 0; k < 6; k++) P(g, sph(0.04, 5, 4), '#8a3f1c', px - 0.1 + (k % 3) * 0.1, h + 0.13, -0.12 + Math.floor(k / 3) * 0.2); });
      } });
      D.sorters.slice(sx < 0 ? 0 : 2, sx < 0 ? 2 : 4).forEach((look, i) => A.stander(sx - 0.8 + i * 1.6, 2.45, 0, look, { arms: -0.9, nod: 0.35 }));
    }
    K.board(-6.2, 2.0, -3.86, { w: 3.0, h: 1.2, draw: (x, w, h) => {
      x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#8a3f1c'; x.fillRect(0, 0, w, h * 0.24);
      tx(x, LL('椰枣分级', 'Sorting the Dates'), w / 2, h * 0.17, h * 0.13, '#ffffff', 900, 'center');
      [[LL('最好的', 'The best'), LL('→ 礼盒', '→ gift boxes'), '#e9a21f'], [LL('小一点的', 'Smaller'), LL('→ 椰枣酱', '→ date paste'), '#c98a4a'], [LL('破了的', 'Damaged'), LL('→ 动物饲料', '→ animal feed'), '#8a9a6a']].forEach(([a, b, c], i) => {
        const bx = w * (0.04 + i * 0.32);
        x.fillStyle = c; x.fillRect(bx, h * 0.32, w * 0.28, h * 0.6);
        tx(x, a, bx + w * 0.14, h * 0.56, h * 0.12, '#ffffff', 900, 'center', w * 0.26);
        tx(x, b, bx + w * 0.14, h * 0.8, h * 0.1, '#ffffff', 700, 'center', w * 0.26);
      });
    } });
    K.board(-8.86, 1.85, -2.4, { ry: H, w: 2.6, h: 1.6, draw: (x, w, h) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
      x.fillStyle = FARM; x.fillRect(0, 0, w, h * 0.2);
      tx(x, LL('椰枣树日历', 'Date Palm Calendar'), w / 2, h * 0.14, h * 0.11, '#ffffff', 900, 'center');
      [[LL('春', 'Spring'), LL('授粉', 'Pollinate'), '#e88aa8'], [LL('夏', 'Summer'), LL('果串长大', 'Bunches grow'), '#e9b83a'], [LL('秋', 'Autumn'), LL('收获', 'Harvest'), '#d9772f'], [LL('冬', 'Winter'), LL('休息、修剪', 'Rest & prune'), '#7a9ab0']].forEach(([s, j, c], i) => {
        const bx = w * (0.03 + i * 0.245), bw = w * 0.225;
        x.fillStyle = c; x.fillRect(bx, h * 0.27, bw, h * 0.68);
        tx(x, s, bx + bw / 2, h * 0.42, h * 0.1, '#ffffff', 900, 'center', bw * 0.92);
        x.fillStyle = 'rgba(255,255,255,0.85)';
        if (i === 0) for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(bx + bw * (0.3 + (k % 3) * 0.2), h * (0.55 + Math.floor(k / 3) * 0.08), h * 0.03, 0, 7); x.fill(); }
        else if (i < 3) { x.fillStyle = i === 1 ? '#5e8a3a' : '#8a3f1c'; for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(bx + bw * (0.35 + (k % 3) * 0.15), h * (0.52 + Math.floor(k / 3) * 0.07), h * 0.035, 0, 7); x.fill(); } }
        else { x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.beginPath(); x.moveTo(bx + bw * 0.25, h * 0.7); x.quadraticCurveTo(bx + bw * 0.5, h * 0.48, bx + bw * 0.78, h * 0.56); x.stroke(); }
        tx(x, j, bx + bw / 2, h * 0.88, h * 0.075, '#ffffff', 800, 'center', bw * 0.92);
      });
    } });
    for (const [cx, cz, ry, hh] of [[7.6, -3.0, 0, 0.7], [6.5, -3.0, 0.1, 0.7], [7.6, -1.95, -0.05, 0.7]]) {
      const g = K.crate(cx, cz, { w: 0.9, h: hh, d: 0.75, ry, color: '#c9a66b', label: LL('椰枣', 'Dates') });
      for (let k = 0; k < 8; k++) P(g, sph(0.05, 5, 4), k % 2 ? '#8a3f1c' : '#b5652a', -0.3 + (k % 4) * 0.2, hh + 0.02, -0.15 + Math.floor(k / 4) * 0.3);
    }
    { // the floor scale, a crate of dates on it
      const g = K.at(5.4, -0.9);
      P(g, box(1.0, 0.08, 0.8), '#6b7079', 0, 0.04, 0);
      P(g, box(0.06, 0.9, 0.06), '#9aa3ad', 0.48, 0.45, -0.35);
      P(g, box(0.36, 0.22, 0.06), '#2b2f3a', 0.48, 0.95, -0.35);
      sign(g, '20.0 kg', 0.3, 0.14, 0.48, 0.95, -0.315, { bg: '#16233a', fg: '#5fd38d' });
      P(g, box(0.7, 0.45, 0.55), '#c9a66b', -0.08, 0.31, 0.02);
      for (let k = 0; k < 6; k++) P(g, sph(0.05, 5, 4), '#8a3f1c', -0.3 + (k % 3) * 0.2, 0.56, -0.1 + Math.floor(k / 3) * 0.2);
      K.solid(5.4, -0.9, 1.0, 0.8);
    }
    { // Grandma Aziza's palm-leaf baskets on a bench
      const g = K.bench(-6.0, 5.45, { w: 2.4, color: '#a87d55' });
      for (let i = 0; i < 4; i++) {
        P(g, cyl(0.2, 0.14, 0.24 + (i % 2) * 0.08, 12), i % 2 ? '#d9b97a' : '#c9a35a', -0.85 + i * 0.56, 0.62 + (i % 2) * 0.04, 0);
        P(g, new THREE.TorusGeometry(0.2, 0.015, 4, 14), '#a8843f', -0.85 + i * 0.56, 0.74 + (i % 2) * 0.08, 0, { rx: H });
      }
    }

    // ---------- Olive Press: the press machine, steel tanks, the old stone mill ----------
    { const g = K.machine(12.8, -1.3, { w: 2.2, h: 1.5, d: 1.2, color: '#c9ced6', panel: FARM });
      P(g, cyl(0.6, 0.25, 0.6, 4), steelM, -0.5, 1.8, 0, { ry: Math.PI / 4 });
      for (let i = 0; i < 9; i++) P(g, sph(0.05, 5, 4), i % 2 ? '#3b3a2a' : '#6b7a2a', -0.5 + Math.cos(i * 2.2) * 0.25, 2.08, Math.sin(i * 2.2) * 0.25);
      P(g, cyl(0.04, 0.04, 0.4, 8), steelM, 1.15, 0.85, 0.3, { rz: H });
      P(g, cyl(0.015, 0.015, 0.4, 6), soft({ color: '#c9b43a', roughness: 0.2 }), 1.32, 0.62, 0.3);
      P(g, cyl(0.12, 0.1, 0.25, 12), '#ffffff', 1.32, 0.3, 0.3);
      P(g, box(1.21, 0.6, 0.05), '#f4f1ea', 0, 0.3, 0.6);
    }
    for (const [cx, cz] of [[10.3, -3.0], [11.6, -3.1]]) K.tank(cx, cz, { r: 0.55, h: 1.8, color: '#d9dee3', band: FARM });
    K.pipe(11.7, 1.0, -1.3, 11.6, 1.6, -2.6, 0.04, '#b9c0c8');
    for (const [cx, cz, ry] of [[17.8, -2.8, 0.05], [18.8, -2.9, -0.08]]) {
      const g = K.crate(cx, cz, { w: 0.9, h: 0.6, d: 0.7, ry, color: '#5aac5f' });
      for (let k = 0; k < 10; k++) P(g, sph(0.05, 5, 4), k % 3 ? '#3b3a2a' : '#6b7a2a', -0.32 + (k % 5) * 0.16, 0.63, -0.15 + Math.floor(k / 5) * 0.3);
    }
    { // the old stone mill: a donkey once walked round it, turning the wheel to crush the olives
      const g = K.at(19.0, 2.2);
      P(g, cyl(1.3, 1.35, 0.6, 24), '#bdb3a0', 0, 0.3, 0);
      P(g, cyl(1.1, 1.1, 0.04, 24), '#8a8a5a', 0, 0.61, 0);
      P(g, cyl(0.7, 0.7, 0.36, 22), '#a8a090', 0.45, 1.3, 0, { rz: H });
      P(g, cyl(0.12, 0.12, 1.6, 10), '#8a6a4a', 0, 1.2, 0);
      P(g, box(2.6, 0.1, 0.1), '#8a6a4a', 0.4, 1.3, 0);
      sign(g, LL('老石磨', 'The old mill'), 0.8, 0.2, 0, 0.35, 1.36, { bg: '#fbfaf3', fg: '#5a3a22' });
      K.round(19.0, 2.2, 1.4);
    }
    K.board(19.6, 2.0, -3.86, { w: 3.2, h: 1.4, draw: (x, w, h) => {
      x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#6b7a2a'; x.fillRect(0, 0, w, h * 0.24);
      tx(x, LL('从橄榄到橄榄油', 'From Olive to Oil'), w / 2, h * 0.17, h * 0.13, '#ffffff', 900, 'center');
      flow(x, w, h, h * 0.34, [LL('清洗', 'Wash'), LL('磨碎', 'Crush'), LL('搅拌', 'Mix'), LL('分离', 'Separate'), LL('避光保存', 'Store dark')], ['#5a8a3a', '#6b7a2a', '#8a8a3a', '#a8943a', '#5a4a32']);
      tx(x, LL('越新鲜的橄榄，油越好', 'The fresher the olives, the better the oil'), w / 2, h * 0.9, h * 0.09, '#3b4252', 700, 'center');
    } });
    jarShelf(11.4, 5.6, Math.PI, 2.0, ['#c9b43a', '#a8a03a', '#d9c45a'], { bottles: true, h: 1.6, wood: '#a87d55' });

    // ---------- Date Palm Grove: palms round an old spring, a climber at work, dates drying in the sun ----------
    palm(-20.4, -15.4, 1.3, { bags: true, ry: 0.6 });
    palm(-16.0, -15.6, 1.3);
    palm(-11.8, -15.4, 1.3, { bags: true, ry: 2.4 });
    palm(-20.2, -9.8, 1.25, { ry: 4.0 });
    palm(-12.0, -8.4, 0.55, { young: true });
    { // a climber up the palm: a rope belt round him and the trunk, leaning back as he works
      const lean = A.standOn(-15.9, -15.22, Math.PI, D.climber, { arms: -1.5, nod: -0.25 }, 1.45);
      lean.rotation.set(-0.22, Math.PI, 0, 'YXZ');
      P(K.at(-15.9, -15.42), new THREE.TorusGeometry(0.32, 0.03, 5, 18), '#c9a24a', 0, 2.25, 0, { rx: H });
      const bag = P(K.at(-15.6, -15.3), sph(0.12, 7, 5), '#f4f1ea', 0, 2.0, 0, { s: [1, 1.3, 1] }); bag.castShadow = false;
    }
    { // the spring: a round stone pool fed from deep underground, and a channel taking water to the palms
      const g = K.at(-6.4, -13.6);
      P(g, cyl(1.55, 1.65, 0.32, 28), '#cdb78f', 0, 0.16, 0);
      const w = P(g, cyl(1.38, 1.38, 0.02, 28), waterM, 0, 0.31, 0); w.castShadow = false;
      for (const [bx, bz, r] of [[0.3, 0.2, 0.18], [-0.4, -0.3, 0.12], [0.1, -0.5, 0.08]]) P(g, new THREE.TorusGeometry(r, 0.015, 4, 16), '#e9f6fb', bx, 0.33, bz, { rx: H, noShadow: true });
      K.round(-6.4, -13.6, 1.65);
      const ch = K.at(-13.0, -13.4);
      const cw = P(ch, box(10.6, 0.015, 0.34), waterM, 0, 0.02, 0); cw.castShadow = false;
      for (const s of [-1, 1]) { const e = P(ch, box(10.6, 0.06, 0.08), '#bda57d', 0, 0.03, s * 0.21); e.castShadow = false; }
    }
    { // two pupils and their teacher looking into the spring
      A.stander(-4.3, -12.5, faceTo(-4.3, -12.5, -6.4, -13.6), D.kids[0], { nod: 0.3 });
      A.stander(-4.5, -14.6, faceTo(-4.5, -14.6, -6.4, -13.6), D.kids[1], { nod: 0.3 });
      A.stander(-3.4, -13.6, -H, D.teacher, { nod: 0.1 });
    }
    for (const [mx, mz] of [[-9.6, -6.2], [-5.8, -6.2]]) { // dates drying on palm-leaf mats
      const g = K.at(mx, mz);
      P(g, box(2.4, 0.06, 1.2), '#c9a35a', 0, 0.03, 0);
      for (let i = 0; i < 40; i++) P(g, sph(0.05, 5, 4), i % 3 ? '#8a3f1c' : '#b5652a', -1.05 + (i % 10) * 0.23, 0.09, -0.45 + Math.floor(i / 10) * 0.3, { s: [1, 0.7, 1.4] });
      K.solid(mx, mz, 2.4, 1.2);
    }
    { // a donkey cart ready to carry the dates to the packing shed
      const g = K.at(-19.8, -6.4, 0), c = donkeyCart(); c.scale.setScalar(1.3); g.add(c);
      K.solid(-19.8, -6.4, 1.3, 2.8);
    }
    { const g = K.at(-17.2, -12.4); P(g, cyl(0.32, 0.24, 0.3, 12), '#c9a35a', 0, 0.15, 0); for (let i = 0; i < 8; i++) P(g, sph(0.05, 5, 4), '#b5652a', Math.cos(i) * 0.16, 0.32, Math.sin(i) * 0.16); K.round(-17.2, -12.4, 0.32); }

    // ---------- Olive Rows & Solar Pump: olive trees on drip lines, a vegetable bed, seedlings, the solar pump and tank ----------
    const rowA = [2.0, 5.6, 9.2, 12.8], rowB = [5.6, 9.2, 12.8];
    rowA.forEach((x, i) => olive(x, -15.0, 1.15, i * 1.3));
    rowB.forEach((x, i) => olive(x, -11.0, 1.15, i * 1.7 + 0.5));
    for (const [z0, xs] of [[-15.0, rowA], [-11.0, rowB]]) flat((xs[0] + xs[xs.length - 1]) / 2, z0, xs[xs.length - 1] - xs[0] + 1.6, 1.3, '#c9a878');
    dripRow(1.2, 15.8, -14.55, rowA);
    dripRow(4.6, 15.8, -10.55, rowB);
    K.pipe(15.8, 0.05, -14.55, 15.8, 0.05, -10.55, 0.05, '#3b4252');
    K.pipe(19.0, 0.05, -14.55, 15.8, 0.05, -14.55, 0.06, '#3b4252');
    { const g = K.at(17.4, -14.55); P(g, cyl(0.13, 0.13, 0.42, 12), '#2a9d8f', 0, 0.25, 0); P(g, cyl(0.15, 0.15, 0.06, 12), '#3b4252', 0, 0.48, 0); K.round(17.4, -14.55, 0.18); }
    { // Auntie Zeinab's net under a tree, with picked olives and a basket
      const m = P(K.at(9.2, -15.0), cyl(1.15, 1.15, 0.008, 20), soft({ color: '#4f9a6a', transparent: true, opacity: 0.8 }), 0, 0.02, 0); m.castShadow = false;
      const g = K.at(9.2, -15.0);
      for (let i = 0; i < 14; i++) P(g, sph(0.04, 5, 4), i % 3 ? '#3b3a2a' : '#6b7a2a', Math.cos(i * 2.3) * (0.5 + (i % 3) * 0.15), 0.05, Math.sin(i * 2.3) * (0.5 + (i % 3) * 0.15));
      const b = K.at(10.6, -13.6); P(b, cyl(0.26, 0.2, 0.3, 12), '#c9a35a', 0, 0.15, 0); for (let i = 0; i < 7; i++) P(b, sph(0.045, 5, 4), '#3b3a2a', Math.cos(i) * 0.12, 0.31, Math.sin(i) * 0.12); K.round(10.6, -13.6, 0.27);
    }
    { // the vegetable bed: tomatoes and onions with their own drip line
      const g = K.at(0.6, -10.4);
      P(g, box(3.0, 0.2, 2.0), '#8a6a4a', 0, 0.1, 0);
      P(g, box(2.9, 0.03, 1.9), '#6b4f36', 0, 0.21, 0);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
        const px = -1.2 + i * 0.48, pz = -0.6 + r * 0.6;
        if (r < 2) { P(g, sph(0.16, 7, 5), '#5a9a3a', px, 0.38, pz, { s: [1, 1.2, 1] }); P(g, sph(0.05, 5, 4), '#d9473c', px + 0.08, 0.36, pz + 0.12); }
        else for (let k = 0; k < 3; k++) P(g, cyl(0.008, 0.012, 0.28, 4), '#6fae4a', px + (k - 1) * 0.04, 0.36, pz, { rz: (k - 1) * 0.2 });
      }
      for (let r = 0; r < 3; r++) K.pipe(-0.85, 0.27, -10.4 - 0.6 + r * 0.6 + 0.18, 2.05, 0.27, -10.4 - 0.6 + r * 0.6 + 0.18, 0.018, '#262a30');
      K.solid(0.6, -10.4, 3.0, 2.0);
    }
    { // the seedling nursery under a shade net
      K.table(-0.4, -15.8, { w: 2.2, d: 0.9, color: '#9aa3ad', items: (g, h) => {
        for (let i = 0; i < 3; i++) {
          P(g, box(0.62, 0.06, 0.7), '#2b2f3a', -0.7 + i * 0.7, h + 0.06, 0);
          for (let k = 0; k < 12; k++) P(g, sph(0.035, 5, 4), '#7cc04a', -0.92 + i * 0.7 + (k % 4) * 0.14, h + 0.12, -0.22 + Math.floor(k / 4) * 0.22);
        }
      } });
      const g = K.at(-0.4, -15.8);
      for (const [sx, sz] of [[-1.3, -0.6], [1.3, -0.6], [-1.3, 0.6], [1.3, 0.6]]) P(g, cyl(0.035, 0.035, 2.2, 6), '#6b7079', sx, 1.1, sz);
      const net = P(g, box(2.7, 0.02, 1.3), soft({ color: '#2f6a3a', transparent: true, opacity: 0.55 }), 0, 2.2, 0); net.castShadow = false;
      sign(g, LL('育苗区', 'Seedlings'), 0.8, 0.2, 0, 1.9, 0.62, { bg: '#fbfaf3', fg: '#2f6a3a' });
    }
    { // the solar panels, tilted to the sun
      const g = K.at(19.0, -6.4), cells = drawMat(240, 100, (x, w, h) => {
        x.fillStyle = '#1f3a6b'; x.fillRect(0, 0, w, h);
        x.strokeStyle = '#b9c8e0'; x.lineWidth = 2;
        for (let i = 0; i <= 12; i++) { x.beginPath(); x.moveTo(i * w / 12, 0); x.lineTo(i * w / 12, h); x.stroke(); }
        for (let k = 0; k <= 5; k++) { x.beginPath(); x.moveTo(0, k * h / 5); x.lineTo(w, k * h / 5); x.stroke(); }
      });
      for (const sx of [-0.95, 0.95]) {
        P(g, box(1.8, 0.06, 1.5), '#9aa3ad', sx, 1.0, 0, { rx: 0.5 });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.42), cells);
        m.position.set(sx, 1.031, 0.017); m.rotation.x = -H + 0.5; g.add(m);
        for (const [lz, lh] of [[0.62, 0.68], [-0.62, 1.32]]) P(g, box(0.06, lh, 0.06), '#6b7079', sx, lh / 2, lz);
      }
      K.solid(19.0, -6.4, 3.8, 1.6);
    }
    { // the pump on top of the well, and its controller
      const g = K.at(20.6, -9.6);
      P(g, box(1.2, 0.15, 1.2), '#bdb3a0', 0, 0.075, 0);
      P(g, cyl(0.12, 0.12, 0.7, 12), '#3b6fb0', 0, 0.5, 0);
      P(g, box(0.4, 0.35, 0.3), '#2b2f3a', 0, 0.98, 0);
      P(g, cyl(0.03, 0.03, 1.2, 6), '#6b7079', 0.45, 0.6, -0.45);
      P(g, box(0.36, 0.42, 0.16), '#e9eef0', 0.45, 1.25, -0.45);
      P(g, sph(0.04, 8, 6), glowMat('#5fd38d', 0.9), 0.45, 1.35, -0.36);
      sign(g, LL('水泵 · 运行中', 'Pump · ON'), 0.32, 0.1, 0.45, 1.16, -0.365, { bg: '#16233a', fg: '#5fd38d' });
      K.solid(20.6, -9.6, 1.2, 1.2);
    }
    K.pipe(19.5, 0.9, -7.2, 20.45, 1.2, -9.15, 0.02, '#2b2f3a');
    { // the tall tank on its stand: water flows down from it into the drip lines
      const g = K.at(19.6, -14.4);
      for (const [sx, sz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) P(g, box(0.1, 2.0, 0.1), '#6b7079', sx, 1.0, sz);
      for (const y of [0.7, 1.4]) { P(g, box(1.5, 0.05, 0.05), '#6b7079', 0, y, 0.7); P(g, box(1.5, 0.05, 0.05), '#6b7079', 0, y, -0.7); }
      P(g, box(1.7, 0.1, 1.7), '#6b7079', 0, 2.0, 0);
      P(g, cyl(0.8, 0.8, 1.2, 20), '#3b6fb0', 0, 2.65, 0);
      P(g, cyl(0.82, 0.82, 0.08, 20), '#2b4a7a', 0, 3.27, 0);
      sign(g, LL('水箱', 'Water tank'), 0.8, 0.22, 0, 2.6, 0.81, { bg: '#fbfaf3', fg: '#2b4a7a' });
      K.solid(19.6, -14.4, 1.7, 1.7);
    }
    K.pipe(20.6, 0.9, -10.2, 20.6, 0.9, -13.3, 0.06, '#3b4252'); K.solid(20.6, -11.75, 0.2, 3.1);
    K.pipe(20.6, 0.9, -13.3, 20.2, 3.0, -13.8, 0.06, '#3b4252');
    K.pipe(19.0, 1.95, -14.4, 19.0, 0.05, -14.55, 0.06, '#3b4252');
  },
  spots: {
    start: [0, 15.4, Math.PI],
    mentor: [2.6, 13.2, -0.6],
    staff: {
      soil: [-15.5, 10.9, 0], water: [17.0, 11.4, -0.5], irrig: [-11.6, -1.9, 0], climber: [-14.0, -12.6, -0.4],
      press: [12.8, 0.2, 0], packing: [2.6, 0.8, -0.4], olive: [11.0, -13.0, 0.3], veg: [3.2, -12.6, -0.4],
    },
    guests: { gamal: [12.6, 11.6], marwa: [-15.0, 8.6], ziad: [-1.4, 9.0], aziza: [-3.4, 4.4] },
    knows: { spring: [-6.4, -10.4, 0], salt: [-11.2, 9.4, -H], drip: [10.8, 15.2, 0], solar: [16.4, -8.6, 0] },
    posts: [[-19.9, 12.0, -H], [15.0, 14.5, Math.PI], [-7.0, -2.4, -H], [5.2, 7.9, Math.PI]],
  },
};

export const mentorLook = { outfit: '#f2efe6', vest: FARM, pants: '#6b5a48', hold: 'tablet' };

// ===================== the four lessons =====================

// Lesson 1: test the soil. Read each sample's moisture, salt and goodness, then choose what the field needs.
function fmSoil(root, done) {
  const SALT = { low: LL('低', 'Low'), mid: LL('中', 'Medium'), high: LL('高', 'High') };
  const GOOD = { ok: LL('够', 'Good'), low: LL('不够', 'Low') };
  const bar = m => `<span style="display:inline-flex;gap:2px;vertical-align:middle;margin-right:6px">${Array.from({ length: 10 }, (_, i) => `<i style="width:9px;height:14px;border-radius:2px;background:${i < m ? (m <= 3 ? '#d9b36a' : m <= 7 ? '#5fae5a' : '#4a8fc9') : '#e3ddd0'}"></i>`).join('')}</span>${m} / 10`;
  const ITEMS = [
    { plot: LL('A 区 · 小橄榄树', 'Field A · young olive trees'), see: LL('叶子有点耷拉，地面干得裂开了', 'Leaves drooping a little, the ground cracked and dry'), m: 2, s: 'low', g: 'ok', a: 'dry',
      why: LL('湿度只有 2，太干了。年轻的树根还浅，要多浇点水。', "Moisture is only 2: too dry. Young trees have shallow roots, so they need more water.") },
    { plot: LL('盐湖边 · 老椰枣树', 'By the salt lake · old date palms'), see: LL('树下的地面有一层白白的壳', 'A white crust on the ground under the palms'), m: 5, s: 'high', g: 'ok', a: 'salt',
      why: LL('白壳就是盐。先修好排水沟，再浇一次透水，把盐冲到根下面，顺着排水沟流走。', 'The white crust is salt. Fix the drain, then water deeply once to wash the salt down below the roots and away through the drain.') },
    { plot: LL('B 区 · 番茄', 'Field B · tomatoes'), see: LL('叶子绿油油，番茄正在长大', 'Green leaves, tomatoes growing well'), m: 5, s: 'low', g: 'ok', a: 'ok',
      why: LL('湿度、盐分、养分都刚刚好。照常照顾就行！', 'Moisture, salt and goodness are all fine. Just keep looking after it!') },
    { plot: LL('C 区 · 生菜', 'Field C · lettuce'), see: LL('叶子发黄，长得很小', 'Pale yellow leaves, small plants'), m: 5, s: 'low', g: 'low', a: 'poor',
      why: LL('水和盐都没问题，可养分不够。加些堆肥，给土壤添点“食物”。', 'Water and salt are fine, but there is not enough goodness. Add compost to feed the soil.') },
    { plot: LL('D 区 · 大橄榄树', 'Field D · old olive trees'), see: LL('树叶银绿，橄榄结得很多', 'Silvery-green leaves and lots of olives'), m: 4, s: 'low', g: 'ok', a: 'ok',
      why: LL('橄榄树很耐旱，湿度 4 正合适。一切都好！', 'Olive trees cope well with dry soil, so moisture 4 is just right. All good!') },
    { plot: LL('E 区 · 苜蓿地', 'Field E · clover'), see: LL('地上积着水坑，水坑边一圈白白的', 'Puddles on the ground, with white rings round them'), m: 9, s: 'high', g: 'ok', a: 'salt',
      why: LL('水坑加白圈：浇水太多了！地下的水位升高，把盐带了上来。少浇点水，打开排水沟，让咸水流走。', 'Puddles and white rings: too much water! The water under the ground has risen and brought salt up. Water less, and open the drain so the salty water can flow away.') },
    { plot: LL('F 区 · 甜瓜', 'Field F · melons'), see: LL('土像粉一样，中午叶子都蔫了', 'Dusty soil, and the leaves wilt at midday'), m: 1, s: 'low', g: 'ok', a: 'dry',
      why: LL('湿度只有 1！甜瓜需要很多水，滴灌要开久一点。', 'Moisture is only 1! Melons need lots of water, so run the drip lines for longer.') },
    { plot: LL('新开的沙地菜园', 'A new garden on sandy ground'), see: LL('沙子松松的，小苗长得很慢', 'Loose sand, and the seedlings are growing slowly'), m: 4, s: 'low', g: 'low', a: 'poor',
      why: LL('沙子里养分很少，也存不住水。加堆肥，既添养分，又能帮土壤保住水分。', "Sand has little goodness and doesn't hold water well. Compost adds goodness and helps the soil hold water too.") },
  ];
  return judgeDrill(root, done, {
    head: (i, n) => LL(`土壤检测 · 第 ${i + 1} / ${n} 份土样`, `Soil test · sample ${i + 1} of ${n}`),
    sub: LL('看看湿度、盐分和养分，这块地需要什么？', 'Check the moisture, salt and goodness. What does this field need?'),
    items: ITEMS, fine: 2,
    opts: [
      { id: 'ok', name: LL('刚刚好', 'Just right'), sub: LL('照常照顾', 'Keep it up'), color: '#2f9e5b' },
      { id: 'dry', name: LL('太干了', 'Too dry'), sub: LL('多浇点水', 'Give more water'), color: '#e9a21f' },
      { id: 'salt', name: LL('太咸了', 'Too salty'), sub: LL('排水、把盐冲走', 'Drain it and flush the salt away'), color: '#5b7fa6' },
      { id: 'poor', name: LL('缺养分', 'Needs goodness'), sub: LL('加堆肥', 'Add compost'), color: '#8a6a4a' },
    ],
    card: o => `<div class="qa"><p class="qa-k">${LL('土样', 'Soil sample')}</p><h4>${o.plot}</h4><dl><dt>${LL('你看到', 'You see')}</dt><dd>${o.see}</dd><dt>${LL('湿度', 'Moisture')}</dt><dd class="v">${bar(o.m)}</dd><dt>${LL('盐分', 'Salt')}</dt><dd class="v">${SALT[o.s]}</dd><dt>${LL('养分', 'Goodness')}</dt><dd class="v">${GOOD[o.g]}</dd></dl></div>`,
    answer: o => o.a,
    why: o => o.why,
    prompt: () => LL('这块地需要什么？', 'What does this field need?'),
  });
}

// Lesson 2: lay drip lines along the rows that need water (not the paths!), then work out how much water a tree gets.
function fmDrip(root, done) {
  const ROWS = [
    { k: 'palm', crop: 1, name: LL('椰枣树', 'Date palms'), bg: '#e2d2a2' },
    { k: 'path1', crop: 0, name: LL('小路', 'Path'), bg: '#efe3c2', no: LL('这是人走的小路。在这里浇水，只会长出杂草。', 'This is a path for people. Watering it only grows weeds.') },
    { k: 'olive', crop: 1, name: LL('橄榄树', 'Olive trees'), bg: '#e2d2a2' },
    { k: 'track', crop: 0, name: LL('拖拉机道', 'Tractor track'), bg: '#d9c49a', no: LL('这是拖拉机走的路。管子铺在这里会被压坏，水也白流了。', 'Tractors drive here. A pipe here would get squashed, and the water would be wasted.') },
    { k: 'veg', crop: 1, name: LL('蔬菜', 'Vegetables'), bg: '#e2d2a2' },
    { k: 'path2', crop: 0, name: LL('小路', 'Path'), bg: '#efe3c2', no: LL('这也是小路。没有植物的地方不用浇水。', 'This is a path too. Where there are no plants, no water is needed.') },
    { k: 'young', crop: 1, name: LL('小椰枣树', 'Young palms'), bg: '#e2d2a2' },
  ];
  const need = ROWS.filter(r => r.crop).length, top = i => 22 + i * 39;
  const plants = (r, y) => {
    let s = '';
    if (r.k === 'palm') for (let i = 0; i < 6; i++) { const cx = 140 + i * 60; s += `<g>${[0, 1, 2, 3, 4, 5, 6, 7].map(a => `<ellipse cx="${cx + Math.cos(a * 0.785) * 9}" cy="${y + 17 + Math.sin(a * 0.785) * 9}" rx="9" ry="3.5" transform="rotate(${a * 45} ${cx + Math.cos(a * 0.785) * 9} ${y + 17 + Math.sin(a * 0.785) * 9})" fill="#5e8a3a"/>`).join('')}<circle cx="${cx}" cy="${y + 17}" r="4" fill="#8a6a3a"/></g>`; }
    if (r.k === 'olive') for (let i = 0; i < 7; i++) { const cx = 130 + i * 52; s += `<circle cx="${cx}" cy="${y + 17}" r="12" fill="#8aa66e"/><circle cx="${cx - 4}" cy="${y + 13}" r="6" fill="#9fb882"/>`; }
    if (r.k === 'veg') for (let i = 0; i < 12; i++) { const cx = 120 + i * 30; s += `<circle cx="${cx}" cy="${y + 17}" r="7" fill="#5a9a3a"/>${i % 2 ? `<circle cx="${cx + 3}" cy="${y + 19}" r="2.5" fill="#d9473c"/>` : ''}`; }
    if (r.k === 'young') for (let i = 0; i < 8; i++) { const cx = 130 + i * 45; s += `${[0, 1, 2, 3, 4].map(a => `<ellipse cx="${cx + Math.cos(a * 1.257) * 5}" cy="${y + 17 + Math.sin(a * 1.257) * 5}" rx="6" ry="2.5" transform="rotate(${a * 72} ${cx + Math.cos(a * 1.257) * 5} ${y + 17 + Math.sin(a * 1.257) * 5})" fill="#6f9a44"/>`).join('')}`; }
    if (r.k === 'track') s += `<path d="M44 ${y + 11}H476M44 ${y + 27}H476" stroke="#b39468" stroke-width="5" stroke-dasharray="10 6"/>`;
    if (r.k.startsWith('path')) for (let i = 0; i < 9; i++) s += `<ellipse cx="${80 + i * 46}" cy="${y + 13 + (i % 2) * 9}" rx="4" ry="6" fill="#d9c9a2"/>`;
    return s;
  };
  const svg = `<svg viewBox="0 0 480 300" role="img" aria-label="${LL('从上面看农田', 'A field seen from above')}">
    <rect width="480" height="300" fill="#ecdcb0"/>
    <rect x="6" y="2" width="44" height="18" rx="3" fill="#3b6fb0"/><text x="28" y="15" font-size="10" font-weight="800" fill="#fff" text-anchor="middle">${LL('水箱', 'Tank')}</text>
    <path d="M28 20V292" stroke="#3b4252" stroke-width="6"/>
    ${ROWS.map((r, i) => `<g class="hs" data-i="${i}" tabindex="0" role="button" aria-label="${r.name}">
      <rect x="40" y="${top(i)}" width="436" height="37" rx="4" fill="${r.bg}"/>
      ${plants(r, top(i))}
      <text x="48" y="${top(i) + 14}" font-size="11" font-weight="800" fill="#5a4a32">${r.name}</text></g>`).join('')}
  </svg>`;
  let laid = 0, mistakes = 0, q = 0;
  root.innerHTML = `
    <div class="g-head"><b id="dHead">${LL('第 1 步 · 铺滴灌管', 'Step 1 · Lay the drip lines')}</b><span id="dSub">${LL('从上面看这块地。点一点需要浇水的那几行。', 'This is a field seen from above. Tap each row that needs water.')}</span></div>
    <div class="spotpic">${svg}</div>
    <p class="spot-n" id="dN">${LL(`已铺好 <b id="dCount">0</b> / ${need} 行`, `Rows with drip lines: <b id="dCount">0</b> of ${need}`)}</p>
    <div id="dQ"></div>
    <p class="g-hint" id="dHint">${LL('滴灌管要铺在植物旁边，水才能一滴一滴流到根上。', 'Drip lines go right beside the plants, so water drips onto the roots.')}</p>`;
  const hint = $('#dHint', root), sv = root.querySelector('svg');
  function lay(h) {
    const i = +h.dataset.i, r = ROWS[i];
    if (h.classList.contains('found') || laid === need) return;
    if (!r.crop) { mistakes++; sfx.bad(); shake(hint); hint.textContent = r.no; return; }
    h.classList.add('found'); laid++; sfx.good();
    const y = top(i) + 31, xs = { palm: [140, 60, 6], olive: [130, 52, 7], veg: [120, 30, 12], young: [130, 45, 8] }[r.k];
    h.append(svgEl('path', { d: `M28 ${y}H470`, stroke: '#262a30', 'stroke-width': 3 }));
    for (let k = 0; k < xs[2]; k++) h.append(svgEl('circle', { cx: xs[0] + k * xs[1], cy: y, r: 3.5, fill: '#3b9ad9', stroke: '#ffffff', 'stroke-width': 1 }));
    $('#dCount', root).textContent = laid;
    if (laid < need) { hint.textContent = LL(`铺好了！${r.name}的根旁边都有滴头了。还有 ${need - laid} 行。`, `Done! Every plant in the ${r.name.toLowerCase()} row has a dripper by its roots. ${need - laid} to go.`); return; }
    hint.innerHTML = LL('<b class="okc">4 行都铺好了！</b>小路和拖拉机道保持干燥，杂草也少了。', '<b class="okc">All 4 rows are done!</b> The paths and the tractor track stay dry, so fewer weeds grow.');
    hint.insertAdjacentHTML('beforeend', ` <button class="btn small" id="dGo">${LL('第 2 步：算一算水', 'Step 2: the water maths')}</button>`);
    peek($('#dGo', root));
    $('#dGo', root).addEventListener('click', () => { sfx.click(); ask(); });
  }
  root.querySelectorAll('.hs').forEach(h => {
    h.addEventListener('click', () => lay(h));
    h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lay(h); } });
  });
  const QS = [
    { q: LL('每棵橄榄树旁边有 4 个滴头，每个滴头每小时滴出 8 升水。一棵树每小时能喝到多少水？', 'Each olive tree has 4 drippers, and each dripper gives 8 litres an hour. How much water does one tree get in an hour?'),
      opts: ['12', '32', '48'], a: '32', how: LL('4 个滴头 × 8 升 = 32 升。', '4 drippers × 8 litres = 32 litres.') },
    { q: LL('今天滴灌开 2 小时。一棵橄榄树一共能喝到多少水？', 'Today the drip lines run for 2 hours. How much water does one olive tree get altogether?'),
      opts: ['34', '64', '128'], a: '64', how: LL('每小时 32 升 × 2 小时 = 64 升。', '32 litres an hour × 2 hours = 64 litres.') },
    { q: LL('这一行有 10 棵橄榄树。整行一共要多少水？', 'There are 10 olive trees in the row. How much water does the whole row need?'),
      opts: ['64', '640', '6400'], a: '640', how: LL('每棵 64 升 × 10 棵 = 640 升。', '64 litres × 10 trees = 640 litres.') },
  ];
  function ask() {
    const Q = QS[q];
    $('#dHead', root).textContent = LL(`第 2 步 · 算一算水（${q + 1} / ${QS.length}）`, `Step 2 · The water maths (${q + 1} of ${QS.length})`);
    $('#dSub', root).textContent = LL('工程师要算出每棵树喝到多少水，不多也不少。', 'Engineers work out how much water each tree gets: not too much, not too little.');
    $('#dQ', root).innerHTML = `<div class="choices" style="max-width:640px;margin:12px auto 0"><p class="ref"><b>${LL('滴灌卡', 'Drip card')}</b><span>${LL('滴头 × 每小时升数 × 小时 = 水量', 'drippers × litres an hour × hours = water')}</span></p>
      <p class="q">${Q.q}</p><div class="v-opts">${Q.opts.map(v => `<button class="choice" data-v="${v}">${LL(`${v} 升`, `${v} litres`)}</button>`).join('')}</div></div>`;
    hint.textContent = LL('一步一步来，先乘再乘。', 'One step at a time: multiply, then multiply again.');
    $('#dQ', root).querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
      const ok = b.dataset.v === Q.a;
      $('#dQ', root).querySelectorAll('.choice').forEach(x => { x.disabled = true; if (x.dataset.v === Q.a) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      if (ok) sfx.good(); else { mistakes++; sfx.bad(); }
      const last = q === QS.length - 1;
      hint.innerHTML = `${ok ? LL('<b class="okc">对了！</b>', '<b class="okc">Right!</b> ') : LL('<b class="noc">再看看：</b>', '<b class="noc">Look again:</b> ')}${Q.how} <button class="btn small" id="dNext">${last ? LL('完成', 'Finish') : LL('下一题', 'Next question')}</button>`;
      peek($('#dNext', root));
      $('#dNext', root).addEventListener('click', () => { sfx.click(); q++; q < QS.length ? ask() : done(score(mistakes, 0, 2)); });
    }));
    peek($('#dQ', root));
  }
  sv.setAttribute('focusable', 'false');
}

// Lesson 3: a date palm's year, from pollinating in spring to packing in autumn.
const fmYear = (root, done) => orderDrill(root, done, {
  head: LL('椰枣树的一年', "A Date Palm's Year"),
  sub: LL('把一年的农活按顺序排好：从春天到秋天', 'Put the jobs in order, from spring to autumn'),
  intro: LL('椰枣要先有花粉，才能结果。春天最先做什么？', 'Dates can only grow after the flowers get pollen. What happens first, in spring?'),
  steps: [
    { text: LL('春天：爬上雌树，把雄花穗绑进雌花串里（授粉）', 'Spring: climb the female palms and tie male flower strands into the female flowers (pollinating)'),
      tip: LL('对了！有了花粉，小小的绿椰枣就长出来了。接下来呢？', 'Right! With pollen, little green dates start to grow. What next?'),
      clue: LL('没有花粉就没有椰枣。春天第一件事是什么？', 'No pollen, no dates. What is the first job in spring?') },
    { text: LL('初夏：给果串“疏果”，去掉一些，留下的长得更大', 'Early summer: thin out the bunches, so the dates left grow bigger'),
      tip: LL('对了！椰枣少一点，每颗都更大更甜。果串越来越重了……', 'Right! Fewer dates means each one grows bigger and sweeter. The bunches are getting heavy…'),
      clue: LL('小绿椰枣长出来了，可是太多太挤。怎样让留下的长得更大？', 'The little green dates have appeared, but there are too many. How do the rest grow bigger?') },
    { text: LL('夏天：把沉甸甸的果串轻轻拉下来，绑在叶柄上', 'Summer: gently pull the heavy bunches down and tie them to the leaf stalks'),
      tip: LL('对了！这样果串就不会折断。椰枣开始变黄变甜，鸟儿也注意到了……', "Right! Now the bunches won't snap. The dates are turning yellow and sweet, and the birds have noticed…"),
      clue: LL('果串越来越重，怎样才不会折断？', 'The bunches are getting heavier. What stops them snapping?') },
    { text: LL('夏末：给果串套上网袋，挡住鸟和虫子', 'Late summer: cover the bunches with net bags to keep off birds and insects'),
      tip: LL('对了！椰枣在网袋里安安全全地熟了。', 'Right! The dates ripen safely inside their bags.'),
      clue: LL('椰枣变甜了，鸟和虫子都想来吃！', 'The dates are sweet now, and birds and insects want to eat them!') },
    { text: LL('秋天：割下熟透的果串，用绳子慢慢放到地上', 'Autumn: cut the ripe bunches and lower them slowly on a rope'),
      tip: LL('对了！收获啦！椰枣从树上下来以后……', 'Right! Harvest time! Once the dates are down…'),
      clue: LL('椰枣熟了。它们怎样从高高的树上下来？', 'The dates are ripe. How do they come down from the tall palm?') },
    { text: LL('把椰枣摊在席子上，在太阳下晒干', 'Spread the dates on mats to dry in the sun'),
      tip: LL('对了！晒干的椰枣能放很久。最后一步……', 'Right! Dried dates keep for a long time. The last step…'),
      clue: LL('椰枣刚收下来，装箱之前要先……', 'The dates are down. Before they are packed, they need to…') },
    { text: LL('送到包装棚：挑拣分级、称重、装箱', 'Take them to the packing shed: sort, weigh and pack'),
      tip: '', clue: LL('最后，椰枣去哪里准备出发？', 'Last of all, where do the dates get ready to leave the farm?') },
  ],
  outro: LL('授粉、疏果、绑果串、套网袋、收获、晒干、包装——一棵椰枣树的一年，就这样过去了。', "Pollinate, thin, tie down, bag, harvest, dry and pack: that's a whole year in the life of a date palm."),
  fine: 2,
});

// Supervisor course: share out each day's water from the spring and the solar pump, then plan again on a dusty day.
const fmWater = (root, done) => planDrill(root, done, {
  res: '水', unit: '箱', qty: n => `${n} tank${n === 1 ? '' : 's'}`, // i18n-ok: unit and res only build the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('星期一：大晴天', 'Monday: a bright, sunny day'), sub: LL('泉水 16 箱 + 太阳能水泵 12 箱 = 今天一共 28 箱水', 'Spring 16 tanks + solar pump 12 tanks = 28 tanks today'), total: 28, step: 1, max: 20,
      tip: LL('算一算每块地要几箱：行数 × 每行要的箱数。', 'Work out what each field needs: rows × tanks for each row.'),
      rows: [
        { name: LL('椰枣树', 'Date palms'), need: LL('6 行，每行 2 箱', '6 rows, 2 tanks each'), want: 12 },
        { name: LL('橄榄树', 'Olive trees'), need: LL('4 行，每行 2 箱', '4 rows, 2 tanks each'), want: 8 },
        { name: LL('蔬菜', 'Vegetables'), need: LL('3 块菜地，每块 2 箱', '3 beds, 2 tanks each'), want: 6 },
        { name: LL('育苗区', 'Seedlings'), need: LL('一共 2 箱', '2 tanks in all'), want: 2 },
      ],
      done: LL('12 + 8 + 6 + 2 = 28。每一滴水都有用处。', '12 + 8 + 6 + 2 = 28. Every drop has a job.') },
    { title: LL('星期四：刮起沙尘', 'Thursday: a dusty wind'), sub: LL('沙尘盖住了太阳能板，水泵只抽了 6 箱。16 + 6 = 22 箱水', 'Dust covers the solar panels, so the pump lifts only 6 tanks. 16 + 6 = 22 tanks'), total: 22, step: 1, max: 20,
      tip: LL('水不够时，先保住根浅、一天也离不开水的：小苗和蔬菜。橄榄树耐旱，今天给一半。椰枣树根很深，剩下的给它们。', "When water is short, first look after the plants with small roots that can't miss a day: seedlings and vegetables. Tough olive trees get half today. Date palms have deep roots, so they get what's left."),
      left: LL('剩下的水给椰枣树。', 'Give whatever is left to the date palms.'),
      rows: [
        { name: LL('育苗区', 'Seedlings'), need: LL('根很浅，一箱也不能少：2 箱', "Tiny roots, can't go short: 2 tanks"), want: 2 },
        { name: LL('蔬菜', 'Vegetables'), need: LL('根浅，不能少：3 块地 × 2 箱', "Shallow roots, can't go short: 3 beds × 2 tanks"), want: 6 },
        { name: LL('橄榄树', 'Olive trees'), need: LL('很耐旱，今天给平时的一半', 'Tough trees: half their usual today'), want: 4 },
        { name: LL('椰枣树', 'Date palms'), need: LL('根很深，至少 8 箱', 'Deep roots: at least 8 tanks'), min: 8 },
      ] },
  ],
  outro: LL('先保最需要的，一滴也不浪费，明天一早还要把太阳能板擦干净——这就是总工程师安排用水的办法。', "Neediest plants first, not a drop wasted, and the solar panels wiped clean at dawn tomorrow: that's how a chief engineer plans the water."),
});

export const courses = [
  { name: LL('给土壤做体检', 'Test the Soil'), tag: LL('土壤实验室', 'Soil Lab'), run: fmSoil,
    rank: LL('土壤化验员', 'Soil Technician'), quiz: { q: LL('地面上有一层白白的壳，最可能是什么问题？', 'There is a white crust on the soil. What is the most likely problem?'), opts: [LL('土里的盐太多了', 'Too much salt'), LL('太阳不够', 'Not enough sun'), LL('蚯蚓太多了', 'Too many worms')], a: 0, why: LL('水蒸发了，盐留在地面上，就成了白壳。', 'When the water dries up, the salt stays on the ground as a white crust.') },
    learn: LL('种地之前、浇水之前，工程师都要先给土壤做体检。他们从不同的地方取土样，写好标签，再测三样东西：土有多湿（湿度），有多咸（盐分），有没有足够的“食物”给植物（养分）。每种问题有各自的办法：太干就多浇水；太咸就修好排水沟，把盐冲走；缺养分就加堆肥。', 'Before planting or watering, engineers test the soil. They take samples from different places, label them, and test three things: how wet the soil is (moisture), how salty it is, and how much food for plants is in it (goodness). Each problem has its own fix: dry soil needs more water, salty soil needs a drain and the salt flushed away, and poor soil needs compost.'),
    task: LL('检测 8 份土样，为每块地选出需要的办法。', 'Test 8 soil samples and choose what each field needs.'),
    recap: LL('取土样 → 测湿度、盐分和养分 → 找出问题 → 选对办法。', 'Take a sample → test moisture, salt and goodness → find the problem → choose the right fix.') },
  { name: LL('铺滴灌管', 'Lay the Drip Lines'), tag: LL('工程师工作室', "Engineer's Workshop"), run: fmDrip,
    rank: LL('灌溉技术员', 'Irrigation Technician'), quiz: { q: LL('滴灌管应该铺在哪里？', 'Where should drip lines go?'), opts: [LL('沿着一行行植物，铺在根旁边', 'Along the rows of plants, beside the roots'), LL('铺在小路上', 'Along the paths'), LL('挂在屋顶上', 'On the roof')], a: 0, why: LL('水一滴一滴落在根旁边，植物喝得到，小路上也不会长杂草。', 'Water drips right by the roots where plants can drink it, and no weeds grow on the paths.') },
    learn: LL('滴灌系统从水泵或水箱开始，水先经过过滤器挡住沙子，再流进主管。细细的滴灌管从主管分出来，沿着每一行植物铺开，每棵植物旁边都有一个滴头。想知道一棵植物喝到多少水，就用乘法：滴头个数 × 每小时滴出的升数 × 开了几小时。', 'A drip system starts at a pump or a tank. The water passes through a filter that catches sand, then flows into the main pipe. Thin drip lines branch off along each row of plants, with a dripper beside every plant. To find how much water a plant gets, multiply: number of drippers × litres an hour × hours.'),
    task: LL('沿着需要浇水的那几行铺好滴灌管，再算一算橄榄树能喝到多少水。', 'Lay drip lines along the rows that need water, then work out how much water the olive trees get.'),
    recap: LL('管子铺在植物旁边，不铺在路上 → 滴头 × 每小时升数 × 小时 = 水量。', 'Lines go beside the plants, not on the paths → drippers × litres an hour × hours = water.') },
  { name: LL('椰枣树的一年', "A Date Palm's Year"), tag: LL('椰枣包装棚', 'Date-Packing Shed'), run: fmYear,
    rank: LL('椰枣种植师', 'Date Palm Grower'), quiz: { q: LL('农民为什么给椰枣果串套上网袋？', 'Why do farmers put net bags over the date bunches?'), opts: [LL('挡住鸟和虫子', 'To keep off birds and insects'), LL('给椰枣保暖', 'To keep the dates warm'), LL('让椰枣长得更快', 'To make them grow faster')], a: 0, why: LL('椰枣快熟的时候又甜又香，网袋能挡住来偷吃的鸟和虫子。', 'Ripening dates are sweet, and the bags keep hungry birds and insects away.') },
    learn: LL('椰枣树分雄树和雌树，只有雌树结椰枣。春天，攀爬工把雄花穗绑进雌花串里，这叫授粉。然后给果串疏果，让留下的椰枣长得更大；把沉甸甸的果串绑在叶柄上，免得折断；再套上网袋。秋天，熟透的果串用绳子放下来，椰枣在太阳下晒干，最后在包装棚里分级、装箱。', 'Date palms are male or female, and only female palms grow dates. In spring, climbers tie male flower strands into the female flowers. This is pollinating. Then the bunches are thinned so the dates left grow bigger, tied down so they don\'t snap, and covered with net bags. In autumn the ripe bunches are lowered on ropes, the dates dry in the sun, and the packing shed sorts and packs them.'),
    task: LL('把椰枣树一年的农活按顺序排好。', "Put a date palm's year of jobs in the right order."),
    recap: LL('授粉 → 疏果 → 绑果串 → 套网袋 → 收获 → 晒干 → 分级装箱。', 'Pollinate → thin → tie down → bag → harvest → dry → sort and pack.') },
  { name: LL('一周的用水计划', 'The Water Plan'), tag: LL('农场办公室', 'Farm Office'), run: fmWater,
    rank: LL('总工程师', 'Chief Engineer'), quiz: { q: LL('沙尘盖住了太阳能板，会发生什么？', 'Dust covers the solar panels. What happens?'), opts: [LL('水泵抽的水变少了', 'The pump lifts less water'), LL('水泵抽的水变多了', 'The pump lifts more water'), LL('什么都不会变', 'Nothing changes')], a: 0, why: LL('沙尘挡住了阳光，太阳能板发的电少了，水泵就抽得少。所以要常常擦干净。', 'Dust blocks the sunlight, so the panels make less electricity and the pump lifts less water. That is why they are wiped clean often.') },
    learn: LL('每天早上，总工程师先看看今天有多少水：泉水每天差不多一样多；太阳能水泵晴天抽得多，有沙尘或云的时候抽得少。然后按需要分水：行数 × 每行要的水。水不够的时候，先保住根浅、一天也离不开水的小苗和蔬菜；根深的椰枣树少喝一天也没关系。别忘了派人把太阳能板擦干净！', 'Every morning the chief engineer checks how much water there is. The spring gives about the same every day, but the solar pump lifts more on bright days and less when dust or cloud blocks the sun. Then the water is shared out by need: rows × water for each row. When water is short, seedlings and vegetables come first, because their small roots cannot miss a day. Deep-rooted date palms can manage with a little less for a day. And someone must wipe the solar panels clean!'),
    task: LL('给两天分水：一个大晴天，一个沙尘天。', 'Share out the water for two days: a sunny day and a dusty one.'),
    recap: LL('先算有多少水 → 再算每块地要多少 → 水不够时先保根浅的 → 一滴也不浪费。', 'Add up the water → work out what each field needs → when short, small roots first → waste nothing.') },
];
