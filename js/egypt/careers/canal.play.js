// 苏伊士运河引航站 · 运河引航员 / Suez Canal Pilot Station · Canal Pilot: the building, the mentor's look and the four lessons.
// The station follows a pilot's day. Visitors come in through the Entrance Hall and its canal model. Pilots read the
// convoy list in the Pilots' Lounge and pick up their life jackets and radios in the Kit Room, then the pilot boat takes
// them out from the Jetty, where there is also a ladder wall to practise boarding on. Inside, Canal Control watches every
// ship on its big screen, new pilots learn to steer in the Bridge Simulator, the Weather Office keeps an eye on the wind,
// and cadets learn the radio alphabet in the Training Room.
import * as THREE from '../../three.js';
import { soft } from '../../toon.js';
import { box, cyl, sph, sign, glowMat, canvasTex } from '../../builds.js';
import { LL } from '../../i18n.js';
import { H, seeded, artBits } from '../../rooms.js';
import { orderDrill, planDrill, score, shake, peek, readTime, shuffle, $ } from '../../games.js';
import { sfx } from '../../audio.js';

const NAVY = '#2f5d9e', INK = '#1d2a3a', ORANGE = '#ff7a2d', SAND = '#e3cf9c', WATER = '#3f8fb8';

export const layout = {
  size: [44, 34], door: 0, wall: '#f1efe8', outer: 'plain', accent: NAVY,
  rooms: [
    [LL('引航员休息室', "Pilots' Lounge"), -22, 7, -8, 17, 'carpet', '#6b7f9e'], [LL('入口大厅', 'Entrance Hall'), -8, 7, 8, 17, 'stone', '#e6dfcf'], [LL('装备室', 'Kit Room'), 8, 7, 22, 17, 'tile', '#d9e0e6'],
    [LL('模拟驾驶室', 'Bridge Simulator'), -22, -4, -8, 7, 'carpet', '#2b3445'], [LL('运河控制室', 'Canal Control Room'), -8, -4, 8, 7, 'carpet', '#3f5566'],
    [LL('培训教室', 'Training Room'), -22, -17, -8, -4, 'wood', '#c9a77f'], [LL('气象室', 'Weather Office'), -8, -17, 8, -4, 'tile', '#e7ebef'],
    [LL('引航艇码头', 'Pilot Boat Jetty'), 8, -17, 22, 7, 'stone', '#cfc5ae'],
  ],
  walls: [
    [-22, 7, 22, 7, -15, 0, 15],
    [-8, -17, -8, 17, -10.5, 1.5, 12], [8, -17, 8, 17, -10.5, 1.5, 12],
    [-22, -4, 8, -4, -19.5, 5.5],
  ],
  glass: [[-8, 7, 8, 7], [8, -17, 8, 7]],
  props(K) {
    const A = artBits(K), tx = A.text, P = K.P;
    const D = {
      helm: { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: INK, head: 'peak', hat: INK },
      ctl1: { skin: 2, hair: 'none', head: 'tudung', hat: '#5d6d7e', outfit: '#e9eef4', pants: '#2b3445', extra: 'headset' },
      ctl2: { skin: 3, hair: 'short', hairColor: 0, outfit: '#4d8ff0', pants: '#2b3445', extra: 'headset' },
      ctl3: { skin: 1, hair: 'bun', hairColor: 0, outfit: '#e9eef4', pants: '#3a3f4b', extra: 'glasses' },
      cadet1: { skin: 2, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: INK },
      cadet2: { skin: 3, hair: 'none', head: 'tudung', hat: '#ffffff', outfit: '#ffffff', pants: INK },
      met: { skin: 4, hair: 'short', hairColor: 0, outfit: '#5fb3a1', pants: '#3a3f4b' },
      crew: { skin: 4, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b3a55', vest: ORANGE, head: 'cap', hat: NAVY },
      tugman: { skin: 2, hair: 'short', hairColor: 0, outfit: '#c0392b', pants: '#2b3a55', vest: ORANGE, head: 'helmet', hat: '#ffffff' },
      pilot: { skin: 1, hair: 'short', hairColor: '#8a8a8a', outfit: '#ffffff', pants: INK, jacket: NAVY },
    };
    const lampM = glowMat('#fff6d8', 1.1), ledM = glowMat('#7fe0a0', 0.9), redM = glowMat('#ff5a4a', 1.0);
    // a board with a coloured title band, rows of text and an optional warning strip at the foot
    const card = (title, rows, o = {}) => (x, w, h) => {
      const { bg = '#ffffff', band = NAVY, foot, fc = '#c0392b' } = o;
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = band; x.fillRect(0, 0, w, h * 0.2);
      tx(x, title, w * 0.05, h * 0.135, h * 0.095, '#ffffff', 900, 'left', w * 0.9);
      const top = 0.24, bot = foot ? 0.84 : 0.97, gap = (bot - top) / rows.length;
      rows.forEach((r, i) => tx(x, r, w * 0.06, h * (top + gap * (i + 0.66)), h * Math.min(0.075, gap * 0.56), '#2b2f3a', 700, 'left', w * 0.9));
      if (foot) { x.fillStyle = fc; x.fillRect(0, h * 0.86, w, h * 0.14); tx(x, foot, w / 2, h * 0.955, h * 0.08, '#ffffff', 900, 'center', w * 0.92); }
    };
    const label = (x, s, px, py, size, color, rot, maxW) => { x.save(); x.translate(px, py); x.rotate(rot); tx(x, s, 0, 0, size, color, 900, 'center', maxW); x.restore(); };
    function poleSign(x, z, text, bg = NAVY) {
      const g = K.at(x, z);
      P(g, cyl(0.04, 0.04, 1.6, 6), '#3b3f4a', 0, 0.8, 0);
      sign(g, text, 1.6, 0.32, 0, 1.6, 0.03, { bg, fg: '#ffffff' });
      sign(g, text, 1.6, 0.32, 0, 1.6, -0.03, { ry: Math.PI, bg, fg: '#ffffff' });
      K.round(x, z, 0.12);
    }

    // ---------- little models: ships, the pilot boat, a tug, the ladder wall ----------
    function miniShip(g, x, y, z, c, ry = 0, s = 1) {
      // a tiny container ship for the model table, built along its own +x
      const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); g.add(m);
      P(m, box(0.3, 0.04, 0.07), '#1d2a3a', 0, 0.02, 0);
      for (let i = 0; i < 4; i++) P(m, box(0.05, 0.04, 0.06), ['#e8694f', '#4a86e8', '#f2b632', '#2a9d8f'][(i + Math.round(c)) % 4], 0.08 - i * 0.055, 0.06, 0);
      P(m, box(0.04, 0.07, 0.06), '#ffffff', -0.13, 0.075, 0);
      return m;
    }
    function pilotBoat(x, z) {
      // the pilot boat, moored along the quay with its bow towards -z. It is built along its own +x (ry H turns +x to -z).
      const g = K.at(x, z, H), L = 6.2, Wd = 2.3, hw = Wd / 2, fl = 0.45, wx = 2.6;
      P(g, box(L, 0.5, Wd), INK, L / 2, 0.0, 0);
      P(g, box(Wd / Math.SQRT2, 0.5, Wd / Math.SQRT2), INK, L, 0.0, 0, { ry: Math.PI / 4 });
      P(g, box(L + 0.02, 0.3, Wd + 0.02), ORANGE, L / 2, 0.38, 0);
      P(g, box(Wd / Math.SQRT2 + 0.02, 0.3, Wd / Math.SQRT2 + 0.02), ORANGE, L, 0.38, 0, { ry: Math.PI / 4 });
      P(g, box(L, 0.14, Wd + 0.18), '#2b2b2b', L / 2, 0.2, 0);
      P(g, box(L - 0.1, 0.04, Wd - 0.16), '#d9dde2', L / 2, fl + 0.08, 0);
      // the wheelhouse with its windows, PILOT on both sides, the mast with a white light above a red one and the white-and-red flag
      P(g, box(2.0, 1.1, 1.8), '#ffffff', wx, fl + 0.65, 0);
      P(g, box(2.02, 0.38, 1.82), '#253a4f', wx, fl + 0.92, 0);
      P(g, box(2.2, 0.08, 1.95), ORANGE, wx, fl + 1.24, 0);
      for (const s of [-1, 1]) sign(g, LL('引航 PILOT', 'PILOT'), 1.4, 0.28, wx, fl + 0.4, s * 0.91, { ry: s > 0 ? 0 : Math.PI, bg: '#ffffff', fg: NAVY });
      for (const s of [-1, 1]) sign(g, 'PILOT', 1.6, 0.26, 4.6, 0.38, s * (hw + 0.02), { ry: s > 0 ? 0 : Math.PI, bg: ORANGE, fg: '#ffffff' });
      P(g, cyl(0.04, 0.04, 1.0, 8), '#3b3f4a', wx + 0.5, fl + 1.75, 0);
      P(g, sph(0.07, 10, 8), lampM, wx + 0.5, fl + 2.2, 0);
      P(g, sph(0.07, 10, 8), redM, wx + 0.5, fl + 2.0, 0);
      const flagM = soft({ map: canvasTex(96, 64, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w / 2, h); c.fillStyle = '#d0342c'; c.fillRect(w / 2, 0, w / 2, h); }), side: THREE.DoubleSide });
      P(g, new THREE.PlaneGeometry(0.45, 0.3), flagM, wx + 0.28, fl + 1.95, 0.02, { noShadow: true });
      // a rail round the bow for stepping across, a life ring, a rescue ladder over the back
      for (const s of [-1, 1]) { P(g, cyl(0.03, 0.03, 0.6, 6), '#d9dde2', 5.2, fl + 0.38, s * 0.7); P(g, cyl(0.03, 0.03, 0.6, 6), '#d9dde2', 6.1, fl + 0.38, s * 0.35); }
      P(g, box(0.9, 0.04, 0.04), '#d9dde2', 5.65, fl + 0.68, 0.55, { ry: -0.38 }); P(g, box(0.9, 0.04, 0.04), '#d9dde2', 5.65, fl + 0.68, -0.55, { ry: 0.38 });
      P(g, new THREE.TorusGeometry(0.18, 0.05, 8, 18), ORANGE, wx - 1.02, fl + 0.7, 0, { ry: H });
      for (const s of [-1, 1]) P(g, box(0.05, 0.9, 0.05), '#b9c0c8', -0.06, fl - 0.15, s * 0.2);
      for (let i = 0; i < 3; i++) P(g, box(0.05, 0.04, 0.4), '#b9c0c8', -0.06, fl - 0.5 + i * 0.25, 0);
      return g;
    }
    function tug(x, z) {
      // a harbour tug: a short, wide red hull, a thick black bumper round the front, a tall wheelhouse and a winch at the back
      const g = K.at(x, z, H), L = 4.6, Wd = 2.2, hw = Wd / 2;
      P(g, box(L, 0.6, Wd), '#c0392b', L / 2, 0.05, 0);
      P(g, cyl(hw, hw, 0.6, 20), '#c0392b', L, 0.05, 0);
      P(g, cyl(hw + 0.14, hw + 0.14, 0.3, 20), '#2b2b2b', L, 0.28, 0);
      P(g, box(L, 0.16, Wd + 0.16), '#2b2b2b', L / 2, 0.3, 0);
      P(g, box(L - 0.1, 0.04, Wd - 0.2), '#8a8f99', L / 2, 0.37, 0);
      P(g, cyl(hw - 0.08, hw - 0.08, 0.04, 20), '#8a8f99', L, 0.37, 0);
      P(g, box(1.5, 1.3, 1.5), '#ffffff', L * 0.62, 1.02, 0);
      P(g, box(1.52, 0.4, 1.52), '#253a4f', L * 0.62, 1.38, 0);
      P(g, box(1.7, 0.08, 1.7), '#c0392b', L * 0.62, 1.7, 0);
      P(g, cyl(0.2, 0.22, 0.7, 12), '#2b2b2b', L * 0.38, 1.0, 0); P(g, cyl(0.225, 0.225, 0.14, 12), '#c0392b', L * 0.38, 1.2, 0);
      P(g, cyl(0.22, 0.22, 0.6, 12), '#3b3f4a', 0.7, 0.6, 0, { rx: H });
      P(g, new THREE.TorusGeometry(0.22, 0.06, 8, 18), '#e9dcae', 1.4, 0.42, 0, { rx: H });
      for (const s of [-1, 1]) sign(g, LL('拖船 TUG', 'TUG'), 1.0, 0.24, L * 0.62, 0.72, s * 0.77, { ry: s > 0 ? 0 : Math.PI, bg: '#ffffff', fg: '#c0392b' });
      return g;
    }

    // ---------- the Entrance Hall: the canal model, an anchor, the ship's bell, why the canal matters ----------
    K.board(0, 2.75, 16.8, { ry: Math.PI, w: 5.6, h: 0.6, text: LL('苏伊士运河引航站 · 欢迎光临', 'Suez Canal Pilot Station · Welcome'), bg: NAVY, fg: '#ffffff' });
    {
      // the canal model: north (Port Said) on the left, south (Suez) on the right, with its lakes, a second channel and little ships
      const W = 5.2, Dp = 1.5, topM = soft({ roughness: 0.8, map: canvasTex(624, 180, (x, w, h) => {
        x.fillStyle = SAND; x.fillRect(0, 0, w, h);
        x.fillStyle = WATER; x.fillRect(0, 0, w * 0.07, h); x.fillRect(w * 0.95, 0, w * 0.05, h);
        const cy = h * 0.55;
        x.strokeStyle = WATER; x.lineCap = 'round'; x.lineWidth = h * 0.05;
        x.beginPath(); x.moveTo(w * 0.06, cy); x.bezierCurveTo(w * 0.3, cy - h * 0.04, w * 0.5, cy + h * 0.05, w * 0.96, cy + h * 0.02); x.stroke();
        x.lineWidth = h * 0.03; x.beginPath(); x.moveTo(w * 0.2, cy - h * 0.02); x.quadraticCurveTo(w * 0.28, cy - h * 0.16, w * 0.36, cy - h * 0.01); x.stroke();
        x.fillStyle = WATER;
        x.beginPath(); x.ellipse(w * 0.42, cy, w * 0.035, h * 0.1, 0, 0, 7); x.fill();
        x.beginPath(); x.ellipse(w * 0.62, cy + h * 0.02, w * 0.08, h * 0.17, 0.1, 0, 7); x.fill();
        x.beginPath(); x.ellipse(w * 0.75, cy + h * 0.03, w * 0.035, h * 0.08, 0, 0, 7); x.fill();
        x.fillStyle = '#e0393e';
        for (const [u, v] of [[0.08, 0.5], [0.44, 0.42], [0.935, 0.6]]) { x.beginPath(); x.arc(w * u, h * v, h * 0.025, 0, 7); x.fill(); }
        tx(x, LL('苏伊士运河 · 约 190 公里 · 没有船闸', 'Suez Canal · about 190 km · no locks'), w * 0.5, h * 0.13, h * 0.09, INK, 900, 'center', w * 0.7);
        tx(x, LL('塞得港', 'Port Said'), w * 0.09, h * 0.86, h * 0.085, '#5a4a32', 900, 'left', w * 0.2);
        tx(x, LL('伊斯梅利亚', 'Ismailia'), w * 0.44, h * 0.32, h * 0.075, '#5a4a32', 900, 'center', w * 0.2);
        tx(x, LL('大苦湖', 'Great Bitter Lake'), w * 0.62, h * 0.9, h * 0.07, '#5a4a32', 900, 'center', w * 0.24);
        tx(x, LL('苏伊士', 'Suez'), w * 0.93, h * 0.86, h * 0.085, '#5a4a32', 900, 'right', w * 0.16);
        label(x, LL('地中海', 'Mediterranean'), w * 0.035, h * 0.5, h * 0.07, '#ffffff', -H, h * 0.9);
        label(x, LL('红海', 'Red Sea'), w * 0.975, h * 0.5, h * 0.07, '#ffffff', H, h * 0.9);
      }) });
      K.table(0, 10.4, { w: W, d: Dp, color: '#7a5a3c', leg: '#5d4a3a', items: (g, h) => {
        P(g, new THREE.PlaneGeometry(W - 0.06, Dp - 0.06), topM, 0, h + 0.035, 0, { rx: -H, noShadow: true });
        for (const [u, v, ry, c] of [[0.17, 0.54, 0, 0], [0.24, 0.53, 0, 1], [0.28, 0.42, 0.3, 2], [0.56, 0.57, Math.PI, 3], [0.66, 0.6, Math.PI, 1], [0.85, 0.57, Math.PI, 2]]) miniShip(g, (u - 0.5) * W, h + 0.04, (v - 0.5) * Dp, c, ry, 0.8);
      } });
      K.posts(-2.9, 11.6, 2.9, 11.6, NAVY);
    }
    {
      // a big old anchor on a plinth
      const g = K.at(-5.4, 9.4), m = '#3b3f4a';
      P(g, box(1.2, 0.3, 0.8), '#c9b08a', 0, 0.15, 0);
      P(g, cyl(0.06, 0.06, 1.5, 10), m, 0, 1.05, 0);
      P(g, new THREE.TorusGeometry(0.14, 0.035, 8, 16), m, 0, 1.92, 0);
      P(g, box(0.9, 0.07, 0.07), m, 0, 1.6, 0);
      P(g, new THREE.TorusGeometry(0.42, 0.05, 8, 24, Math.PI), m, 0, 0.72, 0, { rz: Math.PI });
      for (const s of [-1, 1]) P(g, new THREE.ConeGeometry(0.1, 0.24, 4), m, s * 0.42, 0.78, 0, { rz: s * 0.5 });
      sign(g, LL('船锚', 'Anchor'), 0.8, 0.18, 0, 0.15, 0.41, { bg: '#fbfaf3', fg: INK });
      K.solid(-5.4, 9.4, 1.2, 0.8);
    }
    {
      // the ship's bell, hanging in a wooden frame
      const g = K.at(5.4, 9.4), wood = '#8a6a4a';
      for (const s of [-1, 1]) P(g, box(0.1, 1.7, 0.1), wood, s * 0.4, 0.85, 0);
      P(g, box(0.96, 0.1, 0.14), wood, 0, 1.72, 0);
      P(g, cyl(0.11, 0.2, 0.3, 16), '#c9a03f', 0, 1.45, 0);
      P(g, sph(0.04, 8, 6), '#8a6a2a', 0, 1.28, 0);
      P(g, cyl(0.012, 0.012, 0.4, 5), '#e9dcae', 0.05, 1.12, 0);
      P(g, box(1.0, 0.1, 0.5), wood, 0, 0.05, 0);
      sign(g, LL('船钟', "Ship's Bell"), 0.8, 0.18, 0, 0.55, 0.06, { bg: '#fbfaf3', fg: INK });
      K.solid(5.4, 9.4, 1.0, 0.5);
    }
    K.board(-7.84, 1.8, 15.2, { ry: H, w: 2.6, h: 1.8, draw: (x, w, h) => {
      // why a canal? Europe to Asia the long way round Africa, or the shortcut through Egypt
      x.fillStyle = '#2f8fb3'; x.fillRect(0, 0, w, h);
      x.fillStyle = SAND;
      x.beginPath(); x.moveTo(0, h * 0.12); x.lineTo(w * 0.5, h * 0.12); x.lineTo(w * 0.46, h * 0.3); x.lineTo(w * 0.3, h * 0.32); x.lineTo(w * 0.16, h * 0.26); x.lineTo(0, h * 0.3); x.fill();
      x.beginPath(); x.moveTo(w * 0.06, h * 0.4); x.lineTo(w * 0.46, h * 0.38); x.lineTo(w * 0.52, h * 0.46); x.lineTo(w * 0.62, h * 0.62); x.lineTo(w * 0.5, h * 0.78); x.lineTo(w * 0.36, h * 0.97); x.lineTo(w * 0.28, h * 0.97); x.lineTo(w * 0.2, h * 0.7); x.lineTo(w * 0.04, h * 0.56); x.fill();
      x.beginPath(); x.moveTo(w * 0.53, h * 0.12); x.lineTo(w, h * 0.12); x.lineTo(w, h * 0.62); x.lineTo(w * 0.86, h * 0.66); x.lineTo(w * 0.76, h * 0.52); x.lineTo(w * 0.64, h * 0.54); x.lineTo(w * 0.53, h * 0.36); x.fill();
      x.lineWidth = 4; x.setLineDash([8, 6]); x.strokeStyle = '#ff9a3c';
      x.beginPath(); x.moveTo(w * 0.1, h * 0.35); x.lineTo(w * 0.02, h * 0.5); x.bezierCurveTo(w * 0.1, h * 0.92, w * 0.22, h * 1.04, w * 0.42, h * 0.99); x.bezierCurveTo(w * 0.6, h * 0.92, w * 0.7, h * 0.8, w * 0.84, h * 0.74); x.stroke();
      x.setLineDash([]); x.strokeStyle = '#3fd27a'; x.lineWidth = 5;
      x.beginPath(); x.moveTo(w * 0.1, h * 0.35); x.lineTo(w * 0.495, h * 0.35); x.lineTo(w * 0.56, h * 0.5); x.lineTo(w * 0.66, h * 0.6); x.lineTo(w * 0.84, h * 0.74); x.stroke();
      x.fillStyle = '#e0393e'; x.beginPath(); x.arc(w * 0.495, h * 0.36, 6, 0, 7); x.fill();
      x.fillStyle = 'rgba(15,42,58,0.85)'; x.fillRect(0, 0, w, h * 0.12);
      tx(x, LL('一条近路', 'A Shortcut'), w / 2, h * 0.088, h * 0.07, '#ffffff', 900, 'center', w * 0.9);
      tx(x, LL('欧洲', 'Europe'), w * 0.24, h * 0.235, h * 0.06, '#7a5a3c', 900, 'center', w * 0.3);
      tx(x, LL('非洲', 'Africa'), w * 0.3, h * 0.62, h * 0.07, '#7a5a3c', 900, 'center', w * 0.3);
      tx(x, LL('亚洲', 'Asia'), w * 0.8, h * 0.32, h * 0.07, '#7a5a3c', 900, 'center', w * 0.3);
      tx(x, LL('苏伊士运河', 'Suez Canal'), w * 0.52, h * 0.3, h * 0.045, '#ffffff', 800, 'left', w * 0.3);
      x.fillStyle = 'rgba(15,42,58,0.7)'; x.fillRect(w * 0.58, h * 0.8, w * 0.42, h * 0.2);
      tx(x, LL('— 穿过运河：近', '— Through the canal: short'), w * 0.6, h * 0.87, h * 0.045, '#7ff0a8', 800, 'left', w * 0.39);
      tx(x, LL('--- 绕过非洲：远', '--- Round Africa: long'), w * 0.6, h * 0.95, h * 0.045, '#ffc08a', 800, 'left', w * 0.39);
    } });
    K.board(7.84, 1.75, 15.2, { ry: -H, w: 2.6, h: 1.6, draw: (x, w, h) => {
      // how big is a giant container ship? About 400 m: almost four football pitches
      x.fillStyle = '#eef5f8'; x.fillRect(0, 0, w, h);
      x.fillStyle = NAVY; x.fillRect(0, 0, w, h * 0.18);
      tx(x, LL('巨型集装箱船有多大？', 'How big is a giant ship?'), w * 0.05, h * 0.125, h * 0.085, '#ffffff', 900, 'left', w * 0.9);
      const sx = w * 0.06, sw = w * 0.88, hy = h * 0.5;
      x.fillStyle = WATER; x.fillRect(0, hy + h * 0.06, w, h * 0.04);
      const cols = ['#e8694f', '#4a86e8', '#f2b632', '#2a9d8f', '#9b6fe0'];
      for (let i = 0; i < 18; i++) for (let j = 0; j < 2 + (i % 3 === 1 ? 1 : 0); j++) { x.fillStyle = cols[(i * 3 + j) % 5]; x.fillRect(sx + w * 0.03 + i * w * 0.042, hy - h * 0.06 - j * h * 0.06, w * 0.038, h * 0.055); }
      x.fillStyle = '#ffffff'; x.fillRect(sx + sw * 0.86, hy - h * 0.2, w * 0.05, h * 0.2);
      x.fillStyle = INK; x.beginPath(); x.moveTo(sx, hy); x.lineTo(sx + sw, hy); x.lineTo(sx + sw - w * 0.03, hy + h * 0.08); x.lineTo(sx + w * 0.015, hy + h * 0.08); x.fill();
      tx(x, LL('约 400 米长', 'About 400 m long'), w / 2, h * 0.69, h * 0.07, INK, 900, 'center', w * 0.9);
      for (let i = 0; i < 4; i++) {
        const px = sx + i * sw / 4 + 3, pw = sw / 4 - 6, py = h * 0.74, ph = h * 0.12;
        x.fillStyle = '#5aac5f'; x.fillRect(px, py, pw, ph);
        x.strokeStyle = '#ffffff'; x.lineWidth = 1.5; x.strokeRect(px + 2, py + 2, pw - 4, ph - 4);
        x.beginPath(); x.moveTo(px + pw / 2, py + 2); x.lineTo(px + pw / 2, py + ph - 2); x.stroke();
      }
      tx(x, LL('差不多有 4 个足球场那么长', 'Almost as long as 4 football pitches'), w / 2, h * 0.95, h * 0.06, '#2f7a3a', 800, 'center', w * 0.9);
    } });
    K.plant(7.2, 7.9); K.plant(-7.3, 7.9);
    K.bench(-4.4, 15.9, { w: 2.4, color: '#a87d55' });
    K.bench(4.4, 15.9, { w: 2.4, color: '#a87d55' });

    // ---------- the Pilots' Lounge: today's convoys, the pilot roster, sofas, tea and lockers ----------
    K.board(-19.2, 1.75, 7.16, { w: 3.0, h: 1.8, draw: (x, w, h) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
      x.fillStyle = NAVY; x.fillRect(0, 0, w, h * 0.18);
      tx(x, LL('今天的船队', "Today's Convoys"), w * 0.05, h * 0.125, h * 0.09, '#ffffff', 900, 'left', w * 0.9);
      [[LL('北行 · 从苏伊士出发', 'Northbound · from Suez'), '06:00', LL('12 艘船', '12 ships'), '#2f9e5b'], [LL('南行 · 从塞得港出发', 'Southbound · from Port Said'), '04:00', LL('14 艘船', '14 ships'), ORANGE]].forEach(([s, t, n, c], i) => {
        const y = h * (0.34 + i * 0.22);
        x.fillStyle = c; x.fillRect(w * 0.05, y - h * 0.07, w * 0.02, h * 0.12);
        tx(x, s, w * 0.1, y, h * 0.07, '#2b2f3a', 800, 'left', w * 0.5);
        tx(x, t, w * 0.66, y, h * 0.07, '#2b2f3a', 800, 'left', w * 0.14);
        tx(x, n, w * 0.95, y, h * 0.07, '#2b2f3a', 800, 'right', w * 0.15);
      });
      x.fillStyle = '#f2b632'; x.fillRect(0, h * 0.8, w, h * 0.2);
      tx(x, LL('天气：晴 · 下午有大风警报', 'Weather: sunny · strong wind this afternoon'), w / 2, h * 0.92, h * 0.07, INK, 900, 'center', w * 0.92);
    } });
    K.board(-11.2, 1.75, 7.16, { w: 2.6, h: 1.6, draw: card(LL('今天的引航员排班', "Today's Pilot Roster"), [
      LL('阿德尔船长 · 超大油轮', 'Captain Adel · giant tanker'), LL('萨路基船长 · 集装箱船', 'Captain Saluki · container ship'),
      LL('齐亚德 · 跟着阿德尔船长学习', 'Ziad · learning with Captain Adel'), LL('待命：2 位引航员', 'On standby: 2 pilots'),
    ]) });
    K.sofa(-18.6, 16.25, { w: 2.8, ry: Math.PI, color: '#7a8fb5' });
    K.sofa(-21.35, 12.9, { w: 2.4, ry: H, color: '#7a8fb5' });
    K.table(-18.6, 14.4, { w: 1.4, d: 0.7, h: 0.45, color: '#a87d55', leg: '#5d4a3a', items: (g, h) => {
      for (const [px, pz] of [[-0.4, 0.1], [0.1, -0.15], [0.45, 0.12]]) { P(g, cyl(0.04, 0.035, 0.07, 10), '#ffffff', px, h + 0.065, pz); P(g, cyl(0.032, 0.032, 0.01, 10), '#a0522d', px, h + 0.1, pz); }
      P(g, cyl(0.16, 0.16, 0.02, 14), '#c9a03f', -0.05, h + 0.04, 0.12);
      for (let i = 0; i < 5; i++) P(g, sph(0.025, 6, 4), '#6b3a1e', -0.1 + (i % 3) * 0.05, h + 0.06, 0.08 + Math.floor(i / 3) * 0.06, { s: [1.4, 1, 1] });
    } });
    A.stander(-20.0, 14.6, 2.0, D.pilot, { arms: 0.3, nod: 0.1 });
    {
      // the tea corner: a kettle, glasses of tea and a tray of dates
      const g = K.counter(-8.75, 15.3, { w: 2.6, d: 0.7, h: 0.95, ry: -H, color: '#c9b08a', top: '#f4f1ea' }), t = 1.02;
      P(g, cyl(0.1, 0.12, 0.22, 12), '#d9dde2', -0.8, t + 0.11, 0); P(g, cyl(0.02, 0.02, 0.1, 6), '#3b3f4a', -0.8, t + 0.26, 0);
      for (let i = 0; i < 5; i++) { P(g, cyl(0.035, 0.03, 0.09, 10), '#f4e7c8', -0.3 + i * 0.13, t + 0.045, 0.1); P(g, cyl(0.03, 0.03, 0.06, 10), '#a0522d', -0.3 + i * 0.13, t + 0.04, 0.1); }
      P(g, box(0.4, 0.02, 0.26), '#c9a03f', 0.75, t + 0.01, 0);
      for (let i = 0; i < 6; i++) P(g, sph(0.03, 6, 4), '#6b3a1e', 0.62 + (i % 3) * 0.12, t + 0.04, -0.06 + Math.floor(i / 3) * 0.12, { s: [1.4, 1, 1] });
    }
    K.board(-8.16, 2.0, 15.3, { ry: -H, w: 1.6, h: 0.32, text: LL('喝茶角', 'Tea Corner'), bg: '#a0522d', fg: '#ffffff' });
    {
      const g = K.cabinet(-21.65, 9.4, { ry: H, w: 2.8, h: 1.9, d: 0.5, color: '#8fa6bf' });
      for (let i = 0; i < 4; i++) { P(g, box(0.02, 1.8, 0.02), '#6b7f9e', -1.4 + i * 0.7, 0.95, 0.26); P(g, box(0.3, 0.1, 0.01), '#ffffff', -1.05 + i * 0.7, 1.55, 0.26); }
    }
    K.board(-21.86, 2.25, 9.4, { ry: H, w: 2.4, h: 0.36, text: LL('引航员储物柜', "Pilots' Lockers"), bg: NAVY, fg: '#ffffff' });
    K.painting(-18.6, 2.15, 16.86, { ry: Math.PI, w: 1.6, h: 0.9, art: 'boat', label: false });
    K.plant(-8.8, 7.9);

    // ---------- the Kit Room: life jackets, helmets, radios charging, pilot bags, the kit check ----------
    A.costumes(18.8, 16.25, 3.4, [ORANGE, '#f2b632', ORANGE, '#f2b632', ORANGE]);
    A.costumes(12.6, 16.25, 3.0, ['#f2b632', ORANGE, '#f2b632', ORANGE]);
    K.board(15.7, 2.6, 16.84, { ry: Math.PI, w: 3.4, h: 0.36, text: LL('救生衣 · 上艇一定要穿', 'Life Jackets · Always Worn on the Boat'), bg: ORANGE, fg: '#ffffff' });
    {
      const g = K.shelf(21.5, 12.4, { ry: -H, w: 3.0, fill: 'boxes' });
      for (let i = 0; i < 4; i++) { P(g, new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#ffffff', -1.0 + i * 0.66, 2.1, 0); P(g, cyl(0.2, 0.2, 0.02, 14), '#e9eef0', -1.0 + i * 0.66, 2.1, 0); }
    }
    K.board(21.86, 2.75, 12.4, { ry: -H, w: 2.2, h: 0.3, text: LL('安全帽 · 手电筒', 'Helmets · Torches'), bg: INK, fg: '#ffffff' });
    K.table(9.6, 15.9, { w: 1.8, d: 0.8, color: '#e9eef0', items: (g, h) => {
      // radios in their chargers, each with a green light
      P(g, box(1.5, 0.08, 0.3), '#3b3f4a', 0, h + 0.04, -0.15);
      for (let i = 0; i < 5; i++) {
        const px = -0.6 + i * 0.3;
        P(g, box(0.09, 0.24, 0.06), '#2b2f3a', px, h + 0.2, -0.15); P(g, cyl(0.01, 0.01, 0.14, 5), '#2b2f3a', px + 0.025, h + 0.39, -0.15);
        P(g, box(0.04, 0.02, 0.01), ledM, px, h + 0.06, 0.005);
      }
      P(g, box(0.28, 0.2, 0.2), INK, 0.5, h + 0.1, 0.2); P(g, box(0.22, 0.02, 0.21), '#f2b632', 0.5, h + 0.16, 0.2);
    } });
    K.board(9.6, 2.0, 16.84, { ry: Math.PI, w: 1.8, h: 0.32, text: LL('对讲机充电', 'Radios Charging'), bg: '#2f9e5b', fg: '#ffffff' });
    {
      // pilot bags packed and ready on a bench
      const g = K.bench(15.6, 12.4, { w: 2.6, color: '#a87d55' });
      for (const [px, c] of [[-0.85, INK], [-0.2, NAVY], [0.5, INK]]) { P(g, box(0.45, 0.3, 0.26), c, px, 0.64, 0); P(g, box(0.47, 0.04, 0.28), '#f2b632', px, 0.7, 0); P(g, box(0.2, 0.04, 0.04), '#3b3f4a', px, 0.82, 0); }
    }
    K.board(11.0, 1.75, 7.16, { w: 2.6, h: 1.6, draw: card(LL('引航员装备检查', 'Pilot Kit Check'), [
      LL('✓ 救生衣', '✓ Life jacket'), LL('✓ 对讲机，电充满了', '✓ Radio, fully charged'), LL('✓ 手电筒', '✓ Torch'),
      LL('✓ 显示船位的小电脑', '✓ Small computer that shows where the ship is'), LL('✓ 工作证', '✓ ID card'),
    ]) });
    K.board(18.6, 1.75, 7.16, { w: 2.6, h: 1.6, draw: card(LL('爬引航梯 · 安全守则', 'Pilot Ladder · Safety Rules'), [
      LL('包用绳子吊上去', 'Send your bag up on a rope'), LL('等引航艇升到浪头', 'Wait for the boat to rise on a wave'),
      LL('双手抓紧两边的绳子', 'Hold the side ropes with both hands'), LL('往上看，别往下看', 'Look up, not down'),
    ], { band: ORANGE, foot: LL('救生衣一定要穿好！', 'Life jacket on, always!') }) });
    A.crate(21.2, 8.4, 1.0, 0.7, 0.8, 0, LL('雨衣', 'Raincoats'));

    // ---------- the Bridge Simulator: the canal on a wide screen, a ship's console, a wheel and an instructor's desk ----------
    K.board(-13.2, 1.85, -3.84, { w: 9.0, h: 2.4, glow: 0.55, frame: INK, draw: (x, w, h) => {
      const sky = x.createLinearGradient(0, 0, 0, h * 0.42); sky.addColorStop(0, '#7fbfe6'); sky.addColorStop(1, '#e8f3f6');
      x.fillStyle = sky; x.fillRect(0, 0, w, h * 0.42);
      x.fillStyle = SAND; x.fillRect(0, h * 0.42, w, h * 0.58);
      x.fillStyle = '#d6bf8a';
      for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(w * (0.08 + i * 0.17), h * 0.425, w * 0.1, h * 0.035, 0, Math.PI, 0); x.fill(); }
      x.fillStyle = '#c9b27a'; x.beginPath(); x.moveTo(w * 0.12, h); x.lineTo(w * 0.48, h * 0.42); x.lineTo(w * 0.52, h * 0.42); x.lineTo(w * 0.88, h); x.fill();
      const wg = x.createLinearGradient(0, h * 0.42, 0, h); wg.addColorStop(0, '#6fb3d0'); wg.addColorStop(1, '#2f7fa8');
      x.fillStyle = wg; x.beginPath(); x.moveTo(w * 0.16, h); x.lineTo(w * 0.485, h * 0.42); x.lineTo(w * 0.515, h * 0.42); x.lineTo(w * 0.84, h); x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 2;
      const r = seeded(17);
      for (let i = 0; i < 26; i++) { const t = r(), py = h * (0.45 + t * 0.5), half = w * (0.015 + t * 0.3), px = w * 0.5 + (r() - 0.5) * 1.6 * half; x.beginPath(); x.moveTo(px - 6 - t * 14, py); x.lineTo(px + 6 + t * 14, py); x.stroke(); }
      // the ship in front of us in the convoy
      x.fillStyle = '#2b3445'; x.fillRect(w * 0.488, h * 0.44, w * 0.024, h * 0.03);
      ['#e8694f', '#4a86e8', '#f2b632'].forEach((c, k) => { x.fillStyle = c; x.fillRect(w * (0.489 + k * 0.0075), h * 0.413, w * 0.007, h * 0.028); });
      x.fillStyle = '#ffffff'; x.fillRect(w * 0.496, h * 0.385, w * 0.008, h * 0.03);
      // palms on the left bank, a kilometre post on the right
      const palm = (px, py, s) => {
        x.strokeStyle = '#7a5a3c'; x.lineWidth = 4 * s; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 6 * s, py - 24 * s, px + 4 * s, py - 46 * s); x.stroke();
        x.strokeStyle = '#3f8f4a'; x.lineWidth = 4 * s;
        for (const a of [-2.6, -2.0, -1.2, -0.6, 0]) { x.beginPath(); x.moveTo(px + 4 * s, py - 46 * s); x.quadraticCurveTo(px + 4 * s + Math.cos(a) * 16 * s, py - 46 * s + Math.sin(a) * 16 * s - 6 * s, px + 4 * s + Math.cos(a) * 26 * s, py - 46 * s + Math.sin(a) * 10 * s + 10 * s); x.stroke(); }
      };
      palm(w * 0.06, h * 0.66, 1.4); palm(w * 0.17, h * 0.54, 0.9); palm(w * 0.29, h * 0.47, 0.5);
      x.fillStyle = '#3b3f4a'; x.fillRect(w * 0.7, h * 0.49, 3, h * 0.08);
      x.fillStyle = '#ffffff'; x.fillRect(w * 0.688, h * 0.44, w * 0.028, h * 0.055);
      tx(x, '150', w * 0.702, h * 0.482, h * 0.038, INK, 900, 'center', w * 0.026);
      // our own bow at the bottom of the screen, with a mast at the tip
      x.fillStyle = '#7a2e2a'; x.beginPath(); x.moveTo(w * 0.3, h); x.lineTo(w * 0.5, h * 0.74); x.lineTo(w * 0.7, h); x.fill();
      x.fillStyle = '#9a3a32'; x.beginPath(); x.moveTo(w * 0.35, h); x.lineTo(w * 0.5, h * 0.8); x.lineTo(w * 0.65, h); x.fill();
      x.fillStyle = '#f2f2f2'; x.fillRect(w * 0.498, h * 0.62, 4, h * 0.13);
      x.fillStyle = 'rgba(10,25,40,0.6)'; x.fillRect(w * 0.015, h * 0.04, w * 0.2, h * 0.12); x.fillRect(w * 0.785, h * 0.04, w * 0.2, h * 0.12);
      tx(x, LL('模拟练习 · 北行', 'Simulator · northbound'), w * 0.115, h * 0.12, h * 0.06, '#9fe0ff', 800, 'center', w * 0.19);
      tx(x, LL('速度 8 节', 'Speed: 8 knots'), w * 0.885, h * 0.12, h * 0.06, '#9fe0ff', 800, 'center', w * 0.19);
    } });
    {
      // the ship's console: a sloping desk with the radar, the electronic chart and the steering screens
      const g = K.at(-13.2, -1.75);
      P(g, box(4.4, 0.9, 0.7), '#2b2f3a', 0, 0.45, 0);
      P(g, box(4.4, 0.06, 0.56), '#3b4250', 0, 0.94, 0.02, { rx: 0.35 });
      const radarT = canvasTex(160, 160, (x, w, h) => {
        x.fillStyle = '#0d1b24'; x.fillRect(0, 0, w, h);
        x.fillStyle = '#0f3a2a'; x.beginPath(); x.arc(w / 2, h / 2, w * 0.46, 0, 7); x.fill();
        x.strokeStyle = '#3fd27a'; x.lineWidth = 1.5;
        for (const rr of [0.15, 0.3, 0.45]) { x.beginPath(); x.arc(w / 2, h / 2, w * rr, 0, 7); x.stroke(); }
        x.fillStyle = 'rgba(63,210,122,0.35)'; x.beginPath(); x.moveTo(w / 2, h / 2); x.arc(w / 2, h / 2, w * 0.46, -1.9, -1.3); x.fill();
        x.fillStyle = '#c9f7a0'; for (const [u, v] of [[0.5, 0.2], [0.5, 0.34], [0.5, 0.78], [0.35, 0.5], [0.66, 0.46]]) { x.beginPath(); x.arc(w * u, h * v, 3, 0, 7); x.fill(); }
      }), radarM = soft({ map: radarT, emissive: '#ffffff', emissiveMap: radarT, emissiveIntensity: 0.6 });
      P(g, new THREE.CircleGeometry(0.24, 28), radarM, -1.5, 0.985, 0.04, { rx: -H + 0.35, noShadow: true });
      K.screen(g, 'route', 0.9, 0.5, -0.4, 1.32, -0.2, { rx: -0.2 });
      K.screen(g, 'map', 0.9, 0.5, 0.65, 1.32, -0.2, { rx: -0.2 });
      for (let i = 0; i < 6; i++) P(g, box(0.07, 0.03, 0.07), ['#e8694f', '#3fd27a', '#f2b632'][i % 3], 1.35 + (i % 3) * 0.14, 0.99, -0.05 + Math.floor(i / 3) * 0.14, { rx: 0.35 });
      K.solid(-13.2, -1.75, 4.4, 0.7);
    }
    {
      // the wheel on its stand, with a helmsman ready
      const g = K.at(-14.4, -0.85);
      P(g, box(0.32, 0.95, 0.3), '#3b4250', 0, 0.475, 0);
      P(g, new THREE.TorusGeometry(0.28, 0.03, 8, 24), '#8a5a2b', 0, 1.15, 0.2);
      for (let k = 0; k < 4; k++) P(g, box(0.62, 0.03, 0.03), '#8a5a2b', 0, 1.15, 0.2, { rz: k * Math.PI / 4 });
      P(g, cyl(0.05, 0.05, 0.12, 10), '#c9a03f', 0, 1.15, 0.2, { rx: H });
      K.round(-14.4, -0.85, 0.25);
    }
    A.stander(-14.4, -0.2, Math.PI, D.helm, { arms: 0.6, nod: -0.05 });
    {
      // the engine telegraph: a round dial and a lever for the speed orders
      const g = K.at(-11.4, -0.85);
      P(g, cyl(0.12, 0.16, 0.85, 12), '#c9ced6', 0, 0.425, 0);
      P(g, cyl(0.2, 0.2, 0.1, 18), '#c9ced6', 0, 1.0, 0, { rx: H });
      P(g, cyl(0.17, 0.17, 0.02, 18), '#fbfaf3', 0, 1.0, 0.06, { rx: H });
      P(g, box(0.03, 0.2, 0.03), '#c0392b', 0.05, 1.05, 0.08, { rz: -0.5 });
      K.round(-11.4, -0.85, 0.2);
    }
    A.worker(-19.4, 4.2, 0, [[0.45, null]], { w: 1.9, pc: 'route', two: 'cctv' });
    K.board(-21.84, 1.75, -0.6, { ry: H, w: 2.6, h: 1.5, draw: card(LL('今天的模拟练习', "Today's Practice"), [
      LL('① 大风里过弯道', '① Taking a bend in strong wind'), LL('② 大雾里慢慢开', '② Going slowly in thick fog'), LL('③ 晚上跟着灯标走', '③ Following the lights at night'),
    ], { band: INK }) });
    K.plant(-21.3, 6.3);

    // ---------- the Canal Control Room: the traffic wall, the controllers' desks and the radio desk ----------
    K.board(-2.0, 1.85, -3.84, { w: 10.2, h: 2.4, glow: 0.45, frame: INK, draw: (x, w, h) => {
      x.fillStyle = '#0f2233'; x.fillRect(0, 0, w, h);
      tx(x, LL('运河交通图 · 全长约 190 公里', 'Canal Traffic · about 190 km long'), w * 0.015, h * 0.12, h * 0.08, '#ffffff', 900, 'left', w * 0.5);
      tx(x, LL('北 ←', 'North ←'), w * 0.985, h * 0.12, h * 0.065, '#9fe0ff', 800, 'right', w * 0.2);
      const cy = h * 0.5, x0 = w * 0.06, x1 = w * 0.94;
      x.fillStyle = '#1f5f8a'; x.fillRect(0, h * 0.2, x0, h * 0.6); x.fillRect(x1, h * 0.2, w - x1, h * 0.6);
      x.strokeStyle = '#4fb3e0'; x.lineWidth = 6; x.lineCap = 'round';
      x.beginPath(); x.moveTo(x0, cy); x.lineTo(x1, cy); x.stroke();
      x.lineWidth = 4; x.beginPath(); x.moveTo(w * 0.14, cy); x.quadraticCurveTo(w * 0.25, cy - h * 0.2, w * 0.36, cy); x.stroke();
      x.fillStyle = '#4fb3e0';
      x.beginPath(); x.ellipse(w * 0.42, cy, w * 0.022, h * 0.08, 0, 0, 7); x.fill();
      x.beginPath(); x.ellipse(w * 0.6, cy, w * 0.07, h * 0.15, 0, 0, 7); x.fill();
      x.beginPath(); x.ellipse(w * 0.72, cy, w * 0.025, h * 0.07, 0, 0, 7); x.fill();
      const ship = (px, py, dir, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(px + dir * 11, py); x.lineTo(px - dir * 9, py - 7); x.lineTo(px - dir * 9, py + 7); x.fill(); };
      for (const u of [0.1, 0.16, 0.22, 0.3, 0.33]) ship(w * u, u === 0.22 ? cy - h * 0.15 : cy, 1, '#ff9a3c');
      for (const u of [0.66, 0.79, 0.85, 0.91]) ship(w * u, cy, -1, '#3fd27a');
      for (const [u, v] of [[0.575, -0.06], [0.6, 0.05], [0.625, -0.04]]) ship(w * u, cy + h * v, -1, '#3fd27a');
      [[LL('塞得港', 'Port Said'), 0.06], [LL('伊斯梅利亚', 'Ismailia'), 0.42], [LL('大苦湖', 'Great Bitter Lake'), 0.6], [LL('苏伊士', 'Suez'), 0.94]].forEach(([s, u]) => tx(x, s, w * u, h * 0.74, h * 0.065, '#cfe3f0', 800, 'center', w * 0.16));
      tx(x, LL('地中海', 'Mediterranean'), w * 0.03, h * 0.17, h * 0.05, '#9fe0ff', 700, 'center', w * 0.1);
      tx(x, LL('红海', 'Red Sea'), w * 0.97, h * 0.17, h * 0.05, '#9fe0ff', 700, 'center', w * 0.1);
      ship(w * 0.03, h * 0.91, 1, '#ff9a3c'); tx(x, LL('南行船队', 'Southbound convoy'), w * 0.05, h * 0.93, h * 0.055, '#ffffff', 700, 'left', w * 0.2);
      ship(w * 0.29, h * 0.91, -1, '#3fd27a'); tx(x, LL('北行船队', 'Northbound convoy'), w * 0.31, h * 0.93, h * 0.055, '#ffffff', 700, 'left', w * 0.2);
      x.strokeStyle = '#4fb3e0'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.53, h * 0.89); x.lineTo(w * 0.57, h * 0.89); x.moveTo(w * 0.53, h * 0.93); x.lineTo(w * 0.57, h * 0.93); x.stroke();
      tx(x, LL('双向航道：可以会船', 'Two channels: ships can pass'), w * 0.58, h * 0.93, h * 0.055, '#ffffff', 700, 'left', w * 0.3);
    } });
    A.worker(-3.6, -0.7, 0, [[-0.45, D.ctl1], [0.45, D.ctl2]], { w: 1.9, pc: 'route', two: 'map' });
    A.worker(1.4, -0.7, 0, [[-0.45, D.ctl3], [0.45, null]], { w: 1.9, pc: 'cctv', two: 'route' });
    K.table(-5.2, 6.3, { w: 2.4, d: 0.8, color: '#e9eef0', items: (g, h) => {
      // two radio sets with handsets, a desk microphone and a card of call names
      for (const px of [-0.75, 0.2]) {
        P(g, box(0.55, 0.16, 0.32), '#2b2f3a', px, h + 0.08, -0.12);
        P(g, box(0.2, 0.06, 0.01), ledM, px - 0.08, h + 0.1, 0.045);
        P(g, cyl(0.025, 0.025, 0.01, 10), '#c9ced6', px + 0.16, h + 0.1, 0.045, { rx: H });
        P(g, box(0.06, 0.16, 0.05), '#1d1d1d', px + 0.38, h + 0.08, 0.05);
      }
      P(g, cyl(0.06, 0.07, 0.02, 12), '#3b3f4a', 0.85, h + 0.01, 0.1); P(g, cyl(0.01, 0.01, 0.22, 6), '#3b3f4a', 0.85, h + 0.12, 0.1, { rx: 0.3 }); P(g, sph(0.035, 8, 6), '#1d1d1d', 0.85, h + 0.23, 0.14);
      P(g, box(0.3, 0.005, 0.2), '#ffffff', 0.45, h + 0.003, 0.22, { ry: 0.2 });
    } });
    K.plant(7.3, -3.3); K.plant(-7.3, 6.3);

    // ---------- the Training Room: the radio alphabet, desks for cadets, sailors' knots, the canal rules ----------
    K.board(-15.0, 1.85, -16.84, { w: 5.6, h: 2.2, draw: (x, w, h) => {
      x.fillStyle = '#fbfaf3'; x.fillRect(0, 0, w, h);
      x.fillStyle = NAVY; x.fillRect(0, 0, w, h * 0.15);
      tx(x, LL('无线电字母表 · 全世界的海员都用它', 'The Radio Alphabet · used by sailors all over the world'), w / 2, h * 0.105, h * 0.075, '#ffffff', 900, 'center', w * 0.94);
      const words = ['Alfa', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliett', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa', 'Quebec', 'Romeo', 'Sierra', 'Tango', 'Uniform', 'Victor', 'Whiskey', 'X-ray', 'Yankee', 'Zulu'];
      const cw = w / 7, ch = h * 0.21;
      words.forEach((s, i) => {
        const cx = (i % 7) * cw, cy = h * 0.17 + Math.floor(i / 7) * ch;
        x.fillStyle = i % 2 ? '#e8f0f8' : '#f4f7fb'; x.fillRect(cx + 3, cy + 3, cw - 6, ch - 6);
        tx(x, s[0], cx + cw * 0.17, cy + ch * 0.68, ch * 0.55, NAVY, 900, 'center', cw * 0.3);
        tx(x, s, cx + cw * 0.34, cy + ch * 0.62, ch * 0.28, INK, 700, 'left', cw * 0.62);
      });
    } });
    for (const [tx0, tz] of [[-18.4, -12.4], [-13.4, -12.4], [-18.4, -9.4], [-13.4, -9.4]]) {
      K.table(tx0, tz, { w: 1.8, d: 0.7, color: '#e2d3b8', items: (g, h) => { P(g, box(0.3, 0.01, 0.22), '#ffffff', -0.45, h + 0.01, 0.05, { ry: 0.1 }); P(g, box(0.3, 0.01, 0.22), '#ffffff', 0.45, h + 0.01, 0.05, { ry: -0.1 }); } });
      for (const s of [-1, 1]) {
        const cx = tx0 + s * 0.45, cz = tz + 0.62;
        if (tx0 === -13.4 && tz === -9.4 && s < 0) A.seat(cx, cz, Math.PI, D.cadet1, { arms: -1.0, nod: 0.2 });
        else if (tx0 === -18.4 && tz === -12.4 && s > 0) A.seat(cx, cz, Math.PI, D.cadet2, { arms: -1.0, nod: 0.25 });
        else K.chair(cx, cz, Math.PI, '#3b4a5f');
      }
    }
    K.board(-21.84, 1.75, -10.5, { ry: H, w: 3.0, h: 1.6, draw: card(LL('运河航行守则', 'Canal Rules'), [
      LL('① 走航道中间', '① Keep to the middle'), LL('② 保持船队速度', '② Keep to convoy speed'), LL('③ 不许超车', '③ No overtaking'), LL('④ 听从运河控制中心的安排', '④ Follow Canal Control'),
    ]) });
    K.board(-8.16, 1.75, -14.6, { ry: -H, w: 2.4, h: 1.5, draw: (x, w, h) => {
      // three sailors' knots, drawn in rope
      x.fillStyle = '#fbf3e4'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#8a5a2b'; x.fillRect(0, 0, w, h * 0.18);
      tx(x, LL('海员绳结', "Sailors' Knots"), w / 2, h * 0.125, h * 0.09, '#ffffff', 900, 'center', w * 0.9);
      x.lineCap = 'round'; x.lineJoin = 'round';
      const rope = path => { for (const [c, lw] of [['#7a5a3c', 9], ['#e9cf94', 6]]) { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); path(); x.stroke(); } };
      const cx = [w * 0.17, w * 0.5, w * 0.83], cy = h * 0.52;
      rope(() => { x.moveTo(cx[0], cy - 40); x.lineTo(cx[0], cy - 10); x.arc(cx[0], cy + 14, 24, -H, Math.PI * 1.5 - 0.01); x.moveTo(cx[0] + 6, cy - 12); x.lineTo(cx[0] + 18, cy + 40); });
      rope(() => { x.moveTo(cx[1] - 44, cy - 16); x.lineTo(cx[1] + 44, cy - 16); });
      rope(() => { x.moveTo(cx[1] - 10, cy - 40); x.lineTo(cx[1] - 10, cy + 10); x.quadraticCurveTo(cx[1] - 10, cy + 20, cx[1], cy + 20); x.moveTo(cx[1] + 10, cy - 40); x.lineTo(cx[1] + 10, cy + 40); });
      rope(() => { x.moveTo(cx[2] - 40, cy - 8); x.bezierCurveTo(cx[2] - 10, cy - 8, cx[2] - 10, cy + 12, cx[2] + 10, cy + 12); x.lineTo(cx[2] + 40, cy + 12); x.moveTo(cx[2] - 40, cy + 12); x.bezierCurveTo(cx[2] - 10, cy + 12, cx[2] - 10, cy - 8, cx[2] + 10, cy - 8); x.lineTo(cx[2] + 40, cy - 8); });
      [[LL('单套结', 'Bowline'), 0], [LL('丁香结', 'Clove hitch'), 1], [LL('平结', 'Reef knot'), 2]].forEach(([s, i]) => tx(x, s, cx[i], h * 0.9, h * 0.08, '#5a3a1a', 800, 'center', w * 0.3));
    } });
    {
      // a model container ship in a glass case
      const g = K.table(-10.0, -15.9, { w: 1.8, d: 0.7, color: '#7a5a3c', leg: '#5d4a3a' });
      miniShip(g, 0, 0.8, 0, 0, 0, 4.4);
      const gl = P(g, box(1.6, 0.5, 0.5), soft({ color: '#dff3fb', transparent: true, opacity: 0.22, roughness: 0.08, depthWrite: false }), 0, 1.04, 0); gl.castShadow = false;
    }
    K.plant(-21.3, -16.3); K.plant(-8.8, -4.8);

    // ---------- the Weather Office: the wind board, weather screens, a barometer and a wind meter ----------
    K.board(0, 1.85, -16.84, { w: 4.6, h: 2.0, glow: 0.35, draw: (x, w, h) => {
      x.fillStyle = '#123247'; x.fillRect(0, 0, w, h);
      tx(x, LL('今天的风', "Today's Wind"), w * 0.04, h * 0.13, h * 0.09, '#ffffff', 900, 'left', w * 0.5);
      const ox = w * 0.16, oy = h * 0.5, R = h * 0.26;
      x.strokeStyle = '#9fd8ff'; x.lineWidth = 2; x.beginPath(); x.arc(ox, oy, R, 0, 7); x.stroke();
      [[LL('北', 'N'), 0, -1], [LL('东', 'E'), 1, 0], [LL('南', 'S'), 0, 1], [LL('西', 'W'), -1, 0]].forEach(([s, dx, dy]) => tx(x, s, ox + dx * R * 1.25, oy + dy * R * 1.25 + h * 0.025, h * 0.065, '#cfe9f2', 800, 'center', w * 0.06));
      x.strokeStyle = '#ffd27a'; x.lineWidth = 5; x.beginPath(); x.moveTo(ox - R * 0.65, oy - R * 0.65); x.lineTo(ox + R * 0.55, oy + R * 0.55); x.stroke();
      x.fillStyle = '#ffd27a'; x.beginPath(); x.moveTo(ox + R * 0.75, oy + R * 0.75); x.lineTo(ox + R * 0.3, oy + R * 0.6); x.lineTo(ox + R * 0.6, oy + R * 0.3); x.fill();
      tx(x, LL('现在：西北风，14 节', 'Now: north-west wind, 14 knots'), w * 0.04, h * 0.88, h * 0.06, '#e8f4f8', 700, 'left', w * 0.3);
      const bx = w * 0.38, bw = w * 0.58, by = h * 0.78, bh = h * 0.56, lim = 22;
      const wind = [8, 10, 12, 14, 18, 24, 26, 20], hrs = ['06', '08', '10', '12', '14', '16', '18', '20'];
      x.strokeStyle = 'rgba(255,255,255,0.2)'; x.lineWidth = 1; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + bw, by); x.stroke();
      wind.forEach((v, i) => {
        const cw = bw / wind.length, bh2 = bh * v / 30;
        x.fillStyle = v > lim ? '#ff9a3c' : '#5fd38d'; x.fillRect(bx + i * cw + cw * 0.15, by - bh2, cw * 0.7, bh2);
        tx(x, hrs[i] + ':00', bx + i * cw + cw / 2, by + h * 0.07, h * 0.045, '#cfe9f2', 700, 'center', cw);
      });
      const ly = by - bh * lim / 30;
      x.strokeStyle = '#e0574b'; x.lineWidth = 2; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(bx, ly); x.lineTo(bx + bw, ly); x.stroke(); x.setLineDash([]);
      tx(x, LL('风太大，大船要小心', 'Too windy: big ships take care'), bx + bw, ly - h * 0.03, h * 0.05, '#ff8a7f', 700, 'right', bw * 0.7);
      x.fillStyle = '#ff7a2d'; x.fillRect(0, h * 0.9, w, h * 0.1);
      tx(x, LL('⚠ 下午有大风警报', '⚠ Strong wind warning this afternoon'), w / 2, h * 0.975, h * 0.065, '#ffffff', 900, 'center', w * 0.9);
    } });
    A.worker(-3.6, -13.4, 0, [[-0.45, null], [0.45, D.met]], { w: 1.9, pc: 'map', two: 'chart' });
    K.board(-7.84, 1.7, -14.6, { ry: H, w: 0.9, h: 0.9, draw: (x, w, h) => {
      // the barometer: a brass dial whose needle points to Fair, Change or Rain
      x.fillStyle = '#c9a03f'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fbf3e4'; x.beginPath(); x.arc(w / 2, h / 2, w * 0.43, 0, 7); x.fill();
      x.strokeStyle = '#5a3a1a'; x.lineWidth = 2;
      for (let k = 0; k <= 10; k++) { const a = Math.PI * (0.8 + k * 0.14); x.beginPath(); x.moveTo(w / 2 + Math.cos(a) * w * 0.36, h / 2 + Math.sin(a) * w * 0.36); x.lineTo(w / 2 + Math.cos(a) * w * 0.41, h / 2 + Math.sin(a) * w * 0.41); x.stroke(); }
      [[LL('雨', 'Rain'), 1.0], [LL('变', 'Change'), 1.5], [LL('晴', 'Fair'), 2.0]].forEach(([s, a]) => tx(x, s, w / 2 + Math.cos(Math.PI * a) * w * 0.26, h / 2 + Math.sin(Math.PI * a) * w * 0.26 + h * 0.03, h * 0.08, '#5a3a1a', 800, 'center', w * 0.3));
      x.strokeStyle = '#1d1d1d'; x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, h / 2); x.lineTo(w / 2 + Math.cos(Math.PI * 1.7) * w * 0.34, h / 2 + Math.sin(Math.PI * 1.7) * w * 0.34); x.stroke();
      tx(x, LL('气压计', 'Barometer'), w / 2, h * 0.78, h * 0.08, '#5a3a1a', 900, 'center', w * 0.6);
    } });
    {
      // a wind meter: three cups that spin faster when the wind blows harder, and a vane that points into the wind
      const g = K.at(5.8, -15.4);
      P(g, cyl(0.25, 0.3, 0.1, 12), '#6b7079', 0, 0.05, 0);
      P(g, cyl(0.03, 0.03, 2.0, 8), '#9aa3ad', 0, 1.0, 0);
      for (let k = 0; k < 3; k++) { const a = k * 2.094; P(g, box(0.3, 0.02, 0.02), '#9aa3ad', Math.cos(a) * 0.15, 2.0, Math.sin(a) * 0.15, { ry: -a }); P(g, sph(0.06, 10, 6), '#e9eef0', Math.cos(a) * 0.3, 2.0, Math.sin(a) * 0.3); }
      P(g, box(0.6, 0.02, 0.02), '#9aa3ad', 0, 1.7, 0, { ry: 0.6 }); P(g, box(0.02, 0.14, 0.18), '#e0574b', -0.25, 1.7, 0.17, { ry: 0.6 });
      sign(g, LL('测风仪', 'Wind Meter'), 0.8, 0.18, 0, 0.35, 0.05, { bg: NAVY, fg: '#ffffff' });
      K.round(5.8, -15.4, 0.32);
    }
    K.shelf(-5.6, -16.5, { w: 2.2, fill: 'files' });
    K.plant(-7.3, -4.6);

    // ---------- the Jetty: the quay, the canal water, the pilot boat, a tug and the ladder practice wall ----------
    const waterM = soft({ roughness: 0.15, metalness: 0.1, map: canvasTex(380, 800, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#4f9fb8'); gr.addColorStop(0.4, '#3a8aa8'); gr.addColorStop(1, '#2c7393');
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
      const r = seeded(29);
      x.strokeStyle = 'rgba(255,255,255,0.3)'; x.lineWidth = 3; x.lineCap = 'round';
      for (let i = 0; i < 80; i++) { const px = r() * (w - 40), py = r() * h, l = 14 + r() * 26; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l / 2, py - 6, px + l, py); x.stroke(); }
    }) });
    P(K.at(0, 0), new THREE.PlaneGeometry(9.5, 20), waterM, 17.25, 0.03, -7, { rx: -H, noShadow: true });
    P(K.at(0, 0), box(0.22, 0.14, 20), '#b9c0c8', 12.5, 0.07, -7); P(K.at(0, 0), box(9.5, 0.14, 0.22), '#b9c0c8', 17.25, 0.07, 3);
    K.posts(12.38, -16.6, 12.38, -6.4, NAVY); K.posts(12.38, 1.4, 12.38, 2.9, NAVY); K.posts(12.6, 3.12, 21.7, 3.12, NAVY);
    K.solid(17.25, -7, 9.5, 20);
    pilotBoat(14.0, 0.6);
    A.standOn(14.1, -4.4, 0.4, D.crew, { arms: -0.4, nod: 0.1 }, 0.53);
    for (const z of [0.4, -4.8]) {
      const g = K.at(11.95, z); P(g, cyl(0.16, 0.2, 0.32, 12), '#2b2f3a', 0, 0.16, 0); P(g, cyl(0.22, 0.22, 0.06, 12), '#2b2f3a', 0, 0.34, 0);
      K.round(11.95, z, 0.24);
    }
    K.pipe(11.95, 0.33, 0.4, 13.1, 0.6, 0.1, 0.03, '#e9dcae'); K.pipe(11.95, 0.33, -4.8, 13.1, 0.6, -4.2, 0.03, '#e9dcae');
    for (const z of [-0.8, -2.4, -4.0]) P(K.at(12.66, z), cyl(0.16, 0.16, 0.16, 14), '#2b2b2b', 0, 0.12, 0, { rz: H });
    tug(19.2, -7.4);
    A.standOn(19.2, -11.6, Math.PI, D.tugman, { arms: -0.6 }, 0.4);
    {
      // the ladder practice wall: a slice of a ship's side with a real pilot ladder, a light, a life ring and a soft mat
      const g = K.at(10.3, -16.55), W = 3.8, Ht = 2.6, lx = 0.7;
      P(g, box(W, Ht, 0.3), INK, 0, Ht / 2, 0);
      P(g, box(W + 0.02, 0.6, 0.32), '#a83a2c', 0, 0.3, 0);
      P(g, box(W + 0.02, 0.05, 0.32), '#ffffff', 0, 0.62, 0);
      P(g, box(W + 0.2, 0.1, 0.5), '#b9c0c8', 0, Ht + 0.05, 0.05);
      for (const s of [-1, 1]) P(g, cyl(0.022, 0.022, 2.3, 6), '#e9dcae', lx + s * 0.24, 1.35, 0.24);
      for (let y = 0.3; y < Ht - 0.1; y += 0.31) P(g, box(0.52, 0.03, 0.1), '#c9a066', lx, y, 0.24);
      P(g, box(1.4, 0.04, 0.1), '#c9a066', lx, 1.54, 0.24);
      for (const s of [-1, 1]) P(g, cyl(0.025, 0.025, 0.45, 6), '#d9dde2', lx + s * 0.4, Ht + 0.3, 0.2);
      P(g, box(0.05, 0.12, 0.2), '#3b3f4a', lx + 0.62, Ht - 0.12, 0.25); P(g, sph(0.07, 10, 8), lampM, lx + 0.62, Ht - 0.22, 0.32);
      P(g, new THREE.TorusGeometry(0.2, 0.06, 8, 18), ORANGE, -1.45, 1.0, 0.2);
      sign(g, LL('海星号 · SEA STAR', 'SEA STAR'), 1.5, 0.28, -0.85, 2.15, 0.16, { bg: INK, fg: '#ffffff' });
      sign(g, LL('引航梯练习墙', 'Pilot Ladder Practice'), 1.7, 0.26, -0.85, 1.55, 0.16, { bg: ORANGE, fg: '#ffffff' });
      const mat = P(g, box(1.3, 0.08, 0.9), '#3a8fd0', lx, 0.04, 0.68); mat.castShadow = false;
      K.solid(10.3, -16.55, W, 0.4);
    }
    {
      // a windsock on a pole at the corner of the quay
      const g = K.at(21.2, 5.6), sockM = soft({ map: canvasTex(64, 64, (c, w, h) => { for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#ffffff' : ORANGE; c.fillRect(0, i * h / 5, w, h / 5); } }), side: THREE.DoubleSide });
      P(g, cyl(0.04, 0.05, 2.8, 8), '#9aa3ad', 0, 1.4, 0);
      P(g, new THREE.ConeGeometry(0.2, 1.0, 14, 1, true), sockM, -0.55, 2.7, 0, { rz: -1.35 });
      K.round(21.2, 5.6, 0.15);
    }
    poleSign(11.6, 4.6, LL('引航艇码头', 'Pilot Boat Jetty'));
    poleSign(8.9, -13.8, LL('登船练习', 'Boarding Practice'), ORANGE);
    { const g = K.at(9.0, 5.8); P(g, cyl(0.04, 0.04, 1.3, 6), '#3b3f4a', 0, 0.65, 0); P(g, new THREE.TorusGeometry(0.24, 0.07, 8, 18), ORANGE, 0, 1.1, 0.06); K.round(9.0, 5.8, 0.2); }
    A.crate(9.3, -6.4, 1.0, 0.7, 0.8, 0, LL('备用护舷', 'Spare Fenders'));
    for (const [x, z, c] of [[21.0, 1.6, '#d0342c'], [21.0, -15.4, '#2f9e5b']]) { const g = K.at(x, z); P(g, cyl(0.22, 0.26, 0.5, 12), c, 0, 0.2, 0); P(g, cyl(0.04, 0.04, 0.5, 6), '#3b3f4a', 0, 0.6, 0); }
  },
  spots: {
    start: [0, 15.4, Math.PI],
    mentor: [2.6, 13.4, -0.7],
    staff: {
      senior: [-15.4, 12.4, 0.5], trainee: [11.6, 12.0, 0.4], traffic: [-6.3, -2.4, 0.5], radio: [-3.2, 5.3, -0.9],
      skipper: [11.6, -2.4, H], tug: [11.4, -9.6, 1.0], weather: [0.6, -10.2, 0.2], sim: [-17.2, 3.2, 0.6],
    },
    guests: { captain: [-13.4, 14.8], cadet: [-15.8, -7.0], reporter: [-2.6, 12.6], pupil: [3.6, 14.6] },
    knows: { history: [-5.9, 13.9, 0.5], convoy: [5.6, 5.2, -0.6], banks: [-10.2, 5.0, -0.6], ladder: [19.8, 10.6, -0.5] },
    posts: [[10.5, -14.6, Math.PI], [-12.4, 0.4, Math.PI], [-5.2, 5.0, 0], [-11.2, 8.7, Math.PI]],
  },
};

export const mentorLook = { outfit: '#ffffff', jacket: NAVY, tie: INK, pants: INK, hold: 'walkie' };

// ===================== the four lessons =====================

// Lesson 1: board a big ship from the pilot boat, step by step.
const cnBoard = (root, done) => orderDrill(root, done, {
  head: LL('登上大船', 'Boarding a ship'), sub: LL('按正确的顺序排好 7 个步骤', 'Put the 7 steps in the right order'),
  intro: LL('今天你要带一艘大集装箱船过运河。还在引航站里，第一步要做什么？', "Today you will guide a big container ship through the canal. You're still at the pilot station. What comes first?"),
  outro: LL('你安全地登上了大船，和船长一起站在驾驶台上。出发！', "You're safely aboard, standing on the bridge beside the captain. Let's go!"),
  steps: [
    { text: LL('看船队名单和天气，查好要带的船：船名、多大、吃水多深', 'Check the convoy list and the weather, and look up your ship: its name, its size and how deep it sits in the water'),
      tip: LL('对了！先了解这艘船，心里才有数。', 'Right! Knowing your ship helps you plan.'),
      clue: LL('还不知道要带哪艘船、天气怎么样，就要出发吗？', "You don't know which ship you're guiding or what the weather is like yet. Are you ready to leave?") },
    { text: LL('穿好救生衣，带上对讲机和引航包', 'Put on your life jacket and take your radio and pilot bag'),
      tip: LL('对了！救生衣在上引航艇之前就要穿好。', 'Right! The life jacket goes on before you step onto the pilot boat.'),
      clue: LL('准备坐船出发了。上引航艇之前，身上要穿什么？', 'Time to go out on the water. What must you wear before getting on the pilot boat?') },
    { text: LL('坐引航艇出发；大船放慢速度，让挂梯子的一边避开风浪', 'Ride out on the pilot boat. The ship slows down and keeps its ladder side out of the wind and waves'),
      tip: LL('对了！大船慢下来、挡住风浪，引航艇才好靠过去。', 'Right! With the ship slowed down and the waves blocked, the pilot boat can come close.'),
      clue: LL('装备齐了。怎样到大船那里去？大船要怎样配合？', 'Your kit is ready. How do you get out to the ship, and how does the ship help?') },
    { text: LL('引航艇靠到梯子旁边，和大船开得一样快', 'The pilot boat comes alongside the ladder, matching the ship\'s speed'),
      tip: LL('对了！两艘船速度一样，就像停在一起。', 'Right! At the same speed, the two boats are almost still beside each other.'),
      clue: LL('引航艇到了大船旁边。接下来要靠到哪里？速度怎么样？', 'The pilot boat has reached the ship. Where does it go next, and how fast?') },
    { text: LL('用绳子把引航包吊上去，空出两只手', 'Send the pilot bag up on a rope, so both hands are free'),
      tip: LL('对了！爬梯子需要两只手都抓紧。', 'Right! Climbing needs both hands.'),
      clue: LL('马上要爬梯子了。手里的引航包怎么办？', "You're about to climb. What about the bag in your hand?") },
    { text: LL('等引航艇升到浪头时，抓紧梯子两边的绳子爬上去', 'Wait until the boat rises on a wave, then grip the side ropes and climb'),
      tip: LL('对了！在浪头跨过去，引航艇会往下落开，不会撞到腿。', "Right! Step across at the top of a wave, so the boat drops away beneath you instead of rising into your legs."),
      clue: LL('两只手空出来了。什么时候跨上梯子最安全？', 'Your hands are free. When is the safest moment to step onto the ladder?') },
    { text: LL('到驾驶台和船长打招呼，互相交换信息：船的情况和过运河的计划', 'On the bridge, greet the captain and swap information: how the ship handles and the plan for the canal'),
      clue: LL('最后一步：爬上大船以后，先做什么？', 'Last step: you are aboard. What do you do first?') },
  ],
});

// Lesson 2: steer through five stretches of the canal by giving a direction and a speed to the helmsman.
const DIRS = [
  ['port', LL('左转', 'Port'), LL('左舵', 'turn left'), '#c8423b', LL('左舵', 'Port')],
  ['steady', LL('直行', 'Straight'), LL('正舵', 'keep straight'), '#4a5568', LL('正舵', 'Steady')],
  ['star', LL('右转', 'Starboard'), LL('右舵', 'turn right'), '#2f9e5b', LL('右舵', 'Starboard')],
];
const SPEEDS = [
  ['stop', LL('停船', 'Stop'), LL('0 节', '0 knots'), '#7b8794', LL('停车', 'stop engines')],
  ['slow', LL('慢速', 'Slow'), LL('6 节', '6 knots'), '#3a8fb8', LL('慢速', 'slow ahead')],
  ['convoy', LL('船队速度', 'Convoy'), LL('8 节', '8 knots'), NAVY, LL('船队速度', 'convoy speed')],
  ['full', LL('全速', 'Full'), LL('12 节', '12 knots'), INK, LL('全速', 'full ahead')],
];
// a small head-up chart of the canal ahead (the way the ship is going is always up), 240 × 300
function stretch(kind) {
  const paths = { straight: 'M120 310V-10', dredger: 'M120 310V-10', port: 'M120 310V180C120 110 70 80 20 50L-20 26', star: 'M120 310V180C120 110 170 80 220 50L260 26', lake: 'M70 310V-10' };
  const d = paths[kind], hull = (x, y, ry, c, s = 1) => `<g transform="translate(${x} ${y}) rotate(${ry}) scale(${s})"><path d="M0-21l7 12v30h-14v-30z" fill="${c}"/><rect x="-5.5" y="9" width="11" height="8" fill="#fff"/></g>`;
  let s = `<rect width="240" height="300" fill="${SAND}"/>`;
  if (kind === 'lake') s += `<ellipse cx="130" cy="150" rx="150" ry="170" fill="${WATER}"/>`;
  s += `<path d="${d}" stroke="#c9b27a" stroke-width="88" fill="none"/><path d="${d}" stroke="${WATER}" stroke-width="74" fill="none"/><path d="${d}" stroke="#fff" stroke-width="1.5" stroke-dasharray="6 8" fill="none" opacity=".75"/>`;
  if (kind === 'lake') {
    s += `<path d="M30 0V300M110 0V300" stroke="#fff" stroke-width="1" stroke-dasharray="2 6" opacity=".6"/>`;
    s += hull(70, 60, 180, '#2f9e5b', 0.8) + hull(70, 140, 180, '#2f9e5b', 0.8) + hull(70, 215, 180, '#2f9e5b', 0.8);
    s += `<rect x="94" y="214" width="52" height="76" rx="6" fill="none" stroke="#f2d21b" stroke-width="3" stroke-dasharray="7 5"/><text x="120" y="208" font-size="12" font-weight="800" fill="#fff" text-anchor="middle">${LL('等候区', 'Waiting area')}</text>`;
  } else if (kind === 'straight') s += hull(120, 50, 0, '#6b7079', 0.8);
  else if (kind === 'dredger') s += `<rect x="142" y="104" width="26" height="46" rx="4" fill="#f2b632" stroke="#8a6a1a" stroke-width="2"/><path d="M155 110l-16-26" stroke="#3b3f4a" stroke-width="4"/><path d="M168 128h60" stroke="#3b3f4a" stroke-width="4" stroke-dasharray="6 3"/><rect x="149" y="126" width="12" height="10" fill="#fff"/>`;
  s += `<text x="120" y="16" font-size="12" font-weight="800" fill="#5a4a32" text-anchor="middle">${LL('↑ 往伊斯梅利亚', '↑ To Ismailia')}</text>`;
  s += `<g id="stShip" style="transition:transform 1.6s ease-in-out;transform-box:fill-box;transform-origin:50% 50%"><path d="M120 232l7 12v30h-14v-30z" fill="${INK}"/><path d="M116 250h8M116 256h8" stroke="#f2b632" stroke-width="3"/><rect x="114.5" y="262" width="11" height="8" fill="#fff"/></g>`;
  return s;
}
function cnSteer(root, done) {
  const no = (bank, slow, stop, full) => ({ port: bank, star: bank, slow, stop, full });
  const LEGS = [
    { scene: 'straight', dir: 'steady', spd: 'convoy',
      text: LL('船队离开了苏伊士，前面是一段笔直的运河。你前面不远处有一艘船，后面也跟着船。', 'The convoy has left Suez, and the canal runs straight ahead. There is a ship not far in front of you, and more ships behind.'),
      ok: LL('沿着航道中间直行，保持船队速度：整支船队开得一样快，船和船之间的距离也不会变。', 'Straight down the middle at convoy speed: the whole convoy keeps the same pace, so the gaps between the ships stay the same.'),
      no: no(LL('这一段运河是直的，转弯会把船带向河岸。', 'The canal is straight here. Turning would take you towards the bank.'),
        LL('太慢了，后面的船会越追越近。要和船队保持一样的速度。', "Too slow: the ship behind would catch up. Keep to the convoy's speed."),
        LL('船队正在前进，你突然停下，后面的船就危险了！', 'The convoy is moving. If you stop suddenly, the ship behind you is in danger!'),
        LL('太快了！船开得快会推起大浪，冲坏河岸，还会追上前面的船。', 'Too fast! A fast ship pushes up big waves that wash away the banks, and you would catch up with the ship in front.')) },
    { scene: 'port', dir: 'port', spd: 'convoy',
      text: LL('前方运河向左拐了一个大弯。大船很长，转弯要提前开始。', 'Ahead, the canal makes a big bend to the left. A long ship must start turning early.'),
      ok: LL('提前向左转，速度不变：长长的大船顺着弯道，稳稳地留在航道中间。', 'Port in good time, at the same speed: the long ship follows the bend and stays in the middle of the channel.'),
      no: { steady: LL('看前面：运河往左弯了。一直直行，就会冲上河岸。', 'Look ahead: the canal bends to the left. Going straight on would take you into the bank.'),
        star: LL('方向反了！运河是往左边（左舷那边）弯的。', 'Wrong way! The canal bends to port, the left.'),
        slow: LL('这个弯道用船队速度就能安全通过。太慢了，后面的船会追上来。', 'You can take this bend safely at convoy speed. Too slow, and the ship behind will catch up.'),
        stop: LL('不能在弯道上停船！后面的船还在开过来。', "Don't stop on a bend! The ships behind are still coming."),
        full: LL('弯道上开快车很危险，大船会甩向河岸。', 'Speeding round a bend is dangerous: the big ship could swing out towards the bank.') } },
    { scene: 'dredger', dir: 'steady', spd: 'slow',
      text: LL('右边河岸旁，一艘挖泥船正在工作，它在清理航道里的泥沙。', 'On the right, beside the bank, a dredger is at work, clearing sand out of the channel.'),
      ok: LL('保持直行，慢慢经过：浪小了，挖泥船不会被晃得厉害，你也一直走在航道中间。', 'Steady and slow past the dredger: your waves stay small, so it is not rocked about, and you stay in the middle of the channel.'),
      no: { port: LL('不用躲：挖泥船不在你的航线上。突然转向，反而会靠近左边的河岸。', "No need to swerve: the dredger isn't in your way. Turning now would take you towards the left bank."),
        star: LL('往右转会靠近挖泥船！保持在航道中间。', 'Turning to starboard would take you towards the dredger! Stay in the middle of the channel.'),
        stop: LL('不用停船，航道是通的，慢慢开过去就好。', 'No need to stop: the channel is clear. Just pass slowly.'),
        convoy: LL('挖泥船上有人在工作，大船推起的浪会把它晃得厉害。经过时要减速。', 'People are working on the dredger, and your waves would rock it about. Slow down as you pass.'),
        full: LL('太快了！大浪会让挖泥船剧烈摇晃，船上的工人很危险。', 'Far too fast! Big waves would rock the dredger hard and put its crew in danger.') } },
    { scene: 'star', dir: 'star', spd: 'convoy',
      text: LL('挖泥船已经在后面了。前方运河向右拐弯。', 'The dredger is behind you now. Ahead, the canal bends to the right.'),
      ok: LL('向右转，恢复船队速度：整支船队又一起向前走了。', 'Starboard, and back to convoy speed: the whole convoy moves on together again.'),
      no: { steady: LL('看前面：运河往右弯了。一直直行，就会冲上河岸。', 'Look ahead: the canal bends to the right. Going straight on would take you into the bank.'),
        port: LL('方向反了！运河是往右边（右舷那边）弯的。', 'Wrong way! The canal bends to starboard, the right.'),
        slow: LL('挖泥船已经过去了，可以恢复船队速度，不然后面的船会追上来。', "You're past the dredger, so go back to convoy speed, or the ships behind will catch up."),
        stop: LL('不能在弯道上停船！后面的船还在开过来。', "Don't stop on a bend! The ships behind are still coming."),
        full: LL('弯道上开快车很危险，大船会甩向河岸。', 'Speeding round a bend is dangerous: the big ship could swing out towards the bank.') } },
    { scene: 'lake', dir: 'steady', spd: 'stop',
      text: LL('你到了大苦湖里的等候区。南行船队正沿着航道开过来，运河控制中心请你们在这里等一等。', 'You have reached the waiting area in the Great Bitter Lake. The southbound convoy is coming through the channel, and Canal Control asks you to wait here.'),
      ok: LL('在等候区停船。等南行船队全部开过去，运河控制中心会通知你们继续出发。', 'Stopped in the waiting area. When the whole southbound convoy has passed, Canal Control will tell you to carry on.'),
      no: no(LL('你已经在等候区里了，不用再转弯。', "You're already in the waiting area, so there's no need to turn."),
        LL('运河控制中心请你等一等。在等候区里要停船，让南行船队先过。', 'Canal Control asked you to wait. Stop in the waiting area and let the southbound convoy pass first.'),
        '', LL('千万不能开快！南行船队正开过来，要停船等待。', 'Definitely not full speed! The southbound convoy is coming, so stop and wait.')) },
  ];
  LEGS[4].no.convoy = LEGS[4].no.slow;
  let i = 0, mistakes = 0, timer = 0, lock = false, dir = '', spd = '';
  const btn = (k, b, s, c, attr) => `<button class="jopt" data-${attr}="${k}" style="--oc:${c}" aria-pressed="false"><b>${b}</b><span>${s}</span></button>`;
  function render() {
    const L = LEGS[i];
    dir = ''; spd = ''; lock = false;
    root.innerHTML = `
      <div class="g-head"><b>${LL(`驾船过运河 · 第 ${i + 1} / ${LEGS.length} 段`, `Steer through · stretch ${i + 1} of ${LEGS.length}`)}</b><span>${LL('选好方向和速度，再下命令', 'Choose a direction and a speed, then give the order')}</span></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;align-items:start">
        <svg viewBox="0 0 240 300" style="width:min(240px,100%);height:auto;justify-self:center;border-radius:12px;border:1.5px solid var(--line)" role="img" aria-label="${LL('前方运河的航道图', 'A chart of the canal ahead')}">${stretch(L.scene)}</svg>
        <div style="display:grid;gap:8px">
          <div class="jcard" style="width:100%;text-align:left"><p class="qa-k">${LL('前方', 'AHEAD')}</p><p style="margin:0;font-size:16px;font-weight:700;line-height:1.5">${L.text}</p></div>
          <p class="qa-k" style="margin:4px 0 0">${LL('方向', 'DIRECTION')}</p>
          <div class="jopts" style="--n:3;width:100%">${DIRS.map(([k, b, s, c]) => btn(k, b, s, c, 'd')).join('')}</div>
          <p class="qa-k" style="margin:4px 0 0">${LL('速度', 'SPEED')}</p>
          <div class="jopts" style="grid-template-columns:repeat(auto-fit,minmax(96px,1fr));width:100%">${SPEEDS.map(([k, b, s, c]) => btn(k, b, s, c, 's')).join('')}</div>
          <div class="row"><button class="btn" id="stGo" disabled>${LL('下命令', 'Give the order')}</button></div>
        </div>
      </div>
      <p class="g-hint" id="stHint">${LL('看航道图：运河往哪边走？前面有什么？', 'Read the chart: which way does the canal go, and what is ahead?')}</p>`;
    const hint = $('#stHint', root), go = $('#stGo', root);
    const mark = () => {
      root.querySelectorAll('.jopt').forEach(b => {
        const pick = b.dataset.d ? dir : spd, on = (b.dataset.d || b.dataset.s) === pick;
        b.setAttribute('aria-pressed', on); b.style.outline = on ? '3px solid #f2b632' : ''; b.style.outlineOffset = '3px'; b.style.opacity = pick && !on ? '.5' : '';
      });
      go.disabled = !dir || !spd;
    };
    root.querySelectorAll('.jopt').forEach(b => b.addEventListener('click', () => {
      if (lock) return;
      sfx.click();
      if (b.dataset.d) dir = b.dataset.d; else spd = b.dataset.s;
      mark();
    }));
    go.addEventListener('click', () => {
      if (lock || !dir || !spd) return;
      if (dir === L.dir && spd === L.spd) {
        lock = true; sfx.good();
        root.querySelectorAll('.jopt, #stGo').forEach(b => { b.disabled = true; });
        const dn = DIRS.find(d => d[0] === dir)[4], sn = SPEEDS.find(s => s[0] === spd)[4];
        hint.innerHTML = LL(`<b class="okc">舵手：“${dn}，${sn}，明白！”</b>${L.ok}`, `<b class="okc">Helmsman: "${dn}, ${sn}. Aye, aye!"</b> ${L.ok}`); peek(hint);
        const far = { stop: 0, slow: 0.6, convoy: 1 }[spd], turn = { port: -1, steady: 0, star: 1 }[dir];
        const ship = $('#stShip', root);
        requestAnimationFrame(() => { ship.style.transform = `translate(${turn * 34 * far}px, ${-120 * far}px) rotate(${turn * 32 * far}deg)`; });
        timer = setTimeout(() => { i++; if (i < LEGS.length) render(); else done(score(mistakes, 1, 3)); }, readTime(L.ok) + 800);
      } else {
        mistakes++; sfx.bad(); shake(go);
        hint.textContent = dir !== L.dir ? L.no[dir] : L.no[spd];
        peek(hint);
      }
    });
  }
  render();
  return () => clearTimeout(timer);
}

// Lesson 3: six radio situations; pick the clearest, safest thing to say.
const RADIO = '<svg viewBox="0 0 40 72" width="34" height="62" aria-hidden="true" style="flex:none"><rect x="24" y="0" width="5" height="22" rx="2" fill="#2b2f3a"/><rect x="6" y="16" width="28" height="54" rx="6" fill="#2b2f3a"/><rect x="10" y="22" width="20" height="12" rx="2" fill="#7fe0a0"/><g fill="#5d6670"><rect x="11" y="40" width="18" height="3" rx="1.5"/><rect x="11" y="46" width="18" height="3" rx="1.5"/><rect x="11" y="52" width="18" height="3" rx="1.5"/></g><circle cx="15" cy="62" r="3" fill="#e0574b"/></svg>';
function cnRadio(root, done) {
  const CALLS = [
    { scene: LL('你要呼叫运河控制中心。拿起对讲机的时候，你听到频道里已经有人在说话。', 'You need to call Canal Control. When you pick up the radio, you hear someone already talking on the channel.'),
      q: LL('你该怎么做？', 'What should you do?'),
      opts: [[LL('等他们说完，再呼叫', 'Wait until they finish, then make your call'), LL('同一时间只能一个人说话。两个人一起说，谁也听不清。', 'Only one person can talk at a time. If two people talk at once, nobody hears either of them.')],
        [LL('大声一点，盖过他们', 'Talk over them, but louder'), LL('无线电里两个声音叠在一起，只剩下噪音，谁也听不见。', 'On a radio, two voices at once just make a noise. Nobody hears anything.')],
        [LL('一直按住通话键，不让别人说', 'Hold your button down so nobody else can talk'), LL('这样会把频道堵住，万一有人要紧急呼救，就叫不出来了。', 'That would block the channel, and an emergency call might not get through.')]] },
    { scene: LL('引航员已经上船，海星号准备好加入船队了。你要告诉运河控制中心。', 'You are aboard, and the Sea Star is ready to join the convoy. You need to tell Canal Control.'),
      q: LL('哪一句呼叫最好？', 'Which call is best?'),
      opts: [[LL('“运河控制中心，运河控制中心，这里是海星号。引航员已上船，准备加入船队。完毕。”', '"Canal Control, Canal Control, this is Sea Star. Pilot on board, ready to join the convoy. Over."'), LL('先叫对方的名字，再说自己是谁，然后把事情说清楚，最后说“完毕”。', "First the name of who you're calling, then who you are, then your message, short and clear. Then \"Over\".")],
        [LL('“喂？喂？有人吗？是我呀！”', '"Hello? Hello? Is anybody there? It\'s me!"'), LL('“我”是谁呢？要说清楚你在叫谁、你是谁。', 'Who is "me"? Say who you\'re calling and who you are.')],
        [LL('“海星号在这儿！我们早饭吃得很好，太阳也很大，哦对了，我们准备好了。”', '"Sea Star here! We had a lovely breakfast, the sun is shining and, oh yes, we\'re ready."'), LL('太长了！别的船也要用这个频道，说话要又短又清楚。', 'Too long! Other ships need the channel too. Keep it short and clear.')]] },
    { scene: LL('运河控制中心呼叫你们。', 'Canal Control is calling you.'), hear: LL('“海星号，这里是运河控制中心。请减速到 6 节。完毕。”', '"Sea Star, this is Canal Control. Reduce speed to six knots. Over."'),
      q: LL('你怎么回答？', 'How do you answer?'),
      opts: [[LL('“运河控制中心，这里是海星号。减速到 6 节。完毕。”', '"Canal Control, this is Sea Star. Reduce speed to six knots. Over."'), LL('把指令复述一遍，对方就知道你听对了。万一听错了，对方马上可以纠正。', 'Repeating the order back shows you heard it right. If you heard it wrong, Control can correct you straight away.')],
        [LL('“好的。”', '"OK."'), LL('“好的”说明不了你听到了什么。是 6 节还是 16 节？要把指令复述一遍。', '"OK" doesn\'t show what you heard. Was it six knots or sixteen? Repeat the order back.')],
        [LL('什么也不说，直接减速', 'Say nothing and just slow down'), LL('控制中心不知道你有没有听到。一定要回答，还要把指令复述一遍。', "Control can't tell whether you heard. Always answer, and repeat the order back.")]] },
    { scene: LL('运河控制中心想确认你们的船名。', 'Canal Control wants to check your ship\'s name.'), hear: LL('“海星号，请拼一下船名里的 STAR。完毕。”', '"Sea Star, please spell STAR for me. Over."'),
      q: LL('怎样拼 STAR？看看培训教室墙上的无线电字母表。', 'How do you spell STAR? Think of the radio alphabet on the Training Room wall.'),
      opts: [[LL('“Sierra、Tango、Alfa、Romeo”', '"Sierra, Tango, Alfa, Romeo"'), LL('无线电字母表给每个字母一个清楚的词，全世界的海员都用同一套。', 'The radio alphabet gives every letter a clear word, and sailors all over the world use the same ones.')],
        [LL('“S、T、A、R”', '"S, T, A, R"'), LL('无线电里有杂音，单个字母很容易听错：S 听起来像 F，T 听起来像 D。', 'On a crackly radio, single letters are easy to mix up: S can sound like F, and T like D.')],
        [LL('“Snake、Tiger、Apple、Rabbit”', '"Snake, Tiger, Apple, Rabbit"'), LL('想法不错，可大家必须用同一套词，不然对方没法确定你说的是哪个字母。', 'Nice try, but everyone must use the same words, or nobody can be sure which letter you mean.')]] },
    { scene: LL('在 140 公里标附近，你看到河岸边有一条小船，发动机坏了，正慢慢漂向航道。', 'Near the Kilometre 140 marker, you spot a small boat by the bank. Its engine has broken down, and it is slowly drifting towards the channel.'),
      q: LL('你怎样报告给运河控制中心？', 'What do you tell Canal Control?'),
      opts: [[LL('“运河控制中心，这里是海星号。140 公里标附近有一条小船坏了，正漂向航道。完毕。”', '"Canal Control, this is Sea Star. A small boat has broken down near Kilometre 140. It is drifting towards the channel. Over."'), LL('说清楚是什么、在哪里、为什么要注意。控制中心就能提醒别的船，还能派人去帮忙。', 'What, where, and why it matters. Now Control can warn the other ships and send help.')],
        [LL('“运河控制中心，那边好像有个东西。完毕。”', '"Canal Control, there\'s a thing over there somewhere. Over."'), LL('什么东西？在哪里？控制中心需要知道你看到了什么、在什么地方。', 'What thing? Where? Control needs to know what you saw and exactly where.')],
        [LL('什么也不说，那又不是我们的船', "Say nothing. It isn't our boat."), LL('运河上的人都要互相照应。报告上去，帮助才能及时赶到。', 'Everyone on the canal looks out for each other. Report it, so help can come quickly.')]] },
    { scene: LL('快到伊斯梅利亚了，下一位引航员已经接班。你报告完，控制中心回答说：“收到，谢谢，一路平安。”这次通话结束了，不需要对方再回答。', 'You are nearly at Ismailia, and the next pilot has taken over. You report this, and Control replies: "Received, thank you, safe trip." The call is finished, and no more answers are needed.'),
      q: LL('你用哪个词结束通话？', 'Which word do you finish with?'),
      opts: [[LL('“通话结束”（Out）', '"Out."'), LL('“通话结束”（Out）表示谈话结束了；“完毕”（Over）表示“我说完了，请你回答”。', '"Out" means the conversation is finished. "Over" means "I\'ve finished, now it\'s your turn".')],
        [LL('“完毕”（Over）', '"Over."'), LL('“完毕”是请对方回答，可现在已经不需要回答了。', '"Over" asks the other person to answer, but no answer is needed now.')],
        [LL('“完毕，通话结束！”（Over and out）', '"Over and out!"'), LL('这只是电影里的说法！“完毕”是请对方回答，“通话结束”是不用回答，两个一起说就互相矛盾了。', 'That only happens in films! "Over" means "please answer" and "Out" means "no answer needed", so you can\'t say both.')]] },
  ];
  let c = 0, mistakes = 0, timer = 0, lock = false;
  function render() {
    const C = CALLS[c];
    lock = false;
    root.innerHTML = `
      <div class="g-head"><b>${LL(`无线电通话 · 第 ${c + 1} / ${CALLS.length} 次`, `Radio calls · call ${c + 1} of ${CALLS.length}`)}</b><span>${LL('选出最清楚、最安全的说法', 'Pick the clearest, safest thing to say')}</span></div>
      <div style="display:grid;gap:12px;justify-items:center">
        <div class="jcard" style="width:min(620px,100%);text-align:left;display:flex;gap:14px;align-items:flex-start">${RADIO}
          <div><p class="qa-k">${LL('情况', 'WHAT IS HAPPENING')}</p><p style="margin:0;font-size:17px;font-weight:700;line-height:1.5">${C.scene}</p>
          ${C.hear ? `<p style="margin:10px 0 0;padding:8px 12px;border-radius:12px;background:#eaf1fb;font-weight:700;line-height:1.5">📻 ${C.hear}</p>` : ''}</div>
        </div>
        <div class="choices" style="width:min(620px,100%);grid-template-columns:minmax(0,1fr)">
          <p class="q">${C.q}</p>
          ${shuffle(C.opts.map((o, k) => [o, k])).map(([o, k]) => `<button class="choice" data-i="${k}">${o[0]}</button>`).join('')}
        </div>
        <p class="g-hint" id="rcHint" style="width:100%">${LL('无线电口诀：先听再说，又短又清楚。', 'Radio rule: listen first, then keep it short and clear.')}</p>
      </div>`;
    const hint = $('#rcHint', root);
    root.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
      if (lock) return;
      const k = +b.dataset.i, why = C.opts[k][1];
      if (k === 0) {
        lock = true; sfx.good(); b.classList.add('right');
        root.querySelectorAll('.choice').forEach(o => { o.disabled = true; });
        hint.innerHTML = LL(`<b class="okc">说得好！</b>${why}`, `<b class="okc">Well said!</b> ${why}`); peek(hint);
        timer = setTimeout(() => { c++; if (c < CALLS.length) render(); else done(score(mistakes, 1, 2)); }, readTime(why));
      } else {
        mistakes++; sfx.bad(); shake(b); b.disabled = true; b.classList.add('wrong');
        hint.textContent = why; peek(hint);
      }
    }));
  }
  render();
  return () => clearTimeout(timer);
}

