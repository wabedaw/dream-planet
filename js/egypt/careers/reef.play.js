// 红海海洋研究站 · 海洋生物学家 / Red Sea Marine Station · Marine Biologist: the building, the mentor's look and the four lessons.
// The station follows a research day. Visitors come in through the Discovery Hall and its reef tank. Divers get ready in
// the Dive Locker, the survey kit is packed in Boat Prep, and the boat leaves from the Jetty for the house reef. Back
// inside, broken bits of coral grow in the Wet Lab, seawater goes under the microscope, the numbers become a reef health
// map in the Data Room, and the team plans how to protect the reef in the Briefing Room.
import * as THREE from '../../three.js';
import { soft } from '../../toon.js';
import { box, cyl, sph, sign, glowMat, canvasTex } from '../../builds.js';
import { LL } from '../../i18n.js';
import { H, shade, seeded, artBits } from '../../rooms.js';
import { orderDrill, pickDrill, score, shake, peek, readTime, shuffle, $ } from '../../games.js';
import { sfx } from '../../audio.js';

const BLUE = '#1f8fb0', DEEP = '#16516b', SAND = '#e9dcc0';
const CC = ['#ef7f6a', '#f2b632', '#b06fd8', '#5fbf8f', '#e85d75', '#f4a6b8', '#7fc4d8'];

