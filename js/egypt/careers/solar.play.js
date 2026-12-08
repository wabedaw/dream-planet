// Benban Solar Park · Solar Engineer: the park's operations building and yard (layout and props), the mentor's outfit and the four lessons.
import * as THREE from '../../three.js';
import { soft } from '../../toon.js';
import { box, cyl, sph, sign, canvasTex, glowMat } from '../../builds.js';
import { LL } from '../../i18n.js';
import { H, FONT, seeded, artBits, seatPerson } from '../../rooms.js';
import { orderDrill, planDrill, spotDrill, score, shake, peek, readTime, $ } from '../../games.js';
import { sfx } from '../../audio.js';

// ===================== the building =====================
// A day at the solar park, room by room: ① new colleagues learn how a solar cell works in the training room →
// ② everyone kits up before going on site → ③ technicians inspect the rows of panels in the yard → ④ robots and crews
// sweep off the dust → ⑤ broken parts are mended in the workshop → ⑥ panels are tested on the bench → ⑦ the control
// room watches every row → ⑧ and the power leaves through the inverter and transformer for the national grid.
// North is toward the back (−z): the panels in the yard are tilted to face south, toward the front door.
export const layout = {
  size: [44, 34], door: 0, wall: '#f1ebe0', outer: 'plain', accent: '#e39a14',
  rooms: [
    [LL('培训室', 'Training Room'), -22, 7, -10, 17, 'carpet', '#c7b9a0'], [LL('接待大厅', 'Reception'), -10, 7, 10, 17, 'stone', '#e8dfcf'], [LL('安全装备室', 'Safety Kit Room'), 10, 7, 22, 17, 'tile', '#e6e8ea'],
    [LL('维修车间', 'Workshop'), -22, -4, -10, 7, 'grid', '#c9ccd0'], [LL('中央控制室', 'Control Room'), -10, -4, 10, 7, 'carpet', '#55657a'], [LL('清洁机器人站', 'Robot Cleaning Station'), 10, -4, 22, 7, 'grid', '#cdd2d6'],
    [LL('测试台', 'Test Bench'), -22, -17, -10, -4, 'tile', '#e3e7ea'], [LL('光伏板阵列', 'Solar Field'), -10, -17, 22, -4, 'sand', '#e2c48f'],
  ],
  walls: [
    [-22, 7, 22, 7, -16, 0, 16],
    [-10, -17, -10, 17, -10.5, 1.5, 12], [10, -4, 10, 17, 1.5, 12],
    [-22, -4, 22, -4, -16, -7.5, 16],
  ],
  glass: [[-10, 7, 10, 7]],
  props(K) {
    const A = artBits(K), tx = A.text, { at, P, solid, round } = K;
    const step = (x, z, text, bg, ry = 0, y = 2.8) => K.board(x, y, z, { ry, w: 3.2, h: 0.5, text, bg, fg: '#ffffff' });
    const C = ['#2a8c84', '#e8694f', '#e39a14', '#5aac5f', '#3559b8', '#9b6fe0', '#2f6f9f', '#c0457a'];
    const steelC = '#8a9099', vestC = '#f2b632';
    const meshM = soft({ color: '#b9c0c8', transparent: true, opacity: 0.45, roughness: 0.7, depthWrite: false });
    const glassM = soft({ color: '#dff3ff', transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false });
    const D = {
      recep: { skin: 2, hair: 'none', head: 'tudung', hat: '#e39a14', outfit: '#f4f1ea', pants: '#2b2f3a', jacket: '#2f6f9f' },
      v1: { skin: 0, hair: 'short', hairColor: '#c9a66b', outfit: '#5fb3a1', pants: '#3a3f4b', hold: 'camera', bag: true },
      v2: { skin: 2, hair: 'long', hairColor: '#2f2523', outfit: '#e8694f', pants: '#2b3445' },
      ops: [
        { skin: 2, hair: 'short', hairColor: '#2f2523', outfit: '#2f6f9f', pants: '#2b2f3a', extra: 'phones' },
        { skin: 1, hair: 'none', head: 'tudung', hat: '#3b4252', outfit: '#2f6f9f', pants: '#2b2f3a', extra: 'phones' },
        { skin: 3, hair: 'short', hairColor: '#2f2523', outfit: '#2f6f9f', pants: '#2b2f3a', extra: 'glasses' },
      ],
      trainees: [
        { skin: 2, hair: 'short', hairColor: '#2f2523', outfit: '#f4f1ea', pants: '#34405e', vest: vestC },
        { skin: 3, hair: 'none', head: 'tudung', hat: '#5aac5f', outfit: '#f4f1ea', pants: '#34405e', vest: vestC },
        { skin: 1, hair: 'spiky', hairColor: '#4a3a33', outfit: '#f4f1ea', pants: '#34405e', vest: vestC },
        { skin: 2, hair: 'long', hairColor: '#2f2523', outfit: '#f4f1ea', pants: '#34405e', vest: vestC, extra: 'glasses' },
        { skin: 4, hair: 'short', hairColor: '#2f2523', outfit: '#f4f1ea', pants: '#34405e', vest: vestC },
      ],
      trainer: { skin: 3, hair: 'short', hairColor: '#8a8a8a', outfit: '#2f6f9f', pants: '#2b2f3a', vest: vestC, hold: 'clipboard' },
      crew: { skin: 4, hair: 'none', head: 'cap', hat: '#2f6f9f', outfit: '#5aac5f', pants: '#4a4033', vest: vestC, hold: 'wrench' },
      rookie: { skin: 2, hair: 'short', hairColor: '#2f2523', outfit: '#f4f1ea', pants: '#34405e', head: 'helmet', hat: '#ffffff', vest: vestC },
      fixer: { skin: 1, hair: 'bun', hairColor: '#2f2523', outfit: '#2f6f9f', pants: '#34405e', vest: vestC, extra: 'glasses' },
    };
    const card = (title, lines, bg, fg) => (x, w, h) => {
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = fg; x.fillRect(0, 0, w, h * 0.2);
      tx(x, title, w / 2, h * 0.14, h * 0.11, '#ffffff', 900, 'center', w * 0.92);
      lines.forEach((s, i) => tx(x, s, w * 0.07, h * (0.34 + i * 0.15), h * 0.085, '#2b2f3a', 700, 'left', w * 0.88));
    };
    const sun = (x, cx, cy, r) => {
      x.fillStyle = '#f2b632'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
      x.strokeStyle = '#f2b632'; x.lineWidth = r * 0.22; x.lineCap = 'round';
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 1.35, cy + Math.sin(a) * r * 1.35); x.lineTo(cx + Math.cos(a) * r * 1.75, cy + Math.sin(a) * r * 1.75); x.stroke(); }
    };
    const palm = (x, z) => {
      // a young date palm in a pot
      const g = at(x, z);
      P(g, cyl(0.32, 0.26, 0.5, 12), '#c98a3c', 0, 0.25, 0);
      P(g, cyl(0.07, 0.1, 1.4, 8), '#8a6a4a', 0, 1.2, 0);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; P(g, box(0.9, 0.03, 0.16), '#4f8f3a', Math.cos(a) * 0.42, 1.86, Math.sin(a) * 0.42, { ry: -a, rz: -0.45 }); }
      round(x, z, 0.34);
    };

    // panel material: rows of dark blue cells with silver frames, one panel every metre along a row
    const cellT = canvasTex(64, 128, (x, w, h) => {
      x.fillStyle = '#dfe6ee'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#1d3a6b'; x.fillRect(3, 3, w - 6, h - 6);
      x.strokeStyle = '#5f84b8'; x.lineWidth = 1;
      for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(3 + i * (w - 6) / 6, 3); x.lineTo(3 + i * (w - 6) / 6, h - 3); x.stroke(); }
      for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(3, 3 + i * (h - 6) / 10); x.lineTo(w - 3, 3 + i * (h - 6) / 10); x.stroke(); }
    }, true);
    const cellMat = n => { const t = cellT.clone(); t.needsUpdate = true; t.repeat.set(n, 1); return soft({ map: t, roughness: 0.28, metalness: 0.2 }); };
    const dustM = soft({ color: '#d8b98a', transparent: true, opacity: 0.7, roughness: 0.9, depthWrite: false });
    const TILT = 0.44; // about 25°, facing south
    const panelRow = (cx, cz, L, o = {}) => {
      // a row of panels on a steel frame: low edge to the south (front), high edge to the north
      const g = at(cx, cz), t = new THREE.Group(); t.position.y = 0.92; t.rotation.x = TILT; g.add(t);
      P(t, box(L, 0.06, 2.04), '#b9c0c8', 0, -0.04, 0);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.0), cellMat(L)); top.rotation.x = -H; top.receiveShadow = true; t.add(top);
      for (const [px, w] of o.dust || []) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.0), dustM); m.rotation.x = -H; m.position.set(px, 0.006, 0); t.add(m); }
      const n = Math.round(L / 3);
      for (let i = 0; i <= n; i++) { const lx = -L / 2 + 0.2 + i * (L - 0.4) / n; P(g, box(0.08, 0.54, 0.08), steelC, lx, 0.27, 0.8); P(g, box(0.08, 1.3, 0.08), steelC, lx, 0.65, -0.8); }
      solid(cx, cz, L, 1.84);
      return t;
    };
    const robot = (g, x, y, z, along = 'z') => {
      // a cleaning robot: a beam that rides along a row, a long soft brush underneath and its own little solar panel on top
      const r = new THREE.Group(); r.position.set(x, y, z); if (along === 'x') r.rotation.y = H; g.add(r);
      P(r, box(0.42, 0.2, 2.15), '#e9eef0', 0, 0.12, 0);
      P(r, box(0.36, 0.03, 0.8), '#1d3a6b', 0, 0.235, 0.5);
      P(r, cyl(0.08, 0.08, 2.05, 10), '#2f6f9f', 0.22, 0.07, 0, { rx: H });
      for (const s of [-1, 1]) P(r, box(0.5, 0.16, 0.18), '#3b3f4a', 0, 0.1, s * 1.12);
      P(r, sph(0.035, 8, 6), glowMat('#5fd38d', 1.2), -0.12, 0.24, -0.6);
      return r;
    };

    // ---------- the reception ----------
    K.board(-5.6, 2.86, 7.16, { w: 6.4, h: 0.56, text: LL('本班太阳能公园', 'Benban Solar Park'), bg: '#e39a14', fg: '#ffffff' });
    K.board(0, 2.86, 7.16, { w: 3.0, h: 0.5, text: LL('中央控制室', 'Control Room'), bg: '#2b2f3a', fg: '#ffffff' });
    K.board(5.6, 2.86, 7.16, { w: 6.4, h: 0.56, text: LL('欢迎 · أهلاً وسهلاً · Welcome', 'Welcome · أهلاً وسهلاً · Bienvenue'), bg: '#2f6f9f', fg: '#ffffff' });
    {
      const g = K.counter(-4.2, 8.6, { w: 2.6, d: 0.7, color: '#e39a14', top: '#f4efe2' });
      sign(g, LL('访客登记', 'Visitor Sign-in'), 1.4, 0.24, 0, 0.75, 0.36, { bg: '#ffffff', fg: '#b5651d' });
      P(g, box(0.36, 0.04, 0.26), '#f4efe2', 0.6, 1.12, 0.05);
      for (let i = 0; i < 3; i++) { P(g, sph(0.13, 12, 8), '#ffffff', -0.8 + i * 0.3, 1.18, 0.1, { s: [1, 0.7, 1] }); }
      A.stander(-4.2, 7.75, 0, D.recep, { arms: -0.6 });
    }
    {
      // a model of the whole park: dozens of plants side by side in the desert, each with its rows of panels
      const g = at(5.2, 11.6);
      P(g, box(2.6, 0.85, 1.8), '#f4f1ea', 0, 0.425, 0);
      P(g, box(2.54, 0.03, 1.74), '#e2c48f', 0, 0.865, 0);
      for (let bx = 0; bx < 4; bx++) for (let bz = 0; bz < 3; bz++) {
        const px = -0.95 + bx * 0.62, pz = -0.62 + bz * 0.56;
        for (let k = 0; k < 4; k++) P(g, box(0.46, 0.02, 0.06), '#1d3a6b', px, 0.9, pz - 0.15 + k * 0.1, { rx: 0.4 });
      }
      P(g, box(2.54, 0.035, 0.06), '#9aa3ad', 0, 0.884, -0.34); P(g, box(2.54, 0.035, 0.06), '#9aa3ad', 0, 0.884, 0.22);
      P(g, box(0.2, 0.12, 0.16), '#7d8a96', 1.12, 0.94, -0.76);
      sign(g, LL('本班太阳能公园模型', 'Benban Park Model'), 1.5, 0.2, 0, 0.5, 0.91, { bg: '#fbfaf6', fg: '#b5651d' });
      solid(5.2, 11.6, 2.6, 1.8);
    }
    A.stander(3.6, 13.3, 2.4, D.v1, { arms: -0.3 });
    A.stander(7.0, 13.2, -2.5, D.v2, { arms: -0.6 });
    // a map of Egypt: the Nile runs north from Lake Nasser past Aswan, Luxor and Cairo to the sea
    A.poster(-7.4, 14.6, 0.35, 1.6, 2.1, (x, w, h) => {
      x.fillStyle = '#f2dfb4'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#7fc4e0'; x.fillRect(0, 0, w, h * 0.1); x.beginPath(); x.moveTo(w * 0.86, h * 0.18); x.lineTo(w, h * 0.12); x.lineTo(w, h * 0.7); x.lineTo(w * 0.94, h * 0.6); x.closePath(); x.fill();
      x.fillStyle = '#9bd08a'; x.beginPath(); x.moveTo(w * 0.36, h * 0.1); x.lineTo(w * 0.68, h * 0.1); x.lineTo(w * 0.54, h * 0.25); x.closePath(); x.fill();
      x.strokeStyle = '#3f8fc0'; x.lineWidth = w * 0.025; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(w * 0.62, h * 0.93); x.lineTo(w * 0.6, h * 0.8); x.lineTo(w * 0.66, h * 0.68); x.lineTo(w * 0.6, h * 0.55); x.lineTo(w * 0.56, h * 0.4); x.lineTo(w * 0.54, h * 0.25); x.stroke();
      x.fillStyle = '#3f8fc0'; x.beginPath(); x.ellipse(w * 0.64, h * 0.95, w * 0.07, h * 0.04, 0.4, 0, 7); x.fill();
      const dot = (px, py, s, c = '#7a2f3a') => { x.fillStyle = c; x.beginPath(); x.arc(px * w, py * h, w * 0.022, 0, 7); x.fill(); tx(x, s, px * w - w * 0.04, py * h + h * 0.012, h * 0.035, '#2b2f3a', 800, 'right', w * 0.45); };
      dot(0.42, 0.12, LL('亚历山大', 'Alexandria')); dot(0.54, 0.26, LL('开罗', 'Cairo')); dot(0.64, 0.66, LL('卢克索', 'Luxor')); dot(0.6, 0.8, LL('阿斯旺', 'Aswan'));
      sun(x, w * 0.5, h * 0.76, w * 0.035);
      tx(x, LL('本班', 'Benban'), w * 0.44, h * 0.77, h * 0.036, '#b5651d', 900, 'right');
      tx(x, LL('埃及', 'Egypt'), w * 0.3, h * 0.5, h * 0.06, '#8a6a4a', 900, 'center');
      tx(x, LL('地中海', 'Mediterranean Sea'), w * 0.5, h * 0.065, h * 0.035, '#ffffff', 800, 'center');
    });
    K.seats(6.8, 16.1, { n: 4, ry: Math.PI, color: '#2f6f9f' });
    palm(-9.2, 16.2); palm(9.3, 9.0); palm(-9.2, 7.8);

    // ---------- ① the training room: how a solar cell works ----------
    step(-12.2, 7.14, LL('① 培训 · 先弄懂再动手', '① Learn · Understand Before You Start'), C[0]);
    K.board(-21.86, 1.8, 12.0, { ry: H, w: 3.8, h: 2.1, glow: 0.35, draw: (x, w, h) => {
      x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h);
      tx(x, LL('太阳能电池是怎么工作的？', 'How Does a Solar Cell Work?'), w / 2, h * 0.13, h * 0.085, '#ffd27a', 900, 'center', w * 0.9);
      sun(x, w * 0.12, h * 0.36, h * 0.07);
      x.strokeStyle = '#ffd27a'; x.lineWidth = 4; x.setLineDash([10, 8]);
      for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(w * 0.17, h * (0.4 + i * 0.04)); x.lineTo(w * 0.34, h * (0.5 + i * 0.06)); x.stroke(); }
      x.setLineDash([]);
      x.fillStyle = '#3f6fb8'; x.fillRect(w * 0.34, h * 0.48, w * 0.3, h * 0.1); x.fillStyle = '#7a5fb8'; x.fillRect(w * 0.34, h * 0.58, w * 0.3, h * 0.1);
      tx(x, LL('硅', 'Silicon'), w * 0.49, h * 0.555, h * 0.05, '#ffffff', 800, 'center');
      x.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(w * (0.37 + i * 0.06), h * 0.53, h * 0.012, 0, 7); x.fill(); }
      x.strokeStyle = '#e8694f'; x.lineWidth = 5; x.beginPath(); x.moveTo(w * 0.64, h * 0.52); x.lineTo(w * 0.8, h * 0.52); x.lineTo(w * 0.8, h * 0.82); x.lineTo(w * 0.49, h * 0.82); x.lineTo(w * 0.49, h * 0.68); x.stroke();
      x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(w * 0.8, h * 0.44, h * 0.06, 0, 7); x.fill();
      tx(x, LL('阳光推动电子 → 电子流动 → 电灯亮了', 'Light pushes electrons → they flow → the bulb lights'), w / 2, h * 0.95, h * 0.05, '#ffffff', 700, 'center', w * 0.94);
    } });
    for (const [x, z, a, b] of [[-17.6, 10.2, 0, 1], [-17.6, 13.8, 2, null], [-14.4, 10.2, null, 3], [-14.4, 13.8, 4, null]]) {
      A.worker(x, z, H, [[-0.55, a === null ? null : D.trainees[a], { arms: -0.9, nod: 0.1 }], [0.55, b === null ? null : D.trainees[b], { arms: -0.9, nod: 0.1 }]], { w: 2.4, d: 0.85, pc: null, color: '#e9e4d8', chair: '#2f6f9f', items: g => { P(g, box(0.3, 0.02, 0.22), '#ffffff', -0.55, 0.8, 0.1); P(g, box(0.3, 0.02, 0.22), '#ffffff', 0.55, 0.8, 0.1); P(g, box(0.36, 0.02, 0.24), '#1d3a6b', 0, 0.8, -0.15); } });
    }
    A.stander(-20.4, 12.0, H, D.trainer, { arms: -0.3 });
    K.table(-11.7, 8.6, { w: 2.0, d: 0.9, color: '#e9e4d8', items: (g, h) => {
      // the demo kit: a little panel under a lamp turns a fan
      P(g, box(0.5, 0.03, 0.36), '#1d3a6b', -0.45, h + 0.12, 0, { rx: -0.4 }); P(g, box(0.04, 0.12, 0.04), '#9aa3ad', -0.45, h + 0.06, -0.1);
      P(g, cyl(0.06, 0.08, 0.04, 10), '#3b3f4a', -0.45, h + 0.05, -0.35); P(g, box(0.03, 0.5, 0.03), '#3b3f4a', -0.45, h + 0.3, -0.35);
      P(g, cyl(0.08, 0.12, 0.12, 12), '#3b3f4a', -0.45, h + 0.55, -0.22, { rx: 0.7 }); P(g, sph(0.06, 8, 6), glowMat('#fff1c4', 1.2), -0.45, h + 0.51, -0.18);
      P(g, box(0.04, 0.3, 0.04), '#9aa3ad', 0.4, h + 0.15, 0); P(g, cyl(0.04, 0.04, 0.06, 8), '#3b3f4a', 0.4, h + 0.32, 0.02, { rx: H });
      for (let i = 0; i < 3; i++) P(g, box(0.05, 0.2, 0.01), '#e8694f', 0.4, h + 0.32, 0.06, { rz: i * 2.09 });
      P(g, box(0.5, 0.01, 0.01), '#e8694f', 0, h + 0.03, 0.05);
    } });
    palm(-21.3, 16.3); K.plant(-21.3, 7.7);

    // ---------- ② the safety kit room ----------
    step(19.6, 7.14, LL('② 装备 · 安全第一', '② Kit Up · Safety First'), C[1]);
    {
      // a shelf of hard hats
      const g = at(21.7, 9.6, -H);
      for (const s of [-1, 1]) P(g, box(0.05, 1.8, 0.45), '#c9ced6', s * 1.27, 0.9, 0);
      for (let i = 0; i < 4; i++) P(g, box(2.6, 0.04, 0.45), '#c9ced6', 0, 0.1 + i * 0.55, 0);
      const hat = new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { const c = ['#ffffff', '#f2b632', '#ffffff', '#2f6f9f'][(i + k) % 4]; P(g, hat, c, -1.0 + k * 0.4, 0.14 + i * 0.55, 0); P(g, cyl(0.19, 0.19, 0.02, 14), c, -1.0 + k * 0.4, 0.14 + i * 0.55, 0.03); }
      solid(21.7, 9.6, 2.6, 0.45, -H);
    }
    A.costumes(14.4, 15.8, 2.6, ['#f2b632', '#ff8a2a', '#f2b632', '#ff8a2a', '#f2b632', '#ff8a2a']);
    {
      // safety boots in pairs, and gloves
      const g = at(18.6, 16.4);
      P(g, box(2.0, 0.5, 0.45), '#c9ced6', 0, 0.25, 0);
      for (let i = 0; i < 4; i++) for (const s of [-0.07, 0.07]) { P(g, box(0.11, 0.26, 0.14), '#3b3a3a', -0.75 + i * 0.5 + s, 0.63, -0.03); P(g, box(0.11, 0.08, 0.28), '#3b3a3a', -0.75 + i * 0.5 + s, 0.54, 0.04); }
      solid(18.6, 16.4, 2.0, 0.45);
    }
    K.cabinet(21.6, 13.6, { w: 2.4, h: 1.9, d: 0.5, ry: -H, color: '#2f6f9f' });
    {
      // the water cooler: in the desert heat, water is safety kit too
      const g = at(21.3, 16.3);
      P(g, box(0.4, 1.0, 0.4), '#e9eef0', 0, 0.5, 0);
      P(g, cyl(0.15, 0.15, 0.42, 14), soft({ color: '#7fc4e0', transparent: true, opacity: 0.7, roughness: 0.15 }), 0, 1.22, 0);
      P(g, box(0.06, 0.06, 0.06), '#2f6f9f', 0, 0.8, 0.22);
      round(21.3, 16.3, 0.3);
    }
    K.bench(16.6, 12.4, { w: 2.2, color: '#2f6f9f' });
    K.board(10.14, 1.65, 8.8, { ry: H, w: 2.4, h: 1.6, draw: card(LL('进现场之前', 'Before You Go On Site'), [LL('⛑ 安全帽', '⛑ Hard hat'), LL('🦺 反光背心', '🦺 Hi-vis vest'), LL('🥾 安全鞋 · 🧤 手套', '🥾 Safety boots · 🧤 Gloves'), LL('💧 带够水，多喝水', '💧 Plenty of water')], '#fffaf0', '#e8694f') });
    {
      const g = at(12.6, 7.2);
      P(g, box(0.62, 0.62, 0.16), '#ffffff', 0, 1.5, 0.08);
      sign(g, '✚', 0.4, 0.4, 0, 1.5, 0.17, { bg: '#2f9e5b', fg: '#ffffff' });
      sign(g, LL('急救箱', 'First Aid'), 0.6, 0.14, 0, 1.08, 0.02, { bg: '#2f9e5b', fg: '#ffffff' });
    }
    A.stander(18.4, 12.2, -0.8, D.rookie, { arms: -0.4 });

    // ---------- ③ the solar field: rows of panels facing south ----------
    step(17.0, -16.86, LL('③ 巡检 · 一排一排仔细看', '③ Inspect · Row by Row'), C[2]);
    step(-6.2, -16.86, LL('⑧ 送电 · 进入全国电网', '⑧ Send Power · Into the National Grid'), C[7]);
    panelRow(6.0, -15.4, 9); panelRow(17.0, -15.4, 9);
    panelRow(6.0, -12.0, 9, { dust: [[-2.5, 2.0]] });
    const busy = panelRow(17.0, -12.0, 9);
    robot(busy, 1.6, 0.0, 0);
    panelRow(6.0, -8.6, 9); panelRow(17.0, -8.6, 9, { dust: [[3.0, 2.0]] });
    {
      // the inverter station: DC from the rows comes in, AC goes out
      const g = at(-7.0, -15.6);
      P(g, box(3.0, 2.0, 1.4), '#e9eef0', 0, 1.0, 0);
      for (let i = 0; i < 6; i++) P(g, box(0.36, 0.9, 0.02), '#9aa3ad', -1.2 + i * 0.48, 0.9, 0.71);
      P(g, box(3.1, 0.1, 1.5), '#c9ced6', 0, 2.05, 0);
      P(g, sph(0.05, 8, 6), glowMat('#5fd38d', 1.2), 1.25, 1.6, 0.72);
      sign(g, LL('逆变器', 'Inverter'), 1.2, 0.28, 0, 1.6, 0.72, { bg: '#2f6f9f', fg: '#ffffff' });
      solid(-7.0, -15.6, 3.0, 1.4);
    }
    {
      // the transformer behind its fence: high voltage, keep out
      const g = at(-3.2, -15.0);
      P(g, box(1.4, 1.5, 1.0), '#7d8a96', 0, 0.75, 0);
      for (let i = 0; i < 7; i++) P(g, box(0.04, 1.2, 0.3), '#6b7682', -0.6 + i * 0.2, 0.7, 0.62);
      for (let i = 0; i < 3; i++) { P(g, cyl(0.06, 0.08, 0.5, 10), '#f4f1ea', -0.4 + i * 0.4, 1.75, -0.1); for (let k = 0; k < 3; k++) P(g, cyl(0.1, 0.1, 0.03, 10), '#a0603a', -0.4 + i * 0.4, 1.6 + k * 0.13, -0.1); }
      const f = at(-3.2, -14.8);
      for (const [fx, fz, w, d] of [[0, 1.3, 2.8, 0.05], [-1.4, 0, 0.05, 2.6], [1.4, 0, 0.05, 2.6]]) {
        P(f, box(w, 1.8, d), meshM, fx, 0.9, fz, { noShadow: true });
        solid(-3.2 + fx, -14.8 + fz, w + 0.1, d + 0.1);
      }
      for (const [fx, fz] of [[-1.4, 1.3], [1.4, 1.3], [-1.4, -1.3], [1.4, -1.3], [0, 1.3]]) P(f, box(0.08, 1.9, 0.08), steelC, fx, 0.95, fz);
      sign(f, LL('⚡ 高压危险 · 禁止入内', '⚡ Danger: High Voltage · Keep Out'), 1.9, 0.3, 0, 1.2, 1.34, { bg: '#f2b632', fg: '#2b2f3a' });
      // the line out to the national grid
      const pole = at(-0.6, -16.5);
      P(pole, cyl(0.1, 0.13, 3.1, 8), '#8a6a4a', 0, 1.55, 0); P(pole, box(1.4, 0.1, 0.1), '#8a6a4a', 0, 2.9, 0);
      for (const s of [-0.6, 0, 0.6]) P(pole, cyl(0.05, 0.05, 0.16, 8), '#f4f1ea', s, 3.02, 0);
      round(-0.6, -16.5, 0.18);
      for (const s of [-0.4, 0, 0.4]) K.pipe(-3.2 + s, 2.0, -15.1, -0.6 + s * 1.5, 3.08, -16.5, 0.012, '#2b2f3a');
      K.pipe(-5.5, 0.12, -15.3, -3.9, 0.12, -15.3, 0.07, '#2b2f3a');
    }
    {
      // the weather station: a pyranometer measures the sunlight, cups spin in the wind
      const g = at(-6.8, -8.8);
      P(g, cyl(0.05, 0.06, 2.6, 8), steelC, 0, 1.3, 0);
      P(g, box(1.1, 0.05, 0.05), steelC, 0, 2.3, 0);
      P(g, cyl(0.1, 0.1, 0.05, 14), '#ffffff', 0.45, 2.36, 0); P(g, sph(0.06, 12, 8), glassM, 0.45, 2.39, 0, { s: [1, 0.8, 1] });
      P(g, cyl(0.015, 0.015, 0.3, 6), steelC, -0.45, 2.45, 0);
      for (let i = 0; i < 3; i++) { const a = i * 2.09; P(g, box(0.2, 0.015, 0.015), steelC, -0.45 + Math.cos(a) * 0.1, 2.6, Math.sin(a) * 0.1, { ry: -a }); P(g, sph(0.045, 8, 6), '#ffffff', -0.45 + Math.cos(a) * 0.2, 2.6, Math.sin(a) * 0.2); }
      P(g, box(0.4, 0.03, 0.3), '#1d3a6b', 0, 1.7, 0.12, { rx: 0.45 });
      P(g, box(0.3, 0.4, 0.2), '#e9eef0', 0, 1.2, 0.08);
      round(-6.8, -8.8, 0.2);
    }
    {
      // a compass painted in the yard: north is behind the panels, so they face south
      const g = at(-3.0, -6.2);
      const t = canvasTex(256, 256, (x, w, h) => {
        x.clearRect(0, 0, w, h);
        x.fillStyle = 'rgba(255,255,255,0.75)'; x.beginPath(); x.arc(w / 2, h / 2, w * 0.46, 0, 7); x.fill();
        x.strokeStyle = '#2b2f3a'; x.lineWidth = 4; x.stroke();
        x.fillStyle = '#e8694f'; x.beginPath(); x.moveTo(w / 2, h * 0.12); x.lineTo(w * 0.56, h / 2); x.lineTo(w * 0.44, h / 2); x.fill();
        x.fillStyle = '#2b2f3a'; x.beginPath(); x.moveTo(w / 2, h * 0.88); x.lineTo(w * 0.56, h / 2); x.lineTo(w * 0.44, h / 2); x.fill();
        x.font = `900 ${h * 0.12}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
        [[LL('北', 'N'), 0.5, 0.06], [LL('南', 'S'), 0.5, 0.94], [LL('东', 'E'), 0.93, 0.5], [LL('西', 'W'), 0.07, 0.5]].forEach(([s, px, py]) => { x.fillStyle = '#2b2f3a'; x.fillText(s, px * w, py * h); });
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), soft({ map: t, transparent: true, depthWrite: false }));
      m.rotation.x = -H; m.position.y = 0.02; g.add(m);
    }

    // ---------- ④ the robot cleaning station ----------
    step(12.6, -3.86, LL('④ 清洁 · 和沙尘赛跑', '④ Clean · Race the Dust'), C[3]);
    for (const dz of [4.4, 1.2]) {
      // a charging dock against the wall, with a robot resting on it
      const g = at(20.8, dz);
      P(g, box(0.9, 0.5, 2.4), '#9aa3ad', 0, 0.25, 0);
      P(g, box(0.2, 0.3, 0.2), '#3b3f4a', 0.3, 0.65, -1.05);
      P(g, sph(0.04, 8, 6), glowMat('#5fd38d', 1.2), 0.3, 0.72, -0.94);
      robot(g, -0.05, 0.5, 0);
      solid(20.8, dz, 0.9, 2.4);
    }
    K.table(13.4, 5.2, { w: 2.6, d: 1.0, color: '#c9ced6', items: (g, h) => {
      const r = robot(g, 0, h, 0, 'x');
      P(r, box(0.3, 0.02, 0.5), '#e9eef0', 0.35, 0.3, -0.3, { rz: -0.6 });
      P(g, box(0.3, 0.05, 0.12), '#e8694f', 0.9, h + 0.03, 0.35);
    } });
    A.stander(13.4, 4.15, 0, D.crew, { arms: -0.9, nod: 0.3 });
    {
      // spare brushes on the wall rack
      const g = at(12.6, -3.75);
      for (const s of [-1, 1]) P(g, box(0.06, 2.0, 0.25), steelC, s * 1.15, 1.0, 0);
      for (let i = 0; i < 4; i++) P(g, cyl(0.07, 0.07, 2.2, 10), i % 2 ? '#2f6f9f' : '#3b6fa0', 0, 0.45 + i * 0.42, 0.05, { rz: H });
      solid(12.6, -3.75, 2.4, 0.3);
    }
    K.tank(20.9, -2.6, { r: 0.7, h: 1.8, color: '#cfd8dc', band: '#2f6f9f' });
    {
      // the hand-cleaning trolley: a bucket and long-handled brushes for the corners robots can't reach
      const g = at(18.6, -2.9);
      P(g, box(0.9, 0.06, 0.55), steelC, 0, 0.3, 0);
      for (const sx of [-0.4, 0.4]) for (const sz of [-0.22, 0.22]) P(g, cyl(0.06, 0.06, 0.04, 8), '#2b2f3a', sx, 0.06, sz, { rz: H });
      P(g, cyl(0.2, 0.17, 0.35, 12), '#2f6f9f', -0.2, 0.5, 0);
      for (const s of [0.1, 0.3]) { P(g, cyl(0.015, 0.015, 1.8, 6), '#e39a14', s, 1.2, -0.15, { rz: 0.15 }); P(g, box(0.35, 0.06, 0.08), '#2f6f9f', s + 0.13, 2.08, -0.15); }
      solid(18.6, -2.9, 0.9, 0.6);
    }
    K.board(21.86, 1.7, -0.4, { ry: -H, w: 1.8, h: 1.1, draw: card(LL('今晚的清洁计划', "Tonight's Cleaning"), [LL('B 区 1–4 排 · 机器人', 'Block B rows 1–4 · robots'), LL('C 区 2 排 · 清洗车', 'Block C row 2 · truck'), LL('变电站角落 · 手工', 'Substation corner · by hand')], '#fffaf0', '#5aac5f') });

    // ---------- ⑤ the workshop ----------
    step(-19.4, -3.86, LL('⑤ 维修 · 修好再送回去', '⑤ Repair · Fix It and Send It Back'), C[4]);
    // lesson 2: the single-line drawing of the plant on the wall
    K.board(-21.86, 1.7, 3.0, { ry: H, w: 3.0, h: 1.8, draw: (x, w, h) => {
      x.fillStyle = '#eef4fb'; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(53,89,184,0.15)'; x.lineWidth = 1; for (let i = 0; i < 20; i++) { x.beginPath(); x.moveTo(i * w / 20, 0); x.lineTo(i * w / 20, h); x.stroke(); x.beginPath(); x.moveTo(0, i * h / 12); x.lineTo(w, i * h / 12); x.stroke(); }
      tx(x, LL('电站接线图', 'Plant Wiring Drawing'), w / 2, h * 0.12, h * 0.075, '#3559b8', 900, 'center');
      const xs = [0.1, 0.27, 0.44, 0.61, 0.78, 0.92], y = h * 0.5;
      x.strokeStyle = '#2b2f3a'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * xs[0], y); x.lineTo(w * xs[5], y); x.stroke();
      const boxAt = (i, c, s) => { x.fillStyle = c; x.fillRect(w * xs[i] - w * 0.055, y - h * 0.1, w * 0.11, h * 0.2); tx(x, s, w * xs[i], y + h * 0.2, h * 0.05, '#2b2f3a', 700, 'center', w * 0.16); };
      boxAt(0, '#1d3a6b', LL('光伏板', 'Panels')); boxAt(1, '#9aa3ad', LL('汇流箱', 'Combiner')); boxAt(2, '#2f6f9f', LL('逆变器', 'Inverter')); boxAt(3, '#7d8a96', LL('变压器', 'Transformer'));
      boxAt(4, '#5aac5f', LL('变电站', 'Substation')); boxAt(5, '#e39a14', LL('城镇', 'Towns'));
      tx(x, LL('直流 DC', 'DC'), w * 0.27, y - h * 0.15, h * 0.05, '#e8694f', 800, 'center'); tx(x, LL('交流 AC', 'AC'), w * 0.61, y - h * 0.15, h * 0.05, '#e8694f', 800, 'center');
    } });
    K.table(-19.8, 5.8, { w: 2.4, d: 0.9, color: '#c9ced6', items: (g, h) => {
      // an inverter opened up for repair, a multimeter beside it
      P(g, box(0.8, 0.5, 0.4), '#e9eef0', -0.4, h + 0.28, 0); P(g, box(0.7, 0.4, 0.02), '#2b2f3a', -0.4, h + 0.3, 0.21);
      for (let i = 0; i < 3; i++) P(g, box(0.12, 0.08, 0.02), ['#5fd38d', '#e8694f', '#4d8ff0'][i], -0.62 + i * 0.22, h + 0.38, 0.22);
      P(g, box(0.16, 0.05, 0.26), '#f2b632', 0.5, h + 0.03, 0.1); P(g, box(0.1, 0.01, 0.08), '#1e2a3a', 0.5, h + 0.06, 0.06);
      P(g, box(0.3, 0.03, 0.06), '#e8694f', 0.8, h + 0.02, -0.2, { ry: 0.5 });
    } });
    A.stander(-19.8, 6.65, Math.PI, D.fixer, { arms: -1.0, nod: 0.3 });
    {
      // spare panels standing in their rack
      const g = at(-12.4, 5.7);
      P(g, box(1.9, 0.12, 1.1), steelC, 0, 0.06, 0);
      for (const s of [-1, 1]) P(g, box(0.06, 1.4, 1.1), steelC, s * 0.92, 0.7, 0);
      for (let i = 0; i < 6; i++) { P(g, box(0.05, 1.7, 1.0), '#dfe6ee', -0.7 + i * 0.28, 0.95, 0, { rz: 0.06 }); P(g, box(0.052, 1.6, 0.92), '#1d3a6b', -0.7 + i * 0.28, 0.95, 0, { rz: 0.06 }); }
      solid(-12.4, 5.7, 1.9, 1.1);
    }
    K.machine(-12.0, -3.0, { w: 1.1, h: 1.4, d: 0.7, color: '#e9eef0', panel: '#e39a14' });
    K.machine(-13.4, -3.0, { w: 1.1, h: 1.4, d: 0.7, color: '#e9eef0', panel: '#e39a14' });
    for (const [rx, c] of [[-12.5, '#2b2f3a'], [-11.3, '#e8694f']]) {
      // cable reels
      const g = at(rx, -0.8);
      for (const s of [-1, 1]) P(g, cyl(0.5, 0.5, 0.06, 20), '#a8844f', s * 0.2, 0.5, 0, { rz: H });
      P(g, cyl(0.36, 0.36, 0.38, 18), c, 0, 0.5, 0, { rz: H });
      round(rx, -0.8, 0.5);
    }
    K.board(-21.86, 1.5, -1.6, { ry: H, w: 2.4, h: 1.2, draw: (x, w, h) => {
      // the tool board: every tool has its outline, so a missing one shows at once
      x.fillStyle = '#c9a66b'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#8a6a4a'; for (let i = 0; i < 12; i++) for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(w * (0.04 + i * 0.083), h * (0.08 + k * 0.17), 2, 0, 7); x.fill(); }
      x.fillStyle = '#3b3f4a'; x.fillRect(w * 0.08, h * 0.2, w * 0.05, h * 0.55); x.fillRect(w * 0.05, h * 0.18, w * 0.11, h * 0.08);
      x.fillStyle = '#e8694f'; x.fillRect(w * 0.25, h * 0.2, w * 0.04, h * 0.4); x.fillStyle = '#3b3f4a'; x.fillRect(w * 0.262, h * 0.6, w * 0.016, h * 0.25);
      x.fillStyle = '#f2b632'; x.fillRect(w * 0.4, h * 0.25, w * 0.06, h * 0.5);
      x.strokeStyle = '#2b2f3a'; x.lineWidth = 6; x.beginPath(); x.arc(w * 0.62, h * 0.45, h * 0.18, 0, 7); x.stroke();
      x.fillStyle = '#2f6f9f'; x.fillRect(w * 0.78, h * 0.2, w * 0.05, h * 0.55); x.fillRect(w * 0.84, h * 0.2, w * 0.05, h * 0.55);
    } });

    // ---------- ⑥ the test bench ----------
    step(-19.4, -16.86, LL('⑥ 测试 · 角度对了才发电多', '⑥ Test · The Right Angle Means More Power'), C[5]);
    {
      // lesson 3: a test panel on a hinged frame, a protractor to read its tilt, a sun lamp and a light meter
      const g = at(-16.0, -14.6);
      P(g, box(1.6, 0.3, 1.2), '#3b3f4a', 0, 0.15, 0);
      const hinge = new THREE.Group(); hinge.position.set(0, 0.42, 0.45); hinge.rotation.x = 0.6; g.add(hinge);
      P(hinge, box(1.2, 0.05, 1.5), '#dfe6ee', 0, 0, -0.75); P(hinge, box(1.1, 0.06, 1.4), '#1d3a6b', 0, 0.01, -0.75);
      P(g, new THREE.TorusGeometry(0.55, 0.02, 6, 24, Math.PI / 2), '#e39a14', 0.68, 0.42, 0.45, { ry: H });
      for (let i = 0; i <= 9; i++) { const a = i * Math.PI / 18; P(g, box(0.02, 0.06, 0.02), '#2b2f3a', 0.68, 0.42 + Math.sin(a) * 0.55, 0.45 - Math.cos(a) * 0.55); }
      P(g, box(0.3, 0.4, 0.2), '#e9eef0', -0.6, 0.5, 0.5); P(g, box(0.22, 0.12, 0.01), glowMat('#5fd38d', 0.8), -0.6, 0.6, 0.61);
      solid(-16.0, -14.6, 1.6, 1.2);
      const lamp = at(-14.2, -12.4);
      P(lamp, cyl(0.2, 0.25, 0.06, 12), '#3b3f4a', 0, 0.03, 0); P(lamp, box(0.05, 2.1, 0.05), '#3b3f4a', 0, 1.05, 0);
      P(lamp, box(0.9, 0.05, 0.05), '#3b3f4a', -0.4, 2.1, -0.1, { ry: 0.6 });
      P(lamp, cyl(0.22, 0.3, 0.3, 14), '#3b3f4a', -0.8, 1.95, -0.4, { rx: -0.8, rz: 0.5 });
      P(lamp, sph(0.2, 12, 8), glowMat('#fff6d8', 1.1), -0.86, 1.86, -0.5);
      round(-14.2, -12.4, 0.25);
    }
    K.board(-21.86, 1.7, -9.6, { ry: H, w: 2.4, h: 1.5, draw: (x, w, h) => {
      // a thermal camera picture: one hot spot glows on a faulty cell
      tx(x, '', 0, 0, 1, '#000');
      x.fillStyle = '#1b1240'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { x.fillStyle = ['#3b2a8c', '#4a2f9b', '#36278a'][(i + k) % 3]; x.fillRect(w * (0.08 + i * 0.14), h * (0.18 + k * 0.17), w * 0.13, h * 0.16); }
      const gr = x.createRadialGradient(w * 0.6, h * 0.44, 2, w * 0.6, h * 0.44, h * 0.16); gr.addColorStop(0, '#fff7a8'); gr.addColorStop(0.4, '#ffb347'); gr.addColorStop(1, 'rgba(232,105,79,0)');
      x.fillStyle = gr; x.beginPath(); x.arc(w * 0.6, h * 0.44, h * 0.16, 0, 7); x.fill();
      tx(x, LL('热像图：一个“热点”', 'Thermal image: a hot spot'), w / 2, h * 0.11, h * 0.08, '#ffffff', 800, 'center', w * 0.94);
      tx(x, '65°C', w * 0.75, h * 0.38, h * 0.08, '#fff7a8', 900, 'left');
    } });
    K.machine(-19.8, -15.8, { w: 1.0, h: 1.2, d: 0.7, color: '#e9eef0', panel: '#e39a14' });
    K.table(-13.0, -6.2, { w: 2.2, d: 1.0, color: '#c9ced6', items: (g, h) => {
      P(g, box(1.6, 0.04, 0.9), '#dfe6ee', 0, h + 0.03, 0); P(g, box(1.5, 0.045, 0.8), '#1d3a6b', 0, h + 0.035, 0);
      P(g, box(0.16, 0.12, 0.2), '#2b2f3a', -0.85, h + 0.09, 0.3);
    } });
    K.board(-10.14, 1.9, -6.4, { ry: -H, w: 1.4, h: 0.5, text: LL('通往光伏板阵列 →', 'To the Solar Field →'), bg: '#e39a14', fg: '#ffffff' });

    // ---------- ⑦ the control room ----------
    step(1.0, -3.86, LL('⑦ 监控 · 每一排都看得见', '⑦ Monitor · Every Row in Sight'), C[6], 0, 2.88);
    K.board(-2.3, 1.75, -3.86, { w: 2.4, h: 1.5, glow: 0.45, draw: (x, w, h) => {
      // the park map: one block is orange because it is making less power than its neighbours
      x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h);
      tx(x, LL('园区地图', 'Park Map'), w / 2, h * 0.12, h * 0.09, '#ffffff', 800, 'center');
      for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { x.fillStyle = i === 3 && k === 2 ? '#ff9f43' : '#3fae7a'; x.fillRect(w * (0.06 + i * 0.15), h * (0.2 + k * 0.19), w * 0.13, h * 0.15); }
      tx(x, 'C4', w * (0.06 + 3 * 0.15) + w * 0.065, h * (0.2 + 2 * 0.19) + h * 0.1, h * 0.07, '#16233a', 900, 'center');
    } });
    K.board(1.0, 1.75, -3.86, { w: 3.0, h: 1.5, glow: 0.45, draw: (x, w, h) => {
      // today's power: it climbs with the sun and peaks around midday
      x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h);
      tx(x, LL('今日发电量', "Today's Power"), w / 2, h * 0.12, h * 0.09, '#ffffff', 800, 'center');
      x.strokeStyle = '#5d6d7e'; x.lineWidth = 2; x.beginPath(); x.moveTo(w * 0.08, h * 0.85); x.lineTo(w * 0.94, h * 0.85); x.stroke();
      x.fillStyle = 'rgba(242,182,50,0.35)'; x.strokeStyle = '#f2b632'; x.lineWidth = 4; x.beginPath(); x.moveTo(w * 0.1, h * 0.85);
      for (let i = 0; i <= 40; i++) { const t = i / 40, px = w * (0.1 + t * 0.8), py = h * (0.85 - 0.6 * Math.sin(Math.PI * t) ** 1.6); x.lineTo(px, py); }
      x.lineTo(w * 0.9, h * 0.85); x.closePath(); x.fill(); x.stroke();
      x.strokeStyle = '#ffffff'; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(w * 0.62, h * 0.2); x.lineTo(w * 0.62, h * 0.85); x.stroke(); x.setLineDash([]);
      ['06:00', '12:00', '18:00'].forEach((s, i) => tx(x, s, w * (0.1 + i * 0.4), h * 0.95, h * 0.06, '#9fb3c8', 600, 'center'));
    } });
    K.board(4.3, 1.75, -3.86, { w: 2.2, h: 1.5, glow: 0.45, draw: (x, w, h) => {
      x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h);
      tx(x, LL('天气', 'Weather'), w / 2, h * 0.12, h * 0.09, '#ffffff', 800, 'center');
      sun(x, w * 0.22, h * 0.42, h * 0.09);
      tx(x, '38°C', w * 0.42, h * 0.47, h * 0.14, '#ffd27a', 900, 'left');
      tx(x, LL('日照 950 W/m²', 'Sunlight 950 W/m²'), w * 0.08, h * 0.7, h * 0.075, '#5fd38d', 800, 'left', w * 0.86);
      tx(x, LL('风 12 km/h · 沙尘 少', 'Wind 12 km/h · Dust low'), w * 0.08, h * 0.87, h * 0.07, '#9fb3c8', 700, 'left', w * 0.86);
    } });
    A.worker(-1.8, -0.6, 0, [[-0.55, D.ops[0], { arms: -1.1, nod: 0.05 }], [0.55, D.ops[1], { arms: -1.1, nod: 0.05 }]], { w: 2.3, pc: 'map', two: 'chart', color: '#e9eef0' });
    A.worker(3.0, -0.6, 0, [[-0.55, D.ops[2], { arms: -1.1, nod: 0.05 }], [0.55, null]], { w: 2.3, pc: 'chart', two: 'cctv', color: '#e9eef0' });
    A.worker(6.8, 4.6, Math.PI, [[0, null]], { w: 1.8, pc: 'chart', color: '#e9eef0' });
    K.board(9.86, 1.65, 5.0, { ry: -H, w: 2.2, h: 1.4, draw: card(LL('交班记录', 'Shift Log'), [LL('06:00 日出，开始发电', '06:00 Sunrise, power on'), LL('08:00 清洗车 B 区', '08:00 Cleaning truck, block B'), LL('13:00 C4 排发电少', '13:00 Row C4 low'), LL('17:00 电池准备好', '17:00 Batteries ready')], '#fffaf0', '#2f6f9f') });
    // lesson 4: the village's power plan for today
    K.board(-9.86, 1.65, 5.3, { ry: H, w: 2.6, h: 1.6, draw: (x, w, h) => {
      x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#e39a14'; x.fillRect(0, 0, w, h * 0.18);
      tx(x, LL('附近村子的用电计划', "The Village's Power Plan"), w / 2, h * 0.125, h * 0.09, '#ffffff', 900, 'center', w * 0.94);
      sun(x, w * 0.12, h * 0.36, h * 0.06);
      const icon = (px, c, s) => { x.fillStyle = c; x.fillRect(w * px - w * 0.06, h * 0.5, w * 0.12, h * 0.16); x.beginPath(); x.moveTo(w * px - w * 0.075, h * 0.5); x.lineTo(w * px, h * 0.4); x.lineTo(w * px + w * 0.075, h * 0.5); x.fill(); tx(x, s, w * px, h * 0.76, h * 0.06, '#2b2f3a', 700, 'center', w * 0.2); };
      icon(0.3, '#4d8ff0', LL('学校', 'School')); icon(0.52, '#e8694f', LL('诊所', 'Clinic')); icon(0.74, '#5aac5f', LL('水泵', 'Pump'));
      x.fillStyle = '#2b2f3a'; x.fillRect(w * 0.86, h * 0.42, w * 0.08, h * 0.3); x.fillStyle = '#5fd38d'; x.fillRect(w * 0.87, h * 0.52, w * 0.06, h * 0.19); x.fillStyle = '#2b2f3a'; x.fillRect(w * 0.885, h * 0.39, w * 0.03, h * 0.03);
      tx(x, LL('电池', 'Battery'), w * 0.9, h * 0.82, h * 0.055, '#2b2f3a', 700, 'center');
      tx(x, LL('白天用一些，存一些，晚上再用', 'Use some now, store some for tonight'), w / 2, h * 0.94, h * 0.06, '#b5651d', 800, 'center', w * 0.94);
    } });
    K.plant(9.3, -3.3);
  },
  spots: {
    start: [0, 15.4, Math.PI],
    mentor: [-6.0, 2.4, 0.5],
    staff: {
      operator: [0.6, 1.6, 0.3], electrical: [-15.6, 0.6, 0.4], technician: [-13.4, -7.4, 0.3], cleaner: [16.8, 2.4, -0.5],
      safety: [15.0, 10.2, 0.5], grid: [-3.0, -12.6, 0.3], analyst: [8.2, 3.2, -0.7], weather: [-5.6, -7.9, 0.6],
    },
    guests: { farmer: [2.8, 13.4], student: [-12.6, 12.0] },
    knows: { pv: [-12.0, 15.2, -0.5], desert: [-2.8, 12.4, 0.2], dust: [12.6, -1.6, 0.4], plug: [-1.0, -10.4, 0.3] },
    posts: [[6.0, -6.9, Math.PI], [-20.4, 3.0, -H], [-16.0, -12.6, Math.PI], [-8.5, 5.3, -H]],
  },
};

export const mentorLook = { outfit: '#2f6f9f', vest: '#f2b632', pants: '#34405e', hold: 'tablet' };

// ===================== the lessons =====================

// Lesson 1: walk a row of panels and find what needs fixing.
function slInspect(root, done) {
  const hs = (k, label, body) => `<g class="hs" data-k="${k}" tabindex="0" role="button" aria-label="${label}">${body}</g>`;
  const panel = (i, extra = '') => {
    const x = 46 + i * 66;
    let s = `<path d="M${x + 10} 112h58l-8 62h-58z" fill="#dfe6ee"/><path d="M${x + 13} 115h52l-7 56h-52z" fill="#1d3a6b"/>`;
    for (let k = 1; k < 4; k++) s += `<path d="M${x + 13 + k * 13} 115l-${7} 56" stroke="#5f84b8" stroke-width="1"/>`;
    for (let k = 1; k < 5; k++) s += `<path d="M${x + 13 - k * 1.25} ${115 + k * 11.2}h52" stroke="#5f84b8" stroke-width="1"/>`;
    return s + extra;
  };
  const legs = [0, 1, 2, 3, 4, 5].map(i => `<path d="M${50 + i * 66} 174v30M${66 + i * 66} 174v30" stroke="#8a9099" stroke-width="4"/>`).join('');
  const svg = `<svg viewBox="0 0 480 300" role="img" aria-label="${LL('一排光伏板', 'A row of solar panels')}">
    <defs><linearGradient id="slSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd3f0"/><stop offset="1" stop-color="#fdf0d6"/></linearGradient></defs>
    <rect width="480" height="190" fill="url(#slSky)"/><circle cx="430" cy="40" r="20" fill="#f2b632"/>
    <path d="M0 160q90-22 180-6t170 2 130-8V300H0z" fill="#ecd3a0"/><rect y="200" width="480" height="100" fill="#e2c48f"/>
    <path d="M0 108h480" stroke="#d8c7a5" stroke-width="2"/>
    ${legs}
    ${hs('clean', LL('第一块光伏板', 'The first panel'), panel(0, '<path d="M66 118h8l-12 50h-8z" fill="rgba(255,255,255,.35)"/>'))}
    ${hs('dust', LL('第二块光伏板', 'The second panel'), panel(1, '<path d="M125 112h58l-8 62h-58z" fill="#d8b98a" opacity=".82"/><circle cx="140" cy="140" r="2" fill="#b89a6a"/><circle cx="160" cy="125" r="2" fill="#b89a6a"/><circle cx="150" cy="160" r="2" fill="#b89a6a"/>'))}
    ${panel(2)}
    ${hs('crack', LL('第四块光伏板', 'The fourth panel'), panel(3, '<path d="M272 124l-8 14 6 6-10 18M264 138l-14 4M270 144l12 6" stroke="#ffffff" stroke-width="2" fill="none"/>'))}
    ${hs('bird', LL('第五块光伏板', 'The fifth panel'), panel(4, '<circle cx="330" cy="126" r="5" fill="#fff"/><circle cx="336" cy="130" r="3" fill="#fff"/><circle cx="322" cy="150" r="4" fill="#fff"/><circle cx="345" cy="142" r="3.5" fill="#fff"/>'))}
    ${hs('bag', LL('第六块光伏板', 'The sixth panel'), panel(5, '<path d="M392 124q16-10 26 2t-4 26q-14 6-24-4t2-24z" fill="#f4f4f4" opacity=".92"/><path d="M398 130q8 6 14 0" stroke="#c9d3dc" stroke-width="2" fill="none"/>'))}
    ${hs('cable', LL('排下面的电线', 'Cable under the row'), '<path d="M200 176q4 20 20 28t30 18q10 6 4 14" stroke="#2b2f3a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M252 236l6 4M252 236l2 7" stroke="#e39a14" stroke-width="3" stroke-linecap="round"/>')}
    ${hs('robot', LL('排尾的机器人', 'Robot at the end of the row'), '<rect x="440" y="118" width="20" height="56" rx="4" fill="#e9eef0" stroke="#9aa3ad" stroke-width="2"/><rect x="444" y="124" width="12" height="16" fill="#1d3a6b"/><circle cx="450" cy="160" r="3" fill="#5fd38d"/><path d="M450 174v30" stroke="#8a9099" stroke-width="4"/>')}
    ${hs('mast', LL('气象站', 'Weather station'), '<path d="M22 70v138" stroke="#8a9099" stroke-width="4"/><path d="M10 74h24" stroke="#8a9099" stroke-width="3"/><circle cx="12" cy="70" r="5" fill="#fff" stroke="#9aa3ad"/><path d="M32 70l-4-8M32 70l6-6M32 70l2 8" stroke="#8a9099" stroke-width="2"/>')}
    ${hs('inverter', LL('逆变器', 'Inverter'), '<path d="M70 262v10M118 262v10" stroke="#8a9099" stroke-width="4"/><rect x="62" y="220" width="64" height="44" rx="4" fill="#e9eef0" stroke="#9aa3ad" stroke-width="2"/><path d="M70 230h22M70 238h22M70 246h22" stroke="#9aa3ad" stroke-width="3"/><circle cx="110" cy="236" r="5" fill="#5fd38d"/>')}
    ${hs('lizard', LL('沙地上的蜥蜴', 'Lizard on the sand'), '<path d="M330 252q14-8 30-2t26-4" stroke="#8a7a4a" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="328" cy="253" r="6" fill="#8a7a4a"/><path d="M340 246l-4-8M344 256l-4 8M366 246l2-8M366 254l2 8" stroke="#8a7a4a" stroke-width="3" stroke-linecap="round"/>')}
  </svg>`;
  return spotDrill(root, done, {
    head: LL('巡检 · B 区第 3 排', 'Inspection · Block B, Row 3'), sub: LL('点一点需要处理的地方', 'Tap the things that need fixing'), count: 5, svg,
    intro: LL('今天轮到你巡检这一排。仔细看：哪些地方会让发电变少，或者不安全？', 'It is your turn to inspect this row. Look closely: what would cut the power, or be unsafe?'),
    outro: LL('问题都记下来了，维修队和清洁队马上就到。', 'Every problem is logged, and the repair and cleaning crews are on their way.'),
    bad: {
      dust: LL('沙尘盖住了光伏板，像撑了一把遮阳伞。安排机器人或清洁队把它扫干净。', 'Dust covers this panel like a sunshade. Send the robot or the cleaning crew to sweep it off.'),
      crack: LL('玻璃裂开了！沙和水会钻进去，还可能不安全。记录下来，断电后换一块新板。', 'The glass is cracked! Sand and water can get in, and it may not be safe. Record it, make it safe and replace the panel.'),
      bird: LL('鸟粪挡住了几片电池，那里会发热，变成“热点”。要尽快清洗。', 'Bird droppings shade a few cells, which can heat up into hot spots. Clean them off soon.'),
      bag: LL('一个塑料袋被风吹到板子上，挡住了阳光。把它拿走，扔进垃圾桶。', 'A plastic bag has blown onto the panel and blocks the sunlight. Take it off and put it in the bin.'),
      cable: LL('电线松了，掉在沙地上，很危险！先断电，再请电工把它固定好。', 'A cable has come loose and is lying on the sand: dangerous! Switch it off first, then an electrician fixes it in place.'),
    },
    fine: {
      clean: LL('这块板子干干净净、亮晶晶的，没有问题。', 'This panel is clean and shiny: no problem here.'),
      robot: LL('清洁机器人停在排尾充电，晚上就会出发。', 'The cleaning robot is parked at the end of the row, charging for tonight.'),
      mast: LL('这是气象站，在测量阳光和风，一切正常。', 'This is the weather station, measuring sunlight and wind. All normal.'),
      inverter: LL('逆变器亮着绿灯，说明它工作正常。', 'The inverter shows a green light: it is working normally.'),
      lizard: LL('一只沙漠蜥蜴在晒太阳，它不会捣乱，让它待着吧。', 'A desert lizard is sunbathing. It does no harm, so leave it be.'),
    },
  });
}

// Lesson 2: follow the power from the panels to people's homes.
const slGrid = (root, done) => orderDrill(root, done, {
  head: LL('电的旅程', 'The Journey of Power'), sub: LL('按顺序点出每一站', 'Tap each stop in order'),
  intro: LL('阳光照到光伏板以后，电要经过哪几站，才能来到家里？', 'After sunlight reaches the panels, which stops does the power pass on its way to a home?'),
  outro: LL('电走完这一路，就能点亮千家万户的灯。', 'At the end of this journey, the power lights up homes all over Egypt.'),
  steps: [
    { text: LL('光伏板把阳光变成直流电', 'Panels turn sunlight into DC'), tip: LL('对！光伏板发出的是直流电。下一站：很多块板子的电在哪里汇合？', 'Right! Panels make DC. Next: where does the power from many panels meet?'), clue: LL('一切都从阳光照到光伏板开始。', 'It all starts when sunlight reaches the panels.') },
    { text: LL('电线汇到汇流箱', 'Cables meet in a combiner box'), tip: LL('很多块板子的电汇到了一起。接下来，直流电要变成交流电。', 'The power from many panels joins up. Next, DC must become AC.'), clue: LL('一块板子的电不多，要先把很多块板子的电汇在一起。', 'One panel makes only a little power, so first the power from many panels is gathered together.') },
    { text: LL('逆变器把直流电变成交流电', 'The inverter turns DC into AC'), tip: LL('变成交流电了！可是电压还太低，不适合走远路。', 'Now it is AC! But the voltage is still too low for a long journey.'), clue: LL('家里和电网用的是交流电。哪台机器能把直流电变成交流电？', 'Homes and the grid use AC. Which machine turns DC into AC?') },
    { text: LL('变压器把电压升高', 'A transformer raises the voltage'), tip: LL('电压升高了，路上浪费的电就少了。', 'With a higher voltage, less power is lost on the way.'), clue: LL('要走很远的路，先得把电压升高。', 'Before a long journey, the voltage has to go up.') },
    { text: LL('变电站把电送进全国电网', 'The substation feeds the national grid'), tip: LL('进入电网了！最后一站：送到家家户户。', 'It is on the grid! Last stop: people\'s homes.'), clue: LL('电压升高以后，电要加入哪一张大网？', 'Once the voltage is up, which big network does the power join?') },
    { text: LL('电线送到城镇，降压后进入家里', 'Power lines reach towns, stepped down for homes'), clue: LL('最后，电要安全地进入每一户人家。', 'Finally, the power must reach each home safely.') },
  ],
});

// Lesson 3: choose which way the panels face and how steeply they tilt, in four cities.
const RAD = Math.PI / 180;
const FACE = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] };
// share of the sunlight a panel catches at noon, averaged over midsummer, the equinox and midwinter
function yearSun(lat, d, t) {
  const dy = d ? FACE[d][1] : 0, st = Math.sin(t * RAD), ct = Math.cos(t * RAD);
  let sum = 0;
  for (const dec of [-23.45, 0, 23.45]) {
    const off = lat - dec, e = (90 - Math.abs(off)) * RAD, sy = off > 0 ? -Math.cos(e) : Math.cos(e);
    sum += Math.max(0, st * dy * sy + ct * Math.sin(e));
  }
  return sum / 3;
}
function slTilt(root, done) {
  const DIRN = { N: LL('北', 'north'), E: LL('东', 'east'), S: LL('南', 'south'), W: LL('西', 'west') };
  const CITY = [
    { name: LL('阿斯旺 · 埃及', 'Aswan · Egypt'), lat: 24, want: 'S', lo: 20, hi: 30, ok: LL('在埃及，固定的光伏板都像这样朝南斜着。', 'Fixed panels all over Egypt face south like this.') },
    { name: LL('亚历山大 · 埃及', 'Alexandria · Egypt'), lat: 31, want: 'S', lo: 25, hi: 35, ok: LL('亚历山大比阿斯旺更靠北，所以板子要斜得多一点。', 'Alexandria is further north than Aswan, so the panels tilt a little more.') },
    { name: LL('开普敦 · 南非', 'Cape Town · South Africa'), lat: -34, want: 'N', lo: 30, hi: 40, ok: LL('开普敦在赤道以南，中午的太阳在北边，所以板子朝北！', 'Cape Town is south of the equator. The midday sun is in the north, so the panels face north!') },
    { name: LL('新加坡', 'Singapore'), lat: 1, want: '*', lo: 5, hi: 15, ok: LL('新加坡几乎就在赤道上，太阳差不多在头顶，所以板子几乎放平，只留一点坡度让雨水冲走灰尘。', 'Singapore is almost on the equator, with the sun nearly overhead. The panels lie almost flat, with a slight slope so rain washes the dust away.') },
  ];
  let r = 0, d = null, t = 0, mistakes = 0, lock = false, timer = 0;
  const latS = lat => (lat >= 0 ? LL(`北纬 ${lat}°`, `${lat}° N`) : LL(`南纬 ${-lat}°`, `${-lat}° S`));
  root.innerHTML = `
    <div class="g-head"><b id="tbHead"></b><span>${LL('选好朝向和倾斜角度，接住最多的阳光', 'Choose the direction and tilt that catch the most sunlight')}</span></div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px;justify-items:center">
      <p id="tbCity" style="margin:0;font-size:18px;text-align:center"></p>
      <svg id="tbPic" viewBox="0 0 360 170" style="width:min(520px,100%);height:auto;border-radius:12px;border:1.5px solid var(--line);background:#fff" role="img" aria-label="${LL('光伏板的朝向和角度', 'The panel’s direction and tilt')}"></svg>
      <div class="pool" style="width:min(520px,100%);margin:0"><span>${LL('一年能接住的阳光：', 'Sunlight caught over a year: ')}<b id="tbPct">0%</b></span><i><b id="tbBar"></b></i></div>
      <div class="jopts" style="--n:4;width:min(520px,100%)">${['N', 'E', 'S', 'W'].map((k, i) => `<button class="jopt" data-d="${k}" aria-pressed="false" style="--oc:${['#3559b8', '#2a8c84', '#e39a14', '#8a6a4a'][i]};min-height:60px"><b>${LL(`朝${DIRN[k]}`, `Face ${DIRN[k]}`)}</b></button>`).join('')}</div>
      <div class="row" style="justify-content:center">
        <span style="font-weight:700">${LL('倾斜角度', 'Tilt')}</span>
        <div class="stepper"><button class="st-btn" id="tbDown" aria-label="${LL('放平一点', 'Flatter')}">−</button><output id="tbT">0°</output><button class="st-btn" id="tbUp" aria-label="${LL('斜一点', 'Steeper')}">+</button></div>
        <button class="btn" id="tbOk">${LL('就这样安装', 'Install it')}</button>
      </div>
      <p class="g-hint" id="tbHint" style="width:100%"></p>
    </div>`;
  const hint = $('#tbHint', root);
  const best = lat => { let b = 0; for (const k of ['N', 'S']) for (let a = 0; a <= 90; a++) b = Math.max(b, yearSun(lat, k, a)); return b; };
  const pct = () => Math.round(100 * yearSun(CITY[r].lat, d, t) / best(CITY[r].lat));
  function draw() {
    const Cy = CITY[r];
    $('#tbHead', root).textContent = LL(`测试台 · 第 ${r + 1} / ${CITY.length} 个城市`, `Test bench · city ${r + 1} of ${CITY.length}`);
    $('#tbCity', root).innerHTML = `<b>${Cy.name}</b> · ${latS(Cy.lat)}`;
    $('#tbT', root).textContent = `${t}°`;
    root.querySelectorAll('[data-d]').forEach(b => { const on = b.dataset.d === d; b.setAttribute('aria-pressed', on); b.style.boxShadow = on ? '0 0 0 3px var(--paper), 0 0 0 6px var(--ink)' : ''; b.style.opacity = d && !on ? '.55' : '1'; });
    const p = pct(); $('#tbPct', root).textContent = `${p}%`; $('#tbBar', root).style.width = `${p}%`;
    // left: seen from above, north at the top; right: seen from the side, north on the left and south on the right
    const v = d ? FACE[d] : [0, 0], cx = 70, cy = 85;
    let s = `<rect x="0" y="0" width="140" height="170" fill="#f6ecd2"/><circle cx="${cx}" cy="${cy}" r="50" fill="#fff" stroke="#c9b48a" stroke-width="2"/>`;
    s += [[LL('北', 'N'), 0, -58], [LL('南', 'S'), 0, 66], [LL('东', 'E'), 60, 5], [LL('西', 'W'), -60, 5]].map(([l, ox, oy]) => `<text x="${cx + ox}" y="${cy + oy}" text-anchor="middle" font-size="13" font-weight="900" fill="#2b2f3a">${l}</text>`).join('');
    if (d) s += `<g transform="translate(${cx} ${cy}) rotate(${Math.atan2(v[0], v[1]) * 180 / Math.PI})"><rect x="-24" y="-8" width="48" height="16" fill="#1d3a6b" stroke="#dfe6ee" stroke-width="2"/><path d="M0 -10V-36" stroke="#e8694f" stroke-width="4"/><path d="M-7 -32L0 -44 7 -32z" fill="#e8694f"/></g>`;
    else s += `<rect x="${cx - 24}" y="${cy - 8}" width="48" height="16" fill="#1d3a6b" stroke="#dfe6ee" stroke-width="2"/>`;
    const e = (90 - Math.abs(Cy.lat)) * RAD, side = Cy.lat >= 0 ? 1 : -1, sx = 250 + side * 100 * Math.cos(e), sy = 140 - 100 * Math.sin(e);
    s += `<rect x="140" y="0" width="220" height="140" fill="#dff1fb"/><rect x="140" y="140" width="220" height="30" fill="#e2c48f"/>`;
    s += `<text x="152" y="160" font-size="12" font-weight="900" fill="#2b2f3a">${LL('北', 'N')}</text><text x="348" y="160" text-anchor="end" font-size="12" font-weight="900" fill="#2b2f3a">${LL('南', 'S')}</text>`;
    s += `<circle cx="${sx}" cy="${sy}" r="13" fill="#f2b632"/>`;
    for (const o of [-10, 0, 10]) s += `<path d="M${sx} ${sy + o * 0.3}L${250 + o} 118" stroke="#f2b632" stroke-width="2" stroke-dasharray="5 5"/>`;
    const ct = Math.cos(t * RAD), stt = Math.sin(t * RAD), dy = d ? v[1] : 0;
    // in this north-south view a panel tilted east or west looks flat; one facing south rises toward the north
    const k = dy < 0 ? 1 : dy > 0 ? -1 : 0, ux = k ? ct : 1, uy = k ? stt : 0, nx = k ? k * stt : 0, ny = k ? -ct : -1;
    const ax = 250 - 44 * ux * (k || 1), ay = 120 - 44 * uy, bx = 250 + 44 * ux * (k || 1), by = 120 + 44 * uy;
    s += `<path d="M250 120V140" stroke="#8a9099" stroke-width="4"/><path d="M${ax} ${ay}L${bx} ${by}" stroke="#1d3a6b" stroke-width="7" stroke-linecap="round"/>`;
    s += `<path d="M250 120l${nx * 30} ${ny * 30}" stroke="#e8694f" stroke-width="3"/><circle cx="${250 + nx * 30}" cy="${120 + ny * 30}" r="3.5" fill="#e8694f"/>`;
    s += `<text x="352" y="22" text-anchor="end" font-size="13" font-weight="900" fill="#2b2f3a">${t}°${d && !k ? LL(`（朝${DIRN[d]}）`, ` (facing ${DIRN[d]})`) : ''}</text>`;
    $('#tbPic', root).innerHTML = s;
  }
  function setT(v) { if (lock) return; const n = Math.max(0, Math.min(90, v)); if (n === t) return; t = n; sfx.click(); draw(); }
  root.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => { if (lock) return; d = b.dataset.d; sfx.click(); draw(); }));
  $('#tbUp', root).addEventListener('click', () => setT(t + 5));
  $('#tbDown', root).addEventListener('click', () => setT(t - 5));
  function check() {
    if (lock) return;
    const Cy = CITY[r], where = Cy.name.split(' · ')[0];
    if (!d) { hint.textContent = LL('先选一个方向：光伏板朝哪边？', 'Choose a direction first: which way should the panels face?'); peek(hint); shake($('#tbOk', root)); return; }
    let problem = '';
    if (Cy.want !== '*' && d !== Cy.want) problem = Cy.lat > 0 ? LL(`${where}在赤道以北，中午的太阳在南边的天空。光伏板要朝南。`, `${where} is north of the equator, so the midday sun is in the southern sky. Face the panels south.`) : LL(`${where}在赤道以南，中午的太阳在北边的天空。光伏板要朝北。`, `${where} is south of the equator, so the midday sun is in the northern sky. Face the panels north.`);
    else if (t < Cy.lo) problem = Cy.want === '*' ? LL('完全放平的板子容易积水、积灰。斜一点点（大约 10°），雨水就能把灰尘冲走。', 'Completely flat panels collect puddles and dust. Tilt them just a little (about 10°) so rain can wash them.') : LL(`太平了！这里的纬度是 ${Math.abs(Cy.lat)}°，好的倾斜角度和纬度差不多。`, `Too flat! The latitude here is ${Math.abs(Cy.lat)}°, and a good tilt is about the same.`);
    else if (t > Cy.hi) problem = Cy.want === '*' ? LL('太陡了！赤道附近太阳几乎在头顶，板子要差不多放平。', 'Too steep! Near the equator the sun is almost overhead, so the panels should lie nearly flat.') : LL(`太陡了！这里的纬度是 ${Math.abs(Cy.lat)}°，好的倾斜角度和纬度差不多。`, `Too steep! The latitude here is ${Math.abs(Cy.lat)}°, and a good tilt is about the same.`);
    if (problem) { mistakes++; sfx.bad(); shake($('#tbOk', root)); hint.textContent = problem; peek(hint); return; }
    lock = true; sfx.good();
    const msg = `${Cy.ok} ${LL(`一年能接住 ${pct()}% 的阳光。`, `It catches ${pct()}% of the sunlight it could over a year.`)}`;
    hint.innerHTML = LL(`<b class="okc">装好了！</b>${msg}`, `<b class="okc">Installed!</b> ${msg}`); peek(hint);
    timer = setTimeout(() => {
      r++; lock = false;
      if (r < CITY.length) { d = null; t = 0; draw(); hint.textContent = LL('下一个城市。先想一想：它在赤道的哪一边？', 'Next city. First think: which side of the equator is it on?'); }
      else done(score(mistakes, 0, 2));
    }, readTime(msg));
  }
  $('#tbOk', root).addEventListener('click', check);
  const onKey = e => {
    if (e.code === 'ArrowUp' || e.code === 'ArrowRight') { e.preventDefault(); setT(t + 5); }
    else if (e.code === 'ArrowDown' || e.code === 'ArrowLeft') { e.preventDefault(); setT(t - 5); }
    else if (e.code === 'Enter') { e.preventDefault(); check(); }
  };
  addEventListener('keydown', onKey);
  hint.textContent = LL('先想一想：这个城市在赤道的哪一边？中午的太阳在哪边的天空？', 'Think first: which side of the equator is this city on? Where is the midday sun?');
  draw();
  return () => { clearTimeout(timer); removeEventListener('keydown', onKey); };
}

// Lesson 4 (supervisor): share out a day's power for a nearby village, on a sunny day and on a dusty one.
const slVillage = (root, done) => planDrill(root, done, {
  res: '电', unit: '份', qty: n => `${n} unit${n === 1 ? '' : 's'} of power`, // i18n-ok: res and unit build the Chinese amounts, qty the English ones
  rounds: [
    { title: LL('晴天', 'A sunny day'), sub: LL('阳光很好，电站给村子分到 12 份电', 'Bright sunshine: the village gets 12 units of power today'), total: 12, step: 1, max: 12,
      tip: LL('先满足白天要用的，再给电池充电，留到晚上用。', 'Cover what is needed in the daytime first, then charge the battery for tonight.'),
      rows: [
        { name: LL('灌溉水泵', 'Irrigation pump'), need: LL('白天给农田抽水：3 份', 'Pumps water to the fields by day: 3 units'), want: 3 },
        { name: LL('学校和诊所（白天）', 'School and clinic (daytime)'), need: LL('电灯、电脑和风扇：3 份', 'Lights, computers and fans: 3 units'), want: 3 },
        { name: LL('给电池充电', 'Charge the battery'), need: LL('留到晚上：路灯和家里的灯 4 份，诊所冰箱 2 份', 'For tonight: street and home lights 4, clinic fridge 2'), want: 6 },
      ],
      done: LL('3 + 3 + 6 = 12。白天的电马上用，多出来的存进电池，晚上村子也亮堂堂。', '3 + 3 + 6 = 12. Daytime power is used straight away and the rest is stored, so the village stays bright at night.') },
    { title: LL('沙尘天', 'A dusty day'), sub: LL('喀新风刮来沙尘，今天只有 9 份电', 'The khamsin wind brings dust: only 9 units today'), total: 9, step: 1, max: 9,
      tip: LL('电不够时，最重要的先满足：诊所冰箱里放着药品。能等的事，明天再做。', 'When power is short, the most important things come first: the clinic fridge keeps medicines cold. Jobs that can wait, wait until tomorrow.'),
      left: LL('剩下的电可以多给晚上的灯。', 'Give the power left over to the evening lights.'),
      rows: [
        { name: LL('诊所冰箱', 'Clinic fridge'), need: LL('药品要一直冷藏：2 份', 'Medicines must stay cold: 2 units'), want: 2 },
        { name: LL('灌溉水泵', 'Irrigation pump'), need: LL('庄稼不能断水：3 份', 'The crops need water: 3 units'), want: 3 },
        { name: LL('村里的木工作坊', 'Village carpentry workshop'), need: LL('今天的活可以明天再做：0 份', "Today's work can wait until tomorrow: 0 units"), want: 0 },
        { name: LL('晚上的灯', 'Evening lights'), need: LL('至少 3 份，能多就多', 'At least 3 units, more if you can'), min: 3 },
      ] },
  ],
  outro: LL('电站主管每天都这样安排：先看天气，再把有限的电先送到最重要的地方。', 'A plant supervisor plans like this every day: check the weather, then send limited power to the most important places first.'),
});

export const courses = [
  { name: LL('巡检清洁', 'Inspect and Clean'), tag: LL('光伏板阵列', 'Solar Field'), run: slInspect,
    rank: LL('运维技术员', 'Maintenance Technician'),
    quiz: { q: LL('在沙漠里清洗光伏板，什么时候最好？', 'When is the best time to clean panels in the desert?'), opts: [LL('中午最热的时候', 'At midday, when it is hottest'), LL('清晨、傍晚或夜里，凉快、发电少的时候', 'Early morning, evening or night, when it is cool and little power is made'), LL('刮沙尘暴的时候', 'During a sandstorm')], a: 1, why: LL('中午又热又晒，人容易中暑，清洗还会耽误发电，冷水泼到滚烫的玻璃上甚至可能让它裂开。凉快的时候清洁最安全。', 'Midday is hot for people, cleaning then wastes the best sunshine, and cold water on hot glass could even crack it. Cleaning when it is cool is safest.') },
    learn: LL('运维技术员每天沿着一排排光伏板巡检。沙尘、裂缝、鸟粪、松掉的电线，都会让板子少发电，有的还很危险。找到问题，记录下来，及时处理。', 'Maintenance technicians inspect the rows of panels every day. Dust, cracks, bird droppings and loose cables all mean less power, and some are dangerous. Find each problem, record it and deal with it quickly.'),
    task: LL('在这一排光伏板里找出 5 个问题。', 'Find 5 problems along this row of panels.'),
    recap: LL('沙尘和鸟粪：清洁；裂开的板子：更换；松掉的电线：断电后修好；挡住阳光的东西：拿走。', 'Dust and droppings: clean them. A cracked panel: replace it. A loose cable: make it safe and fix it. Anything blocking the sun: take it away.') },
  { name: LL('从阳光到电网', 'From Sun to Grid'), tag: LL('维修车间', 'Workshop'), run: slGrid,
    rank: LL('电气技术员', 'Electrical Technician'),
    quiz: { q: LL('修理接线之前，第一步做什么？', 'Before working on any wiring, what do you do first?'), opts: [LL('直接动手，速度快', 'Start straight away to save time'), LL('戴上手套就够了', 'Put on gloves: that is enough'), LL('先断电、上锁，再用仪表确认没电', 'Switch off, lock it, then test that it is dead')], a: 2, why: LL('先断电、上锁、验电，确认安全才能动手。手套只是安全的一部分。', 'Switch off, lock and test before you touch anything. Gloves are only one part of staying safe.') },
    learn: LL('电从光伏板出发，要经过好几站才能到家里：先汇到汇流箱，再进逆变器变成交流电，然后由变压器升高电压，进入变电站和全国电网，最后降压送到每一户。', 'Power leaves the panels and passes several stops before it reaches a home: it gathers in a combiner box, becomes AC in the inverter, has its voltage raised by a transformer, joins the national grid at a substation, and is finally stepped down for each home.'),
    task: LL('把电从光伏板到家里的 6 站排成正确的顺序。', 'Put the 6 stops on the journey from panel to home in the right order.'),
    recap: LL('光伏板（直流电）→ 汇流箱 → 逆变器（变成交流电）→ 变压器（升压）→ 变电站和电网 → 降压送到家。', 'Panels (DC) → combiner box → inverter (to AC) → transformer (voltage up) → substation and grid → stepped down for homes.') },
  { name: LL('朝向和角度', 'Facing the Sun'), tag: LL('测试台', 'Test Bench'), run: slTilt,
    rank: LL('太阳能工程师', 'Solar Engineer'),
    quiz: { q: LL('在埃及，固定的光伏板应该朝哪个方向？', 'In Egypt, which way should fixed solar panels face?'), opts: [LL('朝北', 'North'), LL('朝南', 'South'), LL('朝东', 'East')], a: 1, why: LL('埃及在赤道以北，中午的太阳在南边的天空，所以光伏板朝南。', 'Egypt is north of the equator, so the midday sun is in the southern sky. Panels face south.') },
    learn: LL('光伏板正对着太阳，才能接住最多的阳光。在赤道以北，中午的太阳在南边；在赤道以南，太阳在北边。倾斜的角度大约和当地的纬度差不多：离赤道越远，板子斜得越多。', 'Panels catch the most sunlight when they face the sun. North of the equator the midday sun is in the south; south of the equator it is in the north. A good tilt is about the same as the latitude: the further from the equator, the steeper the panels.'),
    task: LL('给 4 个城市的光伏板选好朝向和倾斜角度。', 'Choose the direction and tilt for solar panels in 4 cities.'),
    recap: LL('北半球朝南，南半球朝北，倾斜角度约等于纬度。赤道附近几乎放平，留一点坡度让雨水冲走灰尘。', 'North of the equator face south, south of it face north, and tilt by about the latitude. Near the equator lie them almost flat, with a slight slope so rain washes the dust away.') },
  { name: LL('村庄用电计划', 'Village Power Plan'), tag: LL('中央控制室', 'Control Room'), run: slVillage,
    rank: LL('电站主管', 'Plant Supervisor'),
    quiz: { q: LL('一天里，光伏板什么时候发电最多？', 'When in the day do solar panels make the most power?'), opts: [LL('清晨', 'Early morning'), LL('中午前后', 'Around midday'), LL('半夜', 'Midnight')], a: 1, why: LL('中午前后太阳最高、阳光最强，发电也最多；半夜没有太阳，就不发电。', 'Around midday the sun is highest and strongest, so the most power is made. At midnight there is no sun and no power.') },
    learn: LL('电站主管要根据天气预报，安排每天的电送到哪里、存多少。白天阳光足，发的电一部分马上用，一部分存进大电池；晚上没有太阳，就用电池里的电。', "A plant supervisor uses the weather forecast to plan where each day's power goes and how much to store. In the sunny daytime some power is used straight away and some is stored in big batteries; at night, with no sun, the batteries take over."),
    task: LL('给附近的村子做两份用电计划：晴天一份，沙尘天一份。', 'Make two power plans for a nearby village: one for a sunny day, one for a dusty day.'),
    recap: LL('先看天气，再分配：最重要的先满足，多余的存起来，晚上再用。', 'Check the weather, then share out: most important first, and store the extra for the night.') },
];