// Supervisor course: give every ship its pilots, then plan again when a wind warning comes in.
const cnRoster = (root, done) => planDrill(root, done, {
  res: '引航员', unit: '名', qty: n => `${n} pilot${n === 1 ? '' : 's'}`, // i18n-ok: unit and res only build the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('今天上午的北行船队', "This morning's northbound convoy"), sub: LL('8 名引航员值班：给每艘船安排引航员', '8 pilots on duty: give every ship its pilot'), total: 8, step: 1, max: 8,
      tip: LL('先数船，再看每艘船要几名引航员，然后用 + − 按钮安排。', 'Count the ships, then how many pilots each one needs. Use the + and − buttons.'),
      rows: [{ name: LL('集装箱船', 'Container ships'), need: LL('4 艘，每艘 1 名引航员', '4 ships, 1 pilot each'), want: 4 },
        { name: LL('超大油轮', 'Giant tanker'), need: LL('1 艘特别大的船：2 名引航员一起在驾驶台上', '1 extra-big ship: 2 pilots work together on the bridge'), want: 2 },
        { name: LL('运粮船', 'Grain ships'), need: LL('2 艘，每艘 1 名引航员', '2 ships, 1 pilot each'), want: 2 }],
      done: LL('4 + 2 + 2 = 8，每艘船都有自己的引航员。', '4 + 2 + 2 = 8: every ship has its pilot.') },
    { title: LL('大风警报！', 'Wind warning!'), sub: LL('下午要刮大风，10 名引航员值班，重新安排', 'Strong wind this afternoon: plan again for 10 pilots'), total: 10, step: 1, max: 10,
      tip: LL('待命小组“至少 2 名”：先给每艘船排好引航员，剩下的都去待命。', 'The standby team needs "at least 2". Give the ships their pilots first, then everyone left goes on standby.'),
      left: LL('剩下的引航员可以去待命小组。', 'The pilots left over can join the standby team.'),
      rows: [{ name: LL('集装箱船', 'Container ships'), need: LL('3 艘，每艘 1 名引航员', '3 ships, 1 pilot each'), want: 3 },
        { name: LL('超大油轮', 'Giant tanker'), need: LL('大风里更要小心：还是 2 名引航员', 'Extra care in the wind: still 2 pilots'), want: 2 },
        { name: LL('汽车运输船', 'Car carriers'), need: LL('船身高，像帆一样被风推：2 艘，每艘 1 名', 'Tall sides catch the wind like sails: 2 ships, 1 pilot each'), want: 2 },
        { name: LL('待命小组', 'Standby team'), need: LL('随时去帮助有麻烦的船，至少 2 名', 'Ready to help any ship in trouble: at least 2'), min: 2 }] },
  ],
  outro: LL('每艘船都有引航员，还有人随时待命，大风来了也不怕——这就是引航主管排班的办法。', "Every ship has its pilot, and spare pilots are ready in case the wind causes trouble. That's how a chief pilot plans the day."),
});