export const layout = {
  size: [44, 34], door: 0, wall: '#eef4f4', outer: 'plain', accent: BLUE,
  rooms: [
    [LL('潜水装备室', 'Dive Locker'), -22, 7, -8, 17, 'tile', '#d9e4e6'], [LL('探索大厅', 'Discovery Hall'), -8, 7, 8, 17, 'stone', '#e6dfcf'], [LL('出海准备室', 'Boat Prep'), 8, 7, 22, 17, 'grid', '#c8d0d2'],
    [LL('湿实验室', 'Wet Lab'), -22, -4, -8, 7, 'tile', '#e2ecee'], [LL('数据室', 'Data Room'), -8, -4, 8, 7, 'carpet', '#3f5566'],
    [LL('显微镜实验室', 'Microscope Lab'), -22, -17, -8, -4, 'tile', '#e7ebef'], [LL('会议室', 'Briefing Room'), -8, -17, 8, -4, 'wood', '#c9a77f'],
    [LL('码头', 'Jetty'), 8, -17, 22, 7, 'stone', '#d3c8b2'],
  ],
  walls: [
    [-22, 7, 22, 7, -15, 0, 15],
    [-8, -17, -8, 17, -10.5, 1.5, 12], [8, -17, 8, 17, -10.5, 1.5, 12],
    [-22, -4, 8, -4, -15, -5.5],
  ],
  glass: [[-8, 7, 8, 7], [8, -17, 8, 7]],
  // the jetty's deck is 0.3 above the quay, up a short ramp from z 3.5 to 2.5
  lift: (x, z) => (x >= 15 && x <= 17 && z <= 3.5 && z >= -9.5 ? (z > 2.5 ? 0.3 * (3.5 - z) : 0.3) : 0),
  props(K) {
    const A = artBits(K), tx = A.text, P = K.P;
    const D = {
      teacher: { skin: 2, hair: 'none', head: 'tudung', hat: '#5d6d7e', outfit: '#9fd4c9', pants: '#3a3f4b', hold: 'clipboard' },
      kids: [
        { skin: 2, hair: 'twin', hairColor: 0, outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 2, hair: 'none', head: 'tudung', hat: '#ffffff', outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        { skin: 1, hair: 'spiky', hairColor: 0, outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
      ],
      suit1: { skin: 3, hair: 'short', hairColor: 0, outfit: '#1d2a3a', pants: '#1d2a3a', vest: BLUE },
      suit2: { skin: 1, hair: 'bun', hairColor: 0, outfit: '#1d2a3a', pants: '#1d2a3a', vest: '#f2b632' },
      an1: { skin: 2, hair: 'none', head: 'tudung', hat: '#3559b8', outfit: '#e9eef4', pants: '#2b2f3a' },
      an2: { skin: 3, hair: 'short', hairColor: 0, outfit: '#4d8ff0', pants: '#2b3445', extra: 'glasses' },
      an3: { skin: 1, hair: 'long', hairColor: 0, outfit: '#5fb3a1', pants: '#3a3f4b' },
      an4: { skin: 4, hair: 'short', hairColor: 0, outfit: '#f2b632', pants: '#2b3445', extra: 'headset' },
      lab: { skin: 2, hair: 'bun', hairColor: 0, outfit: '#d7e6f5', pants: '#3b4252', coat: '#ffffff' },
      crew: { skin: 4, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b3a55', vest: '#ff7a2d', head: 'cap', hat: BLUE },
      vol: { skin: 1, hair: 'long', hairColor: '#6e4027', outfit: '#5aac5f', pants: '#3a3f4b' },
      guard: { skin: 3, hair: 'short', hairColor: 0, outfit: '#7a8f4a', pants: '#4a3f35', head: 'cap', hat: '#5f7a3a' },
    };
    // shared materials, so the repeated glass, water and lights bake into one mesh each
    const glassM = soft({ color: '#dff3fb', transparent: true, opacity: 0.22, roughness: 0.08, depthWrite: false });
    const tankM = soft({ color: '#59c3dc', transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false });
    const surfM = soft({ color: '#59c3dc', transparent: true, opacity: 0.5, roughness: 0.05, depthWrite: false });
    const lightM = glowMat('#e8fbff', 1.0), netM = soft({ color: '#ffffff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    // a board with a coloured title band, rows of text and an optional warning strip at the foot
    const card = (title, rows, o = {}) => (x, w, h) => {
      const { bg = '#ffffff', band = BLUE, foot, fc = '#c0392b' } = o;
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = band; x.fillRect(0, 0, w, h * 0.2);
      tx(x, title, w * 0.05, h * 0.135, h * 0.095, '#ffffff', 900, 'left', w * 0.9);
      const top = 0.24, bot = foot ? 0.84 : 0.97, gap = (bot - top) / rows.length;
      rows.forEach((r, i) => tx(x, r, w * 0.06, h * (top + gap * (i + 0.66)), h * Math.min(0.075, gap * 0.56), '#2b2f3a', 700, 'left', w * 0.9));
      if (foot) { x.fillStyle = fc; x.fillRect(0, h * 0.86, w, h * 0.14); tx(x, foot, w / 2, h * 0.955, h * 0.08, '#ffffff', 900, 'center', w * 0.92); }
    };
    const label = (x, s, px, py, size, color, rot, maxW) => { x.save(); x.translate(px, py); x.rotate(rot); tx(x, s, 0, 0, size, color, 900, 'center', maxW); x.restore(); };

    // ---------- little models: corals, fish, a turtle, tanks and kit ----------
    function corals(g, cx, y, cz, w, d, n, seed, s = 1) {
      const r = seeded(seed);
      for (let i = 0; i < n; i++) {
        const px = cx + (r() - 0.5) * w, pz = cz + (r() - 0.5) * d, c = CC[Math.floor(r() * CC.length)], k = Math.floor(r() * 4);
        if (k === 0) for (let b = 0; b < 4; b++) { const a = b * 1.57 + r(), t = 0.35; P(g, cyl(0.02 * s, 0.03 * s, 0.28 * s, 5), c, px + Math.cos(a) * 0.05 * s, y + 0.13 * s, pz + Math.sin(a) * 0.05 * s, { rx: Math.sin(a) * t, rz: -Math.cos(a) * t }); }
        else if (k === 1) P(g, sph(0.12 * s, 10, 6), c, px, y + 0.02 * s, pz, { s: [1, 0.75, 1] });
        else if (k === 2) P(g, box(0.3 * s, 0.26 * s, 0.02 * s), c, px, y + 0.13 * s, pz, { ry: r() * 3 });
        else for (let b = 0; b < 3; b++) P(g, cyl(0.04 * s, 0.03 * s, (0.12 + b * 0.06) * s, 6), c, px + (b - 1) * 0.06 * s, y + (0.06 + b * 0.03) * s, pz + (b % 2) * 0.04 * s);
      }
    }
    function fishy(g, x, y, z, c, ry = 0, s = 1) {
      const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); g.add(m);
      P(m, sph(0.09, 10, 8), c, 0, 0, 0, { s: [1.4, 1, 0.5] });
      P(m, new THREE.ConeGeometry(0.06, 0.1, 6), shade(c, 0.85), -0.15, 0, 0, { rz: -H, s: [1, 1, 0.4] });
      return m;
    }
    function anemone(g, x, y, z, s = 1) {
      // a pink anemone, its tentacles swaying, with two anemonefish living in it
      const r = seeded(Math.round(x * 17 + z * 5) + 41);
      P(g, cyl(0.12 * s, 0.14 * s, 0.08 * s, 10), '#d96a8a', x, y + 0.04 * s, z);
      for (let i = 0; i < 18; i++) { const a = r() * 6.28, d = r() * 0.12 * s; P(g, cyl(0.012 * s, 0.018 * s, 0.16 * s, 5), '#f4a6c0', x + Math.cos(a) * d, y + 0.14 * s, z + Math.sin(a) * d, { rx: (r() - 0.5) * 0.6, rz: (r() - 0.5) * 0.6 }); }
      for (const [dx, dy, ry] of [[-0.12, 0.3, 0.4], [0.14, 0.24, 2.6]]) {
        const f = fishy(g, x + dx * s, y + dy * s, z, '#f28c28', ry, 0.7 * s);
        for (const bx of [0.02, -0.07]) P(f, box(0.025, 0.16, 0.05), '#ffffff', bx, 0, 0);
      }
    }
    function turtle(g, x, y, z, ry = 0, s = 1) {
      // a green sea turtle: domed shell, pale belly, a little head and four flippers (front is +z)
      const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); g.add(m);
      P(m, sph(0.5, 18, 12), '#6b7f3a', 0, 0, 0, { s: [0.85, 0.32, 1.1] });
      P(m, sph(0.46, 18, 12), '#e9dcae', 0, -0.06, 0, { s: [0.8, 0.2, 1.0] });
      for (const [px, pz] of [[0, 0.25], [0, -0.05], [0, -0.33], [-0.22, 0.12], [0.22, 0.12], [-0.22, -0.2], [0.22, -0.2]]) P(m, sph(0.1, 8, 6), '#8a9a48', px, 0.12, pz, { s: [1, 0.35, 1.1] });
      P(m, sph(0.14, 12, 10), '#7f9a5a', 0, 0.02, 0.62, { s: [0.9, 0.8, 1.2] });
      for (const sx of [-1, 1]) {
        P(m, box(0.55, 0.04, 0.18), '#7f9a5a', sx * 0.52, -0.02, 0.28, { ry: sx * -0.5 });
        P(m, box(0.22, 0.04, 0.14), '#7f9a5a', sx * 0.3, -0.04, -0.5, { ry: sx * 0.6 });
        P(m, sph(0.02, 6, 4), '#1d1d1d', sx * 0.07, 0.07, 0.72);
      }
      return m;
    }
    function aquarium(x, z, w, d, h) {
      // the big reef tank: a dark cabinet, sand, live rock, corals, an anemone with its fish, and a light in the hood
      const g = K.at(x, z), y0 = 0.55;
      P(g, box(w + 0.1, y0, d + 0.1), '#2b3a55', 0, y0 / 2, 0);
      P(g, box(w - 0.04, 0.08, d - 0.04), SAND, 0, y0 + 0.04, 0);
      for (const [px, s] of [[-1.3, 1.0], [0.2, 0.8], [1.5, 0.9]]) P(g, sph(0.3 * s, 10, 8), '#a89a86', px, y0 + 0.16, -0.1, { s: [1.5, 0.9, 1] });
      corals(g, 0, y0 + 0.08, 0, w - 0.4, d - 0.4, 22, 7, 1.2);
      anemone(g, 0.9, y0 + 0.08, 0.15, 1.1);
      const fr = seeded(23);
      for (let i = 0; i < 9; i++) fishy(g, (fr() - 0.5) * (w - 0.6), y0 + 0.5 + fr() * (h - 0.8), (fr() - 0.5) * (d - 0.4), ['#f2d24a', '#2fb3a3', '#f2884b', '#4d8ff0', '#b06fd8'][i % 5], fr() * 6, 0.8 + fr() * 0.5);
      const wtr = P(g, box(w - 0.04, h - 0.12, d - 0.04), tankM, 0, y0 + (h - 0.12) / 2, 0); wtr.castShadow = false;
      const gl = P(g, box(w, h, d), glassM, 0, y0 + h / 2, 0); gl.castShadow = false;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, box(0.05, h, 0.05), '#2b3a55', sx * (w / 2 - 0.02), y0 + h / 2, sz * (d / 2 - 0.02));
      P(g, box(w + 0.1, 0.14, d + 0.1), '#2b3a55', 0, y0 + h + 0.07, 0);
      P(g, box(w - 0.3, 0.02, d - 0.3), lightM, 0, y0 + h - 0.005, 0);
      sign(g, LL('红海珊瑚礁水族箱', 'Red Sea Reef Tank'), 1.9, 0.26, 0, 0.3, d / 2 + 0.06, { bg: BLUE, fg: '#ffffff' });
      K.solid(x, z, w + 0.1, d + 0.1);
    }
    function raceway(x, z, w, d, seed) {
      // an open nursery tank on legs: shallow seawater, little pieces of coral growing on a rack
      const g = K.at(x, z), h = 0.95, t = 0.05;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, box(0.06, h - 0.3, 0.06), '#9aa3ad', sx * (w / 2 - 0.1), (h - 0.3) / 2, sz * (d / 2 - 0.1));
      P(g, box(w, 0.04, d), '#2b3a55', 0, h - 0.3, 0);
      for (const s of [-1, 1]) { P(g, box(w, 0.3, t), '#2b3a55', 0, h - 0.15, s * (d / 2 - t / 2)); P(g, box(t, 0.3, d), '#2b3a55', s * (w / 2 - t / 2), h - 0.15, 0); }
      P(g, box(w - 0.2, 0.02, d - 0.2), '#e9eef0', 0, h - 0.24, 0);
      corals(g, 0, h - 0.24, 0, w - 0.4, d - 0.3, 16, seed, 0.55);
      const s = P(g, box(w - 0.1, 0.02, d - 0.1), surfM, 0, h - 0.05, 0); s.castShadow = false;
      sign(g, LL('珊瑚苗圃', 'Coral Nursery'), 1.3, 0.2, 0, h - 0.15, d / 2 + 0.01, { bg: BLUE, fg: '#ffffff' });
      K.solid(x, z, w, d);
    }
    function cylRack(x, z0, z1) {
      // a row of full dive cylinders, strapped upright along the wall
      const zc = (z0 + z1) / 2, L = z1 - z0, g = K.at(x, zc), n = Math.floor(L / 0.36);
      for (const y of [0.25, 0.95]) P(g, box(0.36, 0.06, L), '#6b7079', -0.12, y, 0);
      for (let i = 0; i < n; i++) {
        const pz = -L / 2 + 0.2 + i * (L - 0.4) / (n - 1), c = ['#f2b632', '#d9dee3', BLUE][i % 3];
        P(g, cyl(0.12, 0.12, 1.2, 12), c, 0, 0.62, pz);
        P(g, sph(0.12, 10, 6), c, 0, 1.22, pz, { s: [1, 0.6, 1] });
        P(g, box(0.09, 0.12, 0.09), '#2b2f3a', 0, 1.34, pz);
      }
      K.solid(x, zc, 0.6, L);
    }
    function scope(g, x, y, z, ry = 0) {
      // a microscope: base, pillar, stage, the tube angled up to the eyepiece
      const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
      P(m, box(0.2, 0.04, 0.26), '#2b2f3a', 0, 0.02, 0);
      P(m, box(0.05, 0.34, 0.06), '#e9eef0', 0, 0.19, -0.09);
      P(m, box(0.15, 0.02, 0.15), '#2b2f3a', 0, 0.14, 0.02);
      P(m, cyl(0.035, 0.035, 0.22, 10), '#e9eef0', 0, 0.3, -0.02, { rx: 0.45 });
      P(m, cyl(0.022, 0.022, 0.1, 8), '#2b2f3a', 0, 0.43, -0.07, { rx: -0.7 });
    }
    function jars(g, x, y, z, n, c = '#cfe9e0') { for (let i = 0; i < n; i++) { P(g, cyl(0.05, 0.05, 0.14, 10), c, x + i * 0.13, y + 0.07, z); P(g, cyl(0.052, 0.052, 0.03, 10), BLUE, x + i * 0.13, y + 0.155, z); } }
    function rail(x0, z0, x1, z1, y = 0) {
      // posts and two rails along an edge (for the eye only: the water round it is already out of bounds)
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.3)), g = K.at(0, 0);
      for (let i = 0; i <= n; i++) P(g, cyl(0.035, 0.035, 0.95, 6), '#b9c0c8', x0 + (x1 - x0) * i / n, y + 0.475, z0 + (z1 - z0) * i / n);
      for (const hh of [0.5, 0.95]) K.pipe(x0, y + hh, z0, x1, y + hh, z1, 0.025, BLUE);
    }
    function poleSign(x, z, text, bg = BLUE) {
      const g = K.at(x, z);
      P(g, cyl(0.04, 0.04, 1.6, 6), '#3b3f4a', 0, 0.8, 0);
      sign(g, text, 1.6, 0.32, 0, 1.6, 0.03, { bg, fg: '#ffffff' });
      sign(g, text, 1.6, 0.32, 0, 1.6, -0.03, { ry: Math.PI, bg, fg: '#ffffff' });
      K.round(x, z, 0.12);
    }
    function boat(x, z) {
      // the research boat, moored along the jetty with its bow out to sea (-z). It is built along its own +x.
      const g = K.at(x, z, H), L = 7.4, Wd = 2.5, hw = Wd / 2, hull = '#f4f7fa', fl = 0.5, wx = 4.4;
      P(g, box(L, 0.75, Wd), hull, L / 2, 0.125, 0);
      P(g, box(Wd / Math.SQRT2, 0.75, Wd / Math.SQRT2), hull, L, 0.125, 0, { ry: Math.PI / 4 });
      P(g, box(L + 0.02, 0.12, Wd + 0.02), BLUE, L / 2, 0.36, 0);
      P(g, box(Wd / Math.SQRT2 + 0.02, 0.12, Wd / Math.SQRT2 + 0.02), BLUE, L, 0.36, 0, { ry: Math.PI / 4 });
      P(g, box(L - 0.1, 0.04, Wd - 0.16), '#d8c9a8', L / 2, fl + 0.02, 0);
      for (const s of [-1, 1]) P(g, box(L, 0.3, 0.08), hull, L / 2, fl + 0.15, s * (hw - 0.04));
      P(g, box(0.08, 0.3, Wd), hull, 0.04, fl + 0.15, 0);
      // the wheelhouse, its windows, roof, mast and radar
      P(g, box(2.0, 1.25, 1.9), hull, wx, fl + 0.625, 0);
      P(g, box(2.02, 0.42, 1.92), '#253a4f', wx, fl + 1.0, 0);
      P(g, box(2.3, 0.1, 2.1), BLUE, wx, fl + 1.3, 0);
      P(g, cyl(0.04, 0.04, 1.3, 8), '#3b3f4a', wx + 0.6, fl + 1.95, 0);
      P(g, box(0.6, 0.06, 0.1), '#3b3f4a', wx + 0.6, fl + 2.45, 0);
      P(g, box(0.5, 0.06, 0.16), '#2b2f3a', wx - 0.4, fl + 1.42, 0);
      for (const s of [-1, 1]) sign(g, LL('科考船', 'Research Boat'), 1.3, 0.28, wx, fl + 0.4, s * 0.96, { ry: s > 0 ? 0 : Math.PI, bg: hull, fg: BLUE });
      // the blue-and-white flag that tells other boats: divers are down, keep clear
      const flagM = soft({ map: canvasTex(96, 64, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w / 2, h); c.fillStyle = '#1f4fa8'; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w, 0); c.lineTo(w * 0.72, h / 2); c.lineTo(w, h); c.lineTo(w / 2, h); c.fill(); }), side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 });
      P(g, new THREE.PlaneGeometry(0.6, 0.4), flagM, wx + 0.6, fl + 2.2, -0.32, { ry: H, noShadow: true });
      // dive cylinders racked on the open deck, a ladder over the stern for climbing back aboard
      P(g, box(0.1, 0.3, Wd - 0.4), '#6b7079', 1.6, fl + 0.5, 0);
      for (let i = 0; i < 4; i++) { const pz = -0.75 + i * 0.5; P(g, cyl(0.11, 0.11, 0.75, 10), i % 2 ? '#f2b632' : '#d9dee3', 1.75, fl + 0.4, pz); P(g, box(0.08, 0.1, 0.08), '#2b2f3a', 1.75, fl + 0.82, pz); }
      for (const s of [-1, 1]) P(g, box(0.05, 1.1, 0.05), '#b9c0c8', -0.08, fl - 0.2, s * 0.22);
      for (let i = 0; i < 4; i++) P(g, box(0.05, 0.04, 0.44), '#b9c0c8', -0.08, fl - 0.65 + i * 0.25, 0);
      for (const px of [1.0, 3.2, 5.6]) P(g, cyl(0.1, 0.1, 0.42, 10), '#ffffff', px, 0.42, -hw - 0.1);
      P(g, new THREE.TorusGeometry(0.2, 0.05, 8, 18), '#ff7a2d', wx - 1.02, fl + 0.7, 0, { ry: H });
      return g;
    }

    // ---------- the Discovery Hall: the reef tank, a school trip, a life-size turtle model ----------
    K.board(0, 2.75, 16.8, { ry: Math.PI, w: 5.4, h: 0.6, text: LL('红海海洋研究站 · 欢迎光临', 'Red Sea Marine Station · Welcome'), bg: BLUE, fg: '#ffffff' });
    aquarium(-4.2, 9.0, 4.6, 1.2, 1.7);
    [[-5.4, 10.6, 3.0], [-4.5, 10.8, 3.2], [-3.5, 10.7, -3.0]].forEach(([x, z, ry], i) => A.stander(x, z, ry, D.kids[i], { arms: i === 1 ? 0.9 : -0.3, nod: -0.25 }));
    A.stander(-2.6, 11.3, 2.7, D.teacher, { arms: -0.5, nod: -0.1 });
    {
      const g = K.at(4.4, 9.8);
      P(g, box(2.4, 0.5, 1.8), '#d8cdb8', 0, 0.25, 0);
      P(g, box(2.5, 0.06, 1.9), '#b9ab90', 0, 0.53, 0);
      turtle(g, 0, 0.72, 0, 0.5, 1.2);
      sign(g, LL('绿海龟模型 · 它们吃海草', 'Green Turtle Model · It Eats Seagrass'), 2.0, 0.24, 0, 0.27, 0.912, { bg: '#f4ead0', fg: DEEP });
      K.solid(4.4, 9.8, 2.4, 1.8);
      K.posts(3.0, 11.2, 5.8, 11.2, BLUE);
    }
    K.board(7.84, 1.75, 15.2, { ry: -H, w: 2.6, h: 1.6, draw: card(LL('珊瑚礁守则', 'Reef Rules'), [LL('只看不摸', "Look, don't touch"), LL('不要站在珊瑚上', 'Never stand on coral'), LL('不喂鱼', "Don't feed the fish"), LL('垃圾带回家', 'Take your rubbish home')], { foot: LL('一起守护红海', "Let's look after the Red Sea"), fc: '#2f9e5b' }) });
    K.board(-7.84, 1.8, 15.2, { ry: H, w: 2.6, h: 1.8, draw: (x, w, h) => {
      // where is the Red Sea? A long, narrow sea between Africa and Arabia, the canal at its top
      x.fillStyle = '#2f8fb3'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#e3cf9c';
      x.beginPath(); x.moveTo(0, h * 0.2); x.lineTo(w * 0.42, h * 0.2); x.lineTo(w * 0.44, h * 0.34); x.lineTo(w * 0.56, h * 0.62); x.lineTo(w * 0.72, h * 0.92); x.lineTo(w * 0.72, h); x.lineTo(0, h); x.fill();
      x.beginPath(); x.moveTo(w * 0.5, h * 0.2); x.lineTo(w, h * 0.2); x.lineTo(w, h); x.lineTo(w * 0.83, h); x.lineTo(w * 0.81, h * 0.88); x.lineTo(w * 0.65, h * 0.58); x.lineTo(w * 0.53, h * 0.36); x.fill();
      x.strokeStyle = '#2f8fb3'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.48, h * 0.34); x.lineTo(w * 0.46, h * 0.2); x.stroke();
      x.fillStyle = 'rgba(15,42,58,0.85)'; x.fillRect(0, 0, w, h * 0.13);
      tx(x, LL('红海在哪里？', 'Where is the Red Sea?'), w / 2, h * 0.095, h * 0.075, '#ffffff', 900, 'center', w * 0.9);
      tx(x, LL('地中海', 'Mediterranean Sea'), w / 2, h * 0.18, h * 0.05, '#ffffff', 800, 'center', w * 0.9);
      tx(x, LL('非洲', 'Africa'), w * 0.2, h * 0.62, h * 0.07, '#7a5a3c', 900, 'center', w * 0.36);
      tx(x, LL('阿拉伯半岛', 'Arabia'), w * 0.84, h * 0.45, h * 0.06, '#7a5a3c', 900, 'center', w * 0.3);
      label(x, LL('红海', 'Red Sea'), w * 0.62, h * 0.64, h * 0.055, '#ffffff', 1.1, h * 0.5);
      tx(x, LL('苏伊士运河', 'Suez Canal'), w * 0.5, h * 0.28, h * 0.04, '#1d3c44', 800, 'left', w * 0.4);
      x.fillStyle = '#e0393e'; x.beginPath(); x.arc(w * 0.47, h * 0.47, h * 0.025, 0, 7); x.fill();
      tx(x, LL('研究站', 'Station'), w * 0.44, h * 0.49, h * 0.045, '#e0393e', 900, 'right', w * 0.3);
    } });
    K.plant(7.2, 7.9); K.plant(-7.3, 7.9);
    K.bench(-4.4, 15.9, { w: 2.4, color: '#a87d55' });

    // ---------- the Dive Locker: wetsuits, full cylinders, the buddy check, first aid and oxygen ----------
    A.costumes(-19.4, 16.25, 3.4, ['#1d2a3a', '#2b3a55', BLUE, '#1d2a3a', '#2b3a55', '#1d2a3a']);
    A.costumes(-14.6, 16.25, 3.4, ['#2b3a55', '#1d2a3a', '#2b3a55', BLUE, '#1d2a3a', '#2b3a55']);
    cylRack(-21.45, 8.4, 13.8);
    K.board(-21.86, 2.25, 11.1, { ry: H, w: 2.4, h: 0.4, text: LL('气瓶 · 已充满', 'Cylinders · Full'), bg: BLUE, fg: '#ffffff' });
    for (const [bx, seed] of [[-16.4, 3], [-12.4, 9]]) {
      // a gear bench: jackets, masks and fins laid out ready
      const g = K.bench(bx, 12.0, { w: 2.8, color: '#a87d55' }), r = seeded(seed);
      for (let i = 0; i < 3; i++) {
        const px = -1.0 + i * 0.95;
        P(g, box(0.5, 0.1, 0.42), r() < 0.5 ? '#1d2a3a' : BLUE, px, 0.54, 0);
        P(g, box(0.18, 0.08, 0.1), '#2b2f3a', px + 0.32, 0.53, 0.1);
        P(g, box(0.14, 0.05, 0.05), '#9fd8ff', px + 0.32, 0.58, 0.16);
        P(g, box(0.12, 0.02, 0.38), r() < 0.5 ? '#f2b632' : '#2b2f3a', px - 0.1, 0.5, 0.18, { ry: 0.3 });
      }
    }
    A.stander(-19.0, 13.9, 0.4, D.suit1, { arms: -0.5 });
    A.stander(-13.2, 14.6, -0.5, D.suit2, { arms: 0.6, nod: -0.1 });
    for (const [x, z] of [[-9.4, 15.7], [-10.7, 15.7]]) { const g = K.at(x, z); P(g, cyl(0.45, 0.4, 0.55, 16), '#3a8fd0', 0, 0.275, 0); P(g, cyl(0.4, 0.4, 0.02, 16), surfM, 0, 0.5, 0); K.round(x, z, 0.46); }
    K.board(-10.05, 1.5, 16.84, { ry: Math.PI, w: 2.2, h: 0.36, text: LL('淡水冲洗', 'Fresh-Water Rinse'), bg: '#3a8fd0', fg: '#ffffff' });
    {
      const g = K.cabinet(-8.5, 8.4, { ry: -H, w: 1.2, h: 0.95, d: 0.5, color: '#e9eef0' });
      P(g, box(0.5, 0.3, 0.3), '#c0392b', -0.3, 1.1, 0); P(g, box(0.2, 0.06, 0.02), '#ffffff', -0.3, 1.1, 0.16); P(g, box(0.06, 0.2, 0.02), '#ffffff', -0.3, 1.1, 0.16);
      P(g, box(0.5, 0.3, 0.3), '#f4f7fa', 0.3, 1.1, 0); P(g, cyl(0.06, 0.06, 0.3, 8), '#5aac5f', 0.3, 1.1, 0.12, { rz: H });
    }
    K.board(-8.16, 1.75, 8.4, { ry: -H, w: 1.9, h: 0.36, text: LL('急救箱 · 急救氧气', 'First Aid · Emergency Oxygen'), bg: '#c0392b', fg: '#ffffff' });
    K.board(-19.2, 1.75, 7.16, { w: 3.0, h: 1.8, draw: card(LL('潜伴检查 · 每次下水前', 'Buddy Check · Before Every Dive'), [
      LL('① 浮力背心：能充气，也能放气', '① Jacket: fills with air and lets it out'), LL('② 配重：重量合适，能很快解开', '② Weights: the right amount, quick to release'),
      LL('③ 扣带：全部扣好，知道怎么解开', '③ Buckles: all done up, and you know how to undo them'), LL('④ 气瓶：阀门打开，气是满的', '④ Air: turned on and full'),
      LL('⑤ 最后：面镜、脚蹼，互相比“OK”', '⑤ Last: mask, fins, then OK signs'),
    ], { foot: LL('没有潜伴，不许下水！', 'No buddy, no dive!') }) });
    K.board(-11.2, 1.75, 7.16, { w: 2.6, h: 1.5, draw: card(LL('今天的潜水计划', "Today's Dive Plan"), [
      LL('地点：家门口的礁盘', 'Site: the house reef'), LL('最深：12 米 · 时间：45 分钟', 'Deepest: 12 m · Time: 45 minutes'),
      LL('任务：沿调查线数鱼、拍珊瑚', 'Job: count fish and photograph coral'), LL('安全停留：5 米处停 3 分钟', 'Safety stop: 3 minutes at 5 m'),
    ], { band: '#2b3a55' }) });

    // ---------- Boat Prep: life jackets, the survey kit, the boat-day checklist, the weather ----------
    A.costumes(18.8, 16.25, 3.4, ['#ff7a2d', '#f2b632', '#ff7a2d', '#f2b632', '#ff7a2d']);
    A.costumes(13.4, 16.25, 3.0, ['#f2b632', '#ff7a2d', '#f2b632', '#ff7a2d']);
    K.board(16.1, 2.55, 16.84, { ry: Math.PI, w: 2.6, h: 0.36, text: LL('救生衣 · 人人都要穿', 'Life Jackets · For Everyone'), bg: '#ff7a2d', fg: '#ffffff' });
    K.shelf(21.5, 12.2, { ry: -H, w: 3.2, fill: 'boxes' });
    K.table(15.2, 11.2, { w: 3.4, d: 1.1, color: '#e9eef0', items: (g, h) => {
      // the survey kit: tape reels, slates and pencils, a photo frame (quadrat), camera housings, temperature loggers
      for (const px of [-1.35, -0.95]) { P(g, cyl(0.15, 0.15, 0.06, 14), '#f2d21b', px, h + 0.15, -0.2, { rx: H }); P(g, box(0.04, 0.22, 0.04), '#2b2f3a', px, h + 0.11, -0.16); }
      for (let i = 0; i < 3; i++) P(g, box(0.3, 0.01, 0.4), '#ffffff', -0.45 + i * 0.08, h + 0.01 + i * 0.012, 0.15, { ry: 0.1 * i });
      for (const [a, b, c, d] of [[0.2, 0.05, 0.75, 0.05], [0.2, 0.55, 0.75, 0.55], [0.2, 0.05, 0.2, 0.55], [0.75, 0.05, 0.75, 0.55]]) P(g, box(Math.abs(c - a) + 0.03, 0.03, Math.abs(d - b) + 0.03), '#ffffff', (a + c) / 2, h + 0.02, (b + d) / 2 - 0.3);
      for (const px of [1.0, 1.4]) { P(g, box(0.28, 0.2, 0.22), '#2b2f3a', px, h + 0.1, 0.1); P(g, cyl(0.08, 0.08, 0.06, 12), '#9fd8ff', px, h + 0.1, 0.24, { rx: H }); }
      for (let i = 0; i < 4; i++) P(g, cyl(0.03, 0.03, 0.14, 8), '#f2884b', 1.1 + i * 0.1, h + 0.03, -0.35, { rz: H });
    } });
    K.board(11.0, 1.75, 7.16, { w: 2.6, h: 1.6, draw: card(LL('出海清单', 'Boat Day Checklist'), [
      LL('✓ 天气和海浪', '✓ Weather and waves'), LL('✓ 每人一件救生衣', '✓ A life jacket for everyone'), LL('✓ 急救箱和急救氧气', '✓ First aid kit and oxygen'),
      LL('✓ 无线电和潜水旗', '✓ Radio and diving flag'), LL('✓ 回到船上清点人数', '✓ Head count back on board'),
    ], { band: '#ff7a2d' }) });
    K.board(18.4, 1.8, 7.16, { w: 2.6, h: 1.5, glow: 0.35, draw: (x, w, h) => {
      x.fillStyle = '#123247'; x.fillRect(0, 0, w, h);
      tx(x, LL('今天的天气 · 海况', "Today's Weather · Sea"), w * 0.05, h * 0.17, h * 0.1, '#ffffff', 900, 'left', w * 0.9);
      x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(w * 0.15, h * 0.5, h * 0.13, 0, 7); x.fill();
      x.strokeStyle = '#ffd27a'; x.lineWidth = 3;
      for (let k = 0; k < 8; k++) { const a = k * 0.785; x.beginPath(); x.moveTo(w * 0.15 + Math.cos(a) * h * 0.17, h * 0.5 + Math.sin(a) * h * 0.17); x.lineTo(w * 0.15 + Math.cos(a) * h * 0.22, h * 0.5 + Math.sin(a) * h * 0.22); x.stroke(); }
      [LL('风：微风', 'Wind: light'), LL('浪：小', 'Waves: small'), LL('水温：27°C', 'Water: 27°C'), LL('水下看得很清楚', 'Clear water underwater')].forEach((s, i) => tx(x, s, w * 0.33, h * (0.34 + i * 0.13), h * 0.075, '#e8f4f8', 700, 'left', w * 0.64));
      x.fillStyle = '#2f9e5b'; x.fillRect(0, h * 0.84, w, h * 0.16);
      tx(x, LL('✓ 可以出海', '✓ Good to go out'), w / 2, h * 0.95, h * 0.085, '#ffffff', 900, 'center', w * 0.9);
    } });
    K.machine(21.2, 8.6, { ry: -H, w: 1.4, h: 1.3, d: 0.8, color: '#d9dde2', panel: BLUE });
    K.board(21.86, 1.75, 8.6, { ry: -H, w: 1.4, h: 0.3, text: LL('空气压缩机', 'Air Compressor'), bg: '#2b3a55', fg: '#ffffff' });
    A.crate(9.4, 15.9, 1.1, 0.7, 0.8, 0, LL('浮潜装备', 'Snorkel Kit'));

    // ---------- the Wet Lab: the coral nursery, a chiller, the ID station ----------
    raceway(-18.2, 3.4, 4.4, 1.1, 5); raceway(-18.2, 0.6, 4.4, 1.1, 13);
    K.pipe(-20.7, 2.55, 0.0, -20.7, 2.55, 6.0, 0.07, '#7fb8c9');
    for (const z of [3.4, 0.6]) K.pipe(-20.7, 2.55, z, -20.2, 1.05, z, 0.04, '#7fb8c9');
    K.machine(-21.2, 5.9, { ry: H, w: 1.2, h: 1.3, d: 0.8, color: '#d9dde2', panel: BLUE });
    K.board(-21.86, 1.75, 5.9, { ry: H, w: 1.6, h: 0.3, text: LL('海水冷却机', 'Seawater Chiller'), bg: '#2b3a55', fg: '#ffffff' });
    K.sink(-8.45, 5.4, { ry: -H, w: 1.0 });
    K.table(-10.8, -3.2, { w: 2.6, d: 0.7, color: '#f4f6f7', items: (g, h) => { jars(g, -1.0, h, -0.1, 5); P(g, box(0.4, 0.2, 0.3), '#d9dde2', 0.7, h + 0.1, 0); P(g, box(0.3, 0.01, 0.2), '#9fd8ff', 0.7, h + 0.205, 0.04); } });
    K.table(-19.6, -3.0, { w: 2.4, d: 0.7, color: '#f4f6f7', items: (g, h) => {
      // the ID station: fish cards spread out, a magnifier, a tablet with the guidebook
      ['#2fb3a3', '#f28c28', '#f2d24a', '#8a5a3c', '#b06fd8', '#4d8ff0'].forEach((c, i) => { P(g, box(0.22, 0.01, 0.16), '#ffffff', -0.9 + i * 0.28, h + 0.01, 0.05, { ry: (i % 2 ? 0.1 : -0.08) }); P(g, sph(0.05, 8, 6), c, -0.9 + i * 0.28, h + 0.025, 0.05, { s: [1.4, 0.3, 0.8] }); });
      P(g, cyl(0.1, 0.1, 0.02, 14), '#9fd8ff', 0.85, h + 0.02, -0.12); P(g, box(0.04, 0.02, 0.2), '#2b2f3a', 0.85, h + 0.02, 0.06);
    } });
    K.board(-19.6, 1.85, -3.84, { w: 2.6, h: 1.4, draw: (x, w, h) => {
      x.fillStyle = '#f6fbfc'; x.fillRect(0, 0, w, h);
      x.fillStyle = BLUE; x.fillRect(0, 0, w, h * 0.18);
      tx(x, LL('红海生物图鉴', 'Red Sea ID Cards'), w * 0.05, h * 0.13, h * 0.1, '#ffffff', 900, 'left', w * 0.9);
      [['#2fb3a3', LL('鹦嘴鱼', 'Parrotfish')], ['#f28c28', LL('小丑鱼', 'Anemonefish')], ['#e9b8a8', LL('狮子鱼', 'Lionfish')], ['#f2d24a', LL('蝴蝶鱼', 'Butterflyfish')], ['#8a5a3c', LL('石斑鱼', 'Grouper')], ['#7d8f3a', LL('海鳝', 'Moray Eel')]].forEach(([c, s], i) => {
        const cx = w * (0.18 + (i % 3) * 0.32), cy = h * (0.42 + Math.floor(i / 3) * 0.36);
        x.fillStyle = c;
        if (i === 5) { x.strokeStyle = c; x.lineWidth = h * 0.06; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - w * 0.1, cy + h * 0.04); x.quadraticCurveTo(cx, cy - h * 0.08, cx + w * 0.1, cy); x.stroke(); }
        else { x.beginPath(); x.ellipse(cx, cy, w * 0.08, h * (i === 3 ? 0.09 : 0.06), 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx + w * 0.07, cy); x.lineTo(cx + w * 0.12, cy - h * 0.06); x.lineTo(cx + w * 0.12, cy + h * 0.06); x.fill(); }
        x.fillStyle = '#1d1d1d'; x.beginPath(); x.arc(cx - w * 0.05, cy - h * 0.015, h * 0.012, 0, 7); x.fill();
        tx(x, s, cx, cy + h * 0.15, h * 0.07, DEEP, 800, 'center', w * 0.3);
      });
    } });

    // ---------- the Data Room: the reef health map on the video wall, analysts at their desks ----------
    K.board(1.4, 1.75, -3.84, { w: 7.6, h: 2.3, glow: 0.45, frame: '#1d2a3a', draw: (x, w, h) => {
      x.fillStyle = '#0f2a3a'; x.fillRect(0, 0, w, h);
      tx(x, LL('珊瑚礁健康地图', 'Reef Health Map'), w * 0.02, h * 0.1, h * 0.075, '#ffffff', 900, 'left', w * 0.5);
      const mx = w * 0.02, my = h * 0.15, mw = w * 0.58, mh = h * 0.8;
      x.fillStyle = '#1f6f9a'; x.fillRect(mx, my, mw, mh);
      x.fillStyle = '#d9c79a'; x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + mw * 0.3, my); x.bezierCurveTo(mx + mw * 0.2, my + mh * 0.3, mx + mw * 0.36, my + mh * 0.6, mx + mw * 0.22, my + mh); x.lineTo(mx, my + mh); x.fill();
      for (const [u, v2, c, n] of [[0.33, 0.12, '#5fd38d', 'A'], [0.3, 0.32, '#5fd38d', 'B'], [0.37, 0.5, '#f2c230', 'C'], [0.34, 0.7, '#e0574b', 'D'], [0.27, 0.9, '#5fd38d', 'E']]) {
        x.fillStyle = c; x.beginPath(); x.ellipse(mx + mw * u, my + mh * v2, mw * 0.06, mh * 0.06, 0.4, 0, 7); x.fill();
        tx(x, n, mx + mw * u + mw * 0.08, my + mh * v2 + h * 0.025, h * 0.06, '#ffffff', 900);
      }
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(mx + mw * 0.21, my + mh * 0.42, h * 0.022, 0, 7); x.fill();
      tx(x, LL('研究站', 'Station'), mx + mw * 0.03, my + mh * 0.52, h * 0.05, '#0f2a3a', 800, 'left', mw * 0.2);
      [['#5fd38d', LL('健康', 'Healthy')], ['#f2c230', LL('要留意', 'Keep watching')], ['#e0574b', LL('需要帮助', 'Needs help')]].forEach(([c, s], i) => {
        const ly = my + mh * (0.12 + i * 0.11);
        x.fillStyle = c; x.fillRect(mx + mw * 0.66, ly - h * 0.035, h * 0.045, h * 0.045);
        tx(x, s, mx + mw * 0.66 + h * 0.07, ly, h * 0.045, '#ffffff', 700, 'left', mw * 0.3);
      });
      const cx0 = w * 0.64, cy0 = h * 0.24, cw = w * 0.34, ch = h * 0.64;
      tx(x, LL('水温（每小时记一次）', 'Water temperature (every hour)'), cx0, h * 0.18, h * 0.05, '#9fd8ff', 700, 'left', cw);
      x.strokeStyle = 'rgba(255,255,255,0.2)'; x.lineWidth = 1;
      for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(cx0, cy0 + ch * i / 4); x.lineTo(cx0 + cw, cy0 + ch * i / 4); x.stroke(); }
      x.strokeStyle = '#e0574b'; x.setLineDash([8, 6]); x.lineWidth = 2; x.beginPath(); x.moveTo(cx0, cy0 + ch * 0.25); x.lineTo(cx0 + cw, cy0 + ch * 0.25); x.stroke(); x.setLineDash([]);
      tx(x, LL('珊瑚白化风险', 'Bleaching risk'), cx0 + cw, cy0 + ch * 0.2, h * 0.045, '#ff8a7f', 700, 'right', cw * 0.6);
      x.strokeStyle = '#ffd27a'; x.lineWidth = 3; x.beginPath();
      for (let i = 0; i <= 40; i++) { const t = i / 40; x.lineTo(cx0 + cw * t, cy0 + ch * (0.85 - 0.5 * t - 0.05 * Math.sin(t * 25))); }
      x.stroke();
    } });
    A.worker(-2.6, -0.2, 0, [[-0.45, D.an1], [0.45, D.an2]], { w: 1.9, pc: 'chart', two: 'map' });
    A.worker(2.6, -0.2, 0, [[-0.45, D.an3], [0.45, null]], { w: 1.9, pc: 'map', two: 'chart' });
    A.worker(-2.6, 3.6, 0, [[-0.45, null], [0.45, null]], { w: 1.9, pc: 'chart' });
    A.worker(2.6, 3.6, 0, [[-0.45, null], [0.45, D.an4]], { w: 1.9, pc: 'map', two: 'code' });
    K.plant(-7.3, -1.6); K.plant(7.2, 6.2);

    // ---------- the Microscope Lab: plankton under the lens, samples in jars, the fridge, a plankton net ----------
    K.table(-17.6, -16.15, { w: 4.0, d: 0.9, color: '#f4f6f7', items: (g, h) => { scope(g, -0.8, h, 0.05); scope(g, 1.0, h, 0.05); jars(g, -1.75, h, -0.2, 4); jars(g, 1.4, h, -0.25, 3, '#e0f0c8'); } });
    A.seat(-18.4, -15.05, Math.PI, D.lab, { arms: -1.0, nod: 0.3 });
    A.seat(-16.6, -15.05, Math.PI, null);
    K.board(-17.6, 2.15, -16.84, { w: 3.4, h: 1.6, glow: 0.35, draw: (x, w, h) => {
      x.fillStyle = '#0d1b24'; x.fillRect(0, 0, w, h);
      const cx = w * 0.3, cy = h * 0.52, R = h * 0.42;
      x.fillStyle = '#d6efe6'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      const r = seeded(77);
      x.strokeStyle = '#3f8f6a'; x.lineWidth = 2;
      for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * R * 0.75, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d; x.save(); x.translate(px, py); x.rotate(r() * 3); x.strokeRect(-9, -3, 18, 6); x.restore(); }
      x.fillStyle = 'rgba(200,120,60,0.85)';
      for (let i = 0; i < 3; i++) { const a = r() * 6.28, d = r() * R * 0.6, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d; x.beginPath(); x.ellipse(px, py, 9, 5, a, 0, 7); x.fill(); x.strokeStyle = 'rgba(200,120,60,0.85)'; x.beginPath(); x.moveTo(px - 6, py); x.lineTo(px - 16, py - 8); x.moveTo(px - 6, py); x.lineTo(px - 16, py + 6); x.stroke(); }
      x.strokeStyle = '#2b2f3a'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
      tx(x, LL('显微镜下的一滴海水', 'A drop of seawater, magnified'), w * 0.58, h * 0.2, h * 0.075, '#ffffff', 900, 'left', w * 0.4);
      [LL('硅藻：会晒太阳的小藻类', 'Diatoms: tiny algae'), LL('桡足类：小小的甲壳动物', 'Copepods: tiny crustaceans'), LL('还有鱼宝宝和珊瑚宝宝', 'Plus baby fish and corals')].forEach((s, i) => tx(x, s, w * 0.58, h * (0.42 + i * 0.16), h * 0.055, '#cfe9e0', 700, 'left', w * 0.4));
    } });
    K.shelf(-21.5, -11.0, { ry: H, w: 3.0, fill: 'bottles' });
    { const g = K.fridge(-21.45, -7.0, { ry: H }); sign(g, LL('样本冰箱', 'Sample Fridge'), 0.7, 0.18, 0, 1.75, 0.39, { bg: BLUE, fg: '#ffffff' }); }
    K.table(-12.4, -16.15, { w: 2.6, d: 0.9, color: '#f4f6f7', items: (g, h) => { jars(g, -1.0, h, 0.1, 6, '#e8f4f8'); P(g, box(0.36, 0.12, 0.3), '#3b3f4a', 0.8, h + 0.06, 0); P(g, box(0.3, 0.02, 0.24), '#d9dde2', 0.8, h + 0.13, 0); } });
    {
      // a plankton net hanging on its stand: a ring, a fine cone of mesh, a little jar at the bottom
      const g = K.at(-9.1, -15.9);
      P(g, cyl(0.03, 0.03, 2.3, 6), '#3b3f4a', -0.35, 1.15, 0); P(g, box(0.4, 0.04, 0.04), '#3b3f4a', -0.17, 2.28, 0);
      P(g, new THREE.TorusGeometry(0.28, 0.02, 6, 20), '#b9c0c8', 0, 2.05, 0, { rx: H });
      P(g, new THREE.ConeGeometry(0.28, 1.1, 16, 1, true), netM, 0, 1.5, 0, { rx: Math.PI });
      P(g, cyl(0.06, 0.06, 0.16, 10), '#cfe9e0', 0, 0.87, 0);
      sign(g, LL('浮游生物网', 'Plankton Net'), 0.9, 0.2, 0, 0.5, 0.1, { bg: BLUE, fg: '#ffffff' });
      K.round(-9.1, -15.9, 0.42);
    }

    // ---------- the Briefing Room: the week's plan, the marine park map, a meeting table ----------
    K.table(0, -11.0, { w: 4.4, d: 1.6, color: '#8a6a4a', leg: '#5d4a3a', items: (g, h) => {
      P(g, box(1.1, 0.01, 0.8), '#cfe9f2', -0.4, h + 0.01, 0); P(g, box(0.6, 0.01, 0.4), '#5fd38d', -0.5, h + 0.016, 0.05);
      for (const [px, pz] of [[1.2, 0.4], [1.5, -0.3], [-1.6, 0.35]]) P(g, cyl(0.04, 0.035, 0.1, 8), '#ffffff', px, h + 0.05, pz);
      P(g, box(0.3, 0.01, 0.22), '#ffffff', 0.7, h + 0.01, -0.3, { ry: 0.3 });
    } });
    for (const x of [-1.4, 0, 1.4]) K.chair(x, -9.55, Math.PI, '#3b4a5f');
    A.seat(-1.4, -12.45, 0, D.vol, { arms: -0.6, nod: 0.1 }); K.chair(0, -12.45, 0, '#3b4a5f'); A.seat(1.4, -12.45, 0, D.guard, { arms: -0.8 });
    K.board(0, 1.8, -16.84, { w: 4.6, h: 2.0, draw: (x, w, h) => {
      x.fillStyle = '#fbfaf3'; x.fillRect(0, 0, w, h);
      x.fillStyle = BLUE; x.fillRect(0, 0, w, h * 0.16);
      tx(x, LL('珊瑚礁保护周 · 计划', 'Reef Protection Week · Plan'), w * 0.03, h * 0.115, h * 0.085, '#ffffff', 900, 'left', w * 0.94);
      [LL('周一', 'Mon'), LL('周二', 'Tue'), LL('周三', 'Wed'), LL('周四', 'Thu'), LL('周五', 'Fri')].forEach((d, i) => {
        const cx = w * (0.03 + i * 0.19); x.strokeStyle = '#c9d3d6'; x.lineWidth = 2; x.strokeRect(cx, h * 0.2, w * 0.18, h * 0.76);
        tx(x, d, cx + w * 0.09, h * 0.29, h * 0.07, DEEP, 800, 'center', w * 0.16);
      });
      [[0, 0, LL('读水温', 'Loggers'), '#fbe27a'], [1, 0, LL('修浮标', 'Fix buoy'), '#9fd8ff'], [2, 0, LL('礁盘调查', 'Survey'), '#b8f0c8'], [3, 0, LL('礁盘调查', 'Survey'), '#b8f0c8'], [4, 0, LL('清沙滩', 'Beach clean'), '#ffc2b8'], [0, 1, LL('讲座', 'Talk'), '#e0c8ff'], [3, 1, LL('写报告', 'Report'), '#fbe27a']].forEach(([d, row, s, c]) => {
        const px = w * (0.04 + d * 0.19), py = h * (0.38 + row * 0.28);
        x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(px + 3, py + 3, w * 0.16, h * 0.22); x.fillStyle = c; x.fillRect(px, py, w * 0.16, h * 0.22);
        tx(x, s, px + w * 0.08, py + h * 0.135, h * 0.065, '#2b2f3a', 800, 'center', w * 0.15);
      });
    } });
    K.board(-7.84, 1.75, -14.5, { ry: H, w: 2.6, h: 1.7, draw: (x, w, h) => {
      // the national park at the southern tip of Sinai: the land, the no-fishing zone, mooring buoys at the dive sites
      x.fillStyle = '#2f8fb3'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#e3cf9c'; x.beginPath(); x.moveTo(w * 0.12, 0); x.lineTo(w * 0.88, 0); x.lineTo(w * 0.62, h * 0.42); x.lineTo(w * 0.5, h * 0.6); x.lineTo(w * 0.42, h * 0.46); x.closePath(); x.fill();
      x.strokeStyle = '#5fd38d'; x.lineWidth = 5; x.setLineDash([10, 7]); x.beginPath(); x.ellipse(w * 0.52, h * 0.55, w * 0.25, h * 0.26, 0, 0, 7); x.stroke(); x.setLineDash([]);
      for (const [u, v] of [[0.32, 0.66], [0.68, 0.62], [0.52, 0.76]]) { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(w * u, h * v, 6, 0, 7); x.fill(); x.fillStyle = '#f28c28'; x.beginPath(); x.arc(w * u, h * v, 3, 0, 7); x.fill(); }
      tx(x, LL('西奈半岛', 'Sinai'), w * 0.5, h * 0.18, h * 0.08, '#7a5a3c', 900, 'center', w * 0.4);
      x.fillStyle = 'rgba(15,42,58,0.85)'; x.fillRect(0, h * 0.82, w, h * 0.18);
      tx(x, LL('绿线：禁止捕鱼区 · 白点：系泊浮标', 'Green line: no fishing · White dots: buoys'), w / 2, h * 0.935, h * 0.06, '#ffffff', 800, 'center', w * 0.94);
    } });
    K.shelf(5.6, -16.5, { w: 2.2, fill: 'files' });
    K.plant(-7.3, -16.3); K.plant(7.3, -16.3);

    // ---------- the Jetty: the quay, the sea and its reef, the jetty, the research boat, a mooring buoy ----------
    const seaM = soft({ roughness: 0.15, metalness: 0.1, map: canvasTex(420, 820, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#62cbd9'); gr.addColorStop(0.35, '#2f9fc0'); gr.addColorStop(1, '#1f6f9a');
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
      const r = seeded(31);
      for (let i = 0; i < 30; i++) { const px = w * (0.2 + r() * 0.7), py = h * r(), rr = 14 + r() * 30; x.fillStyle = ['rgba(110,150,110,0.35)', 'rgba(210,120,110,0.28)', 'rgba(235,215,165,0.3)'][i % 3]; x.beginPath(); x.ellipse(px, py, rr, rr * (0.6 + r() * 0.5), r() * 3, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,0.3)'; x.lineWidth = 3; x.lineCap = 'round';
      for (let i = 0; i < 70; i++) { const px = r() * (w - 40), py = r() * h, l = 14 + r() * 26; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l / 2, py - 6, px + l, py); x.stroke(); }
    }) });
    P(K.at(0, 0), new THREE.PlaneGeometry(10.5, 20.5), seaM, 16.75, 0.03, -6.75, { rx: -H, noShadow: true });
    P(K.at(0, 0), box(0.22, 0.14, 20.5), '#b9c0c8', 11.5, 0.07, -6.75);
    P(K.at(0, 0), box(3.5, 0.14, 0.22), '#b9c0c8', 13.25, 0.07, 3.5); P(K.at(0, 0), box(5, 0.14, 0.22), '#b9c0c8', 19.5, 0.07, 3.5);
    K.posts(11.38, -16.6, 11.38, 3.3, BLUE); K.posts(11.5, 3.38, 14.85, 3.38, BLUE); K.posts(17.15, 3.38, 21.7, 3.38, BLUE);
    // the water is out of bounds, but for the jetty
    K.solid(13.25, -6.75, 3.5, 20.5); K.solid(19.5, -6.75, 5, 20.5); K.solid(16, -13.25, 2, 7.5);
    {
      const g = K.at(16, 0), wood = '#b98e55', dk = '#7a5a3c';
      P(g, box(2, 0.06, Math.hypot(1, 0.3)), wood, 0, 0.13, 3.0, { rx: Math.atan2(0.3, 1) });
      P(g, box(2, 0.08, 12), wood, 0, 0.26, -3.5);
      for (let pz = 2.3; pz > -9.4; pz -= 0.45) P(g, box(2, 0.006, 0.03), dk, 0, 0.303, pz, { noShadow: true });
      for (const pz of [2.2, -1.8, -5.6, -9.3]) for (const sx of [-0.95, 0.95]) P(g, cyl(0.1, 0.1, 0.8, 8), dk, sx, 0.0, pz);
      rail(15.08, 2.4, 15.08, -9.42, 0.3);
      rail(16.92, 2.4, 16.92, -1.2, 0.3); rail(16.92, -3.6, 16.92, -9.42, 0.3);
      rail(15.08, -9.42, 16.92, -9.42, 0.3);
      P(g, new THREE.TorusGeometry(0.22, 0.06, 8, 18), '#ff7a2d', -0.4, 1.0, -9.48);
    }
    boat(18.75, 0.3);
    A.standOn(18.6, -2.6, -2.2, D.crew, { arms: -0.6, nod: 0.1 }, 0.52);
    { const g = K.at(13.6, -8.0); P(g, sph(0.32, 14, 10), '#ffffff', 0, 0.1, 0); P(g, cyl(0.33, 0.33, 0.08, 14), BLUE, 0, 0.12, 0); P(g, new THREE.TorusGeometry(0.08, 0.025, 6, 12), '#3b3f4a', 0, 0.45, 0, { rx: H }); }
    // the survey line out on the house reef, marked by two orange floats
    for (const [x, z] of [[12.2, -12.6], [21.2, -15.8]]) P(K.at(x, z), sph(0.16, 10, 8), '#ff7a2d', 0, 0.08, 0);
    K.pipe(12.2, 0.07, -12.6, 21.2, 0.07, -15.8, 0.02, '#f2d21b');
    {
      // where the fish count starts: a reel, a slate and a sign at the edge of the quay
      const g = K.at(9.6, -13.0); P(g, box(0.5, 0.36, 0.4), '#2b3a55', 0, 0.18, 0); P(g, cyl(0.15, 0.15, 0.06, 14), '#f2d21b', 0, 0.55, 0, { rx: H }); P(g, box(0.3, 0.01, 0.4), '#ffffff', 0.05, 0.37, 0.02, { ry: 0.2 });
      K.round(9.6, -13.0, 0.32);
    }
    poleSign(10.0, -14.6, LL('调查线起点', 'Survey Line Start'), '#f2a33a');
    poleSign(14.3, 4.3, LL('码头 · 家门口的礁盘', 'Jetty · House Reef'));
    { const g = K.at(9.0, 5.8); P(g, cyl(0.04, 0.04, 1.3, 6), '#3b3f4a', 0, 0.65, 0); P(g, new THREE.TorusGeometry(0.24, 0.07, 8, 18), '#ff7a2d', 0, 1.1, 0.06); K.round(9.0, 5.8, 0.2); }
    A.crate(9.3, -15.9, 1.0, 0.7, 0.8, 0, LL('调查浮标', 'Survey Floats'));
  },
  spots: {
    start: [0, 15.4, Math.PI],
    mentor: [2.2, 13.6, -0.8],
    staff: {
      educator: [-1.2, 9.8, -1.0], nursery: [-15.0, 2.0, -0.7], diver: [-16.4, 13.1, 0.2], safety: [-11.0, 9.2, 0.3], fish: [15.0, 12.6, 0.2],
      tech: [-15.0, -12.8, 0.4], skipper: [16.0, -2.4, 0.2], data: [0.4, -2.6, 0.2], ranger: [4.4, -8.0, -0.6],
    },
    guests: { pupil: [-1.6, 12.6], visitor: [11.6, 13.2], fisher: [10.0, -6.0], scientist: [-12.4, 0.4] },
    knows: { redsea: [-5.9, 13.9, 0.5], coral: [-11.3, 4.4, -0.5], survey: [-5.4, 4.8, 0.7], turtle: [19.8, 4.5, 0] },
    posts: [[-19.6, -1.6, Math.PI], [-19.2, 8.7, Math.PI], [10.4, -11.4, H], [0, -14.6, Math.PI]],
  },
};

export const mentorLook = { outfit: '#e9f4f7', jacket: BLUE, pants: '#2b3a55', hold: 'clipboard' };

// ===================== the four lessons =====================

// little pictures of reef creatures for the lessons, each in a 120 × 80 box, facing left
const cotsSvg = (() => {
  let s = '';
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; s += `<path d="M60 42L${(60 + Math.cos(a) * 30).toFixed(1)} ${(42 + Math.sin(a) * 26).toFixed(1)}" stroke="#7b4a8f" stroke-width="9" stroke-linecap="round"/>`; }
  s += '<circle cx="60" cy="42" r="17" fill="#8f5aa3"/>';
  for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 6 + (i * 7) % 26; s += `<path d="M${(60 + Math.cos(a) * r).toFixed(1)} ${(42 + Math.sin(a) * r * 0.85).toFixed(1)}l2.5-3" stroke="#f3d0ea" stroke-width="1.6" stroke-linecap="round"/>`; }
  return s;
})();
const CRE = {
  parrot: { n: LL('鹦嘴鱼', 'Parrotfish'), svg: '<path d="M20 40c10-17 50-21 70-8l18-13v42L90 48c-20 13-60 9-70-8z" fill="#2fb3a3"/><path d="M20 40l-8-5v10z" fill="#f4f1ea"/><path d="M44 26c4 9 4 19 0 28M60 24c4 10 4 22 0 32" stroke="#e86aa0" stroke-width="3" fill="none"/><circle cx="30" cy="36" r="3.2" fill="#1d1d1d"/>',
    who: LL('这是鹦嘴鱼：牙齿连成一张“鸟嘴”，啃食死珊瑚上的海藻，排出白色的细沙。', 'That is a parrotfish: its teeth are joined into a beak. It nibbles seaweed off dead coral and leaves behind fine white sand.') },
  clown: { n: LL('红海小丑鱼', 'Red Sea Anemonefish'), svg: '<g stroke="#e889b0" stroke-width="5" stroke-linecap="round" fill="none"><path d="M18 78c-2-12 2-20 6-28M32 78c0-14 4-22 2-32M48 78c2-12-2-22 2-32M66 78c0-12 6-20 4-30M84 78c2-12-4-22 0-32M100 78c0-10 4-18 2-28"/></g><ellipse cx="58" cy="32" rx="24" ry="12" fill="#f28c28"/><path d="M80 32l14-10v20z" fill="#f28c28"/><ellipse cx="47" cy="32" rx="3.5" ry="11" fill="#fff"/><ellipse cx="65" cy="32" rx="3.5" ry="11.5" fill="#fff"/><circle cx="39" cy="29" r="2.6" fill="#1d1d1d"/>',
    who: LL('这是红海小丑鱼：橙色身体上有两条白色竖纹，住在海葵的触手中间。', "That is a Red Sea anemonefish: orange with two white stripes, living among an anemone's tentacles.") },
  lion: { n: LL('狮子鱼', 'Lionfish'), svg: '<g stroke="#b8322a" stroke-width="2.4" stroke-linecap="round"><path d="M50 30L42 6M57 28l-3-24M64 28l3-24M71 30l8-22M78 32l12-18"/></g><g stroke="#d98a7a" stroke-width="2" stroke-linecap="round"><path d="M48 44L30 70M54 46l-8 30M61 46l2 30M67 45l12 26"/></g><ellipse cx="62" cy="38" rx="28" ry="11" fill="#f6e3d6"/><g fill="#b8322a"><rect x="44" y="28" width="4" height="20" rx="2"/><rect x="54" y="27" width="4" height="22" rx="2"/><rect x="64" y="27" width="4" height="22" rx="2"/><rect x="74" y="28" width="4" height="20" rx="2"/></g><path d="M88 38l16-11v22z" fill="#f6e3d6" stroke="#b8322a" stroke-width="2"/><circle cx="39" cy="35" r="2.6" fill="#1d1d1d"/>',
    who: LL('这是狮子鱼：鳍像狮子的鬃毛，鳍棘有毒，千万别碰。', "That is a lionfish: its fins look like a lion's mane, and its spines are venomous. Never touch one.") },
  hawk: { n: LL('玳瑁', 'Hawksbill Turtle'), svg: '<path d="M70 26l20-18 6 6-18 18z" fill="#c99a5f"/><path d="M70 54l20 18 6-6-18-18z" fill="#c99a5f"/><path d="M34 30l-14-8-2 6 12 8z" fill="#c99a5f"/><path d="M34 50l-14 8-2-6 12-8z" fill="#c99a5f"/><ellipse cx="58" cy="40" rx="30" ry="21" fill="#8a5a2b"/><g fill="#c9883f" stroke="#5a3a1a" stroke-width="1.5"><path d="M46 30h12l4 10-4 10H46l-4-10z"/><path d="M62 30h12l4 10-4 10H62l-4-10z"/></g><ellipse cx="94" cy="40" rx="10" ry="7.5" fill="#c99a5f"/><path d="M103 37l8 3-8 3z" fill="#5a3a1a"/><circle cx="96" cy="36" r="1.8" fill="#1d1d1d"/>',
    who: LL('这是玳瑁：一种海龟，尖尖的嘴像鸟嘴，爱吃海绵，要游到水面呼吸。', 'That is a hawksbill turtle: a sea turtle with a pointed, bird-like beak. It eats sponges and swims up to breathe air.') },
  clam: { n: LL('砗磲', 'Giant Clam'), svg: '<path d="M14 58c6-28 86-28 92 0z" fill="#e7dfcc"/><path d="M20 56c6-18 74-18 80 0z" fill="#3f86d6" stroke="#2a5fa8" stroke-width="2"/><g fill="#7fe0d0"><circle cx="38" cy="48" r="2.5"/><circle cx="52" cy="44" r="2.5"/><circle cx="66" cy="44" r="2.5"/><circle cx="80" cy="48" r="2.5"/><circle cx="59" cy="51" r="2"/></g><path d="M14 58q6 10 12 0q6 10 12 0q6 10 12 0q6 10 12 0q6 10 12 0q6 10 12 0q6 10 12 0q6 10 12 0" fill="#e7dfcc" stroke="#bfae86" stroke-width="2"/>',
    who: LL('这是砗磲：一种大贝壳，长大后就待在一个地方。它彩色的“嘴唇”里住着会晒太阳做食物的小藻类。', "That is a giant clam: a big shellfish that stays in one place once it's grown. Tiny algae living in its colourful lips make food from sunlight.") },
  moray: { n: LL('海鳝', 'Moray Eel'), svg: '<path d="M30 60c10-24 38-30 58-18" stroke="#7d8f3a" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M84 36l24-4-12 9 12 7-24-2z" fill="#7d8f3a"/><path d="M92 41l13-5-8 6 8 5z" fill="#3a2a1a"/><circle cx="87" cy="35" r="2.4" fill="#f2d24a"/><g fill="#5f6f2a"><circle cx="50" cy="45" r="2"/><circle cx="62" cy="40" r="2"/><circle cx="74" cy="38" r="2"/></g><path d="M0 80V34c12-10 30-8 38 4v42z" fill="#7a6a5a"/>',
    who: LL('这是海鳝：躲在礁石缝里，嘴巴一张一合是在呼吸，不是要咬人。', 'That is a moray eel: it hides in cracks in the rocks. It opens and closes its mouth to breathe, not to bite.') },
  cots: { n: LL('棘冠海星', 'Crown-of-Thorns Starfish'), svg: cotsSvg,
    who: LL('这是棘冠海星：浑身长满尖刺，专吃珊瑚。数量太多时，会把珊瑚礁吃坏。', 'That is a crown-of-thorns starfish: covered in sharp spines, it eats coral. When there are too many, they can badly damage a reef.') },
  dugong: { n: LL('儒艮', 'Dugong'), svg: '<path d="M16 42c6-14 46-18 70-8l14-12 10 3-9 15 9 15-10 3-14-12c-24 10-64 8-70-4z" fill="#9aa3ad"/><ellipse cx="17" cy="45" rx="9" ry="8" fill="#aab3bb"/><path d="M38 50l-8 16 13-6z" fill="#87909a"/><circle cx="26" cy="38" r="2.2" fill="#1d1d1d"/><path d="M10 48q4 3 8 1" stroke="#6b737c" stroke-width="1.5" fill="none"/>',
    who: LL('这是儒艮：一种温和的大型哺乳动物，在海草床上吃海草，要浮上水面呼吸。', 'That is a dugong: a big, gentle mammal that grazes on seagrass and swims up to breathe air.') },
};