export const courses = [
  { name: LL('登上大船', 'Boarding'), tag: LL('引航艇码头', 'Pilot Boat Jetty'), run: cnBoard,
    rank: LL('见习引航员', 'Trainee Pilot'), quiz: { q: LL('从引航艇跨上引航梯，什么时候最安全？', 'When is the safest moment to step from the pilot boat onto the ladder?'), opts: [LL('引航艇升到浪头的时候', 'When the boat rises on a wave'), LL('引航艇落到浪底的时候', 'When the boat drops into a dip'), LL('什么时候都行，越快越好', 'Any time, as fast as you can')], a: 0, why: LL('在浪头跨过去，引航艇会往下落开，不会撞到腿。', 'Step across at the top of a wave, and the boat drops away beneath you instead of rising into your legs.') },
    learn: LL('大船不会靠岸接引航员，引航员要坐引航艇开到大船旁边，再顺着引航梯爬上去。这一步最要小心：先穿好救生衣，引航包用绳子吊上去，空出两只手；等引航艇升到浪头时跨上梯子，双手抓紧两边的绳子。上船以后，先和船长交换信息，再一起开船。', "Big ships don't come to the shore for their pilot. The pilot rides out on a pilot boat and climbs up the pilot ladder. This is the step that needs the most care: life jacket on first, the bag goes up on a rope so both hands are free, and the pilot steps across when the boat rises on a wave, holding the side ropes tightly. Once aboard, the pilot and the captain swap information before they set off together."),
    task: LL('把登上大船的 7 个步骤排成正确的顺序。', 'Put the 7 steps of boarding a ship in the right order.'),
    recap: LL('查船和天气 → 穿救生衣 → 坐引航艇 → 靠到梯子旁 → 吊上引航包 → 在浪头上梯 → 和船长交换信息。', 'Check the ship and weather → life jacket → pilot boat → alongside the ladder → bag up on a rope → climb as the boat rises → swap information with the captain.') },
  { name: LL('驾船过运河', 'Steer Through'), tag: LL('模拟驾驶室', 'Bridge Simulator'), run: cnSteer,
    rank: LL('初级引航员', 'Junior Pilot'), quiz: { q: LL('在船上，“左舷”是哪一边？', "On a ship, which side is port?"), opts: [LL('面朝船头时的左边', 'The left side, looking towards the front'), LL('面朝船头时的右边', 'The right side, looking towards the front'), LL('船的最后面', 'The very back of the ship')], a: 0, why: LL('左舷是左边，右舷是右边。晚上，船的左舷亮红灯，右舷亮绿灯。', 'Port is left and starboard is right. At night, a ship shows a red light on its port side and a green light on starboard.') },
    learn: LL('引航员不亲手转舵，而是给舵手下命令：往哪边转、开多快。运河里有弯道、有在工作的船，还有要等对面船队的地方。引航员要提前看清前方：弯道要早点转；经过挖泥船要减速；遇到对面的船队，就在湖里的等候区停下来。', "A pilot doesn't turn the wheel. Instead, the pilot gives orders to the helmsman: which way to steer and how fast to go. The canal has bends, boats at work and places where you wait for the other convoy. Pilots look far ahead: they start turning early for a bend, slow down past a dredger, and stop in a waiting area in the lake to let the other convoy go by."),
    task: LL('带船走过 5 段运河：每一段都选好方向和速度，再下命令。', 'Guide the ship through 5 stretches of the canal: choose a direction and a speed for each one, then give the order.'),
    recap: LL('看清前方 → 弯道提前转 → 保持船队速度 → 经过工作的船要减速 → 在等候区停船等待。', 'Look ahead → turn early for bends → keep to convoy speed → slow down past boats at work → stop and wait in the waiting area.') },
  { name: LL('无线电通话', 'Radio Calls'), tag: LL('运河控制室', 'Canal Control Room'), run: cnRadio,
    rank: LL('运河引航员', 'Canal Pilot'), quiz: { q: LL('在无线电里，“完毕”（Over）是什么意思？', 'What does "Over" mean on the radio?'), opts: [LL('我说完了，请你回答', "I've finished, now it's your turn to talk"), LL('谈话永远结束了', 'The conversation is over for good'), LL('请你大声一点', 'Please talk louder')], a: 0, why: LL('“完毕”是请对方回答；谈话结束、不用回答时，才说“通话结束”（Out）。', '"Over" asks the other person to answer. When the talk is finished and no answer is needed, you say "Out".') },
    learn: LL('引航员一边开船，一边用无线电和运河控制中心、拖船和别的船说话。无线电有规矩：先听再说；先叫对方的名字，再说自己是谁；话要又短又清楚；重要的指令要复述一遍；拼字母用全世界通用的无线电字母表。', 'While guiding the ship, a pilot talks by radio with Canal Control, the tugs and other ships. Radio has rules: listen before you talk; say who you are calling, then who you are; keep it short and clear; repeat important orders back; and spell with the radio alphabet that sailors use everywhere.'),
    task: LL('遇到 6 种情况，每次选出最清楚、最安全的说法。', 'Answer 6 radio situations, picking the clearest, safest thing to say each time.'),
    recap: LL('先听再说 → 先叫对方再报自己 → 又短又清楚 → 复述指令 → 用无线电字母表 → 完毕 / 通话结束。', 'Listen first → who you call, then who you are → short and clear → repeat orders back → use the radio alphabet → Over / Out.') },
  { name: LL('引航员排班', 'Pilot Roster'), tag: LL('引航员休息室', "Pilots' Lounge"), run: cnRoster,
    rank: LL('引航主管', 'Chief Pilot'), quiz: { q: LL('天气预报说下午有大风。引航主管该怎么做？', 'A strong wind is forecast for the afternoon. What should the chief pilot do?'), opts: [LL('多留几名引航员待命', 'Keep spare pilots on standby'), LL('让所有引航员早点回家', 'Send every pilot home early'), LL('让大船开快一点', 'Tell the ships to go faster')], a: 0, why: LL('大风里大船更容易出状况，要有引航员随时可以去帮忙。', 'In strong wind, big ships are more likely to get into trouble, so pilots must be ready to help.') },
    learn: LL('引航主管每天安排谁去带哪艘船。普通的船一名引航员，最大的船常常要两名一起。还要看天气：刮大风时，高高的船很难开直，要多留几名引航员待命，随时去帮忙。', 'A chief pilot decides every day which pilot guides which ship. Most ships have one pilot, and the biggest ships often have two working together. The weather matters too: in strong wind, tall ships are hard to keep straight, so spare pilots wait on standby, ready to help.'),
    task: LL('排两份引航员值班表：每艘船都要有够的引航员，人数也要刚刚好。', 'Make two pilot rosters: every ship gets the pilots it needs, and the numbers must add up.'),
    recap: LL('先数船 → 算每艘船要几名引航员 → 天气不好时多留人待命。', 'Count the ships → work out how many pilots each needs → keep more on standby in bad weather.') },
];