// Lesson 1: read each clue and find the creature it describes.
function rfID(root, done) {
  const ROUNDS = [
    { k: 'parrot', clue: LL('我的牙齿连成一张硬硬的“鸟嘴”。我“咔嚓咔嚓”地啃死珊瑚上的海藻，排出来的是白色的细沙。', 'My teeth are joined into a hard beak. I crunch seaweed off dead coral, and what comes out of me is fine white sand!') },
    { k: 'clown', clue: LL('我是橙色的，身上有两条白色竖纹。我住在会蜇人的海葵触手中间，身上的黏液保护我不被蜇。', "I'm orange with two white stripes. I live among the stinging tentacles of an anemone, and a slimy coat stops me getting stung.") },
    { k: 'moray', clue: LL('我又长又滑，白天躲在礁石缝里。我的嘴巴一张一合，那是在呼吸，不是要咬你。', "I'm long and slippery, and I hide in a crack in the rocks by day. I keep opening and closing my mouth, but I'm breathing, not biting!") },
    { k: 'hawk', clue: LL('我背着一个漂亮的壳，嘴巴尖尖的像鸟嘴，专门从珊瑚缝里啄海绵吃。我要游到水面上呼吸空气。', "I carry a beautiful shell, and my pointed mouth is like a bird's beak, just right for picking sponges out of the coral. I swim up to breathe air.") },
    { k: 'lion', clue: LL('我的鳍又长又飘，像狮子的鬃毛。我的鳍棘有毒，看到我，离远一点！', "My long, floaty fins look like a lion's mane. My spines are venomous, so keep your distance!") },
    { k: 'cots', clue: LL('我有十几条手臂，浑身长满尖刺。我爱吃珊瑚，我们数量太多的时候，珊瑚礁就有麻烦了。', "I have lots of arms and I'm covered in sharp spines. I eat coral, and when there are too many of us, the reef is in trouble.") },
  ];
  let r = 0, mistakes = 0, lock = false, timer = 0;
  const pic = k => `<svg viewBox="0 0 120 80" width="78" height="52" aria-hidden="true" style="flex:none">${CRE[k].svg}</svg>`;
  function render() {
    const R = ROUNDS[r], keys = shuffle([R.k, ...shuffle(Object.keys(CRE).filter(k => k !== R.k)).slice(0, 3)]);
    lock = false;
    root.innerHTML = `
      <div class="g-head"><b>${LL(`认识红海生物 · 第 ${r + 1} / ${ROUNDS.length} 个`, `Reef ID · creature ${r + 1} of ${ROUNDS.length}`)}</b><span>${LL('读线索，选出它说的是谁', 'Read the clue, then pick the creature')}</span></div>
      <div style="display:grid;gap:12px;justify-items:center">
        <div class="jcard"><p class="qa-k">${LL('线索', 'CLUE')}</p><p style="margin:0;font-size:18px;font-weight:700;line-height:1.5">${R.clue}</p></div>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:min(600px,100%)">${keys.map(k => `<button class="choice" data-k="${k}" style="display:flex;align-items:center;gap:10px;padding:8px 12px">${pic(k)}<b>${CRE[k].n}</b></button>`).join('')}</div>
        <p class="g-hint" id="rfHint" style="width:100%">${LL('想一想：它长什么样？吃什么？住在哪里？怎么呼吸？', 'Think: what does it look like? What does it eat? Where does it live? How does it breathe?')}</p>
      </div>`;
    const hint = $('#rfHint', root);
    root.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
      if (lock) return;
      const k = b.dataset.k;
      if (k === R.k) {
        lock = true; sfx.good(); b.classList.add('right');
        root.querySelectorAll('.choice').forEach(o => { o.disabled = true; });
        hint.innerHTML = LL(`<b class="okc">认对了！</b>${CRE[k].who}`, `<b class="okc">Well spotted!</b> ${CRE[k].who}`); peek(hint);
        timer = setTimeout(() => { r++; if (r < ROUNDS.length) render(); else done(score(mistakes, 1, 3)); }, readTime(CRE[k].who));
      } else {
        mistakes++; sfx.bad(); shake(b); b.disabled = true; b.classList.add('wrong');
        hint.textContent = LL(`不是它。${CRE[k].who}`, `Not this one. ${CRE[k].who}`); peek(hint);
      }
    }));
  }
  render();
  return () => clearTimeout(timer);
}

// Lesson 2: a safe survey dive, step by step.
const rfDive = (root, done) => orderDrill(root, done, {
  head: LL('一次安全的调查潜水', 'A safe survey dive'), sub: LL('按正确的顺序排好 7 个步骤', 'Put the 7 steps in the right order'),
  intro: LL('今天要潜到家门口的礁盘上做调查。还没下水，第一步要做什么？', "Today's job is a survey dive on the house reef. Before anyone gets wet, what comes first?"),
  outro: LL('调查做完了，两个人都平安回到船上。安全的潜水，每一步都不能省。', 'The survey is done and both buddies are safely back on the boat. On a safe dive, no step is skipped.'),
  steps: [
    { text: LL('和潜伴一起做计划：去哪里、潜多深、潜多久、用什么手势', 'Plan with your buddy: where, how deep, how long, which hand signals'),
      tip: LL('对了！先计划，两个人心里都有数。', 'Right! A plan means both buddies know what will happen.'),
      clue: LL('还没决定去哪里、潜多深，就要出发吗？先要做什么？', "You haven't decided where to go or how deep. What should you do first?") },
    { text: LL('做潜伴检查：背心、配重、扣带、气瓶，最后互相确认', 'Do the buddy check: jacket, weights, buckles, air, then a final OK'),
      tip: LL('对了！互相检查装备，问题在岸上就能发现。', 'Right! Checking each other\'s gear finds problems before you get in.'),
      clue: LL('计划好了。下水之前，还要互相检查什么？', 'The plan is made. Before you get in, what do buddies check?') },
    { text: LL('一起下水，在水面互相比“OK”手势', 'Get in together and give the OK signal at the surface'),
      tip: LL('对了！先在水面确认两个人都没问题。', 'Right! First make sure you are both fine at the surface.'),
      clue: LL('装备检查好了，可以下水了。下水后先做什么？', 'The gear is checked, so in you go. What do you do first in the water?') },
    { text: LL('慢慢下潜，一边下潜一边平衡耳压', 'Go down slowly, equalising your ears as you go'),
      tip: LL('对了！耳朵觉得胀，就轻轻捏住鼻子吹气平衡。', 'Right! When your ears feel squeezed, pinch your nose and blow gently.'),
      clue: LL('两个人都“OK”了。怎样往下潜？', 'You both said OK. How do you go down?') },
    { text: LL('沿调查线工作，常常看看气量，也看看潜伴', 'Work along the survey line, checking your air and your buddy often'),
      tip: LL('对了！数鱼的时候也别忘了：气量和潜伴最重要。', "Right! Even while counting fish, never forget your air and your buddy."),
      clue: LL('到了礁盘上，开始工作。工作时要一直留意什么？', 'You reach the reef and start work. What must you keep checking?') },
    { text: LL('慢慢上升，在 5 米处做 3 分钟安全停留', 'Come up slowly, with a 3-minute safety stop at 5 m'),
      tip: LL('对了！慢慢上升，身体才有时间适应。', 'Right! Coming up slowly gives your body time to adjust.'),
      clue: LL('调查做完了，该回去了。怎样上升最安全？', 'The survey is finished. What is the safest way up?') },
    { text: LL('到了水面：给背心充气，比“OK”，回船后记下这次潜水', 'At the surface: fill your jacket, signal OK, then log the dive back on board'),
      clue: LL('最后一步：回到水面以后做什么？', 'Last step: what do you do back at the surface?') },
  ],
});

// Lesson 3: count the fish inside the survey belt, then read the results with last year's.
const FISH = {
  parrot: '<ellipse rx="14" ry="6.5" fill="#2fb3a3"/><path d="M12 0l9-6v12z" fill="#2fb3a3"/><path d="M-14 0l-4-2.5v5z" fill="#f4f1ea"/><path d="M-4-5c2 3 2 7 0 10" stroke="#e86aa0" stroke-width="2" fill="none"/><circle cx="-9" cy="-1.5" r="1.6" fill="#1d1d1d"/>',
  butterfly: '<ellipse rx="9" ry="8.5" fill="#f2d24a"/><path d="M8 0l7-5v10z" fill="#f2d24a"/><path d="M-9 0l-4-1.5v3z" fill="#f2d24a"/><path d="M-4-8v16" stroke="#1d1d1d" stroke-width="2.4"/><path d="M2-7c3 4 3 10 0 14" stroke="#f28c28" stroke-width="1.6" fill="none"/>',
  grouper: '<ellipse rx="18" ry="8" fill="#8a5a3c"/><path d="M16 0l9-7v14z" fill="#8a5a3c"/><g fill="#d9b48a"><circle cx="-6" cy="-2" r="1.6"/><circle cx="2" cy="2" r="1.6"/><circle cx="8" cy="-3" r="1.6"/><circle cx="-1" cy="-5" r="1.4"/></g><circle cx="-12" cy="-2" r="1.8" fill="#1d1d1d"/>',
  anthias: '<ellipse rx="7" ry="3.2" fill="#f2884b"/><path d="M6 0l4-3v6z" fill="#f2884b"/><circle cx="-4" cy="-0.6" r="1" fill="#1d1d1d"/>',
};
function rfCount(root, done) {
  const KINDS = [['parrot', LL('鹦嘴鱼', 'Parrotfish'), 4, 5], ['butterfly', LL('蝴蝶鱼', 'Butterflyfish'), 3, 3], ['grouper', LL('石斑鱼', 'Groupers'), 1, 5]];
  const FL = [
    ['parrot', 70, 128], ['parrot', 212, 176, 1], ['parrot', 330, 120], ['parrot', 424, 180, 1],
    ['butterfly', 134, 178], ['butterfly', 270, 132, 1], ['butterfly', 392, 140], ['grouper', 172, 126],
    ['parrot', 124, 58, 1], ['parrot', 362, 244], ['butterfly', 232, 48], ['butterfly', 440, 64, 1], ['grouper', 60, 240, 1],
    ['anthias', 100, 160], ['anthias', 248, 110, 1], ['anthias', 306, 186], ['anthias', 452, 118, 1], ['anthias', 190, 72], ['anthias', 300, 60, 1],
  ];
  const bumps = [[30, '#e86a5a'], [96, '#b06fd8'], [150, '#f2b632'], [222, '#5fbf8f'], [282, '#e86a5a'], [338, '#f4a6b8'], [404, '#5fbf8f'], [456, '#b06fd8']]
    .map(([x, c], i) => `<path d="M${x - 18} 232c0-${16 + (i % 3) * 6} 36-${16 + (i % 3) * 6} 36 0z" fill="${c}"/>`).join('');
  const svg = `<svg viewBox="0 0 480 280" style="width:min(560px,100%);height:auto;border-radius:12px;border:1.5px solid var(--line)" role="img" aria-label="${LL('珊瑚礁上的调查线和调查带', 'A survey line and belt on the reef')}">
    <rect width="480" height="280" fill="#2f8fb3"/><rect width="480" height="90" fill="#3aa3c4"/><rect y="226" width="480" height="54" fill="#e3d3a8"/>${bumps}
    <rect y="100" width="480" height="100" fill="#ffffff" opacity=".14"/><path d="M0 100h480M0 200h480" stroke="#fff" stroke-width="2" stroke-dasharray="8 6" opacity=".9"/>
    <path d="M16 150h448" stroke="#f2d21b" stroke-width="4"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${16 + i * 32} 144v12" stroke="#f2d21b" stroke-width="2"/>`).join('')}
    <text x="8" y="94" font-size="13" font-weight="700" fill="#fff">${LL('调查带', 'Survey belt')}</text>
    <text x="20" y="168" font-size="11" font-weight="700" fill="#f2d21b">${LL('卷尺', 'Tape')}</text>
    ${FL.map(([k, x, y, f]) => `<g transform="translate(${x} ${y})${f ? ' scale(-1 1)' : ''}">${FISH[k]}</g>`).join('')}
  </svg>`;
  const icon = k => `<svg viewBox="-24 -14 48 28" width="44" height="26" aria-hidden="true">${FISH[k]}</svg>`;
  const QS = [
    { q: LL('和去年比，哪种鱼减少得最多？', 'Compared with last year, which fish has dropped the most?'),
      opts: [[LL('石斑鱼', 'Groupers'), 1, LL('石斑鱼从 5 条变成了 1 条。', 'Groupers went from 5 to just 1.')], [LL('鹦嘴鱼', 'Parrotfish'), 0, LL('鹦嘴鱼只少了 1 条，变化不大。', 'Parrotfish dropped by only 1, a small change.')], [LL('蝴蝶鱼', 'Butterflyfish'), 0, LL('蝴蝶鱼去年 3 条，今年也是 3 条，没有变。', 'Butterflyfish: 3 last year and 3 this year, no change.')]] },
    { q: LL('蝴蝶鱼的数量没有变。这说明了什么？', "Butterflyfish numbers haven't changed. What does that suggest?"),
      opts: [[LL('珊瑚可能还很健康', 'The coral is probably still healthy'), 1, LL('很多蝴蝶鱼吃珊瑚。它们还在，说明活珊瑚还不少。', 'Many butterflyfish eat coral. While they stay, there is probably still plenty of living coral.')], [LL('海水太冷了', 'The water is too cold'), 0, LL('表格里没有水温。蝴蝶鱼告诉我们的是珊瑚的情况。', "The table doesn't show the temperature. Butterflyfish tell us about the coral.")], [LL('大家不喜欢蝴蝶鱼', 'Nobody likes butterflyfish'), 0, LL('喜不喜欢和数量没关系哦。想想蝴蝶鱼吃什么？', "Liking them doesn't change the numbers. Think: what do butterflyfish eat?")]] },
    { q: LL('珊瑚还好，石斑鱼却少了很多。最可能的原因是什么？', 'The coral is fine, but the groupers have dropped a lot. What is the most likely reason?'),
      opts: [[LL('捕鱼太多了', 'Too much fishing'), 1, LL('石斑鱼是人们爱捕的大鱼。它们变少，常常是捕鱼太多的信号。', 'Groupers are big fish that people like to catch. When they drop, too much fishing is often the reason.')], [LL('珊瑚全死了', 'All the coral died'), 0, LL('蝴蝶鱼还在，说明珊瑚还不错，原因不在珊瑚。', "The butterflyfish are still here, so the coral is OK. That isn't the reason.")], [LL('潜水员把它们吓跑了', 'The divers scared them away'), 0, LL('潜水员每年都用一样的方法安静地数，鹦嘴鱼和蝴蝶鱼都没被吓跑。', 'Divers count quietly in the same way every year, and the parrotfish and butterflyfish were not scared away.')]] },
    { q: LL('调查团队可以建议做什么？', 'What could the survey team suggest?'),
      opts: [[LL('设一片禁止捕鱼的保护区，明年再来数', 'A no-fishing zone, then count again next year'), 1, LL('不被打扰的鱼能长大、生宝宝。明年在同一个地点再数一次，就知道保护区有没有用。', 'Fish left in peace can grow big and have babies. Counting in the same place next year will show whether the zone is working.')], [LL('以后不再数鱼了', 'Stop counting fish'), 0, LL('不数了，就没人知道鱼有没有变多。', 'If we stop counting, nobody will know whether the fish come back.')], [LL('给石斑鱼喂面包', 'Feed the groupers bread'), 0, LL('喂鱼会让鱼生病，还会改变它们的习惯。', 'Feeding fish can make them ill and changes how they behave.')]] },
  ];
  let mistakes = 0, timer = 0, lock = false, cnt = [0, 0, 0], q = 0;
  function count() {
    root.innerHTML = `
      <div class="g-head"><b>${LL('数鱼调查 · 第 1 步：数一数', 'Fish count · step 1: count')}</b><span>${LL('只数调查带里面的三种鱼', 'Count the three kinds of fish inside the belt only')}</span></div>
      <div style="display:grid;gap:12px;justify-items:center">
        ${svg}
        <ul class="plan-rows" style="width:min(560px,100%)">${KINDS.map(([k, n], i) => `
          <li data-k="${i}"><div class="pr-t" style="display:flex;align-items:center;gap:10px">${icon(k)}<b>${n}</b></div>
            <div class="stepper"><button class="st-btn" data-d="-1" aria-label="${LL(`${n}减少`, `${n}: fewer`)}">−</button><output id="fcV${i}">0</output><button class="st-btn" data-d="1" aria-label="${LL(`${n}增加`, `${n}: more`)}">+</button></div>
            <em class="pr-ok" aria-hidden="true"></em></li>`).join('')}</ul>
        <div class="row"><button class="btn" id="fcOk">${LL('数好了', 'Done counting')}</button><button class="btn ghost" id="fcReset">${LL('清零', 'Reset')}</button></div>
        <p class="g-hint" id="fcHint" style="width:100%">${LL('沿着黄色卷尺从左往右看。两条虚线中间是调查带：只数里面的鱼。橙色的小鱼不在名单上。', 'Follow the yellow tape from left to right. The belt lies between the two dashed lines: count only the fish inside it. The little orange fish are not on the list.')}</p>
      </div>`;
    const hint = $('#fcHint', root);
    const show = () => cnt.forEach((c, i) => { $(`#fcV${i}`, root).textContent = c; root.querySelector(`.plan-rows li[data-k="${i}"]`).classList.remove('ok', 'bad'); });
    root.querySelectorAll('.plan-rows li').forEach(li => {
      const i = +li.dataset.k;
      li.querySelectorAll('.st-btn').forEach(b => b.addEventListener('click', () => {
        if (lock) return;
        const v = Math.max(0, Math.min(9, cnt[i] + +b.dataset.d));
        if (v === cnt[i]) return;
        cnt[i] = v; sfx.click(); show();
      }));
    });
    $('#fcReset', root).addEventListener('click', () => { if (lock) return; sfx.click(); cnt = [0, 0, 0]; show(); });
    $('#fcOk', root).addEventListener('click', () => {
      if (lock) return;
      const wrong = KINDS.findIndex(([, , want], i) => cnt[i] !== want);
      KINDS.forEach(([, , want], i) => { const li = root.querySelector(`.plan-rows li[data-k="${i}"]`); li.classList.toggle('ok', cnt[i] === want); li.classList.toggle('bad', cnt[i] !== want); });
      if (wrong < 0) {
        lock = true; sfx.good();
        root.querySelectorAll('.st-btn, #fcOk, #fcReset').forEach(b => { b.disabled = true; });
        const msg = LL('4 条鹦嘴鱼、3 条蝴蝶鱼、1 条石斑鱼，都记在写字板上了。调查带外面的鱼不算，这样每年才能公平地比较。', "4 parrotfish, 3 butterflyfish and 1 grouper, all written on the slate. Fish outside the belt don't count, so every year can be compared fairly.");
        hint.innerHTML = LL(`<b class="okc">数对了！</b>${msg}`, `<b class="okc">Well counted!</b> ${msg}`); peek(hint);
        timer = setTimeout(ask, readTime(msg));
      } else {
        mistakes++; sfx.bad(); shake($('#fcOk', root));
        const [, n, want] = KINDS[wrong];
        hint.textContent = cnt[wrong] > want ? LL(`${n}数多了：调查带外面的不算哦。`, `Too many ${n.toLowerCase()}: fish outside the belt don't count.`)
          : LL(`${n}还有没数到的：沿着卷尺从左到右，再慢慢数一遍。`, `Some ${n.toLowerCase()} are still missing: follow the tape from left to right and count again slowly.`);
        peek(hint);
      }
    });
    show();
  }
  function ask() {
    const Q = QS[q];
    lock = false;
    const table = `<table style="border-collapse:collapse;width:min(460px,100%);background:#fff;border:1.5px solid var(--line);border-radius:12px;font-size:16px;text-align:center">
      <tr style="background:#e8f3f6"><th style="padding:8px 10px;text-align:left">${LL('同一条调查线', 'Same survey line')}</th><th style="padding:8px 10px">${LL('去年', 'Last year')}</th><th style="padding:8px 10px">${LL('今年', 'This year')}</th></tr>
      ${KINDS.map(([k, n, now, before]) => `<tr style="border-top:1px solid var(--line)"><td style="padding:6px 10px;text-align:left;display:flex;align-items:center;gap:8px">${icon(k)}<b>${n}</b></td><td style="padding:6px 10px;font-weight:700">${before}</td><td style="padding:6px 10px;font-weight:700">${now}</td></tr>`).join('')}
    </table>`;
    root.innerHTML = `
      <div class="g-head"><b>${LL(`数鱼调查 · 第 2 步：读结果（${q + 1} / ${QS.length}）`, `Fish count · step 2: read the results (${q + 1} of ${QS.length})`)}</b><span>${LL('比一比去年和今年', 'Compare last year with this year')}</span></div>
      <div style="display:grid;gap:12px;justify-items:center">
        ${table}
        <div class="choices" style="width:min(560px,100%)">
          <p class="q">${Q.q}</p>
          ${shuffle(Q.opts.map((o, i) => [o, i])).map(([o, i]) => `<button class="choice" data-i="${i}">${o[0]}</button>`).join('')}
        </div>
        <p class="g-hint" id="fcHint" style="width:100%">${LL('先看表格，比一比两年的数字。', 'Look at the table first and compare the two years.')}</p>
      </div>`;
    const hint = $('#fcHint', root);
    root.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
      if (lock) return;
      const o = Q.opts[+b.dataset.i];
      if (o[1]) {
        lock = true; sfx.good(); b.classList.add('right');
        root.querySelectorAll('.choice').forEach(c => { c.disabled = true; });
        hint.innerHTML = LL(`<b class="okc">答对了！</b>${o[2]}`, `<b class="okc">That's right!</b> ${o[2]}`); peek(hint);
        timer = setTimeout(() => { q++; if (q < QS.length) ask(); else done(score(mistakes, 0, 2)); }, readTime(o[2]));
      } else {
        mistakes++; sfx.bad(); shake(b); b.disabled = true; b.classList.add('wrong');
        hint.textContent = o[2]; peek(hint);
      }
    }));
  }
  count();
  return () => clearTimeout(timer);
}

// Supervisor course: plan the reef team's week, then plan again when a warm-water alert arrives.
const rfWeek = (root, done) => pickDrill(root, done, {
  unit: '天', qty: n => `${n} day${n === 1 ? '' : 's'}`, // i18n-ok: unit only builds the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('珊瑚礁保护周的计划', 'Reef Protection Week plan'), sub: LL('2 位研究员 × 5 天 = 10 天的工作', '2 researchers × 5 days = 10 days of work'), cap: 10, slack: 1,
      tip: LL('先选必须做的：保护珊瑚的事、按时要做的调查、答应好的事。再用剩下的时间挑别的。', 'Pick the musts first: jobs that protect the reef, surveys that are due, and promises. Then fill the rest of the time.'),
      cards: [
        { name: LL('读温度记录器，检查珊瑚有没有白化', 'Read the temperature loggers and check for bleaching'), why: LL('天热的季节，每周都要查', 'Every week in the warm season'), cost: 2, must: LL('海水变热时，早一点发现白化，才能早一点行动。', 'When the sea warms up, spotting bleaching early means acting early.') },
        { name: LL('修好潜水点坏掉的系泊浮标', 'Fix the broken mooring buoy at a dive site'), why: LL('没有它，船可能把锚扔在珊瑚上', 'Without it, boats may drop anchors on the coral'), cost: 1, must: LL('一只锚就能砸碎长了几百年的珊瑚。', 'One anchor can smash coral that took hundreds of years to grow.') },
        { name: LL('按时做家门口礁盘的年度调查', 'Do the yearly house-reef survey on time'), why: LL('每年同一个时候做', 'Done at the same time every year'), cost: 3, must: LL('同样的时间、同样的地点，数字才能和往年比较。', 'Same time, same place: only then can the numbers be compared with other years.') },
        { name: LL('和小学一起清理沙滩', 'Beach clean with the primary school'), why: LL('答应过同学们', 'Promised to the pupils'), cost: 1, must: LL('答应孩子们的事，一定要做到。', 'A promise to children must be kept.') },
        { name: LL('给潜水导游讲“别碰珊瑚”', 'Give dive guides a "don\'t touch the coral" talk'), why: LL('导游会告诉很多游客', 'Guides pass it on to lots of visitors'), cost: 1 },
        { name: LL('给科考船刷新油漆', 'Repaint the research boat'), why: LL('旧了，但还能用', 'Shabby, but still fine'), cost: 3 },
        { name: LL('试用一台新的水下相机', 'Try out a new underwater camera'), why: LL('以后可能用得上', 'Might be useful later'), cost: 2 },
        { name: LL('写年度报告', 'Write the yearly report'), why: LL('下个月才交', 'Due next month'), cost: 2 },
      ],
      done: LL('保护珊瑚的事、该做的调查和答应的事都排上了，剩下的时间也没浪费。', 'Reef protection, the survey that is due and the promise are all in, and the rest of the week is put to good use.') },
    { title: LL('周三：海水变热警报！珊瑚开始白化了', 'Wednesday: warm-water alert! Corals are starting to bleach'), sub: LL('这周只剩 6 天的工作了', 'Only 6 days of work left this week'), cap: 6, slack: 1,
      tip: LL('出了意外，计划就要改。先照顾有危险的珊瑚。', 'An emergency changes the plan. Corals in danger come first.'),
      cards: [
        { name: LL('调查白化的珊瑚，拍照记录', 'Survey the bleaching corals and photograph them'), why: LL('哪些珊瑚白了，白得多厉害', 'Which corals, and how badly'), cost: 2, must: LL('没有记录，就不知道珊瑚以后有没有恢复。', "Without a record, nobody can tell later whether the corals recovered.") },
        { name: LL('通知巡护员和潜水中心', 'Tell the rangers and the dive centres'), why: LL('请潜水员格外小心，看到什么就报告', 'Ask divers to take extra care and report what they see'), cost: 1, must: LL('生病的珊瑚更怕碰、更怕踢起的沙子，大家都要知道。', 'Sick corals are even more easily hurt by touching and kicked-up sand, so everyone must know.') },
        { name: LL('每天读一次温度记录器', 'Read the temperature loggers every day'), why: LL('看海水什么时候变凉', 'To see when the sea cools down'), cost: 1, must: LL('只有盯着水温，才知道危险什么时候过去。', "Only by watching the temperature will you know when the danger has passed.") },
        { name: LL('和小学一起清理沙滩', 'Beach clean with the primary school'), why: LL('还是答应过同学们', 'Still a promise to the pupils'), cost: 1, must: LL('答应孩子们的事，一定要做到。', 'A promise to children must be kept.') },
        { name: LL('给潜水导游讲“别碰珊瑚”', 'Give dive guides a "don\'t touch the coral" talk'), why: LL('现在更需要了', 'Needed more than ever now'), cost: 1 },
        { name: LL('家门口礁盘的年度调查', 'The yearly house-reef survey'), why: LL('可以挪到下个月', 'Can move to next month'), cost: 3 },
        { name: LL('给科考船刷新油漆', 'Repaint the research boat'), why: LL('旧了，但还能用', 'Shabby, but still fine'), cost: 3 },
      ] },
  ],
  outro: LL('先照顾有危险的珊瑚，再做答应的事，每一步都有记录——这就是珊瑚礁项目负责人排计划的办法。', 'Corals in danger first, promises kept, everything recorded: that is how a reef programme leader plans.'),
});

export const courses = [
  { name: LL('认识红海生物', 'Reef ID'), tag: LL('湿实验室', 'Wet Lab'), run: rfID,
    rank: LL('见习研究员', 'Trainee Researcher'), quiz: { q: LL('一种鱼的牙齿连成“鸟嘴”，爱啃死珊瑚上的海藻。它是谁？', 'A fish has teeth joined into a beak and nibbles seaweed off dead coral. What is it?'), opts: [LL('鹦嘴鱼', 'A parrotfish'), LL('狮子鱼', 'A lionfish'), LL('海鳝', 'A moray eel')], a: 0, why: LL('鹦嘴鱼用“鸟嘴”啃海藻，把海藻吃得短短的，小珊瑚才有地方长。', 'Parrotfish use their beaks to keep the seaweed short, which leaves space for young corals to grow.') },
    learn: LL('要研究珊瑚礁，先要认识住在那里的生物。海洋生物学家看形状和颜色，也看它们的习惯：吃什么、躲在哪里、怎么呼吸。有些生物是珊瑚礁的好帮手，比如把海藻吃短的鹦嘴鱼；有些数量太多就会伤害珊瑚礁，比如吃珊瑚的棘冠海星。', 'To study a reef, you first need to know who lives there. Marine biologists look at shape and colour, and at habits too: what a creature eats, where it hides and how it breathes. Some are good helpers for the reef, like parrotfish that keep the seaweed short. Others, like coral-eating crown-of-thorns starfish, can harm it when there are too many.'),
    task: LL('读 6 条线索，每次从 4 种生物里选出它说的是谁。', 'Read 6 clues, and each time pick the creature it describes from 4.'),
    recap: LL('先看样子，再想习惯：吃什么、住在哪里、怎么呼吸。', 'Look at the shape first, then think about habits: what it eats, where it lives and how it breathes.') },
  { name: LL('安全潜水', 'Safe Dive'), tag: LL('潜水装备室', 'Dive Locker'), run: rfDive,
    rank: LL('科研潜水员', 'Research Diver'), quiz: { q: LL('每次下水之前，潜伴们要做什么？', 'What do dive buddies do before every dive?'), opts: [LL('互相检查装备', "Check each other's gear"), LL('比赛谁游得快', 'Race to see who is fastest'), LL('交换面镜', 'Swap masks')], a: 0, why: LL('潜伴检查能在下水前发现问题，比如气瓶没打开、扣带没扣好。', 'A buddy check finds problems before you get in, like air that is not turned on or a buckle left undone.') },
    learn: LL('科研潜水员在水下数鱼、拍珊瑚，但安全永远排第一。他们要先受很长时间的训练，每次都和潜伴一起下水：先做计划，再互相检查装备；在水下常常看气量、看潜伴；上升时要慢，还要做安全停留。小朋友可以先从游泳和浮潜学起。', 'Research divers count fish and photograph corals underwater, but safety always comes first. They train for a long time, and they always dive with a buddy: plan first, then check each other\'s gear; underwater, keep checking your air and your buddy; come up slowly, with a safety stop. Children can start by learning to swim and snorkel.'),
    task: LL('把一次调查潜水的 7 个步骤排成正确的顺序。', 'Put the 7 steps of a survey dive in the right order.'),
    recap: LL('计划 → 潜伴检查 → 水面比“OK” → 慢慢下潜 → 留意气量和潜伴 → 安全停留 → 回到水面、记录。', 'Plan → buddy check → OK at the surface → go down slowly → watch your air and buddy → safety stop → surface and log.') },
  { name: LL('数鱼调查', 'Fish Count'), tag: LL('码头', 'Jetty'), run: rfCount,
    rank: LL('海洋生物学家', 'Marine Biologist'), quiz: { q: LL('沿调查线数鱼时，哪些鱼要数？', 'When counting fish along a survey line, which fish do you count?'), opts: [LL('只数卷尺两边调查带里的鱼', 'Only the fish inside the belt along the tape'), LL('看得见的鱼都数，多远都算', 'Every fish you can see, however far away'), LL('只数最大的那条鱼', 'Only the biggest fish')], a: 0, why: LL('每次都只数调查带里的鱼，今年和往年的数字才能公平地比较。', 'Counting only inside the belt every time means this year can be compared fairly with other years.') },
    learn: LL('潜水员沿珊瑚礁拉一条长卷尺，叫“调查线”。卷尺两边一定距离以内，就是“调查带”。他们沿着卷尺慢慢游，只数调查带里的鱼。很多蝴蝶鱼吃珊瑚，它们多，常说明活珊瑚多；石斑鱼是人们爱捕的大鱼，它们变少，可能是捕鱼太多了。把今年的数字和往年比，就能看出珊瑚礁的变化。', 'Divers lay a long tape along the reef, called a survey line. The area within a set distance on each side of it is the survey belt. They swim slowly along the tape and count only the fish inside the belt. Many butterflyfish eat coral, so lots of them usually means lots of living coral. Groupers are big fish people like to catch, so fewer of them can mean too much fishing. Comparing this year with other years shows how the reef is changing.'),
    task: LL('数出调查带里的三种鱼，再和去年的数字比一比，想想原因和办法。', 'Count the three kinds of fish inside the belt, then compare with last year and think about the cause and what to do.'),
    recap: LL('只数调查带里的鱼 → 和往年比 → 想原因 → 提建议。', 'Count only inside the belt → compare with other years → think about the cause → suggest what to do.') },
  { name: LL('珊瑚礁保护周', 'Reef Protection Week'), tag: LL('会议室', 'Briefing Room'), run: rfWeek,
    rank: LL('珊瑚礁项目负责人', 'Reef Programme Leader'), quiz: { q: LL('海水变热警报来了，珊瑚开始变白。先做什么？', 'A warm-water alert arrives and corals start to turn white. What comes first?'), opts: [LL('调查、记录白化，并通知巡护员', 'Survey and record the bleaching, and tell the rangers'), LL('先给船刷油漆', 'Paint the boat first'), LL('等明年再说', 'Wait until next year')], a: 0, why: LL('先弄清楚哪些珊瑚有危险，再请大家一起小心保护。', 'First find out which corals are in danger, then ask everyone to help protect them.') },
    learn: LL('珊瑚礁项目负责人要安排整个团队一周的工作。时间总是不够，所以要先排必须做的：保护珊瑚的事、按时要做的调查、答应好的事。遇到海水变热这样的意外，先照顾有危险的珊瑚，计划也要跟着改。', "A reef programme leader plans the whole team's week. There's never enough time, so the musts go first: jobs that protect the reef, surveys that are due, and promises. When something unexpected happens, like a warm-water alert, corals in danger come first and the plan changes."),
    task: LL('排好一周的计划，警报来了再重排一次：必须做的不能漏，时间也不能超。', "Plan the week, then plan it again when an alert comes in: leave out no must, and don't go over the time."),
    recap: LL('先照顾有危险的珊瑚，再排按时的调查和承诺，然后挑最有用的事。', 'Corals in danger first, then surveys that are due and promises, then the most useful of the rest.') },
];
