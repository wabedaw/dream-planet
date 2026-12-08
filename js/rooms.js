// Inside the career buildings: a furniture kit and the floor plan of each building.
// Plans are in metres-ish units: x to the right, z toward the entrance. The camera starts on the +z side
// looking in, so every prop's "front" (+z in its own frame, turned by ry) is the side meant to be seen.
import * as THREE from './three.js';
import { mesh, soft, mat } from './toon.js';
import { box, cyl, sph, rod, sign, canvasTex, glowMat, live, fitText } from './builds.js';
import { makeCharacter } from './avatar.js';
import { LL, EN } from './i18n.js';

export const WALL_H = 3.2;
const V3 = THREE.Vector3;
const v = (x, y, z) => new V3(x, y, z);
const H = Math.PI / 2;
const FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif';
// a short note on two lines: Chinese is cut after n characters, English at the space nearest the middle
const twoLines = (s, n) => {
  if (!EN || !s.includes(' ')) return [s.slice(0, n), s.slice(n)];
  let best = -1;
  for (let i = s.indexOf(' '); i >= 0; i = s.indexOf(' ', i + 1)) if (best < 0 || Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2)) best = i;
  return [s.slice(0, best), s.slice(best + 1)];
};

// ---------- textures ----------
const texCache = new Map();
// a small repeatable random sequence; the seed is folded into 1..2^31-2 first, so a negative seed works too
function seeded(s) { s = ((Math.round(s) % 2147483647) + 2147483647) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const tint = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), k).getHexString();

function floorTex(kind, color) {
  const key = kind + color;
  if (texCache.has(key)) return texCache.get(key);
  const dk = shade(color, 0.88), lt = tint(color, 0.22), r = seeded(7);
  const t = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = color; x.fillRect(0, 0, w, h);
    if (kind === 'tile') {
      x.strokeStyle = dk; x.lineWidth = 3;
      for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(i * w / 2, 0); x.lineTo(i * w / 2, h); x.moveTo(0, i * h / 2); x.lineTo(w, i * h / 2); x.stroke(); }
    } else if (kind === 'wood') {
      for (let i = 0; i < 8; i++) {
        x.fillStyle = i % 3 === 0 ? dk : i % 3 === 1 ? lt : color; x.globalAlpha = 0.45; x.fillRect(0, i * 32, w, 32); x.globalAlpha = 1;
        x.fillStyle = shade(color, 0.75); x.fillRect(0, i * 32, w, 2); x.fillRect((i * 97) % 220 + 10, i * 32, 2, 32);
      }
    } else if (kind === 'carpet') {
      x.fillStyle = dk;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 32 + 12, j * 32 + 12, 8, 8);
    } else if (kind === 'terrazzo') {
      for (let i = 0; i < 260; i++) { x.fillStyle = [dk, lt, shade(color, 0.7), '#ffffff'][i % 4]; x.globalAlpha = 0.7; const s = 2 + r() * 5; x.fillRect(r() * w, r() * h, s, s * (0.6 + r() * 0.6)); }
      x.globalAlpha = 1;
    } else if (kind === 'stone') {
      x.strokeStyle = dk; x.lineWidth = 2; x.strokeRect(1, 1, w - 2, h - 2);
      x.strokeStyle = lt; x.globalAlpha = 0.6; x.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) { x.beginPath(); let px = r() * w, py = 0; x.moveTo(px, py); while (py < h) { px += (r() - 0.5) * 40; py += 20 + r() * 30; x.lineTo(px, py); } x.stroke(); }
      x.globalAlpha = 1;
    } else if (kind === 'sand') {
      // packed sand: speckles and soft ripples (the dig site, desert yards)
      for (let i = 0; i < 900; i++) { x.fillStyle = [dk, lt, shade(color, 0.8)][i % 3]; x.globalAlpha = 0.35 + r() * 0.35; const s = 1 + r() * 2.5; x.fillRect(r() * w, r() * h, s, s); }
      x.globalAlpha = 0.25; x.strokeStyle = dk; x.lineWidth = 2;
      for (let i = 0; i < 6; i++) { x.beginPath(); const y0 = i * h / 6 + r() * 20; x.moveTo(0, y0); for (let k = 1; k <= 8; k++) x.quadraticCurveTo(k * w / 8 - w / 16, y0 + (r() - 0.5) * 14, k * w / 8, y0); x.stroke(); }
      x.globalAlpha = 1;
    } else if (kind === 'grid') {
      x.strokeStyle = dk; x.lineWidth = 2;
      for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * w / 4, 0); x.lineTo(i * w / 4, h); x.moveTo(0, i * h / 4); x.lineTo(w, i * h / 4); x.stroke(); }
    }
  }, true);
  texCache.set(key, t);
  return t;
}
const TILE = { tile: 2.4, wood: 4, carpet: 3, terrazzo: 4, stone: 5, grid: 2.4, sand: 4 };
export function floorMat(kind, color, w, d) {
  const t = floorTex(kind, color).clone();
  t.needsUpdate = true;
  const s = TILE[kind] || 4;
  t.repeat.set(w / s, d / s);
  return soft({ map: t, roughness: kind === 'stone' ? 0.42 : kind === 'tile' ? 0.55 : 0.88 });
}

// glowing screens: a small library of drawings, cached by name
const SCREEN = {
  code(x, w, h) {
    x.fillStyle = '#1e2a3a'; x.fillRect(0, 0, w, h);
    const r = seeded(3), cols = ['#7fd1ff', '#ffd27a', '#a8e6a1', '#f59ac0', '#d7dce4'];
    for (let i = 0; i < 9; i++) { let px = 10 + (i % 3) * 14; while (px < w - 20) { const l = 8 + r() * 34; x.fillStyle = cols[Math.floor(r() * 5)]; x.fillRect(px, 10 + i * 13, l, 6); px += l + 7; if (r() < 0.25) break; } }
  },
  chart(x, w, h) {
    x.fillStyle = '#f4f7fb'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#4d8ff0'; for (let i = 0; i < 6; i++) { const bh = 20 + ((i * 37) % 60); x.fillRect(14 + i * 22, h - 12 - bh, 14, bh); }
    x.strokeStyle = '#e8694f'; x.lineWidth = 3; x.beginPath(); x.moveTo(10, h - 30); x.lineTo(50, h - 60); x.lineTo(90, h - 45); x.lineTo(140, h - 90); x.stroke();
  },
  map(x, w, h) {
    x.fillStyle = '#163a52'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2d6b5a'; x.beginPath(); x.ellipse(w * 0.5, h * 0.55, w * 0.34, h * 0.28, 0.1, 0, 7); x.fill();
    x.strokeStyle = '#7fd1ff'; x.lineWidth = 2;
    for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(w * 0.5, h * 0.55, 18 + i * 22, 0, 7); x.globalAlpha = 0.35; x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = '#ffd27a';
    for (const [a, b] of [[0.2, 0.3], [0.7, 0.25], [0.8, 0.7], [0.35, 0.8], [0.55, 0.45]]) { x.beginPath(); x.moveTo(a * w, b * h - 6); x.lineTo(a * w + 5, b * h + 5); x.lineTo(a * w - 5, b * h + 5); x.fill(); }
  },
  plant(x, w, h) {
    x.fillStyle = '#10303a'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#4fd1c5'; x.lineWidth = 4; x.beginPath(); x.moveTo(10, h / 2); x.lineTo(w - 10, h / 2); x.stroke();
    [['#7fd1ff', 0.2], ['#a8e6a1', 0.45], ['#b18cff', 0.7], ['#ffd27a', 0.9]].forEach(([c, p]) => { x.fillStyle = c; x.beginPath(); x.arc(p * w, h / 2, 16, 0, 7); x.fill(); });
    x.fillStyle = '#d7dce4'; x.font = `700 13px ${FONT}`; x.textAlign = 'center';
    [LL('微过滤', 'Filter'), LL('反渗透', 'RO'), LL('紫外线', 'UV'), LL('新生水', 'NEWater')].forEach((s, i) => x.fillText(s, [0.2, 0.45, 0.7, 0.9][i] * w, h / 2 + 36, 58));
  },
  ticker(x, w, h) {
    x.fillStyle = '#0f1b2a'; x.fillRect(0, 0, w, h);
    const r = seeded(11);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
      const up = r() > 0.4; x.fillStyle = up ? '#5fd38d' : '#ff7a6b';
      x.font = `700 15px ${FONT}`; x.fillText(`${up ? '▲' : '▼'} ${(r() * 9 + 1).toFixed(2)}`, 14 + j * (w / 4), 26 + i * (h / 5.4));
    }
  },
  cctv(x, w, h) {
    x.fillStyle = '#111'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { x.fillStyle = ['#3b4a5a', '#4a5a4a', '#5a4a4a'][(i + j) % 3]; x.fillRect(4 + j * w / 3, 4 + i * h / 2, w / 3 - 8, h / 2 - 8); }
  },
  xray(x, w, h) {
    x.fillStyle = '#0c1620'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#d8eef7'; x.lineCap = 'round';
    x.lineWidth = 16; x.beginPath(); x.moveTo(w / 2, h - 6); x.lineTo(w / 2, h * 0.62); x.stroke();
    x.lineWidth = 9;
    [[-34, -60], [-14, -76], [6, -78], [26, -68], [44, -30]].forEach(([dx, dy]) => { x.beginPath(); x.moveTo(w / 2 + dx * 0.4, h * 0.6); x.lineTo(w / 2 + dx, h * 0.6 + dy); x.stroke(); });
  },
  kanban(x, w, h) {
    x.fillStyle = '#fbfbf7'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1d3c44'; x.font = `900 16px ${FONT}`; x.textAlign = 'center';
    [LL('待办', 'To do'), LL('进行中', 'Doing'), LL('完成', 'Done')].forEach((s, i) => { x.fillText(s, (i + 0.5) * w / 3, 22); if (i) x.fillRect(i * w / 3, 6, 2, h - 12); });
    const r = seeded(5), cols = ['#ffe27a', '#9fd8ff', '#ffb3c4', '#b6f0a8'];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - (i === 2 ? 0 : i); j++) { x.fillStyle = cols[Math.floor(r() * 4)]; x.fillRect(i * w / 3 + 14, 36 + j * 30, w / 3 - 28, 22); }
  },
  roster(x, w, h) {
    x.fillStyle = '#fbfbf7'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#9aa7b0'; x.lineWidth = 1.5;
    for (let i = 0; i <= 5; i++) { x.beginPath(); x.moveTo(8, 12 + i * (h - 24) / 5); x.lineTo(w - 8, 12 + i * (h - 24) / 5); x.stroke(); }
    for (let j = 0; j <= 7; j++) { x.beginPath(); x.moveTo(8 + j * (w - 16) / 7, 12); x.lineTo(8 + j * (w - 16) / 7, h - 12); x.stroke(); }
    const r = seeded(9), cols = ['#4d8ff0', '#f2b632', '#2a9d8f', '#e8694f'];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) if (r() > 0.35) { x.fillStyle = cols[Math.floor(r() * 4)]; x.fillRect(12 + j * (w - 16) / 7, 15 + i * (h - 24) / 5, (w - 16) / 7 - 8, (h - 24) / 5 - 6); }
  },
  city(x, w, h) {
    x.fillStyle = '#123'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2a8c84'; x.fillRect(0, h * 0.7, w, h * 0.3);
    const r = seeded(13);
    for (let i = 0; i < 14; i++) { const bw = 10 + r() * 14, bh = 30 + r() * 70, bx = i * (w / 14); x.fillStyle = '#1f4a6a'; x.fillRect(bx, h * 0.7 - bh, bw, bh); x.fillStyle = '#ffe27a'; for (let k = 0; k < bh / 12; k++) if (r() > 0.5) x.fillRect(bx + 3, h * 0.7 - bh + 4 + k * 12, 4, 4); }
    x.strokeStyle = '#7fd1ff'; x.lineWidth = 2; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(0, h * 0.82); x.lineTo(w, h * 0.82); x.stroke();
  },
  vitals(x, w, h) {
    x.fillStyle = '#0d1b1e'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#5fd38d'; x.lineWidth = 3; x.beginPath();
    for (let px = 0; px < w; px += 2) { const k = px % 60; x.lineTo(px, h * 0.35 - (k > 24 && k < 30 ? (k - 24) * 7 : k >= 30 && k < 34 ? (34 - k) * 9 - 20 : 0)); }
    x.stroke();
    x.fillStyle = '#ffd27a'; x.font = `900 22px ${FONT}`; x.fillText('36.8°C', 10, h - 16);
    x.fillStyle = '#7fd1ff'; x.fillText('♥ 92', w - 80, h - 16);
  },
  // the tech centre's monitors: an app mock-up, a code review, a camera that spots people, a release, a security watch, a shuttle's route
  design(x, w, h) {
    x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h);
    ['#ffffff', '#ffffff', '#1e2a3a'].forEach((bg, i) => {
      const px = 20 + i * 80;
      x.fillStyle = '#2b2f3a'; x.fillRect(px - 3, 14, 62, 134); x.fillStyle = bg; x.fillRect(px, 20, 56, 122);
      x.fillStyle = i ? '#4d8ff0' : '#c9ced6'; x.fillRect(px, 20, 56, 16);
      x.fillStyle = i === 2 ? '#3b4a5f' : '#e9eef0'; for (let k = 0; k < 3; k++) x.fillRect(px + 6, 44 + k * 18, 44, 12);
      x.fillStyle = i ? '#f2b632' : '#c9ced6'; x.fillRect(px + 6, 112, 44, 20);
    });
  },
  review(x, w, h) {
    x.fillStyle = '#1e2a3a'; x.fillRect(0, 0, w, h);
    const r = seeded(8);
    for (let i = 0; i < 10; i++) {
      const y = 8 + i * 15, k = i === 4 || i === 5 ? 1 : i === 6 ? 2 : 0;
      if (k) { x.fillStyle = k === 1 ? '#5a2b33' : '#1f4d33'; x.fillRect(0, y - 2, w, 13); }
      x.fillStyle = '#5d6d7e'; x.fillRect(6, y, 12, 8);
      let px = 28 + (i % 3) * 10; while (px < w - 30) { const l = 10 + r() * 36; x.fillStyle = k === 1 ? '#ff9a8a' : k === 2 ? '#8fe3a8' : ['#7fd1ff', '#ffd27a', '#d7dce4'][Math.floor(r() * 3)]; x.fillRect(px, y, l, 8); px += l + 7; if (r() < 0.3) break; }
    }
    x.fillStyle = '#ffe27a'; x.fillRect(w - 78, 60, 70, 34); x.fillStyle = '#7a5a1a'; x.fillRect(w - 70, 68, 50, 6); x.fillRect(w - 70, 80, 36, 6);
  },
  detect(x, w, h) {
    x.fillStyle = '#9fb7c9'; x.fillRect(0, 0, w, h * 0.45); x.fillStyle = '#5d646e'; x.fillRect(0, h * 0.45, w, h * 0.55);
    x.fillStyle = '#f4f4f0'; for (let i = 0; i < 5; i++) x.fillRect(70 + i * 26, h * 0.62, 16, h * 0.3);
    x.fillStyle = '#e8694f'; x.fillRect(150, 54, 16, 26); x.beginPath(); x.arc(158, 48, 7, 0, 7); x.fill(); x.fillRect(150, 80, 6, 18); x.fillRect(160, 80, 6, 18);
    x.fillStyle = '#4d8ff0'; x.fillRect(24, 74, 64, 26); x.fillRect(34, 62, 40, 14);
    x.lineWidth = 3; x.font = `700 12px ${FONT}`;
    for (const [bx, by, bw, bh, c, s] of [[140, 36, 36, 66, '#5fd38d', LL('行人 98%', 'Person 98%')], [18, 56, 76, 48, '#ffd27a', LL('汽车 95%', 'Car 95%')]]) { x.strokeStyle = c; x.strokeRect(bx, by, bw, bh); x.fillStyle = c; x.fillRect(bx, by - 15, x.measureText(s).width + 6, 14); x.fillStyle = '#16233a'; x.fillText(s, bx + 3, by - 4); }
  },
  deploy(x, w, h) {
    x.fillStyle = '#10303a'; x.fillRect(0, 0, w, h);
    x.font = `900 20px ${FONT}`; x.fillStyle = '#ffffff'; x.fillText(LL('版本 2.0', 'Version 2.0'), 14, 34);
    x.fillStyle = '#2b4a55'; x.fillRect(14, 60, w - 28, 22); x.fillStyle = '#5fd38d'; x.fillRect(14, 60, (w - 28) * 0.87, 22);
    x.fillStyle = '#ffd27a'; x.font = `900 22px ${FONT}`; x.fillText('87%', 14, 120);
    x.fillStyle = '#5fd38d'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(120 + i * 34, 112, 9, 0, 7); x.fill(); }
  },
  shield(x, w, h) {
    x.fillStyle = '#0f1b2a'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2bb3a3'; x.beginPath(); x.moveTo(60, 24); x.lineTo(100, 38); x.lineTo(96, 90); x.lineTo(60, 128); x.lineTo(24, 90); x.lineTo(20, 38); x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = 8; x.beginPath(); x.moveTo(42, 76); x.lineTo(56, 92); x.lineTo(82, 58); x.stroke();
    x.fillStyle = '#5fd38d'; for (let i = 0; i < 5; i++) x.fillRect(130, 30 + i * 22, 30 + ((i * 41) % 80), 10);
    x.fillStyle = '#ff7a6b'; x.fillRect(130, 140, 50, 10);
  },
  route(x, w, h) {
    x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffffff'; x.font = `900 22px ${FONT}`; x.fillText(LL('下一站：科技园', 'Next: Science Park'), 14, 34, w - 24);
    x.fillStyle = '#2bb3a3'; x.fillRect(20, 92, w - 40, 8);
    for (let i = 0; i < 5; i++) { x.fillStyle = i === 2 ? '#ffd27a' : '#ffffff'; x.beginPath(); x.arc(24 + i * (w - 48) / 4, 96, i === 2 ? 12 : 8, 0, 7); x.fill(); }
    x.fillStyle = '#9fd8ff'; x.font = `700 16px ${FONT}`; x.fillText(LL('无人驾驶 · 测试中', 'Self-driving · Testing'), 14, 140, w - 24);
  },
};
const screenCache = new Map();
export function screenMat(name, glow = 0.55) {
  const k = name + glow;
  if (!screenCache.has(k)) {
    const t = canvasTex(256, 160, (x, w, h) => SCREEN[name](x, w, h));
    screenCache.set(k, soft({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow, roughness: 0.4 }));
  }
  return screenCache.get(k);
}
// a board drawn with a custom canvas function (departure board, menus …)
function drawMat(w, h, draw, glow = 0) {
  const t = canvasTex(Math.round(w), Math.round(h), (x, W, Hh) => draw(x, W, Hh));
  return soft({ map: t, roughness: 0.6, ...(glow ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow } : {}) });
}

// paintings for the arts centre (and a few lobbies)
const ART = {
  boat(x, w, h) { x.fillStyle = '#ffd9a0'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2994a'; x.beginPath(); x.arc(w * 0.7, h * 0.4, h * 0.16, 0, 7); x.fill(); x.fillStyle = '#3a7ca5'; x.fillRect(0, h * 0.62, w, h * 0.38); x.fillStyle = '#7a4a2a'; x.beginPath(); x.moveTo(w * 0.2, h * 0.62); x.lineTo(w * 0.55, h * 0.62); x.lineTo(w * 0.5, h * 0.72); x.lineTo(w * 0.25, h * 0.72); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(w * 0.37, h * 0.6); x.lineTo(w * 0.37, h * 0.3); x.lineTo(w * 0.5, h * 0.6); x.fill(); },
  orchid(x, w, h) { x.fillStyle = '#f3efe6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3d7a4a'; x.lineWidth = 6; x.beginPath(); x.moveTo(w / 2, h); x.quadraticCurveTo(w * 0.4, h * 0.5, w * 0.6, h * 0.2); x.stroke(); [[0.6, 0.2], [0.45, 0.4], [0.58, 0.55]].forEach(([a, b]) => { x.fillStyle = '#b36bd4'; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(a * w + Math.cos(k * 1.26) * 14, b * h + Math.sin(k * 1.26) * 14, 12, 7, k * 1.26, 0, 7); x.fill(); } x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(a * w, b * h, 6, 0, 7); x.fill(); }); },
  shops(x, w, h) { x.fillStyle = '#bfe3f2'; x.fillRect(0, 0, w, h); ['#f2b5b5', '#f7e08a', '#a8dcc4', '#c4b5f2', '#f7c08a'].forEach((c, i) => { const bw = w / 5; x.fillStyle = c; x.fillRect(i * bw, h * 0.3, bw - 2, h * 0.7); x.fillStyle = '#7a4a2a'; x.beginPath(); x.moveTo(i * bw - 2, h * 0.32); x.lineTo(i * bw + bw / 2, h * 0.18); x.lineTo(i * bw + bw + 2, h * 0.32); x.fill(); x.fillStyle = '#ffffff'; x.fillRect(i * bw + bw * 0.25, h * 0.45, bw * 0.5, h * 0.18); x.fillStyle = '#5a3b2a'; x.fillRect(i * bw + bw * 0.35, h * 0.75, bw * 0.3, h * 0.25); }); },
  dots(x, w, h) { x.fillStyle = '#1d3c44'; x.fillRect(0, 0, w, h); const r = seeded(21); for (let i = 0; i < 26; i++) { x.fillStyle = ['#e3ef7d', '#f2b632', '#e8694f', '#4d8ff0', '#f2abc2'][i % 5]; x.beginPath(); x.arc(r() * w, r() * h, 6 + r() * 22, 0, 7); x.fill(); } },
  sea(x, w, h) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fd3f0'); g.addColorStop(0.5, '#f4f0e0'); g.addColorStop(0.52, '#2f7fa8'); g.addColorStop(1, '#174e6a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffffff'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, h * 0.6 + i * 12); for (let px = 0; px <= w; px += 20) x.quadraticCurveTo(px + 5, h * 0.6 + i * 12 - 5, px + 10, h * 0.6 + i * 12); x.stroke(); } },
  lines(x, w, h) { x.fillStyle = '#f6f1e7'; x.fillRect(0, 0, w, h); [['#e8694f', 0.2], ['#2a8c84', 0.5], ['#f2b632', 0.75]].forEach(([c, p]) => { x.fillStyle = c; x.fillRect(p * w - 10, 0, 22, h); }); x.fillStyle = '#1d3c44'; x.fillRect(0, h * 0.62, w, 14); },
};
const artCache = new Map();
export function artMat(kind) {
  if (!artCache.has(kind)) artCache.set(kind, soft({ map: canvasTex(200, 150, (x, w, h) => ART[kind](x, w, h)), roughness: 0.8 }));
  return artCache.get(kind);
}

// ---------- the kit ----------
// Every piece of furniture is placed at (x, z) and turned by ry (quarter turns only), and adds its footprint
// to `obs` so the explorer walks round it.
export function makeKit(root, obs, lite = false) {
  const P = (g, geo, c, x = 0, y = 0, z = 0, o = {}) => {
    const m = mesh(geo, c);
    m.position.set(x, y, z);
    if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
    if (o.noShadow) m.castShadow = false;
    g.add(m);
    return m;
  };
  const at = (x, z, ry = 0, y = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; root.add(g); return g; };
  const solid = (x, z, w, d, ry = 0) => {
    const q = Math.abs(Math.round(ry / H)) % 2, hw = (q ? d : w) / 2, hd = (q ? w : d) / 2;
    obs.push({ t: 'r', x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd });
  };
  const round = (x, z, r) => obs.push({ t: 'c', x, z, r });
  const legs = (g, w, d, h, c, r = 0.04) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, cyl(r, r, h, 6), c, sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08)); };
  const screen = (g, name, w, h, x, y, z, o = {}) => {
    P(g, box(w + 0.08, h + 0.08, 0.05), o.frame || '#2b2f3a', x, y, z - 0.03, o);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), typeof name === 'string' ? screenMat(name, o.glow) : name);
    s.position.set(x, y, z); if (o.ry) s.rotation.y = o.ry; if (o.rx) s.rotation.x = o.rx;
    g.add(s);
    return s;
  };
  const monitor = (g, x, y, z, name = 'code', w = 0.62) => {
    P(g, box(0.06, 0.26, 0.06), '#3b3f4a', x, y + 0.13, z - 0.04);
    P(g, box(0.26, 0.02, 0.18), '#3b3f4a', x, y + 0.01, z - 0.04);
    screen(g, name, w, w * 0.6, x, y + 0.28 + w * 0.3, z);
  };

  const K = {
    at, solid, round, P, screen, monitor,
    fades: [], // { group, test(x, z), inside? }: parts that turn see-through while the explorer is inside them; 'inside' is shown only then
    // ----- basics -----
    counter(x, z, o = {}) {
      const { w = 3, d = 0.9, h = 1.05, color = '#e9e2d0', top = '#fbfaf6', ry = 0, glass } = o, g = at(x, z, ry);
      P(g, box(w, h, d), color, 0, h / 2, 0);
      P(g, box(w + 0.12, 0.07, d + 0.14), top, 0, h + 0.035, 0);
      if (o.band) P(g, box(w + 0.01, 0.16, d + 0.01), o.band, 0, h - 0.25, 0);
      if (glass) { const gm = soft({ color: '#cfeaf4', transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false }); const p = P(g, box(w, 0.8, 0.03), gm, 0, h + 0.47, 0); p.castShadow = false; }
      solid(x, z, w, d, ry);
      return g;
    },
    desk(x, z, o = {}) {
      const { w = 1.8, d = 0.85, ry = 0, color = '#e2d3b8', pc = 'code', chair = '#3b4a5f', legsC = '#9aa3ad' } = o, g = at(x, z, ry);
      P(g, box(w, 0.06, d), color, 0, 0.76, 0);
      for (const s of [-1, 1]) P(g, box(0.05, 0.74, d - 0.1), legsC, s * (w / 2 - 0.06), 0.37, 0);
      if (pc) { if (o.two) { monitor(g, -0.36, 0.79, -0.18, pc, 0.52); monitor(g, 0.36, 0.79, -0.18, o.two, 0.52); } else monitor(g, 0, 0.79, -0.18, pc); P(g, box(0.5, 0.02, 0.16), '#3b3f4a', 0, 0.8, 0.18); }
      if (o.items) o.items(g);
      if (chair) K.chairIn(g, 0, d / 2 + 0.38, Math.PI, chair);
      solid(x, z, w, d, ry);
      return g;
    },
    chairIn(g, x, z, ry, color = '#3b4a5f') {
      const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
      P(c, box(0.5, 0.08, 0.48), color, 0, 0.48, 0);
      P(c, box(0.5, 0.55, 0.07), color, 0, 0.8, -0.24);
      P(c, cyl(0.03, 0.03, 0.42, 6), '#6b7079', 0, 0.24, 0);
      P(c, cyl(0.24, 0.24, 0.04, 10), '#6b7079', 0, 0.03, 0);
      return c;
    },
    chair(x, z, ry = 0, color = '#3b4a5f') { K.chairIn(at(x, z), 0, 0, ry, color); round(x, z, 0.3); },
    stool(x, z, color = '#e8694f') { const g = at(x, z); P(g, cyl(0.22, 0.22, 0.07, 14), color, 0, 0.5, 0); P(g, cyl(0.04, 0.06, 0.5, 8), '#8a9099', 0, 0.25, 0); round(x, z, 0.25); },
    table(x, z, o = {}) {
      const { w = 1.6, d = 1.0, r, h = 0.76, color = '#e2d3b8', ry = 0, leg = '#8a9099', cloth } = o, g = at(x, z, ry);
      if (r) {
        P(g, cyl(r, r, 0.06, 28), cloth || color, 0, h, 0);
        if (cloth) P(g, cyl(r + 0.02, r + 0.12, h - 0.05, 28, 1), cloth, 0, (h - 0.05) / 2, 0);
        else { P(g, cyl(0.06, 0.06, h, 8), leg, 0, h / 2, 0); P(g, cyl(0.35, 0.35, 0.04, 14), leg, 0, 0.02, 0); }
        round(x, z, r);
      } else {
        P(g, box(w, 0.06, d), color, 0, h, 0);
        legs(g, w, d, h, leg);
        solid(x, z, w, d, ry);
      }
      if (o.items) o.items(g, h);
      return g;
    },
    seats(x, z, o = {}) {
      const { n = 4, ry = 0, color = '#4d8ff0' } = o, g = at(x, z, ry), w = n * 0.62;
      P(g, box(w, 0.06, 0.1), '#8a9099', 0, 0.3, 0);
      for (const s of [-1, 1]) P(g, box(0.06, 0.3, 0.5), '#8a9099', s * (w / 2 - 0.1), 0.15, 0);
      for (let i = 0; i < n; i++) {
        const sx = -w / 2 + 0.31 + i * 0.62;
        P(g, box(0.54, 0.08, 0.5), color, sx, 0.46, 0.02);
        P(g, box(0.54, 0.5, 0.07), color, sx, 0.74, -0.24, { rx: -0.12 });
      }
      solid(x, z, w, 0.6, ry);
      return g;
    },
    sofa(x, z, o = {}) {
      const { w = 2.2, ry = 0, color = '#7a8fb5' } = o, g = at(x, z, ry);
      P(g, box(w, 0.42, 0.9), color, 0, 0.21, 0);
      P(g, box(w, 0.6, 0.22), shade(color, 0.9), 0, 0.6, -0.36);
      for (const s of [-1, 1]) P(g, box(0.2, 0.62, 0.9), shade(color, 0.9), s * (w / 2 - 0.1), 0.31, 0);
      for (let i = 0; i < Math.round(w / 0.8); i++) P(g, box(w / Math.round(w / 0.8) - 0.06, 0.12, 0.62), tint(color, 0.12), -w / 2 + (i + 0.5) * w / Math.round(w / 0.8), 0.47, 0.08);
      solid(x, z, w, 0.9, ry);
      return g;
    },
    shelf(x, z, o = {}) {
      const { w = 2, h = 2.1, d = 0.5, ry = 0, color = '#c9b08a', fill = 'books' } = o, g = at(x, z, ry), r = seeded(Math.round(x * 13 + z * 7) + 99);
      for (const s of [-1, 1]) P(g, box(0.05, h, d), color, s * (w / 2 - 0.025), h / 2, 0);
      P(g, box(w, h, 0.03), shade(color, 0.85), 0, h / 2, -d / 2 + 0.015);
      const rows = Math.round(h / 0.5);
      for (let i = 0; i <= rows; i++) P(g, box(w, 0.04, d), color, 0, 0.05 + i * (h - 0.06) / rows, 0);
      const pal = { books: ['#e8694f', '#4d8ff0', '#f2b632', '#2a9d8f', '#9b6fe0'], bottles: ['#ffffff', '#f2f2f2', '#e8f4f8', '#fde9d9'], linen: ['#ffffff', '#f4f1ea', '#eaf2f6'], boxes: ['#c9a66b', '#d8b67e', '#b98e55'], files: ['#4d8ff0', '#e8694f', '#f2b632', '#5aac5f'], art: ['#e9e2d0', '#d9cfb6'] }[fill];
      for (let i = 0; i < rows; i++) {
        let px = -w / 2 + 0.1;
        const y0 = 0.07 + i * (h - 0.06) / rows;
        while (px < w / 2 - 0.2) {
          const c = pal[Math.floor(r() * pal.length)];
          if (fill === 'bottles') { P(g, cyl(0.06, 0.06, 0.2, 8), c, px + 0.06, y0 + 0.1, 0); P(g, cyl(0.035, 0.035, 0.05, 6), '#e8694f', px + 0.06, y0 + 0.22, 0); px += 0.16; }
          else if (fill === 'linen') { P(g, box(0.42, 0.26, d - 0.1), c, px + 0.21, y0 + 0.13, 0); P(g, box(0.42, 0.02, d - 0.09), '#d9e6ec', px + 0.21, y0 + 0.12, 0); px += 0.46; }
          else if (fill === 'boxes' || fill === 'art') { const bw = 0.35 + r() * 0.3; P(g, box(bw, 0.3 + r() * 0.1, d - 0.08), c, px + bw / 2, y0 + 0.18, 0); px += bw + 0.05; }
          else { const bw = 0.06 + r() * 0.05, bh = 0.28 + r() * 0.12; P(g, box(bw, bh, d - 0.12), c, px + bw / 2, y0 + bh / 2, 0.02); px += bw + 0.01; }
        }
      }
      solid(x, z, w, d, ry);
      return g;
    },
    plant(x, z, s = 1) {
      const g = at(x, z);
      P(g, cyl(0.28 * s, 0.22 * s, 0.5 * s, 12), '#d6ccb5', 0, 0.25 * s, 0);
      const r = seeded(Math.round(x * 31 + z * 17) + 5);
      for (let i = 0; i < 6; i++) P(g, sph(0.26 * s, 10, 8), ['#4f9d5a', '#5aac5f', '#3f8a4c'][i % 3], (r() - 0.5) * 0.4 * s, (0.75 + r() * 0.55) * s, (r() - 0.5) * 0.4 * s);
      round(x, z, 0.32 * s);
      return g;
    },
    rug(x, z, w, d, color, ry = 0) { const g = at(x, z, ry); const m = P(g, box(w, 0.02, d), color, 0, 0.012, 0); m.castShadow = false; return g; },
    bin(x, z, color = '#5aac5f') { const g = at(x, z); P(g, cyl(0.22, 0.19, 0.6, 12), color, 0, 0.3, 0); P(g, cyl(0.23, 0.23, 0.05, 12), shade(color, 0.8), 0, 0.62, 0); round(x, z, 0.24); },
    cabinet(x, z, o = {}) { const { w = 1.2, h = 1.0, d = 0.5, ry = 0, color = '#c9ced6' } = o, g = at(x, z, ry); P(g, box(w, h, d), color, 0, h / 2, 0); for (let i = 0; i < Math.round(h / 0.32); i++) P(g, box(0.18, 0.03, 0.02), '#6b7079', 0, 0.2 + i * 0.32, d / 2 + 0.01); solid(x, z, w, d, ry); return g; },
    sink(x, z, o = {}) {
      const { ry = 0, w = 1.0 } = o, g = at(x, z, ry);
      P(g, box(w, 0.85, 0.55), '#e9eef0', 0, 0.425, 0);
      P(g, box(w * 0.7, 0.06, 0.4), '#c9d6dc', 0, 0.86, 0.02);
      P(g, cyl(0.02, 0.02, 0.3, 6), '#b9c0c8', 0, 1.0, -0.18);
      P(g, cyl(0.02, 0.02, 0.18, 6), '#b9c0c8', 0, 1.14, -0.1, { rx: H });
      P(g, box(0.16, 0.24, 0.1), '#f2f7fa', w / 2 - 0.12, 1.25, -0.24);
      if (o.mirror !== false) P(g, box(w * 0.8, 0.7, 0.03), soft({ color: '#dff3ff', roughness: 0.1, metalness: 0.4 }), 0, 1.7, -0.26);
      solid(x, z, w, 0.55, ry);
      return g;
    },
    pillar(x, z, r = 0.4, color = '#e9e4d8') { const g = at(x, z); P(g, cyl(r, r, WALL_H, 18), color, 0, WALL_H / 2, 0); P(g, cyl(r + 0.08, r + 0.08, 0.15, 18), shade(color, 0.9), 0, 0.075, 0); round(x, z, r); return g; },
    crate(x, z, o = {}) { const { w = 1.0, h = 0.8, d = 0.8, ry = 0, color = '#c9a66b' } = o, g = at(x, z, ry); P(g, box(w, h, d), color, 0, h / 2, 0); for (const y of [0.1, h - 0.1]) P(g, box(w + 0.02, 0.08, d + 0.02), shade(color, 0.8), 0, y, 0); if (o.label) sign(g, o.label, w * 0.7, 0.22, 0, h * 0.55, d / 2 + 0.012, { bg: '#fbfaf3', fg: '#7a4a2a' }); solid(x, z, w, d, ry); return g; },
    machine(x, z, o = {}) {
      const { w = 1.4, h = 1.6, d = 1.0, ry = 0, color = '#d9dde2', panel = '#2a9d8f' } = o, g = at(x, z, ry);
      P(g, box(w, h, d), color, 0, h / 2, 0);
      P(g, box(w * 0.5, h * 0.3, 0.04), '#2b2f3a', 0, h * 0.65, d / 2 + 0.02);
      for (let i = 0; i < 3; i++) P(g, sph(0.04, 8, 6), glowMat(['#5fd38d', '#ffd27a', panel][i], 0.8), -w * 0.15 + i * w * 0.15, h * 0.4, d / 2 + 0.03);
      solid(x, z, w, d, ry);
      return g;
    },
    tank(x, z, o = {}) {
      const { r = 1.1, h = 2.6, color = '#cfd8dc', band = '#2a9d8f' } = o, g = at(x, z);
      P(g, cyl(r, r, h, 24), color, 0, h / 2, 0);
      P(g, sph(r, 24, 10), color, 0, h, 0, { s: [1, 0.35, 1] });
      for (const y of [0.4, h - 0.4]) P(g, cyl(r + 0.03, r + 0.03, 0.12, 24), band, 0, y, 0);
      P(g, box(0.5, 0.3, 0.05), '#fbfaf3', 0, h * 0.55, r + 0.01);
      round(x, z, r);
      return g;
    },
    pipe(x0, y0, z0, x1, y1, z1, r = 0.16, color = '#7fb8c9') { rod(root, v(x0, y0, z0), v(x1, y1, z1), r, color, 10); },
    stove(x, z, o = {}) {
      const { w = 1.6, ry = 0 } = o, g = at(x, z, ry);
      P(g, box(w, 0.9, 0.8), '#b9c0c8', 0, 0.45, 0);
      for (let i = 0; i < Math.round(w / 0.8); i++) {
        const sx = -w / 2 + 0.4 + i * 0.8;
        P(g, cyl(0.2, 0.2, 0.04, 14), '#2b2f3a', sx, 0.92, 0);
        if (o.wok !== false) P(g, new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), soft({ color: '#3b3f4a', side: THREE.DoubleSide, metalness: 0.3, roughness: 0.4 }), sx, 1.22, 0);
      }
      solid(x, z, w, 0.8, ry);
      return g;
    },
    fridge(x, z, o = {}) { const { ry = 0, w = 0.9, color = '#e9eef0' } = o, g = at(x, z, ry); P(g, box(w, 2.0, 0.75), color, 0, 1.0, 0); P(g, box(w - 0.04, 0.02, 0.02), '#b9c0c8', 0, 1.3, 0.38); P(g, box(0.04, 0.5, 0.05), '#9aa3ad', w / 2 - 0.12, 1.5, 0.4); solid(x, z, w, 0.75, ry); return g; },
    screenOn(x, y, z, o = {}) { const g = at(x, z, o.ry || 0, y); screen(g, o.name || 'chart', o.w || 2, o.h || 1.2, 0, 0, 0.05, o); return g; },
    board(x, y, z, o = {}) {
      // a flat board on a wall (no footprint): text sign or a custom canvas drawing
      const g = at(x, z, o.ry || 0, y), { w = 2, h = 1 } = o;
      if (o.draw) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), drawMat(w * 120, h * 120, o.draw, o.glow)); m.position.z = 0.04; g.add(m); P(g, box(w + 0.1, h + 0.1, 0.05), o.frame || '#2b2f3a', 0, 0, 0.0); }
      else sign(g, o.text, w, h, 0, 0, 0.04, { bg: o.bg || '#ffffff', fg: o.fg || '#1d3c44', size: o.size });
      return g;
    },
    painting(x, y, z, o = {}) { const g = at(x, z, o.ry || 0, y), { w = 1.6, h = 1.2, art = 'boat' } = o; P(g, box(w + 0.16, h + 0.16, 0.06), o.frame || '#7a5a3c', 0, 0, 0); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), artMat(art)); m.position.z = 0.035; g.add(m); if (o.label !== false) P(g, box(0.3, 0.16, 0.02), '#fbfaf3', w / 2 + 0.35, -h / 2 + 0.1, 0.01); return g; },
    partition(x, z, o = {}) { const { w = 6, h = 2.6, ry = 0, color = '#f4f1ea' } = o, g = at(x, z, ry); P(g, box(w, h, 0.25), color, 0, h / 2, 0); solid(x, z, w, 0.3, ry); return g; },
    posts(x0, z0, x1, z1, color = '#3559b8') {
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.4));
      for (let i = 0; i <= n; i++) { const g = at(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); P(g, cyl(0.04, 0.04, 0.95, 8), '#b9c0c8', 0, 0.48, 0); P(g, cyl(0.16, 0.16, 0.04, 12), '#8a9099', 0, 0.02, 0); }
      rod(root, v(x0, 0.88, z0), v(x1, 0.88, z1), 0.025, color, 4);
      if (x0 === x1) obs.push({ t: 'r', x0: x0 - 0.12, x1: x0 + 0.12, z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
      else obs.push({ t: 'r', x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: z0 - 0.12, z1: z0 + 0.12 });
    },
    bed(x, z, o = {}) {
      const { ry = 0, kind = 'hotel', color = '#ffffff', w = kind === 'hotel' ? 2.0 : 1.0 } = o, g = at(x, z, ry), L = 2.1;
      if (kind === 'hospital') { P(g, box(w, 0.08, L), '#b9c0c8', 0, 0.6, 0); legs(g, w, L, 0.6, '#b9c0c8', 0.03); P(g, box(w - 0.06, 0.16, L - 0.1), color, 0, 0.72, 0); P(g, box(w, 0.6, 0.06), '#b9c0c8', 0, 0.95, -L / 2); P(g, box(w * 0.6, 0.12, 0.4), '#ffffff', 0, 0.86, -L / 2 + 0.35); for (const s of [-1, 1]) P(g, box(0.04, 0.25, L * 0.5), '#9aa3ad', s * (w / 2), 0.85, 0.1); }
      else { P(g, box(w, 0.36, L), '#6b5a4a', 0, 0.18, 0); P(g, box(w - 0.04, 0.24, L - 0.06), '#ffffff', 0, 0.48, 0); P(g, box(w + 0.02, 0.06, L * 0.42), o.throw || '#3559b8', 0, 0.61, L * 0.18); P(g, box(w + 0.2, 1.1, 0.12), o.head || '#8a6a4a', 0, 0.55, -L / 2 - 0.04); for (const s of [-1, 1]) P(g, box(0.6, 0.16, 0.36), '#fbfaf6', s * 0.45, 0.68, -L / 2 + 0.3); }
      solid(x, z, w + (kind === 'hotel' ? 0.2 : 0), L + 0.1, ry);
      return g;
    },
    bench(x, z, o = {}) { const { w = 2, ry = 0, color = '#a87d55' } = o, g = at(x, z, ry); P(g, box(w, 0.08, 0.5), color, 0, 0.45, 0); for (const s of [-1, 1]) P(g, box(0.08, 0.45, 0.45), shade(color, 0.8), s * (w / 2 - 0.15), 0.22, 0); solid(x, z, w, 0.5, ry); return g; },
    lamp(x, z) { const g = at(x, z); P(g, cyl(0.02, 0.02, 1.5, 6), '#3b3f4a', 0, 0.75, 0); P(g, new THREE.ConeGeometry(0.25, 0.3, 14, 1, true), soft({ color: '#fbe7b2', emissive: '#fbe7b2', emissiveIntensity: 0.5, side: THREE.DoubleSide }), 0, 1.6, 0); round(x, z, 0.2); return g; },
  };
  return K;
}

// ---------- still figures: people who only sit or lie as part of the scenery (no chat, no shadow) ----------
const figure = look => {
  const ch = makeCharacter({ pack: false, ...look }), s = look.age === 'kid' ? 0.8 : 1;
  ch.root.scale.setScalar(s);
  return { ch, s };
};
const noShadow = r => r.traverse(o => { if (o.isMesh) o.castShadow = false; });
// on a seat whose cushion top is `top` high and whose backrest's front face is at `back` (in the seat's own z)
function seatPerson(g, x, z, look, pose = {}, top = 0.5, back = -0.205) {
  const { ch, s } = figure(look);
  ch.sit(pose);
  ch.root.position.set(x, top + 0.1 - 0.575 * s, z + back + 0.28 * s);
  noShadow(ch.root); g.add(ch.root);
  return ch.root;
}
// in a K.bed('hospital') group: head on the pillow at the -z end, under a blanket
function bedPerson(g, look, pose = {}, blanket = '#9fd3e6') {
  const { ch, s } = figure(look);
  ch.lie(pose);
  ch.root.position.set(0, 0.8 + 0.1 * s, -0.68 + 1.47 * s);
  noShadow(ch.root); g.add(ch.root);
  const b = mesh(box(0.96, 0.3, 1.2), mat(blanket)); b.position.set(0, 0.97, 0.42); b.rotation.x = 0.08; g.add(b);
  const f = mesh(box(0.96, 0.08, 0.3), mat('#ffffff')); f.position.set(0, 1.11, -0.12); f.rotation.x = 0.08; g.add(f);
  return ch.root;
}

// ---------- props used by only one building (kept here so the plans stay readable) ----------
function airportBits(K) {
  const { at, P, solid, round, screen } = K;
  return {
    checkin(x, z, n) {
      // a counter with a luggage scale and conveyor; the agent stands on the -z side
      K.counter(x, z, { w: 2.2, d: 0.85, color: '#dfe6ee', band: '#3a6ea5' });
      const g = at(x + 1.6, z);
      P(g, box(0.9, 0.35, 0.9), '#9aa3ad', 0, 0.175, 0);
      P(g, box(0.86, 0.04, 0.86), '#3b3f4a', 0, 0.37, 0);
      P(g, box(0.9, 0.3, 0.9), '#6b7079', 0, 0.15, -0.9);
      solid(x + 1.6, z - 0.45, 0.9, 1.8);
      K.monitor(at(x - 0.4, z), 0, 1.12, 0.15, 'chart', 0.4);
      K.board(x, 2.55, z - 1.35, { w: 1.2, h: 0.42, text: LL(`${n} 号柜台`, `Counter ${n}`), bg: '#3a6ea5', fg: '#ffffff' });
    },
    xray(x, z, ry = 0) {
      // conveyor along local z with a tunnel in the middle
      const g = at(x, z, ry);
      P(g, box(0.9, 0.75, 5.2), '#b9c0c8', 0, 0.375, 0);
      P(g, box(0.82, 0.04, 5.2), '#2b2f3a', 0, 0.77, 0);
      P(g, box(1.3, 1.6, 1.8), '#e9eef0', 0, 0.8, 0);
      P(g, box(0.86, 0.6, 1.82), '#3b3f4a', 0, 0.98, 0);
      screen(g, 'xray', 0.6, 0.45, -0.95, 1.4, 0.6, { ry: -H });
      P(g, box(0.5, 0.18, 0.4), '#4d8ff0', 0, 0.87, 1.9);
      P(g, box(0.5, 0.18, 0.4), '#e8694f', 0, 0.87, -2.0);
      solid(x, z, 1.3, 5.2, ry);
    },
    archGate(x, z, ry = 0) {
      const g = at(x, z, ry);
      for (const s of [-1, 1]) { P(g, box(0.22, 2.3, 0.5), '#d9dde2', s * 0.72, 1.15, 0); solid(x + (ry ? 0 : s * 0.72), z + (ry ? s * 0.72 : 0), 0.22, 0.5, ry); }
      P(g, box(1.66, 0.25, 0.5), '#d9dde2', 0, 2.42, 0);
      P(g, sph(0.06, 8, 6), glowMat('#5fd38d'), 0, 2.42, 0.27);
    },
    booth(x, z, ry = 0) {
      const g = at(x, z, ry);
      P(g, box(1.8, 1.15, 1.5), '#3a4a5f', 0, 0.575, 0);
      P(g, box(1.84, 0.06, 1.54), '#e9eef0', 0, 1.18, 0);
      const gm = soft({ color: '#cfeaf4', transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false });
      P(g, box(1.8, 0.9, 0.04), gm, 0, 1.65, 0.74).castShadow = false;
      K.monitor(g, -0.4, 1.21, 0.4, 'chart', 0.36);
      solid(x, z, 1.8, 1.5, ry);
    },
    jetBridge(x0, x1, zA, zB, zC, xDock, fl) {
      // a glass-sided boarding bridge: a tube sloping up from the gate (at zA) to a cab docked at the plane's door.
      // The walkway inside is open; the layout's lift() raises whoever walks in it.
      const frame = '#8d96a0', panel = '#e4e8ec', stripe = '#3a6ea5', carpet = '#5f7fa6', dark = '#3b3f4a';
      const gm = soft({ color: '#cfeaf4', transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false });
      const w = x1 - x0, xc = (x0 + x1) / 2, run = zA - zB, a = Math.atan2(fl, run), len = Math.hypot(run, fl);
      const tube = at(xc, (zA + zB) / 2, 0, fl / 2); tube.rotation.x = a; // local y is up from its floor, local z runs along it
      P(tube, box(w, 0.3, len), frame, 0, -0.15, 0);
      P(tube, box(w - 0.4, 0.02, len), carpet, 0, 0.01, 0);
      for (const s of [-1, 1]) {
        const sx = s * (w / 2 - 0.06);
        P(tube, box(0.12, 0.95, len), panel, sx, 0.475, 0);
        P(tube, box(0.13, 0.12, len), stripe, sx, 0.82, 0);
        P(tube, box(0.04, 1.35, len), gm, sx, 1.625, 0).castShadow = false;
      }
      P(tube, box(w, 0.05, len), gm, 0, 2.33, 0).castShadow = false;
      const n = Math.max(2, Math.round(len / 1.1));
      for (let i = 0; i <= n; i++) {
        const zz = -len / 2 + i * len / n;
        for (const s of [-1, 1]) P(tube, box(0.16, 2.35, 0.14), frame, s * (w / 2 - 0.06), 1.175, zz);
        P(tube, box(w + 0.04, 0.14, 0.16), frame, 0, 2.36, zz);
      }
      // the cab, level with the plane's door sill
      const g = at(0, 0), cw = x1 - xDock, cx = (xDock + x1) / 2, cd = zB - zC, cz = (zB + zC) / 2;
      P(g, box(cw, 0.4, cd), frame, cx, fl - 0.2, cz);
      P(g, box(cw - 0.3, 0.02, cd - 0.3), carpet, cx, fl + 0.01, cz);
      P(g, box(cw, 0.95, 0.12), panel, cx, fl + 0.475, zC + 0.06);
      P(g, box(cw, 0.12, 0.13), stripe, cx, fl + 0.82, zC + 0.06);
      P(g, box(cw, 1.35, 0.04), gm, cx, fl + 1.625, zC + 0.06).castShadow = false;
      P(g, box(0.12, 0.95, cd), panel, x1 - 0.06, fl + 0.475, cz);
      P(g, box(0.13, 0.12, cd), stripe, x1 - 0.06, fl + 0.82, cz);
      P(g, box(0.04, 1.35, cd), gm, x1 - 0.06, fl + 1.625, cz).castShadow = false;
      P(g, box(x0 - xDock + 0.06, 2.35, 0.12), panel, (xDock + x0) / 2, fl + 1.175, zB);
      P(g, box(cw, 0.05, cd), gm, cx, fl + 2.33, cz).castShadow = false;
      for (const [px, pz] of [[x1 - 0.06, zB], [x1 - 0.06, zC], [xDock + 0.06, zC]]) P(g, box(0.16, 2.35, 0.16), frame, px, fl + 1.175, pz);
      P(g, box(cw + 0.04, 0.14, 0.16), frame, cx, fl + 2.36, zC); P(g, box(0.16, 0.14, cd), frame, x1 - 0.06, fl + 2.36, cz);
      // the soft canopy that closes round the plane's door
      for (const pz of [zB - 0.12, zC + 0.12]) P(g, box(0.34, 2.3, 0.2), dark, xDock - 0.06, fl + 1.15, pz);
      P(g, box(0.34, 0.22, cd - 0.1), dark, xDock - 0.06, fl + 2.3, cz);
      // the wheeled leg that drives the cab up to the plane
      P(g, box(0.36, 1.0, 0.36), frame, x1 - 1.3, 0.95, cz);
      P(g, box(1.8, 0.3, 0.7), '#f2b632', x1 - 1.3, 0.45, cz);
      for (const s of [-1, 1]) P(g, cyl(0.3, 0.3, 0.28, 16), '#2b2f3a', x1 - 1.3 + s * 0.62, 0.3, cz, { rz: H });
      // walls of the walkway (the plane closes the cab's open side)
      solid(x0 + 0.06, (zA + zB) / 2, 0.12, run);
      solid(x1 - 0.06, (zA + zC) / 2, 0.12, zA - zC);
      solid(cx, zC + 0.06, cw, 0.12);
      solid((xDock + x0) / 2, zB, x0 - xDock + 0.06, 0.12);
    },
    plane(x, z, fl = 1.6) {
      // an airliner parked nose toward +z; the jet bridge docks at its front door (+x side) and you can walk inside.
      // The skin is its own group with its own materials, so it can turn see-through while the explorer is in the cabin.
      const body = '#f6f7f9', r = 2.1, len = 7.6, y = 2.45;
      const skin = live(at(x, z));
      const bodyM = soft({ color: body }), stripeM = soft({ color: '#3a6ea5' }), winM = soft({ color: '#2d3d4f' }), doorM = soft({ color: '#c9d0d6' });
      P(skin, new THREE.CylinderGeometry(r, r, len, 32, 1, true), bodyM, 0, y, -len / 2, { rx: H });
      P(skin, new THREE.SphereGeometry(r, 32, 16, 0, Math.PI), bodyM, 0, y, 0, { s: [1, 0.96, 1.35] });
      P(skin, new THREE.CylinderGeometry(r + 0.01, r + 0.01, 0.5, 32, 1, true), stripeM, 0, y - 0.6, -3.5, { rx: H, s: [1, 1, 0.7] });
      for (const s of [-1, 1]) P(skin, box(0.5, 0.32, 0.08), winM, s * 0.45, y + 0.95, 2.35, { rx: -0.6, ry: s * 0.45 });
      P(skin, box(0.6, 0.3, 0.08), winM, 0, y + 1.05, 2.5, { rx: -0.75 });
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) if (!(s > 0 && i === 0)) P(skin, box(0.05, 0.26, 0.2), winM, s * r * 0.97, y + 0.5, -1.2 - i * 0.75);
      P(skin, box(0.06, 1.75, 1.3), doorM, r * 0.97, fl + 0.88, -0.5);
      // passengers sit in their own group, drawn only while the skin is see-through (the skin hides them otherwise)
      const pax = live(at(x, z));
      K.fades.push({ group: skin, inside: pax, test: (px, pz) => px > x - r && px < x + r - 0.15 && pz < z + 0.9 && pz > z - len - 0.2 });
      // stub wings and an engine on the right
      const g = at(x, z);
      for (const s of [-1, 1]) P(g, box(3.2, 0.3, 2.2), body, s * (r + 1.5), y - 0.9, -5.5, { rz: s * 0.06 });
      P(g, cyl(0.85, 0.75, 2.6, 22), '#c9d0d6', r + 2.2, y - 2.0, -5.1, { rx: H });
      P(g, cyl(0.7, 0.7, 0.05, 22), '#3b3f4a', r + 2.2, y - 2.0, -3.78, { rx: H });
      P(g, box(0.25, 0.7, 1.2), '#c9d0d6', r + 2.2, y - 1.3, -5.2);
      round(x + r + 2.2, z - 5.1, 1.0);
      // nose gear, chocks and cones
      P(g, cyl(0.08, 0.08, 1.2, 8), '#9aa3ad', 0, 0.6, 1.0);
      for (const s of [-1, 1]) P(g, cyl(0.32, 0.32, 0.22, 16), '#2b2f3a', s * 0.2, 0.32, 1.0, { rz: H });
      for (const s of [-1, 1]) { P(g, box(0.25, 0.18, 0.3), '#f2b632', s * 0.2, 0.09, 1.5); }
      for (const [cx, cz] of [[-2.6, 1.6], [1.4, 3.2]]) { const c = at(x + cx, z + cz); P(c, new THREE.ConeGeometry(0.2, 0.55, 12), '#ff7a2d', 0, 0.28, 0); P(c, box(0.42, 0.04, 0.42), '#ff7a2d', 0, 0.02, 0); round(x + cx, z + cz, 0.25); }

      // ----- the cabin (z: bulkhead at +0.8, door at -0.5, seats from -1.5 back to the end of the fuselage) -----
      const c = at(x, z), back = -len, zb = 0.8, fz0 = zb, fz1 = back, fd = fz0 - fz1, fm = (fz0 + fz1) / 2;
      P(c, box(3.84, 0.3, fd), '#cfd5dc', 0, fl - 0.15, fm);
      P(c, box(0.9, 0.02, 6.1), '#2d4f8a', 0, fl + 0.01, -1.4 - 3.05);
      // lining with windows, and a gap for the door on the right
      const lining = (sx, a, b) => P(c, box(0.08, 1.6, a - b), '#eef1f4', sx, fl + 0.8, (a + b) / 2);
      lining(-1.88, fz0, fz1); lining(1.88, fz0, 0.2); lining(1.88, -1.2, fz1);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) if (!(s > 0 && i === 0)) P(c, box(0.03, 0.34, 0.26), '#9fc9e6', s * 1.83, y + 0.5, -1.2 - i * 0.75);
      P(c, box(0.04, 0.14, 0.42), glowMat('#5fd38d'), 1.82, fl + 1.72, -0.5);
      // seats: 7 rows, two on each side of the aisle, facing the nose
      const seat = (sx, sz) => {
        P(c, box(0.46, 0.4, 0.44), '#2b3a55', sx, fl + 0.2, sz);
        P(c, box(0.5, 0.14, 0.5), '#2d4f8a', sx, fl + 0.47, sz);
        P(c, box(0.5, 0.78, 0.12), '#2d4f8a', sx, fl + 0.9, sz - 0.24, { rx: -0.12 });
        P(c, box(0.42, 0.2, 0.13), '#f6f7f9', sx, fl + 1.2, sz - 0.28, { rx: -0.12 });
      };
      for (let row = 0; row < 7; row++) {
        const sz = -1.8 - row * 0.9;
        for (const sx of [-1.32, -0.78, 0.78, 1.32]) seat(sx, sz);
        for (const s of [-1, 1]) P(c, box(0.06, 0.22, 0.42), '#2b3a55', s * 0.52, fl + 0.58, sz);
      }
      solid(x - 1.05, z - 4.6, 1.1, 6.2); solid(x + 1.05, z - 4.6, 1.1, 6.2);
      // passengers in some of the seats: reading, chatting, looking out of the window, one fast asleep
      const SX = [-1.32, -0.78, 0.78, 1.32];
      for (const [row, col, look, pose] of PASSENGERS) {
        seatPerson(pax, SX[col], -1.8 - row * 0.9, look, pose, fl + 0.54, -0.18);
      }
      // galley and a drinks trolley by the door
      P(c, box(0.55, 1.5, 1.1), '#d9dde2', -1.6, fl + 0.75, 0.15);
      for (let i = 0; i < 3; i++) P(c, box(0.02, 0.36, 0.95), '#9aa3ad', -1.32, fl + 0.3 + i * 0.45, 0.15);
      P(c, box(0.4, 0.95, 0.55), '#9aa3ad', -1.5, fl + 0.475, -0.75);
      P(c, box(0.42, 0.05, 0.57), '#c0392b', -1.5, fl + 0.97, -0.75);
      solid(x - 1.6, z + 0.15, 0.55, 1.1); solid(x - 1.5, z - 0.75, 0.4, 0.55);
      // bulkhead with an open doorway into the cockpit
      for (const s of [-1, 1]) P(c, box(1.4, 1.75, 0.1), '#e4e8ec', s * 1.15, fl + 0.875, zb);
      P(c, box(0.9, 0.15, 0.1), '#e4e8ec', 0, fl + 1.68, zb);
      // cockpit: two seats, the instrument panel and its screens
      // a nose-shaped floor with a low curved wall, so the cockpit still reads as the nose when the skin fades
      const nose = new THREE.CircleGeometry(1, 28, 0, Math.PI); nose.rotateX(-H); nose.rotateY(-H); // half disc pointing +z
      P(c, nose, '#3b3f4a', 0, fl + 0.005, zb, { s: [1.0, 1, 1.45] });
      P(c, new THREE.CylinderGeometry(1, 1, 0.6, 28, 1, true, -H, Math.PI), '#3a6ea5', 0, fl + 0.3, zb, { s: [1.0, 1, 1.45] });
      for (const s of [-1, 1]) {
        P(c, box(0.46, 0.45, 0.46), '#2b2f3a', s * 0.42, fl + 0.225, 1.2);
        P(c, box(0.48, 0.8, 0.14), '#2b2f3a', s * 0.42, fl + 0.85, 0.96, { rx: -0.15 });
      }
      P(c, box(0.24, 0.5, 0.5), '#3b3f4a', 0, fl + 0.25, 1.3);
      P(c, box(1.1, 0.45, 0.3), '#2b2f3a', 0, fl + 0.85, 1.75);
      for (const [sx, nm] of [[-0.27, 'map'], [0.27, 'chart']]) {
        const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.24), screenMat(nm)); // faces the pilots (-z)
        sc.position.set(sx, fl + 0.95, 1.59); sc.rotation.y = Math.PI; c.add(sc);
      }
      // walls you can't walk through: the skin on both sides (door gap on the right) and the cockpit
      solid(x - 1.95, z + (zb + back) / 2, 0.12, zb - back);
      solid(x + 1.95, z + (zb + 0.2) / 2, 0.12, zb - 0.2);
      solid(x + 1.95, z + (-1.2 + back) / 2, 0.12, -1.2 - back);
      solid(x, z + 1.75, 4.0, 2.0);
    },
    engineStand(x, z, ry = 0) {
      const g = at(x, z, ry);
      P(g, box(2.6, 0.5, 1.4), '#f2b632', 0, 0.25, 0);
      P(g, cyl(0.75, 0.7, 2.2, 22), '#c9d0d6', 0, 1.25, 0, { rz: H });
      P(g, cyl(0.62, 0.62, 0.05, 22), '#3b3f4a', 1.11, 1.25, 0, { rz: H });
      for (let i = 0; i < 10; i++) P(g, box(0.02, 0.5, 0.08), '#9aa3ad', 1.12, 1.25, 0, { rx: i * Math.PI / 10 });
      solid(x, z, 2.6, 1.4, ry);
    },
    toolChest(x, z, ry = 0) { const g = at(x, z, ry); P(g, box(1.2, 1.1, 0.6), '#d9473c', 0, 0.55, 0); for (let i = 0; i < 5; i++) P(g, box(1.1, 0.02, 0.02), '#7a1f18', 0, 0.2 + i * 0.18, 0.31); P(g, box(1.2, 0.06, 0.62), '#3b3f4a', 0, 1.13, 0); solid(x, z, 1.2, 0.6, ry); },
    tug(x, z, ry = 0) { const g = at(x, z, ry); P(g, box(1.4, 0.7, 2.2), '#f2b632', 0, 0.6, 0); P(g, box(1.2, 0.6, 0.8), '#2d3d4f', 0, 1.25, -0.3); for (const sx of [-0.75, 0.75]) for (const sz of [-0.7, 0.7]) P(g, cyl(0.3, 0.3, 0.25, 14), '#2b2f3a', sx, 0.3, sz, { rz: H }); solid(x, z, 1.6, 2.2, ry); },
    cart(x, z, ry = 0) { const g = at(x, z, ry); P(g, box(1.4, 0.08, 2.0), '#9aa3ad', 0, 0.5, 0); for (const s of [-1, 1]) P(g, box(0.06, 0.6, 2.0), '#9aa3ad', s * 0.68, 0.8, 0); [['#e8694f', -0.3], ['#4d8ff0', 0.2], ['#2a9d8f', 0.6], ['#f2b632', -0.7]].forEach(([c, zz], i) => P(g, box(0.5, 0.4, 0.3), c, (i % 2 ? 0.3 : -0.3), 0.74, zz)); for (const sx of [-0.6, 0.6]) for (const sz of [-0.8, 0.8]) P(g, cyl(0.15, 0.15, 0.1, 10), '#2b2f3a', sx, 0.15, sz, { rz: H }); solid(x, z, 1.4, 2.0, ry); },
  };
}

// ---------- a van or truck backed up to a loading door with its rear doors open: walk up the ramp into the back ----------
// Like the plane, its body is its own group with its own materials (never the shared ones) and fades while you are inside.
// o: L (length of the back), W, fl (floor height), cab, body / band / stripe colours, label, window (into the cab),
//    lining / floor colours, roof(skin, d) for what sits on the body (own materials too), inside(g, d) for the fittings.
// The layout's lift() must raise the ramp (xr - 1.6 .. xr) and the floor (xr .. xr + L) to fl.
function boxVan(K, xr, zc, o = {}) {
  const { at, P, solid } = K;
  const { L = 4.0, W = 2.5, fl = 0.8, cab = 1.9, body = '#f7f8f9', band = '#e04f5f', stripe = '#f2c14b', lining = '#eef1f4', floor = '#4a5a6a' } = o;
  const hw = W / 2, top = fl + 2.2, cx = L + cab / 2, d = { L, W, hw, fl, top, cab, cx, X: xr, Z: zc };
  const skin = live(at(xr, zc));
  const bodyM = soft({ color: body }), bandM = soft({ color: band }), stripeM = soft({ color: stripe }), glass = soft({ color: '#2d3d4f', roughness: 0.3 });
  for (const s of [-1, 1]) {
    P(skin, box(L, top - 0.35, 0.08), bodyM, L / 2, 0.35 + (top - 0.35) / 2, s * (hw - 0.04));
    P(skin, box(L + cab, 0.22, 0.02), bandM, (L + cab) / 2, 1.15, s * (hw + 0.005));
    P(skin, box(L + cab, 0.07, 0.02), stripeM, (L + cab) / 2, 0.98, s * (hw + 0.005));
    if (o.label) sign(skin, o.label, 1.5, 0.45, L / 2, 2.1, s * (hw + 0.012), { ry: s > 0 ? 0 : Math.PI, bg: body, fg: band });
    // the rear doors stand wide open at the back corners
    P(skin, box(1.15, top - 0.45, 0.06), bodyM, -0.575, 0.45 + (top - 0.45) / 2, s * (hw + 0.03));
    P(skin, box(0.55, 0.45, 0.02), glass, -0.6, fl + 1.35, s * (hw + 0.065));
    P(skin, box(1.15, 0.2, 0.02), bandM, -0.575, 1.15, s * (hw + 0.065));
    // rear posts either side of the opening
    P(skin, box(0.1, top - 0.35, 0.4), bodyM, 0.05, 0.35 + (top - 0.35) / 2, s * 1.05);
    // cab side windows
    P(skin, box(0.95, 0.5, 0.02), glass, cx - 0.25, 2.12, s * (hw - 0.04));
  }
  P(skin, box(L + 0.04, 0.1, W), bodyM, L / 2, top + 0.05, 0);
  P(skin, box(0.1, top - fl - 2.0, 1.7), bodyM, 0.05, fl + 2.0 + (top - fl - 2.0) / 2, 0);
  P(skin, box(cab, 1.45, W - 0.1), bodyM, cx, 1.075, 0);
  P(skin, box(cab - 0.55, 0.78, W - 0.1), bodyM, cx - 0.275, 2.19, 0);
  P(skin, box(0.06, 0.72, W - 0.3), glass, L + cab - 0.62, 2.14, 0, { rz: -0.42 });
  P(skin, box(0.12, 0.25, W - 0.1), soft({ color: '#3b3f4a' }), L + cab + 0.04, 0.5, 0);
  const lamp = soft({ color: '#fff6d8', emissive: '#fff6d8', emissiveIntensity: 0.6 });
  for (const s of [-1, 1]) P(skin, box(0.03, 0.14, 0.32), lamp, L + cab + 0.01, 0.95, s * 0.85);
  if (o.roof) o.roof(skin, d);
  K.fades.push({ group: skin, test: (px, pz) => px > xr - 1.0 && px < xr + L && Math.abs(pz - zc) < hw });

  // what stays: chassis and wheels, the floor, a low lining, the front wall, the cab's seats and the ramp
  const g = at(xr, zc);
  P(g, box(L + cab, 0.4, W - 0.3), '#3b3f4a', (L + cab) / 2, 0.45, 0);
  for (const wx of [0.8, L + cab - 0.75]) for (const s of [-1, 1]) P(g, cyl(0.38, 0.38, 0.3, 18), '#2b2f3a', wx, 0.38, s * (hw - 0.22), { rx: H });
  P(g, box(L, 0.12, W - 0.1), '#9aa3ad', L / 2, fl - 0.06, 0);
  P(g, box(L - 0.1, 0.02, W - 0.25), floor, L / 2, fl + 0.005, 0);
  for (const s of [-1, 1]) P(g, box(L, 1.1, 0.06), lining, L / 2, fl + 0.55, s * (hw - 0.1));
  P(g, box(0.1, top - fl, W - 0.12), lining, L - 0.05, fl + (top - fl) / 2, 0);
  if (o.window) P(g, box(0.03, 0.4, 0.8), '#2d3d4f', L - 0.11, fl + 1.55, 0.4);
  if (o.inside) o.inside(g, d);
  // the cab: two seats, a wheel and the dashboard
  P(g, box(cab, 0.12, W - 0.2), '#4a5a6a', cx, 0.74, 0);
  for (const s of [-1, 1]) { P(g, box(0.5, 0.4, 0.5), '#2b2f3a', L + 0.6, 1.0, s * 0.55); P(g, box(0.1, 0.7, 0.5), '#2b2f3a', L + 0.33, 1.55, s * 0.55, { rz: -0.12 }); }
  P(g, box(0.45, 0.6, W - 0.3), '#3b3f4a', L + cab - 0.5, 1.1, 0);
  P(g, cyl(0.03, 0.03, 0.4, 6), '#2b2f3a', L + 1.25, 1.45, -0.55, { rz: 0.9 });
  P(g, new THREE.TorusGeometry(0.17, 0.03, 6, 18), '#2b2f3a', L + 1.1, 1.6, -0.55, { ry: H, rx: 0.4 });
  // the loading ramp, with yellow edges and hand rails
  const a = Math.atan2(fl, 1.6), rl = Math.hypot(fl, 1.6);
  P(g, box(rl, 0.06, 1.4), '#9aa3ad', -0.8, fl / 2 - 0.03, 0, { rz: a });
  for (const s of [-1, 1]) {
    P(g, box(rl, 0.065, 0.1), '#f2c14b', -0.8, fl / 2 - 0.025, s * 0.65, { rz: a });
    P(g, box(rl, 0.05, 0.05), '#b9c0c8', -0.8, fl / 2 + 0.85, s * 0.75, { rz: a });
    for (const px of [-1.5, -0.1]) P(g, cyl(0.025, 0.025, 0.9, 6), '#b9c0c8', px, fl * (px + 1.6) / 1.6 + 0.45, s * 0.75);
  }
  // where you cannot walk: the body's sides, the rear posts, the open doors, the ramp rails and the cab
  for (const s of [-1, 1]) {
    solid(xr + L / 2, zc + s * (hw - 0.05), L, 0.1);
    solid(xr + 0.05, zc + s * 1.05, 0.1, 0.4);
    solid(xr - 0.6, zc + s * (hw + 0.03), 1.15, 0.08);
    solid(xr - 0.8, zc + s * 0.78, 1.6, 0.08);
  }
  solid(xr + L + cab / 2 + 0.05, zc, cab + 0.2, W);
  return d;
}

function hospitalBits(K) {
  const { at, P, solid, round } = K;
  return {
    kiosk(x, z, ry, label) {
      // a self-service machine (queue numbers, payment); the user stands on its +z side
      const g = at(x, z, ry);
      P(g, box(0.6, 1.3, 0.45), '#e9eef0', 0, 0.65, 0);
      P(g, box(0.5, 0.34, 0.03), screenMat('chart'), 0, 1.06, 0.2, { rx: -0.3 });
      sign(g, label, 0.46, 0.16, 0, 0.62, 0.232, { bg: '#e85d75', fg: '#ffffff' });
      solid(x, z, 0.6, 0.45, ry);
    },
    scale(x, z) {
      // a weighing scale with a height rod
      const g = at(x, z);
      P(g, box(0.6, 0.08, 0.6), '#e9eef0', 0, 0.04, 0);
      P(g, box(0.07, 1.6, 0.07), '#b9c0c8', 0, 0.8, -0.26);
      P(g, box(0.3, 0.04, 0.2), '#b9c0c8', 0, 1.58, -0.17);
      P(g, box(0.3, 0.2, 0.06), '#2b2f3a', 0, 1.15, -0.22);
      P(g, box(0.22, 0.1, 0.01), glowMat('#5fd38d', 0.7), 0, 1.16, -0.188);
      solid(x, z, 0.6, 0.6);
    },
    ivPole(x, z) {
      const g = at(x, z);
      P(g, cyl(0.025, 0.025, 2.0, 8), '#b9c0c8', 0, 1.0, 0);
      for (let i = 0; i < 5; i++) P(g, box(0.3, 0.03, 0.04), '#9aa3ad', 0, 0.06, 0, { ry: i * 1.26 });
      P(g, box(0.4, 0.02, 0.02), '#9aa3ad', 0, 1.98, 0);
      P(g, box(0.14, 0.24, 0.05), '#d8f0ff', 0.15, 1.8, 0);
      P(g, cyl(0.006, 0.006, 0.9, 4), '#d8f0ff', 0.15, 1.25, 0);
      round(x, z, 0.2);
    },
    cart(x, z, o = {}) {
      // a nurse's medicine trolley (or the red resuscitation cart): drawers on the +z side
      const { ry = 0, color = '#4d8ff0' } = o, g = at(x, z, ry);
      P(g, box(0.7, 0.9, 0.5), color, 0, 0.55, 0);
      for (let i = 0; i < 4; i++) P(g, box(0.6, 0.02, 0.02), shade(color, 0.7), 0, 0.3 + i * 0.18, 0.26);
      P(g, box(0.74, 0.04, 0.54), '#e9eef0', 0, 1.02, 0);
      for (const sx of [-0.28, 0.28]) for (const sz of [-0.18, 0.18]) P(g, cyl(0.05, 0.05, 0.06, 8), '#2b2f3a', sx, 0.05, sz, { rz: H });
      if (o.top) o.top(g);
      solid(x, z, 0.7, 0.5, ry);
      return g;
    },
    drawChair(x, z, ry) {
      // the blood-test chair: a padded seat with an armrest to lay the arm on
      const g = at(x, z, ry);
      K.chairIn(g, 0, 0, 0, '#2a9d8f');
      P(g, box(0.16, 0.06, 0.62), '#2a9d8f', 0.38, 0.78, 0.12);
      P(g, box(0.06, 0.3, 0.06), '#6b7079', 0.38, 0.62, 0);
      round(x, z, 0.4);
    },
    ambulance(xr, zc, fl = 0.8) {
      // an ambulance backed up to the bay door: the patient compartment has the stretcher, a bench and the cabinets
      const L = 4.0;
      boxVan(K, xr, zc, {
        L, fl, label: LL('救护车', 'AMBULANCE'), window: true,
        roof: (skin, { cx }) => {
          P(skin, box(0.45, 0.14, 0.62), soft({ color: '#ff4d4d', emissive: '#ff4d4d', emissiveIntensity: 0.9 }), cx - 0.3, 2.65, -0.34);
          P(skin, box(0.45, 0.14, 0.62), soft({ color: '#4d7dff', emissive: '#4d7dff', emissiveIntensity: 0.9 }), cx - 0.3, 2.65, 0.34);
        },
        inside: (g, { W, hw, X, Z }) => {
          // cabinets and the monitor at the front, the stretcher on the left, a bench on the right
          P(g, box(0.4, 1.3, W - 0.25), '#d9dde2', L - 0.3, fl + 0.65, 0);
          for (let i = 0; i < 4; i++) P(g, box(0.02, 0.02, W - 0.4), '#9aa3ad', L - 0.51, fl + 0.25 + i * 0.28, 0);
          P(g, box(0.3, 0.25, 0.45), '#e04f5f', L - 0.3, fl + 1.43, 0.6);
          const mon = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34), screenMat('vitals'));
          mon.position.set(L - 0.52, fl + 1.5, -0.62); mon.rotation.y = -H; g.add(mon);
          P(g, box(0.04, 0.42, 0.58), '#2b2f3a', L - 0.49, fl + 1.5, -0.62);
          P(g, box(2.0, 0.06, 0.58), '#b9c0c8', 1.9, fl + 0.5, -0.83);
          P(g, box(1.9, 0.12, 0.54), '#e8694f', 1.9, fl + 0.59, -0.83);
          P(g, box(0.4, 0.08, 0.44), '#ffffff', 2.6, fl + 0.69, -0.83);
          for (const sx of [1.45, 2.15]) P(g, box(0.05, 0.13, 0.56), '#2b2f3a', sx, fl + 0.6, -0.83);
          for (const sx of [1.0, 2.8]) for (const sz of [-1.05, -0.61]) P(g, cyl(0.025, 0.025, 0.47, 6), '#9aa3ad', sx, fl + 0.24, sz);
          P(g, box(2.2, 0.45, 0.42), '#3b4a5f', 1.9, fl + 0.225, 0.93);
          P(g, box(2.2, 0.08, 0.42), '#2a9d8f', 1.9, fl + 0.49, 0.93);
          P(g, box(2.2, 0.45, 0.06), '#2a9d8f', 1.9, fl + 0.85, hw - 0.15);
          P(g, cyl(0.12, 0.12, 0.9, 12), '#2f8f4e', 3.3, fl + 0.45, 0.95);
          P(g, cyl(0.05, 0.05, 0.12, 8), '#ffffff', 3.3, fl + 0.96, 0.95);
          solid(X + L - 0.25, Z, 0.5, W);
          solid(X + 1.9, Z - 0.83, 2.1, 0.62);
          solid(X + 1.9, Z + 0.93, 2.2, 0.44);
          round(X + 3.3, Z + 0.95, 0.15);
        },
      });
    },
  };
}

function hawkerBits(K) {
  const { at, P, solid, round } = K;
  const SIDE = { n: [0, 1], s: [0, -1], e: [1, 0], w: [-1, 0] };
  // something to eat or drink, set on a surface `y` high in group g
  const dish = (g, kind, x, z, y) => {
    if (kind === 'kopi') {
      P(g, cyl(0.075, 0.075, 0.012, 14), '#ffffff', x, y + 0.006, z);
      P(g, cyl(0.05, 0.04, 0.08, 12), '#ffffff', x, y + 0.05, z);
      P(g, cyl(0.045, 0.045, 0.01, 12), '#8a5a3c', x, y + 0.088, z);
    } else if (kind === 'laksa' || kind === 'noodle' || kind === 'ice') {
      P(g, cyl(0.13, 0.08, 0.09, 16), '#ffffff', x, y + 0.045, z);
      if (kind === 'ice') {
        P(g, new THREE.ConeGeometry(0.11, 0.17, 14), '#f7f3f0', x, y + 0.17, z);
        P(g, sph(0.05, 10, 6), '#e8694f', x - 0.03, y + 0.2, z + 0.03);
        P(g, sph(0.045, 10, 6), '#5aac5f', x + 0.04, y + 0.17, z - 0.02);
      } else P(g, cyl(0.12, 0.12, 0.01, 16), kind === 'laksa' ? '#e8823a' : '#c98a4b', x, y + 0.085, z);
    } else {
      P(g, cyl(0.17, 0.16, 0.02, 18), '#ffffff', x, y + 0.01, z);
      if (kind === 'rice') {
        P(g, sph(0.08, 12, 8), '#fbf6e6', x - 0.05, y + 0.04, z, { s: [1, 0.6, 1] });
        P(g, box(0.12, 0.025, 0.08), '#f2d6a2', x + 0.06, y + 0.035, z);
        P(g, box(0.07, 0.02, 0.03), '#7aa35a', x + 0.05, y + 0.03, z + 0.09);
      } else if (kind === 'satay') {
        for (let i = 0; i < 3; i++) { P(g, box(0.24, 0.012, 0.012), '#d8b67e', x, y + 0.03, z - 0.05 + i * 0.05); P(g, box(0.11, 0.035, 0.035), '#a0522d', x - 0.03, y + 0.04, z - 0.05 + i * 0.05); }
      } else P(g, sph(0.12, 12, 8), '#6b4a2a', x, y + 0.03, z, { s: [1, 0.3, 1] });
    }
  };
  const menu = (bg, fg, lines) => (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg;
    lines.forEach((s, i) => { fitText(x, s, w * 0.9, h * (i ? 0.19 : 0.24), i ? 700 : 900); x.fillText(s, w * 0.06, h * (0.34 + i * 0.3)); });
  };
  const B = {
    dish, menu,
    stall(x, name, color, o = {}) {
      // one stall on the row from z = -6 (its back, against the wall) to z = -1 (its front): side walls, a counter at
      // the front with a gap on the right to walk in, a bench along the back, the name over the front, a menu at the back
      const w = 6.6, d = 5, zc = -3.5, g = at(x, zc), { cw = w - 1.9, cx = -0.75 } = o;
      P(g, box(w - 0.4, 2.5, 0.12), tint(color, 0.55), 0, 1.25, -d / 2 + 0.16);
      for (const s of [-1, 1]) { P(g, box(0.2, 2.5, d), tint(color, 0.35), s * (w / 2 - 0.1), 1.25, 0); solid(x + s * (w / 2 - 0.1), zc, 0.2, d); }
      if (o.front) o.front(g, d);
      else {
        P(g, box(cw, 1.05, 0.7), '#f4f1ea', cx, 0.525, d / 2 - 0.45);
        P(g, box(cw, 0.06, 0.82), '#c9ced6', cx, 1.08, d / 2 - 0.45);
        P(g, box(cw, 0.18, 0.72), color, cx, 0.9, d / 2 - 0.44);
      }
      solid(x + cx, zc + d / 2 - 0.45, cw, 0.7);
      P(g, box(w - 0.6, 0.9, 0.6), '#c9ced6', 0, 0.45, -d / 2 + 0.55);
      P(g, box(w - 0.56, 0.05, 0.64), '#e9eef0', 0, 0.92, -d / 2 + 0.55);
      solid(x, zc - d / 2 + 0.55, w - 0.6, 0.6);
      sign(g, name, w - 0.6, 0.62, 0, 2.95, d / 2 - 0.05, { bg: color, fg: '#ffffff' });
      P(g, box(w, 0.75, 0.12), shade(color, 0.85), 0, 2.95, d / 2 - 0.12);
      if (o.menu) K.board(x, 2.05, zc - d / 2 + 0.3, { w: 3.4, h: 0.85, draw: o.menu });
      if (o.inner) o.inner(g, d);
      return g;
    },
    table(x, z, people = [], o = {}) {
      // a round hawker table with four stools; people: [side n/s/e/w, look, pose, food or [food, drink]]
      const t = K.table(x, z, { r: 0.75, color: '#f4f1ea', leg: '#8a9099' }), top = 0.79;
      for (const [dx, dz] of Object.values(SIDE)) K.stool(x + dx * 1.15, z + dz * 1.15, o.stool || '#e8694f');
      for (const [side, look, pose = {}, food] of people) {
        const [dx, dz] = SIDE[side], g = at(x + dx * 1.15, z + dz * 1.15, Math.atan2(-dx, -dz));
        seatPerson(g, 0, 0, look, { arms: -1.25, ...pose }, 0.535, -0.33);
        [].concat(food || []).forEach((f, i) => dish(t, f, dx * 0.45 + i * dz * 0.24, dz * 0.45 - i * dx * 0.24, top));
      }
      // a packet of tissues: "this seat is taken"
      if (o.tissue) { const [tx, tz] = o.tissue; P(t, box(0.13, 0.04, 0.08), '#ffffff', tx, top + 0.02, tz); P(t, box(0.131, 0.041, 0.025), '#4d8ff0', tx, top + 0.02, tz); }
      return t;
    },
    stander(x, z, ry, look, pose = {}) {
      // someone standing still: a customer in the queue, a dishwasher at the sink
      const { ch } = figure(look), g = at(x, z, ry);
      ch.stand(pose); noShadow(ch.root); g.add(ch.root);
      round(x, z, 0.3);
      return g;
    },
    trayReturn(x, z, ry) {
      // shelves to slide used trays into, one side for halal crockery and one for the rest
      const g = at(x, z, ry);
      P(g, box(3.4, 2.0, 0.9), '#2f8f4e', 0, 1.0, 0);
      for (let i = 0; i < 4; i++) P(g, box(3.0, 0.04, 0.8), '#e9eef0', 0, 0.35 + i * 0.42, 0.05);
      P(g, box(0.06, 1.7, 0.8), '#e9eef0', 0, 0.95, 0.05);
      for (let i = 0; i < 6; i++) P(g, box(0.4, 0.03, 0.3), '#7d5a3c', -1.1 + (i % 3) * 1.1, 0.4 + Math.floor(i / 3) * 0.84, 0.15);
      sign(g, LL('⑤ 餐盘回收处', '⑤ Tray Return'), 2.8, 0.5, 0, 2.35, 0.46, { bg: '#2f8f4e', fg: '#ffffff' });
      sign(g, LL('清真', 'Halal'), 0.7, 0.24, -0.8, 1.88, 0.46, { bg: '#ffffff', fg: '#2f8f4e' });
      sign(g, LL('非清真', 'Non-halal'), 0.7, 0.24, 0.8, 1.88, 0.46, { bg: '#ffffff', fg: '#3a6ea5' });
      solid(x, z, 3.4, 0.9, ry);
    },
    sinks(x, z, label, color) {
      // a dishwashing line against the back wall: wash, rinse, sanitise
      const g = at(x, z), w = 4.2;
      P(g, box(w, 0.9, 0.8), '#c9ced6', 0, 0.45, 0);
      P(g, box(w + 0.04, 0.05, 0.84), '#e9eef0', 0, 0.92, 0);
      ['#9fd0ea', '#c4e6f7', '#b6ead2'].forEach((c, i) => {
        const bx = -1.35 + i * 1.35;
        P(g, box(1.1, 0.03, 0.58), c, bx, 0.955, 0.02);
        P(g, cyl(0.02, 0.02, 0.35, 6), '#b9c0c8', bx, 1.12, -0.33); P(g, cyl(0.02, 0.02, 0.2, 6), '#b9c0c8', bx, 1.28, -0.24, { rx: H });
        sign(g, [LL('洗', 'Wash'), LL('冲', 'Rinse'), LL('消毒', 'Sanitise')][i], 0.56, 0.24, bx, 0.7, 0.405, { bg: '#ffffff', fg: color });
      });
      for (let i = 0; i < 3; i++) P(g, cyl(0.13, 0.1, 0.06, 12), '#ffffff', -1.6 + i * 0.25, 0.99, 0.05);
      P(g, box(w, 1.2, 0.08), '#e9eef0', 0, 1.5, -0.38);
      sign(g, label, 2.0, 0.42, 0, 1.75, -0.335, { bg: color, fg: '#ffffff' });
      solid(x, z, w, 0.8);
    },
    dryRack(x, z, ry = 0) {
      const g = at(x, z, ry);
      for (const s of [-1, 1]) P(g, box(0.05, 1.6, 0.5), '#b9c0c8', s * 0.9, 0.8, 0);
      for (let i = 0; i < 3; i++) {
        P(g, box(1.8, 0.03, 0.48), '#b9c0c8', 0, 0.35 + i * 0.5, 0);
        for (let k = 0; k < 8; k++) P(g, cyl(0.16, 0.16, 0.02, 14), '#ffffff', -0.7 + k * 0.2, 0.52 + i * 0.5, 0, { rx: H });
      }
      solid(x, z, 1.9, 0.5, ry);
    },
    trolley(x, z, ry = 0) {
      // the cleaner's trolley, piled with trays on their way to be washed
      const g = at(x, z, ry);
      for (const sx of [-0.45, 0.45]) for (const sz of [-0.3, 0.3]) { P(g, cyl(0.02, 0.02, 1.0, 6), '#b9c0c8', sx, 0.55, sz); P(g, cyl(0.06, 0.06, 0.05, 8), '#2b2f3a', sx, 0.06, sz, { rz: H }); }
      for (let i = 0; i < 3; i++) {
        P(g, box(1.0, 0.03, 0.7), '#c9ced6', 0, 0.18 + i * 0.4, 0);
        for (const sx of [-0.23, 0.23]) P(g, box(0.42, 0.1, 0.3), '#7d5a3c', sx, 0.25 + i * 0.4, 0);
      }
      P(g, box(0.04, 0.04, 0.7), '#9aa3ad', 0.52, 1.0, 0);
      solid(x, z, 1.0, 0.7, ry);
    },
    bike(x, z, ry = 0) {
      // a delivery rider's bicycle, lying along its own z
      const g = at(x, z, ry), fr = '#2a9d8f';
      for (const s of [-1, 1]) { P(g, new THREE.TorusGeometry(0.31, 0.035, 8, 22), '#2b2f3a', 0, 0.34, s * 0.52, { ry: H }); P(g, cyl(0.03, 0.03, 0.08, 6), '#9aa3ad', 0, 0.34, s * 0.52, { rz: H }); }
      P(g, box(0.05, 0.05, 0.66), fr, 0, 0.74, 0.04);
      P(g, box(0.05, 0.05, 0.66), fr, 0, 0.55, 0.16, { rx: 0.62 });
      P(g, box(0.05, 0.5, 0.05), fr, 0, 0.58, -0.24, { rx: -0.2 });
      P(g, box(0.05, 0.05, 0.55), fr, 0, 0.36, -0.28);
      P(g, box(0.05, 0.55, 0.05), fr, 0, 0.62, 0.48, { rx: -0.3 });
      P(g, box(0.55, 0.03, 0.03), '#2b2f3a', 0, 0.92, 0.42);
      P(g, box(0.13, 0.05, 0.26), '#2b2f3a', 0, 0.85, -0.3);
      P(g, box(0.26, 0.02, 0.32), '#9aa3ad', 0, 0.7, -0.5);
      solid(x, z, 0.5, 1.4, ry);
    },
    dolly(x, z, ry = 0) {
      // a hand truck stacked with crates fresh off the cold truck
      const g = at(x, z, ry);
      P(g, box(0.5, 0.04, 0.42), '#9aa3ad', 0, 0.06, 0.1);
      for (const s of [-1, 1]) { P(g, box(0.04, 1.25, 0.04), '#3b3f4a', s * 0.25, 0.68, -0.13); P(g, cyl(0.1, 0.1, 0.06, 12), '#2b2f3a', s * 0.29, 0.1, -0.13, { rz: H }); }
      P(g, box(0.54, 0.04, 0.04), '#3b3f4a', 0, 1.3, -0.13);
      ['#4d8ff0', '#5aac5f', '#e9eef0'].forEach((c, i) => P(g, box(0.46, 0.28, 0.36), c, 0, 0.23 + i * 0.3, 0.1));
      solid(x, z, 0.6, 0.6, ry);
    },
    poster(x, z, ry, w, h, draw) {
      // a free-standing poster on two legs
      const g = at(x, z, ry);
      for (const s of [-1, 1]) P(g, cyl(0.05, 0.05, h + 1.0, 8), '#3b3f4a', s * (w / 2 + 0.08), (h + 1.0) / 2, 0);
      P(g, box(w + 0.4, 0.08, 0.45), '#3b3f4a', 0, 0.04, 0);
      K.board(x, 0.95 + h / 2, z, { ry, w, h, draw });
      solid(x, z, w + 0.4, 0.45, ry);
    },
    poleSign(x, z, text, bg, ry = 0) {
      // a sign on a pole, readable from both sides
      const g = at(x, z, ry);
      P(g, cyl(0.05, 0.05, 2.6, 8), '#3b3f4a', 0, 1.3, 0);
      P(g, cyl(0.22, 0.22, 0.05, 12), '#3b3f4a', 0, 0.025, 0);
      P(g, box(2.5, 0.6, 0.06), '#3b3f4a', 0, 2.55, 0);
      sign(g, text, 2.4, 0.5, 0, 2.55, 0.035, { bg, fg: '#ffffff' });
      sign(g, text, 2.4, 0.5, 0, 2.55, -0.035, { ry: Math.PI, bg, fg: '#ffffff' });
      round(x, z, 0.24);
    },
    coldTruck(xr, zc) {
      // the supplier's refrigerated truck at the loading bay: racks of crates down both sides of a cold box
      const L = 4.4, fl = 0.8;
      boxVan(K, xr, zc, {
        L, fl, body: '#f4f8fb', band: '#2f8fd8', stripe: '#9fd8ff', label: LL('冷藏车', 'Fridge Truck'), lining: '#dcedf6', floor: '#aab8c2',
        roof: (skin, { top }) => {
          // the cooling unit on the front of the box, above the cab
          const um = soft({ color: '#d9dde2' }), gm = soft({ color: '#6b7079' });
          P(skin, box(0.42, 0.6, 1.8), um, L + 0.21, top - 0.32, 0);
          for (let i = 0; i < 4; i++) P(skin, box(0.02, 0.06, 1.5), gm, L + 0.43, top - 0.5 + i * 0.12, 0);
        },
        inside: (g, { hw, X, Z }) => {
          const x0 = 0.45, x1 = L - 0.15, rl = x1 - x0, rx = (x0 + x1) / 2, rz = hw - 0.355;
          const goods = [['#e9eef0', '#f2b3a0'], ['#4d8ff0', '#eef6fb'], ['#5aac5f', '#8fce6a']]; // chicken, fish on ice, vegetables
          for (const s of [-1, 1]) {
            for (const px of [x0 + 0.03, x1 - 0.03]) P(g, box(0.05, 1.9, 0.45), '#9aa3ad', px, fl + 0.95, s * rz);
            for (let i = 0; i < 3; i++) {
              const y = fl + 0.08 + i * 0.62;
              P(g, box(rl, 0.04, 0.45), '#b9c0c8', rx, y, s * rz);
              for (let k = 0; k < 4; k++) {
                const [c, t] = goods[(i + k + (s > 0 ? 1 : 0)) % 3], ck = x0 + 0.5 + k * 0.9;
                P(g, box(0.78, 0.36, 0.4), c, ck, y + 0.2, s * rz);
                P(g, box(0.7, 0.04, 0.32), t, ck, y + 0.39, s * rz);
              }
            }
            solid(X + rx, Z + s * rz, rl, 0.45);
          }
          // the thermometer on the front wall: chilled food stays between 0 and 4 °C
          K.board(X + L - 0.12, fl + 1.95, Z, { ry: -H, w: 0.8, h: 0.44, glow: 0.5, draw: (x, w, h) => {
            x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h); x.textAlign = 'center';
            x.fillStyle = '#ffffff'; x.font = `700 ${h * 0.2}px ${FONT}`; x.fillText(LL('车厢温度', 'Inside Temp'), w / 2, h * 0.26, w * 0.94);
            x.fillStyle = '#5fd38d'; x.font = `900 ${h * 0.5}px ${FONT}`; x.fillText('2°C', w / 2, h * 0.8);
          } });
        },
      });
    },
  };
  return B;
}

function techBits(K) {
  const { at, P, solid, round } = K, HB = hawkerBits(K);
  const leds = [glowMat('#5fd38d', 1), glowMat('#7fd1ff', 1)]; // shared, so all the racks' lights bake into two meshes
  const T = {
    stander: HB.stander, poster: HB.poster, poleSign: HB.poleSign, table: HB.table,
    text(x, s, px, py, size, color, weight = 700, align = 'left', maxW = 0) {
      // shrinks the font until the text fits in maxW, or else inside the canvas (longer English lines)
      const W = x.canvas.width, room = maxW || (align === 'center' ? 2 * Math.min(px, W - px) : align === 'right' ? px : W - px) - W * 0.01;
      let fs = size; x.font = `${weight} ${fs}px ${FONT}`;
      while (fs > 8 && x.measureText(s).width > room) { fs = Math.max(8, fs * 0.93); x.font = `${weight} ${fs}px ${FONT}`; }
      x.fillStyle = color; x.textAlign = align; x.fillText(s, px, py);
    },
    note(x, px, py, w, h, c, s, size) {
      // a sticky note with a word or two on it
      x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(px + 3, py + 3, w, h); x.fillStyle = c; x.fillRect(px, py, w, h);
      T.text(x, s, px + w / 2, py + h / 2 + size * 0.36, size, '#2b2f3a', 700, 'center', w * 0.92);
    },
    worker(x, z, ry, seats, o = {}) {
      // a desk with people sitting at it (seats: [offset along the desk, look or null for an empty chair, pose]); typing by default
      const { w = 1.8, d = 0.85, pc = 'code', two, color = '#e9eef0', chair = '#3b4a5f' } = o, lz = d / 2 + 0.38;
      const g = K.desk(x, z, { w, d, ry, pc, two, color, chair: false, items: o.items });
      for (const [sx, look, pose = {}] of seats) {
        const c = K.chairIn(g, sx, lz, Math.PI, chair);
        if (look) seatPerson(c, 0, 0, look, { arms: -1.1, nod: 0.12, ...pose }, 0.52);
        round(x + sx * Math.cos(ry) + lz * Math.sin(ry), z - sx * Math.sin(ry) + lz * Math.cos(ry), 0.3);
      }
      return g;
    },
    paint(x, z, w, d, c, y = 0.026) { const m = P(at(x, z), box(w, 0.006, d), c, 0, y, 0); m.castShadow = false; return m; },
    cone(x, z) { const g = at(x, z); P(g, new THREE.ConeGeometry(0.17, 0.5, 12), '#ff7a2d', 0, 0.29, 0); P(g, cyl(0.12, 0.15, 0.08, 12), '#ffffff', 0, 0.26, 0); P(g, box(0.4, 0.04, 0.4), '#ff7a2d', 0, 0.02, 0); round(x, z, 0.22); },
    cutout(x, z, draw, w = 1.1, h = 1.7) {
      // a flat test dummy on a little stand, drawn on both faces, with a see-through background
      const t = canvasTex(Math.round(w * 120), Math.round(h * 120), draw), g = at(x, z);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), soft({ map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
      m.position.set(0, 0.12 + h / 2, 0); g.add(m);
      P(g, box(0.7, 0.1, 0.4), '#3b3f4a', 0, 0.05, 0); P(g, box(0.06, 0.4, 0.06), '#3b3f4a', 0, 0.3, -0.05);
      solid(x, z, 0.7, 0.4);
    },
    rack(x, z, ry = 0) {
      // a server rack, its lights blinking on the front and back
      const g = at(x, z, ry);
      P(g, box(0.78, 2.2, 1.0), '#2b2f3a', 0, 1.1, 0);
      for (const s of [-1, 1]) {
        P(g, box(0.7, 2.0, 0.02), '#3b4250', 0, 1.1, s * 0.505);
        for (let k = 0; k < 6; k++) P(g, box(0.05, 0.04, 0.02), leds[k % 3 ? 0 : 1], -0.22 + (k % 2) * 0.12, 0.45 + k * 0.28, s * 0.52);
      }
      solid(x, z, 0.78, 1.0, ry);
    },
    shuttle(x0, zc, pax = []) {
      // a self-driving shuttle at the kerb, nose toward +x, with a sliding door on the +z side and a ramp down to the
      // pavement for wheelchairs and prams. No steering wheel inside: two benches facing each other, grab poles,
      // a route screen and a big red stop button. The skin fades while you are aboard; the riders show only then.
      const L = 4.6, W = 2.2, hw = W / 2, fl = 0.3, top = 2.65, dc = L / 2, dw = 1.5, w0 = 1.0, w1 = 2.3;
      const skin = live(at(x0, zc)), ppl = live(at(x0, zc));
      const bodyM = soft({ color: '#f4f7fa' }), trimM = soft({ color: '#2bb3a3' }), glassM = soft({ color: '#253a4f', roughness: 0.2 }), darkM = soft({ color: '#2b2f3a' });
      const lampM = soft({ color: '#fff6d8', emissive: '#fff6d8', emissiveIntensity: 0.7 }), tailM = soft({ color: '#ff6a5a', emissive: '#ff3b2f', emissiveIntensity: 0.5 });
      const ringM = soft({ color: '#7fd1ff', emissive: '#7fd1ff', emissiveIntensity: 0.8 });
      // the long sides: a skirt with a teal stripe, a band of tinted windows with pillars, a header; the door gap on +z
      const run = (a, b, s) => {
        const w = b - a, mx = (a + b) / 2, zz = s * (hw - 0.04);
        P(skin, box(w, w0 - 0.12, 0.08), bodyM, mx, 0.12 + (w0 - 0.12) / 2, zz);
        P(skin, box(w, 0.1, 0.02), trimM, mx, 0.55, s * (hw + 0.005));
        P(skin, box(w, w1 - w0, 0.05), glassM, mx, (w0 + w1) / 2, zz);
        for (const px of [a + 0.06, b - 0.06]) P(skin, box(0.12, w1 - w0, 0.09), bodyM, px, (w0 + w1) / 2, zz);
      };
      for (const s of [-1, 1]) {
        if (s < 0) { run(0, L / 2, s); run(L / 2, L, s); } else { run(0, dc - dw / 2, s); run(dc + dw / 2, L, s); }
        P(skin, box(L, top - w1, 0.08), bodyM, L / 2, (w1 + top) / 2, s * (hw - 0.04));
        sign(skin, LL('无人驾驶 · 测试中', 'Self-driving · Testing'), 1.7, 0.24, s > 0 ? dc : L / 2, (w1 + top) / 2, s * (hw + 0.012), { ry: s > 0 ? 0 : Math.PI, bg: '#f4f7fa', fg: '#1d8f86' });
        // the two door leaves have slid open along the outside
        for (const k of [-1, 1]) {
          const lx = dc + k * (dw / 2 + 0.37);
          if (s > 0) { P(skin, box(0.74, w0 - 0.12, 0.05), bodyM, lx, 0.12 + (w0 - 0.12) / 2, hw + 0.07); P(skin, box(0.74, w1 - w0 - 0.05, 0.04), glassM, lx, (w0 + w1) / 2, hw + 0.07); }
        }
        // wheel arches' outer covers and a camera on each corner
        for (const px of [0.1, L - 0.1]) P(skin, box(0.14, 0.1, 0.14), darkM, px, top + 0.1, s * (hw - 0.12));
      }
      // the two ends: a big windscreen at each, lamps, and the route on the front
      for (const [ex, sx] of [[0, -1], [L, 1]]) {
        P(skin, box(0.08, w0 - 0.12, W), bodyM, ex - sx * 0.04, 0.12 + (w0 - 0.12) / 2, 0);
        P(skin, box(0.05, w1 - w0, W - 0.16), glassM, ex - sx * 0.04, (w0 + w1) / 2, 0);
        P(skin, box(0.08, top - w1, W), bodyM, ex - sx * 0.04, (w1 + top) / 2, 0);
        for (const s of [-1, 1]) P(skin, box(0.03, 0.12, 0.42), sx > 0 ? lampM : tailM, ex + sx * 0.005, 0.7, s * 0.7);
        P(skin, box(0.03, 0.12, W - 0.2), trimM, ex + sx * 0.005, 0.55, 0);
      }
      sign(skin, LL('科技园环线', 'Science Park Loop'), 1.3, 0.24, L + 0.012, (w1 + top) / 2, 0, { ry: H, bg: '#16233a', fg: '#ffd27a' });
      P(skin, box(L + 0.08, 0.1, W + 0.08), bodyM, L / 2, top + 0.05, 0);
      // the sensor pod on the roof: a spinning lidar and its glowing ring
      P(skin, box(0.9, 0.12, 0.7), bodyM, L - 0.7, top + 0.16, 0);
      P(skin, cyl(0.16, 0.18, 0.2, 18), darkM, L - 0.7, top + 0.32, 0);
      P(skin, cyl(0.17, 0.17, 0.04, 18), ringM, L - 0.7, top + 0.33, 0);
      K.fades.push({ group: skin, inside: ppl, test: (px, pz) => (px > x0 && px < x0 + L && pz > zc - hw && pz < zc + hw) || (Math.abs(px - x0 - dc) < 0.8 && pz >= zc + hw && pz < zc + hw + 1.1) });

      // what stays: chassis, wheels, the floor, a low lining, the benches over the wheels, poles, screens, the ramp
      const g = at(x0, zc), seatM = '#2bb3a3';
      P(g, box(L - 0.1, 0.18, W - 0.2), '#3b3f4a', L / 2, 0.15, 0);
      P(g, box(L - 0.04, 0.06, W - 0.04), '#c9d0d6', L / 2, fl - 0.03, 0);
      P(g, box(L - 0.16, 0.006, W - 0.24), '#6b7a89', L / 2, fl + 0.003, 0);
      P(g, box(dw, 0.008, 0.1), '#f2c14b', dc, fl + 0.006, hw - 0.1);
      for (const wx of [0.42, L - 0.42]) for (const s of [-1, 1]) P(g, cyl(0.3, 0.3, 0.24, 18), '#2b2f3a', wx, 0.3, s * (hw - 0.17), { rx: H });
      const lining = (a, b, z) => P(g, box(b - a, 0.62, 0.05), '#e4e9ee', (a + b) / 2, fl + 0.31, z);
      lining(0.1, L - 0.1, -hw + 0.11); lining(0.1, dc - dw / 2, hw - 0.11); lining(dc + dw / 2, L - 0.1, hw - 0.11);
      // a bench at each end, over the wheels, facing the other one
      for (const [bx, ry] of [[0.42, H], [L - 0.42, -H]]) {
        const b = new THREE.Group(); b.position.set(bx, 0, 0); b.rotation.y = ry; g.add(b);
        P(b, box(W - 0.3, 0.48, 0.66), '#d9dee3', 0, fl + 0.24, 0);
        P(b, box(W - 0.32, 0.08, 0.6), seatM, 0, fl + 0.5, 0.02);
        P(b, box(W - 0.32, 0.7, 0.09), seatM, 0, fl + 0.95, -0.28, { rx: -0.08 });
        const p = new THREE.Group(); p.position.copy(b.position); p.rotation.y = ry; ppl.add(p);
        for (const [lx, look, pose] of pax.filter(q => q[0] === (bx < 1 ? 'rear' : 'front')).map(q => q.slice(1))) seatPerson(p, lx, 0, look, pose, fl + 0.54, -0.235);
      }
      // grab poles either side of the door, a hand rail along the ceiling
      for (const px of [1.0, L - 1.0]) { P(g, cyl(0.025, 0.025, top - fl - 0.12, 8), '#f2c14b', px, fl + (top - fl - 0.12) / 2, 0.45); round(x0 + px, zc + 0.45, 0.07); }
      P(g, box(L - 1.4, 0.03, 0.03), '#f2c14b', L / 2, w1 - 0.02, 0.45);
      // the route screen on the far wall, a space for a wheelchair, the emergency stop by the front bench
      K.screen(g, 'route', 1.0, 0.6, dc, fl + 1.5, -hw + 0.16);
      const wc = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8), drawMat(108, 96, (x, w, h) => {
        x.fillStyle = '#3a6ea5'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffffff'; x.fillStyle = '#ffffff'; x.lineWidth = 7;
        x.beginPath(); x.arc(w * 0.44, h * 0.66, h * 0.2, 0.3, 5.6); x.stroke(); x.beginPath(); x.arc(w * 0.42, h * 0.2, 7, 0, 7); x.fill();
        x.beginPath(); x.moveTo(w * 0.42, h * 0.3); x.lineTo(w * 0.42, h * 0.55); x.lineTo(w * 0.66, h * 0.55); x.lineTo(w * 0.74, h * 0.8); x.stroke();
      }));
      wc.rotation.x = -H; wc.position.set(dc, fl + 0.008, -0.5); g.add(wc);
      P(g, box(0.3, 0.85, 0.26), '#d9dee3', L - 1.0, fl + 0.425, -hw + 0.3);
      P(g, box(0.26, 0.04, 0.22), '#f2c14b', L - 1.0, fl + 0.87, -hw + 0.3);
      P(g, cyl(0.08, 0.08, 0.06, 14), '#e0393e', L - 1.0, fl + 0.92, -hw + 0.3);
      sign(g, LL('紧急停止', 'Emergency Stop'), 0.26, 0.1, L - 1.0, fl + 0.65, -hw + 0.435, { bg: '#e0393e', fg: '#ffffff' });
      // the ramp, folded out from under the door
      const rl = Math.hypot(fl, 1.0), a = Math.atan2(fl, 1.0);
      P(g, box(1.4, 0.04, rl), '#9aa3ad', dc, fl / 2 - 0.02, hw + 0.5, { rx: a });
      for (const s of [-1, 1]) P(g, box(0.08, 0.045, rl), '#f2c14b', dc + s * 0.66, fl / 2 - 0.015, hw + 0.5, { rx: a });
      // where you cannot walk: the sides (but the door), the ends, the benches, the door leaves, the stop button
      solid(x0 + L / 2, zc - hw + 0.05, L, 0.1);
      solid(x0 + (dc - dw / 2) / 2, zc + hw - 0.05, dc - dw / 2, 0.1);
      solid(x0 + (L + dc + dw / 2) / 2, zc + hw - 0.05, L - dc - dw / 2, 0.1);
      for (const ex of [0.05, L - 0.05]) solid(x0 + ex, zc, 0.1, W);
      for (const bx of [0.42, L - 0.42]) solid(x0 + bx, zc, 0.7, W - 0.3);
      for (const k of [-1, 1]) solid(x0 + dc + k * (dw / 2 + 0.37), zc + hw + 0.07, 0.74, 0.06);
      solid(x0 + L - 1.0, zc - hw + 0.3, 0.3, 0.26);
      return { L, W, hw, fl, dc };
    },
  };
  return T;
}

function waterBits(K) {
  const { at, P, solid, round } = K, T = techBits(K);
  // shared glows, so the repeated lights bake into one mesh each
  const uvM = glowMat('#8f7dff', 1.2), dropM = glowMat('#7fd1ff', 0.5), okM = glowMat('#5fd38d', 0.9), lampM = glowMat('#ffd27a', 1.0);
  const W = {
    text: T.text, poster: T.poster, worker: T.worker, poleSign: T.poleSign, uvM, dropM, okM,
    stander(x, z, ry, look, pose = {}, y = 0) {
      // someone standing still (y: on a raised deck)
      const { ch } = figure(look), g = at(x, z, ry, y);
      ch.stand(pose); noShadow(ch.root); g.add(ch.root);
      round(x, z, 0.3);
      return g;
    },
    stoolSit(x, z, ry, look, pose = {}) { K.stool(x, z, '#5d6d7e'); seatPerson(at(x, z, ry), 0, 0, look, pose, 0.535, -0.33); },
    wave(w, d, color = '#3f8fb0') {
      // water: a blue sheet with little white ripples
      const t = canvasTex(256, 256, (x, cw, ch) => {
        x.fillStyle = color; x.fillRect(0, 0, cw, ch);
        const r = seeded(11); x.strokeStyle = 'rgba(255,255,255,0.32)'; x.lineWidth = 3; x.lineCap = 'round';
        for (let i = 0; i < 16; i++) { const px = 20 + r() * (cw - 80), py = 10 + r() * (ch - 20), l = 18 + r() * 34; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l / 2, py - 7, px + l, py); x.stroke(); }
      }, true);
      t.repeat.set(w / 3, d / 3);
      return soft({ map: t, roughness: 0.12, metalness: 0.1 });
    },
    pool(x, z, w, d, h, wm) {
      // an open concrete basin, water near the brim, a yellow rail round the top
      const g = at(x, z), c = '#c9d0d6', y = h + 0.9;
      for (const s of [-1, 1]) { P(g, box(w, h, 0.2), c, 0, h / 2, s * (d / 2 - 0.1)); P(g, box(0.2, h, d - 0.4), c, s * (w / 2 - 0.1), h / 2, 0); }
      P(g, new THREE.PlaneGeometry(w - 0.4, d - 0.4), wm, 0, h - 0.15, 0, { rx: -H, noShadow: true });
      const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => v(a * (w / 2 - 0.1), 0, b * (d / 2 - 0.1)));
      for (const p of cs) P(g, cyl(0.035, 0.035, 0.9, 6), '#b9c0c8', p.x, h + 0.45, p.z);
      for (let i = 0; i < 4; i++) for (const yy of [h + 0.45, y]) rod(g, v(cs[i].x, yy, cs[i].z), v(cs[(i + 1) % 4].x, yy, cs[(i + 1) % 4].z), 0.025, '#f2b632', 5);
      solid(x, z, w, d);
      return g;
    },
    mfRack(x, z, w, d) {
      // microfiltration: rows of upright membrane modules on a skid, fed along the top, backwashed from below
      const g = at(x, z), n = Math.floor((d - 0.6) / 0.7) + 1, z0 = -(n - 1) * 0.35;
      P(g, box(w, 0.2, d), '#9aa3ad', 0, 0.1, 0);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) P(g, box(0.1, 2.5, 0.1), '#3a6ea5', sx * (w / 2 - 0.05), 1.25, sz * (d / 2 - 0.05));
        P(g, box(0.1, 0.1, d), '#3a6ea5', sx * (w / 2 - 0.05), 2.5, 0);
      }
      for (const cx of [-w / 4, w / 4]) {
        for (let i = 0; i < n; i++) {
          P(g, cyl(0.16, 0.16, 1.6, 14), '#f4f7fa', cx, 1.15, z0 + i * 0.7);
          for (const y of [0.38, 1.92]) P(g, cyl(0.175, 0.175, 0.1, 14), '#1d9a9a', cx, y, z0 + i * 0.7);
        }
        for (const y of [0.28, 2.1]) P(g, cyl(0.09, 0.09, d - 0.3, 10), '#7fb8c9', cx, y, 0, { rx: H });
      }
      sign(g, LL('微过滤膜组', 'Microfilter Unit'), 1.6, 0.3, w / 2 + 0.06, 2.25, 0, { ry: H, bg: '#4d8ff0', fg: '#ffffff' });
      solid(x, z, w, d);
    },
    roRack(x, z, w) {
      // reverse osmosis: long pressure vessels stacked in a frame, four high and three deep
      const g = at(x, z);
      P(g, box(w, 0.15, 1.4), '#9aa3ad', 0, 0.075, 0);
      for (const s of [-1, 1]) P(g, box(0.12, 2.2, 1.4), '#3a6ea5', s * (w / 2 - 0.06), 1.1, 0);
      for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) P(g, cyl(0.15, 0.15, w - 0.3, 14), '#f4f7fa', 0, 0.45 + i * 0.45, -0.45 + k * 0.45, { rz: H });
      for (const s of [-1, 1]) P(g, box(w, 0.08, 0.08), '#3a6ea5', 0, 2.16, s * 0.66);
      sign(g, LL('反渗透膜组 · 高压', 'Reverse Osmosis · High Pressure'), 1.8, 0.28, 0, 2.0, 0.71, { bg: '#3a6ea5', fg: '#ffffff' });
      solid(x, z, w, 1.4);
    },
    hpPump(x, z) {
      // a high-pressure pump on a raised frame: the motor, its cooling fins, the pump and the outlet going up
      const g = at(x, z);
      P(g, box(1.8, 0.1, 0.9), '#3b4a5f', 0, 0.75, 0);
      for (const sx of [-0.82, 0.82]) for (const sz of [-0.38, 0.38]) P(g, box(0.08, 0.75, 0.08), '#3b4a5f', sx, 0.375, sz);
      P(g, cyl(0.32, 0.32, 0.9, 18), '#4d8ff0', -0.35, 1.12, 0, { rz: H });
      for (let i = 0; i < 5; i++) P(g, cyl(0.34, 0.34, 0.04, 18), '#3a6ea5', -0.7 + i * 0.17, 1.12, 0, { rz: H });
      P(g, cyl(0.26, 0.3, 0.5, 16), '#2a9d8f', 0.45, 1.08, 0, { rz: H });
      P(g, cyl(0.1, 0.1, 0.9, 10), '#9aa3ad', 0.45, 1.6, 0);
      sign(g, LL('高压泵', 'Pressure Pump'), 0.6, 0.16, 0, 0.75, 0.46, { bg: '#f2c230', fg: '#1d3c44' });
      solid(x, z, 1.8, 0.9);
    },
    mechanic(x, z, ry, look) {
      // a technician on a creeper, head and shoulders under a pump, legs sticking out (feet at x, z; head toward -z after ry)
      const g = at(x, z, ry), { ch } = figure(look);
      P(g, box(0.5, 0.05, 1.2), '#e0393e', 0, 0.12, -0.95);
      for (const sx of [-0.2, 0.2]) for (const sz of [-0.45, -1.45]) P(g, sph(0.05, 8, 6), '#2b2f3a', sx, 0.05, sz);
      ch.lie({}); ch.root.position.set(0, 0.25, 0); ch.root.rotation.x = -0.2;
      noShadow(ch.root); g.add(ch.root);
      round(x - Math.sin(ry) * 0.4, z - Math.cos(ry) * 0.4, 0.35);
    },
    uv(x, z) {
      // an ultraviolet reactor: lamps inside a steel tube, their violet glow showing through little windows
      const g = at(x, z);
      for (const s of [-1, 1]) P(g, box(0.3, 0.75, 0.7), '#9aa3ad', s * 1.8, 0.375, 0);
      P(g, cyl(0.48, 0.48, 4.4, 22), '#c9d0d6', 0, 1.2, 0, { rz: H });
      for (const s of [-1, 1]) P(g, cyl(0.53, 0.53, 0.1, 22), '#1d9a9a', s * 2.2, 1.2, 0, { rz: H });
      for (let i = 0; i < 4; i++) P(g, box(0.5, 0.12, 0.05), uvM, -1.55 + i * 1.03, 1.2, 0.47);
      // at the +x end, the lamps' panel shows how strong the light is
      P(g, box(0.4, 1.2, 0.4), '#e9eef0', 2.55, 0.6, 0);
      K.screen(g, 'chart', 0.3, 0.2, 2.55, 1.0, 0.215);
      P(g, sph(0.035, 8, 6), okM, 2.55, 0.72, 0.21);
      sign(g, LL('紫外线消毒器', 'UV Disinfection'), 1.4, 0.26, 0, 0.45, 0.36, { bg: '#8f7dff', fg: '#ffffff' });
      solid(x + 0.2, z, 5.6, 1.1);
    },
    analyzers(x, z, ry) {
      // online instruments: water flows through each one, and its reading goes straight to the control room
      const g = at(x, z, ry);
      P(g, box(3.0, 2.0, 0.12), '#d9dee3', 0, 1.0, 0);
      [LL('浑浊度', 'Cloudiness'), LL('余氯', 'Chlorine'), LL('电导率', 'Conductivity')].forEach((s, i) => {
        const px = -1.0 + i * 1.0;
        P(g, box(0.7, 0.6, 0.3), '#e9eef0', px, 1.5, 0.2);
        K.screen(g, 'chart', 0.5, 0.3, px, 1.55, 0.37);
        sign(g, s, 0.6, 0.16, px, 1.08, 0.36, { bg: '#1d3c44', fg: '#ffffff' });
        P(g, cyl(0.02, 0.02, 0.9, 6), '#7fb8c9', px - 0.2, 0.62, 0.2);
        P(g, sph(0.035, 8, 6), okM, px + 0.28, 1.25, 0.36);
      });
      sign(g, LL('在线水质仪表', 'Water Quality Meters'), 1.6, 0.26, 0, 2.1, 0.07, { bg: '#2a9d8f', fg: '#ffffff' });
      solid(x, z, 3.0, 0.5, ry);
    },
    hood(x, z, ry) {
      // a fume hood: you work on chemicals behind the glass, and a fan draws the fumes up and away
      const g = at(x, z, ry), wh = '#e9eef0';
      P(g, box(1.8, 0.9, 0.8), wh, 0, 0.45, 0);
      P(g, box(1.8, 0.05, 0.8), '#3b3f4a', 0, 0.925, 0);
      for (const s of [-1, 1]) P(g, box(0.08, 1.4, 0.8), wh, s * 0.86, 1.65, 0);
      P(g, box(1.64, 1.4, 0.04), '#d9dee3', 0, 1.65, -0.38);
      P(g, box(1.8, 0.4, 0.8), wh, 0, 2.55, 0);
      P(g, box(1.66, 0.75, 0.03), soft({ color: '#cfeaf4', transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false }), 0, 1.75, 0.39, { noShadow: true });
      P(g, cyl(0.15, 0.15, 0.45, 12), '#c9d0d6', 0, 2.98, -0.1);
      for (let i = 0; i < 3; i++) P(g, cyl(0.06, 0.06, 0.22, 10), ['#e8694f', '#f2b632', '#7fd1ff'][i], -0.4 + i * 0.4, 1.06, -0.1);
      sign(g, LL('通风柜', 'Fume Hood'), 0.8, 0.2, 0, 2.55, 0.41, { bg: '#1d3c44', fg: '#ffffff' });
      solid(x, z, 1.8, 0.8, ry);
    },
    microscope(g, px, y, pz, ry = 0) {
      const m = new THREE.Group(); m.position.set(px, y, pz); m.rotation.y = ry; g.add(m);
      P(m, box(0.22, 0.04, 0.28), '#2b2f3a', 0, 0.02, 0);
      P(m, box(0.06, 0.34, 0.06), '#2b2f3a', 0, 0.19, -0.1);
      P(m, box(0.16, 0.02, 0.14), '#2b2f3a', 0, 0.16, 0.02);
      P(m, cyl(0.035, 0.035, 0.22, 10), '#e9eef0', 0, 0.34, 0.0, { rx: 0.5 });
      P(m, cyl(0.025, 0.025, 0.08, 8), '#2b2f3a', 0, 0.45, 0.06, { rx: 0.5 });
    },
    cutaway(x, z) {
      // a length of water main cut open, to show what runs under the roads
      const g = at(x, z);
      for (const s of [-1, 1]) P(g, box(0.3, 0.42, 0.9), '#9aa3ad', s * 0.8, 0.21, 0);
      P(g, new THREE.CylinderGeometry(0.45, 0.45, 2.4, 20, 1, true, Math.PI / 2, Math.PI * 1.5), soft({ color: '#4d8ff0', side: THREE.DoubleSide }), 0, 0.88, 0, { rz: H });
      P(g, cyl(0.38, 0.38, 2.36, 18), '#5fb8e0', 0, 0.88, 0, { rz: H });
      for (const s of [-1, 1]) P(g, cyl(0.5, 0.5, 0.08, 20), '#3a6ea5', s * 1.2, 0.88, 0, { rz: H });
      sign(g, LL('地下水管 · 剖面', 'Underground Pipe · Cutaway'), 1.3, 0.24, 0, 0.21, 0.46, { bg: '#2a9d8f', fg: '#ffffff' });
      solid(x, z, 2.6, 1.1);
    },
    tree(x, z, s = 1) {
      const g = at(x, z);
      P(g, cyl(0.12 * s, 0.16 * s, 1.6 * s, 8), '#7a5a3c', 0, 0.8 * s, 0);
      for (const [px, py, pz, r, c] of [[0, 2.0, 0, 0.8, '#4f9d5a'], [0.45, 1.75, 0.2, 0.55, '#5aac5f'], [-0.4, 1.8, -0.25, 0.6, '#3f8a4c'], [0.1, 2.45, -0.1, 0.55, '#5aac5f']]) P(g, sph(r * s, 12, 9), c, px * s, py * s, pz * s);
      round(x, z, 0.25 * s);
    },
    reeds(x, z, n = 7) {
      const g = at(x, z), r = seeded(Math.round(x * 13 + z * 7) + 3);
      for (let i = 0; i < n; i++) { const px = (r() - 0.5) * 0.7, pz = (r() - 0.5) * 0.7, h = 0.8 + r() * 0.7; P(g, cyl(0.015, 0.02, h, 5), '#5f8f3f', px, h / 2, pz); P(g, cyl(0.035, 0.035, 0.16, 6), '#7a4a2a', px, h - 0.05, pz); }
    },
    swan(x, z, ry) {
      // a robot swan: it swims about the reservoir measuring the water, a solar panel on its back
      const g = at(x, z, ry), wh = '#f7f7f2';
      P(g, sph(0.36, 14, 10), wh, 0, 0.16, 0, { s: [0.8, 0.55, 1.25] });
      P(g, sph(0.2, 12, 8), wh, 0, 0.3, -0.34, { s: [0.8, 0.8, 1] });
      rod(g, v(0, 0.26, 0.32), v(0, 0.8, 0.42), 0.06, wh, 8);
      P(g, sph(0.1, 10, 8), wh, 0, 0.84, 0.48);
      P(g, new THREE.ConeGeometry(0.04, 0.16, 8), '#f28c28', 0, 0.82, 0.6, { rx: H });
      for (const s of [-1, 1]) P(g, sph(0.018, 6, 4), '#1d3c44', s * 0.06, 0.87, 0.54);
      P(g, box(0.34, 0.02, 0.36), '#253a6f', 0, 0.37, -0.05);
      P(g, cyl(0.01, 0.01, 0.3, 5), '#3b3f4a', 0.12, 0.5, -0.2);
      P(g, sph(0.025, 6, 4), lampM, 0.12, 0.66, -0.2);
    },
    buoy(x, z) {
      // a monitoring buoy: sensors hang below it, the readings go out by radio day and night
      const g = at(x, z);
      P(g, cyl(0.45, 0.5, 0.5, 18), '#f2c230', 0, 0.2, 0);
      P(g, cyl(0.47, 0.47, 0.08, 18), '#e0393e', 0, 0.42, 0);
      P(g, cyl(0.05, 0.05, 1.4, 8), '#9aa3ad', 0, 1.1, 0);
      P(g, box(0.5, 0.03, 0.4), '#253a6f', 0, 1.25, -0.12, { rx: -0.5 });
      P(g, sph(0.09, 10, 8), lampM, 0, 1.86, 0);
      sign(g, LL('监测浮标', 'Sensor Buoy'), 0.7, 0.16, 0, 0.22, 0.51, { bg: '#f2c230', fg: '#1d3c44' });
    },
    rail(x0, z0, x1, z1, y = 0, c = '#1d9a9a') {
      // posts and two rails along an edge (y: the deck it stands on); you cannot walk through it
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.3)), g = at(0, 0);
      for (let i = 0; i <= n; i++) P(g, cyl(0.035, 0.035, 0.95, 6), '#b9c0c8', x0 + (x1 - x0) * i / n, y + 0.475, z0 + (z1 - z0) * i / n);
      for (const h of [0.5, 0.95]) rod(g, v(x0, y + h, z0), v(x1, y + h, z1), 0.025, c, 5);
      if (x0 === x1) solid(x0, (z0 + z1) / 2, 0.24, Math.abs(z1 - z0)); else solid((x0 + x1) / 2, z0, Math.abs(x1 - x0), 0.24);
    },
    jetty(x0, x1, z0, z1, ramp) {
      // a wooden jetty out over the water, up a short ramp from the bank; its deck is 0.3 high (see the plan's lift)
      const g = at(0, 0), wood = '#b98e55', dk = '#7a5a3c', zc = (z0 + z1) / 2, d = z1 - z0, fl = 0.3, xr = x0 + ramp;
      P(g, box(Math.hypot(ramp, fl), 0.06, d), wood, x0 + ramp / 2, fl / 2 - 0.02, zc, { rz: Math.atan2(fl, ramp) });
      P(g, box(x1 - xr, 0.08, d), wood, (xr + x1) / 2, fl - 0.04, zc);
      for (let px = xr + 0.45; px < x1 - 0.2; px += 0.45) P(g, box(0.03, 0.006, d), dk, px, fl + 0.003, zc, { noShadow: true });
      for (const px of [xr + 0.3, (xr + x1) / 2 + 0.4, x1 - 0.15]) {
        P(g, cyl(0.12, 0.12, 0.9, 10), dk, px, 0.15, z0 + 0.12); round(px, z0 + 0.12, 0.12);
        P(g, cyl(0.12, 0.12, 0.6, 10), dk, px, 0.0, z1 - 0.12);
      }
      W.rail(xr, z1 - 0.1, x1 - 0.1, z1 - 0.1, fl);
      W.rail(x1 - 0.1, z0 + 0.1, x1 - 0.1, z1 - 0.1, fl);
      // a life ring on the end rail
      P(g, new THREE.TorusGeometry(0.22, 0.06, 8, 18), '#ff7a2d', x1 - 0.06, fl + 0.7, zc + 0.3, { ry: H });
    },
    boat(x0, zc, crew) {
      // a small water-quality monitoring boat moored along the jetty, bow toward +x. Its deck is 0.3 high; you board over
      // a gangway through a gap in the +z rail. The wheelhouse's walls and roof fade while you are aboard, and the helmsman
      // and a scientist inside show only then. On the open aft deck: a davit to lower the water sampler over the side.
      const L = 5.1, Wd = 2.4, hw = Wd / 2, fl = 0.3, g0 = 1.0, g1 = 2.4, xa = 2.9, top = 2.3, hullC = '#f4f7fa', trim = '#1d9a9a';
      const g = at(x0, zc);
      // the hull, a pointed bow, a red band at the waterline and a teal stripe
      P(g, box(L, 0.4, Wd), hullC, L / 2, 0.08, 0);
      P(g, box(Wd / Math.SQRT2, 0.4, Wd / Math.SQRT2), hullC, L, 0.07, 0, { ry: Math.PI / 4 });
      P(g, box(L, 0.07, Wd + 0.02), '#c0392b', L / 2, 0.06, 0);
      P(g, box(Wd / Math.SQRT2 + 0.02, 0.07, Wd / Math.SQRT2 + 0.02), '#c0392b', L, 0.06, 0, { ry: Math.PI / 4 });
      P(g, box(L, 0.06, Wd + 0.02), trim, L / 2, 0.2, 0);
      P(g, box(L - 0.1, 0.04, Wd - 0.2), '#c8a77e', L / 2, fl - 0.02, 0);
      // the rails round the deck (a gap on the +z side for boarding), the transom, the bow
      const bw = (a, b, s) => { P(g, box(b - a, 0.6, 0.1), hullC, (a + b) / 2, fl + 0.3, s * (hw - 0.05)); P(g, box(b - a, 0.06, 0.16), trim, (a + b) / 2, fl + 0.63, s * (hw - 0.05)); };
      bw(0, L, -1); bw(0, g0, 1); bw(g1, L, 1);
      P(g, box(0.1, 0.6, Wd), hullC, 0.05, fl + 0.3, 0); P(g, box(0.16, 0.06, Wd), trim, 0.05, fl + 0.63, 0);
      for (const s of [-1, 1]) P(g, box(1.62, 0.6, 0.1), hullC, L + 0.57, fl + 0.3, s * 0.57, { ry: s * Math.PI / 4 });
      // fenders against the jetty, two outboard motors on the stern
      for (const px of [0.5, 3.3, 4.5]) P(g, cyl(0.1, 0.1, 0.42, 10), '#ffffff', px, 0.55, hw + 0.08);
      for (const s of [-1, 1]) { P(g, box(0.4, 0.55, 0.32), '#2b2f3a', -0.22, fl + 0.45, s * 0.5); P(g, box(0.12, 0.5, 0.1), '#2b2f3a', -0.28, 0.1, s * 0.5); }
      // the davit: a post and arm on the stern quarter, a rope down to the sampler bottle hanging over the water
      P(g, box(0.3, 0.3, 0.3), '#3b3f4a', 0.45, fl + 0.15, -0.8);
      P(g, cyl(0.05, 0.05, 1.7, 8), '#f2b632', 0.45, fl + 0.85, -0.8);
      rod(g, v(0.45, fl + 1.65, -0.8), v(0.45, fl + 1.6, -1.75), 0.04, '#f2b632', 6);
      rod(g, v(0.45, fl + 1.6, -1.75), v(0.45, 0.72, -1.75), 0.008, '#3b3f4a', 4);
      P(g, cyl(0.08, 0.08, 0.42, 10), '#9aa3ad', 0.45, 0.5, -1.75);
      for (const y of [0.29, 0.71]) P(g, cyl(0.085, 0.085, 0.04, 10), '#4d8ff0', 0.45, y, -1.75);
      // a cool box for the samples
      P(g, box(0.6, 0.38, 0.4), '#3a6ea5', 2.3, fl + 0.19, -0.75); P(g, box(0.62, 0.05, 0.42), '#ffffff', 2.3, fl + 0.4, -0.75);

      // the wheelhouse skin, which fades
      const skin = live(at(x0, zc)), ppl = live(at(x0, zc));
      const bodyM = soft({ color: hullC }), glassM = soft({ color: '#253a4f', roughness: 0.2 }), darkM = soft({ color: '#2b2f3a' });
      const lx = (xa + L) / 2, ln = L - xa;
      for (const s of [-1, 1]) {
        const zz = s * (hw - 0.12);
        P(skin, box(ln, 0.9, 0.08), bodyM, lx, fl + 0.45, zz);
        P(skin, box(ln, 0.75, 0.05), glassM, lx, 1.575, zz);
        P(skin, box(ln, 0.35, 0.08), bodyM, lx, top - 0.175, zz);
        for (const px of [xa + 0.05, L - 0.05]) P(skin, box(0.1, 0.75, 0.09), bodyM, px, 1.575, zz);
        sign(skin, LL('水质监测船', 'Water Testing Boat'), 1.5, 0.26, lx, fl + 0.55, s * (hw - 0.12 + 0.045), { ry: s > 0 ? 0 : Math.PI, bg: hullC, fg: trim });
      }
      // the back wall with its door, the windscreen at the front, the roof, the mast, its light and radar
      P(skin, box(0.08, top - fl, 0.52), bodyM, xa, (fl + top) / 2, -0.84);
      P(skin, box(0.08, top - fl, 0.42), bodyM, xa, (fl + top) / 2, 0.89);
      P(skin, box(0.08, 0.3, 1.3), bodyM, xa, top - 0.15, 0.05);
      P(skin, new THREE.TorusGeometry(0.18, 0.05, 8, 18), soft({ color: '#ff7a2d' }), xa - 0.06, 1.35, -0.84, { ry: H });
      P(skin, box(0.08, 0.9, Wd - 0.16), bodyM, L - 0.04, fl + 0.45, 0);
      P(skin, box(0.05, 0.8, Wd - 0.3), glassM, L - 0.04, 1.6, 0);
      P(skin, box(0.08, 0.3, Wd - 0.16), bodyM, L - 0.04, top - 0.15, 0);
      P(skin, box(ln + 0.3, 0.1, Wd + 0.1), bodyM, lx, top + 0.05, 0);
      P(skin, cyl(0.04, 0.04, 1.2, 8), darkM, 4.4, top + 0.7, 0);
      P(skin, box(0.7, 0.06, 0.12), darkM, 4.4, top + 1.0, 0);
      P(skin, sph(0.07, 10, 8), soft({ color: '#ffd27a', emissive: '#ffd27a', emissiveIntensity: 1 }), 4.4, top + 1.33, 0);
      P(skin, cyl(0.015, 0.015, 0.9, 5), darkM, 3.2, top + 0.5, 0.85);
      P(skin, box(0.35, 0.25, 0.35), bodyM, 3.5, top + 0.22, -0.6);
      K.fades.push({ group: skin, inside: ppl, test: (px, pz) => px > x0 - 0.1 && px < x0 + L + 1.2 && pz > zc - hw && (pz < zc + hw + 0.15 || (px > x0 + g0 - 0.1 && px < x0 + g1 + 0.1 && pz < zc + hw + 0.6)) });

      // what stays inside: the helm console with its chart screen and wheel, the helm seat, a bench along the side
      P(g, box(0.4, 1.0, 1.6), '#3b4a5f', 4.85, fl + 0.5, 0);
      const hc = new THREE.Group(); hc.position.set(4.68, 0, 0); hc.rotation.y = -H; g.add(hc);
      K.screen(hc, 'map', 0.7, 0.42, 0, fl + 1.2, 0);
      P(g, new THREE.TorusGeometry(0.16, 0.025, 6, 16), '#2b2f3a', 4.6, fl + 0.95, 0.3, { ry: H });
      P(g, cyl(0.03, 0.03, 0.3, 6), '#2b2f3a', 4.72, fl + 0.95, 0.3, { rz: H });
      const hs = new THREE.Group(); hs.position.set(4.05, fl, 0.3); hs.rotation.y = H; g.add(hs);
      K.chairIn(hs, 0, 0, 0, '#2b2f3a');
      P(g, box(1.1, 0.45, 0.4), '#d9dee3', 3.6, fl + 0.225, -0.85);
      P(g, box(1.1, 0.06, 0.38), trim, 3.6, fl + 0.48, -0.85);
      // the crew, seen only from aboard
      const hp = new THREE.Group(); hp.position.copy(hs.position); hp.rotation.y = H; ppl.add(hp);
      seatPerson(hp, 0, 0, crew.helm, { arms: -1.0, nod: 0.05 }, 0.52);
      const bp = new THREE.Group(); bp.position.set(3.6, fl, -0.85); ppl.add(bp);
      seatPerson(bp, 0, 0, crew.sci, { arms: -0.95, nod: 0.3, turn: 0.4 }, 0.51, -0.25);

      // where you cannot walk: the rails (but the boarding gap), the transom, the console and bow, the wheelhouse's
      // back wall either side of its door, the bench, the seat, the davit and the cool box
      solid(x0 + L / 2, zc - hw + 0.08, L, 0.16);
      solid(x0 + g0 / 2, zc + hw - 0.08, g0, 0.16);
      solid(x0 + (g1 + L) / 2, zc + hw - 0.08, L - g1, 0.16);
      solid(x0 + 0.08, zc, 0.16, Wd);
      solid(x0 + (4.65 + L + 1.2) / 2, zc, L + 1.2 - 4.65, Wd);
      solid(x0 + xa, zc - 0.85, 0.1, 0.5);
      solid(x0 + xa, zc + 0.9, 0.1, 0.4);
      solid(x0 + 3.6, zc - 0.85, 1.1, 0.4);
      round(x0 + 4.05, zc + 0.3, 0.28);
      round(x0 + 0.45, zc - 0.8, 0.18);
      solid(x0 + 2.3, zc - 0.75, 0.6, 0.4);
      return { L, Wd, fl };
    },
  };
  return W;
}

function bankBits(K) {
  const { at, P, solid, round } = K, T = techBits(K);
  // shared materials, so the repeated lights and metals bake into one mesh each
  const goldM = soft({ color: '#f2c14b', metalness: 0.6, roughness: 0.28, emissive: '#6b4a00', emissiveIntensity: 0.18 });
  const okM = glowMat('#5fd38d', 0.9), uvM = glowMat('#8f7dff', 1.2), redM = glowMat('#ff5a4f', 0.9);
  const jarM = soft({ color: '#dff3fb', transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false });
  const NOTE = ['#9b6fe0', '#5aac5f', '#e8694f', '#4d8ff0', '#f2a33a'];
  const B = {
    text: T.text, poster: T.poster, worker: T.worker, paint: T.paint, goldM, okM, uvM, jarM, NOTE,
    stander(x, z, ry, look, pose = {}) {
      const { ch } = figure(look), g = at(x, z, ry);
      ch.stand(pose); noShadow(ch.root); g.add(ch.root);
      round(x, z, 0.3);
      return g;
    },
    seat(x, z, ry, look, pose = {}, color = '#3b4a5f') {
      // an office chair facing ry, with someone on it (or empty)
      const c = K.chairIn(at(x, z), 0, 0, ry, color);
      if (look) seatPerson(c, 0, 0, look, { arms: -0.9, ...pose }, 0.52);
      round(x, z, 0.3);
      return c;
    },
    stack(g, x, y, z, c, n = 3) {
      // n bundles of notes, each with its paper band
      P(g, box(0.17, 0.03 * n, 0.08), c, x, y + 0.015 * n, z);
      P(g, box(0.035, 0.03 * n + 0.004, 0.083), '#fbfaf3', x, y + 0.015 * n, z);
    },
    counting(g, x, y, z, ry = 0) {
      // a note-counting machine: notes go in the hopper, get counted and checked, and pile up in the tray in front
      const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
      P(m, box(0.34, 0.2, 0.3), '#e9eef0', 0, 0.1, 0);
      P(m, box(0.3, 0.04, 0.16), '#3b3f4a', 0, 0.23, -0.06, { rx: -0.5 });
      P(m, box(0.17, 0.03, 0.08), NOTE[2], 0, 0.26, -0.07, { rx: -0.5 });
      P(m, box(0.14, 0.06, 0.02), '#1e2a3a', 0.08, 0.13, 0.155);
      P(m, box(0.1, 0.035, 0.005), okM, 0.08, 0.13, 0.166);
      P(m, box(0.22, 0.05, 0.12), '#3b3f4a', -0.04, 0.025, 0.2);
      B.stack(m, -0.04, 0.05, 0.2, NOTE[2], 1);
    },
    uvLamp(g, x, y, z) {
      // a counterfeit checker: under its violet light, the hidden marks on a real note glow
      P(g, box(0.36, 0.06, 0.24), '#3b3f4a', x, y + 0.03, z);
      for (const s of [-1, 1]) P(g, box(0.03, 0.26, 0.03), '#3b3f4a', x + s * 0.16, y + 0.16, z - 0.1);
      P(g, box(0.36, 0.05, 0.24), '#3b3f4a', x, y + 0.31, z);
      P(g, box(0.3, 0.012, 0.18), uvM, x, y + 0.28, z);
      P(g, box(0.17, 0.004, 0.08), NOTE[3], x, y + 0.062, z + 0.02);
    },
    cam(x, y, z, ry) {
      // a security camera on a wall bracket, looking out along ry
      const g = at(x, z, ry, y);
      P(g, box(0.08, 0.08, 0.2), '#e9eef0', 0, 0, 0.1);
      P(g, box(0.16, 0.13, 0.32), '#e9eef0', 0, -0.07, 0.3, { rx: 0.4 });
      P(g, cyl(0.045, 0.045, 0.03, 10), '#2b2f3a', 0, -0.14, 0.46, { rx: H + 0.4 });
      P(g, sph(0.02, 6, 4), redM, 0.05, -0.02, 0.4);
    },
    kiosk(x, z, ry) {
      // the queue-number machine; the customer stands on its +z side
      const g = at(x, z, ry);
      P(g, box(0.62, 1.3, 0.45), '#e9eef0', 0, 0.65, 0);
      P(g, box(0.52, 0.36, 0.03), screenMat('chart'), 0, 1.08, 0.2, { rx: -0.3 });
      P(g, box(0.16, 0.02, 0.04), '#2b2f3a', 0.15, 0.82, 0.23);
      P(g, box(0.07, 0.003, 0.1), '#fbfaf3', 0.15, 0.815, 0.27);
      sign(g, LL('取号机', 'Queue Ticket'), 0.46, 0.16, 0, 0.6, 0.232, { bg: '#d39a12', fg: '#ffffff' });
      solid(x, z, 0.62, 0.45, ry);
    },
    stand(x, z, ry, text, bg) {
      // a step sign up on two posts, readable from both sides
      const g = at(x, z, ry);
      for (const s of [-1, 1]) {
        P(g, cyl(0.04, 0.04, 2.9, 8), '#3b3f4a', s * 1.68, 1.45, 0);
        P(g, cyl(0.16, 0.16, 0.04, 12), '#3b3f4a', s * 1.68, 0.02, 0);
        round(x + s * 1.68 * Math.cos(ry), z - s * 1.68 * Math.sin(ry), 0.12);
      }
      P(g, box(3.3, 0.6, 0.05), '#3b3f4a', 0, 2.65, 0);
      sign(g, text, 3.2, 0.5, 0, 2.65, 0.03, { bg, fg: '#ffffff' });
      sign(g, text, 3.2, 0.5, 0, 2.65, -0.03, { ry: Math.PI, bg, fg: '#ffffff' });
    },
    atm(x, z, ry) {
      // a cash machine; the customer stands on its +z side
      const g = at(x, z, ry);
      P(g, box(0.9, 1.8, 0.5), '#c9ced6', 0, 0.9, 0);
      P(g, box(0.9, 0.22, 0.06), '#d39a12', 0, 1.69, 0.25);
      sign(g, LL('ATM 提款机', 'ATM'), 0.8, 0.18, 0, 1.69, 0.285, { bg: '#d39a12', fg: '#ffffff' });
      P(g, box(0.72, 0.5, 0.05), '#2b3a55', 0, 1.33, 0.25);
      P(g, new THREE.PlaneGeometry(0.46, 0.32), screenMat('chart', 0.55), 0, 1.35, 0.28);
      P(g, box(0.76, 0.06, 0.28), '#e9eef0', 0, 1.02, 0.36, { rx: 0.3 });
      P(g, box(0.24, 0.02, 0.16), '#3b3f4a', -0.14, 1.06, 0.37, { rx: 0.3 });
      P(g, box(0.12, 0.025, 0.02), okM, 0.22, 1.17, 0.27);
      P(g, box(0.36, 0.05, 0.03), '#2b2f3a', 0, 0.82, 0.26);
      solid(x, z, 0.9, 0.5, ry);
    },
    piggy(x, z, ry, s = 1) {
      // a giant piggy bank, with a coin going in at the top
      const g = at(x, z, ry), pk = '#f08fb0';
      P(g, sph(0.5 * s, 20, 14), '#f4a7c0', 0, 0.62 * s, 0, { s: [1, 0.85, 1.25] });
      P(g, cyl(0.16 * s, 0.17 * s, 0.12 * s, 16), pk, 0, 0.62 * s, 0.66 * s, { rx: H });
      for (const sx of [-0.06, 0.06]) P(g, sph(0.03 * s, 8, 6), '#c0607e', sx * s, 0.64 * s, 0.725 * s);
      for (const sx of [-1, 1]) {
        P(g, sph(0.05 * s, 10, 8), '#2b2f3a', sx * 0.2 * s, 0.82 * s, 0.5 * s);
        P(g, new THREE.ConeGeometry(0.11 * s, 0.2 * s, 10), pk, sx * 0.24 * s, 1.03 * s, 0.25 * s, { rz: -sx * 0.4 });
        for (const sz of [-1, 1]) P(g, cyl(0.09 * s, 0.09 * s, 0.25 * s, 10), pk, sx * 0.25 * s, 0.13 * s, sz * 0.32 * s);
      }
      P(g, box(0.2 * s, 0.03 * s, 0.05 * s), '#2b2f3a', 0, 1.04 * s, -0.05 * s);
      P(g, cyl(0.08 * s, 0.08 * s, 0.02 * s, 16), goldM, 0, 1.13 * s, -0.05 * s, { rx: H });
      P(g, cyl(0.035, 0.035, 1.5, 8), '#3b3f4a', 0.75 * s, 0.75, -0.3 * s);
      sign(g, LL('小储户角', 'Young Savers'), 0.8, 0.26, 0.75 * s, 1.55, -0.27 * s, { bg: '#e85d9a', fg: '#ffffff' });
      round(x, z, 0.65 * s);
    },
    shutter(xw, z, w) {
      // a roller shutter in the outer wall (facing +x), where the armoured van backs up, hazard stripes in front
      K.board(xw, 1.35, z, { ry: H, w, h: 2.6, frame: '#5d6d7e', draw: (c, cw, ch) => {
        c.fillStyle = '#b9c0c8'; c.fillRect(0, 0, cw, ch);
        c.fillStyle = '#9aa3ad'; for (let y = 6; y < ch; y += 14) c.fillRect(0, y, cw, 4);
        c.fillStyle = '#7d858f'; c.fillRect(cw * 0.42, ch * 0.88, cw * 0.16, ch * 0.05);
      } });
      K.board(xw, 2.88, z, { ry: H, w: 2.0, h: 0.4, text: LL('押运通道', 'Cash Transport Route'), bg: '#2b3a55', fg: '#ffd27a' });
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, w), drawMat(144, Math.round(w * 120), (c, cw, ch) => {
        c.fillStyle = '#f2c14b'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#2b2f3a';
        for (let i = -ch; i < cw + ch; i += 40) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 20, 0); c.lineTo(i + 20 + ch, ch); c.lineTo(i + ch, ch); c.fill(); }
      }));
      fl.rotation.x = -H; fl.position.set(xw + 0.62, 0.022, z); fl.receiveShadow = true; K.at(0, 0).add(fl);
    },
    cashBox(g, x, y, z) {
      // a sealed steel cash box, as the armoured van brings them
      P(g, box(0.46, 0.3, 0.5), '#7d858f', x, y + 0.15, z);
      P(g, box(0.47, 0.06, 0.51), '#f2c14b', x, y + 0.2, z);
      P(g, box(0.06, 0.08, 0.02), '#e0393e', x, y + 0.14, z + 0.26);
    },
    trolley(x, z, ry) {
      const g = at(x, z, ry);
      P(g, box(1.1, 0.06, 0.7), '#5d6d7e', 0, 0.24, 0);
      for (const sx of [-0.45, 0.45]) for (const sz of [-0.28, 0.28]) P(g, cyl(0.08, 0.08, 0.05, 10), '#2b2f3a', sx, 0.09, sz, { rx: H });
      P(g, box(0.04, 0.8, 0.6), '#5d6d7e', -0.53, 0.64, 0);
      P(g, cyl(0.025, 0.025, 0.66, 6), '#2b2f3a', -0.56, 1.04, 0, { rx: H });
      B.cashBox(g, -0.24, 0.27, -0.08); B.cashBox(g, 0.26, 0.27, 0.05); B.cashBox(g, 0.0, 0.57, 0.0);
      solid(x, z, 1.2, 0.75, ry);
    },
    cassettes(x, z, ry, w = 2.6) {
      // ATM cash cassettes, filled and sealed, waiting to go out to the machines
      const g = at(x, z, ry), n = Math.floor(w / 0.42);
      for (const s of [-1, 1]) P(g, box(0.05, 1.8, 0.45), '#7d858f', s * (w / 2 - 0.025), 0.9, 0);
      for (let i = 0; i < 4; i++) P(g, box(w, 0.04, 0.45), '#9aa3ad', 0, 0.06 + i * 0.55, 0);
      for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) {
        const cx = -w / 2 + 0.3 + k * (w - 0.6) / (n - 1), y = 0.08 + i * 0.55;
        P(g, box(0.3, 0.34, 0.38), '#4a5563', cx, y + 0.17, 0.02);
        P(g, box(0.2, 0.08, 0.005), NOTE[(i + k) % 5], cx, y + 0.24, 0.213);
      }
      sign(g, LL('ATM 钱箱 · 装好待送', 'ATM Cash Boxes · Ready to Go'), 1.6, 0.24, 0, 1.94, 0.1, { bg: '#2b3a55', fg: '#ffffff' });
      solid(x, z, w, 0.45, ry);
    },
    cage(x, z, ry) {
      // a cage cart of worn-out notes, going back to be swapped for new ones
      const g = at(x, z, ry), r = seeded(9);
      P(g, box(1.0, 0.05, 0.7), '#7d858f', 0, 0.2, 0);
      for (const sx of [-0.4, 0.4]) for (const sz of [-0.28, 0.28]) P(g, cyl(0.07, 0.07, 0.05, 10), '#2b2f3a', sx, 0.08, sz, { rx: H });
      for (const sx of [-0.48, 0.48]) for (const sz of [-0.33, 0.33]) P(g, box(0.04, 0.8, 0.04), '#9aa3ad', sx, 0.6, sz);
      for (const y of [0.6, 1.0]) {
        for (const s of [-1, 1]) { P(g, box(1.0, 0.03, 0.03), '#9aa3ad', 0, y, s * 0.33); P(g, box(0.03, 0.03, 0.7), '#9aa3ad', s * 0.48, y, 0); }
      }
      for (let i = 0; i < 10; i++) P(g, box(0.17, 0.06, 0.08), ['#b8a98a', '#a7b39a', '#b9a3b8'][i % 3], (r() - 0.5) * 0.7, 0.26 + r() * 0.2, (r() - 0.5) * 0.45, { ry: r() * 3 });
      sign(g, LL('破旧钞票 · 送回中央银行换新', 'Worn Notes · Swap at Central Bank'), 1.0, 0.2, 0, 0.8, 0.35, { bg: '#5d6d7e', fg: '#ffffff' });
      solid(x, z, 1.0, 0.7, ry);
    },
    vault(x0, x1, z0, z1, dx, look = {}) {
      // a strongroom you can walk into: thick steel walls and a roof, a round hole in the +z face centred at x = dx,
      // and the huge round door swung open to the -x side. Inside: the safe-deposit boxes along the back, shelves of
      // cash, gold bars and a counting table. The walls and roof fade while you are inside; the staff show only then.
      const t = 0.45, Ht = 2.9, r = 1.28, cy = 1.32, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
      const skin = live(at(0, 0)), ppl = live(at(0, 0)), g = at(0, 0);
      const steelM = soft({ color: '#a9b1ba', metalness: 0.3, roughness: 0.5 }), trimM = soft({ color: '#7d858f', metalness: 0.3, roughness: 0.5 });
      // the front wall: one slab with the round hole cut out
      const sh = new THREE.Shape();
      sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, Ht); sh.lineTo(-W / 2, Ht); sh.closePath();
      const hole = new THREE.Path(); hole.absarc(dx - cx, cy, r, 0, Math.PI * 2, true); sh.holes.push(hole);
      P(skin, new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 24 }), steelM, cx, 0, z1 - t);
      for (const s of [-1, 1]) P(skin, box(t, Ht, D - t), steelM, cx + s * (W / 2 - t / 2), Ht / 2, z0 + (D - t) / 2);
      P(skin, box(W - 2 * t, Ht, t), steelM, cx, Ht / 2, z0 + t / 2);
      P(skin, box(W + 0.1, 0.25, D + 0.1), trimM, cx, Ht + 0.125, cz);
      for (const y of [0.35, 2.55]) for (const s of [-1, 1]) P(skin, box(0.04, 0.1, D), trimM, cx + s * (W / 2 + 0.02), y, cz);
      P(skin, new THREE.TorusGeometry(r + 0.05, 0.1, 8, 40), trimM, dx, cy, z1 + 0.02);
      sign(skin, LL('金 库', 'VAULT'), 1.0, 0.22, dx, Ht + 0.125, z1 + 0.065, { bg: '#2b3a55', fg: '#ffd27a' });
      sign(skin, LL('双人双锁 · 定时开门', 'Two People, Two Keys · Time Lock'), 1.7, 0.3, (dx + r + x1) / 2 + 0.05, 1.7, z1 + 0.012, { bg: '#2b3a55', fg: '#ffffff' });
      K.fades.push({ group: skin, inside: ppl, test: (px, pz) => px > x0 && px < x1 && pz > z0 && pz < z1 + 0.35 });
      // where you cannot walk: the walls, but for the gap through the hole
      const gl = dx - 1.05, gr = dx + 1.05;
      solid(cx, z0 + t / 2, W, t);
      for (const s of [-1, 1]) solid(cx + s * (W / 2 - t / 2), cz, t, D);
      solid((x0 + gl) / 2, z1 - t / 2, gl - x0, t); solid((gr + x1) / 2, z1 - t / 2, x1 - gr, t);

      // what stays: a steel floor, a threshold, the safe-deposit wall, the cash shelves, the gold, the counting table
      P(g, box(W - 2 * t, 0.03, D - 2 * t), '#8a929c', cx, 0.015, cz);
      P(g, box(2.3, 0.05, t + 0.3), '#7d858f', dx, 0.025, z1 - t / 2);
      const bw = W - 2 * t - 0.2, bz = z0 + t + 0.15;
      P(g, box(bw, 2.4, 0.3), '#7d858f', cx, 1.2, bz);
      K.board(cx, 1.25, bz + 0.16, { w: bw - 0.2, h: 2.2, frame: '#6b7079', draw: (c, w, h) => {
        c.fillStyle = '#8a929c'; c.fillRect(0, 0, w, h);
        let y = h * 0.03, n = 101;
        for (const [cols, rh] of [[8, 0.12], [8, 0.12], [10, 0.11], [10, 0.11], [12, 0.1], [12, 0.1], [12, 0.1], [6, 0.18]]) {
          const ch = h * rh, cw = (w - w * 0.02) / cols;
          for (let i = 0; i < cols; i++) {
            const px = w * 0.01 + i * cw;
            c.fillStyle = '#c9ced6'; c.fillRect(px + 2, y + 2, cw - 4, ch - 4);
            c.strokeStyle = '#6b7079'; c.lineWidth = 2; c.strokeRect(px + 2, y + 2, cw - 4, ch - 4);
            c.fillStyle = '#d39a12'; c.fillRect(px + cw * 0.3, y + ch * 0.16, cw * 0.4, ch * 0.24);
            c.fillStyle = '#2b2f3a'; c.font = `700 ${Math.max(6, Math.round(ch * 0.2))}px ${FONT}`; c.textAlign = 'center'; c.fillText(String(n++), px + cw / 2, y + ch * 0.36);
            for (const k of [-1, 1]) { c.beginPath(); c.arc(px + cw / 2 + k * cw * 0.12, y + ch * 0.66, Math.max(2, ch * 0.07), 0, 7); c.fill(); }
          }
          y += ch;
        }
      } });
      sign(g, LL('保管箱', 'Safe Deposit Boxes'), 0.9, 0.22, cx, 2.52, bz + 0.16, { bg: '#2b3a55', fg: '#ffd27a' });
      solid(cx, bz, W - 2 * t, 0.3);
      // shelves of bundled notes along the -x wall, facing into the room
      {
        const sx = x0 + t + 0.28, sl = 3.2, s = at(sx, cz + 0.35, H);
        for (const k of [-1, 1]) P(s, box(0.05, 2.0, 0.5), '#7d858f', k * (sl / 2 - 0.025), 1.0, 0);
        P(s, box(sl, 2.0, 0.03), '#6b7079', 0, 1.0, -0.235);
        for (let i = 0; i < 4; i++) {
          const y = 0.08 + i * 0.6;
          P(s, box(sl, 0.04, 0.5), '#9aa3ad', 0, y, 0);
          if (i < 3) for (let k = 0; k < 8; k++) for (const zz of [-0.1, 0.1]) B.stack(s, -sl / 2 + 0.3 + k * 0.37, y + 0.02, zz, NOTE[(k + i * 2) % 5], 3 + ((k + i) % 4));
        }
        sign(s, LL('现金', 'Cash'), 0.6, 0.2, 0, 1.92, 0.26, { bg: '#2b3a55', fg: '#ffd27a' });
        solid(sx, cz + 0.35, 0.5, sl);
      }
      // gold bars on a pallet by the +x wall
      {
        const gx = x1 - t - 0.65, gz = cz + 0.75, p = at(gx, gz);
        P(p, box(1.0, 0.12, 0.7), '#7d858f', 0, 0.06, 0);
        for (let L = 0; L < 3; L++) for (let i = 0; i < 4 - L; i++) for (const j of [-1, 1]) P(p, box(0.22, 0.07, 0.11), goldM, (i - (3 - L) / 2) * 0.24, 0.155 + L * 0.072, j * 0.065);
        sign(p, LL('金条', 'Gold'), 0.4, 0.14, 0, 0.06, 0.355, { bg: '#2b3a55', fg: '#ffd27a' });
        solid(gx, gz, 1.0, 0.7);
      }
      // the counting table in the back corner, someone counting at it
      {
        const tx = x1 - t - 0.6, tz = bz + 0.6;
        K.table(tx, tz, { w: 0.9, d: 0.7, h: 0.8, color: '#c9ced6', leg: '#7d858f', items: (tg, h) => { B.counting(tg, -0.1, h, -0.05); B.stack(tg, 0.3, h, -0.1, NOTE[1], 4); B.stack(tg, 0.3, h, 0.1, NOTE[3], 2); } });
        K.chairIn(at(tx, tz + 0.72), 0, 0, Math.PI, '#3b4a5f'); round(tx, tz + 0.72, 0.3);
        const p = new THREE.Group(); p.position.set(tx, 0, tz + 0.72); p.rotation.y = Math.PI; ppl.add(p);
        if (look.sit) seatPerson(p, 0, 0, look.sit, { arms: -1.0, nod: 0.35 }, 0.52);
      }
      // the keeper checks the shelves against her list
      if (look.stand) {
        const { ch } = figure(look.stand), kx = x0 + t + 1.45, kz = cz + 0.6;
        ch.stand({ arms: -0.5, nod: 0.25 }); noShadow(ch.root); ch.root.position.set(kx, 0, kz); ch.root.rotation.y = -H; ppl.add(ch.root);
        round(kx, kz, 0.3);
      }

      // the door, swung open on its hinge at the -x side of the hole: the wheel outside, the time lock inside
      const hx = dx - r - 0.02, dg = at(hx, z1, -1.75);
      P(dg, cyl(r - 0.03, r - 0.03, 0.5, 40), '#b9c0c8', r, cy, -0.2, { rx: H });
      P(dg, cyl(r - 0.22, r - 0.22, 0.06, 40), '#cfd5db', r, cy, 0.07, { rx: H });
      P(dg, new THREE.TorusGeometry(0.78, 0.04, 6, 32), '#8a9099', r, cy, 0.1);
      P(dg, cyl(0.12, 0.12, 0.24, 14), '#7d858f', r, cy, 0.2, { rx: H });
      for (let i = 0; i < 3; i++) P(dg, box(0.06, 0.98, 0.06), '#8a9099', r, cy, 0.3, { rz: i * Math.PI / 3 });
      P(dg, new THREE.TorusGeometry(0.49, 0.035, 6, 28), '#8a9099', r, cy, 0.3);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        if (Math.cos(a) < -0.8) continue;
        P(dg, cyl(0.07, 0.07, 0.34, 10), '#d9dee3', r + Math.cos(a) * (r + 0.1), cy + Math.sin(a) * (r + 0.1), -0.2, { rz: a - H });
      }
      P(dg, cyl(0.13, 0.13, 2.3, 12), '#7d858f', -0.02, cy, 0.14);
      for (const y of [cy - 0.8, cy + 0.8]) P(dg, box(0.62, 0.18, 0.16), '#8a9099', 0.3, y, 0.14);
      P(dg, box(1.0, 0.62, 0.1), '#d9dee3', r, cy + 0.15, -0.5);
      const tl = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.54), drawMat(240, 140, (c, w, h) => {
        c.fillStyle = '#2b3a55'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 3; i++) {
          const ox = w * (0.2 + i * 0.3), oy = h * 0.38, rr = h * 0.22;
          c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ox, oy, rr, 0, 7); c.fill();
          c.strokeStyle = '#2b2f3a'; c.lineWidth = 3; c.beginPath();
          c.moveTo(ox, oy); c.lineTo(ox, oy + rr * 0.8); c.moveTo(ox, oy); c.lineTo(ox - rr * 0.48, oy + rr * 0.13); c.stroke();
        }
        c.fillStyle = '#ffd27a'; c.font = `900 ${Math.round(h * 0.15)}px ${FONT}`; c.textAlign = 'center'; c.fillText(LL('定时锁 · 早上 8:30 才能打开', 'Time lock · opens 8:30 am'), w / 2, h * 0.88, w - 8);
      }));
      tl.rotation.y = Math.PI; tl.position.set(r, cy + 0.15, -0.556); dg.add(tl);
      // the open door, seen from above, runs from the hinge out toward +z
      const ux = Math.cos(-1.75), uz = -Math.sin(-1.75);
      for (const k of [0.45, 1.3, 2.15]) round(hx + ux * k - 0.03, z1 + uz * k, 0.42);
      return { skin, ppl, g };
    },
  };
  return B;
}

// the hotel: a guest's stay from the front door to check-out
function hotelBits(K) {
  const { at, P, solid, round } = K, Bk = bankBits(K);
  // shared materials, so the repeated brass, cloth and lights bake into one mesh each
  const brassM = soft({ color: '#d9b46a', metalness: 0.55, roughness: 0.3 });
  const clothM = soft({ color: '#ffffff', roughness: 0.9 });
  const steelM = soft({ color: '#d9dee3', metalness: 0.6, roughness: 0.25 });
  const waterM = soft({ color: '#3fb0d0', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.82 });
  const washM = soft({ color: '#9fd8ff', transparent: true, opacity: 0.75, roughness: 0.1 });
  const dryM = soft({ color: '#f4e8d0', transparent: true, opacity: 0.75, roughness: 0.1 });
  const okM = glowMat('#5fd38d', 0.9), warmM = glowMat('#ffb35c', 0.9);
  const HB = {
    text: Bk.text, poster: Bk.poster, worker: Bk.worker, stander: Bk.stander, seat: Bk.seat, kiosk: Bk.kiosk, brassM, clothM, waterM,
    standOn(x, z, ry, look, pose = {}, y = 0) {
      // someone standing on a raised floor (a stage), no collider of their own
      const { ch } = figure(look), g = at(x, z, ry, y);
      ch.stand(pose); noShadow(ch.root); g.add(ch.root);
      return g;
    },
    suitcase(g, x, y, z, c, ry = 0, s = 1) {
      // a hard-shell case standing on its wheels, handle up
      const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); g.add(m);
      P(m, box(0.44, 0.6, 0.26), c, 0, 0.36, 0);
      P(m, box(0.45, 0.03, 0.27), shade(c, 0.8), 0, 0.36, 0);
      for (const sx of [-0.1, 0.1]) P(m, box(0.025, 0.22, 0.025), '#5b5f6b', sx, 0.77, -0.08);
      P(m, box(0.24, 0.03, 0.04), '#3b3f4a', 0, 0.88, -0.08);
      for (const sx of [-0.16, 0.16]) for (const sz of [-0.09, 0.09]) P(m, cyl(0.035, 0.035, 0.03, 8), '#2b2f3a', sx, 0.035, sz, { rz: H });
      return m;
    },
    bags(x, z, ry, list) {
      // a few cases left on the floor beside their owners
      const g = at(x, z, ry);
      list.forEach(([dx, c, s = 1]) => HB.suitcase(g, dx, 0, 0, c, 0, s));
      round(x, z, 0.35);
      return g;
    },
    trolley(x, z, ry = 0) {
      // the bellhop's brass luggage cart: a carpeted deck, two uprights, a rail on top, cases and a bag on board
      const g = at(x, z, ry);
      P(g, box(1.3, 0.08, 0.7), '#8a2e3e', 0, 0.3, 0);
      P(g, box(1.34, 0.04, 0.74), brassM, 0, 0.25, 0);
      for (const s of [-1, 1]) {
        P(g, cyl(0.03, 0.03, 1.6, 8), brassM, s * 0.6, 1.1, 0);
        for (const sz of [-0.28, 0.28]) P(g, cyl(0.07, 0.07, 0.05, 10), '#2b2f3a', s * 0.5, 0.07, sz, { rz: H });
      }
      P(g, cyl(0.03, 0.03, 1.24, 8), brassM, 0, 1.9, 0, { rz: H });
      HB.suitcase(g, -0.3, 0.32, 0, '#e8694f', 0, 0.9);
      HB.suitcase(g, 0.26, 0.32, 0.04, '#2a9d8f', 0.2, 0.75);
      P(g, box(0.46, 0.2, 0.3), '#7a5a3c', 0.24, 0.92, 0.04);
      solid(x, z, 1.3, 0.7, ry);
      return g;
    },
    hkCart(x, z, ry = 0) {
      // the housekeeping cart: clean towels and sheets on the shelves, a caddy of shampoo on top, a linen bag and a bin bag
      const g = at(x, z, ry);
      for (const y of [0.12, 0.5, 0.9]) P(g, box(1.2, 0.04, 0.5), '#c9ced6', 0, y, 0);
      for (const sx of [-0.58, 0.58]) for (const sz of [-0.23, 0.23]) P(g, box(0.04, 1.0, 0.04), '#9aa3ad', sx, 0.55, sz);
      for (let i = 0; i < 3; i++) {
        P(g, box(0.32, 0.12, 0.4), clothM, -0.38 + i * 0.38, 0.2, 0);
        P(g, box(0.32, 0.16, 0.4), i % 2 ? '#f4f1ea' : clothM, -0.38 + i * 0.38, 0.6, 0);
      }
      P(g, box(0.36, 0.18, 0.3), '#2a9d8f', -0.25, 1.01, 0);
      ['#ffffff', '#f2b632', '#9fd3e6'].forEach((c, i) => P(g, cyl(0.04, 0.04, 0.14, 8), c, 0.12 + i * 0.12, 0.99, 0));
      P(g, cyl(0.22, 0.2, 0.75, 12), '#3559b8', 0.82, 0.45, 0);
      P(g, cyl(0.2, 0.18, 0.6, 12), '#2b2f3a', -0.8, 0.38, 0);
      for (const sx of [-0.5, 0.5]) for (const sz of [-0.2, 0.2]) P(g, cyl(0.05, 0.05, 0.04, 8), '#2b2f3a', sx, 0.05, sz, { rz: H });
      solid(x, z, 2.1, 0.55, ry);
      return g;
    },
    serviceCart(x, z, ry = 0) {
      // room service: a white cloth, a silver dome over the food, a jug of juice and a little vase
      const g = at(x, z, ry);
      P(g, box(1.1, 0.04, 0.7), clothM, 0, 0.8, 0);
      P(g, box(1.12, 0.28, 0.72), clothM, 0, 0.66, 0);
      for (const sx of [-0.48, 0.48]) for (const sz of [-0.28, 0.28]) {
        P(g, cyl(0.02, 0.02, 0.5, 6), '#b9c0c8', sx, 0.27, sz);
        P(g, cyl(0.05, 0.05, 0.04, 8), '#2b2f3a', sx, 0.04, sz, { rz: H });
      }
      P(g, new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), steelM, -0.2, 0.82, 0);
      P(g, sph(0.03, 8, 6), steelM, -0.2, 1.04, 0);
      P(g, cyl(0.06, 0.07, 0.2, 10), '#f2b632', 0.22, 0.92, -0.12);
      P(g, cyl(0.03, 0.03, 0.14, 8), '#ffffff', 0.36, 0.89, 0.15);
      P(g, sph(0.05, 8, 6), '#e85d75', 0.36, 0.99, 0.15);
      solid(x, z, 1.1, 0.7, ry);
      return g;
    },
    washer(x, z, dryer = false) {
      // a big front-loading washer (or a dryer): a round glass door, a little lit panel
      const g = at(x, z);
      P(g, box(1.3, 1.5, 1.0), dryer ? '#dfe3e8' : '#e9eef0', 0, 0.75, 0);
      P(g, box(1.3, 0.22, 0.06), '#3b4a5f', 0, 1.36, 0.5);
      P(g, box(0.3, 0.08, 0.02), dryer ? warmM : okM, 0.32, 1.36, 0.535);
      P(g, new THREE.TorusGeometry(0.36, 0.06, 8, 24), '#9aa3ad', 0, 0.72, 0.52);
      P(g, cyl(0.34, 0.34, 0.04, 24), dryer ? dryM : washM, 0, 0.72, 0.51, { rx: H });
      solid(x, z, 1.3, 1.0);
      return g;
    },
    ironer(x, z) {
      // the flatwork ironer: damp sheets go in over the front table, round the hot rollers, and come out flat at the back
      const g = at(x, z);
      P(g, box(3.4, 0.8, 1.0), '#b9c0c8', 0, 0.4, 0);
      for (const s of [-1, 1]) P(g, cyl(0.22, 0.22, 3.2, 16), steelM, 0, 0.98, s * 0.22, { rz: H });
      P(g, box(3.4, 0.26, 0.6), '#9aa3ad', 0, 1.3, -0.15);
      for (const s of [-1, 1]) P(g, box(3.2, 0.04, 0.5), '#9aa3ad', 0, 0.82, s * 0.72);
      P(g, box(3.0, 0.02, 0.6), clothM, 0, 0.86, 0.75);
      for (let i = 0; i < 3; i++) P(g, box(0.7, 0.05 + i * 0.02, 0.4), clothM, -1.0 + i * 1.0, 0.87 + i * 0.01, -0.72);
      sign(g, LL('小心烫 · 手不要靠近', 'Hot! · Keep Hands Away'), 1.5, 0.22, 0, 0.55, 0.505, { bg: '#e8694f', fg: '#ffffff' });
      solid(x, z, 3.4, 2.0);
      return g;
    },
    linenCart(x, z, ry = 0, c = '#ffffff') {
      // a canvas cart of sheets on its way to (or from) the machines
      const g = at(x, z, ry);
      P(g, box(0.9, 0.7, 0.6), '#c9ced6', 0, 0.45, 0);
      for (let i = 0; i < 4; i++) P(g, sph(0.22, 10, 8), i % 2 ? c : '#f4f1ea', -0.2 + (i % 2) * 0.4, 0.8, -0.12 + (i >> 1) * 0.24, { s: [1, 0.55, 1] });
      for (const sx of [-0.38, 0.38]) for (const sz of [-0.24, 0.24]) P(g, cyl(0.05, 0.05, 0.04, 8), '#2b2f3a', sx, 0.05, sz, { rz: H });
      solid(x, z, 0.9, 0.6, ry);
      return g;
    },
    lounger(x, z, ry = 0, look = null) {
      // a pool lounger with a towel; with someone stretched out on it the back lies flat
      const g = at(x, z, ry);
      P(g, box(0.7, 0.1, 1.8), '#ffffff', 0, 0.32, 0);
      for (const sx of [-0.3, 0.3]) for (const sz of [-0.8, 0.8]) P(g, box(0.05, 0.3, 0.05), '#d9dee3', sx, 0.15, sz);
      P(g, box(0.6, 0.03, 1.5), '#2a9d8f', 0, 0.385, 0.08);
      if (look) {
        const { ch, s } = figure(look);
        ch.lie({}); ch.root.position.set(0, 0.41 + 0.1 * s, -0.53 + 1.47 * s);
        noShadow(ch.root); g.add(ch.root);
        P(g, box(0.5, 0.1, 0.3), '#ffffff', 0, 0.44, -0.7);
      } else P(g, box(0.7, 0.08, 0.7), '#ffffff', 0, 0.55, -0.72, { rx: 0.6 });
      solid(x, z, 0.7, 1.8, ry);
      return g;
    },
    parasol(x, z, c = '#f2b632') {
      const g = at(x, z);
      P(g, cyl(0.03, 0.03, 2.3, 6), '#ffffff', 0, 1.15, 0);
      P(g, new THREE.ConeGeometry(1.0, 0.4, 10, 1, true), soft({ color: c, side: THREE.DoubleSide }), 0, 2.2, 0);
      round(x, z, 0.15);
    },
    guardChair(x, z, ry = 0) {
      // the lifeguard's high chair, a ring buoy hung on its side
      const g = at(x, z, ry);
      for (const sx of [-0.35, 0.35]) for (const sz of [-0.3, 0.3]) P(g, box(0.06, 1.8, 0.06), '#ffffff', sx, 0.9, sz);
      for (const y of [0.5, 1.0, 1.4]) P(g, box(0.7, 0.05, 0.05), '#ffffff', 0, y, 0.3);
      P(g, box(0.8, 0.08, 0.7), '#e2483d', 0, 1.8, 0);
      P(g, box(0.8, 0.5, 0.06), '#e2483d', 0, 2.1, -0.32);
      P(g, new THREE.TorusGeometry(0.22, 0.07, 8, 18), '#ff7a2d', 0.42, 1.2, 0, { ry: H });
      solid(x, z, 0.9, 0.8, ry);
      return g;
    },
    tree(x, z, s = 1) {
      // a tall tree in a round planter, like the big trees growing in the lobby
      const g = at(x, z);
      P(g, cyl(0.95 * s, 1.05 * s, 0.6, 24), '#d9cfc0', 0, 0.3, 0);
      P(g, cyl(0.88 * s, 0.88 * s, 0.05, 24), '#5a4632', 0, 0.6, 0);
      P(g, cyl(0.1 * s, 0.14 * s, 2.4 * s, 8), '#7a5a3c', 0, 0.6 + 1.2 * s, 0);
      for (let i = 0; i < 6; i++) { const a = i * 1.05; P(g, sph(0.6 * s, 12, 8), i % 2 ? '#4f8f3a' : '#5a9a40', Math.cos(a) * 0.5 * s, (2.6 + (i % 3) * 0.25) * s, Math.sin(a) * 0.5 * s); }
      round(x, z, 1.05 * s);
    },
    lift(x, z, ry, floor) {
      // a pair of lift doors on a wall, the floor number lit above
      K.board(x, 1.2, z, { ry, w: 1.5, h: 2.3, draw: (c, w, h) => {
        c.fillStyle = '#b9c0c8'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#9aa3ad'; c.fillRect(w / 2 - 2, h * 0.06, 4, h * 0.94);
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(w * 0.12, h * 0.06, w * 0.06, h * 0.94); c.fillRect(w * 0.62, h * 0.06, w * 0.06, h * 0.94);
        c.fillStyle = '#2b2f3a'; c.fillRect(w * 0.3, 0, w * 0.4, h * 0.06);
      } });
      K.board(x, 2.55, z, { ry, w: 0.6, h: 0.26, text: floor, bg: '#2b2f3a', fg: '#ffb35c' });
    },
    suite(x0, x1, z0, z1, dx, inside) {
      // guest room 1806, which you can walk into. Walls and a ceiling hide it until you step through the door; then they
      // fade and show what the housekeeper still has to put right before the guests come back (an unmade bed, a towel on
      // the floor, rubbish on the desk, a full bin, a torn curtain), and her colleague vacuuming.
      const t = 0.22, Ht = 2.7, W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const skin = live(at(0, 0)), ppl = live(at(0, 0)), g = at(0, 0);
      // the skin's own materials (it fades by itself, so it must not share any)
      const wallM = soft({ color: '#efe6da', roughness: 0.85 }), trimM = soft({ color: '#8a6a4a', roughness: 0.7 }), ceilM = soft({ color: '#d9cfc0', roughness: 0.9 });
      const gl = dx - 0.9, gr = dx + 0.9;
      P(skin, box(gl - x0, Ht, t), wallM, (x0 + gl) / 2, Ht / 2, z1 - t / 2);
      P(skin, box(x1 - gr, Ht, t), wallM, (gr + x1) / 2, Ht / 2, z1 - t / 2);
      P(skin, box(gr - gl, Ht - 2.2, t), wallM, dx, 2.2 + (Ht - 2.2) / 2, z1 - t / 2);
      for (const s of [-1, 1]) P(skin, box(t, Ht, D - t), wallM, cx + s * (W / 2 - t / 2), Ht / 2, z0 + (D - t) / 2);
      P(skin, box(W - 2 * t, Ht, t), wallM, cx, Ht / 2, z0 + t / 2);
      P(skin, box(W + 0.1, 0.12, D + 0.1), ceilM, cx, Ht + 0.06, cz);
      for (const x of [gl, gr]) P(skin, box(0.08, 2.2, t + 0.04), trimM, x, 1.1, z1 - t / 2);
      P(skin, box(gr - gl + 0.08, 0.08, t + 0.04), trimM, dx, 2.2, z1 - t / 2);
      sign(skin, '1806', 0.56, 0.22, gl - 0.45, 1.65, z1 + 0.005, { bg: '#8a6a4a', fg: '#ffffff' });
      sign(skin, LL('请即打扫', 'Please Clean'), 0.56, 0.2, gl - 0.45, 1.3, z1 + 0.005, { bg: '#2a9d8f', fg: '#ffffff' });
      K.fades.push({ group: skin, inside: ppl, test: (px, pz) => px > x0 && px < x1 && pz > z0 && pz < z1 + 0.35 });
      solid(cx, z0 + t / 2, W, t);
      for (const s of [-1, 1]) solid(cx + s * (W / 2 - t / 2), cz, t, D);
      solid((x0 + gl) / 2, z1 - t / 2, gl - x0, t); solid((gr + x1) / 2, z1 - t / 2, x1 - gr, t);

      // carpet, and a window on the outer wall looking over the bay
      const fl = P(g, box(W - 2 * t, 0.02, D - 2 * t), '#b7a6c6', cx, 0.012, cz); fl.castShadow = false;
      const wx = x0 + t + 0.02;
      K.board(wx, 1.45, cz - 0.3, { ry: H, w: 3.0, h: 1.6, frame: '#ffffff', draw: (c, w, h) => {
        const gr2 = c.createLinearGradient(0, 0, 0, h); gr2.addColorStop(0, '#8fc9ea'); gr2.addColorStop(0.62, '#f6dcb0'); gr2.addColorStop(0.63, '#3d8fb5'); gr2.addColorStop(1, '#2a6f93');
        c.fillStyle = gr2; c.fillRect(0, 0, w, h);
        c.fillStyle = '#5f7a8c'; for (let i = 0; i < 12; i++) { const bh = h * (0.12 + (i * 53 % 40) / 100); c.fillRect(i * w / 12 + 2, h * 0.63 - bh, w / 12 - 6, bh); }
        c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(w / 2 - 2, 0, 4, h); c.fillRect(0, h * 0.3, w, 3);
      } });
      // curtains either side; the one on the left has a tear hanging loose
      for (const s of [-1, 1]) P(g, box(0.06, 2.2, 0.7), '#c98fa0', wx + 0.05, 1.2, cz - 0.3 + s * 1.9);
      P(g, box(0.05, 0.5, 0.32), '#b77a8c', wx + 0.14, 0.7, cz - 0.3 - 1.85, { rx: 0.55 });
      // the bed against the back wall, sheets thrown back, a pillow on the floor; bedside lamps
      const bx = x0 + t + 2.0, bz = z0 + t + 1.1;
      K.bed(bx, bz, { throw: '#3559b8' });
      P(g, box(1.5, 0.12, 0.9), '#ffffff', bx + 0.15, 0.68, bz + 0.25, { ry: 0.35, rz: 0.08 });
      P(g, box(0.6, 0.16, 0.36), '#fbfaf6', bx + 1.35, 0.08, bz + 0.6, { ry: 0.7 });
      for (const s of [-1, 1]) {
        const ns = at(bx + s * 1.45, z0 + t + 0.35);
        P(ns, box(0.5, 0.55, 0.45), '#8a6a4a', 0, 0.28, 0);
        P(ns, cyl(0.08, 0.11, 0.3, 10), '#efe7d6', 0, 0.7, 0);
        P(ns, new THREE.ConeGeometry(0.2, 0.22, 12, 1, true), soft({ color: '#fbe7b2', emissive: '#fbe7b2', emissiveIntensity: 0.4, side: THREE.DoubleSide }), 0, 0.95, 0);
        solid(bx + s * 1.45, z0 + t + 0.35, 0.5, 0.45);
      }
      // a towel dropped on the carpet
      const tw = P(g, box(0.7, 0.03, 0.42), '#ffffff', bx + 0.3, 0.03, bz + 1.75, { ry: 0.5 }); tw.castShadow = false;
      // the desk on the inner wall, rubbish all over it, the bin beside it overflowing
      const dxw = x1 - t - 0.42;
      K.desk(dxw, cz + 0.4, { ry: -H, w: 1.5, d: 0.6, pc: false, color: '#8a6a4a', chair: '#b7a6c6', items: d => {
        for (const [px, pz] of [[-0.4, 0.05], [-0.15, -0.12], [0.3, 0.1]]) P(d, sph(0.07, 8, 6), '#f4f1ea', px, 0.86, pz);
        P(d, cyl(0.05, 0.04, 0.16, 10), '#e8694f', 0.5, 0.87, -0.1);
        P(d, box(0.28, 0.02, 0.2), '#c9a66b', 0.1, 0.8, 0.12, { ry: 0.4 });
      } });
      const bin = at(dxw - 0.1, cz - 0.75);
      P(bin, cyl(0.2, 0.17, 0.45, 12), '#5d6d7e', 0, 0.23, 0);
      for (let i = 0; i < 5; i++) P(bin, sph(0.08, 8, 6), '#f4f1ea', Math.cos(i * 1.3) * 0.1, 0.48 + (i % 3) * 0.07, Math.sin(i * 1.3) * 0.1);
      P(bin, sph(0.08, 8, 6), '#f4f1ea', -0.35, 0.08, 0.2);
      round(dxw - 0.1, cz - 0.75, 0.25);
      // a small sofa by the window, a luggage rack with an open case
      K.sofa(x0 + t + 0.6, z1 - t - 1.0, { ry: H, w: 1.3, color: '#d9b46a' });
      const rk = at(x1 - t - 0.5, z1 - t - 0.75, -H);
      P(rk, box(0.9, 0.05, 0.5), '#8a6a4a', 0, 0.45, 0);
      for (const sx of [-0.4, 0.4]) P(rk, box(0.04, 0.45, 0.5), '#8a6a4a', sx, 0.22, 0);
      P(rk, box(0.8, 0.18, 0.46), '#2a9d8f', 0, 0.57, 0);
      P(rk, box(0.8, 0.46, 0.04), '#2a9d8f', 0, 0.85, -0.25, { rx: -0.3 });
      solid(x1 - t - 0.5, z1 - t - 0.75, 0.5, 0.9);
      // the vacuum cleaner, and her colleague using it (shown only once you are inside)
      const vx = cx + 0.9, vz = cz + 0.9, vc = at(vx + 0.5, vz + 0.3);
      P(vc, cyl(0.16, 0.18, 0.3, 12), '#e2483d', 0, 0.17, 0);
      P(vc, cyl(0.02, 0.02, 1.0, 6), '#9aa3ad', -0.32, 0.48, -0.18, { rz: 0.6 });
      P(vc, box(0.3, 0.05, 0.12), '#3b3f4a', -0.58, 0.03, -0.18);
      round(vx + 0.5, vz + 0.3, 0.2);
      if (inside) {
        const { ch } = figure(inside);
        ch.stand({ arms: -0.6, nod: 0.3 }); noShadow(ch.root); ch.root.position.set(vx, 0, vz); ch.root.rotation.y = -0.6; ppl.add(ch.root);
        round(vx, vz, 0.3);
      }
      return { skin, ppl, g };
    },
  };
  return HB;
}

// the arts centre: an artwork's journey from the truck to the gallery wall, and a show getting ready backstage
function artBits(K) {
  const { at, P, solid, round } = K, HB = hotelBits(K);
  // shared materials, so the repeated bulbs, lights and frames bake into one mesh each
  const bulbM = glowMat('#fff1c4', 1.0), lensM = glowMat('#fff6d8', 1.1), meshM = soft({ color: '#b9c0c8', roughness: 0.7 });
  const mirrorM = soft({ color: '#dff3ff', roughness: 0.1, metalness: 0.4 });
  const woodC = '#c9a66b';
  const A = {
    text: HB.text, poster: HB.poster, worker: HB.worker, stander: HB.stander, seat: HB.seat, standOn: HB.standOn, brassM: HB.brassM,
    artTruck(xr, zc) {
      // the art shuttle backed up to the loading bay: padded walls, crates strapped to rails, the air kept steady all the way
      const L = 4.4, fl = 0.8;
      return boxVan(K, xr, zc, {
        L, fl, body: '#f4f1ea', band: '#a04fc9', stripe: '#f2b632', label: LL('艺术品运输', 'Art Transport'), lining: '#7d8796', floor: '#5d6670',
        roof: (skin, { top }) => {
          // the climate unit on the front of the box, above the cab
          const um = soft({ color: '#d9dde2' }), gm = soft({ color: '#6b7079' });
          P(skin, box(0.42, 0.6, 1.8), um, L + 0.21, top - 0.32, 0);
          for (let i = 0; i < 4; i++) P(skin, box(0.02, 0.06, 1.5), gm, L + 0.43, top - 0.5 + i * 0.12, 0);
        },
        inside: (g, { hw, X, Z }) => {
          // quilted blankets on the walls, a tie-down rail on each side
          for (const s of [-1, 1]) {
            for (let i = 0; i < 5; i++) P(g, box(0.78, 1.0, 0.03), i % 2 ? '#6b7584' : '#848e9c', 0.5 + i * 0.82, fl + 0.6, s * (hw - 0.14));
            P(g, box(L - 0.4, 0.05, 0.05), '#b9c0c8', L / 2, fl + 1.35, s * (hw - 0.17));
          }
          // a tall flat crate for a big painting on one side, two smaller crates on the other, each held by yellow straps
          const crate = (x, z, w, h, d, label) => {
            P(g, box(w, h, d), woodC, x, fl + h / 2, z);
            for (const sx of [-w / 2 + 0.25, w / 2 - 0.25]) P(g, box(0.06, h + 0.02, d + 0.02), '#f2b632', x + sx, fl + h / 2, z);
            if (label) sign(g, label, Math.min(0.9, w - 0.6), 0.22, x, fl + h * 0.62, z + Math.sign(-z) * (d / 2 + 0.012), { ry: z > 0 ? Math.PI : 0, bg: '#efe2c4', fg: '#7a4a2a' });
            solid(X + x, Z + z, w, d);
          };
          crate(1.8, -(hw - 0.33), 2.4, 1.8, 0.3, LL('此面向上 ↑', 'This Way Up ↑'));
          crate(0.9, hw - 0.48, 0.9, 0.9, 0.6, LL('小心轻放', 'Fragile'));
          crate(2.5, hw - 0.43, 0.7, 1.2, 0.5, '');
          // the climate display on the front wall: the air in here stays the same from door to door
          K.board(X + L - 0.12, fl + 1.95, Z, { ry: -H, w: 0.9, h: 0.5, glow: 0.5, draw: (x, w, h) => {
            x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h); x.textAlign = 'center';
            x.fillStyle = '#ffffff'; x.font = `700 ${h * 0.2}px ${FONT}`; x.fillText(LL('恒温恒湿', 'Climate Control'), w / 2, h * 0.27, w * 0.94);
            x.fillStyle = '#5fd38d'; x.font = `900 ${h * 0.36}px ${FONT}`; x.fillText('21°C · 55%', w / 2, h * 0.76);
          } });
        },
      });
    },
    crate(x, z, w, h, d, ry = 0, label = '') {
      // a plywood crate with battens and a stencilled arrow
      const g = at(x, z, ry);
      P(g, box(w, h, d), woodC, 0, h / 2, 0);
      for (const y of [0.08, h - 0.08]) P(g, box(w + 0.03, 0.1, d + 0.03), '#a8844f', 0, y, 0);
      for (const sx of [-w / 2 + 0.06, w / 2 - 0.06]) P(g, box(0.1, h, d + 0.03), '#a8844f', sx, h / 2, 0);
      if (label) sign(g, label, Math.min(1.2, w - 0.3), 0.24, 0, h * 0.6, d / 2 + 0.02, { bg: '#efe2c4', fg: '#7a4a2a' });
      solid(x, z, w, d, ry);
      return g;
    },
    rack(x, z, len, arts) {
      // a sliding painting rack in the store: a steel mesh screen hung from a rail, paintings on both faces
      const g = at(x, z);
      P(g, box(len + 0.2, 0.08, 0.12), '#6b7079', 0, 2.8, 0);
      for (const s of [-1, 1]) P(g, box(0.07, 2.8, 0.07), '#6b7079', s * (len / 2 + 0.05), 1.4, 0);
      P(g, box(len, 2.4, 0.02), meshM, 0, 1.4, 0);
      for (let i = 0; i < 6; i++) P(g, box(len, 0.025, 0.04), '#9aa3ad', 0, 0.3 + i * 0.44, 0);
      for (const [art, px, py, w, h, side] of arts) K.painting(x + px, py, z + side * 0.06, { ry: side > 0 ? 0 : Math.PI, art, w, h, label: false });
      solid(x, z, len + 0.2, 0.36);
      return g;
    },
    easel(x, z, ry, w, h, draw) {
      // a wooden easel holding a canvas (an art name or a drawing)
      const g = at(x, z, ry);
      for (const s of [-1, 1]) P(g, box(0.05, 1.9, 0.05), '#a87d55', s * (w / 2 - 0.05), 0.95, 0, { rz: -s * 0.08 });
      P(g, box(0.05, 1.8, 0.05), '#a87d55', 0, 0.85, -0.38, { rx: 0.25 });
      P(g, box(w + 0.12, 0.05, 0.14), '#a87d55', 0, 0.6, 0.05);
      K.board(x + Math.sin(ry) * 0.04, 0.63 + h / 2, z + Math.cos(ry) * 0.04, { ry, w, h, draw: typeof draw === 'string' ? (c, cw, ch) => ART[draw](c, cw, ch) : draw, frame: '#7a5a3c' });
      round(x, z, 0.45);
      return g;
    },
    plinth(x, z, kind, rope = true) {
      // a white plinth with a sculpture on it, a rope in front and a "please don't touch" plate
      const g = at(x, z);
      P(g, box(0.9, 1.0, 0.9), '#fbfaf6', 0, 0.5, 0);
      if (kind === 'knot') P(g, new THREE.TorusKnotGeometry(0.26, 0.08, 64, 8), '#b8a982', 0, 1.42, 0);
      else if (kind === 'egg') P(g, sph(0.34, 16, 12), '#2a8c84', 0, 1.38, 0, { s: [1, 1.3, 0.8] });
      else ['#e8694f', '#f2b632', '#4d8ff0'].forEach((c, i) => P(g, box(0.5 - i * 0.1, 0.24, 0.5 - i * 0.1), c, 0, 1.12 + i * 0.24, 0, { ry: i * 0.4 }));
      sign(g, LL('请勿触摸', 'Do Not Touch'), 0.6, 0.16, 0, 0.78, 0.455, { bg: '#fbfaf6', fg: '#a3263a' });
      solid(x, z, 0.9, 0.9);
      if (rope) K.posts(x - 0.9, z + 0.95, x + 0.9, z + 0.95, '#a3263a');
      return g;
    },
    ladder(x, z, ry = 0) {
      const g = at(x, z, ry);
      for (const s of [-1, 1]) P(g, box(0.06, 2.4, 0.06), '#c9ced6', s * 0.25, 1.2, 0, { rx: -0.15 });
      for (let i = 0; i < 6; i++) P(g, box(0.5, 0.04, 0.05), '#c9ced6', 0, 0.3 + i * 0.36, 0.05 - i * 0.055);
      round(x, z, 0.35);
      return g;
    },
    vanity(x, z, ry, look) {
      // a dressing-room table, its mirror ringed with bulbs, a performer in the chair getting made up
      const g = at(x, z, ry);
      P(g, box(1.4, 0.06, 0.55), '#f4f1ea', 0, 0.76, 0);
      for (const s of [-1, 1]) P(g, box(0.05, 0.74, 0.5), '#c9ced6', s * 0.66, 0.37, 0);
      P(g, box(1.0, 0.86, 0.04), '#2b2f3a', 0, 1.47, -0.25);
      P(g, box(0.9, 0.76, 0.01), mirrorM, 0, 1.47, -0.225);
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) P(g, sph(0.04, 8, 6), bulbM, s * 0.53, 1.12 + i * 0.18, -0.21);
      for (let i = 0; i < 6; i++) P(g, sph(0.04, 8, 6), bulbM, -0.4 + i * 0.16, 1.92, -0.21);
      ['#e85d75', '#f2b632', '#4d8ff0', '#ffffff'].forEach((c, i) => P(g, cyl(0.04, 0.04, 0.07, 8), c, -0.45 + i * 0.12, 0.825, 0.08));
      P(g, box(0.02, 0.02, 0.16), '#2b2f3a', 0.35, 0.8, 0.1);
      solid(x, z, 1.4, 0.55, ry);
      const c = K.chairIn(g, 0, 0.62, Math.PI, '#5a3b3b');
      if (look) seatPerson(c, 0, 0, look, { arms: -0.3, nod: -0.05 }, 0.52);
      round(x + Math.sin(ry) * 0.62, z + Math.cos(ry) * 0.62, 0.3);
      return g;
    },
    costumes(x, z, w, cols) {
      // a rolling rail of costumes, each on its hanger
      const g = at(x, z);
      for (const s of [-1, 1]) { P(g, box(0.05, 1.75, 0.05), '#9aa3ad', s * w / 2, 0.88, 0); P(g, box(0.06, 0.05, 0.6), '#9aa3ad', s * w / 2, 0.06, 0); }
      P(g, cyl(0.02, 0.02, w, 6), '#9aa3ad', 0, 1.72, 0, { rz: H });
      cols.forEach((c, i) => {
        const px = -w / 2 + 0.22 + i * (w - 0.44) / Math.max(1, cols.length - 1);
        P(g, box(0.05, 0.05, 0.4), '#3b3f4a', px, 1.64, 0);
        P(g, box(0.09, 0.7, 0.46), c, px, 1.26, 0);
        P(g, box(0.09, 0.45, 0.58), shade(c, 0.88), px, 0.7, 0);
      });
      solid(x, z, w + 0.1, 0.62);
      return g;
    },
    lightBar(x, y, z, len, n, ry = 0, tilt = 0.6) {
      // a bar of spotlights, each tipped toward what it lights
      const g = at(x, z, ry, y);
      P(g, box(len, 0.07, 0.07), '#2b2f3a', 0, 0, 0);
      for (let i = 0; i < n; i++) {
        const px = -len / 2 + (i + 0.5) * len / n, s = new THREE.Group(); s.position.set(px, -0.12, 0); s.rotation.x = tilt; g.add(s);
        P(s, cyl(0.09, 0.12, 0.26, 10), '#2b2f3a', 0, 0, 0, { rx: H });
        P(s, cyl(0.085, 0.085, 0.01, 10), lensM, 0, 0, 0.135, { rx: H });
      }
      return g;
    },
    model(x, z) {
      // a model of the arts centre: two spiky domes (the sunshades) on a base by the water
      const g = at(x, z);
      P(g, box(1.9, 0.9, 1.4), '#fbfaf6', 0, 0.45, 0);
      P(g, box(1.8, 0.03, 0.5), '#5fa8c9', 0, 0.915, 0.42);
      const Y = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3();
      for (const [dx, dz, r] of [[-0.42, -0.12, 0.42], [0.42, -0.18, 0.34]]) {
        P(g, new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#cfc4ad', dx, 0.9, dz);
        for (let i = 0; i < 30; i++) {
          const a = i * 2.4, e = 0.25 + (i % 5) * 0.27;
          n.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
          const m = P(g, new THREE.ConeGeometry(0.03, 0.11, 4), '#9e9171', dx + n.x * r, 0.9 + n.y * r, dz + n.z * r);
          m.quaternion.setFromUnitVectors(Y, n);
        }
      }
      sign(g, LL('滨海艺术中心模型', 'Esplanade Model'), 1.2, 0.2, 0, 0.5, 0.71, { bg: '#fbfaf6', fg: '#5a3b6b' });
      solid(x, z, 1.9, 1.4);
      return g;
    },
  };
  return A;
}

// ---------- the buildings ----------
// rooms: [name, x0, z0, x1, z1, floor kind, floor colour]
// walls: [x0, z0, x1, z1, ...door centres] (axis-aligned; doors are 3.2 wide)
// spots: where the explorer starts, the staff, visitors (who wander), boards and the four work posts
export const LAYOUTS = {
  rocket: {
    size: [44, 34], door: -8, wall: '#e9edf1', outer: 'glass', accent: '#3a6ea5',
    rooms: [
      [LL('出发大厅', 'Departure Hall'), -22, 5, 6, 17, 'stone', '#e6e2d8'], [LL('安检区', 'Security'), 6, 5, 22, 17, 'tile', '#dde2e6'],
      [LL('出入境检查', 'Immigration'), 6, -5, 22, 5, 'tile', '#d9e1e8'], [LL('海关 · 入境', 'Customs · Arrivals'), -6, -5, 6, 5, 'tile', '#e3dfd3'],
      [LL('登机口', 'Boarding Gate'), -22, -5, -6, 5, 'carpet', '#5f7fa6'], [LL('登机廊桥', 'Jet Bridge'), -9.85, -10.5, -6.4, -5, 'none', ''], [LL('机舱', 'Cabin'), -14, -16.9, -9.85, -6.45, 'none', ''],
      [LL('维修机库', 'Maintenance Hangar'), -22, -17, 8, -5, 'grid', '#c6cbd0'],
      [LL('航班控制室', 'Flight Control'), 8, -17, 22, -5, 'carpet', '#4f5f73'],
    ],
    walls: [[6, 5, 6, 17, 11], [-22, 5, 22, 5, -14, 14.5], [6, -5, 6, 5, 0], [-6, -5, -6, 5, 0], [-22, -5, 22, -5, -14, -8, 0, 15], [8, -17, 8, -5, -11]],
    glass: [[-22, -5, -6, -5]],
    props(K) {
      const A = airportBits(K);
      // departure hall
      [-19, -14.5, -10, -5.5].forEach((x, i) => A.checkin(x, 7.4, i + 1));
      K.board(-21.85, 2.1, 12, { ry: H, w: 5.6, h: 2.6, glow: 0.35, draw: (x, w, h) => {
        x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h); x.font = `900 ${h * 0.09}px ${FONT}`; x.fillStyle = '#ffd27a';
        x.fillText(LL('出发 DEPARTURES', 'DEPARTURES'), w * 0.04, h * 0.12);
        const late = LL('延误', 'Delayed');
        const rows = [['DP 101', LL('曼谷', 'Bangkok'), '09:40', 'B5', LL('登机', 'Boarding')], ['DP 215', LL('悉尼', 'Sydney'), '10:15', 'B7', LL('准时', 'On Time')], ['DP 088', LL('东京', 'Tokyo'), '10:50', 'C2', LL('准时', 'On Time')], ['DP 362', LL('伦敦', 'London'), '11:30', 'A9', LL('值机', 'Check-in')], ['DP 470', LL('雅加达', 'Jakarta'), '12:05', 'B3', LL('准时', 'On Time')], ['DP 519', LL('上海', 'Shanghai'), '12:40', 'C6', late]];
        x.font = `700 ${h * 0.075}px ${FONT}`;
        rows.forEach((r, i) => r.forEach((s, j) => { x.fillStyle = j === 4 ? (s === late ? '#ff7a6b' : '#5fd38d') : '#ffffff'; x.fillText(s, w * [0.04, 0.24, 0.46, 0.66, 0.8][j], h * (0.27 + i * 0.125)); }));
      } });
      K.seats(-16.5, 14, { n: 6, color: '#3a6ea5' }); K.seats(-0.5, 14, { n: 5, color: '#3a6ea5' });
      K.plant(-12.2, 16.2); K.plant(-3.8, 16.2); K.plant(4.8, 9);
      K.posts(-20.2, 9.4, -17.8, 9.4); K.posts(-11.2, 9.4, -8.8, 9.4);
      // security first: bags go on the belt on the hall side, travellers walk through the arch, then on to immigration
      A.xray(10.5, 10.4, 0); A.archGate(12.9, 10.6); A.xray(17, 10.4, 0); A.archGate(19.4, 10.6);
      K.table(10.5, 14.4, { w: 1.4, d: 0.6, color: '#b9c0c8', items: (g, h) => { for (let i = 0; i < 3; i++) K.P(g, box(0.5, 0.12 + i * 0.12, 0.4), '#9aa3ad', 0, h + 0.06 + i * 0.06, 0); } });
      K.table(17, 14.4, { w: 1.4, d: 0.6, color: '#b9c0c8', items: (g, h) => { for (let i = 0; i < 3; i++) K.P(g, box(0.5, 0.12 + i * 0.12, 0.4), '#9aa3ad', 0, h + 0.06 + i * 0.06, 0); } });
      K.board(9.2, 2.3, 5.2, { w: 3.8, h: 0.6, text: LL('安全检查 · 请取出液体和电子产品', 'Security · Liquids & Gadgets Out'), bg: '#2d3d4f', fg: '#ffffff' });
      K.plant(21, 16.2);
      // immigration: travellers queue from the security side, show their passports, then walk on to the gates
      A.booth(10.6, 0.6, 0); A.booth(18.4, 0.6, 0);
      K.posts(9.4, 2.4, 9.4, 4.4); K.posts(11.8, 2.4, 11.8, 4.4); K.posts(17.2, 2.4, 17.2, 4.4); K.posts(19.6, 2.4, 19.6, 4.4);
      K.board(9.4, 2.3, -4.8, { w: 3.6, h: 0.6, text: LL('出入境检查 · 请准备好护照', 'Immigration · Passports Ready'), bg: '#2d3d4f', fg: '#ffffff' });
      // customs (for arriving travellers)
      K.counter(0, -2.2, { w: 3.6, d: 1.0, color: '#c9ced6', top: '#e9eef0', band: '#2a9d8f' });
      K.crate(-0.6, -2.2, { w: 0.8, h: 0.35, d: 0.5, color: '#e8694f' }).position.y = 1.08;
      K.rug(-3, 2.2, 2.2, 5, '#c0392b'); K.rug(3, 2.2, 2.2, 5, '#2f8f4e');
      K.board(-3, 2.6, -4.8, { w: 2.6, h: 0.55, text: LL('红色通道 · 有物品申报', 'Red Channel · Goods to Declare'), bg: '#c0392b', fg: '#ffffff' });
      K.board(3, 2.6, -4.8, { w: 2.6, h: 0.55, text: LL('绿色通道 · 无物品申报', 'Green Channel · Nothing to Declare'), bg: '#2f8f4e', fg: '#ffffff' });
      // gate lounge, looking out over the hangar through the glass
      K.seats(-18.5, 2.2, { n: 5, ry: Math.PI, color: '#f2b632' }); K.seats(-12.5, 2.2, { n: 5, ry: Math.PI, color: '#f2b632' });
      K.seats(-18.5, 0.2, { n: 5, color: '#f2b632' }); K.seats(-12.5, 0.2, { n: 5, color: '#f2b632' });
      K.counter(-11.2, -3.5, { w: 1.8, d: 0.7, color: '#3a6ea5', top: '#e9eef0' });
      K.board(-11.2, 2.5, -4.75, { w: 2.2, h: 0.5, text: LL('B5 · 登机', 'B5 · Boarding'), bg: '#16233a', fg: '#5fd38d' });
      // the jet bridge leaves through the glass beside the boarding counter and docks at the plane's front door
      A.jetBridge(-9.6, -6.4, -5, -8.9, -10.5, -9.85, 1.6);
      K.board(-21.85, 2.2, 0, { ry: H, w: 2.6, h: 0.9, text: LL('登机口 B5 · 曼谷', 'Gate B5 · Bangkok'), bg: '#16233a', fg: '#ffd27a' });
      // hangar
      A.plane(-12, -9.2);
      A.engineStand(2, -13.6);
      A.toolChest(-1, -16.4); A.toolChest(5, -16.4);
      K.desk(5.4, -9.3, { w: 1.6, color: '#c9ced6', pc: 'chart', chair: false });
      A.tug(-19.6, -14.5); A.cart(-19.6, -10.5);
      K.board(-7, 2.7, -16.85, { w: 4, h: 0.6, text: LL('维修机库 · 安全第一', 'Maintenance Hangar · Safety First'), bg: '#f2b632', fg: '#2d3d4f' });
      // operations control
      K.board(15, 2.0, -16.85, { w: 9, h: 2.4, draw: (x, w, h) => SCREEN.map(x, w, h), glow: 0.4 });
      for (const x of [11.6, 15, 18.4]) K.desk(x, -12.4, { w: 2.4, pc: 'map', two: 'chart', color: '#3b4a5f', legsC: '#2b2f3a' });
      K.desk(19.4, -7.6, { w: 1.8, pc: 'chart', color: '#e2d3b8', chair: false });
      K.board(21.85, 1.7, -8.2, { ry: -H, w: 2.4, h: 1.4, draw: (x, w, h) => SCREEN.roster(x, w, h) });
    },
    // the jet bridge's walkway slopes up from the gate to the plane's door sill; the cabin is level with it
    lift: (x, z) => (x > -9.85 && x < -6.4 && z < -5 && z > -10.5 ? (z > -8.9 ? 1.6 * (-5 - z) / 3.9 : 1.6)
      : x >= -14 && x <= -9.85 && z < -6.45 && z > -16.9 ? 1.6 : 0),
    spots: {
      start: [-8, 15, Math.PI],
      mentor: [-3.6, -9.4, 0],
      staff: { checkin: [-10, 6.3, 0], screen: [9.0, 11.0, H], ica: [10.6, -0.9, 0], gate: [-11.2, -4.35, 0], attendant: [-12.9, -10.05, H], pilot: [-11.1, -8.85, 2.25], customs: [0, -3.3, 0], marshal: [-17.8, -7.2, 0], ops: [15, -9.8, 0] },
      guests: { family: [-15, 11.5], student: [-13, -2.2] },
      knows: { journey: [-1.8, 11.5, 0], security: [20.6, 6.6, 0], check: [-20.4, -8.4, H], tower: [10.2, -7.2, 0] },
      posts: [[-5.0, -13.2, -H], [2, -12.0, Math.PI], [5.4, -8.2, Math.PI], [19.4, -6.5, Math.PI]],
    },
  },

  doctor: {
    // a children's emergency department, laid out in the order a family goes through it:
    // ① register in the lobby → ② triage → ③ wait → ④ see the doctor → ⑤ tests (blood, X-ray) → ⑥ pay and collect medicine.
    // Ambulances bring the most urgent patients straight to the resuscitation room; children who stay go to the ward.
    size: [44, 34], door: 0, wall: '#eef3ef', outer: 'plain', accent: '#e85d75',
    rooms: [
      [LL('大厅 · 挂号', 'Lobby · Registration'), -11, 6, 11, 17, 'terrazzo', '#e7eee8'], [LL('分诊台', 'Triage'), -22, 6, -11, 17, 'tile', '#e5efec'], [LL('缴费 · 药房', 'Payment · Pharmacy'), 11, 6, 22, 17, 'tile', '#f0ebe0'],
      [LL('候诊区', 'Waiting Area'), -22, -5, -11, 6, 'wood', '#e3c9a0'], [LL('诊室', 'Consult Room'), -11, -5, 0, 6, 'tile', '#eaf1f5'], [LL('化验室', 'Lab'), 0, -5, 11, 6, 'grid', '#dce6ea'], [LL('X 光室', 'X-ray Room'), 11, -5, 22, 6, 'grid', '#d6dbe7'],
      [LL('主任办公室', "Head Doctor's Office"), -22, -17, -13, -5, 'wood', '#d9c3a0'], [LL('儿童病房', "Children's Ward"), -13, -17, 0, -5, 'carpet', '#cfe3ee'], [LL('急诊抢救室', 'Emergency Room'), 0, -17, 10, -5, 'tile', '#eee4e4'],
      [LL('救护车', 'Ambulance'), 13.4, -12.75, 17.4, -10.25, 'none', ''], [LL('救护车停靠区', 'Ambulance Bay'), 10, -17, 22, -5, 'stone', '#b9bec4'],
    ],
    walls: [[-22, 6, 22, 6, -16.5, 16.5], [-11, 6, -11, 17, 11.5], [11, 6, 11, 17, 11.5], [-11, -5, -11, 6, 0.5], [0, -5, 0, 6, 0.5], [11, -5, 11, 6, 0.5],
      [-22, -5, 22, -5, -6.5, 7.5], [-13, -17, -13, -5, -11], [0, -17, 0, -5, -11], [10, -17, 10, -5, -11.5]],
    props(K) {
      const D = hospitalBits(K);
      const step = (x, z, text, ry = 0, bg = '#e85d75') => K.board(x, 2.55, z, { ry, w: 3.2, h: 0.55, text, bg, fg: '#ffffff' });
      const queue = (a, b) => (x, w, h) => { x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd27a'; x.font = `900 ${h * 0.2}px ${FONT}`; x.fillText(a, w * 0.08, h * 0.38, w * 0.86); x.fillStyle = '#ffffff'; x.fillText(b, w * 0.08, h * 0.75, w * 0.86); };
      // ① lobby: registration, a queue-number machine and a poster of the whole visit
      K.board(0, 2.7, 16.8, { ry: Math.PI, w: 4.4, h: 0.6, text: LL('中心医院 · 儿科急诊', "Central Hospital · Children's Emergency"), bg: '#e85d75', fg: '#ffffff' });
      K.counter(-6, 9.4, { w: 4, d: 0.9, color: '#f7d6dd', band: '#e85d75' });
      K.monitor(K.at(-7, 9.4, Math.PI), 0, 1.12, 0, 'chart', 0.4); K.monitor(K.at(-5, 9.4, Math.PI), 0, 1.12, 0, 'chart', 0.4);
      step(-6, 6.2, LL('① 挂号 · 登记', '① Registration · Sign In'));
      D.kiosk(-2.2, 13.2, 0, LL('取号机', 'Queue Ticket'));
      K.board(5, 1.9, 6.2, { w: 5.4, h: 1.7, draw: (x, w, h) => {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.textAlign = 'center';
        x.fillStyle = '#e85d75'; x.font = `900 ${h * 0.15}px ${FONT}`; x.fillText(LL('看病流程', 'A Visit to the Doctor'), w / 2, h * 0.19, w * 0.94);
        const steps = [LL('挂号', 'Register'), LL('分诊', 'Triage'), LL('候诊', 'Wait'), LL('看医生', 'Doctor'), LL('检查', 'Tests'), LL('缴费取药', 'Pay & Medicine')], cols = ['#e85d75', '#2a9d8f', '#d39a12', '#4d8ff0', '#9b6fe0', '#5aac5f'], cw = w / 6;
        steps.forEach((s, i) => {
          const cx = cw * (i + 0.5), cy = h * 0.52;
          x.fillStyle = cols[i]; x.beginPath(); x.arc(cx, cy, h * 0.14, 0, 7); x.fill();
          x.fillStyle = '#ffffff'; x.font = `900 ${h * 0.15}px ${FONT}`; x.fillText(String(i + 1), cx, cy + h * 0.055);
          x.fillStyle = '#1d3c44'; x.font = `700 ${h * 0.11}px ${FONT}`; x.fillText(s, cx, h * 0.86, cw * 0.94);
          if (i < 5) { x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(cx + cw * 0.36, cy - h * 0.05); x.lineTo(cx + cw * 0.36 + h * 0.07, cy); x.lineTo(cx + cw * 0.36, cy + h * 0.05); x.fill(); }
        });
      } });
      K.seats(5, 10.4, { n: 5, ry: Math.PI, color: '#7fc3b8' });
      K.painting(7.5, 1.8, 16.85, { ry: Math.PI, w: 2.2, h: 1.2, art: 'dots', label: false });
      K.plant(-10.2, 16.2); K.plant(10.2, 16.2); K.plant(10.2, 6.8);
      // ② triage: weight and height, temperature, heart rate and oxygen; a sink for hand washing
      K.counter(-16.5, 14.7, { w: 4.6, d: 0.9, color: '#bfe3e8', band: '#2a9d8f' });
      K.monitor(K.at(-18.2, 14.7, Math.PI), 0, 1.12, 0, 'vitals', 0.4); K.monitor(K.at(-15, 14.7, Math.PI), 0, 1.12, 0, 'vitals', 0.4);
      step(-16.5, 16.8, LL('② 分诊 · 量体温', '② Triage · Temperature'), Math.PI, '#2a9d8f');
      D.scale(-12.4, 15.6);
      K.board(-11.2, 1.25, 15.2, { ry: -H, w: 0.5, h: 1.5, draw: (x, w, h) => {
        x.fillStyle = '#fff7e0'; x.fillRect(0, 0, w, h); x.fillStyle = '#e85d75';
        for (let i = 0; i <= 15; i++) { const y = h - i * h / 15; x.fillRect(0, y - 2, i % 5 ? w * 0.3 : w * 0.55, 4); if (i % 5 === 0) { x.font = `700 ${w * 0.22}px ${FONT}`; x.fillText(String(50 + i * 10), w * 0.58, Math.min(h - 4, Math.max(16, y + 7))); } }
      } });
      K.seats(-16.5, 9.6, { n: 4, color: '#7fc3b8' });
      K.sink(-21.45, 9.5, { ry: H, w: 0.9 });
      // ③ waiting room: seats facing the queue screen, and a play corner
      K.board(-21.85, 2.1, 1.2, { ry: H, w: 3.2, h: 1.5, glow: 0.3, draw: queue(LL('请 A023 号', 'Number A023'), LL('到 1 号诊室', 'Go to Room 1')) });
      const wa = K.seats(-18.4, 1.2, { n: 5, ry: -H, color: '#7fc3b8' }), wb = K.seats(-15.8, 1.2, { n: 5, ry: -H, color: '#7fc3b8' });
      seatPerson(wa, -1.24, 0, { skin: 2, hair: 'long', hairColor: 0, outfit: '#e8694f', pants: 1 }, { turn: 0.45 });
      seatPerson(wa, -0.62, 0, { age: 'kid', skin: 2, hair: 'short', hairColor: 0, outfit: '#f2b632', pants: 0 }, { turn: -0.35, tilt: 0.1 });
      seatPerson(wb, 0.62, 0, { skin: 0, hair: 'bun', hairColor: '#d9d4cc', outfit: '#9b6fe0', pants: 4, extra: 'glasses' }, { turn: 0.3 });
      seatPerson(wb, 1.24, 0, { age: 'kid', skin: 0, hair: 'twin', hairColor: 2, outfit: '#5aac5f', pants: 3, extra: 'clip' }, { sleep: true, tilt: -0.3 });
      step(-16.5, 5.8, LL('③ 候诊区', '③ Waiting Area'), Math.PI, '#d39a12');
      K.rug(-14.6, -2.4, 4.2, 3.2, '#ffd27a');
      for (const [x, z, c] of [[-15.7, -1.8, '#e8694f'], [-15.1, -1.6, '#4d8ff0'], [-13.8, -3.2, '#5aac5f'], [-15.4, -3.4, '#f2b632']]) { const g = K.at(x, z); K.P(g, box(0.35, 0.35, 0.35), c, 0, 0.18, 0); }
      K.table(-13.6, -1.6, { w: 1.2, d: 0.8, h: 0.5, color: '#9fd8ff' });
      // ④ clinic: the doctor's desk, a chair for the patient, an examination couch and an eye chart
      K.desk(-5.5, 3.4, { w: 1.8, pc: 'chart', color: '#e2d3b8', chair: false });
      K.chair(-5.5, 2.15, 0, '#e85d75'); K.chair(-4.2, 2.0, 0, '#7fc3b8');
      K.bed(-9.7, -4.3, { kind: 'hospital', ry: H, color: '#bfe3e8' });
      K.board(-10.85, 1.6, 4.0, { ry: H, w: 1.0, h: 1.4, draw: (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d3c44'; ['E', 'ㄇ E', 'Ш E ㄇ', 'E Ш ㄇ E'].forEach((s, i) => { x.font = `900 ${h * (0.16 - i * 0.03)}px ${FONT}`; x.textAlign = 'center'; x.fillText(s, w / 2, h * (0.2 + i * 0.22)); }); } });
      K.cabinet(-1.2, 5.5, { w: 1.4, h: 1.6, d: 0.45, ry: Math.PI });
      step(-5.5, 5.8, LL('④ 诊室 · 看医生', '④ Consult Room · See the Doctor'), Math.PI, '#4d8ff0');
      // ⑤ tests: a blood-test chair and lab bench, then X-ray
      D.drawChair(2.2, 4.2, Math.PI);
      K.table(3.5, 4.6, { w: 1.0, d: 0.6, color: '#e9eef0', items: (g, h) => { for (let i = 0; i < 4; i++) K.P(g, cyl(0.03, 0.03, 0.18, 8), ['#e8694f', '#9b6fe0', '#4d8ff0', '#f2b632'][i], -0.3 + i * 0.2, h + 0.1, 0); } });
      K.table(3.2, -3.8, { w: 3.8, d: 1.0, h: 0.92, color: '#e9eef0', leg: '#b9c0c8', items: (g, h) => {
        K.P(g, box(0.3, 0.06, 0.35), '#3b3f4a', -1.2, h + 0.03, 0); K.P(g, cyl(0.04, 0.04, 0.45, 8), '#3b3f4a', -1.2, h + 0.28, -0.1); K.P(g, cyl(0.06, 0.05, 0.25, 10), '#e9eef0', -1.2, h + 0.4, 0.02, { rx: 0.5 });
        for (let i = 0; i < 6; i++) K.P(g, cyl(0.035, 0.035, 0.22, 8), ['#e8694f', '#f2b632', '#4d8ff0', '#9b6fe0', '#5aac5f', '#f2abc2'][i], 0.2 + i * 0.12, h + 0.12, 0);
        K.monitor(g, 1.4, h, -0.2, 'chart', 0.4);
      } });
      K.machine(6.4, 5.3, { w: 1.4, h: 1.1, d: 0.8, ry: Math.PI, color: '#e9eef0' });
      K.fridge(9.2, 5.4, { ry: Math.PI });
      step(4.5, 5.8, LL('⑤ 化验 · 抽血', '⑤ Lab · Blood Test'), Math.PI, '#9b6fe0');
      const xr = K.at(18.5, -1.0);
      K.P(xr, box(1.0, 0.75, 2.2), '#e9eef0', 0, 0.375, 0); K.P(xr, box(0.9, 0.06, 2.1), '#bfe3e8', 0, 0.78, 0);
      K.P(xr, box(0.25, 2.6, 0.25), '#c9d0d6', 0.9, 1.3, -0.8); K.P(xr, box(1.0, 0.25, 0.4), '#c9d0d6', 0.4, 2.4, -0.8); K.P(xr, box(0.6, 0.3, 0.6), '#e9eef0', 0, 2.1, -0.8);
      K.solid(18.6, -1.0, 1.4, 2.4);
      K.board(21.85, 1.8, 2.6, { ry: -H, w: 1.4, h: 1.2, glow: 0.45, draw: (x, w, h) => SCREEN.xray(x, w, h) });
      const lead = K.at(14.0, -3.6); K.P(lead, box(2.4, 1.1, 0.25), '#d9dde2', 0, 0.55, 0); K.P(lead, box(2.4, 0.9, 0.08), soft({ color: '#cfeaf4', transparent: true, opacity: 0.35, depthWrite: false }), 0, 1.55, 0).castShadow = false; K.solid(14.0, -3.6, 2.4, 0.3);
      K.monitor(lead, -0.6, 1.1, 0.2, 'xray', 0.4);
      step(16.5, -4.8, LL('⑤ X 光检查', '⑤ X-ray'), 0, '#9b6fe0');
      // ⑥ pay at the machines, then collect the medicine
      D.kiosk(12.6, 16.3, Math.PI, LL('缴费机', 'Pay Here')); D.kiosk(13.6, 16.3, Math.PI, LL('缴费机', 'Pay Here'));
      K.counter(18.4, 14.8, { w: 5.0, d: 0.9, color: '#f4e3c3', band: '#d39a12', glass: true });
      K.shelf(17.2, 16.6, { w: 2.4, ry: Math.PI, fill: 'bottles', color: '#e9eef0' }); K.shelf(19.8, 16.6, { w: 2.4, ry: Math.PI, fill: 'bottles', color: '#e9eef0' });
      K.board(21.85, 2.1, 10.5, { ry: -H, w: 3, h: 1.4, glow: 0.3, draw: queue(LL('请 A023 号', 'Number A023'), LL('到 2 号窗口取药', 'Medicine: Window 2')) });
      K.seats(16.5, 10.0, { n: 5, color: '#7fc3b8' });
      step(16.5, 6.2, LL('⑥ 缴费 · 取药', '⑥ Pay · Get Medicine'), 0, '#5aac5f');
      // the children's ward: four beds, three of them taken; parents keep their children company
      const beds = [-11, -8, -5, -2].map(x => K.bed(x, -15.75, { kind: 'hospital', color: '#ffffff' }));
      bedPerson(beds[0], { age: 'kid', skin: 1, hair: 'short', hairColor: 1, outfit: '#9fd3e6', pants: 0 }, { turn: 0.35 }, '#f7c9d3');
      bedPerson(beds[1], { age: 'kid', skin: 3, hair: 'twin', hairColor: 0, outfit: '#ffd9a0', pants: 0 }, { sleep: true, tilt: 0.25 }, '#bfe3c8');
      bedPerson(beds[3], { age: 'kid', skin: 2, hair: 'spiky', hairColor: 0, outfit: '#c9b8f0', pants: 0 }, { turn: -0.3, nod: 0.1 }, '#ffe3a8');
      K.P(beds[2], box(0.9, 0.08, 0.5), '#9fd3e6', 0, 0.84, 0.6);
      for (const [x, look, pose] of [[-11, { skin: 1, hair: 'bun', hairColor: 0, outfit: '#e8694f', pants: 1 }, { turn: -0.2, nod: 0.15 }], [-2, { skin: 2, hair: 'short', hairColor: 0, outfit: '#4a86e8', pants: 0, extra: 'glasses', hold: 'book' }, { nod: 0.3 }]]) {
        const c = K.at(x + 0.95, -15.3); const ch = K.chairIn(c, 0, 0, -H, '#7fc3b8'); K.round(x + 0.95, -15.3, 0.3);
        seatPerson(ch, 0, 0, look, pose, 0.52);
      }
      for (const x of [-11, -8, -5, -2]) { K.cabinet(x - 0.85, -16.55, { w: 0.5, h: 0.8, d: 0.45 }); K.P(K.at(x - 1.5, -16.4), box(0.08, 2.0, 0.9), '#f7c9d3', 0, 1.3, 0); }
      D.ivPole(-8.8, -16.0);
      D.cart(-7.6, -11.2, { color: '#4d8ff0' });
      K.painting(-9.5, 2.25, -16.85, { w: 1.2, h: 0.7, art: 'boat', label: false }); K.painting(-3.5, 2.25, -16.85, { w: 1.2, h: 0.7, art: 'shops', label: false });
      K.board(-10.5, 2.55, -5.2, { ry: Math.PI, w: 2.6, h: 0.55, text: LL('儿童病房', "Children's Ward"), bg: '#4d8ff0', fg: '#ffffff' });
      // resuscitation room: a bed ready for the next ambulance, monitor, oxygen and the red cart
      K.bed(5, -14.2, { kind: 'hospital', color: '#f2b632' });
      const vm = K.at(6.2, -15.7); K.P(vm, cyl(0.03, 0.03, 1.4, 6), '#9aa3ad', 0, 0.7, 0); K.screen(vm, 'vitals', 0.5, 0.34, 0, 1.5, 0.06); K.round(6.2, -15.7, 0.25);
      D.cart(8.4, -15.9, { color: '#d9473c', top: g => { K.P(g, box(0.4, 0.22, 0.3), '#f2b632', 0, 1.15, 0); } });
      K.board(4.2, 1.5, -16.85, { w: 2.4, h: 0.45, text: LL('氧气 · 吸引', 'Oxygen · Suction'), bg: '#2a9d8f', fg: '#ffffff' });
      const wc = K.at(8.6, -7.0); K.P(wc, box(0.55, 0.08, 0.5), '#3b4a5f', 0, 0.5, 0); K.P(wc, box(0.55, 0.5, 0.06), '#3b4a5f', 0, 0.78, -0.25); for (const s of [-1, 1]) K.P(wc, cyl(0.3, 0.3, 0.04, 16), '#2b2f3a', s * 0.32, 0.32, 0, { rz: H }); K.round(8.6, -7.0, 0.4);
      K.board(4.5, 2.55, -5.2, { ry: Math.PI, w: 3.0, h: 0.55, text: LL('急诊抢救室', 'Emergency Room'), bg: '#e85d75', fg: '#ffffff' });
      // the ambulance bay: the ambulance backs up to the door with its doors open
      D.ambulance(13.4, -11.5);
      K.rug(16, -13.15, 7.6, 0.1, '#f2c14b'); K.rug(16, -9.85, 7.6, 0.1, '#f2c14b'); K.rug(19.8, -11.5, 0.1, 3.4, '#f2c14b');
      K.board(21.85, 1.5, -11.5, { ry: -H, w: 4.4, h: 2.8, draw: (x, w, h) => {
        x.fillStyle = '#c9ced6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#9aa3ad'; x.lineWidth = 3;
        for (let y = h * 0.26; y < h; y += 14) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
        x.fillStyle = '#e85d75'; x.fillRect(0, 0, w, h * 0.2); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = `900 ${h * 0.12}px ${FONT}`; x.fillText(LL('救护车入口', 'Ambulance Entrance'), w / 2, h * 0.145);
      } });
      K.board(16, 2.55, -5.2, { ry: Math.PI, w: 3.6, h: 0.55, text: LL('救护车停靠区', 'Ambulance Bay'), bg: '#e85d75', fg: '#ffffff' });
      // the director's office
      K.desk(-17.5, -13.6, { w: 2.0, pc: 'chart', color: '#b48a5e', chair: false });
      K.board(-17.5, 1.8, -16.85, { w: 2.6, h: 1.4, draw: (x, w, h) => SCREEN.roster(x, w, h) });
      K.shelf(-21.45, -9.5, { w: 1.6, ry: H, fill: 'files' });
      K.sofa(-17.5, -6.0, { w: 2.2, ry: Math.PI, color: '#7a8fb5' });
      K.plant(-21.2, -16.2);
    },
    // the ambulance's loading ramp climbs to its floor, 0.8 m up
    lift: (x, z) => (Math.abs(z + 11.5) < 0.78 && x > 11.8 && x < 13.4 ? 0.8 * (x - 11.8) / 1.6
      : x >= 13.4 && x <= 17.4 && Math.abs(z + 11.5) <= 1.25 ? 0.8 : 0),
    spots: {
      start: [0, 15.5, Math.PI],
      mentor: [-3.3, 3.5, -0.6],
      staff: { reg: [-6, 8.5, 0], nurse: [-18.2, 15.7, Math.PI], play: [-12.4, -3.4, -H], lab: [3.2, -2.7, Math.PI], xray: [16.6, -1.0, H], pharm: [18.4, 15.85, Math.PI], para: [11.9, -9.4, -2.3], er: [3.5, -13.8, H], ward: [-6.4, -11.4, Math.PI] },
      guests: { parent: [-5.5, 13.2], kid: [-15.2, -1.2] },
      knows: { vitals: [-13.0, 8.2, -H], vaccine: [-20.8, -3.6, H], germs: [9.6, -2.6, -H], triage: [1.4, -7.4, H] },
      posts: [[-20.4, 9.5, -H], [-15.0, 15.7, Math.PI], [-5.5, 4.45, Math.PI], [-17.5, -12.4, Math.PI]],
    },
  },

  chef: {
    // a hawker centre, laid out along the journey of a plate of food:
    // ① the cold truck delivers → ② the back lane washes and cuts → ③ the stalls cook and serve → ④ diners eat
    // → ⑤ trays go back to the return station → ⑥ the central dishwashing area washes and sanitises them for the next meal.
    size: [44, 32], door: 0, wall: '#f1e9d8', outer: 'open', accent: '#e9a21f',
    rooms: [
      [LL('用餐区', 'Dining Area'), -22, 0, 22, 16, 'terrazzo', '#e6ddca'], [LL('熟食档', 'Food Stalls'), -22, -6, 22, 0, 'tile', '#ece3cf'],
      [LL('中央洗碗区', 'Central Dishwashing'), -22, -16, -7, -6, 'tile', '#dbe6e8'], [LL('后巷备料区', 'Back Lane Prep'), -7, -16, 7, -6, 'grid', '#ccd1cc'],
      [LL('冷藏车', 'Fridge Truck'), 10.4, -12.25, 14.8, -9.75, 'none', ''], [LL('卸货区', 'Loading Bay'), 7, -16, 22, -6, 'stone', '#bfc3c4'],
    ],
    walls: [[-22, -6, 22, -6, 0], [-7, -16, -7, -6, -11], [7, -16, 7, -6, -11]],
    props(K) {
      const D = hawkerBits(K);
      const step = (x, z, text, ry, bg) => K.board(x, 2.55, z, { ry, w: 3.2, h: 0.55, text, bg, fg: '#ffffff' });
      // the way in, and a poster of the whole journey
      { const g = K.at(0, 15.6); for (const s of [-1, 1]) { K.P(g, cyl(0.1, 0.1, 3.0, 10), '#7a4a2a', s * 2.05, 1.5, 0); K.round(s * 2.05, 15.6, 0.14); }
        K.P(g, box(4.5, 0.66, 0.14), '#7a4a2a', 0, 3.05, 0);
        sign(g, LL('小贩中心 · 熟食天堂', 'Hawker Centre · Food Paradise'), 4.2, 0.54, 0, 3.05, 0.075, { bg: '#e9a21f', fg: '#ffffff' });
        sign(g, LL('小贩中心 · 熟食天堂', 'Hawker Centre · Food Paradise'), 4.2, 0.54, 0, 3.05, -0.075, { ry: Math.PI, bg: '#e9a21f', fg: '#ffffff' }); }
      D.poster(2.6, 12.4, 0, 2.6, 1.3, (x, w, h) => {
        x.fillStyle = '#fff8ec'; x.fillRect(0, 0, w, h); x.textAlign = 'center';
        x.fillStyle = '#c0392b'; x.font = `900 ${h * 0.14}px ${FONT}`; x.fillText(LL('一盘美食的旅程', "A Plate's Journey"), w / 2, h * 0.19, w * 0.94);
        const steps = [LL('送货', 'Deliver'), LL('备料', 'Prep'), LL('烹煮', 'Cook'), LL('用餐', 'Eat'), LL('还托盘', 'Return Tray'), LL('洗碗', 'Wash Up')], cols = ['#2f8fd8', '#5aac5f', '#e9a21f', '#e8694f', '#2f8f4e', '#9b6fe0'], cw = w / 6;
        steps.forEach((s, i) => {
          const cx = cw * (i + 0.5), cy = h * 0.47;
          x.fillStyle = cols[i]; x.beginPath(); x.arc(cx, cy, h * 0.12, 0, 7); x.fill();
          x.fillStyle = '#ffffff'; x.font = `900 ${h * 0.13}px ${FONT}`; x.fillText(String(i + 1), cx, cy + h * 0.045);
          x.fillStyle = '#1d3c44'; x.font = `700 ${h * 0.1}px ${FONT}`; x.fillText(s, cx, h * 0.73, cw * 0.94);
          if (i < 5) { x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(cx + cw * 0.38, cy - h * 0.045); x.lineTo(cx + cw * 0.38 + h * 0.06, cy); x.lineTo(cx + cw * 0.38, cy + h * 0.045); x.fill(); }
        });
        // and round again: clean plates go back to the stalls
        x.strokeStyle = '#9aa3ad'; x.lineWidth = 4; x.setLineDash([10, 8]);
        x.beginPath(); x.moveTo(cw * 5.5, h * 0.8); x.lineTo(cw * 5.5, h * 0.9); x.lineTo(cw * 2.5, h * 0.9); x.lineTo(cw * 2.5, h * 0.82); x.stroke(); x.setLineDash([]);
        x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(cw * 2.5 - h * 0.04, h * 0.84); x.lineTo(cw * 2.5, h * 0.78); x.lineTo(cw * 2.5 + h * 0.04, h * 0.84); x.fill();
      });
      K.plant(-4.6, 15.3); K.plant(4.6, 15.3);
      D.bike(8.25, 15.25, H);

      // ③ the stalls, side by side along the back wall; the gap in the middle leads to the back lane
      const ink = '#3b2a1f';
      D.stall(-18.45, LL('饮料 · 咖啡乌', 'Drinks · Kopi'), '#7a4a2a', {
        menu: (x, w, h) => { x.fillStyle = '#2b2f3a'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.font = `700 ${h * 0.2}px ${FONT}`; [LL('Kopi 咖啡乌', 'Kopi · milk coffee'), LL('Kopi-O 黑咖啡', 'Kopi-O · black'), LL('Teh 奶茶', 'Teh · milk tea'), LL('Teh Tarik 拉茶', 'Teh Tarik')].forEach((s, i) => x.fillText(s, 8 + (i % 2) * w / 2, h * (0.38 + Math.floor(i / 2) * 0.4), w / 2 - 14)); },
        inner: (g, d) => {
          for (const s of [-1, 1]) { K.P(g, cyl(0.3, 0.3, 0.7, 16), '#c9d0d6', s * 1.5, 1.3, -1.95); K.P(g, cyl(0.04, 0.04, 0.2, 6), '#9aa3ad', s * 1.5 + 0.3, 1.1, -1.95, { rz: H }); }
          K.P(g, cyl(0.12, 0.08, 0.5, 10), '#efe3c8', 0, 1.35, -1.95); // the coffee sock
          for (let i = 0; i < 6; i++) D.dish(g, 'kopi', -2.6 + i * 0.4, d / 2 - 0.45, 1.11);
        },
      });
      D.stall(-11.85, LL('兔安娣 · 海南鸡饭', 'Auntie Rabbit · Chicken Rice'), '#e9a21f', {
        menu: D.menu('#fff4d6', '#7a4a2a', [LL('白鸡饭 · 烧鸡饭', 'Steamed · Roast Chicken Rice'), LL('3.50 新元起', 'From S$3.50')]),
        inner: (g, d) => {
          // poached chickens hanging behind the glass, the rice pot and the chopping block
          K.P(g, box(2.2, 0.04, 0.04), '#9aa3ad', -1.6, 2.0, d / 2 - 0.65);
          for (let i = 0; i < 3; i++) { K.P(g, sph(0.2, 10, 8), '#f6d7a0', -2.3 + i * 0.6, 1.62, d / 2 - 0.65, { s: [1, 1.3, 0.9] }); K.P(g, cyl(0.01, 0.01, 0.2, 4), '#9aa3ad', -2.3 + i * 0.6, 1.9, d / 2 - 0.65); }
          const gm = soft({ color: '#cfeaf4', transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false });
          K.P(g, box(2.6, 0.75, 0.03), gm, -1.6, 1.5, d / 2 - 0.15).castShadow = false;
          K.P(g, cyl(0.42, 0.42, 0.55, 16), '#c9d0d6', 1.9, 1.22, -1.95); K.P(g, cyl(0.44, 0.44, 0.05, 16), '#9aa3ad', 1.9, 1.52, -1.95);
          K.P(g, cyl(0.35, 0.35, 0.12, 18), '#a87d55', -0.6, 1.0, -1.95);
          for (let i = 0; i < 4; i++) D.dish(g, 'rice', 0.0 + i * 0.4, d / 2 - 0.45, 1.11);
        },
      });
      D.stall(-5.25, LL('炒粿条', 'Char Kway Teow'), '#c0392b', {
        cw: 2.5, cx: -1.85, menu: D.menu('#fff1ea', '#c0392b', [LL('炒粿条 · 炒面', 'Char Kway Teow · Fried Noodles'), LL('大火快炒 · 现点现炒', 'Hot wok · cooked to order')]),
        inner: (g, d) => {
          // the wok burner right at the front, so everyone can watch; a hood above it to take the smoke away
          K.stove(-5.25 + 0.4, -1.5, { w: 1.6 });
          for (const sx of [0.0, 0.8]) K.P(g, cyl(0.17, 0.17, 0.02, 14), glowMat('#ff7a2d', 0.9), sx, 0.95, 2.0);
          K.P(g, box(2.0, 0.35, 0.9), '#9aa3ad', 0.4, 2.55, 1.75); K.P(g, box(0.5, 0.3, 0.5), '#9aa3ad', 0.4, 2.85, 1.6);
          for (const [c, sx] of [['#f3ecd2', -2.4], ['#7aa35a', -1.8], ['#f2c14b', -1.2], ['#c98a4b', -0.6]]) { K.P(g, cyl(0.2, 0.16, 0.14, 12), '#ffffff', sx, 1.02, -1.95); K.P(g, cyl(0.18, 0.18, 0.02, 12), c, sx, 1.09, -1.95); }
          for (let i = 0; i < 3; i++) D.dish(g, 'kway', -2.6 + i * 0.4, d / 2 - 0.45, 1.11);
        },
      });
      D.stall(5.25, LL('叻沙 · 椰浆饭', 'Laksa · Nasi Lemak'), '#d9473c', {
        menu: D.menu('#fff1ea', '#d9473c', [LL('加东叻沙 · 椰浆饭', 'Katong Laksa · Nasi Lemak'), LL('汤底每天现熬', 'Soup made fresh every day')]),
        inner: (g, d) => {
          for (const sx of [-1.4, 0.0]) { K.P(g, cyl(0.42, 0.42, 0.55, 16), '#9aa3ad', sx, 1.22, -1.95); K.P(g, cyl(0.4, 0.4, 0.02, 16), '#e8823a', sx, 1.5, -1.95); }
          K.P(g, cyl(0.02, 0.02, 0.6, 6), '#b9c0c8', -1.3, 1.65, -1.9, { rz: 0.4 });
          for (let i = 0; i < 4; i++) D.dish(g, 'laksa', -2.6 + i * 0.45, d / 2 - 0.45, 1.11);
        },
      });
      D.stall(11.85, LL('沙爹 · 烤肉串', 'Satay · Grilled Skewers'), '#b5651d', {
        menu: D.menu('#fff4e0', '#8a4a1a', [LL('鸡肉 · 牛肉沙爹', 'Chicken · Beef Satay'), LL('10 串起 · 配花生酱', 'From 10 sticks · peanut sauce')]),
        front: (g, d) => {
          // a long charcoal grill as the counter: skewers over glowing coals
          const z = d / 2 - 0.45;
          K.P(g, box(2.5, 0.8, 0.6), '#3b3f4a', -1.85, 0.4, z);
          K.P(g, box(2.4, 0.05, 0.5), glowMat('#ff6a2a', 0.9), -1.85, 0.82, z);
          for (let i = 0; i < 9; i++) { K.P(g, box(0.025, 0.025, 0.66), '#d8b67e', -2.85 + i * 0.25, 0.9, z); K.P(g, box(0.07, 0.06, 0.26), '#a0522d', -2.85 + i * 0.25, 0.92, z - 0.04); }
          K.P(g, box(2.1, 1.05, 0.7), '#f4f1ea', 0.55, 0.525, z); K.P(g, box(2.1, 0.06, 0.82), '#c9ced6', 0.55, 1.08, z); K.P(g, box(2.1, 0.18, 0.72), '#b5651d', 0.55, 0.9, z + 0.01);
          for (let i = 0; i < 3; i++) D.dish(g, 'satay', 0.0 + i * 0.4, z, 1.11);
        },
        inner: (g) => { K.P(g, box(1.6, 0.08, 0.45), '#d8b67e', -1.0, 0.99, -1.95); for (let i = 0; i < 12; i++) K.P(g, box(0.02, 0.02, 0.4), '#a0522d', -1.7 + i * 0.12, 1.05, -1.95); },
      });
      D.stall(18.45, LL('红豆冰 · 煎蕊', 'Ice Kachang · Chendol'), '#e85d9a', {
        menu: D.menu('#fff0f6', '#c2185b', [LL('红豆冰 · 煎蕊', 'Ice Kachang · Chendol'), LL('冰用干净的饮用水做', 'Ice made with clean drinking water')]),
        inner: (g, d) => {
          // the ice shaver, syrup bottles and bowls of shaved ice
          const z = d / 2 - 0.45;
          K.P(g, box(0.45, 0.45, 0.4), '#e9eef0', 0.9, 1.33, z - 0.05); K.P(g, cyl(0.16, 0.12, 0.25, 12), '#c9d0d6', 0.9, 1.68, z - 0.05); K.P(g, cyl(0.1, 0.1, 0.03, 10), '#9fd8ff', 0.9, 1.15, z + 0.05);
          for (const [c, sx] of [['#e8694f', -2.4], ['#5aac5f', -2.15], ['#f2c14b', -1.9], ['#7a4a2a', -1.65]]) K.P(g, cyl(0.05, 0.05, 0.3, 8), c, sx, 1.1, -1.95);
          K.P(g, box(0.9, 0.5, 0.55), '#e9eef0', 1.6, 1.2, -1.95);
          for (let i = 0; i < 4; i++) D.dish(g, 'ice', -2.6 + i * 0.4, z, 1.11);
        },
      });
      // the fascia over the walkway between the stalls
      K.board(0, 2.85, -1.1, { w: 3.9, h: 0.5, text: LL('③ 烹煮 · 出餐', '③ Cook · Serve'), bg: '#e9a21f', fg: '#ffffff' });

      // ④ the dining hall: round tables with stools, people eating, a queue at the chicken-rice stall
      const looks = {
        dad: { skin: 2, hair: 'short', hairColor: 0, outfit: '#4a86e8', pants: 0 },
        girl: { age: 'kid', skin: 2, hair: 'twin', hairColor: 0, outfit: '#f2b632', pants: 3, extra: 'clip' },
        mum: { skin: 2, hair: 'long', hairColor: 0, outfit: '#e85d75', pants: 1 },
        uncle: { skin: 1, hair: 'short', hairColor: '#d9d4cc', outfit: '#ffffff', pants: 3, extra: 'glasses', hold: 'book' },
        auntie: { skin: 3, hair: 'bun', hairColor: 0, outfit: '#9b6fe0', pants: 4 },
        kakak: { skin: 2, hair: 'none', head: 'tudung', hat: '#e8694f', outfit: '#f6d55c', pants: 0 },
        teen: { skin: 0, hair: 'spiky', hairColor: 1, outfit: '#2a9d8f', pants: 0, extra: 'phones' },
        grandma: { skin: 1, hair: 'bun', hairColor: '#d9d4cc', outfit: '#5aac5f', pants: 1 },
        boy: { age: 'kid', skin: 1, hair: 'short', hairColor: 0, outfit: '#e8694f', pants: 0 },
      };
      for (const x of [-16.5, -11, -5.5, 5.5, 11, 16.5]) for (const z of [4.4, 8.8, 13.2]) {
        const key = `${x},${z}`;
        const people = {
          '-11,4.4': [['e', looks.dad, { nod: 0.15 }, 'laksa'], ['s', looks.girl, { turn: 0.3 }, 'ice'], ['w', looks.mum, { turn: -0.3 }, ['rice', 'kopi']]],
          '-16.5,8.8': [['n', looks.uncle, { nod: 0.35, arms: -0.95 }, 'kopi']],
          '11,8.8': [['e', looks.auntie, { tilt: 0.1 }, 'kway'], ['w', looks.kakak, { nod: 0.1 }, ['satay', 'kopi']]],
          '16.5,4.4': [['s', looks.teen, { nod: 0.2 }, 'rice']],
          '11,13.2': [['n', looks.grandma, { turn: 0.25 }, 'noodle'], ['e', looks.boy, { turn: 0.3 }, 'satay']],
        }[key] || [];
        D.table(x, z, people, { tissue: key === '-5.5,8.8' ? [0.3, -0.25] : key === '16.5,13.2' ? [-0.3, 0.2] : null });
      }
      D.stander(-12.3, -0.25, Math.PI, { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: 0, jacket: '#5d6d8a', pack: false });
      D.stander(-12.1, 0.75, Math.PI, { skin: 0, hair: 'long', hairColor: 2, outfit: '#5aac5f', pants: 4, pack: false }, { turn: 0.3 });
      D.poleSign(-8.25, 11.0, LL('④ 用餐 · 占座', '④ Eat · Chope a Seat'), '#e8694f');
      // ⑤ return the tray, wash your hands
      D.trayReturn(-21.3, 8.8, H);
      K.bin(-21.3, 11.1); K.bin(-21.3, 6.5, '#4d8ff0');
      K.sink(21.4, 8.8, { ry: -H, w: 1.0, mirror: false });
      K.board(21.6, 1.55, 8.8, { ry: -H, w: 1.0, h: 0.3, text: LL('饭前洗手', 'Wash Hands First'), bg: '#2a9d8f', fg: '#ffffff' });

      // ⑥ central dishwashing: a halal line and another line, each wash → rinse → sanitise, then racks to dry
      D.sinks(-18.9, -15.4, LL('清真餐具', 'Halal Dishes'), '#2f8f4e');
      D.sinks(-13.2, -15.4, LL('非清真餐具', 'Non-halal Dishes'), '#3a6ea5');
      D.stander(-18.9, -14.55, Math.PI, { skin: 2, hair: 'short', hairColor: 0, outfit: '#3cae6e', pants: 1, apron: '#2f7d4f', pack: false }, { arms: -0.75, nod: 0.25 });
      D.dryRack(-21.45, -11.6, H); D.dryRack(-21.45, -9.0, H);
      D.trolley(-8.7, -8.4);
      K.rug(-16.05, -14.85, 10.0, 0.14, '#6b7079'); K.rug(-14.0, -11.6, 0.6, 0.6, '#5d646e');
      K.bin(-8.1, -15.3); K.bin(-8.7, -15.3, '#4d8ff0');
      step(-14.5, -6.16, LL('⑥ 洗碗 · 消毒', '⑥ Wash Up · Sanitise'), Math.PI, '#9b6fe0');

      // ② the back lane: washing and cutting, cold storage, and the prep list for tomorrow
      K.table(-4.0, -13.6, { w: 3.2, d: 1.0, h: 0.9, color: '#c9ced6', leg: '#9aa3ad', items: (g, h) => {
        [['#e8694f', -1.1], ['#4d8ff0', -0.37], ['#5aac5f', 0.37], ['#f2c14b', 1.1]].forEach(([c, x]) => K.P(g, box(0.6, 0.04, 0.4), c, x, h + 0.04, 0));
        K.P(g, box(0.2, 0.05, 0.12), '#f2b3a0', -1.1, h + 0.08, 0); K.P(g, cyl(0.05, 0.05, 0.3, 8), '#7aa35a', 0.37, h + 0.11, 0, { rz: H });
      } });
      K.board(-6.84, 1.75, -13.6, { ry: H, w: 1.6, h: 1.0, draw: (x, w, h) => {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = ink; x.font = `900 ${h * 0.14}px ${FONT}`; x.fillText(LL('砧板分颜色', 'Board Colours'), w * 0.06, h * 0.17, w * 0.9);
        [['#e8694f', LL('红 · 生肉', 'Red · Raw meat')], ['#4d8ff0', LL('蓝 · 海鲜', 'Blue · Seafood')], ['#5aac5f', LL('绿 · 蔬果', 'Green · Veggies')], ['#f2c14b', LL('黄 · 熟食', 'Yellow · Cooked')]].forEach(([c, s], i) => {
          const y = h * (0.28 + i * 0.18); x.fillStyle = c; x.fillRect(w * 0.06, y, w * 0.16, h * 0.13); x.fillStyle = ink; x.font = `700 ${h * 0.11}px ${FONT}`; x.fillText(s, w * 0.28, y + h * 0.105, w * 0.7);
        });
      } });
      K.table(2.4, -13.6, { w: 2.4, d: 1.0, h: 0.9, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
        K.P(g, box(0.7, 0.05, 0.45), '#5aac5f', -0.4, h + 0.04, 0);
        for (let i = 0; i < 3; i++) K.P(g, cyl(0.045, 0.045, 0.34, 10), '#4f8a3a', -0.55 + i * 0.12, h + 0.1, -0.06, { rz: H });
        for (let i = 0; i < 6; i++) K.P(g, cyl(0.04, 0.04, 0.01, 10), '#bfe0a0', -0.15 + i * 0.05, h + 0.075, 0.12, { rz: H });
        K.P(g, box(0.28, 0.01, 0.06), '#d9dde2', 0.0, h + 0.075, -0.05); K.P(g, box(0.12, 0.025, 0.03), '#3b3f4a', 0.2, h + 0.08, -0.05);
        K.P(g, box(0.6, 0.04, 0.4), '#4d8ff0', 0.65, h + 0.04, 0); for (let i = 0; i < 4; i++) K.P(g, cyl(0.06, 0.06, 0.02, 10), '#f3e6d0', 0.5 + i * 0.1, h + 0.075, 0, { rz: H });
      } });
      K.sink(-0.8, -15.45, { w: 1.0, mirror: false });
      K.fridge(6.25, -15.15, { ry: -H }); K.fridge(6.25, -14.2, { ry: -H, color: '#d6e4ea' });
      K.desk(4.6, -6.75, { w: 1.6, d: 0.7, pc: false, chair: false, color: '#c9a66b', items: g => { K.P(g, box(0.5, 0.05, 0.35), '#3f6fb5', -0.3, 0.82, 0); K.P(g, box(0.3, 0.01, 0.4), '#fbfaf3', 0.3, 0.8, 0.05); } });
      K.board(4.6, 1.85, -6.16, { ry: Math.PI, w: 1.7, h: 1.0, draw: (x, w, h) => {
        x.fillStyle = '#fffdf3'; x.fillRect(0, 0, w, h); x.fillStyle = ink; x.font = `900 ${h * 0.14}px ${FONT}`; x.fillText(LL('明天的备料单', "Tomorrow's Prep"), w * 0.06, h * 0.18, w * 0.9);
        x.font = `700 ${h * 0.11}px ${FONT}`; [LL('鸡饭 20 份 × 黄瓜 3 片 = 60 片', 'Chicken rice 20 × 3 cucumber = 60'), LL('叻沙 15 份 × 鱼饼 4 片 = 60 片', 'Laksa 15 × 4 fish cake = 60'), LL('米 6 公斤 · 鸡 8 只', 'Rice 6 kg · 8 chickens')].forEach((s, i) => { fitText(x, s, w * 0.9, h * 0.11, 700); x.fillText(s, w * 0.06, h * (0.4 + i * 0.2)); });
      } });
      K.rug(0, -15.7, 8.0, 0.14, '#6b7079');
      step(-3.6, -6.16, LL('② 备料 · 清洗切配', '② Prep · Wash & Cut'), Math.PI, '#5aac5f');

      // ① the loading bay: the cold truck backs up to the door with its rear doors open
      D.coldTruck(10.4, -11);
      D.dolly(9.4, -14.7);
      K.crate(19.4, -14.9, { label: LL('新鲜蔬菜', 'Fresh Veg'), color: '#c9a66b' }); K.crate(20.6, -14.9, { label: LL('大米', 'Rice'), color: '#d8c59a' }); K.crate(20.0, -13.8, { w: 0.8, h: 0.6, d: 0.6, label: LL('鸡蛋', 'Eggs'), color: '#e9d8b8' });
      K.rug(13.6, -12.85, 10.0, 0.1, '#f2c14b'); K.rug(13.6, -9.15, 10.0, 0.1, '#f2c14b'); K.rug(18.6, -11, 0.1, 3.8, '#f2c14b');
      step(14.5, -6.16, LL('① 送货 · 卸货', '① Delivery · Unload'), Math.PI, '#2f8fd8');
    },
    // the cold truck's ramp climbs to its floor, 0.8 m up
    lift: (x, z) => (Math.abs(z + 11) < 0.78 && x > 8.8 && x < 10.4 ? 0.8 * (x - 8.8) / 1.6
      : x >= 10.4 && x <= 14.8 && Math.abs(z + 11) <= 1.25 ? 0.8 : 0),
    spots: {
      start: [0, 13.8, Math.PI],
      mentor: [-13.25, -2.25, 0],
      staff: { supplier: [8.4, -13.6, 0.8], drinks: [-19.0, -2.25, 0], wok: [-4.85, -2.35, 0], laksa: [4.7, -2.25, 0], satay: [10.0, -2.3, 0], dessert: [17.85, -2.25, 0], rider: [-4.4, 0.4, Math.PI], cleaner: [2.8, 6.0, 0, 'wander'], nea: [-14.0, -10.6, Math.PI] },
      guests: { office: [-8.25, 6.6], tourist: [8.25, 10.8] },
      knows: { heritage: [-2.6, 12.4, 0], chope: [-3.0, 6.6, H], tray: [-19.6, 12.6, H], clean: [-5.6, -8.4, H] },
      posts: [[-4.0, -12.4, Math.PI], [2.4, -12.4, Math.PI], [-10.95, -2.55, 0], [4.6, -7.9, 0]],
    },
  },

  coder: {
    // a tech centre, laid out along the birth of an app, round the open office in the middle:
    // ① the meeting room collects what users wish for → ② designers sketch and test prototypes → ③ programmers write the code
    // → ④ colleagues review it → ⑤ testers try to break it (on phones, and in a self-driving shuttle on its test road)
    // → ⑥ the data centre releases it → ⑦ users' feedback in the hall starts the next round. Security keeps watch all along.
    size: [44, 34], door: 0, wall: '#eef1f6', outer: 'glass', accent: '#4d8ff0',
    rooms: [
      [LL('会议室', 'Meeting Room'), -22, 7, -11, 17, 'wood', '#c8a77e'], [LL('展示大厅', 'Showcase Hall'), -11, 7, 11, 17, 'stone', '#e6e9ee'], [LL('网络安全中心', 'Cyber Security Centre'), 11, 7, 22, 17, 'grid', '#c3cad6'],
      [LL('设计工作室', 'Design Studio'), -22, -4, -11, 7, 'wood', '#e3d3bd'], [LL('开放办公区', 'Open Office'), -11, -4, 11, 7, 'carpet', '#ccd4df'], [LL('数据中心', 'Data Centre'), 11, -4, 22, 7, 'grid', '#b5bec8'],
      [LL('茶水间', 'Pantry'), -22, -17, -11, -4, 'tile', '#e8e1d4'], [LL('代码评审室', 'Code Review Room'), -11, -17, -1, -4, 'carpet', '#e0d4c4'], [LL('测试实验室', 'Test Lab'), -1, -17, 9, -4, 'grid', '#dce3e9'],
      [LL('无人驾驶接驳车', 'Self-driving Shuttle'), 11.2, -12.75, 15.8, -10.55, 'none', ''], [LL('自动驾驶测试场', 'Self-driving Test Track'), 9, -17, 22, -4, 'stone', '#c9cdd1'],
    ],
    walls: [
      [-22, 7, 22, 7, -16.5, 0, 16.5], [-11, 7, -11, 17, 12], [11, 7, 11, 17, 12],
      [-11, -4, -11, 7, 1.5], [11, -4, 11, 7, 1.5],
      [-22, -4, 22, -4, -16.5, -5.5, 4, 16.5], [-11, -17, -11, -4, -10.5], [-1, -17, -1, -4, -10.5], [9, -17, 9, -4, -7],
    ],
    glass: [[-11, 7, -11, 17], [11, 7, 11, 17], [-11, -4, -1, -4], [-1, -4, 9, -4], [9, -17, 9, -4]],
    props(K) {
      const T = techBits(K), tx = T.text;
      const step = (x, z, text, bg, ry = 0, y = 2.8) => K.board(x, y, z, { ry, w: 3.2, h: 0.5, text, bg, fg: '#ffffff' });
      const P = {
        a: { skin: 2, hair: 'short', hairColor: 0, outfit: '#5d6d8a', pants: 0, extra: 'phones' },
        b: { skin: 0, hair: 'long', hairColor: 1, outfit: '#e8694f', pants: 1 },
        c: { skin: 3, hair: 'none', head: 'tudung', hat: '#9b6fe0', outfit: '#f4f1ea', pants: 0 },
        d: { skin: 1, hair: 'spiky', hairColor: 0, outfit: '#2a9d8f', pants: 3, extra: 'glasses' },
        e: { skin: 4, hair: 'bun', hairColor: 0, outfit: '#f2b632', pants: 4 },
        f: { skin: 2, hair: 'twin', hairColor: 0, outfit: '#4a86e8', pants: 0 },
        g: { skin: 0, hair: 'short', hairColor: '#7a5a3c', outfit: '#ffffff', pants: 1, extra: 'glasses' },
        h: { skin: 4, hair: 'short', hairColor: 0, outfit: '#7a5cf0', pants: 0 },
        i: { skin: 1, hair: 'long', hairColor: 2, outfit: '#ffd27a', pants: 1, extra: 'clip' },
        j: { skin: 3, hair: 'short', hairColor: 0, outfit: '#e85d9a', pants: 0 },
      };

      // ⑦ the hall: reception, the welcome robot, a poster of the whole journey, a model of the smart city, users' feedback
      K.counter(-6.0, 14.9, { w: 3.4, d: 0.8, color: '#e9eef0', band: '#4d8ff0' });
      { const bot = K.at(-2.9, 12.6); K.P(bot, cyl(0.35, 0.42, 0.9, 16), '#e9eef0', 0, 0.45, 0); K.P(bot, sph(0.32, 16, 12), '#e9eef0', 0, 1.15, 0); K.P(bot, box(0.4, 0.14, 0.05), glowMat('#4d8ff0', 0.9), 0, 1.18, 0.3); K.P(bot, box(0.3, 0.2, 0.03), screenMat('route', 0.6), 0, 0.62, 0.36); K.round(-2.9, 12.6, 0.45); }
      T.poster(4.4, 14.6, 0, 3.0, 1.4, (x, w, h) => {
        x.fillStyle = '#f4f8ff'; x.fillRect(0, 0, w, h);
        tx(x, LL('一个 App 的诞生', 'How an App Is Born'), w / 2, h * 0.17, h * 0.13, '#1d3c66', 900, 'center');
        const steps = [LL('需求', 'Needs'), LL('设计', 'Design'), LL('编程', 'Code'), LL('评审', 'Review'), LL('测试', 'Test'), LL('上线', 'Launch'), LL('反馈', 'Feedback')], cols = ['#f2b632', '#e85d9a', '#4d8ff0', '#9b6fe0', '#e8694f', '#2a9d8f', '#5aac5f'], cw = w / 7;
        steps.forEach((s, i) => {
          const cx = cw * (i + 0.5), cy = h * 0.45;
          x.fillStyle = cols[i]; x.beginPath(); x.arc(cx, cy, h * 0.1, 0, 7); x.fill();
          tx(x, String(i + 1), cx, cy + h * 0.04, h * 0.11, '#ffffff', 900, 'center');
          tx(x, s, cx, h * 0.69, h * 0.09, '#1d3c44', 700, 'center', cw * 0.94);
          if (i < 6) { x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(cx + cw * 0.36, cy - h * 0.035); x.lineTo(cx + cw * 0.36 + h * 0.05, cy); x.lineTo(cx + cw * 0.36, cy + h * 0.035); x.fill(); }
        });
        // and round again: feedback becomes the next wish list
        x.strokeStyle = '#9aa3ad'; x.lineWidth = 4; x.setLineDash([10, 8]);
        x.beginPath(); x.moveTo(cw * 6.5, h * 0.76); x.lineTo(cw * 6.5, h * 0.88); x.lineTo(cw * 0.5, h * 0.88); x.lineTo(cw * 0.5, h * 0.8); x.stroke(); x.setLineDash([]);
        x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(cw * 0.5 - h * 0.035, h * 0.82); x.lineTo(cw * 0.5, h * 0.76); x.lineTo(cw * 0.5 + h * 0.035, h * 0.82); x.fill();
        tx(x, LL('一遍又一遍，越做越好', 'Again and again, better each time'), w / 2, h * 0.97, h * 0.07, '#5d6d7e', 700, 'center');
      });
      K.table(6.4, 10.6, { w: 4.4, d: 2.4, h: 0.8, color: '#2b3a4f', leg: '#2b2f3a', items: (g, h) => {
        const r = seeded(17);
        K.P(g, box(4.1, 0.02, 0.3), glowMat('#7fd1ff', 0.6), 0, h + 0.04, 0.2);
        K.P(g, box(0.3, 0.02, 2.1), glowMat('#7fd1ff', 0.6), -0.8, h + 0.04, 0);
        for (let i = 0; i < 15; i++) { const bx = -1.8 + (i % 5) * 0.8 + (i % 5 >= 1 ? 0.25 : 0), bz = -0.85 + Math.floor(i / 5) * 0.85, bh = 0.25 + r() * 0.8; if (Math.abs(bz - 0.2) < 0.3) continue; K.P(g, box(0.4, bh, 0.36), ['#e9eef0', '#bfe3f2', '#d6e4ea'][i % 3], bx, h + bh / 2, bz); }
        K.P(g, sph(0.22, 12, 8), '#5aac5f', 1.7, h + 0.22, -0.85);
        K.P(g, box(0.22, 0.1, 0.12), '#2bb3a3', 0.6, h + 0.1, 0.2); // a tiny shuttle on the glowing road
      } });
      K.board(-6.0, 1.6, 7.16, { w: 4.2, h: 1.7, draw: (x, w, h) => {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
        tx(x, LL('新 App 的评分', 'New App Rating'), w * 0.04, h * 0.17, h * 0.1, '#1d3c44', 900);
        tx(x, '4.8', w * 0.04, h * 0.42, h * 0.22, '#e9a21f', 900);
        x.fillStyle = '#f2b632'; for (let i = 0; i < 5; i++) tx(x, '★', w * 0.2 + i * h * 0.1, h * 0.4, h * 0.1, '#f2b632', 900);
        [[LL('字变大了，我看得清楚！', 'Big text, easy to read!'), LL('—— 退休安娣', '— retired auntie'), '#fff4d6'], [LL('到站提醒太方便了', 'Stop alerts are so handy!'), LL('—— 中学生', '— student'), '#e3f2ff'], [LL('希望有夜间模式', 'Night mode, please!'), LL('—— 上班族', '— office worker'), '#ffe8ee']].forEach(([s, who, c], i) => {
          const px = w * 0.04 + i * w * 0.32, py = h * 0.52; x.fillStyle = c; x.fillRect(px, py, w * 0.3, h * 0.3);
          tx(x, s, px + w * 0.015, py + h * 0.12, h * 0.065, '#2b2f3a', 700, 'left', w * 0.29); tx(x, who, px + w * 0.015, py + h * 0.23, h * 0.055, '#5d6d7e', 700, 'left', w * 0.29);
        });
        tx(x, LL('新的心愿 → 回到 ① 需求讨论', 'New wishes → back to ① Needs'), w * 0.96, h * 0.94, h * 0.065, '#4d8ff0', 900, 'right');
      } });
      step(-6.0, 7.16, LL('⑦ 用户反馈', '⑦ User Feedback'), '#5aac5f');
      K.board(6.0, 1.7, 7.16, { w: 4.6, h: 1.9, glow: 0.35, draw: (x, w, h) => SCREEN.city(x, w, h) });
      K.board(6.0, 2.9, 7.16, { w: 3.6, h: 0.45, text: LL('新加坡科技研究局', 'A*STAR'), bg: '#4d8ff0', fg: '#ffffff' });
      { const s = K.sofa(8.6, 16.2, { ry: Math.PI, color: '#4d8ff0' }); seatPerson(s, 0.5, 0, { skin: 2, hair: 'short', hairColor: '#d9d4cc', outfit: '#8a6a4a', pants: 0, extra: 'glasses' }, { nod: 0.1, turn: -0.3 }, 0.53, -0.25); }
      K.table(8.6, 14.9, { r: 0.45, h: 0.45, color: '#fbfaf6' });
      K.plant(-10.2, 16.2); K.plant(10.3, 7.9); K.plant(-10.2, 7.9);

      // ① the meeting room: the wish list from users, the sprint board, the team planning round the table
      K.table(-16.0, 13.2, { w: 4.2, d: 1.6, color: '#a87d55', items: (g, h) => { for (const [px, pz] of [[-1.4, -0.4], [1.4, -0.4], [0, 0.4]]) { K.P(g, box(0.34, 0.02, 0.24), '#2b2f3a', px, h + 0.04, pz); K.P(g, box(0.3, 0.2, 0.01), screenMat('code', 0.5), px, h + 0.14, pz - 0.12, { rx: -0.3 }); } } });
      for (const [x, z, ry, look, pose] of [[-17.4, 11.8, 0, P.b, { turn: -0.5 }], [-16.0, 11.8, 0, null], [-14.6, 11.8, 0, P.h, { turn: -0.35, nod: 0.1 }], [-17.4, 14.6, Math.PI, null], [-16.0, 14.6, Math.PI, P.e, { turn: 0.45 }], [-14.6, 14.6, Math.PI, null]]) {
        const c = K.chairIn(K.at(x, z), 0, 0, ry, '#3b4a5f'); K.round(x, z, 0.3);
        if (look) seatPerson(c, 0, 0, look, { arms: -1.0, ...pose }, 0.52);
      }
      K.board(-21.84, 1.65, 13.2, { ry: H, w: 4.4, h: 2.0, draw: (x, w, h) => {
        x.fillStyle = '#fbfbf7'; x.fillRect(0, 0, w, h);
        tx(x, LL('第 3 次迭代 · 两个星期', 'Sprint 3 · Two Weeks'), w / 2, h * 0.11, h * 0.08, '#1d3c44', 900, 'center');
        const cols = [[LL('待办', 'To Do'), [LL('夜间模式', 'Night mode'), LL('语音搜索', 'Voice search'), LL('多种语言', 'Languages')]], [LL('进行中', 'Doing'), [LL('到站提醒', 'Stop alert'), LL('放大字体', 'Bigger text')]], [LL('完成', 'Done'), [LL('登录页面', 'Login page'), LL('巴士地图', 'Bus map')]]];
        cols.forEach(([t, cards], i) => {
          const cx = w * (i + 0.5) / 3; tx(x, t, cx, h * 0.24, h * 0.075, '#4d8ff0', 900, 'center', w * 0.31);
          if (i) { x.fillStyle = '#c9ced6'; x.fillRect(w * i / 3, h * 0.17, 3, h * 0.78); }
          cards.forEach((s, k) => T.note(x, cx - w * 0.13, h * (0.31 + k * 0.21), w * 0.26, h * 0.16, ['#ffe27a', '#9fd8ff', '#ffb3c4', '#b6f0a8'][(i + k) % 4], s, h * 0.06));
        });
      } });
      K.board(-20.0, 1.6, 7.16, { w: 3.0, h: 1.3, draw: (x, w, h) => {
        x.fillStyle = '#d9b98a'; x.fillRect(0, 0, w, h);
        tx(x, LL('用户的心愿单', "Users' Wish List"), w / 2, h * 0.16, h * 0.11, '#5a3b1a', 900, 'center');
        [[LL('字再大一点', 'Bigger text'), '#ffe27a'], [LL('快到站时提醒我', 'Tell me when my stop is near'), '#9fd8ff'], [LL('要有夜间模式', 'Add night mode'), '#ffb3c4'], [LL('能用说话来搜索', 'Search by voice'), '#b6f0a8']].forEach(([s, c], i) => T.note(x, w * (0.05 + (i % 2) * 0.48), h * (0.26 + Math.floor(i / 2) * 0.36), w * 0.42, h * 0.28, c, s, h * 0.085));
      } });
      step(-20.0, 7.16, LL('① 需求讨论', '① What Users Need'), '#f2b632', 0, 2.75);
      K.plant(-21.4, 16.3); K.plant(-11.7, 16.3);

      // ② the design studio: a designer at work, paper prototypes, the user's journey, mock-ups on the wall, a corner for trying them out
      T.worker(-21.4, 4.0, H, [[0, P.i, { nod: 0.15 }]], { pc: 'design', two: 'design', color: '#f4f1ea' });
      K.table(-19.4, 0.2, { w: 2.2, d: 1.2, h: 0.9, color: '#f4f1ea', items: (g, h) => {
        for (let i = 0; i < 4; i++) { K.P(g, box(0.2, 0.006, 0.34), '#ffffff', -0.75 + i * 0.5, h + 0.034, -0.15); K.P(g, box(0.16, 0.007, 0.05), ['#4d8ff0', '#e85d9a', '#f2b632', '#5aac5f'][i], -0.75 + i * 0.5, h + 0.036, -0.27); K.P(g, box(0.14, 0.007, 0.07), '#c9ced6', -0.75 + i * 0.5, h + 0.036, -0.12); }
        for (const [c, px] of [['#ffe27a', -0.6], ['#ffb3c4', -0.45], ['#9fd8ff', 0.5]]) K.P(g, box(0.1, 0.008, 0.1), c, px, h + 0.035, 0.32);
        K.P(g, cyl(0.015, 0.015, 0.16, 6), '#e8694f', 0.2, h + 0.045, 0.3, { rz: H });
      } });
      K.board(-20.05, 1.6, -3.84, { w: 3.3, h: 1.3, draw: (x, w, h) => {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
        tx(x, LL('用户旅程：心情怎么样？', 'User Journey: How Do They Feel?'), w * 0.04, h * 0.15, h * 0.1, '#1d3c44', 900);
        const pts = [[0.12, 0.42, 1, LL('打开 App', 'Open app')], [0.37, 0.58, 0, LL('找巴士站', 'Find stop')], [0.62, 0.78, -1, LL('字太小了', 'Text too small')], [0.87, 0.36, 1, LL('到站提醒', 'Stop alert')]];
        x.strokeStyle = '#9b6fe0'; x.lineWidth = 4; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px * w, py * h) : x.moveTo(px * w, py * h))); x.stroke();
        for (const [px, py, m, s] of pts) {
          x.fillStyle = m > 0 ? '#5fd38d' : m < 0 ? '#ff7a6b' : '#ffd27a'; x.beginPath(); x.arc(px * w, py * h, h * 0.07, 0, 7); x.fill();
          x.strokeStyle = '#2b2f3a'; x.lineWidth = 2.5; x.beginPath(); if (m) x.arc(px * w, py * h + (m > 0 ? -h * 0.01 : h * 0.045), h * 0.035, m > 0 ? 0.3 : 3.5, m > 0 ? 2.8 : 5.9); else { x.moveTo(px * w - h * 0.03, py * h + h * 0.025); x.lineTo(px * w + h * 0.03, py * h + h * 0.025); } x.stroke();
          tx(x, s, px * w, Math.min(h * 0.97, py * h + h * 0.17), h * 0.07, '#2b2f3a', 700, 'center', w * 0.24);
        }
      } });
      K.board(-12.95, 1.6, -3.84, { w: 3.4, h: 1.6, glow: 0.25, draw: (x, w, h) => {
        x.fillStyle = '#eef1f6'; x.fillRect(0, 0, w, h);
        tx(x, LL('原型 · 第 3 版', 'Prototype · Version 3'), w * 0.04, h * 0.13, h * 0.09, '#1d3c44', 900);
        [[LL('草图', 'Sketch'), '#ffffff', '#c9ced6'], [LL('加大字体', 'Bigger text'), '#ffffff', '#4d8ff0'], [LL('夜间模式', 'Night mode'), '#1e2a3a', '#2bb3a3']].forEach(([s, bg, c], i) => {
          const px = w * (0.08 + i * 0.31), pw = w * 0.22;
          x.fillStyle = '#2b2f3a'; x.fillRect(px - 4, h * 0.19, pw + 8, h * 0.68); x.fillStyle = bg; x.fillRect(px, h * 0.21, pw, h * 0.64);
          x.fillStyle = c; x.fillRect(px, h * 0.21, pw, h * 0.08);
          x.fillStyle = i === 2 ? '#3b4a5f' : '#e9eef0'; for (let k = 0; k < 3; k++) x.fillRect(px + 8, h * (0.34 + k * 0.1), pw - 16, h * (i === 1 ? 0.075 : 0.05));
          x.fillStyle = i ? '#f2b632' : '#c9ced6'; x.fillRect(px + 8, h * 0.71, pw - 16, h * 0.09);
          tx(x, s, px + pw / 2, h * 0.96, h * 0.07, '#2b2f3a', 700, 'center', w * 0.3);
        });
      } });
      step(-12.95, -3.84, LL('② 设计 · 原型', '② Design · Prototype'), '#e85d9a');
      K.table(-12.6, 5.6, { w: 1.2, d: 0.8, h: 0.74, color: '#fbfaf6', items: (g, h) => {
        K.P(g, box(0.3, 0.2, 0.02), '#2b2f3a', 0, h + 0.13, -0.1, { rx: -0.35 }); K.P(g, box(0.26, 0.16, 0.005), screenMat('design', 0.6), 0, h + 0.135, -0.085, { rx: -0.35 });
        K.P(g, box(0.22, 0.01, 0.3), '#ffffff', 0.35, h + 0.035, 0.1); K.P(g, box(0.02, 0.01, 0.16), '#4d8ff0', 0.45, h + 0.04, 0.1);
      } });
      K.chair(-12.6, 4.75, 0, '#e85d9a');
      K.plant(-21.4, 6.4);

      // ③ the open office: two clusters of desks with programmers at work, a pair sharing one keyboard, the architect's whiteboard
      const cluster = (cx, near, far) => [-1.9, 0, 1.9].forEach((dx, i) => {
        T.worker(cx + dx, 5.125, 0, [[0, near[i]]], { two: i === 1 ? 'chart' : undefined });
        T.worker(cx + dx, 4.275, Math.PI, [[0, far[i]]], { pc: i === 2 ? 'review' : 'code' });
      });
      cluster(-6.0, [null, P.c, null], [P.a, null, P.b]);
      cluster(6.0, [null, null, P.e], [null, P.d, null]);
      T.worker(8.2, -3.4, 0, [[-0.48, P.f, { turn: 0.35, arms: -0.95 }], [0.48, P.g, { turn: -0.3 }]], { w: 2.2, d: 0.8, two: 'code' });
      K.board(-10.84, 1.6, -2.3, { ry: H, w: 3.0, h: 1.5, draw: (x, w, h) => {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
        tx(x, LL('到站提醒是怎样工作的？', 'How Does the Stop Alert Work?'), w * 0.04, h * 0.14, h * 0.09, '#1d3c44', 900);
        const box3 = [[LL('手机 App', 'Phone app'), 0.08, '#4d8ff0'], [LL('服务器', 'Server'), 0.4, '#2a9d8f'], [LL('巴士位置', 'Bus location'), 0.72, '#e9a21f']];
        for (const [s, px, c] of box3) { x.strokeStyle = c; x.lineWidth = 4; x.strokeRect(px * w, h * 0.3, w * 0.22, h * 0.24); tx(x, s, px * w + w * 0.11, h * 0.46, h * 0.075, c, 900, 'center', w * 0.2); }
        x.strokeStyle = '#5d6d7e'; x.lineWidth = 3;
        for (const px of [0.31, 0.63]) { x.beginPath(); x.moveTo(px * w, h * 0.38); x.lineTo(px * w + w * 0.08, h * 0.38); x.moveTo(px * w + w * 0.08, h * 0.46); x.lineTo(px * w, h * 0.46); x.stroke(); }
        [LL('1. 每 10 秒问一次：巴士在哪里？', '1. Every 10 seconds: where is the bus?'), LL('2. 离车站还有 2 站？', '2. Only 2 stops away?'), LL('3. 那就让手机震一下！', '3. Then buzz the phone!')].forEach((s, i) => tx(x, s, w * 0.06, h * (0.7 + i * 0.11), h * 0.07, '#e8694f', 700));
      } });
      K.desk(-8.0, -3.45, { w: 1.6, d: 0.75, two: 'code', pc: 'route', chair: false });
      K.board(0, 2.75, -3.7, { w: 3.2, h: 0.5, text: LL('③ 编程', '③ Coding'), bg: '#4d8ff0', fg: '#ffffff' });
      K.plant(10.3, 6.3); K.plant(-10.3, 6.3); K.bin(10.4, -3.4, '#4d8ff0');

      // ④ the code review room: today's change on the big screen, two colleagues on the sofa, the author explaining
      K.board(-6.0, 1.45, -16.82, { w: 4.4, h: 1.9, glow: 0.45, draw: (x, w, h) => {
        x.fillStyle = '#1e2a3a'; x.fillRect(0, 0, w, h);
        tx(x, LL('代码评审 · 第 42 号修改', 'Code Review · Change #42'), w * 0.03, h * 0.11, h * 0.07, '#9fd8ff', 900);
        const lines = [['-', LL('前进();  右转();', 'forward();  right();')], ['-', LL('前进();  右转();', 'forward();  right();')], ['-', LL('前进();  右转();', 'forward();  right();')], ['-', LL('前进();  右转();', 'forward();  right();')], ['+', LL('重复 4 次 {', 'repeat (4) {')], ['+', LL('    前进();  右转();', '    forward();  right();')], ['+', '}']];
        lines.forEach(([k, s], i) => {
          const y = h * (0.2 + i * 0.1);
          x.fillStyle = k === '-' ? '#5a2b33' : '#1f4d33'; x.fillRect(0, y, w * 0.62, h * 0.09);
          tx(x, String(i + 12), w * 0.015, y + h * 0.067, h * 0.055, '#5d6d7e', 700);
          tx(x, `${k}  ${s}`, w * 0.06, y + h * 0.067, h * 0.065, k === '-' ? '#ff9a8a' : '#8fe3a8', 700);
        });
        x.fillStyle = '#ffe27a'; x.fillRect(w * 0.66, h * 0.24, w * 0.31, h * 0.42);
        tx(x, LL('同事的留言：', 'A colleague says:'), w * 0.68, h * 0.34, h * 0.06, '#7a5a1a', 900);
        [LL('4 行一模一样，', '4 lines the same?'), LL('用循环包起来，', 'Wrap them in a loop:'), LL('又短又清楚！', 'short and clear!')].forEach((s, i) => tx(x, s, w * 0.68, h * (0.44 + i * 0.08), h * 0.055, '#5a3b1a', 700));
      } });
      step(-6.0, -16.82, LL('④ 代码评审', '④ Code Review'), '#9b6fe0');
      { const s = K.sofa(-6.0, -12.6, { ry: Math.PI, w: 2.4, color: '#e8694f' });
        seatPerson(s, -0.55, 0, P.j, { turn: 0.15 }, 0.53, -0.25); seatPerson(s, 0.55, 0, { ...P.h, outfit: '#3cae6e' }, { nod: 0.08, tilt: 0.1 }, 0.53, -0.25); }
      T.stander(-9.0, -15.6, 0.5, { skin: 1, hair: 'bun', hairColor: 0, outfit: '#4d8ff0', pants: 0, hold: 'tablet' }, { turn: 0.5 });
      K.table(-9.0, -11.6, { r: 0.4, h: 0.45, color: '#fbfaf6' });
      for (const [x, z, c] of [[-2.6, -13.6, '#f2b632'], [-2.6, -15.2, '#2a9d8f']]) { const b = K.at(x, z); K.P(b, sph(0.55, 14, 10), c, 0, 0.35, 0, { s: [1, 0.65, 1] }); K.round(x, z, 0.5); }
      K.shelf(-10.6, -6.6, { ry: H, w: 2.0, fill: 'books' });
      K.plant(-10.4, -16.4);

      // ⑤ the test lab: phones and tablets of every size, a robot finger tapping a screen, a test list, a bug board
      K.table(4.0, -16.3, { w: 6.0, d: 0.8, h: 0.92, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
        [[0.2, 0.38], [0.18, 0.34], [0.3, 0.42], [0.16, 0.3], [0.4, 0.3], [0.2, 0.4], [0.18, 0.36], [0.26, 0.38]].forEach(([pw, ph], i) => {
          const px = -2.6 + i * 0.74;
          K.P(g, box(pw + 0.04, ph + 0.04, 0.03), '#2b2f3a', px, h + 0.05 + ph / 2, -0.1, { rx: -0.25 });
          K.P(g, box(pw, ph, 0.005), screenMat(['design', 'code', 'chart', 'route'][i % 4], 0.6), px, h + 0.05 + ph / 2, -0.08, { rx: -0.25 });
          K.P(g, box(0.12, 0.04, 0.12), '#9aa3ad', px, h + 0.02, 0.0);
        });
      } });
      K.board(4.0, 1.95, -16.82, { w: 3.4, h: 0.75, draw: (x, w, h) => {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
        tx(x, LL('测试清单', 'Test Checklist'), w * 0.03, h * 0.3, h * 0.22, '#1d3c44', 900);
        [[LL('✔ 正常使用', '✔ Normal use'), '#2f8f4e'], [LL('✔ 断网再连上', '✔ Offline, then back'), '#2f8f4e'], [LL('✘ 输入超长名字：闪退！', '✘ Very long name: it crashes!'), '#e0393e']].forEach(([s, c], i) => tx(x, s, w * (0.03 + (i % 2) * 0.45), h * (0.6 + Math.floor(i / 2) * 0.3), h * 0.18, c, 700));
      } });
      step(4.0, -16.82, LL('⑤ 测试', '⑤ Testing'), '#e8694f');
      { const arm = K.at(7.8, -13.6); K.P(arm, box(1.4, 0.8, 1.0), '#c9ced6', 0, 0.4, 0); K.P(arm, cyl(0.15, 0.2, 0.2, 12), '#f2b632', 0.4, 0.9, -0.2); K.P(arm, box(0.14, 0.8, 0.14), '#f2b632', 0.25, 1.3, -0.2, { rz: 0.45 }); K.P(arm, box(0.12, 0.55, 0.12), '#f2b632', -0.15, 1.6, -0.2, { rz: 1.1 }); K.P(arm, cyl(0.03, 0.02, 0.3, 8), '#3b3f4a', -0.42, 1.38, -0.2);
        K.P(arm, box(0.24, 0.02, 0.4), '#2b2f3a', -0.42, 0.81, -0.2); K.P(arm, box(0.2, 0.005, 0.36), screenMat('design', 0.6), -0.42, 0.823, -0.2); K.solid(7.8, -13.6, 1.4, 1.0); }
      K.desk(1.2, -7.6, { w: 1.8, two: 'code', pc: 'review', chair: false });
      T.worker(6.6, -11.4, 0, [[0, { skin: 0, hair: 'short', hairColor: 0, outfit: '#ff8c42', pants: 0, extra: 'phones' }, { arms: -0.95 }]], { pc: 'chart', two: 'code' });
      K.board(-0.84, 1.6, -14.6, { ry: H, w: 2.4, h: 1.3, draw: (x, w, h) => {
        x.fillStyle = '#fbfbf7'; x.fillRect(0, 0, w, h);
        tx(x, LL('Bug 追踪板', 'Bug Tracker'), w / 2, h * 0.14, h * 0.1, '#1d3c44', 900, 'center');
        [[LL('发现', 'Found'), 3], [LL('修复中', 'Fixing'), 2], [LL('已修好', 'Fixed'), 5]].forEach(([s, n], i) => {
          const cx = w * (i + 0.5) / 3; tx(x, s, cx, h * 0.29, h * 0.08, '#e8694f', 900, 'center', w * 0.31);
          for (let k = 0; k < n; k++) { const bx = cx - w * 0.1 + (k % 2) * w * 0.11, by = h * (0.36 + Math.floor(k / 2) * 0.2); x.fillStyle = i === 2 ? '#b6f0a8' : '#ffe27a'; x.fillRect(bx, by, w * 0.09, h * 0.15); x.fillStyle = '#2b2f3a'; x.beginPath(); x.ellipse(bx + w * 0.045, by + h * 0.075, w * 0.018, h * 0.04, 0, 0, 7); x.fill(); }
        });
      } });

      // ⑤ the self-driving test road: a shuttle stopped at its kerb, a zebra crossing with a test dummy on it, a traffic light,
      // and the screen where the computer shows what its cameras recognise
      T.paint(15.5, -12.6, 13.0, 4.4, '#4f555e', 0.014);
      for (const z of [-14.72, -10.48]) T.paint(15.5, z, 13.0, 0.1, '#f4f4f0');
      for (let x = 9.9; x < 22; x += 1.6) if (x < 17.4 || x > 20.2) T.paint(x, -12.6, 0.9, 0.1, '#f2c14b');
      T.paint(15.5, -10.3, 13.0, 0.2, '#9aa3ad');
      for (let i = 0; i < 5; i++) T.paint(18.8, -14.2 + i * 0.85, 2.2, 0.42, '#f4f4f0');
      T.paint(17.35, -11.5, 0.18, 2.0, '#f4f4f0');
      T.paint(15.5, -15.9, 13.0, 2.2, '#7fbf6a', 0.014);
      K.plant(10.8, -16.2, 1.3); K.plant(20.4, -16.2, 1.3);
      K.board(15.5, 1.3, -16.82, { w: 6.4, h: 1.9, draw: (x, w, h) => { ART.shops(x, w, h); tx(x, LL('测试街区', 'Test Street'), w / 2, h * 0.14, h * 0.1, '#1d3c44', 900, 'center'); } });
      step(15.5, -16.82, LL('⑤ 测试 · 无人驾驶', '⑤ Testing · Self-driving'), '#e8694f', 0, 2.75);
      T.shuttle(11.2, -11.65, [
        ['rear', -0.45, { skin: 2, hair: 'long', hairColor: 0, outfit: '#2f8f86', pants: 0, hold: 'tablet' }, { nod: 0.25, arms: -0.9 }],
        ['front', 0.45, { skin: 1, hair: 'short', hairColor: '#d9d4cc', outfit: '#9b6fe0', pants: 4, extra: 'glasses' }, { turn: 0.4 }],
      ]);
      T.cutout(18.8, -13.3, (x, w, h) => {
        // a grown-up and a child crossing, holding hands
        const fig = (cx, s, c) => {
          x.fillStyle = '#f2c9a0'; x.beginPath(); x.arc(cx, h * (1 - 0.86 * s), w * 0.09 * s, 0, 7); x.fill();
          x.fillStyle = c; x.fillRect(cx - w * 0.12 * s, h * (1 - 0.76 * s), w * 0.24 * s, h * 0.36 * s);
          x.fillStyle = '#34405e'; x.fillRect(cx - w * 0.1 * s, h * (1 - 0.4 * s), w * 0.08 * s, h * 0.4 * s); x.fillRect(cx + w * 0.02 * s, h * (1 - 0.4 * s), w * 0.08 * s, h * 0.4 * s);
        };
        fig(w * 0.36, 1, '#e8694f'); fig(w * 0.74, 0.6, '#f2b632');
        x.fillStyle = '#e8694f'; x.fillRect(w * 0.46, h * 0.5, w * 0.2, h * 0.04);
      });
      T.cone(12.0, -14.3); T.cone(14.0, -14.3); T.cone(16.0, -14.3);
      { const g = K.at(21.0, -10.0); K.P(g, cyl(0.06, 0.06, 3.0, 10), '#3b3f4a', 0, 1.5, 0); K.P(g, cyl(0.2, 0.2, 0.05, 12), '#3b3f4a', 0, 0.025, 0);
        K.P(g, box(0.3, 0.9, 0.34), '#2b2f3a', -0.2, 2.5, 0);
        ['#ff3b2f', '#4a3b1a', '#1f3b2a'].forEach((c, i) => K.P(g, sph(0.1, 12, 8), i ? c : glowMat('#ff3b2f', 1), -0.36, 2.78 - i * 0.28, 0));
        K.P(g, box(0.34, 0.36, 0.26), '#2b2f3a', 0, 1.8, -0.18); K.P(g, box(0.22, 0.24, 0.02), glowMat('#5fd38d', 0.9), 0, 1.8, -0.315);
        K.round(21.0, -10.0, 0.15); }
      T.poleSign(10.6, -9.6, LL('接驳车站', 'Shuttle Stop'), '#2bb3a3');
      K.board(21.84, 1.75, -6.2, { ry: -H, w: 3.0, h: 1.7, glow: 0.4, draw: (x, w, h) => {
        x.save(); x.scale(w / 256, h * 0.86 / 160); SCREEN.detect(x, 256, 160); x.restore();
        x.fillStyle = '#16233a'; x.fillRect(0, h * 0.86, w, h * 0.14);
        tx(x, LL('摄像头画面 · 人工智能识别中', 'Camera View · AI Spotting Things'), w / 2, h * 0.96, h * 0.08, '#9fd8ff', 900, 'center');
      } });

      // ⑥ the data centre: racks of servers, the cooling, and the release that sends the new version out to everyone
      for (const z of [6.0, 4.4]) for (const x of [11.9, 12.7, 13.5, 19.3, 20.1, 20.9]) T.rack(x, z);
      for (const z of [-1.4, -3.0]) for (const x of [11.9, 12.7, 13.5]) T.rack(x, z);
      K.machine(21.4, 1.5, { ry: -H, w: 1.6, h: 2.0, d: 0.8, color: '#d9dde2', panel: '#7fd1ff' });
      K.board(20.0, 1.65, -3.84, { w: 3.4, h: 1.6, glow: 0.35, draw: (x, w, h) => {
        x.fillStyle = '#10303a'; x.fillRect(0, 0, w, h);
        tx(x, LL('发布 · 版本 2.0', 'Release · Version 2.0'), w * 0.04, h * 0.15, h * 0.1, '#ffffff', 900);
        [[LL('打包', 'Build'), 1], [LL('测试通过', 'Tests passed'), 1], [LL('先给 5% 用户', 'First 5% of users'), 1], [LL('给全部用户', 'All users'), 0]].forEach(([s, ok], i) => {
          const y = h * (0.3 + i * 0.13); x.fillStyle = ok ? '#5fd38d' : '#ffd27a'; x.beginPath(); x.arc(w * 0.07, y - h * 0.03, h * 0.035, 0, 7); x.fill();
          tx(x, `${s}${ok ? '  ✔' : '  …'}`, w * 0.12, y, h * 0.075, ok ? '#d7f5e0' : '#ffd27a', 700);
        });
        x.fillStyle = '#2b4a55'; x.fillRect(w * 0.04, h * 0.84, w * 0.92, h * 0.08); x.fillStyle = '#5fd38d'; x.fillRect(w * 0.04, h * 0.84, w * 0.92 * 0.87, h * 0.08);
        tx(x, '87%', w * 0.96, h * 0.79, h * 0.08, '#ffd27a', 900, 'right');
      } });
      step(20.0, -3.84, LL('⑥ 发布上线', '⑥ Release'), '#2a9d8f');
      { const g = K.at(21.2, -2.6); K.P(g, box(0.6, 1.0, 0.5), '#3b4a5f', 0, 0.5, 0); K.P(g, box(0.64, 0.05, 0.56), '#2b2f3a', 0, 1.02, 0, { rx: 0.2 }); K.P(g, cyl(0.1, 0.1, 0.05, 16), glowMat('#5fd38d', 0.9), 0, 1.07, 0.05); K.solid(21.2, -2.6, 0.6, 0.5); }

      // the security centre: a wall of screens watching for trouble, an analyst at work
      K.board(21.84, 1.75, 12.2, { ry: -H, w: 5.2, h: 2.1, glow: 0.4, draw: (x, w, h) => {
        x.fillStyle = '#0f1b2a'; x.fillRect(0, 0, w, h);
        SCREEN.map(x, w * 0.5, h);
        x.fillStyle = '#0f1b2a'; x.fillRect(w * 0.52, 0, w * 0.48, h);
        tx(x, LL('今天已经拦下', 'Blocked today'), w * 0.55, h * 0.18, h * 0.07, '#9fd8ff', 700);
        tx(x, LL('1,024 次', '1,024'), w * 0.55, h * 0.34, h * 0.13, '#5fd38d', 900); tx(x, LL('可疑的登录', 'suspicious logins'), w * 0.55, h * 0.45, h * 0.07, '#9fd8ff', 700);
        tx(x, LL('37 封骗人的邮件', '37 scam emails'), w * 0.55, h * 0.62, h * 0.08, '#ffd27a', 900);
        tx(x, LL('系统状态：安全 ✔', 'System: Safe ✔'), w * 0.55, h * 0.84, h * 0.08, '#5fd38d', 900);
      } });
      K.board(21.84, 2.95, 12.2, { ry: -H, w: 3.2, h: 0.4, text: LL('网络安全 · 24 小时守护', 'Cyber Security · On Guard 24/7'), bg: '#24365e', fg: '#ffffff' });
      T.worker(19.6, 12.2, -H, [[-0.5, { skin: 2, hair: 'short', hairColor: 0, outfit: '#24365e', pants: 0, extra: 'headset' }, { arms: -1.0, nod: 0.05 }], [0.5, null]], { w: 2.2, two: 'shield', pc: 'cctv', color: '#3b4a5f' });
      K.plant(21.4, 16.4);

      // the pantry: coffee, a game of ping-pong at lunch, a sofa to read on, and the board for the 9:30 stand-up
      K.counter(-17.6, -16.45, { w: 4.6, d: 0.7, color: '#c9a66b', top: '#f4f1ea' });
      { const g = K.at(-18.8, -16.45); K.P(g, box(0.5, 0.6, 0.45), '#3b3f4a', 0, 1.39, 0); K.P(g, box(0.2, 0.06, 0.04), glowMat('#ffd27a', 0.8), 0, 1.55, 0.23); K.P(g, cyl(0.05, 0.04, 0.09, 10), '#ffffff', 0, 1.14, 0.12);
        for (let i = 0; i < 4; i++) K.P(g, cyl(0.045, 0.04, 0.09, 10), ['#4d8ff0', '#e8694f', '#f2b632', '#ffffff'][i], 0.6 + i * 0.14, 1.14, 0.05);
        K.P(g, sph(0.2, 12, 8), '#f4f1ea', 2.0, 1.15, 0, { s: [1, 0.4, 1] }); for (const [fx, c] of [[1.95, '#e8694f'], [2.08, '#f2b632'], [2.0, '#5aac5f']]) K.P(g, sph(0.07, 10, 8), c, fx, 1.25, fx === 2.0 ? 0.08 : -0.03); }
      K.fridge(-21.4, -16.4);
      T.stander(-18.8, -15.55, Math.PI, { skin: 3, hair: 'short', hairColor: 0, outfit: '#5aac5f', pants: 0, hold: 'cup' }, { arms: -0.5, turn: -0.3 });
      T.table(-14.6, -13.2, [['w', { skin: 1, hair: 'long', hairColor: 0, outfit: '#e85d9a', pants: 1 }, { turn: 0.3 }, 'kopi']]);
      { const s = K.sofa(-21.4, -9.4, { ry: H, w: 2.2, color: '#5aac5f' }); seatPerson(s, 0, 0, { skin: 4, hair: 'spiky', hairColor: 0, outfit: '#f2b632', pants: 3, hold: 'book' }, { nod: 0.35, arms: -0.95 }, 0.53, -0.25); }
      { const g = K.at(-16.4, -9.0); K.P(g, box(2.74, 0.06, 1.52), '#2f7d4f', 0, 0.76, 0); K.P(g, box(2.74, 0.065, 0.03), '#ffffff', 0, 0.76, 0); K.P(g, box(0.02, 0.16, 1.6), '#f4f4f0', 0, 0.87, 0);
        for (const sx of [-1.1, 1.1]) for (const sz of [-0.6, 0.6]) K.P(g, box(0.06, 0.73, 0.06), '#3b3f4a', sx, 0.365, sz);
        for (const [px, c] of [[-0.8, '#e0393e'], [0.9, '#2b2f3a']]) { K.P(g, cyl(0.08, 0.08, 0.015, 14), c, px, 0.8, 0.3); K.P(g, box(0.03, 0.015, 0.1), '#c08a5a', px, 0.8, 0.42); }
        K.P(g, sph(0.02, 8, 6), '#ffffff', 0.2, 0.81, -0.3); K.solid(-16.4, -9.0, 2.74, 1.52); }
      K.board(-21.84, 1.6, -13.6, { ry: H, w: 2.6, h: 1.4, draw: (x, w, h) => {
        x.fillStyle = '#fffdf3'; x.fillRect(0, 0, w, h);
        tx(x, LL('09:30 每日站会', '09:30 Daily Stand-up'), w * 0.05, h * 0.18, h * 0.12, '#1d3c44', 900);
        tx(x, LL('每人一分钟，站着说：', 'One minute each, standing up:'), w * 0.05, h * 0.34, h * 0.08, '#5d6d7e', 700);
        [LL('① 昨天做了什么？', '① What did I do yesterday?'), LL('② 今天要做什么？', '② What will I do today?'), LL('③ 遇到什么困难？', '③ Am I stuck on anything?')].forEach((s, i) => tx(x, s, w * 0.08, h * (0.52 + i * 0.16), h * 0.09, '#4d8ff0', 700));
      } });
      K.plant(-11.6, -16.3); K.bin(-11.6, -14.9);
    },
    // the shuttle's ramp climbs to its low floor, 0.3 m up
    lift: (x, z) => (Math.abs(x - 13.5) < 0.7 && z > -10.55 && z < -9.55 ? 0.3 * (-9.55 - z)
      : x >= 11.2 && x <= 15.8 && z >= -12.75 && z <= -10.55 ? 0.3 : 0),
    spots: {
      start: [0, 14.8, Math.PI],
      mentor: [-9.9, -1.2, H],
      staff: { pm: [-19.6, 8.5, 0.3], ux: [-14.3, 4.6, 0.6], dev: [7.0, -0.9, 0], tester: [3.0, -14.6, 0], ai: [20.3, -8.4, -H], av: [15.2, -9.0, 0], ops: [19.2, -1.8, 0], cyber: [16.4, 10.4, 0.4], data: [-6.0, 8.5, 0] },
      guests: { student: [3.0, 9.4], aunty: [-12.8, 3.6] },
      knows: { algo: [-2.8, -1.4, 0], bug: [4.0, -12.0, 0], cloud: [19.6, 1.8, 0], safe: [13.4, 14.6, 0] },
      posts: [[-8.0, -2.55, Math.PI], [1.2, -6.65, Math.PI], [-6.0, -14.9, Math.PI], [-20.5, 13.2, -H]],
    },
  },

  eco: {
    // a NEWater factory, laid out along the journey of a drop of water, round the control room in the middle:
    // ① treated used water arrives from the water reclamation plant → ② microfiltration → ③ reverse osmosis
    // → ④ ultraviolet disinfection → ⑤ the laboratory tests it → ⑥ the pump house sends it to the factories
    // → ⑦ some tops up the reservoir, where a sampling boat and robot swans keep checking the water.
    // The control room watches every step, day and night; the visitor centre tells the whole story.
    size: [44, 34], door: 0, wall: '#eaf3f4', outer: 'glass', accent: '#1d9a9a',
    rooms: [
      [LL('访客中心', 'Visitor Centre'), -11, 7, 11, 17, 'stone', '#e1edef'], [LL('进水池', 'Intake Pool'), -22, 7, -11, 17, 'grid', '#c9d2d4'],
      [LL('微过滤', 'Microfiltration'), -22, -4, -11, 7, 'grid', '#c5d1d4'], [LL('中央控制室', 'Control Room'), -11, -4, 11, 7, 'carpet', '#4d5e6e'],
      [LL('反渗透', 'Reverse Osmosis'), -22, -17, -11, -4, 'grid', '#c1cbd6'], [LL('紫外线消毒', 'UV Disinfection'), -11, -17, 0, -4, 'grid', '#cdc8de'],
      [LL('化验室', 'Lab'), 0, -17, 11, -4, 'tile', '#e4edf0'], [LL('送水泵房', 'Pump House'), 11, -17, 22, -4, 'grid', '#c9d3cc'],
      [LL('水质监测船', 'Water Testing Boat'), 14.9, 3.6, 21, 6.0, 'none', ''], [LL('蓄水池', 'Reservoir'), 11, -4, 22, 17, 'stone', '#d3dbc6'],
    ],
    walls: [
      [-22, 7, 11, 7, -16.5, 0], [-11, 7, -11, 17, 12], [11, -4, 11, 17, 1.5, 12], [-11, -4, -11, 7, 1.5],
      [-22, -4, 22, -4, -16.5, 7.5, 12.75], [-11, -17, -11, -4, -10.5], [0, -17, 0, -4, -10.5], [11, -17, 11, -4, -10.5],
    ],
    glass: [[-11, 7, 11, 7], [-11, -4, -11, 7], [11, -4, 11, 17]],
    // the jetty's deck (up a short ramp from the bank), the gangway and the boat's deck are 0.3 above the floor
    lift: (x, z) => (x >= 13.8 && x <= 20.5 && z >= 6.2 && z <= 8.2 ? (x < 14.8 ? 0.3 * (x - 13.8) : 0.3)
      : x >= 14.9 && x <= 21 && z >= 3.6 && z < 6.2 ? 0.3 : 0),
    props(K) {
      const Wb = waterBits(K), tx = Wb.text;
      const step = (x, z, text, bg, ry = 0, y = 2.8) => K.board(x, y, z, { ry, w: 3.2, h: 0.5, text, bg, fg: '#ffffff' });
      const C = ['#6b8a9a', '#4d8ff0', '#3a6ea5', '#8f7dff', '#e9a21f', '#2a9d8f', '#5aac5f'], NAMES = [LL('进水', 'Intake'), LL('微过滤', 'Filter'), LL('反渗透', 'RO'), LL('紫外线', 'UV'), LL('化验', 'Lab'), LL('送水', 'Pump'), LL('蓄水池', 'Reservoir')];
      const kid = (skin, hair) => ({ skin, hair, hairColor: 0, outfit: '#ffffff', pants: '#2a4d8f', age: 'kid' });
      const D = {
        hat: { skin: 2, hair: 'short', hairColor: 0, outfit: '#2f4f7f', pants: '#1f2a3a', head: 'helmet', hat: '#ffffff', vest: '#ff8a1e', hold: 'flask' },
        hat2: { skin: 4, hair: 'short', hairColor: 0, outfit: '#4f86c6', pants: '#26313d', head: 'helmet', hat: '#f2c230', hold: 'tablet' },
        valve: { skin: 1, hair: 'short', hairColor: 0, outfit: '#2d6e5e', pants: '#26313d', head: 'helmet', hat: '#ffffff', vest: '#d4f046' },
        mech: { skin: 3, hair: 'short', hairColor: 0, outfit: '#2f4f7f', pants: '#2f4f7f' },
        eng: { skin: 0, hair: 'long', hairColor: 1, outfit: '#d7e6f5', pants: '#34405e', vest: '#f2e14b', hold: 'clipboard' },
        labA: { skin: 1, hair: 'bun', hairColor: 0, outfit: '#9fd4c9', pants: '#3d4f5c', coat: '#ffffff', extra: 'glasses' },
        labB: { skin: 4, hair: 'short', hairColor: 0, outfit: '#d7e6f5', pants: '#34405e', coat: '#ffffff' },
        opA: { skin: 1, hair: 'short', hairColor: 0, outfit: '#4f86c6', pants: '#2b3445', extra: 'headset' },
        opB: { skin: 2, hair: 'long', hairColor: 0, outfit: '#1d9a9a', pants: '#2b3445', extra: 'headset' },
        opC: { skin: 3, hair: 'none', head: 'tudung', hat: '#3a6ea5', outfit: '#f4f1ea', pants: '#2b3445' },
        helm: { skin: 2, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#26313d', head: 'peak', hat: '#1d3c66', vest: '#ff8a1e' },
        sci: { skin: 1, hair: 'long', hairColor: 0, outfit: '#e8694f', pants: '#34405e', vest: '#ff8a1e', hold: 'tablet' },
        deck: { skin: 4, hair: 'bun', hairColor: 0, outfit: '#2a9d8f', pants: '#26313d', vest: '#ff8a1e', head: 'cap', hat: '#1d9a9a' },
        gramp: { skin: 1, hair: 'short', hairColor: '#cfcfcf', outfit: '#f2b632', pants: '#5d6d7e' },
        grandkid: { skin: 1, hair: 'twin', hairColor: 0, outfit: '#e85d9a', pants: '#2a4d8f', age: 'kid' },
      };

      // the visitor centre: the four taps, a giant drop, a model of the plant, NEWater to taste, a class watching the journey
      const ft = K.at(-6.2, 7.6);
      K.P(ft, box(6.4, 2.4, 0.3), '#1d9a9a', 0, 1.2, 0);
      [LL('本地集水', 'Local Catchment'), LL('进口水', 'Imported Water'), LL('新生水', 'NEWater'), LL('淡化海水', 'Desalinated Water')].forEach((s, i) => {
        const x = -2.4 + i * 1.6;
        K.P(ft, box(0.12, 0.12, 0.4), '#c9d0d6', x, 1.5, 0.3); K.P(ft, cyl(0.05, 0.05, 0.2, 8), '#c9d0d6', x, 1.38, 0.45);
        K.P(ft, sph(0.08, 10, 8), Wb.dropM, x, 1.1, 0.45, { s: [1, 1.4, 1] });
        K.P(ft, box(0.6, 0.1, 0.4), '#e9eef0', x, 0.85, 0.35);
        sign(ft, s, 1.4, 0.32, x, 0.5, 0.16, { bg: ['#4f9d5a', '#e9a21f', '#4d8ff0', '#9b6fe0'][i], fg: '#ffffff' });
      });
      sign(ft, LL('四大水喉', 'Four National Taps'), 3, 0.5, 0, 2.15, 0.16, { bg: '#ffffff', fg: '#1d9a9a' });
      K.solid(-6.2, 7.75, 6.4, 0.9);
      {
        const dm = soft({ color: '#7fd1ff', transparent: true, opacity: 0.75, roughness: 0.1 }), d = K.at(-8.4, 14.6);
        K.P(d, sph(1.0, 24, 18), dm, 0, 1.2, 0); K.P(d, new THREE.ConeGeometry(0.7, 1.2, 24), dm, 0, 2.4, 0); K.P(d, cyl(1.1, 1.2, 0.2, 24), '#e9eef0', 0, 0.1, 0);
        for (const s of [-1, 1]) K.P(d, sph(0.09, 10, 8), '#1d3c44', s * 0.28, 1.38, 0.93);
        K.P(d, new THREE.TorusGeometry(0.22, 0.035, 6, 14, Math.PI), '#1d3c44', 0, 1.12, 0.95, { rz: Math.PI });
        K.round(-8.4, 14.6, 1.1);
      }
      K.table(-4.4, 12.6, { w: 3.0, d: 1.6, h: 0.85, color: '#e9eef0', items: (g, h) => {
        for (let i = 0; i < 3; i++) K.P(g, cyl(0.22, 0.22, 0.4, 14), '#cfd8dc', -1.0 + i * 0.6, h + 0.2, -0.35);
        K.P(g, cyl(0.05, 0.05, 2.6, 8), '#7fb8c9', 0, h + 0.12, 0.3, { rz: H });
        K.P(g, cyl(0.07, 0.07, 0.6, 10), '#c9d0d6', 0.9, h + 0.12, -0.3, { rz: H });
        K.P(g, box(0.5, 0.02, 0.05), Wb.uvM, 0.9, h + 0.2, -0.24);
        K.P(g, box(0.5, 0.04, 0.4), soft({ color: '#3f8fb0', roughness: 0.2 }), 0.95, h + 0.03, 0.4);
        sign(g, LL('新生水厂模型', 'NEWater Plant Model'), 1.0, 0.2, -0.6, h + 0.1, 0.7, { bg: '#1d9a9a', fg: '#ffffff' });
      } });
      {
        // bottles of NEWater for visitors to taste
        K.counter(-5.6, 16.2, { w: 2.4, d: 0.6, color: '#e9eef0', band: '#1d9a9a', ry: Math.PI });
        const bt = K.at(-5.6, 16.2, Math.PI);
        for (let i = 0; i < 10; i++) { const bx = -0.9 + (i % 5) * 0.45, bz = -0.1 + Math.floor(i / 5) * 0.22; K.P(bt, cyl(0.055, 0.055, 0.24, 10), '#bfe6f5', bx, 1.24, bz); K.P(bt, cyl(0.03, 0.03, 0.05, 8), '#1d9a9a', bx, 1.385, bz); }
        sign(bt, LL('新生水 · 欢迎品尝', 'NEWater · Have a Taste'), 1.8, 0.3, 0, 0.7, 0.31, { bg: '#1d9a9a', fg: '#ffffff' });
      }
      Wb.poster(6.4, 7.95, 0, 3.6, 1.6, (x, w, h) => {
        x.fillStyle = '#f2fbfc'; x.fillRect(0, 0, w, h);
        tx(x, LL('一滴水的旅程', "A Water Drop's Journey"), w / 2, h * 0.17, h * 0.13, '#145c66', 900, 'center');
        const cw = w / 7;
        NAMES.forEach((s, i) => {
          const cx = cw * (i + 0.5), cy = h * 0.45;
          x.fillStyle = C[i]; x.beginPath(); x.arc(cx, cy, h * 0.1, 0, 7); x.fill();
          tx(x, String(i + 1), cx, cy + h * 0.04, h * 0.11, '#ffffff', 900, 'center');
          tx(x, s, cx, h * 0.69, h * 0.085, '#1d3c44', 700, 'center', cw * 0.94);
          if (i < 6) { x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(cx + cw * 0.36, cy - h * 0.035); x.lineTo(cx + cw * 0.36 + h * 0.05, cy); x.lineTo(cx + cw * 0.36, cy + h * 0.035); x.fill(); }
        });
        x.strokeStyle = '#7fb8c9'; x.lineWidth = 4; x.setLineDash([10, 8]);
        x.beginPath(); x.moveTo(cw * 6.5, h * 0.76); x.lineTo(cw * 6.5, h * 0.84); x.lineTo(cw * 0.5, h * 0.84); x.lineTo(cw * 0.5, h * 0.78); x.stroke(); x.setLineDash([]);
        tx(x, LL('用过的水，变回干净的新生水', 'Used water becomes clean NEWater'), w / 2, h * 0.96, h * 0.075, '#5d6d7e', 700, 'center');
      });
      for (const [z, kids] of [[10.0, [[0, kid(0, 'twin')], [1, kid(3, 'short')], [3, kid(4, 'bun')]]], [11.4, [[1, kid(1, 'spiky')], [3, kid(2, 'long')]]]]) {
        const g = K.seats(6.4, z, { n: 5, ry: Math.PI, color: '#1d9a9a' });
        for (const [i, look] of kids) seatPerson(g, -1.24 + i * 0.62, 0, look, { turn: -0.25 }, 0.5, -0.205);
      }
      K.plant(-2.6, 16.2); K.plant(2.6, 16.2); K.plant(10.2, 7.8);

      // ① intake: treated used water from the water reclamation plant comes in through a big pipe
      step(-21.86, 9.4, LL('① 进水 · 来自水回收厂', '① Intake · From Water Reclamation'), C[0], H);
      K.board(-21.86, 1.5, 9.4, { ry: H, w: 3.2, h: 1.6, draw: (x, w, h) => {
        x.fillStyle = '#dff3fb'; x.fillRect(0, 0, w, h * 0.34); x.fillStyle = '#c9a66b'; x.fillRect(0, h * 0.34, w, h * 0.66);
        x.fillStyle = '#7aa35a'; x.fillRect(0, h * 0.32, w, h * 0.04);
        for (let i = 0; i < 3; i++) {
          const hx = w * (0.05 + i * 0.13);
          x.fillStyle = ['#f2b632', '#e8694f', '#4d8ff0'][i]; x.fillRect(hx, h * 0.17, w * 0.09, h * 0.15);
          x.fillStyle = '#7a4a2a'; x.beginPath(); x.moveTo(hx - 4, h * 0.17); x.lineTo(hx + w * 0.045, h * 0.07); x.lineTo(hx + w * 0.09 + 4, h * 0.17); x.fill();
          x.strokeStyle = '#7a8a99'; x.lineWidth = 5; x.beginPath(); x.moveTo(hx + w * 0.045, h * 0.34); x.lineTo(hx + w * 0.045, h * 0.7); x.stroke();
        }
        x.fillStyle = '#5d6d7e'; x.fillRect(w * 0.04, h * 0.68, w * 0.64, h * 0.12); x.fillStyle = '#7fb8c9'; x.fillRect(w * 0.04, h * 0.715, w * 0.64, h * 0.05);
        x.strokeStyle = '#7fb8c9'; x.lineWidth = 6; x.beginPath(); x.moveTo(w * 0.66, h * 0.74); x.lineTo(w * 0.7, h * 0.74); x.lineTo(w * 0.7, h * 0.28); x.stroke();
        x.fillStyle = '#e9eef0'; x.fillRect(w * 0.62, h * 0.14, w * 0.15, h * 0.18); x.fillRect(w * 0.82, h * 0.14, w * 0.15, h * 0.18);
        x.fillStyle = '#1d9a9a'; x.fillRect(w * 0.82, h * 0.14, w * 0.15, h * 0.04);
        x.strokeStyle = '#4d8ff0'; x.lineWidth = 5; x.beginPath(); x.moveTo(w * 0.77, h * 0.25); x.lineTo(w * 0.82, h * 0.25); x.stroke();
        tx(x, LL('家里', 'Homes'), w * 0.18, h * 0.05 + 12, 15, '#1d3c44', 700, 'center');
        tx(x, LL('下水道', 'Sewers'), w * 0.2, h * 0.56, 14, '#ffffff', 700, 'center');
        tx(x, LL('深层隧道', 'Deep Tunnel'), w * 0.36, h * 0.92, 16, '#ffffff', 900, 'center');
        tx(x, LL('水回收厂', 'Reclamation'), w * 0.695, h * 0.44, 14, '#1d3c44', 700, 'center', w * 0.17);
        tx(x, LL('新生水厂', 'NEWater'), w * 0.895, h * 0.44, 14, '#145c66', 900, 'center', w * 0.16);
      } });
      Wb.pool(-18.2, 13.8, 6.0, 4.0, 1.0, Wb.wave(5.6, 3.6));
      K.pipe(-22, 0.7, 13.8, -20.9, 0.7, 13.8, 0.42, '#8a9099');
      for (const r of [0.5, 0.9]) K.P(K.at(-20.4, 13.8), new THREE.RingGeometry(r, r + 0.06, 28), soft({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }), 0, 0.86, 0, { rx: -H, noShadow: true });
      sign(K.at(-15.19, 13.8, H), LL('进水池 · 来自水回收厂的处理水', 'Intake Pool · Treated Used Water'), 2.8, 0.36, 0, 0.6, 0, { bg: C[0], fg: '#ffffff' });
      K.pipe(-19.6, 0.2, 11.6, -19.6, 2.8, 11.6, 0.2, '#7fb8c9'); K.round(-19.6, 11.6, 0.22);
      K.pipe(-19.6, 2.8, 11.6, -19.6, 2.8, 5.2, 0.2, '#7fb8c9');
      K.machine(-12.6, 8.2, { w: 1.4, h: 1.0, d: 1.0, color: '#4d8ff0', panel: '#ffd27a' });
      K.machine(-12.6, 16.1, { w: 1.4, h: 1.0, d: 1.0, color: '#4d8ff0', panel: '#ffd27a', ry: Math.PI });
      Wb.stander(-17.2, 11.1, 0, D.hat, { arms: -0.55, nod: 0.35 });

      // ② microfiltration: water passes through membranes with tiny holes; air is pumped in now and then to check none has torn
      step(-13.3, -3.86, LL('② 微过滤 · 挡住细小颗粒和细菌', '② Microfiltration · Stops Tiny Bits & Bacteria'), C[1]);
      Wb.mfRack(-19.6, 1.5, 2.6, 7.4);
      sign(K.tank(-12.4, -2.6, { r: 0.85, h: 2.2, band: '#4d8ff0' }), LL('反冲洗水箱', 'Backwash Tank'), 1.0, 0.24, 0, 1.2, 0.87, { bg: '#4d8ff0', fg: '#ffffff' });
      K.pipe(-18.3, 2.4, -2.6, -13.25, 2.4, -2.6, 0.12, '#4d8ff0');
      K.pipe(-20.15, 2.6, -2.2, -20.15, 2.6, -14.9, 0.16, '#3a6ea5');
      Wb.stander(-17.6, 3.4, -H, D.hat2, { arms: -0.6, nod: 0.2 });

      // ③ reverse osmosis: high-pressure pumps squeeze the water through membranes so fine even salt cannot pass
      step(-11.14, -6.4, LL('③ 反渗透 · 加压挤过超细的膜', '③ Reverse Osmosis · Squeezed Through'), C[2], -H);
      Wb.roRack(-17.2, -15.6, 5.6); Wb.roRack(-17.2, -12.8, 5.6);
      for (const z of [-15.6, -12.8]) K.pipe(-20.15, 2.6, z, -19.6, 2.16, z, 0.1, '#3a6ea5');
      Wb.hpPump(-20.6, -9.4); Wb.hpPump(-20.6, -6.4);
      for (const z of [-9.4, -6.4]) K.pipe(-20.15, 2.0, z, -20.15, 2.6, z, 0.1, '#3a6ea5');
      Wb.mechanic(-18.95, -9.4, H, D.mech);
      { const tb = K.at(-18.4, -8.4, 0.3); K.P(tb, box(0.5, 0.25, 0.25), '#e0393e', 0, 0.125, 0); K.P(tb, box(0.3, 0.05, 0.04), '#2b2f3a', 0, 0.29, 0); K.round(-18.4, -8.4, 0.3); }
      K.pipe(-14.6, 2.75, -14.2, 17.8, 2.75, -14.2, 0.16, '#7fb8c9');

      // ④ ultraviolet: strong violet light leaves any germ that slipped through unable to multiply
      step(-0.14, -6.4, LL('④ 紫外线消毒 · 让病菌没法繁殖', '④ UV Light · Stops Germs Multiplying'), C[3], -H);
      Wb.uv(-5.8, -15.6); Wb.uv(-5.8, -13.2);
      Wb.analyzers(-6.2, -4.45, Math.PI);
      Wb.stander(-4.2, -11.9, Math.PI, D.eng, { arms: -0.3, nod: 0.25 });

      // ⑤ the laboratory: samples from every step and from the reservoir are tested, by hand and under the microscope
      step(10.86, -7.0, LL('⑤ 化验室 · 天天检验水样', '⑤ Lab · Tests Samples Every Day'), C[4], -H);
      K.table(5.0, -15.6, { w: 5.0, d: 1.0, h: 0.92, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
        for (let i = 0; i < 6; i++) { K.P(g, cyl(0.045, 0.045, 0.2, 10), '#e9f6fa', -2.0 + i * 0.16, h + 0.16, -0.25); K.P(g, cyl(0.04, 0.04, 0.1, 10), ['#7fd1ff', '#5fd38d', '#ffd27a'][i % 3], -2.0 + i * 0.16, h + 0.11, -0.25); }
        K.P(g, box(1.1, 0.06, 0.2), '#9aa3ad', -1.6, h + 0.03, -0.25);
        for (let i = 0; i < 3; i++) { K.P(g, new THREE.ConeGeometry(0.12, 0.22, 14), soft({ color: '#bfe9f2', transparent: true, opacity: 0.8 }), -0.5 + i * 0.4, h + 0.11, 0.1); K.P(g, cyl(0.07, 0.1, 0.06, 12), Wb.dropM, -0.5 + i * 0.4, h + 0.03, 0.1); }
        K.P(g, box(0.36, 0.1, 0.26), '#3b3f4a', 0.9, h + 0.05, 0);
        K.screen(g, 'chart', 0.24, 0.14, 0.9, h + 0.2, -0.05);
        K.P(g, cyl(0.012, 0.012, 0.3, 6), '#2b2f3a', 0.65, h + 0.15, 0.1);
        K.monitor(g, 1.9, h, -0.2, 'chart', 0.45);
      } });
      K.shelf(5.0, -16.72, { w: 4.4, h: 2.0, d: 0.45, color: '#e9eef0', fill: 'bottles' });
      K.table(10.3, -15.0, { w: 1.0, d: 2.6, h: 0.92, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
        Wb.microscope(g, -0.25, h, 0.4, -H);
        for (let i = 0; i < 5; i++) K.P(g, cyl(0.1, 0.1, 0.02, 14), '#e9f6fa', 0.05, h + 0.01 + i * 0.022, -0.6);
        K.P(g, cyl(0.1, 0.1, 0.02, 14), '#f2d6a2', -0.2, h + 0.01, -0.25);
      } });
      Wb.stoolSit(9.35, -14.6, H, D.labA, { arms: -1.0, nod: 0.45 });
      sign(K.machine(1.0, -16.2, { w: 1.4, h: 1.6, d: 0.8, color: '#e9eef0', panel: '#5fd38d' }), LL('培养箱', 'Incubator'), 0.7, 0.2, 0, 1.4, 0.41, { bg: '#2a9d8f', fg: '#ffffff' });
      Wb.hood(2.4, -4.5, Math.PI);
      K.fridge(4.4, -4.5, { ry: Math.PI });
      Wb.worker(10.2, -6.0, -H, [[0, D.labB]], { w: 1.6, pc: 'chart' });
      K.shelf(0.35, -6.0, { ry: H, w: 2.2, h: 1.6, color: '#e9eef0', fill: 'bottles' });

      // ⑥ the pump house: NEWater waits in a clear-water tank, then pumps send it through pipes to the factories
      step(21.86, -8.0, LL('⑥ 送水 · 送往工厂和蓄水池', '⑥ Pumping · To Factories & Reservoir'), C[5], -H);
      sign(K.tank(19.4, -14.6, { r: 1.6, h: 2.4, band: '#1d9a9a' }), LL('新生水', 'NEWater'), 1.2, 0.36, 0, 1.4, 1.62, { bg: '#1d9a9a', fg: '#ffffff' });
      for (const z of [-10.6, -8.6, -6.6]) { K.machine(20.9, z, { w: 1.4, h: 1.2, d: 1.0, color: '#2a9d8f', panel: '#ffd27a', ry: -H }); K.pipe(20.9, 1.2, z, 20.9, 2.25, z, 0.1, '#7fb8c9'); }
      K.pipe(20.9, 2.25, -12.6, 20.9, 2.25, -5.0, 0.16, '#7fb8c9'); K.pipe(20.9, 2.25, -12.6, 20.2, 2.25, -13.4, 0.16, '#7fb8c9');
      K.pipe(20.9, 2.25, -5.0, 19.5, 2.25, -5.0, 0.16, '#7fb8c9'); K.pipe(19.5, 2.25, -5.0, 19.5, 2.25, -2.9, 0.16, '#7fb8c9');
      K.pipe(18.4, 0.5, -15.8, 18.4, 0.5, -17, 0.2, '#7fb8c9');
      K.board(16.5, 1.5, -16.86, { w: 2.4, h: 0.5, text: LL('送往晶圆厂和工厂 →', 'To Chip Fabs & Factories →'), bg: '#2a9d8f', fg: '#ffffff' });
      K.board(11.14, 1.6, -15.0, { ry: H, w: 2.4, h: 1.4, draw: (x, w, h) => {
        x.fillStyle = '#f4f8f6'; x.fillRect(0, 0, w, h);
        tx(x, LL('新生水管网', 'NEWater Pipes'), w / 2, 22, 18, '#145c66', 900, 'center');
        const hub = [w * 0.2, h * 0.6], ends = [[w * 0.78, h * 0.32, LL('晶圆厂', 'Chip fab')], [w * 0.82, h * 0.62, LL('工厂', 'Factory')], [w * 0.7, h * 0.88, LL('蓄水池', 'Reservoir')]];
        x.strokeStyle = '#4d8ff0'; x.lineWidth = 6;
        for (const [ex, ey] of ends) { x.beginPath(); x.moveTo(...hub); x.lineTo(ex, hub[1]); x.lineTo(ex, ey); x.stroke(); }
        x.fillStyle = '#1d9a9a'; x.beginPath(); x.arc(...hub, 12, 0, 7); x.fill();
        tx(x, LL('水厂', 'Plant'), hub[0], hub[1] + 30, 13, '#1d3c44', 700, 'center');
        for (const [ex, ey, s] of ends) { x.fillStyle = '#2a9d8f'; x.fillRect(ex - 8, ey - 8, 16, 16); tx(x, s, ex + 12, ey + 5, 13, '#1d3c44', 700); }
        x.fillStyle = '#e0393e'; x.beginPath(); x.arc(w * 0.5, hub[1], 9, 0, 7); x.fill(); tx(x, '!', w * 0.5, hub[1] + 5, 13, '#ffffff', 900, 'center');
        tx(x, LL('查漏点', 'Leak check'), w * 0.5, hub[1] - 14, 12, '#e0393e', 700, 'center');
      } });
      Wb.cutaway(15.4, -11.4);
      { const st = K.at(16.6, -8.4); K.P(st, cyl(0.03, 0.03, 1.8, 6), '#c08a5a', 0, 0.9, 0); K.P(st, cyl(0.12, 0.08, 0.12, 10), '#3b3f4a', 0, 1.85, 0); K.round(16.6, -8.4, 0.15); }
      Wb.stander(19.6, -8.6, H, D.valve, { arms: -0.85, nod: 0.2 });

      // ⑦ the reservoir: a bank to walk along, the water, a jetty with the monitoring boat, robot swans, a buoy
      step(16.6, -3.86, LL('⑦ 蓄水池 · 和雨水一起储存', '⑦ Reservoir · Stored with Rainwater'), C[6]);
      K.P(K.at(0, 0), new THREE.PlaneGeometry(7.5, 21), Wb.wave(7.5, 21), 18.25, 0.03, 6.5, { rx: -H, noShadow: true });
      for (const [a, b] of [[-4, 6.2], [8.2, 17]]) K.P(K.at(0, 0), box(0.25, 0.16, b - a), '#b9c0c8', 14.55, 0.08, (a + b) / 2);
      for (const [a, b] of [[-3.8, -0.3], [1.5, 6.1], [8.3, 16.8]]) K.posts(14.38, a, 14.38, b, '#1d9a9a');
      // the water itself is out of bounds, but for the jetty, the gangway and the boat
      K.solid(18.25, -0.2, 7.5, 7.6); K.solid(18.25, 12.6, 7.5, 8.8); K.solid(14.7, 4.9, 0.4, 2.6);
      K.solid(21.25, 7.1, 1.5, 2.2); K.solid(21.5, 4.8, 1.0, 2.4); K.solid(15.4, 6.1, 1.0, 0.2); K.solid(18.9, 6.1, 3.2, 0.2);
      Wb.jetty(13.8, 20.5, 6.2, 8.2, 1.0);
      { const gw = K.at(16.6, 6.1); K.P(gw, box(1.4, 0.05, 0.5), '#9aa3ad', 0, 0.3, 0); for (const s of [-1, 1]) { K.P(gw, box(0.04, 0.6, 0.04), '#b9c0c8', s * 0.68, 0.6, 0); K.P(gw, box(0.04, 0.04, 0.5), '#f2b632', s * 0.68, 0.9, 0); } }
      Wb.boat(14.9, 4.8, { helm: D.helm, sci: D.sci });
      Wb.stander(15.85, 4.35, -2.25, D.deck, { arms: -0.9, nod: 0.3 }, 0.3);
      { const sp = K.at(13.9, 8.7, -H); K.P(sp, cyl(0.04, 0.04, 1.5, 6), '#3b3f4a', 0, 0.75, 0); sign(sp, LL('监测船码头', 'Boat Jetty'), 1.1, 0.3, 0, 1.45, 0.03, { bg: '#1d9a9a', fg: '#ffffff' }); K.round(13.9, 8.7, 0.1); }
      // where the first job is done: a sampling spot on the bank, with a cool box and a long sampling pole
      { const sp = K.at(13.9, -0.7); K.P(sp, box(0.5, 0.36, 0.36), '#3a6ea5', 0, 0.18, 0); K.P(sp, box(0.52, 0.05, 0.38), '#ffffff', 0, 0.38, 0); K.round(13.9, -0.7, 0.3); }
      K.pipe(14.2, 0.05, -1.4, 14.3, 2.3, -1.2, 0.025, '#c08a5a');
      { const sp = K.at(14.2, 1.6, -H); K.P(sp, cyl(0.03, 0.03, 1.1, 6), '#3b3f4a', 0, 0.55, 0); sign(sp, LL('采样点', 'Sampling Point'), 0.6, 0.22, 0, 1.12, 0.03, { bg: C[6], fg: '#ffffff' }); }
      // the outfall: NEWater from the pump house pours in to join the rain
      K.pipe(19.5, 2.25, -2.9, 19.5, 0.75, -2.3, 0.16, '#7fb8c9');
      K.P(K.at(19.5, -2.25), box(0.2, 0.7, 0.2), soft({ color: '#cfefff', transparent: true, opacity: 0.6, depthWrite: false }), 0, 0.4, 0, { noShadow: true });
      K.P(K.at(19.5, -2.25), new THREE.RingGeometry(0.15, 0.4, 20), soft({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), 0, 0.045, 0, { rx: -H, noShadow: true });
      K.board(19.6, 1.3, -3.86, { w: 2.2, h: 0.4, text: LL('新生水注入蓄水池', 'NEWater into Reservoir'), bg: '#2a9d8f', fg: '#ffffff' });
      Wb.swan(17.0, -0.8, 2.2); Wb.swan(18.6, 12.6, 0.8); Wb.swan(20.3, 14.8, -2.4);
      K.board(14.26, 1.2, 12.0, { ry: -H, w: 1.8, h: 0.45, text: LL('机器天鹅 · 边游边测水质', 'Robot Swan · Tests Water as It Swims'), bg: '#1d9a9a', fg: '#ffffff' });
      Wb.buoy(20.4, 1.0);
      { const gp = K.at(15.1, 10.4); K.P(gp, box(0.08, 2.0, 0.08), '#9aa3ad', 0.06, 1.0, 0); }
      K.board(15.04, 1.0, 10.4, { ry: -H, w: 0.26, h: 1.8, draw: (x, w, h) => {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 18; i++) { x.fillStyle = i % 2 ? '#e0393e' : '#1d3c44'; x.fillRect(0, i * h / 18, i % 5 === 0 ? w * 0.8 : w * 0.45, 5); }
      } });
      for (const [x, z] of [[14.9, 13.6], [14.85, 16.2], [14.9, -3.2], [21.4, 16.3], [21.5, -3.3], [21.4, 9.8]]) Wb.reeds(x, z);
      Wb.tree(12.3, 9.4); Wb.tree(13.7, 16.3, 0.9);
      { const g = K.bench(12.3, 15.0, { w: 1.8, ry: H }); seatPerson(g, 0.35, 0, D.gramp, { arms: -0.6, turn: -0.2 }, 0.49, -0.25); seatPerson(g, -0.35, 0, D.grandkid, { arms: -0.5, turn: 0.3 }, 0.49, -0.25); }

      // the control room: the whole plant on a video wall, operators at their consoles, the map of monitoring stations
      K.board(-1.0, 1.75, -3.86, { w: 10, h: 2.7, glow: 0.45, draw: (x, w, h) => {
        x.fillStyle = '#0f2a33'; x.fillRect(0, 0, w, h);
        tx(x, LL('新生水厂 · 实时监控', 'NEWater Plant · Live Monitor'), w * 0.02, h * 0.12, h * 0.075, '#7fd1ff', 900);
        tx(x, LL('● 全厂运行正常', '● All running normally'), w * 0.84, h * 0.12, h * 0.06, '#5fd38d', 700, 'right');
        const vals = [LL('流量 正常', 'Flow OK'), LL('膜压差 低', 'Pressure low'), LL('电导率 低', 'Salts low'), LL('强度 达标', 'Strength OK'), LL('水质 合格', 'Quality pass'), LL('水压 稳定', 'Pressure steady'), LL('水位 正常', 'Level OK')], cw = w * 0.82 / 7, y0 = h * 0.24, bh = h * 0.3;
        NAMES.forEach((s, i) => {
          const bx = w * 0.02 + i * cw;
          x.fillStyle = C[i]; x.fillRect(bx + cw * 0.08, y0, cw * 0.78, bh);
          tx(x, String(i + 1), bx + cw * 0.47, y0 + bh * 0.45, bh * 0.34, '#ffffff', 900, 'center');
          tx(x, s, bx + cw * 0.47, y0 + bh * 0.85, bh * 0.22, '#ffffff', 700, 'center', cw * 0.74);
          tx(x, vals[i], bx + cw * 0.47, y0 + bh + h * 0.1, h * 0.058, '#d7dce4', 700, 'center', cw * 0.95);
          if (i < 6) { x.fillStyle = '#7fd1ff'; x.beginPath(); x.moveTo(bx + cw * 0.88, y0 + bh * 0.42); x.lineTo(bx + cw * 1.06, y0 + bh * 0.5); x.lineTo(bx + cw * 0.88, y0 + bh * 0.58); x.fill(); }
        });
        // a day's trend along the bottom
        x.strokeStyle = '#4fd1c5'; x.lineWidth = 3; x.beginPath();
        for (let i = 0; i <= 60; i++) { const px = w * 0.03 + i * w * 0.8 / 60, py = h * 0.86 - Math.sin(i * 0.35) * h * 0.04 - Math.sin(i * 0.11) * h * 0.03; i ? x.lineTo(px, py) : x.moveTo(px, py); }
        x.stroke();
        // the island's reservoirs and their monitoring stations
        x.fillStyle = '#1c4a52'; x.beginPath(); x.ellipse(w * 0.92, h * 0.55, w * 0.065, h * 0.32, 0, 0, 7); x.fill();
        x.fillStyle = '#3f8fb0'; for (const [a, b, r] of [[0.9, 0.45, 0.025], [0.94, 0.62, 0.02], [0.91, 0.72, 0.015]]) { x.beginPath(); x.arc(w * a, h * b, w * r, 0, 7); x.fill(); }
        x.fillStyle = '#5fd38d'; for (const [a, b] of [[0.89, 0.42], [0.95, 0.6], [0.92, 0.74], [0.88, 0.3], [0.96, 0.4]]) { x.beginPath(); x.arc(w * a, h * b, 5, 0, 7); x.fill(); }
        tx(x, LL('监测站', 'Stations'), w * 0.92, h * 0.95, h * 0.055, '#d7dce4', 700, 'center');
      } });
      Wb.worker(-5.6, -0.4, 0, [[-0.7, D.opA], [0.7, null]], { w: 3.0, pc: 'plant', two: 'chart', color: '#3b4a5f' });
      Wb.worker(-1.0, -0.4, 0, [[-0.7, null], [0.7, D.opB]], { w: 3.0, pc: 'cctv', two: 'plant', color: '#3b4a5f' });
      Wb.worker(3.6, -0.4, 0, [[-0.7, D.opC], [0.7, null]], { w: 3.0, pc: 'chart', two: 'map', color: '#3b4a5f' });
      K.table(-6.6, 3.8, { w: 2.6, d: 1.6, h: 0.9, color: '#e9eef0', items: (g, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), screenMat('map', 0.5)); m.rotation.x = -H; m.position.y = h + 0.04; g.add(m); } });
      K.cabinet(10.4, -2.6, { ry: -H, w: 1.8 });
      K.plant(-10.2, 6.2); K.plant(10.2, 6.2);
    },
    spots: {
      start: [0, 14.8, Math.PI],
      mentor: [3.4, 4.0, 0],
      staff: {
        guide: [8.9, 8.9, -0.95], reclaim: [-14.0, 10.6, 1.0], process: [-17.4, 0.2, -1.0], tech: [-18.2, -6.4, -1.3], sensor: [-3.9, -6.0, -1.1],
        micro: [7.4, -13.0, -0.9], pipe: [14.6, -9.2, -0.4], sampler: [18.8, 7.2, -H], operator: [6.6, -1.8, -0.5],
      },
      guests: { pupil: [2.6, 12.6], teacher: [3.6, 13.4] },
      knows: { taps: [-9.9, 9.6, H], save: [9.7, 15.5, -H], barrier: [-12.0, 4.9, -H], use: [14.6, -15.6, 0] },
      posts: [[13.7, 0.6, H], [5.0, -14.4, Math.PI], [-6.2, 9.2, Math.PI], [-6.6, 5.3, Math.PI]],
    },
  },

  money: {
    // a bank branch with the head office's back rooms behind it, laid out along the journey of a dollar you save:
    // ① take a queue number in the hall → ② a teller puts it in your account → ③ the cash centre counts it and checks
    // it is real → ④ it is locked in the vault → ⑤ the trading room invests some of the bank's money → ⑥ the
    // accountants check every dollar in and out → ⑦ the loans team lends savings to families buying a home or opening
    // a shop, who pay it back with interest → ⑧ the planners help you make your money grow. The anti-scam centre in
    // the middle watches over everyone's money, day and night.
    size: [44, 34], door: 0, wall: '#f2ece0', outer: 'plain', accent: '#d39a12',
    rooms: [
      [LL('金库', 'Vault'), -21.6, -16.6, -14.0, -10.6, 'none', ''],
      [LL('银行大厅', 'Banking Hall'), -22, 7, 11, 17, 'stone', '#ebe5d8'], [LL('理财咨询室', 'Money Advice Room'), 11, 7, 22, 17, 'carpet', '#c7b697'],
      [LL('现金中心', 'Cash Centre'), -22, -4, -11, 7, 'tile', '#dfe3e8'], [LL('反诈中心', 'Anti-Scam Centre'), -11, -4, 11, 7, 'carpet', '#44546a'], [LL('贷款部', 'Loans'), 11, -4, 22, 7, 'carpet', '#b5c0c7'],
      [LL('金库区', 'Vault Area'), -22, -17, -8, -4, 'stone', '#c9ccd2'], [LL('交易室', 'Trading Room'), -8, -17, 15, -4, 'carpet', '#3d4a5a'], [LL('会计部', 'Accounts'), 15, -17, 22, -4, 'wood', '#b48a5e'],
    ],
    walls: [
      [-22, 7, 22, 7, -12.8, 0, 16.5], [11, 7, 11, 17, 12], [-11, -4, -11, 7, 1.5], [11, -4, 11, 7, 1.5],
      [-22, -4, 22, -4, -16.5, 7, 18.5], [-8, -17, -8, -4, -10.5], [15, -17, 15, -4, -10.5],
    ],
    glass: [[-11, 7, 11, 7], [11, 7, 11, 17], [-11, -4, -11, 7], [11, -4, 11, 7]],
    props(K) {
      const Bk = bankBits(K), tx = Bk.text, NOTE = Bk.NOTE;
      const step = (x, z, text, bg, ry = 0, y = 2.8) => K.board(x, y, z, { ry, w: 3.2, h: 0.5, text, bg, fg: '#ffffff' });
      const C = ['#d39a12', '#2a7de1', '#2a9d8f', '#6b7a8f', '#8f5fd3', '#4f9d5a', '#e8694f', '#c0457a'];
      const NAMES = [LL('取号', 'Queue'), LL('存钱', 'Deposit'), LL('点钞', 'Count'), LL('金库', 'Vault'), LL('投资', 'Invest'), LL('对账', 'Check'), LL('贷款', 'Lend'), LL('利息', 'Interest')];
      const D = {
        guard: { skin: 2, hair: 'short', hairColor: 0, outfit: '#e9eef4', pants: '#1f2d4d', head: 'peak', hat: '#1f2d4d', vest: '#1f2d4d', hold: 'walkie' },
        tellerA: { skin: 1, hair: 'bun', hairColor: 0, outfit: '#ffffff', pants: '#1f3b73', jacket: '#1f3b73' },
        tellerB: { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#1f3b73', jacket: '#1f3b73', tie: '#d39a12' },
        passbook: { skin: 0, hair: 'short', hairColor: '#cfcfcf', outfit: '#7a9a6a', pants: '#4a4a55', hold: 'book' },
        mum: { skin: 4, hair: 'long', hairColor: 0, outfit: '#e88fb0', pants: '#3a3f4b', bag: 3 },
        girl: { skin: 4, hair: 'twin', hairColor: 0, outfit: '#ffd27a', pants: '#2a4d8f', age: 'kid' },
        lady: { skin: 1, hair: 'long', hairColor: 1, outfit: '#d7e6f5', pants: '#2b3445', jacket: '#5d6d7e' },
        gramp: { skin: 1, hair: 'short', hairColor: '#cfcfcf', outfit: '#f2f2f2', pants: '#5d6d7e', hold: 'book' },
        youth: { skin: 2, hair: 'spiky', hairColor: 0, outfit: '#e8694f', pants: '#2a4d8f', extra: 'phones' },
        atm: { skin: 3, hair: 'none', head: 'tudung', hat: '#9b6fe0', outfit: '#f6e3c3', pants: '#4a3f35' },
        countA: { skin: 0, hair: 'short', hairColor: 0, outfit: '#dfe8f2', pants: '#2f3a4a', vest: '#1f3b73' },
        countB: { skin: 2, hair: 'bun', hairColor: 0, outfit: '#dfe8f2', pants: '#2f3a4a', vest: '#1f3b73', extra: 'glasses' },
        escortA: { skin: 3, hair: 'short', hairColor: 0, outfit: '#3b4a5f', pants: '#2b3445', head: 'helmet', hat: '#2b3445', vest: '#1f2d4d', hold: 'walkie' },
        escortB: { skin: 1, hair: 'short', hairColor: 0, outfit: '#3b4a5f', pants: '#2b3445', head: 'helmet', hat: '#2b3445', vest: '#1f2d4d' },
        watch: { skin: 4, hair: 'short', hairColor: 0, outfit: '#e9eef4', pants: '#1f2d4d', head: 'peak', hat: '#1f2d4d' },
        keeper: { skin: 4, hair: 'long', hairColor: 0, outfit: '#ffffff', pants: '#2b3445', jacket: '#3b4250', hold: 'clipboard' },
        keeper2: { skin: 1, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b3445', vest: '#3b4250' },
        opA: { skin: 1, hair: 'short', hairColor: 0, outfit: '#4f86c6', pants: '#2b3445', extra: 'headset' },
        opB: { skin: 4, hair: 'long', hairColor: 0, outfit: '#2a9d8f', pants: '#2b3445', extra: 'headset' },
        opC: { skin: 2, hair: 'none', head: 'tudung', hat: '#3a6ea5', outfit: '#f4f1ea', pants: '#2b3445' },
        hot: { skin: 0, hair: 'bun', hairColor: 0, outfit: '#e9a21f', pants: '#2b3445', extra: 'headset' },
        trA: { skin: 0, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b3445', tie: '#c0392b', extra: 'headset' },
        trB: { skin: 2, hair: 'long', hairColor: 0, outfit: '#d7e6f5', pants: '#2b3445', extra: 'headset' },
        trC: { skin: 1, hair: 'spiky', hairColor: 0, outfit: '#e9eef4', pants: '#2b3445', tie: '#2a4d8f' },
        trD: { skin: 4, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b3445', tie: '#5aac5f', extra: 'glasses' },
        trE: { skin: 3, hair: 'bun', hairColor: 0, outfit: '#f6e3c3', pants: '#3a3f4b', jacket: '#3a3f4b' },
        trF: { skin: 1, hair: 'short', hairColor: 0, outfit: '#cfe3d4', pants: '#2b3445', extra: 'headset' },
        trG: { skin: 2, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b3a55', jacket: '#2b3a55', hold: 'cup' },
        accA: { skin: 1, hair: 'bun', hairColor: 0, outfit: '#cfe3d4', pants: '#2f3a4a', extra: 'glasses' },
        accB: { skin: 3, hair: 'short', hairColor: 0, outfit: '#f4efe6', pants: '#2f3a4a', vest: '#5d6d7e' },
        officer: { skin: 2, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b3445', jacket: '#2a9d8f', tie: '#d39a12' },
        husband: { skin: 1, hair: 'short', hairColor: 0, outfit: '#4d8ff0', pants: '#2b3445' },
        wife: { skin: 1, hair: 'long', hairColor: 0, outfit: '#f2b632', pants: '#3a3f4b' },
        hawker: { skin: 0, hair: 'short', hairColor: '#cfcfcf', outfit: '#ffffff', pants: '#4a4a55', apron: '#e8694f' },
        planner: { skin: 4, hair: 'long', hairColor: 0, outfit: '#ffffff', pants: '#3a3f4b', jacket: '#d39a12' },
        mumB: { skin: 2, hair: 'bun', hairColor: 0, outfit: '#9fd4c9', pants: '#3a3f4b' },
        boy: { skin: 2, hair: 'short', hairColor: 0, outfit: '#5bc0eb', pants: '#2a4d8f', age: 'kid' },
        grampB: { skin: 1, hair: 'short', hairColor: '#cfcfcf', outfit: '#e9a21f', pants: '#5d6d7e' },
        granny: { skin: 1, hair: 'bun', hairColor: '#d8d8d8', outfit: '#9b6fe0', pants: '#5d6d7e' },
      };
      const queue = (a, b) => (x, w, h) => { x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h); tx(x, a, w * 0.06, h * 0.42, h * 0.3, '#ffd27a', 900); tx(x, b, w * 0.06, h * 0.84, h * 0.3, '#ffffff', 900); };
      const warn = (title, a, b, bg) => (x, w, h) => {
        x.fillStyle = bg; x.fillRect(0, 0, w, h);
        tx(x, title, w / 2, h * 0.3, h * 0.2, '#ffffff', 900, 'center');
        tx(x, a, w / 2, h * 0.6, h * 0.14, '#ffffff', 700, 'center');
        tx(x, b, w / 2, h * 0.86, h * 0.14, '#fff3c4', 900, 'center');
      };

      // ---------- the hall: ① a queue number, ② the tellers, cash machines, a corner for young savers ----------
      K.board(0, 2.75, 16.8, { ry: Math.PI, w: 4.6, h: 0.6, text: LL('莱佛士坊分行', 'Raffles Place Branch'), bg: '#2b3a55', fg: '#ffd27a' });
      Bk.kiosk(-3.0, 12.4, 0);
      Bk.stand(-3.0, 11.95, 0, LL('① 取号 · 告诉大堂经理办什么', '① Queue Number · Say What You Need'), C[0]);
      Bk.stander(-2.4, 15.5, Math.PI - 0.5, D.guard, { arms: -0.2 });
      // the counters, glass on top, a number over each window; the tellers face the hall
      K.counter(-18.05, 9.5, { w: 6.5, d: 0.9, color: '#e9dcc0', band: '#d39a12', glass: true });
      [-20.2, -18.05, -15.9].forEach((x, i) => {
        K.monitor(K.at(x + 0.55, 9.4, Math.PI), 0, 1.12, 0, 'chart', 0.34);
        const hp = K.at(x, 9.5);
        K.P(hp, box(0.42, 0.34, 0.04), '#2b3a55', 0, 2.1, 0);
        K.P(hp, cyl(0.012, 0.012, 0.95, 4), '#8a9099', 0, 2.75, 0);
        sign(hp, String(i + 1), 0.3, 0.26, 0, 2.1, 0.025, { bg: '#2b3a55', fg: '#ffd27a' });
      });
      Bk.seat(-20.2, 8.45, 0, D.tellerA, { arms: -1.0, nod: 0.15 }, '#2b3a55');
      Bk.seat(-15.9, 8.45, 0, D.tellerB, { arms: -1.0, nod: 0.1 }, '#2b3a55');
      Bk.stander(-20.2, 10.45, Math.PI, D.passbook, { arms: -0.5, nod: 0.1 });
      Bk.stander(-16.1, 10.5, Math.PI, D.mum, { arms: -0.45 });
      Bk.stander(-15.3, 10.75, Math.PI - 0.4, D.girl, { arms: -0.2, nod: -0.2 });
      step(-18.05, 7.14, LL('② 柜台 · 把钱存进银行', '② Counter · Put Money in the Bank'), C[1]);
      K.board(-18.05, 2.15, 7.14, { w: 3.0, h: 0.6, glow: 0.35, draw: queue(LL('请 A023 号', 'Number A023'), LL('到 2 号柜台', 'Go to Counter 2')) });
      // waiting seats, a sofa, leaflets, the savings tip of the day
      { const g = K.seats(-10.2, 12.6, { n: 5, ry: -H, color: '#b48a5e' }); seatPerson(g, -1.24, 0, D.lady, { arms: -0.7, nod: 0.25 }, 0.5, -0.205); seatPerson(g, 0.62, 0, D.gramp, { arms: -0.8, nod: 0.3 }, 0.5, -0.205); }
      K.seats(-8.0, 12.6, { n: 5, ry: -H, color: '#b48a5e' });
      { const g = K.sofa(-19.6, 15.95, { ry: Math.PI, w: 2.2, color: '#2b3a55' }); seatPerson(g, 0.5, 0, D.youth, { arms: -0.6, nod: 0.4 }, 0.53, -0.25); }
      K.shelf(-15.6, 16.6, { w: 1.4, h: 1.5, d: 0.4, ry: Math.PI, fill: 'files', color: '#e9dcc0' });
      K.board(-21.86, 2.0, 12.4, { ry: H, w: 3.6, h: 1.5, glow: 0.3, draw: (x, w, h) => {
        x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h);
        tx(x, LL('今日储蓄小贴士', "Today's Saving Tip"), w * 0.06, h * 0.25, h * 0.16, '#ffd27a', 900);
        tx(x, LL('先存一点，再花一点', 'Save some, then spend some'), w * 0.06, h * 0.55, h * 0.12, '#ffffff', 700);
        tx(x, LL('还要分享一点', 'And share some too'), w * 0.06, h * 0.8, h * 0.12, '#ffffff', 700);
      } });
      K.plant(-21.3, 16.3); K.plant(-13.4, 16.3); K.plant(10.3, 16.3); K.plant(10.3, 7.7);
      // the cash machines by the door
      for (const x of [4.0, 5.6, 7.2]) Bk.atm(x, 16.5, Math.PI);
      K.board(5.6, 2.75, 16.86, { ry: Math.PI, w: 3.4, h: 0.45, text: LL('自助银行 · 24 小时', 'Self-Service · 24 Hours'), bg: '#2b3a55', fg: '#ffffff' });
      Bk.stander(5.6, 15.65, 0, D.atm, { arms: -0.9, nod: 0.25 });
      // the young savers' corner: a giant piggy bank and three jars for pocket money
      K.rug(6.6, 11.3, 5.0, 3.2, '#f6e7c8');
      K.table(6.4, 11.0, { w: 1.8, d: 0.7, h: 0.62, color: '#fbf3df', items: (g, h) => {
        [[LL('存钱', 'Save'), '#4f9d5a', 0.2], [LL('花钱', 'Spend'), '#2a7de1', 0.09], [LL('分享', 'Share'), '#e85d9a', 0.13]].forEach(([s, c, f], i) => {
          const jx = -0.55 + i * 0.55;
          K.P(g, cyl(0.15, 0.15, f, 14), Bk.goldM, jx, h + f / 2, 0);
          K.P(g, cyl(0.17, 0.17, 0.34, 16), Bk.jarM, jx, h + 0.17, 0);
          K.P(g, cyl(0.18, 0.18, 0.04, 16), c, jx, h + 0.36, 0);
          sign(g, s, 0.3, 0.13, jx, h + 0.5, 0, { bg: c, fg: '#ffffff' });
        });
        sign(g, LL('零花钱分三罐', 'Pocket Money: 3 Jars'), 1.1, 0.2, 0, h - 0.18, 0.36, { bg: '#d39a12', fg: '#ffffff' });
      } });
      Bk.piggy(9.3, 9.7, -0.6, 1.3);
      // the poster of the whole journey
      Bk.poster(6.2, 7.85, 0, 4.4, 1.8, (x, w, h) => {
        x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
        tx(x, LL('一块钱的旅程', "A Dollar's Journey"), w / 2, h * 0.16, h * 0.12, '#8a5a00', 900, 'center');
        tx(x, LL('存进银行的钱，会去哪里？', 'Where does money in the bank go?'), w / 2, h * 0.27, h * 0.065, '#5d6d7e', 700, 'center');
        const cw = w / 8;
        NAMES.forEach((s, i) => {
          const cx = cw * (i + 0.5), cy = h * 0.47;
          x.fillStyle = C[i]; x.beginPath(); x.arc(cx, cy, h * 0.09, 0, 7); x.fill();
          tx(x, String(i + 1), cx, cy + h * 0.035, h * 0.1, '#ffffff', 900, 'center');
          tx(x, s, cx, h * 0.67, h * 0.075, '#2b3a55', 700, 'center', cw * 0.94);
          if (i < 7) { x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(cx + cw * 0.36, cy - h * 0.03); x.lineTo(cx + cw * 0.36 + h * 0.045, cy); x.lineTo(cx + cw * 0.36, cy + h * 0.03); x.fill(); }
        });
        x.strokeStyle = '#d39a12'; x.lineWidth = 4; x.setLineDash([10, 8]);
        x.beginPath(); x.moveTo(cw * 7.5, h * 0.73); x.lineTo(cw * 7.5, h * 0.8); x.lineTo(cw * 0.5, h * 0.8); x.lineTo(cw * 0.5, h * 0.73); x.stroke(); x.setLineDash([]);
        tx(x, LL('钱慢慢长大，利息回到你手里', 'Money grows, and the interest comes back to you'), w / 2, h * 0.94, h * 0.075, '#8a5a00', 700, 'center');
      });

      // ---------- ③ the cash centre: cash arrives by armoured van, is counted, checked and bundled ----------
      step(-20.3, -3.86, LL('③ 现金中心 · 点清楚、验真假', '③ Cash Centre · Count & Check'), C[2]);
      Bk.shutter(-21.86, 4.8, 2.8);
      Bk.trolley(-20.2, 4.5, 0.15);
      Bk.stander(-19.0, 5.7, -2.1, D.escortA, { arms: -0.3 });
      Bk.stander(-20.5, 3.1, 1.1, D.escortB, { arms: -0.6, nod: 0.2 });
      K.table(-19.4, 0.2, { w: 3.6, d: 0.9, h: 0.8, ry: H, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
        Bk.counting(g, 0.9, h, -0.05, Math.PI); Bk.counting(g, -0.9, h, -0.05, Math.PI);
        Bk.uvLamp(g, 0, h, 0.12);
        Bk.stack(g, 1.45, h, 0.2, NOTE[1], 4); Bk.stack(g, 1.45, h, 0.0, NOTE[3], 3);
        Bk.stack(g, -1.45, h, 0.2, NOTE[2], 5); Bk.stack(g, -1.45, h, 0.0, NOTE[0], 2); Bk.stack(g, 0.45, h, 0.28, NOTE[4], 3);
      } });
      Bk.seat(-20.45, 1.1, H, D.countA, { arms: -1.0, nod: 0.3 });
      Bk.seat(-20.45, -0.7, H, D.countB, { arms: -1.0, nod: 0.35 });
      K.board(-21.86, 2.15, 0.2, { ry: H, w: 3.4, h: 0.95, draw: (x, w, h) => {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
        tx(x, LL('点钞三步', 'Counting in 3 Steps'), w / 2, h * 0.24, h * 0.17, '#2a9d8f', 900, 'center');
        [LL('① 数清楚', '① Count'), LL('② 验真假', '② Check'), LL('③ 捆成扎', '③ Bundle')].forEach((s, i) => {
          const cx = w * (0.18 + i * 0.32);
          x.fillStyle = ['#e8f6f3', '#efeafc', '#fdf1dc'][i]; x.fillRect(cx - w * 0.14, h * 0.36, w * 0.28, h * 0.56);
          tx(x, s, cx, h * 0.74, h * 0.16, '#2b3a55', 900, 'center', w * 0.27);
        });
      } });
      Bk.cassettes(-20.3, -3.6, 0, 2.6);
      Bk.cage(-12.4, -2.6, 0);
      Bk.cam(-21.75, 2.9, 6.7, 2.4);

      // ---------- ④ the vault: a strongroom you can walk into, its round door swung open ----------
      step(-11.0, -16.86, LL('④ 金库 · 把钱安全锁好', '④ Vault · Lock It Up Safely'), C[3]);
      Bk.vault(-21.6, -14.0, -16.6, -10.6, -17.8, { sit: D.keeper2, stand: D.keeper });
      Bk.paint(-17.8, -10.1, 7.6, 0.1, '#f2c14b');
      { const g = K.desk(-11.0, -16.2, { w: 2.4, pc: 'cctv', two: 'cctv', color: '#c9ced6', chair: false }); const c = K.chairIn(g, 0, 0.81, Math.PI, '#3b4a5f'); seatPerson(c, 0, 0, D.watch, { arms: -0.8, nod: 0.1 }, 0.52); K.round(-11.0, -15.4, 0.3); }
      Bk.cam(-8.25, 2.9, -4.25, -2.4); Bk.cam(-21.75, 2.9, -4.25, 2.4);

      // ---------- ⑤ the trading room: prices from markets round the world; some of the bank's money is invested ----------
      step(-5.6, -16.86, LL('⑤ 交易室 · 投资让钱长大', '⑤ Trading Room · Investing Grows Money'), C[4]);
      K.board(3.6, 1.75, -16.86, { w: 13.6, h: 1.7, glow: 0.45, draw: (x, w, h) => {
        x.fillStyle = '#0f1b2a'; x.fillRect(0, 0, w, h);
        x.fillStyle = '#16263a'; x.fillRect(0, 0, w, h * 0.22);
        [[LL('航运', 'Shipping'), 1.2], [LL('科技', 'Tech'), -0.4], [LL('银行', 'Banks'), 0.8], [LL('地产', 'Property'), 0.3], [LL('食品', 'Food'), 0.5], [LL('能源', 'Energy'), -1.1], [LL('医疗', 'Health'), 0.6], [LL('零售', 'Retail'), -0.2], [LL('电信', 'Telecom'), 0.4]].forEach(([s, p], i) => {
          const px = w * 0.012 + i * w / 9;
          tx(x, s, px, h * 0.155, h * 0.1, '#d7dce4', 700);
          // the change sits just after the market's name, however long the name is
          tx(x, `${p > 0 ? '▲' : '▼'} ${Math.abs(p).toFixed(1)}%`, px + Math.max(h * 0.24, x.measureText(s).width + h * 0.04), h * 0.155, h * 0.1, p > 0 ? '#5fd38d' : '#ff7a6b', 900);
        });
        [[LL('股票', 'Stocks'), '#5fd38d', 3], [LL('债券', 'Bonds'), '#7fd1ff', 7], [LL('外汇 · 新元', 'Currency · SGD'), '#ffd27a', 11]].forEach(([s, c, seed], k) => {
          const x0 = w * (0.015 + k * 0.25), y0 = h * 0.3, cw = w * 0.23, ch = h * 0.64, r = seeded(seed);
          x.strokeStyle = '#25384f'; x.lineWidth = 2; x.strokeRect(x0, y0, cw, ch);
          tx(x, s, x0 + h * 0.05, y0 + h * 0.11, h * 0.08, '#d7dce4', 700);
          x.strokeStyle = c; x.lineWidth = 3; x.beginPath();
          let y = 0.55;
          for (let i = 0; i <= 40; i++) { y = Math.min(0.85, Math.max(0.15, y + (r() - 0.46) * 0.12)); const px = x0 + i * cw / 40, py = y0 + ch * (1 - y * 0.85); i ? x.lineTo(px, py) : x.moveTo(px, py); }
          x.stroke();
        });
        const px = w * 0.77;
        x.fillStyle = '#16263a'; x.fillRect(px, h * 0.3, w * 0.215, h * 0.64);
        tx(x, LL('投资小规则', 'Investing Rules'), px + w * 0.107, h * 0.44, h * 0.09, '#ffd27a', 900, 'center');
        [LL('先研究，再决定', 'Study first, then decide'), LL('分开放，别放一起', 'Spread it out'), LL('会赚，也会亏', 'You can gain or lose')].forEach((s, i) => tx(x, s, px + w * 0.107, h * (0.6 + i * 0.12), h * 0.075, '#ffffff', 700, 'center', w * 0.2));
      } });
      K.board(3.6, 2.92, -16.86, { w: 8.0, h: 0.46, glow: 0.2, draw: (x, w, h) => {
        x.fillStyle = '#16263a'; x.fillRect(0, 0, w, h);
        [[LL('新加坡', 'Singapore'), 10], [LL('东京', 'Tokyo'), 11], [LL('伦敦', 'London'), 2], [LL('纽约', 'New York'), 21]].forEach(([s, hh], i) => {
          const cx = w * (0.05 + i * 0.25), cy = h / 2, r = h * 0.38, a = (hh % 12) / 12 * 6.283 - H;
          x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
          x.strokeStyle = '#2b3a55'; x.lineWidth = 3; x.beginPath();
          x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55); x.moveTo(cx, cy); x.lineTo(cx, cy - r * 0.85); x.stroke();
          tx(x, `${s} ${String(hh).padStart(2, '0')}:00`, cx + r * 1.5, cy + h * 0.15, h * 0.42, '#ffd27a', 700);
        });
      } });
      [
        [-4.0, -13.4, [[-0.7, D.trA], [0.7, null]]], [0.2, -13.4, [[-0.7, null], [0.7, D.trB]]], [4.4, -13.4, [[-0.7, D.trC], [0.7, null]]], [8.6, -13.4, [[-0.7, null], [0.7, null]]],
        [-4.0, -9.4, [[-0.7, null], [0.7, D.trD]]], [0.2, -9.4, [[-0.7, null], [0.7, null]]], [4.4, -9.4, [[-0.7, D.trE], [0.7, null]]], [8.6, -9.4, [[-0.7, null], [0.7, D.trF]]],
      ].forEach(([x, z, seats], i) => Bk.worker(x, z, 0, seats, { w: 3.0, pc: i % 2 ? 'ticker' : 'chart', two: i % 2 ? 'chart' : 'ticker', color: '#2b3a4f', chair: '#5a6a7f' }));
      Bk.stander(12.0, -14.8, Math.PI, D.trG, { arms: -0.4, nod: -0.1 });
      K.board(14.86, 1.9, -6.0, { ry: -H, w: 3.0, h: 0.6, text: LL('别把鸡蛋放在同一个篮子里', "Don't Put All Your Eggs in One Basket"), bg: C[4], fg: '#ffffff' });
      K.plant(-7.3, -4.7); K.plant(14.3, -4.7);

      // ---------- ⑥ the accounts: every dollar in and out is written down, and at the end of the day it must add up ----------
      step(18.5, -16.86, LL('⑥ 会计部 · 每一笔都要对得上', '⑥ Accounts · Every Dollar Must Match'), C[5]);
      K.board(18.5, 1.65, -16.86, { w: 3.8, h: 1.4, draw: (x, w, h) => {
        x.fillStyle = '#fbf7ec'; x.fillRect(0, 0, w, h);
        tx(x, LL('今日对账', "Today's Check"), w / 2, h * 0.17, h * 0.12, '#4f7a3a', 900, 'center');
        [[LL('账本上的钱', 'In the books'), '$ 3,560,200', '#2a7de1'], [LL('金库里点到的钱', 'Counted in the vault'), '$ 3,560,200', '#e8694f']].forEach(([a, b, c], i) => {
          const y = h * (0.38 + i * 0.18);
          tx(x, a, w * 0.07, y, h * 0.085, c, 900, 'left', w * 0.5); tx(x, b, w * 0.93, y, h * 0.085, '#2b3a55', 700, 'right', w * 0.34);
        });
        x.strokeStyle = '#9aa3ad'; x.lineWidth = 2; x.beginPath(); x.moveTo(w * 0.06, h * 0.64); x.lineTo(w * 0.94, h * 0.64); x.stroke();
        tx(x, LL('每一笔：从哪里来，到哪里去', 'Every dollar: where from, where to'), w / 2, h * 0.76, h * 0.07, '#5d6d7e', 700, 'center');
        tx(x, LL('✓ 对上了！', '✓ It matches!'), w / 2, h * 0.93, h * 0.12, '#4f9d5a', 900, 'center');
      } });
      Bk.worker(17.0, -14.4, 0, [[0, D.accA, { arms: -1.0, nod: 0.3 }]], { w: 1.6, pc: 'chart', color: '#e2d3b8', items: g => {
        K.P(g, box(0.3, 0.03, 0.22), '#2f6b4a', -0.5, 0.805, 0.15); K.P(g, box(0.14, 0.02, 0.2), '#3b3f4a', 0.55, 0.8, 0.15);
      } });
      Bk.worker(20.2, -14.4, 0, [[0, D.accB]], { w: 1.6, pc: 'kanban', color: '#e2d3b8' });
      K.cabinet(21.5, -10.0, { w: 1.2, h: 1.4, d: 0.5, ry: -H, color: '#9aa3ad' }); K.cabinet(21.5, -8.6, { w: 1.2, h: 1.4, d: 0.5, ry: -H, color: '#9aa3ad' });
      K.table(18.0, -8.6, { w: 1.8, d: 1.0, color: '#7a5a3c', items: (g, h) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), drawMat(108, 72, (x, w, hh) => {
          x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, hh);
          tx(x, LL('社区活动预算', 'Event Budget'), w / 2, hh * 0.2, hh * 0.15, '#4f7a3a', 900, 'center');
          x.fillStyle = '#c9ced6'; for (let i = 0; i < 4; i++) x.fillRect(w * 0.1, hh * (0.34 + i * 0.15), w * 0.8, 2);
        }));
        m.rotation.x = -H; m.position.set(-0.2, h + 0.035, 0); g.add(m);
        for (let i = 0; i < 5; i++) K.P(g, cyl(0.04, 0.04, 0.012, 12), Bk.goldM, 0.5, h + 0.036 + i * 0.013, -0.15);
        K.P(g, box(0.14, 0.02, 0.2), '#3b3f4a', 0.55, h + 0.04, 0.2);
      } });
      Bk.cam(21.75, 2.9, -16.75, -0.8);

      // ---------- ⑦ loans: savings are lent to people who need them, and paid back with interest ----------
      step(21.86, 1.5, LL('⑦ 贷款部 · 借给需要的人', '⑦ Loans · Lending to Those Who Need It'), C[6], -H);
      {
        // a young couple borrowing to buy their first flat
        const g = K.desk(14.4, -0.8, { w: 1.8, pc: false, color: '#e2d3b8', chair: false, items: g => {
          K.monitor(g, 0.6, 0.79, 0.1, 'chart', 0.4);
          K.P(g, box(0.22, 0.55, 0.16), '#f4efe6', -0.45, 1.065, -0.05);
          for (let i = 0; i < 5; i++) K.P(g, box(0.225, 0.04, 0.165), '#7fb8c9', -0.45, 0.88 + i * 0.1, -0.05);
          K.P(g, box(0.3, 0.005, 0.22), '#ffffff', 0.05, 0.795, -0.2);
        } });
        seatPerson(K.chairIn(g, 0, 0.81, Math.PI, '#2a9d8f'), 0, 0, D.officer, { arms: -0.8, nod: 0.15 }, 0.52);
        seatPerson(K.chairIn(g, -0.38, -0.81, 0, '#b48a5e'), 0, 0, D.husband, { arms: -0.7, turn: 0.15 }, 0.52);
        seatPerson(K.chairIn(g, 0.38, -0.81, 0, '#b48a5e'), 0, 0, D.wife, { arms: -0.7, turn: -0.15 }, 0.52);
        K.round(14.4, 0.0, 0.3); K.round(14.02, -1.6, 0.3); K.round(14.78, -1.6, 0.3);
        sign(K.at(14.4, -0.8), LL('组屋贷款', 'HDB Loan'), 0.56, 0.14, 0.1, 0.87, -0.32, { ry: Math.PI, bg: '#2a9d8f', fg: '#ffffff' });
      }
      {
        // a hawker borrowing to open a second stall; the loan officer stands by
        const g = K.desk(14.4, 3.6, { w: 1.8, pc: false, color: '#e2d3b8', chair: false, items: g => {
          K.monitor(g, 0.6, 0.79, 0.1, 'chart', 0.4);
          K.P(g, box(0.4, 0.18, 0.24), '#e8694f', -0.4, 0.88, -0.05);
          K.P(g, cyl(0.01, 0.01, 0.35, 4), '#8a9099', -0.4, 1.12, -0.05);
          K.P(g, new THREE.ConeGeometry(0.3, 0.12, 14), '#f2c14b', -0.4, 1.33, -0.05);
          K.P(g, box(0.3, 0.005, 0.22), '#ffffff', 0.05, 0.795, -0.2);
        } });
        K.chairIn(g, 0, 0.81, Math.PI, '#2a9d8f');
        seatPerson(K.chairIn(g, 0, -0.81, 0, '#b48a5e'), 0, 0, D.hawker, { arms: -0.7, nod: 0.1 }, 0.52);
        K.round(14.4, 4.4, 0.3); K.round(14.4, 2.8, 0.3);
        sign(K.at(14.4, 3.6), LL('小生意贷款', 'Small Business Loan'), 0.64, 0.14, 0.15, 0.87, -0.32, { ry: Math.PI, bg: '#2a9d8f', fg: '#ffffff' });
      }
      K.plant(21.3, 6.3); K.plant(11.7, -3.3);

      // ---------- ⑧ the planners: needs and wants, saving, interest, insurance ----------
      step(16.5, 16.86, LL('⑧ 理财咨询 · 利息回到你手里', '⑧ Money Advice · Interest Comes Back to You'), C[7], Math.PI);
      K.table(13.8, 14.6, { r: 0.75, color: '#fbfaf6', items: (g, h) => {
        K.P(g, box(0.3, 0.005, 0.22), '#ffffff', -0.15, h + 0.035, 0.1, { ry: 0.3 });
        K.P(g, box(0.24, 0.015, 0.17), '#2b2f3a', 0.2, h + 0.04, -0.2, { ry: -0.4 });
      } });
      Bk.seat(13.8, 15.75, Math.PI, D.planner, { arms: -0.9, nod: 0.15 }, '#2a9d8f');
      Bk.seat(12.65, 14.6, H, D.mumB, { arms: -0.8, turn: 0.2 }, '#2a9d8f');
      Bk.seat(13.8, 13.45, 0, D.boy, { arms: -0.9, nod: 0.2 }, '#2a9d8f');
      K.table(19.2, 14.6, { r: 0.75, color: '#fbfaf6', items: (g, h) => { K.P(g, box(0.3, 0.005, 0.22), '#ffffff', 0, h + 0.035, 0.15); } });
      Bk.seat(19.2, 13.45, 0, D.grampB, { arms: -0.8, nod: 0.1 }, '#2a9d8f');
      Bk.seat(18.05, 14.6, H, D.granny, { arms: -0.8, turn: 0.3 }, '#2a9d8f');
      Bk.seat(19.2, 15.75, Math.PI, null, {}, '#2a9d8f');
      K.partition(16.5, 15.0, { w: 2.4, h: 1.4, ry: H, color: '#f4f1ea' });
      // the cards to sort: things we need and things we want
      K.table(19.8, 9.0, { w: 1.0, d: 1.6, h: 0.8, color: '#fbfaf6', items: (g, h) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), drawMat(336, 216, (x, w, hh) => {
          x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, hh);
          [[LL('需要', 'Needs'), '#4f9d5a', [LL('午餐', 'Lunch'), LL('课本', 'Books'), LL('车费', 'Bus fare'), LL('雨伞', 'Umbrella')]], [LL('想要', 'Wants'), '#e8694f', [LL('玩具', 'Toys'), LL('糖果', 'Sweets'), LL('游戏', 'Games'), LL('贴纸', 'Stickers')]]].forEach(([t, c, items], k) => {
            const cx = w * (0.25 + k * 0.5);
            tx(x, t, cx, hh * 0.17, hh * 0.13, c, 900, 'center');
            items.forEach((s, i) => {
              const px = cx + (i % 2 ? 0.01 : -0.21) * w, py = hh * (0.26 + Math.floor(i / 2) * 0.36);
              x.fillStyle = c; x.fillRect(px, py, w * 0.2, hh * 0.3);
              tx(x, s, px + w * 0.1, py + hh * 0.19, hh * 0.11, '#ffffff', 700, 'center', w * 0.19);
            });
          });
        }));
        m.rotation.set(-H, 0, -H); m.position.set(0, h + 0.035, 0); g.add(m);
      } });
      K.board(21.86, 1.9, 14.6, { ry: -H, w: 2.4, h: 1.4, draw: (x, w, h) => {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
        tx(x, LL('存钱目标：脚踏车 $120', 'Saving for: a bicycle, $120'), w / 2, h * 0.18, h * 0.1, '#8a5a00', 900, 'center');
        for (let i = 0; i < 12; i++) { x.fillStyle = i < 9 ? '#4f9d5a' : '#e9eef0'; x.fillRect(w * (0.08 + i * 0.07), h * 0.32, w * 0.06, h * 0.32); }
        tx(x, LL('已存 $90 · 还差 $30', 'Saved $90 · $30 to go'), w / 2, h * 0.78, h * 0.09, '#2b3a55', 700, 'center');
        tx(x, LL('每周存 $10，12 周就够啦', 'Save $10 a week: enough in 12 weeks!'), w / 2, h * 0.93, h * 0.075, '#5d6d7e', 700, 'center');
      } });
      K.plant(11.7, 16.3); K.plant(21.3, 7.7);

      // ---------- the anti-scam centre in the middle: it watches every transfer, day and night ----------
      K.board(-2.0, 1.75, -3.86, { w: 9.6, h: 2.6, glow: 0.45, draw: (x, w, h) => {
        x.fillStyle = '#101c2e'; x.fillRect(0, 0, w, h);
        tx(x, LL('反诈监控中心 · 24 小时守护大家的钱', 'Anti-Scam Centre · Guarding Your Money 24/7'), w * 0.02, h * 0.12, h * 0.075, '#ffd27a', 900);
        tx(x, LL('● 系统正常', '● All normal'), w * 0.98, h * 0.12, h * 0.06, '#5fd38d', 700, 'right');
        x.fillStyle = '#1f3a4f'; x.beginPath(); x.ellipse(w * 0.16, h * 0.58, w * 0.13, h * 0.3, 0, 0, 7); x.fill();
        const r = seeded(5);
        for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = Math.sqrt(r()); x.fillStyle = i % 4 ? '#5fd38d' : '#ff5a4f'; x.beginPath(); x.arc(w * 0.16 + Math.cos(a) * d * w * 0.11, h * 0.58 + Math.sin(a) * d * h * 0.25, i % 4 ? h * 0.018 : h * 0.032, 0, 7); x.fill(); }
        [[LL('今天拦下的可疑转账', 'Suspicious transfers stopped'), LL('37 笔', '37'), '#ff7a6b'], [LL('打电话提醒的市民', 'People we phoned to warn'), LL('128 位', '128'), '#ffd27a'], [LL('帮大家保住的钱', 'Money kept safe'), '$86,500', '#5fd38d']].forEach(([a, b, c], i) => {
          const bx = w * 0.33, by = h * (0.22 + i * 0.255);
          x.fillStyle = '#1c2b40'; x.fillRect(bx, by, w * 0.28, h * 0.22);
          tx(x, a, bx + w * 0.012, by + h * 0.075, h * 0.055, '#d7dce4', 700, 'left', w * 0.26);
          tx(x, b, bx + w * 0.012, by + h * 0.18, h * 0.085, c, 900);
        });
        tx(x, LL('最新提醒', 'Latest Alerts'), w * 0.645, h * 0.27, h * 0.065, '#7fd1ff', 900);
        [LL('假冒银行客服 · 已暂停转账', 'Fake bank staff · transfer paused'), LL('“你中奖了” · 已打电话提醒', '“You won a prize!” · we phoned'), LL('网购骗局 · 已冻结账户', 'Shopping scam · account frozen'), LL('假冒政府人员 · 已报警', 'Fake officials · police told'), LL('陌生人要验证码 · 已拦下', 'Stranger wanted OTP · blocked')].forEach((s, i) => {
          const y = h * (0.4 + i * 0.12);
          x.fillStyle = i < 2 ? '#ff5a4f' : '#e9a21f'; x.beginPath(); x.arc(w * 0.655, y - h * 0.02, h * 0.022, 0, 7); x.fill();
          tx(x, s, w * 0.675, y, h * 0.055, '#ffffff', 700);
        });
      } });
      K.board(-8.9, 1.8, -3.86, { w: 2.8, h: 1.3, draw: warn(LL('⚠ 小心骗局', '⚠ Watch Out for Scams'), LL('陌生电话要你转账？', 'A stranger calls and asks for money?'), LL('先挂断，告诉大人！', 'Hang up and tell a grown-up!'), '#c0392b') });
      K.board(9.8, 1.8, -3.86, { w: 1.8, h: 1.3, draw: warn(LL('验证码', 'OTP Codes'), LL('不告诉任何人', 'Never tell anyone'), LL('银行也不会问你要', 'Your bank will never ask'), '#e8694f') });
      Bk.worker(-5.6, -0.6, 0, [[-0.7, D.opA], [0.7, null]], { w: 3.0, pc: 'shield', two: 'map', color: '#3b4a5f' });
      Bk.worker(-1.0, -0.6, 0, [[-0.7, null], [0.7, D.opB]], { w: 3.0, pc: 'cctv', two: 'shield', color: '#3b4a5f' });
      Bk.worker(3.6, -0.6, 0, [[-0.7, D.opC], [0.7, null]], { w: 3.0, pc: 'chart', two: 'shield', color: '#3b4a5f' });
      {
        // the hotline: people who think they have met a scammer call here
        const g = K.desk(-8.4, 4.6, { w: 1.6, pc: 'shield', color: '#e9eef0', chair: false, items: g => { K.P(g, box(0.22, 0.08, 0.16), '#2b2f3a', -0.5, 0.83, 0.1); K.P(g, box(0.2, 0.05, 0.05), '#2b2f3a', -0.5, 0.9, 0.04); } });
        seatPerson(K.chairIn(g, 0, 0.81, Math.PI, '#3b4a5f'), 0, 0, D.hot, { arms: -0.7, nod: 0.1 }, 0.52);
        K.round(-8.4, 5.4, 0.3);
        const s = K.at(-8.4, 4.25);
        for (const sx of [-0.6, 0.6]) K.P(s, cyl(0.012, 0.012, 0.6, 4), '#8a9099', sx, 2.9, 0);
        K.P(s, box(1.5, 0.42, 0.05), '#c0392b', 0, 2.55, 0);
        sign(s, LL('反诈热线', 'Anti-Scam Helpline'), 1.4, 0.36, 0, 2.55, 0.03, { bg: '#c0392b', fg: '#ffffff' });
        sign(s, LL('反诈热线', 'Anti-Scam Helpline'), 1.4, 0.36, 0, 2.55, -0.03, { ry: Math.PI, bg: '#c0392b', fg: '#ffffff' });
      }
      // where a phone call can be practised: an old phone and the question it asks
      K.table(5.4, 4.8, { w: 1.4, d: 0.8, h: 0.9, color: '#e9eef0', items: (g, h) => {
        K.P(g, box(0.3, 0.1, 0.22), '#c0392b', -0.3, h + 0.05, 0);
        K.P(g, box(0.34, 0.06, 0.08), '#c0392b', -0.3, h + 0.14, 0, { rz: 0.1 });
        K.screen(g, 'shield', 0.5, 0.32, 0.3, h + 0.28, 0, { rx: -0.2 });
        sign(g, LL('接到这样的电话怎么办？', 'What If You Get a Call Like This?'), 1.3, 0.2, 0, h - 0.15, 0.41, { bg: '#c0392b', fg: '#ffffff' });
      } });
      K.plant(-10.3, 6.3); K.plant(10.3, 6.4);
    },
    spots: {
      start: [0, 14.8, Math.PI],
      mentor: [8.4, 13.8, -1.3],
      staff: {
        host: [-0.7, 12.4, 0.2], teller: [-18.05, 8.55, 0], cash: [-17.0, 0.9, 0.6], vault: [-15.3, -8.9, -0.3], analyst: [12.0, -12.0, -1.3],
        accountant: [16.6, -11.6, -1.0], loan: [16.0, 3.9, -1.9], insure: [20.6, 12.4, -0.9], fraud: [-7.8, -2.0, 0.7],
      },
      guests: { aunty: [-6.0, 14.4], kid: [5.0, 14.2] },
      knows: { jars: [3.0, 9.6, H], scam: [10.2, 4.6, -H], interest: [20.4, -1.6, -H], insurance: [13.0, 8.0, 0] },
      posts: [[18.4, 9.0, H], [5.4, 3.5, 0], [6.4, 12.3, Math.PI], [18.0, -7.2, Math.PI]],
    },
  },

  hotel: {
    // a hotel laid out along the journey of a guest's stay: ① the doorman and bellhop meet you at the door → ② the front
    // desk checks you in and hands over a key card → ③ housekeeping gets your room ready every day → ④ the laundry
    // washes and presses the sheets and towels → ⑤ the kitchen cooks breakfast and room service → ⑥ the ballroom holds a
    // conference by day and a wedding tonight → ⑦ the lifeguard keeps the rooftop pool safe → ⑧ at check-out, guest
    // relations asks how your stay was. The guest service centre in the middle keeps it all running, day and night.
    size: [44, 34], door: 0, wall: '#f4efe6', outer: 'plain', accent: '#3559b8',
    rooms: [
      [LL('客房 1806', 'Room 1806'), -21.6, -3.6, -14.4, 3.2, 'none', ''],
      [LL('酒店大堂', 'Hotel Lobby'), -22, 7, 12, 17, 'stone', '#efe7d6'], [LL('宾客关系 · 退房', 'Guest Relations · Check-out'), 12, 7, 22, 17, 'carpet', '#cdb9a0'],
      [LL('18 楼客房', 'Level 18 Rooms'), -22, -4, -10, 7, 'carpet', '#b7a6c6'], [LL('宾客服务中心', 'Guest Service Centre'), -10, -4, 10, 7, 'carpet', '#3d4a66'], [LL('顶楼泳池', 'Rooftop Pool'), 10, -4, 22, 7, 'tile', '#e3ecee'],
      [LL('洗衣房', 'Laundry'), -22, -17, -9, -4, 'grid', '#d3dbde'], [LL('厨房', 'Kitchen'), -9, -17, 3, -4, 'tile', '#dadad3'], [LL('工程部', 'Engineering'), 3, -17, 9, -4, 'grid', '#c9ced6'], [LL('宴会厅', 'Ballroom'), 9, -17, 22, -4, 'carpet', '#8a2e3e'],
    ],
    walls: [
      [-22, 7, 22, 7, -20, 0, 17], [12, 7, 12, 17, 12], [-10, -4, -10, 7, 1.5], [10, -4, 10, 7, 1.5],
      [-22, -4, 22, -4, -12.4, 15.5], [-9, -17, -9, -4, -10.5], [3, -17, 3, -4, -10.5], [9, -17, 9, -4, -10.5],
    ],
    glass: [[-10, 7, 10, 7], [-10, -4, -10, 7], [10, -4, 10, 7]],
    props(K) {
      const HB = hotelBits(K), tx = HB.text;
      const step = (x, z, text, bg, ry = 0, y = 2.8) => K.board(x, y, z, { ry, w: 3.2, h: 0.5, text, bg, fg: '#ffffff' });
      const C = ['#8a2e3e', '#3559b8', '#2a9d8f', '#6b7a8f', '#e9a21f', '#c0457a', '#2a8fbf', '#5aac5f'];
      const NAMES = [LL('抵达', 'Arrive'), LL('入住', 'Check-in'), LL('客房', 'Rooms'), LL('洗衣', 'Laundry'), LL('送餐', 'Meals'), LL('宴会', 'Banquet'), LL('泳池', 'Pool'), LL('退房', 'Check-out')];
      const D = {
        door: { skin: 2, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#1f2d4d', jacket: '#8a2e3e', head: 'peak', hat: '#8a2e3e' },
        bell: { skin: 1, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#1f2d4d', vest: '#8a2e3e', head: 'peak', hat: '#8a2e3e' },
        arriveA: { skin: 0, hair: 'short', hairColor: '#c9a66b', outfit: '#5fb3a1', pants: '#c9b48a', case: '#e8694f' },
        arriveB: { skin: 0, hair: 'long', hairColor: '#c9a66b', outfit: '#f2b632', pants: '#3a3f4b', case: '#4d8ff0' },
        recA: { skin: 4, hair: 'bun', hairColor: 0, outfit: '#ffffff', pants: '#1f2d4d', jacket: '#1f2d4d', tie: '#3559b8' },
        recB: { skin: 2, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#1f2d4d', jacket: '#1f2d4d', tie: '#d9b46a' },
        dad: { skin: 3, hair: 'short', hairColor: 0, outfit: '#4d8ff0', pants: '#2b3445', case: '#2a9d8f' },
        mum: { skin: 3, hair: 'none', head: 'tudung', hat: '#e88fb0', outfit: '#f6e3c3', pants: '#4a3f35' },
        kid: { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffd27a', pants: '#2a4d8f', age: 'kid' },
        reader: { skin: 1, hair: 'short', hairColor: '#cfcfcf', outfit: '#e9eef4', pants: '#5d6d7e', hold: 'book', extra: 'glasses' },
        phone: { skin: 4, hair: 'long', hairColor: 0, outfit: '#9b6fe0', pants: '#2b3445', hold: 'tablet' },
        youth: { skin: 2, hair: 'spiky', hairColor: 0, outfit: '#e8694f', pants: '#2a4d8f', extra: 'phones' },
        leaveA: { skin: 1, hair: 'short', hairColor: '#cfcfcf', outfit: '#e9a21f', pants: '#5d6d7e', case: '#8a2e3e' },
        leaveB: { skin: 1, hair: 'bun', hairColor: '#d8d8d8', outfit: '#9fd4c9', pants: '#5d6d7e' },
        bday: { skin: 1, hair: 'twin', hairColor: 0, outfit: '#e88fb0', pants: '#2a4d8f', age: 'kid' },
        bdayMum: { skin: 1, hair: 'long', hairColor: 0, outfit: '#ffffff', pants: '#3a3f4b', hold: 'camera' },
        vac: { skin: 2, hair: 'bun', hairColor: 0, outfit: '#9fd4c9', pants: '#2f3b45', apron: '#ffffff' },
        opA: { skin: 1, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b3445', jacket: '#3559b8', extra: 'headset' },
        opB: { skin: 4, hair: 'long', hairColor: 0, outfit: '#d7e6f5', pants: '#2b3445', extra: 'headset' },
        opC: { skin: 2, hair: 'none', head: 'tudung', hat: '#3559b8', outfit: '#f4f1ea', pants: '#2b3445' },
        hot: { skin: 0, hair: 'bun', hairColor: 0, outfit: '#ffffff', pants: '#2b3445', jacket: '#1f2d4d', extra: 'headset' },
        lnA: { skin: 3, hair: 'short', hairColor: 0, outfit: '#e9eef4', pants: '#2f3b45', apron: '#3559b8' },
        lnB: { skin: 1, hair: 'bun', hairColor: 0, outfit: '#e9eef4', pants: '#2f3b45', apron: '#3559b8' },
        lnC: { skin: 4, hair: 'long', hairColor: 0, outfit: '#e9eef4', pants: '#2f3b45' },
        lnD: { skin: 2, hair: 'short', hairColor: 0, outfit: '#e9eef4', pants: '#2f3b45' },
        cookA: { skin: 1, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b2b2b', head: 'chef', hat: '#ffffff', apron: '#ffffff', hold: 'ladle' },
        cookB: { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b2b2b', head: 'chef', hat: '#ffffff' },
        plater: { skin: 2, hair: 'bun', hairColor: 0, outfit: '#ffffff', pants: '#2b2b2b', head: 'chef', hat: '#ffffff' },
        waiter: { skin: 0, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#1f2d4d', vest: '#1f2d4d', tie: '#8a2e3e' },
        appr: { skin: 3, hair: 'short', hairColor: 0, outfit: '#5d7486', pants: '#2f3b45', head: 'cap', hat: '#2f3b45', hold: 'wrench' },
        speaker: { skin: 1, hair: 'long', hairColor: 0, outfit: '#ffffff', pants: '#3d4a5c', jacket: '#2a9d8f' },
        swimA: { skin: 1, hair: 'short', hairColor: '#c9a66b', outfit: '#2a9d8f', pants: '#2a9d8f' },
        swimB: { skin: 2, hair: 'long', hairColor: 0, outfit: '#e85d75', pants: '#e85d75', extra: 'glasses' },
        poolKid: { skin: 4, hair: 'short', hairColor: 0, outfit: '#f2b632', pants: '#4d8ff0', age: 'kid' },
      };
      const ATT = [
        { skin: 0, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b3445', jacket: '#3d4a5c' },
        { skin: 2, hair: 'long', hairColor: 0, outfit: '#d7e6f5', pants: '#2b3445', extra: 'glasses' },
        { skin: 4, hair: 'short', hairColor: 0, outfit: '#cfe3d4', pants: '#2b3445', tie: '#2a9d8f' },
        { skin: 1, hair: 'bun', hairColor: 0, outfit: '#f6e3c3', pants: '#3a3f4b' },
        { skin: 3, hair: 'short', hairColor: '#cfcfcf', outfit: '#ffffff', pants: '#2b3445', jacket: '#5d6d7e' },
        { skin: 2, hair: 'none', head: 'tudung', hat: '#5aac5f', outfit: '#f4f1ea', pants: '#2b3445' },
        { skin: 1, hair: 'spiky', hairColor: 0, outfit: '#e9eef4', pants: '#2b3445', tie: '#c0392b' },
        { skin: 0, hair: 'long', hairColor: 1, outfit: '#e88fb0', pants: '#3a3f4b' },
      ];
      // a dark board with a title and rows; a row may be [left, right, right colour]
      const listBoard = (title, rows, bg, tc = '#ffe9b0') => (x, w, h) => {
        x.fillStyle = bg; x.fillRect(0, 0, w, h);
        tx(x, title, w * 0.06, h * 0.2, h * 0.13, tc, 900);
        const n = rows.length, gap = 0.68 / n;
        rows.forEach((r, i) => {
          const y = h * (0.36 + gap * (i + 0.55));
          if (Array.isArray(r)) {
            // two columns: if both together are too wide (English), both get a smaller font
            let fs = h * Math.min(0.09, gap * 0.62);
            x.font = `900 ${fs}px ${FONT}`;
            const wide = x.measureText(r[0]).width + x.measureText(r[1]).width;
            if (wide > w * 0.83) fs *= w * 0.83 / wide;
            tx(x, r[0], w * 0.06, y, fs, '#ffffff', 700); tx(x, r[1], w * 0.95, y, fs, r[2] || '#ffe9b0', 900, 'right');
          }
          else tx(x, r, w * 0.06, y, h * Math.min(0.09, gap * 0.62), '#ffffff', 700);
        });
      };

      // ---------- the lobby: ① arrival at the door, ② check-in at the front desk ----------
      K.board(0, 2.75, 16.8, { ry: Math.PI, w: 4.6, h: 0.6, text: LL('酒店大堂 · 欢迎光临', 'Hotel Lobby · Welcome'), bg: '#1f2d4d', fg: '#ffe9b0' });
      step(-4.4, 16.86, LL('① 抵达 · 门童帮忙拿行李', '① Arrival · The Bellhop Takes Your Bags'), C[0], Math.PI);
      HB.stander(2.2, 15.6, -0.3, D.door, { arms: -0.3 });
      HB.trolley(5.2, 15.4, 0.25);
      HB.stander(6.4, 14.7, -1.1, D.bell, { arms: -0.6 });
      HB.stander(-2.4, 15.0, Math.PI - 0.3, D.arriveA, { arms: -0.2 });
      HB.stander(-3.3, 15.4, Math.PI - 0.1, D.arriveB, { arms: -0.3, nod: 0.15 });
      // the front desk: three stations, a key card writer and a bell; a family checking in
      K.counter(-12.5, 11.2, { w: 7, d: 0.9, color: '#1f2d4d', top: '#efe7d6', band: '#d9b46a' });
      for (const x of [-15.2, -13.4, -11.4]) K.monitor(K.at(x, 11.0, Math.PI), 0, 1.12, 0, 'chart', 0.36);
      { const g = K.at(-9.7, 11.2); K.P(g, box(0.22, 0.08, 0.16), '#2b2f3a', 0, 1.13, 0); K.P(g, box(0.16, 0.012, 0.1), '#3559b8', 0, 1.18, 0.02); K.P(g, new THREE.SphereGeometry(0.09, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), HB.brassM, 0.05, 1.09, 0.32); }
      HB.stander(-15.2, 10.2, 0, D.recA, { arms: -0.7, nod: 0.15 });
      HB.stander(-13.4, 10.2, 0, D.recB, { arms: -0.7, nod: 0.1 });
      HB.stander(-15.2, 12.2, Math.PI, D.dad, { arms: -0.5, nod: 0.1 });
      HB.stander(-14.4, 12.5, Math.PI - 0.2, D.mum, { arms: -0.3 });
      HB.stander(-13.6, 12.8, Math.PI - 0.5, D.kid, { arms: -0.2, nod: -0.2 });
      K.board(-12.5, 2.0, 7.14, { w: 5.6, h: 0.9, draw: (x, w, h) => { x.fillStyle = '#1f2d4d'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9b46a'; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20); tx(x, LL('前台 · 入住与退房', 'Front Desk · Check-in & Check-out'), w / 2, h * 0.64, h * 0.32, '#d9b46a', 900, 'center'); } });
      step(-12.5, 7.14, LL('② 前台 · 办理入住，拿房卡', '② Front Desk · Check In, Get a Key Card'), C[1], 0, 2.85);
      // trees growing in the lobby, sofas, the poster of the whole stay
      HB.tree(-5.4, 12.2); HB.tree(5.0, 11.4);
      { const g = K.sofa(-7.6, 15.9, { ry: Math.PI, w: 2.4, color: '#d9b46a' }); seatPerson(g, -0.5, 0, D.reader, { arms: -0.8, nod: 0.3 }, 0.53, -0.25); seatPerson(g, 0.55, 0, D.phone, { arms: -0.9, nod: 0.35 }, 0.53, -0.25); }
      K.table(-7.6, 14.5, { r: 0.5, h: 0.45, color: '#fbfaf6' });
      { const g = K.sofa(-19.2, 16.0, { ry: Math.PI, w: 2.2, color: '#1f2d4d' }); seatPerson(g, 0.4, 0, D.youth, { arms: -0.6, nod: 0.4 }, 0.53, -0.25); }
      K.plant(-21.3, 16.3); K.plant(-10.6, 16.3); K.plant(-21.3, 7.8); K.plant(11.3, 7.8);
      HB.poster(-5.0, 8.0, 0, 4.4, 1.8, (x, w, h) => {
        x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
        tx(x, LL('一位客人的旅程', "A Guest's Journey"), w / 2, h * 0.16, h * 0.12, '#1f2d4d', 900, 'center');
        tx(x, LL('从进门到退房，有多少人在帮忙？', 'From arrival to check-out, how many people help?'), w / 2, h * 0.27, h * 0.065, '#5d6d7e', 700, 'center');
        const cw = w / 8;
        NAMES.forEach((s, i) => {
          const cx = cw * (i + 0.5), cy = h * 0.47;
          x.fillStyle = C[i]; x.beginPath(); x.arc(cx, cy, h * 0.09, 0, 7); x.fill();
          tx(x, String(i + 1), cx, cy + h * 0.035, h * 0.1, '#ffffff', 900, 'center');
          tx(x, s, cx, h * 0.67, h * 0.075, '#1f2d4d', 700, 'center', cw * 0.94);
          if (i < 7) { x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(cx + cw * 0.36, cy - h * 0.03); x.lineTo(cx + cw * 0.36 + h * 0.045, cy); x.lineTo(cx + cw * 0.36, cy + h * 0.03); x.fill(); }
        });
        x.strokeStyle = '#d9b46a'; x.lineWidth = 4; x.setLineDash([10, 8]);
        x.beginPath(); x.moveTo(cw * 7.5, h * 0.73); x.lineTo(cw * 7.5, h * 0.8); x.lineTo(cw * 0.5, h * 0.8); x.lineTo(cw * 0.5, h * 0.73); x.stroke(); x.setLineDash([]);
        tx(x, LL('下次再来，旅程又从门口开始', 'Next visit, the journey starts at the door again'), w / 2, h * 0.94, h * 0.075, '#1f2d4d', 700, 'center');
      });
      // the concierge: luggage, taxis and the best places to go
      K.counter(10.6, 15.3, { ry: -H, w: 2.4, d: 0.8, color: '#7a5a3c', top: '#efe7d6', band: '#d9b46a' });
      K.board(11.86, 2.3, 15.3, { ry: -H, w: 2.6, h: 0.5, text: LL('礼宾部 · 行李 · 叫车 · 指路', 'Concierge · Bags · Taxis · Directions'), bg: '#1f2d4d', fg: '#ffe9b0' });
      K.board(4.4, 1.9, 16.86, { ry: Math.PI, w: 2.6, h: 1.4, draw: (x, w, h) => {
        x.fillStyle = '#9fd3e6'; x.fillRect(0, 0, w, h);
        x.fillStyle = '#7cc04a'; x.beginPath(); x.ellipse(w * 0.5, h * 0.58, w * 0.4, h * 0.3, 0, 0, 7); x.fill();
        tx(x, LL('好去处', 'Places to Go'), w * 0.05, h * 0.16, h * 0.12, '#1f2d4d', 900);
        [[LL('鱼尾狮', 'Merlion'), 0.52, 0.8], [LL('擎天树', 'Supertrees'), 0.66, 0.72], [LL('牛车水', 'Chinatown'), 0.38, 0.7], [LL('星耀樟宜', 'Jewel Changi'), 0.78, 0.45], [LL('雨林', 'Rainforest'), 0.4, 0.42]].forEach(([s, px, py]) => {
          x.fillStyle = '#c0392b'; x.beginPath(); x.arc(w * px, h * py, h * 0.03, 0, 7); x.fill();
          tx(x, s, w * px, h * py - h * 0.05, h * 0.075, '#1f2d4d', 900, 'center', w * 0.3);
        });
      } });

      // ---------- ⑧ guest relations and check-out: how was your stay? ----------
      K.counter(17.2, 14.6, { w: 3.2, d: 0.9, color: '#3559b8', top: '#efe7d6', band: '#d9b46a' });
      K.monitor(K.at(17.9, 14.8), 0, 1.12, 0, 'chart', 0.36);
      K.board(17.2, 2.3, 16.86, { ry: Math.PI, w: 4.0, h: 0.5, text: LL('宾客关系 · 退房', 'Guest Relations · Check-out'), bg: '#3559b8', fg: '#ffffff' });
      step(21.86, 9.6, LL('⑧ 退房 · 住得怎么样？', '⑧ Check-out · How Was Your Stay?'), C[7], -H);
      K.board(21.86, 1.7, 13.4, { ry: -H, w: 4.4, h: 2.0, draw: (x, w, h) => {
        x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
        tx(x, LL('住得怎么样？', 'How Was Your Stay?'), w * 0.05, h * 0.15, h * 0.11, '#1f2d4d', 900);
        x.fillStyle = '#f2b632'; for (let i = 0; i < 5; i++) { const sx = w * (0.6 + i * 0.07), sy = h * 0.11; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? h * 0.025 : h * 0.06; x.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } x.fill(); }
        [[LL('床好舒服，一觉睡到天亮！', 'Comfy bed, I slept all night!'), '#ffe08a'], [LL('谢谢丽娜阿姨，房间好干净', 'Thanks Auntie Lina, so clean!'), '#b8e3c9'], [LL('顶楼泳池太好玩了', 'The rooftop pool was so fun'), '#bfe0f5'], [LL('早餐的叻沙好好吃', 'Yummy laksa at breakfast'), '#f9c6d0'], [LL('生日蛋糕是个大惊喜！', 'The birthday cake was a surprise!'), '#e1d2f5'], [LL('下次还要来！', "We'll come again!"), '#ffd2a8']].forEach(([s, c], i) => {
          const nx = w * (0.04 + (i % 3) * 0.32), ny = h * (0.28 + Math.floor(i / 3) * 0.36);
          x.save(); x.translate(nx + w * 0.14, ny + h * 0.15); x.rotate((i % 2 ? 1 : -1) * 0.04);
          x.fillStyle = c; x.fillRect(-w * 0.14, -h * 0.15, w * 0.28, h * 0.3);
          const [l1, l2] = twoLines(s, 7);
          tx(x, l1, 0, -h * 0.02, h * 0.07, '#2b2f3a', 700, 'center', w * 0.26); if (l2) tx(x, l2, 0, h * 0.08, h * 0.07, '#2b2f3a', 700, 'center', w * 0.26);
          x.restore();
        });
      } });
      HB.stander(16.0, 13.5, 0, D.leaveA, { arms: -0.4 });
      HB.stander(16.8, 13.4, 0.1, D.leaveB, { arms: -0.3, nod: 0.1 });
      // a birthday surprise for a young guest
      K.table(19.6, 9.8, { r: 0.6, h: 0.75, cloth: '#fbe7ef', items: (g, h) => {
        K.P(g, cyl(0.26, 0.26, 0.18, 18), '#ffffff', 0, h + 0.09, 0);
        K.P(g, cyl(0.18, 0.18, 0.15, 18), '#f2abc2', 0, h + 0.25, 0);
        for (let i = 0; i < 5; i++) { const a = i * 1.26; K.P(g, cyl(0.012, 0.012, 0.1, 4), '#4d8ff0', Math.cos(a) * 0.1, h + 0.37, Math.sin(a) * 0.1); K.P(g, sph(0.02, 6, 4), glowMat('#ffb35c', 1), Math.cos(a) * 0.1, h + 0.43, Math.sin(a) * 0.1); }
        [['#e85d75', -0.3, 1.9], ['#4d8ff0', 0.0, 2.1], ['#f2b632', 0.3, 1.95]].forEach(([c, dx, y]) => { K.P(g, cyl(0.006, 0.006, y - h - 0.2, 4), '#ffffff', dx * 0.6, (y + h) / 2, -0.3); K.P(g, sph(0.2, 12, 10), c, dx, y, -0.3, { s: [1, 1.15, 1] }); });
      } });
      HB.stander(19.6, 10.85, Math.PI, D.bday, { arms: 0.6, nod: -0.2 });
      HB.stander(18.5, 10.5, 2.1, D.bdayMum, { arms: -0.7, nod: 0.1 });
      K.plant(21.3, 16.3); K.plant(12.7, 16.3);

      // ---------- ③ the 18th floor: room 1806, which the housekeeper is getting ready ----------
      HB.suite(-21.6, -14.4, -3.6, 3.2, -18.0, D.vac);
      HB.hkCart(-15.6, 3.85, 0);
      step(-15.6, 3.24, LL('③ 客房 · 每天打扫、铺床', '③ Rooms · Cleaned and Beds Made Daily'), C[2], 0, 2.2);
      HB.lift(-15.0, 6.86, Math.PI, '18'); HB.lift(-12.6, 6.86, Math.PI, '18');
      K.rug(-16.2, 5.1, 10.8, 2.4, '#8a6a9a'); K.rug(-12.2, 1.4, 3.4, 9.6, '#8a6a9a');

      // ---------- the guest service centre in the middle: every request, every department, day and night ----------
      K.board(0, 1.75, -3.86, { w: 9.6, h: 2.6, glow: 0.45, draw: (x, w, h) => {
        x.fillStyle = '#101c2e'; x.fillRect(0, 0, w, h);
        tx(x, LL('宾客服务中心 · 酒店 24 小时不打烊', 'Guest Service Centre · Open 24 Hours'), w * 0.02, h * 0.12, h * 0.075, '#ffe9b0', 900);
        tx(x, LL('● 一切正常', '● All good'), w * 0.98, h * 0.12, h * 0.06, '#5fd38d', 700, 'right');
        // three towers, every window a room: blue = guests in, green = ready, orange = being cleaned
        const r = seeded(9), top = h * 0.24, th = h * 0.66;
        x.fillStyle = '#7fd1ff'; x.fillRect(w * 0.025, h * 0.205, w * 0.27, h * 0.03);
        for (let t = 0; t < 3; t++) {
          const bx = w * (0.035 + t * 0.09), bw = w * 0.07;
          x.fillStyle = '#1f3a4f'; x.fillRect(bx, top, bw, th);
          for (let f = 0; f < 14; f++) for (let c = 0; c < 4; c++) { const v = r(); x.fillStyle = v < 0.72 ? '#4d8ff0' : v < 0.88 ? '#5fd38d' : '#ffb35c'; x.fillRect(bx + 3 + c * (bw - 6) / 4, top + 4 + f * (th - 8) / 14, (bw - 6) / 4 - 3, (th - 8) / 14 - 3); }
        }
        [[LL('有客人', 'Guests in'), '#4d8ff0'], [LL('可入住', 'Ready'), '#5fd38d'], [LL('打扫中', 'Cleaning'), '#ffb35c']].forEach(([s, c], i) => { x.fillStyle = c; x.fillRect(w * (0.03 + i * 0.095), h * 0.935, h * 0.04, h * 0.04); tx(x, s, w * (0.03 + i * 0.095) + h * 0.06, h * 0.97, h * 0.05, '#d7dce4', 700, 'left', w * 0.095 - h * 0.07); });
        [[LL('今天入住的客人', 'Guests checked in today'), LL('1,286 位', '1,286'), '#ffd27a'], [LL('今晚的宴会', 'Banquets tonight'), LL('2 场', '2'), '#7fd1ff'], [LL('正在处理的请求', 'Requests being handled'), LL('3 个', '3'), '#ff7a6b']].forEach(([a, b, c], i) => {
          const bx = w * 0.33, by = h * (0.22 + i * 0.255);
          x.fillStyle = '#1c2b40'; x.fillRect(bx, by, w * 0.28, h * 0.22);
          tx(x, a, bx + w * 0.012, by + h * 0.075, h * 0.055, '#d7dce4', 700, 'left', w * 0.26);
          tx(x, b, bx + w * 0.012, by + h * 0.18, h * 0.085, c, 900);
        });
        tx(x, LL('客人的请求', 'Guest Requests'), w * 0.645, h * 0.27, h * 0.065, '#7fd1ff', 900);
        [[LL('1806 · 多一个枕头', '1806 · Extra pillow'), LL('已送到 ✓', 'Delivered ✓'), 1], [LL('1210 · 空调太冷', '1210 · Air-con too cold'), LL('工程部在路上', 'Engineer coming'), 0], [LL('2203 · 生日蛋糕', '2203 · Birthday cake'), LL('厨房准备中', 'Kitchen on it'), 0], [LL('0905 · 7:30 叫出租车', '0905 · Taxi at 7:30'), LL('已安排 ✓', 'Booked ✓'), 1], [LL('1502 · 婴儿床', '1502 · Baby cot'), LL('客房部送去了', 'Housekeeping sent it'), 0]].forEach(([a, b, ok], i) => {
          const y = h * (0.4 + i * 0.12);
          x.fillStyle = ok ? '#5fd38d' : '#e9a21f'; x.beginPath(); x.arc(w * 0.655, y - h * 0.02, h * 0.022, 0, 7); x.fill();
          tx(x, a, w * 0.675, y, h * 0.052, '#ffffff', 700, 'left', w * 0.18);
          tx(x, b, w * 0.985, y, h * 0.048, ok ? '#5fd38d' : '#ffd27a', 700, 'right', w * 0.12);
        });
      } });
      HB.worker(-5.6, -0.6, 0, [[-0.7, D.opA], [0.7, null]], { w: 3.0, pc: 'roster', two: 'cctv', color: '#3b4a5f' });
      HB.worker(-1.0, -0.6, 0, [[-0.7, null], [0.7, D.opB]], { w: 3.0, pc: 'chart', two: 'roster', color: '#3b4a5f' });
      HB.worker(3.6, -0.6, 0, [[-0.7, D.opC], [0.7, null]], { w: 3.0, pc: 'cctv', two: 'chart', color: '#3b4a5f' });
      {
        // the guest hotline: dial 0 from any room
        const g = K.desk(6.6, 4.4, { w: 1.6, pc: 'chart', color: '#e9eef0', chair: false, items: g => { K.P(g, box(0.22, 0.08, 0.16), '#2b2f3a', -0.5, 0.83, 0.1); K.P(g, box(0.2, 0.05, 0.05), '#2b2f3a', -0.5, 0.9, 0.04); } });
        seatPerson(K.chairIn(g, 0, 0.81, Math.PI, '#3b4a5f'), 0, 0, D.hot, { arms: -0.7, nod: 0.1 }, 0.52);
        K.round(6.6, 5.21, 0.3);
        const s = K.at(6.6, 4.05);
        for (const sx of [-0.6, 0.6]) K.P(s, cyl(0.012, 0.012, 0.6, 4), '#8a9099', sx, 2.9, 0);
        K.P(s, box(1.5, 0.42, 0.05), '#3559b8', 0, 2.55, 0);
        sign(s, LL('宾客服务热线 · 拨 0', 'Guest Hotline · Dial 0'), 1.4, 0.36, 0, 2.55, 0.03, { bg: '#3559b8', fg: '#ffffff' });
        sign(s, LL('宾客服务热线 · 拨 0', 'Guest Hotline · Dial 0'), 1.4, 0.36, 0, 2.55, -0.03, { ry: Math.PI, bg: '#3559b8', fg: '#ffffff' });
      }
      K.board(-9.86, 1.7, -2.0, { ry: H, w: 3.0, h: 1.6, draw: (x, w, h) => {
        x.fillStyle = '#1f2d4d'; x.fillRect(0, 0, w, h);
        tx(x, LL('今天的人手', 'Staff Today'), w * 0.06, h * 0.17, h * 0.11, '#ffe9b0', 900);
        [[LL('客房部', 'Housekeeping'), 24, '#2a9d8f'], [LL('餐饮部', 'Food & Drink'), 18, '#e9a21f'], [LL('前台', 'Front Desk'), 6, '#3559b8'], [LL('工程部', 'Engineering'), 5, '#6b7a8f'], [LL('礼宾部', 'Concierge'), 4, '#8a2e3e'], [LL('泳池', 'Pool'), 3, '#2a8fbf']].forEach(([s, n, c], i) => {
          const y = h * (0.3 + i * 0.115);
          tx(x, s, w * 0.06, y + h * 0.04, h * 0.065, '#ffffff', 700, 'left', w * 0.23);
          x.fillStyle = c; x.fillRect(w * 0.3, y - h * 0.01, w * 0.55 * n / 24, h * 0.06);
          tx(x, LL(`${n} 人`, `${n}`), w * 0.95, y + h * 0.04, h * 0.065, '#ffe9b0', 900, 'right');
        });
      } });
      K.board(9.86, 1.8, -2.0, { ry: -H, w: 3.2, h: 1.6, glow: 0.35, draw: (x, w, h) => SCREEN.cctv(x, w, h) });
      { const g = K.cabinet(8.6, 6.4, { w: 1.4, h: 1.0, d: 0.5, color: '#c9ced6' }); for (let i = 0; i < 5; i++) { K.P(g, box(0.08, 0.22, 0.05), '#2b2f3a', -0.48 + i * 0.24, 1.12, 0); K.P(g, box(0.05, 0.03, 0.02), glowMat('#5fd38d', 1), -0.48 + i * 0.24, 1.05, 0.03); } }
      K.plant(-9.3, 6.3); K.plant(9.3, -3.3);

      // ---------- ④ the laundry: sheets and towels washed, dried, pressed and folded ----------
      step(-18.0, -4.14, LL('④ 洗衣房 · 洗净、烘干、烫平', '④ Laundry · Wash, Dry, Iron'), C[3], Math.PI);
      [-20.8, -19.3, -17.8].forEach(x => HB.washer(x, -16.3));
      [-16.3, -14.8].forEach(x => HB.washer(x, -16.3, true));
      HB.ironer(-18.2, -10.6);
      HB.stander(-19.0, -8.9, Math.PI, D.lnA, { arms: -0.9, nod: 0.2 });
      HB.stander(-17.4, -12.3, 0, D.lnB, { arms: -0.9, nod: 0.2 });
      K.table(-19.4, -6.0, { w: 2.4, d: 1.0, h: 0.9, color: '#e9eef0', items: (g, h) => { for (let i = 0; i < 4; i++) { const t = 0.1 + (i % 3) * 0.05; K.P(g, box(0.4, t, 0.35), i % 2 ? '#ffffff' : '#f4f1ea', -0.8 + i * 0.52, h + t / 2, 0); } } });
      HB.stander(-19.9, -6.85, 0, D.lnC, { arms: -1.0, nod: 0.3 });
      HB.stander(-18.7, -5.15, Math.PI, D.lnD, { arms: -1.0, nod: 0.3 });
      { const c = K.at(-21.2, -8.0); K.P(c, cyl(0.38, 0.38, 1.6, 16), '#b9c0c8', 0, 2.4, 0); K.P(c, cyl(0.42, 0.42, 0.1, 16), '#9aa3ad', 0, 1.6, 0); }
      HB.linenCart(-21.2, -8.0, H);
      K.board(-21.86, 2.3, -10.6, { ry: H, w: 2.8, h: 0.6, draw: (x, w, h) => { x.fillStyle = '#3559b8'; x.fillRect(0, 0, w, h); tx(x, LL('布草滑道', 'Linen Chute'), w / 2, h * 0.42, h * 0.3, '#ffffff', 900, 'center'); tx(x, LL('楼上的脏布草从这里滑下来', 'Dirty sheets and towels slide down from upstairs'), w / 2, h * 0.82, h * 0.2, '#d7e6f5', 700, 'center'); } });
      HB.linenCart(-13.6, -6.6, 0.3); HB.linenCart(-11.2, -15.0, 0, '#cfe3f2');
      K.shelf(-9.45, -14.8, { w: 2.4, ry: -H, fill: 'linen', color: '#c9ced6' });
      K.board(-11.6, 2.2, -16.86, { w: 3.0, h: 1.2, draw: (x, w, h) => {
        x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
        tx(x, LL('看懂洗涤标签', 'Reading Care Labels'), w / 2, h * 0.17, h * 0.13, '#3559b8', 900, 'center');
        x.strokeStyle = '#2b2f3a'; x.lineWidth = 4;
        const sy = h * 0.5, R = h * 0.13;
        // a tub (wash), a triangle crossed out (no bleach), an iron, a square with a circle (tumble dry)
        let cx = w * 0.13; x.beginPath(); x.moveTo(cx - R, sy - R * 0.6); x.lineTo(cx - R * 0.7, sy + R); x.lineTo(cx + R * 0.7, sy + R); x.lineTo(cx + R, sy - R * 0.6); x.stroke(); tx(x, '40', cx, sy + R * 0.55, R, '#2b2f3a', 900, 'center');
        cx = w * 0.38; x.beginPath(); x.moveTo(cx, sy - R); x.lineTo(cx + R, sy + R); x.lineTo(cx - R, sy + R); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(cx - R, sy - R); x.lineTo(cx + R, sy + R); x.moveTo(cx + R, sy - R); x.lineTo(cx - R, sy + R); x.stroke();
        cx = w * 0.63; x.beginPath(); x.moveTo(cx - R, sy + R); x.lineTo(cx + R, sy + R); x.quadraticCurveTo(cx + R, sy - R, cx - R * 0.2, sy - R * 0.7); x.lineTo(cx - R, sy - R * 0.7); x.closePath(); x.stroke();
        cx = w * 0.87; x.strokeRect(cx - R, sy - R, 2 * R, 2 * R); x.beginPath(); x.arc(cx, sy, R * 0.7, 0, 7); x.stroke();
        [[LL('水洗 40 度', 'Wash at 40°'), 0.13], [LL('不能漂白', 'No bleach'), 0.38], [LL('可以熨烫', 'Iron OK'), 0.63], [LL('可以烘干', 'Tumble dry'), 0.87]].forEach(([s, px]) => tx(x, s, w * px, h * 0.88, h * 0.1, '#2b2f3a', 700, 'center', w * 0.24));
      } });

      // ---------- ⑤ the kitchen: breakfast for the whole hotel, and room service ----------
      step(-6.6, -4.14, LL('⑤ 厨房 · 早餐和客房送餐', '⑤ Kitchen · Breakfast & Room Service'), C[4], Math.PI);
      K.stove(-6.0, -16.1, { w: 3.2 }); K.stove(-1.6, -16.1, { w: 3.2, wok: false });
      const hood = K.at(-3.8, -16.1, 0, 2.5); K.P(hood, box(8, 0.5, 1.2), '#b9c0c8', 0, 0, 0.1);
      HB.stander(-6.6, -15.0, Math.PI, D.cookA, { arms: -0.9, nod: 0.25 });
      HB.stander(-1.2, -15.0, Math.PI, D.cookB, { arms: -0.9, nod: 0.25 });
      K.fridge(-8.45, -6.2, { ry: H, w: 1.2 }); K.fridge(-8.45, -7.5, { ry: H, w: 1.2 });
      K.cabinet(1.9, -16.3, { w: 1.6, h: 0.9, d: 0.6, color: '#c9ced6' });
      // the pass: plates waiting under the heat lamps
      const lampM = glowMat('#ffb35c', 0.7);
      K.table(-3.6, -11.9, { w: 4.4, d: 1.1, h: 0.92, color: '#c9ced6', leg: '#9aa3ad', items: (g, h) => {
        ['#e9a21f', '#e8694f', '#5aac5f', '#f2d16b', '#c0392b'].forEach((c, i) => { K.P(g, cyl(0.2, 0.2, 0.03, 16), '#ffffff', -1.7 + i * 0.85, h + 0.045, 0.15); K.P(g, sph(0.11, 10, 6), c, -1.7 + i * 0.85, h + 0.08, 0.15, { s: [1, 0.45, 1] }); });
        for (const sx of [-1.4, 0, 1.4]) { K.P(g, cyl(0.012, 0.012, 0.9, 4), '#8a9099', sx, h + 1.15, -0.1); K.P(g, box(0.5, 0.06, 0.2), lampM, sx, h + 0.7, -0.1); }
      } });
      HB.stander(-4.4, -12.95, 0, D.plater, { arms: -0.9, nod: 0.35 });
      HB.serviceCart(0.9, -6.4, 0.3);
      HB.stander(1.9, -6.0, -1.2, D.waiter, { arms: -0.6 });
      K.board(-1.0, 1.9, -4.14, { ry: Math.PI, w: 3.4, h: 1.4, draw: (x, w, h) => {
        x.fillStyle = '#2b2f3a'; x.fillRect(0, 0, w, h);
        tx(x, LL('客房送餐 · 订单', 'Room Service · Orders'), w * 0.05, h * 0.17, h * 0.12, '#ffe9b0', 900);
        [['1806', LL('两碗叻沙', '2 bowls of laksa'), '12:05'], ['2203', LL('生日蛋糕', 'Birthday cake'), '18:30'], ['0905', LL('牛奶和饼干', 'Milk & biscuits'), '20:10'], ['1502', LL('婴儿米糊', 'Baby porridge'), '20:40']].forEach(([a, b, c], i) => {
          const bx = w * (0.04 + i * 0.24), by = h * 0.3;
          x.fillStyle = '#fffaf0'; x.fillRect(bx, by, w * 0.21, h * 0.62);
          tx(x, a, bx + w * 0.105, by + h * 0.15, h * 0.11, '#c0392b', 900, 'center');
          tx(x, b, bx + w * 0.105, by + h * 0.35, h * 0.075, '#2b2f3a', 700, 'center', w * 0.2);
          tx(x, c, bx + w * 0.105, by + h * 0.53, h * 0.07, '#5d6d7e', 700, 'center');
        });
      } });

      // ---------- engineering: lights, air-conditioning, pumps, everything that can break ----------
      K.board(6.0, 2.75, -4.14, { ry: Math.PI, w: 3.2, h: 0.45, text: LL('工程部 · 24 小时维修', 'Engineering · 24-Hour Repairs'), bg: '#2f3b45', fg: '#ffffff' });
      K.board(6.0, 1.55, -4.14, { ry: Math.PI, w: 3.4, h: 1.4, draw: listBoard(LL('今天的维修单', "Today's Repairs"), [[LL('1806 · 台灯不亮', '1806 · Lamp not working'), LL('换灯泡 ✓', 'New bulb ✓'), '#5fd38d'], [LL('1210 · 空调太冷', '1210 · Air-con too cold'), LL('马上去', 'On the way'), '#ffd27a'], [LL('泳池 · 水泵保养', 'Pool · Pump service'), LL('下午 3:00', '3:00 pm')], [LL('宴会厅 · 话筒', 'Ballroom · Mics'), LL('测试好了 ✓', 'Tested ✓'), '#5fd38d']], '#2f3b45') });
      K.table(6.0, -15.9, { w: 3.6, d: 0.9, h: 0.9, color: '#8a6a4a', leg: '#5d6d7e', items: (g, h) => {
        K.P(g, box(0.9, 0.5, 0.45), '#e9eef0', -0.8, h + 0.25, 0);
        for (let i = 0; i < 6; i++) K.P(g, box(0.8, 0.02, 0.02), '#9aa3ad', -0.8, h + 0.08 + i * 0.07, 0.23);
        K.P(g, box(0.5, 0.25, 0.25), '#d9473c', 0.5, h + 0.125, 0.05);
        K.P(g, box(0.4, 0.04, 0.04), '#3b3f4a', 0.5, h + 0.27, 0.05);
        K.P(g, sph(0.06, 10, 8), '#fff3c4', 1.2, h + 0.06, 0.1);
      } });
      K.board(6.0, 1.95, -16.86, { w: 3.4, h: 1.1, draw: (x, w, h) => {
        x.fillStyle = '#c9a66b'; x.fillRect(0, 0, w, h);
        x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 24; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(w * (i + 0.5) / 24, h * (j + 0.5) / 8, 2, 0, 7); x.fill(); }
        x.fillStyle = '#3b3f4a';
        x.fillRect(w * 0.08, h * 0.2, w * 0.03, h * 0.6); x.fillRect(w * 0.06, h * 0.15, w * 0.07, h * 0.1);
        x.fillRect(w * 0.22, h * 0.25, w * 0.02, h * 0.55); x.fillStyle = '#e8694f'; x.fillRect(w * 0.21, h * 0.55, w * 0.04, h * 0.25);
        x.fillStyle = '#3b3f4a'; x.fillRect(w * 0.36, h * 0.2, w * 0.03, h * 0.6); x.fillRect(w * 0.32, h * 0.15, w * 0.11, h * 0.12);
        x.fillStyle = '#f2b632'; x.fillRect(w * 0.52, h * 0.3, w * 0.12, h * 0.4); x.fillStyle = '#3b3f4a'; x.fillRect(w * 0.55, h * 0.4, w * 0.06, h * 0.2);
        x.strokeStyle = '#3b3f4a'; x.lineWidth = 5; x.beginPath(); x.arc(w * 0.8, h * 0.5, h * 0.22, 0, 7); x.stroke();
      } });
      K.shelf(3.45, -14.4, { w: 2.2, ry: H, fill: 'boxes', color: '#9aa3ad' });
      { const ld = K.at(8.4, -15.6); for (const s of [-1, 1]) K.P(ld, box(0.06, 2.4, 0.06), '#c9ced6', s * 0.25, 1.2, 0, { rx: -0.15 }); for (let i = 0; i < 6; i++) K.P(ld, box(0.5, 0.04, 0.05), '#c9ced6', 0, 0.3 + i * 0.36, 0.05 - i * 0.055); K.round(8.4, -15.6, 0.35); }
      { const tb = K.at(8.3, -6.0); K.P(tb, box(1.0, 0.45, 0.45), '#d9473c', 0, 0.23, 0); K.P(tb, box(0.8, 0.05, 0.05), '#3b3f4a', 0, 0.5, 0); K.solid(8.3, -6.0, 1.0, 0.45); }
      HB.stander(6.5, -14.85, Math.PI, D.appr, { arms: -0.9, nod: 0.3 });

      // ---------- ⑥ the ballroom: a conference by day, a wedding tonight ----------
      step(18.0, -16.86, LL('⑥ 宴会厅 · 会议和婚宴', '⑥ Ballroom · Meetings & Weddings'), C[5]);
      const stg = K.at(20.65, -10.6); K.P(stg, box(2.5, 0.4, 6.0), '#5a2a33', 0, 0.2, 0); K.solid(20.65, -10.6, 2.5, 6.0);
      K.P(stg, box(0.5, 1.0, 0.45), '#7a5a3c', -0.6, 0.9, 1.4);
      HB.standOn(20.6, -9.2, -H, D.speaker, { arms: -0.5, nod: 0.05 }, 0.4);
      K.board(21.86, 2.1, -11.6, { ry: -H, w: 3.6, h: 2.0, glow: 0.3, draw: (x, w, h) => {
        x.fillStyle = '#f4faf6'; x.fillRect(0, 0, w, h);
        tx(x, LL('绿色建筑大会', 'Green Building Conference'), w / 2, h * 0.17, h * 0.12, '#2a7d4f', 900, 'center');
        tx(x, LL('怎样让大楼更省电、更省水？', 'How can buildings save power and water?'), w / 2, h * 0.3, h * 0.07, '#3d4a5c', 700, 'center');
        x.fillStyle = '#c9d6cf'; x.fillRect(w * 0.12, h * 0.42, w * 0.22, h * 0.48);
        x.fillStyle = '#3559b8'; for (let i = 0; i < 4; i++) x.fillRect(w * 0.14 + i * w * 0.05, h * 0.36, w * 0.04, h * 0.05);
        x.fillStyle = '#5aac5f'; x.beginPath(); x.ellipse(w * 0.23, h * 0.42, w * 0.13, h * 0.04, 0, 0, 7); x.fill();
        [[LL('太阳能板发电', 'Solar panels make power'), '#e9a21f'], [LL('收集雨水来用', 'Collect rainwater to use'), '#2a8fbf'], [LL('屋顶种满植物', 'Plants all over the roof'), '#5aac5f']].forEach(([s, c], i) => {
          x.fillStyle = c; x.beginPath(); x.arc(w * 0.45, h * (0.5 + i * 0.15), h * 0.035, 0, 7); x.fill();
          tx(x, s, w * 0.5, h * (0.525 + i * 0.15), h * 0.08, '#2b2f3a', 700);
        });
      } });
      const banquet = (x, z, people) => {
        K.table(x, z, { r: 1.0, h: 0.78, cloth: '#ffffff', items: (g, h) => { K.P(g, cyl(0.12, 0.15, 0.3, 10), HB.brassM, 0, h + 0.15, 0); K.P(g, sph(0.18, 10, 8), '#f2abc2', 0, h + 0.42, 0); } });
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3 + 0.5, c = K.chairIn(K.at(x + Math.sin(a) * 1.35, z + Math.cos(a) * 1.35), 0, 0, a + Math.PI, '#d9b46a');
          if (people[i]) seatPerson(c, 0, 0, people[i], { arms: -0.6, nod: 0.05 }, 0.52);
        }
      };
      banquet(12.2, -14.4, [ATT[0], null, ATT[1], ATT[2], null, null]);
      banquet(16.2, -14.4, [null, ATT[3], null, ATT[4], ATT[5], null]);
      banquet(17.0, -8.4, [ATT[6], null, null, ATT[7], null, null]);
      K.board(12.6, 1.9, -16.86, { w: 3.6, h: 1.3, draw: listBoard(LL('宴会厅今天', 'Ballroom Today'), [['09:00', LL('绿色建筑大会', 'Green Building Conference')], ['13:00', LL('布置婚宴', 'Set up the wedding dinner')], ['19:00', LL('婚宴开始', 'Wedding dinner starts')]], '#8a2e3e') });
      K.table(20.9, -15.6, { r: 0.55, h: 0.75, cloth: '#ffffff', items: (g, h) => {
        [[0.38, 0.2, '#ffffff'], [0.28, 0.18, '#fbf3df'], [0.18, 0.16, '#ffffff']].reduce((y, [r, t, c]) => { K.P(g, cyl(r, r, t, 20), c, 0, y + t / 2, 0); return y + t; }, h);
        K.P(g, sph(0.06, 8, 6), '#e85d75', 0, h + 0.6, 0);
      } });

      // ---------- ⑦ the rooftop pool: the lifeguard watches every swimmer ----------
      step(20.4, 6.86, LL('⑦ 顶楼泳池 · 安全第一', '⑦ Rooftop Pool · Safety First'), C[6], Math.PI);
      K.board(21.86, 1.6, 2.1, { ry: -H, w: 6.0, h: 2.4, draw: (x, w, h) => {
        const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fc9ea'); g.addColorStop(0.7, '#f6dcb0'); g.addColorStop(0.71, '#3d8fb5'); g.addColorStop(1, '#2a6f93');
        x.fillStyle = g; x.fillRect(0, 0, w, h);
        x.fillStyle = '#5f7a8c'; for (let i = 0; i < 16; i++) { const bh = h * (0.12 + (i * 53 % 45) / 100); x.fillRect(i * w / 16, h * 0.71 - bh, w / 16 - 3, bh); }
        x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 6; i++) x.fillRect(w * (0.1 + i * 0.15), h * (0.78 + (i % 3) * 0.06), w * 0.08, 3);
      } });
      const pool = K.at(17.2, 2.1);
      K.P(pool, box(8.6, 0.3, 4.4), '#e9eef0', 0, 0.15, 0);
      const water = K.P(pool, box(8.2, 0.03, 4.0), HB.waterM, 0, 0.335, 0); water.castShadow = false;
      // the rim: white coping on three sides, and the far end where the water spills over the edge
      for (const s of [-1, 1]) K.P(pool, box(8.6, 0.12, 0.2), '#f4f6f7', 0, 0.36, s * 2.1);
      K.P(pool, box(0.2, 0.12, 4.0), '#f4f6f7', -4.2, 0.36, 0);
      K.P(pool, box(0.25, 0.22, 4.4), '#9fd8ef', 4.45, 0.11, 0);
      for (const z of [-0.8, -0.4]) K.P(pool, cyl(0.03, 0.03, 0.9, 6), '#d9dee3', -4.1, 0.6, z, { rz: 0.3 });
      K.solid(17.2, 2.1, 8.6, 4.4);
      HB.stander(15.0, 2.6, 0.6, D.poolKid, { arms: 0.5 });
      K.P(K.at(15.0, 2.6), new THREE.TorusGeometry(0.3, 0.09, 8, 18), '#ff7a2d', 0, 0.62, 0, { rx: H });
      HB.lounger(17.8, -2.4, 0, D.swimA); HB.lounger(19.2, -2.4, 0); HB.lounger(20.6, -2.4, 0, D.swimB);
      HB.parasol(18.5, -3.5, '#f2b632'); HB.parasol(19.9, -3.5, '#2a8fbf');
      HB.guardChair(11.4, 5.6, H);
      K.board(13.6, 1.8, 6.86, { ry: Math.PI, w: 2.6, h: 1.3, draw: listBoard(LL('泳池守则', 'Pool Rules'), [LL('· 不在池边奔跑', '· No running by the pool'), LL('· 小朋友要有大人陪', '· Kids swim with a grown-up'), LL('· 听救生员的话', '· Listen to the lifeguard'), LL('· 打雷下雨要上岸', '· Get out when it storms')], '#2a8fbf', '#ffffff') });
      K.shelf(21.45, 5.8, { w: 1.6, h: 1.2, d: 0.5, ry: -H, fill: 'linen', color: '#ffffff' });
      K.plant(10.6, -3.4); K.plant(21.4, -3.5);
    },
    spots: {
      start: [0, 14.8, Math.PI],
      mentor: [-6.6, 4.4, 0.8],
      staff: {
        concierge: [11.5, 15.3, -H], frontdesk: [-11.4, 10.2, 0], housekeeper: [-13.6, 4.9, -0.8], laundry: [-14.4, -8.4, 0.6],
        chef: [-2.6, -10.4, Math.PI], events: [13.2, -9.6, 0.5], engineer: [5.0, -7.2, 0.3], lifeguard: [12.2, -1.4, 0.9], relations: [18.0, 15.6, Math.PI],
      },
      guests: { tourist: [-2.6, 10.0], business: [14.2, 11.6] },
      knows: { depts: [-20.4, 12.4, H], access: [-11.0, -2.0, -H], linen: [-13.9, -13.4, 0], convention: [9.8, -6.6, H] },
      posts: [[-16.6, 0.2, -H], [-10.0, 10.2, 0], [16.2, 15.6, Math.PI], [-8.6, -2.0, -H]],
    },
  },

  curator: {
    // the arts centre laid out along the journey of an artwork, round the curators' office in the middle: ① the art
    // shuttle brings it in its crate → ② the registrar opens it in the store and writes its condition report → ③ the
    // conservator checks and cleans it → ④ the installer hangs it at the right height → ⑤ the docent shows it to visitors
    // on opening day. The same building puts on shows: ⑥ the lights are tried out on stage → ⑦ the dancers get ready
    // backstage → ⑧ and in the workshop everyone has a go themselves. The visitors come back in through the lobby.
    size: [44, 34], door: 0, wall: '#f3efe8', outer: 'plain', accent: '#a04fc9',
    rooms: [
      [LL('艺术品运输车', 'Art Transport Van'), 13.6, 12.75, 18.0, 15.25, 'none', ''],
      [LL('大堂 · 售票处', 'Lobby · Box Office'), -10, 7, 10, 17, 'stone', '#ebe6dc'], [LL('装卸区', 'Loading Bay'), 10, 7, 22, 17, 'stone', '#c3c6c8'], [LL('艺术工作坊', 'Art Workshop'), -22, 7, -10, 17, 'wood', '#d6b48c'],
      [LL('后台 · 化妆间', 'Backstage · Dressing Room'), -22, -4, -10, 7, 'wood', '#b9a58c'], [LL('策展办公室', "Curators' Office"), -10, -4, 10, 7, 'carpet', '#c7c0d6'], [LL('藏品库房', 'Collection Store'), 10, -4, 22, 7, 'grid', '#ccc7bd'],
      [LL('剧场', 'Theatre'), -22, -17, -10, -4, 'wood', '#5a3b3b'], [LL('展厅', 'Gallery'), -10, -17, 10, -4, 'wood', '#d2c4ad'], [LL('文物修复室', 'Conservation Room'), 10, -17, 22, -4, 'tile', '#e6eaea'],
    ],
    walls: [
      [-22, 7, 22, 7, -16, 0, 12], [-22, -4, 22, -4, -20.2, 6, 16],
      [-10, -17, -10, 17, -6, 9], [10, -17, 10, 17, -10.5, 14],
    ],
    glass: [[-10, 7, 10, 7]],
    // the ramp up into the art shuttle, and its floor
    lift: (x, z) => (Math.abs(z - 14) < 0.78 && x > 12.0 && x < 13.6 ? 0.8 * (x - 12.0) / 1.6
      : x >= 13.6 && x <= 18.0 && Math.abs(z - 14) <= 1.25 ? 0.8 : 0),
    props(K) {
      const A = artBits(K), tx = A.text;
      const step = (x, z, text, bg, ry = 0, y = 2.8) => K.board(x, y, z, { ry, w: 3.2, h: 0.5, text, bg, fg: '#ffffff' });
      const C = ['#5d6d7e', '#8a6a4a', '#2a8c84', '#e9a21f', '#c0457a', '#3559b8', '#7a2f5e', '#5aac5f'];
      const NAMES = [LL('运到', 'Arrive'), LL('登记', 'Log'), LL('修复', 'Restore'), LL('布展', 'Hang'), LL('导览', 'Tour'), LL('彩排', 'Rehearse'), LL('后台', 'Backstage'), LL('创作', 'Create')];
      const D = {
        mover1: { skin: 2, hair: 'short', hairColor: 0, outfit: '#3b4a5f', pants: '#2b2f3a', vest: '#f2b632' },
        mover2: { skin: 4, hair: 'short', hairColor: 0, outfit: '#3b4a5f', pants: '#2b2f3a', vest: '#f2b632', head: 'cap', hat: '#3b4a5f' },
        carry1: { skin: 1, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#3b4252', apron: '#8a6a4a' },
        carry2: { skin: 3, hair: 'bun', hairColor: 0, outfit: '#ffffff', pants: '#3b4252', apron: '#8a6a4a' },
        cons2: { skin: 1, hair: 'long', hairColor: 0, outfit: '#d7e6f5', pants: '#3b4252', coat: '#ffffff', extra: 'glasses' },
        writer: { skin: 0, hair: 'bun', hairColor: '#6e4027', outfit: '#f2e6d8', pants: '#4a3f55' },
        tick1: { skin: 1, hair: 'long', hairColor: 0, outfit: '#ffffff', pants: '#2b2f3a', jacket: '#a04fc9' },
        tick2: { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2b2f3a', jacket: '#a04fc9', tie: '#f2b632' },
        dad: { skin: 1, hair: 'short', hairColor: 0, outfit: '#4d8ff0', pants: '#2b3445' },
        mum: { skin: 1, hair: 'long', hairColor: 0, outfit: '#f6e3c3', pants: '#4a3f35', bag: '#e8694f' },
        boy: { skin: 1, hair: 'spiky', hairColor: 0, outfit: '#f2b632', pants: '#2a4d8f', age: 'kid' },
        oldA: { skin: 2, hair: 'short', hairColor: '#cfcfcf', outfit: '#e9eef4', pants: '#5d6d7e' },
        oldB: { skin: 2, hair: 'none', head: 'tudung', hat: '#9b6fe0', outfit: '#f4f1ea', pants: '#5d6d7e' },
        fan1: { skin: 0, hair: 'long', hairColor: '#c9a66b', outfit: '#5fb3a1', pants: '#3a3f4b', hold: 'camera' },
        fan2: { skin: 4, hair: 'short', hairColor: 0, outfit: '#e8694f', pants: '#2b3445' },
        guard: { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#1f2d4d', jacket: '#1f2d4d', head: 'peak', hat: '#1f2d4d', hold: 'walkie' },
        tourKids: [
          { skin: 1, hair: 'twin', hairColor: 0, outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
          { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
          { skin: 2, hair: 'none', head: 'tudung', hat: '#ffffff', outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
          { skin: 4, hair: 'spiky', hairColor: 0, outfit: '#ffffff', pants: '#2c4a8a', age: 'kid' },
        ],
        teacher: { skin: 1, hair: 'bun', hairColor: 0, outfit: '#9fd4c9', pants: '#3a3f4b', hold: 'clipboard' },
        looker1: { skin: 0, hair: 'short', hairColor: '#cfcfcf', outfit: '#6f8f5a', pants: '#4a4033', extra: 'glasses' },
        looker2: { skin: 0, hair: 'bun', hairColor: '#d8d8d8', outfit: '#c94f6d', pants: '#4a4a5a' },
        light2: { skin: 2, hair: 'short', hairColor: 0, outfit: '#26262e', pants: '#26262e', head: 'cap', hat: '#26262e', hold: 'wrench' },
        dancers: [
          { skin: 1, hair: 'bun', hairColor: 0, outfit: '#2a8fbf', pants: '#2a8fbf', shoes: '#ffffff' },
          { skin: 3, hair: 'bun', hairColor: 0, outfit: '#5fd3c4', pants: '#2a8fbf', shoes: '#ffffff' },
          { skin: 4, hair: 'short', hairColor: 0, outfit: '#3559b8', pants: '#3559b8', shoes: '#ffffff' },
          { skin: 2, hair: 'bun', hairColor: 0, outfit: '#5fd3c4', pants: '#2a8fbf', shoes: '#ffffff' },
          { skin: 0, hair: 'long', hairColor: '#c9a66b', outfit: '#2a8fbf', pants: '#2a8fbf', shoes: '#ffffff' },
          { skin: 1, hair: 'short', hairColor: 0, outfit: '#3559b8', pants: '#3559b8', shoes: '#ffffff' },
        ],
        director: { skin: 1, hair: 'short', hairColor: '#a7a7a7', outfit: '#26262e', pants: '#26262e', extra: 'glasses', hold: 'book' },
        sound: { skin: 0, hair: 'long', hairColor: 0, outfit: '#26262e', pants: '#26262e', extra: 'phones' },
        makeup: { skin: 2, hair: 'bun', hairColor: 0, outfit: '#26262e', pants: '#26262e', apron: '#e88fb0', hold: 'brush' },
        kids: [
          { skin: 1, hair: 'twin', hairColor: 0, outfit: '#e88fb0', pants: '#2a4d8f', age: 'kid', apron: '#f2b632' },
          { skin: 3, hair: 'short', hairColor: 0, outfit: '#4d8ff0', pants: '#2a4d8f', age: 'kid', apron: '#f2b632' },
          { skin: 2, hair: 'spiky', hairColor: 0, outfit: '#5aac5f', pants: '#3a3f4b', age: 'kid', apron: '#f2b632' },
          { skin: 4, hair: 'long', hairColor: 0, outfit: '#f2b632', pants: '#2a4d8f', age: 'kid', apron: '#f2b632' },
          { skin: 0, hair: 'short', hairColor: '#c9a66b', outfit: '#e8694f', pants: '#2a4d8f', age: 'kid', apron: '#f2b632' },
          { skin: 1, hair: 'none', head: 'tudung', hat: '#5fb3a1', outfit: '#ffffff', pants: '#2a4d8f', age: 'kid', apron: '#f2b632' },
        ],
        parent: { skin: 4, hair: 'short', hairColor: 0, outfit: '#9b6fe0', pants: '#3a3f4b', hold: 'camera' },
      };
      // a cream card with a title and lines (a line may be [text, colour])
      const card = (title, rows, bg = '#fffaf0', tc = '#5a3b6b') => (x, w, h) => {
        x.fillStyle = bg; x.fillRect(0, 0, w, h);
        tx(x, title, w * 0.06, h * 0.2, h * 0.13, tc, 900);
        const gap = 0.7 / rows.length;
        rows.forEach((r, i) => { const [s, c] = Array.isArray(r) ? r : [r, '#2b2f3a']; tx(x, s, w * 0.06, h * (0.36 + gap * (i + 0.55)), h * Math.min(0.085, gap * 0.6), c, 700); });
      };

      // ---------- the lobby: tickets, today's shows, the whole journey on one poster ----------
      K.board(0, 2.75, 16.8, { ry: Math.PI, w: 4.8, h: 0.6, text: LL('滨海艺术中心 · 欢迎光临', 'Esplanade · Welcome'), bg: '#a04fc9', fg: '#ffffff' });
      K.counter(-8.6, 14.2, { ry: H, w: 3.0, d: 0.8, color: '#a04fc9', top: '#f3efe8', band: '#f2b632' });
      for (const z of [13.4, 15.0]) K.monitor(K.at(-8.75, z, H), 0, 1.12, 0, 'chart', 0.34);
      K.board(-9.86, 2.5, 14.2, { ry: H, w: 3.0, h: 0.5, text: LL('售票处 · 今日演出', "Box Office · Today's Shows"), bg: '#a04fc9', fg: '#ffffff' });
      A.stander(-9.5, 13.4, H, D.tick1, { arms: -0.6, nod: 0.1 });
      A.stander(-9.5, 15.0, H, D.tick2, { arms: -0.5 });
      A.stander(-7.4, 13.6, -H, D.dad, { arms: -0.4 });
      A.stander(-7.2, 14.5, -H + 0.2, D.mum, { arms: -0.2 });
      A.stander(-7.0, 15.3, -H + 0.5, D.boy, { arms: -0.3, nod: -0.2 });
      // banners for today's shows, hung across the lobby
      [[LL('音乐会 · 海的声音', 'Concert · Sound of the Sea'), '#2a8c84', -5.4], [LL('舞蹈 · 海底世界', 'Dance · Under the Sea'), '#3559b8', 0], [LL('展览 · 家在新加坡', 'Exhibition · Home in Singapore'), '#c0457a', 5.4]].forEach(([t, c, x]) => {
        const g = K.at(x, 10.8);
        for (const sx of [-0.8, 0.8]) K.P(g, cyl(0.012, 0.012, 0.5, 4), '#8a9099', sx, 2.95, 0);
        K.P(g, box(1.9, 0.5, 0.04), c, 0, 2.55, 0);
        sign(g, t, 1.8, 0.42, 0, 2.55, 0.025, { bg: c, fg: '#ffffff' });
        sign(g, t, 1.8, 0.42, 0, 2.55, -0.025, { ry: Math.PI, bg: c, fg: '#ffffff' });
      });
      A.model(4.2, 12.6);
      A.stander(3.3, 14.0, Math.PI - 0.4, D.oldA, { arms: -0.2, nod: 0.25 });
      A.stander(4.4, 14.2, Math.PI + 0.2, D.oldB, { arms: -0.3, nod: 0.25 });
      { const g = K.bench(-4.4, 13.4, { w: 2.4, color: '#7a5a3c' }); seatPerson(g, -0.5, 0, D.fan1, { arms: -0.7, nod: 0.3 }, 0.49, -0.25); }
      A.poster(-4.4, 8.2, 0, 4.4, 1.8, (x, w, h) => {
        x.fillStyle = '#fbf7f0'; x.fillRect(0, 0, w, h);
        tx(x, LL('一件作品的旅程', "An Artwork's Journey"), w / 2, h * 0.16, h * 0.12, '#5a3b6b', 900, 'center');
        tx(x, LL('从运到这里，到挂上墙、走上台，有多少人在帮忙？', 'From arriving here to the wall or the stage: how many people help?'), w / 2, h * 0.27, h * 0.06, '#5d6d7e', 700, 'center');
        const cw = w / 8;
        NAMES.forEach((s, i) => {
          const cx = cw * (i + 0.5), cy = h * 0.47;
          x.fillStyle = C[i]; x.beginPath(); x.arc(cx, cy, h * 0.09, 0, 7); x.fill();
          tx(x, String(i + 1), cx, cy + h * 0.035, h * 0.1, '#ffffff', 900, 'center');
          tx(x, s, cx, h * 0.67, h * 0.075, '#5a3b6b', 700, 'center', cw * 0.94);
          if (i < 7) { x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(cx + cw * 0.36, cy - h * 0.03); x.lineTo(cx + cw * 0.36 + h * 0.045, cy); x.lineTo(cx + cw * 0.36, cy + h * 0.03); x.fill(); }
        });
        x.fillStyle = '#efe6f5'; x.fillRect(w * 0.04, h * 0.76, w * 0.92, h * 0.16);
        tx(x, LL('① – ⑤ 一件作品走进展厅  ·  ⑥ – ⑧ 一场演出走上舞台', '① – ⑤ An artwork goes into the gallery  ·  ⑥ – ⑧ A show goes on stage'), w / 2, h * 0.87, h * 0.065, '#5a3b6b', 700, 'center');
      });
      // the arts festival programme: the supervisor's post
      K.board(9.86, 1.7, 9.6, { ry: -H, w: 4.0, h: 2.0, draw: (x, w, h) => {
        x.fillStyle = '#2b2140'; x.fillRect(0, 0, w, h);
        tx(x, LL('艺术节节目单 · 周末两天', 'Festival Programme · Weekend'), w * 0.05, h * 0.15, h * 0.1, '#ffd27a', 900);
        [[LL('星期六', 'Saturday'), [['10:00', LL('儿童工作坊', "Kids' Workshop")], ['15:00', LL('舞蹈 · 海底世界', 'Dance · Under the Sea')], ['19:30', LL('海边户外音乐会', 'Seaside Concert')]]], [LL('星期天', 'Sunday'), [['10:00', LL('展厅导览', 'Gallery Tour')], ['14:00', LL('后台开放日', 'Backstage Open Day')], ['19:30', LL('音乐会 · 海的声音', 'Concert · Sound of the Sea')]]]].forEach(([d, rows], j) => {
          const bx = w * (0.05 + j * 0.47);
          x.fillStyle = j ? '#3559b8' : '#c0457a'; x.fillRect(bx, h * 0.24, w * 0.43, h * 0.12);
          tx(x, d, bx + w * 0.02, h * 0.33, h * 0.075, '#ffffff', 900);
          rows.forEach(([t, s], i) => { const y = h * (0.5 + i * 0.15); tx(x, t, bx + w * 0.01, y, h * 0.065, '#ffd27a', 900); tx(x, s, bx + w * 0.12, y, h * 0.065, '#ffffff', 700, 'left', w * 0.31); });
        });
        tx(x, LL('先排安全检查和答应好的演出，再挑精彩节目', 'Safety checks and promised shows first, then the best of the rest'), w / 2, h * 0.95, h * 0.06, '#c7c0d6', 700, 'center');
      } });
      K.plant(-9.3, 16.3); K.plant(9.3, 16.3); K.plant(-9.3, 7.7); K.plant(9.3, 7.7);

      // ---------- ① the loading bay: the art shuttle brings the works in their crates ----------
      A.artTruck(13.6, 14.0);
      step(17.4, 7.14, LL('① 作品运到 · 恒温运输车', '① Artworks Arrive · Climate-Controlled Van'), C[0]);
      A.crate(15.6, 9.2, 2.4, 1.9, 0.5, 0, LL('此面向上 ↑', 'This Way Up ↑'));
      A.stander(14.1, 9.3, H, D.mover1, { arms: -0.9, nod: 0.1 });
      A.stander(17.1, 9.3, -H, D.mover2, { arms: -0.9, nod: 0.1 });
      A.crate(19.4, 8.4, 1.2, 1.1, 1.1, 0, LL('小心轻放', 'Fragile'));
      { // a pallet jack with a crate on it
        const g = K.at(20.6, 11.2, -H); K.P(g, box(1.0, 0.1, 1.2), '#e2483d', 0, 0.1, 0); K.P(g, box(0.08, 1.0, 0.08), '#e2483d', 0, 0.55, -0.7, { rx: 0.3 }); K.P(g, box(0.3, 0.05, 0.05), '#2b2f3a', 0, 1.0, -0.85);
        K.P(g, box(0.9, 0.7, 0.9), '#c9a66b', 0, 0.5, 0.05); K.solid(20.6, 11.2, 1.4, 1.2);
      }
      K.board(21.86, 1.6, 14.0, { ry: -H, w: 4.4, h: 3.0, draw: (x, w, h) => {
        x.fillStyle = '#b9c0c8'; x.fillRect(0, 0, w, h);
        x.fillStyle = '#9aa3ad'; for (let i = 0; i < 18; i++) x.fillRect(0, i * h / 18, w, 3);
        x.fillStyle = '#f2b632'; x.fillRect(0, h - 14, w, 14);
        tx(x, LL('卸货门', 'Loading Door'), w / 2, h * 0.2, h * 0.1, '#3b3f4a', 900, 'center');
      } });

      // ---------- ② the store: crates opened, every work checked, numbered and put away ----------
      step(19.6, -3.86, LL('② 开箱登记 · 写状况报告', '② Unpack & Log · Condition Report'), C[1]);
      A.rack(18.2, 4.2, 6.0, [['sea', -1.6, 1.6, 1.6, 1.1, 1], ['dots', 0.6, 1.5, 1.2, 1.4, 1], ['orchid', 2.2, 1.6, 0.9, 1.3, 1], ['lines', -1.0, 1.5, 1.6, 1.2, -1], ['shops', 1.4, 1.6, 1.6, 1.0, -1]]);
      A.rack(18.2, 1.3, 6.0, [['boat', -1.8, 1.5, 1.4, 1.0, 1], ['lines', 0.2, 1.7, 1.0, 1.4, 1], ['sea', 2.0, 1.4, 1.2, 0.9, 1], ['dots', -0.6, 1.5, 1.6, 1.1, -1]]);
      K.board(10.14, 1.7, 4.4, { ry: H, w: 2.6, h: 1.3, glow: 0.4, draw: (x, w, h) => {
        x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h);
        tx(x, LL('库房温湿度', 'Store Climate'), w * 0.06, h * 0.22, h * 0.13, '#ffe9b0', 900);
        tx(x, LL('温度  21°C', 'Temp  21°C'), w * 0.06, h * 0.5, h * 0.15, '#ffffff', 900); tx(x, LL('湿度  55%', 'Humidity  55%'), w * 0.06, h * 0.75, h * 0.15, '#ffffff', 900);
        tx(x, LL('稳定 ✓', 'Steady ✓'), w * 0.94, h * 0.62, h * 0.15, '#5fd38d', 900, 'right');
      } });
      K.board(10.14, 2.2, 1.0, { ry: H, w: 2.4, h: 0.5, text: LL('戴手套 · 轻拿轻放', 'Wear Gloves · Handle Gently'), bg: '#8a6a4a', fg: '#ffffff' });
      // the inspection table: a painting just out of its crate, gloves, a torch and the report
      K.table(13.2, -1.4, { w: 2.6, d: 1.2, h: 0.86, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
        K.P(g, box(1.5, 0.03, 0.95), '#fbfaf6', -0.3, h + 0.015, 0);
        const p = K.P(g, new THREE.PlaneGeometry(1.3, 0.8), artMat('sea'), -0.3, h + 0.035, 0, { rx: -H }); p.castShadow = false;
        K.P(g, box(1.36, 0.03, 0.86), '#7a5a3c', -0.3, h + 0.02, 0);
        for (const dz of [-0.2, 0.05]) K.P(g, box(0.12, 0.03, 0.2), '#ffffff', 0.85, h + 0.015, dz, { ry: 0.3 });
        K.P(g, cyl(0.04, 0.04, 0.22, 8), '#2b2f3a', 0.8, h + 0.04, 0.35, { rz: H });
      } });
      A.crate(19.6, -2.3, 1.8, 0.7, 1.2, 0, '');
      { const g = K.at(19.6, -2.3); K.P(g, box(1.6, 0.06, 1.0), '#f4f1ea', 0, 0.62, 0); K.P(g, box(1.8, 1.2, 0.08), '#c9a66b', 0, 0.62, -0.7, { rx: 0.35 }); }
      A.stander(16.0, -1.0, H, D.carry1, { arms: -0.7 });
      A.stander(18.0, -1.0, -H, D.carry2, { arms: -0.7 });
      K.painting(17.0, 0.95, -1.0, { art: 'boat', w: 1.4, h: 0.95, label: false });
      K.shelf(21.45, -0.6, { w: 2.0, ry: -H, fill: 'boxes', color: '#9aa3ad' });

      // ---------- ③ the conservation lab: every work gets a check-up, and some a careful clean ----------
      step(12.8, -16.86, LL('③ 修复检查 · 修旧如旧', '③ Conservation · Keep It as It Was'), C[2]);
      K.table(15.2, -13.8, { w: 3.2, d: 1.6, h: 0.86, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
        K.P(g, box(1.6, 0.03, 1.1), '#7a5a3c', -0.4, h + 0.015, 0);
        const p = K.P(g, new THREE.PlaneGeometry(1.5, 1.0), artMat('boat'), -0.4, h + 0.035, 0, { rx: -H }); p.castShadow = false;
        // a magnifier lamp on its arm, cotton swabs and a jar
        K.P(g, cyl(0.12, 0.12, 0.05, 12), '#3b3f4a', 0.9, h + 0.025, -0.5);
        K.P(g, cyl(0.02, 0.02, 0.8, 6), '#3b3f4a', 0.9, h + 0.4, -0.5);
        K.P(g, cyl(0.02, 0.02, 0.9, 6), '#3b3f4a', 0.45, h + 0.8, -0.3, { rz: 1.2 });
        K.P(g, new THREE.TorusGeometry(0.16, 0.03, 8, 20), '#3b3f4a', 0.0, h + 0.62, -0.12, { rx: H });
        K.P(g, cyl(0.15, 0.15, 0.01, 18), soft({ color: '#dff3ff', transparent: true, opacity: 0.5 }), 0.0, h + 0.62, -0.12);
        for (let i = 0; i < 5; i++) K.P(g, cyl(0.006, 0.006, 0.16, 4), '#ffffff', 0.9 + i * 0.05, h + 0.01, 0.35, { rx: H });
        K.P(g, cyl(0.07, 0.07, 0.16, 10), '#cfe8ef', 1.3, h + 0.08, 0.3);
      } });
      A.easel(12.6, -7.4, 0, 1.6, 1.1, (x, w, h) => {
        ART.boat(x, w, h);
        x.fillStyle = 'rgba(92,70,30,0.55)'; x.fillRect(0, 0, w / 2, h);
        x.fillStyle = '#ffffff'; x.fillRect(w / 2 - 1, 0, 3, h);
        x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, h * 0.8, w, h * 0.2);
        tx(x, LL('清洁前', 'Before'), w * 0.25, h * 0.94, h * 0.12, '#ffffff', 900, 'center'); tx(x, LL('清洁后', 'After'), w * 0.75, h * 0.94, h * 0.12, '#ffffff', 900, 'center');
      });
      A.worker(21.1, -9.0, -H, [[0, D.cons2, { arms: -0.9, nod: 0.45 }]], { w: 1.6, pc: false, color: '#e9eef0', items: g => {
        K.P(g, box(0.3, 0.06, 0.3), '#2b2f3a', 0, 0.82, -0.1);
        K.P(g, box(0.07, 0.4, 0.07), '#e9eef0', 0, 1.0, -0.2);
        K.P(g, cyl(0.05, 0.04, 0.22, 10), '#2b2f3a', 0, 1.15, -0.05, { rx: 0.5 });
        K.P(g, box(0.18, 0.02, 0.14), '#fbfaf6', 0, 0.86, 0.02);
      } });
      K.table(19.4, -15.6, { w: 2.0, d: 0.9, h: 0.86, color: '#e9eef0', leg: '#9aa3ad', items: (g, h) => {
        // a bowl put back together piece by piece, and the pieces still waiting
        K.P(g, new THREE.SphereGeometry(0.22, 16, 8, 0, Math.PI * 1.4, Math.PI / 2, Math.PI / 2), soft({ color: '#9fc3d6', side: THREE.DoubleSide }), -0.4, h + 0.22, 0);
        for (let i = 0; i < 5; i++) K.P(g, box(0.1, 0.02, 0.07), '#9fc3d6', 0.2 + (i % 3) * 0.16, h + 0.01, -0.1 + Math.floor(i / 3) * 0.18, { ry: i });
      } });
      K.shelf(10.45, -15.2, { w: 2.4, ry: H, fill: 'bottles', color: '#c9ced6' });
      K.board(19.6, 1.9, -16.86, { w: 2.8, h: 1.4, glow: 0.5, draw: (x, w, h) => {
        x.fillStyle = '#1c1030'; x.fillRect(0, 0, w, h);
        x.fillStyle = '#3d2a5c'; x.fillRect(w * 0.08, h * 0.12, w * 0.4, h * 0.6);
        x.fillStyle = '#c6ff6b'; for (const [px, py, r] of [[0.18, 0.3, 0.05], [0.35, 0.55, 0.04], [0.26, 0.6, 0.03]]) { x.beginPath(); x.arc(w * px, h * py, h * r * 2, 0, 7); x.fill(); }
        tx(x, LL('紫外线灯下看一看', 'Look under UV light:'), w * 0.53, h * 0.3, h * 0.11, '#e1d2f5', 900);
        tx(x, LL('以前修补过的地方', 'old repairs'), w * 0.53, h * 0.5, h * 0.085, '#ffffff', 700);
        tx(x, LL('会发出不一样的光', 'glow a different colour'), w * 0.53, h * 0.65, h * 0.085, '#ffffff', 700);
        tx(x, LL('修复师要先看清楚，再动手', 'Conservators look carefully before they start'), w * 0.08, h * 0.9, h * 0.08, '#c7c0d6', 700);
      } });

      // ---------- the curators' office in the middle: choosing the story, planning the rooms ----------
      K.table(-1.6, 2.0, { w: 4.4, d: 2.4, h: 0.8, color: '#e2d3b8', items: (g, h) => {
        // a white card model of the new show: rooms, little paintings on the walls, tiny visitors
        const y = h + 0.03;
        K.P(g, box(3.8, 0.04, 2.0), '#fbfaf6', 0, y, 0);
        for (const [wx, wz, ww, wd] of [[0, -0.98, 3.8, 0.04], [-1.88, 0, 0.04, 2.0], [1.88, 0, 0.04, 2.0], [-0.6, -0.35, 0.04, 1.3], [0.7, 0.3, 0.04, 1.3]]) K.P(g, box(ww, 0.28, wd), '#ffffff', wx, y + 0.16, wz);
        [['#e8694f', -1.3], ['#4d8ff0', -0.9], ['#f2b632', 0.1], ['#5aac5f', 0.5], ['#c0457a', 1.3]].forEach(([c, px]) => K.P(g, box(0.18, 0.12, 0.01), c, px, y + 0.17, -0.95));
        for (const [px, pz] of [[-1.2, 0.5], [0.1, 0.6], [1.3, -0.3], [-0.2, -0.6]]) K.P(g, cyl(0.03, 0.03, 0.14, 6), '#5a3b6b', px, y + 0.09, pz);
        K.P(g, box(0.12, 0.1, 0.12), '#fbfaf6', 1.2, y + 0.07, 0.5); K.P(g, sph(0.05, 8, 6), '#2a8c84', 1.2, y + 0.16, 0.5);
      } });
      sign(K.at(-1.6, 3.24), LL('新展览模型 · 家在新加坡', 'New Show Model · Home in Singapore'), 1.6, 0.24, 0, 0.62, 0, { bg: '#5a3b6b', fg: '#ffffff' });
      K.board(-4.2, 1.7, -3.86, { w: 6.0, h: 2.2, draw: (x, w, h) => {
        x.fillStyle = '#c9a66b'; x.fillRect(0, 0, w, h);
        x.fillStyle = '#fbf7f0'; x.fillRect(w * 0.03, h * 0.05, w * 0.94, h * 0.15);
        tx(x, LL('这次的主题：家在新加坡', 'Theme: Home in Singapore'), w * 0.05, h * 0.16, h * 0.09, '#5a3b6b', 900);
        tx(x, LL('挑哪些作品？', 'Which works?'), w * 0.95, h * 0.16, h * 0.07, '#8a6a4a', 700, 'right');
        const works = [[LL('组屋的窗', 'HDB Windows'), '#4d8ff0', 1], [LL('店屋一条街', 'Shophouse Street'), '#e8694f', 1], [LL('小贩中心', 'Hawker Centre'), '#f2b632', 1], [LL('邻里的猫', 'Cats Next Door'), '#5aac5f', 1], [LL('节日灯笼', 'Festival Lanterns'), '#c0392b', 1], [LL('奶奶的厨房', "Grandma's Kitchen"), '#9b6fe0', 1], [LL('外星城市', 'Alien City'), '#6b7a8f', 0], [LL('冰雪森林', 'Snow Forest'), '#9fd3e6', 0]];
        const pos = works.map((_, i) => [w * (0.05 + (i % 4) * 0.235), h * (0.28 + Math.floor(i / 4) * 0.36)]);
        x.strokeStyle = '#c0392b'; x.lineWidth = 3; x.beginPath();
        pos.slice(0, 6).forEach(([px, py], i) => { const cx = px + w * 0.1, cy = py + h * 0.04; i ? x.lineTo(cx, cy) : x.moveTo(cx, cy); }); x.stroke();
        works.forEach(([s, c, ok], i) => {
          const [px, py] = pos[i];
          x.fillStyle = '#ffffff'; x.fillRect(px, py, w * 0.2, h * 0.3);
          x.fillStyle = ok ? c : '#c9ced6'; x.fillRect(px + w * 0.012, py + h * 0.02, w * 0.176, h * 0.17);
          tx(x, s, px + w * 0.1, py + h * 0.255, h * 0.065, '#2b2f3a', 700, 'center', w * 0.19);
          x.fillStyle = ok ? '#2f8f4e' : '#9aa3ad'; x.beginPath(); x.arc(px + w * 0.185, py + h * 0.03, h * 0.045, 0, 7); x.fill();
          tx(x, ok ? '✓' : '×', px + w * 0.185, py + h * 0.05, h * 0.06, '#ffffff', 900, 'center');
          x.fillStyle = '#e8694f'; x.beginPath(); x.arc(px + w * 0.1, py + h * 0.01, h * 0.02, 0, 7); x.fill();
        });
      } });
      K.board(1.8, 1.7, -3.86, { w: 2.4, h: 1.5, draw: card(LL('开幕倒计时 3 天', 'Opening in 3 Days'), [[LL('✓ 作品都运到了', '✓ All works are here'), '#2f8f4e'], [LL('✓ 修复师检查好了', '✓ Conservators checked'), '#2f8f4e'], [LL('□ 挂画、打灯', '□ Hang and light'), '#c0392b'], [LL('□ 写好说明牌', '□ Write the labels'), '#c0392b'], [LL('□ 请导览员来试走', "□ Guides' trial walk"), '#c0392b']]) });
      A.worker(-9.15, 4.2, H, [[0, D.writer]], { w: 1.8, pc: 'design', color: '#e2d3b8' });
      A.worker(-9.15, 0.6, H, [[0, null]], { w: 1.8, pc: 'kanban', color: '#e2d3b8' });
      K.shelf(9.45, 1.4, { w: 2.6, ry: -H, fill: 'books', color: '#a87d55' });
      K.board(9.86, 1.6, -2.2, { ry: -H, w: 1.8, h: 1.1, draw: (x, w, h) => {
        x.fillStyle = '#fbf7f0'; x.fillRect(0, 0, w, h);
        tx(x, LL('展厅墙面颜色', 'Gallery Wall Colours'), w * 0.07, h * 0.2, h * 0.13, '#5a3b6b', 900);
        ['#f3efe8', '#d9cfe8', '#c7e0d9', '#f4dccb', '#2b2140', '#c9d6e8'].forEach((c, i) => { x.fillStyle = c; x.fillRect(w * (0.07 + (i % 3) * 0.3), h * (0.32 + Math.floor(i / 3) * 0.33), w * 0.26, h * 0.27); });
      } });
      K.plant(-9.3, 6.3); K.plant(9.3, 6.3); K.plant(9.3, -3.3);

      // ---------- ④ ⑤ the gallery: half of it still being hung, half already open with a school tour ----------
      K.board(-6.2, 1.75, -16.86, { w: 3.2, h: 1.7, draw: (x, w, h) => {
        x.fillStyle = '#c0457a'; x.fillRect(0, 0, w, h);
        tx(x, LL('家在新加坡', 'Home in Singapore'), w * 0.08, h * 0.42, h * 0.22, '#ffffff', 900);
        tx(x, LL('艺术家眼中的家', 'Home, as artists see it'), w * 0.08, h * 0.64, h * 0.1, '#ffe0ea', 700);
        tx(x, LL('请勿触摸 · 请勿使用闪光灯', "Please Don't Touch · No Flash"), w * 0.08, h * 0.88, h * 0.075, '#ffffff', 700);
      } });
      K.painting(-1.6, 1.6, -16.82, { art: 'shops', w: 2.2, h: 1.4 });
      K.painting(2.6, 1.6, -16.82, { art: 'sea', w: 2.2, h: 1.5 });
      K.painting(6.8, 1.65, -16.82, { art: 'orchid', w: 1.4, h: 1.8 });
      A.lightBar(0, 3.0, -15.9, 16, 8, 0, 0.9);
      step(4.6, -16.86, LL('⑤ 开幕导览 · 一起来看', '⑤ Opening Tour · Come and See'), C[4], 0, 2.85);
      // the school tour on a bench in front of the sea painting, the docent beside it
      { const g = K.bench(2.4, -13.0, { ry: Math.PI, w: 3.0, color: '#7a5a3c' }); D.tourKids.forEach((k, i) => seatPerson(g, -1.05 + i * 0.7, 0, k, { arms: i === 1 ? -1.4 : -0.3, nod: -0.25 }, 0.49, -0.25)); }
      A.stander(0.3, -12.6, Math.PI + 0.3, D.teacher, { arms: -0.5 });
      A.stander(-2.1, -15.4, Math.PI, D.looker1, { arms: -0.2, nod: -0.1 });
      A.stander(-1.1, -15.5, Math.PI + 0.2, D.looker2, { arms: -0.3, nod: -0.1 });
      A.plinth(-0.6, -8.4, 'knot');
      A.plinth(6.4, -8.6, 'egg');
      A.plinth(3.0, -6.4, 'stack', false);
      A.stander(9.1, -5.0, -2.4, D.guard, { arms: -0.3 });
      // the half still being hung: a temporary wall, an empty spot on the wall, a ladder and a tape at eye height
      K.partition(-4.6, -11.2, { ry: H, w: 5.0, h: 2.6, color: '#f4f1ea' });
      K.painting(-4.44, 1.5, -11.2, { ry: H, art: 'dots', w: 1.8, h: 1.3 });
      K.painting(-4.76, 1.5, -12.2, { ry: -H, art: 'lines', w: 1.6, h: 1.2 });
      K.painting(-9.82, 1.5, -15.0, { ry: H, art: 'boat', w: 1.8, h: 1.2 });
      K.painting(-9.82, 1.25, -11.4, { ry: H, art: 'shops', w: 1.6, h: 1.1, label: false });
      { const t = K.P(K.at(-9.87, -11.0), box(0.02, 0.03, 6.4), '#e8694f', 0, 1.2, 0); t.castShadow = false; }
      K.board(-9.86, 1.36, -8.9, { ry: H, w: 1.5, h: 0.22, text: LL('视线高度 · 120 厘米', 'Eye Level · 120 cm'), bg: '#e8694f', fg: '#ffffff' });
      A.ladder(-9.3, -13.0, H);
      { const g = K.at(-3.6, -16.2, 0.15); K.P(g, box(1.5, 1.1, 0.06), '#7a5a3c', 0, 0.58, 0, { rx: -0.22 }); K.P(g, box(1.36, 0.96, 0.02), artMat('orchid'), 0, 0.6, 0.04, { rx: -0.22 }); K.solid(-3.6, -16.2, 1.5, 0.4); }
      A.crate(-6.6, -16.1, 1.6, 0.5, 1.0, 0, '');
      step(-9.86, -15.6, LL('④ 布展挂画 · 量好高度', '④ Hanging the Show · Measure Heights'), C[3], H);
      A.stander(-8.0, -8.4, -H - 0.3, D.light2, { arms: -1.6, nod: -0.5 });
      A.ladder(-7.2, -9.0, 0);

      // ---------- ⑥ the theatre: the lights tried out for tonight's dance ----------
      const stg = K.at(-16.0, -15.2);
      K.P(stg, box(11.6, 0.8, 3.6), '#3b2a2a', 0, 0.4, 0);
      K.P(stg, box(11.6, 0.04, 3.6), '#5a3b3b', 0, 0.82, 0);
      for (const s of [-1, 1]) K.P(stg, box(1.2, 2.4, 0.25), '#a3263a', s * 5.2, 2.0, 1.6);
      K.P(stg, box(11.6, 0.4, 0.25), '#a3263a', 0, 3.0, 1.6);
      K.solid(-16.0, -15.2, 11.6, 3.6);
      K.board(-16.0, 2.0, -16.86, { w: 9.6, h: 2.3, draw: (x, w, h) => {
        const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d4f7a'); gr.addColorStop(1, '#0c2742'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
        x.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(w * ((i * 37) % 100) / 100, h * ((i * 53) % 80) / 100, 4 + (i % 4) * 3, 0, 7); x.fill(); }
        x.fillStyle = '#2f8f4e'; for (let i = 0; i < 9; i++) { const sx = w * (0.05 + i * 0.11); x.beginPath(); x.moveTo(sx, h); x.quadraticCurveTo(sx + 20, h * 0.7, sx - 6, h * (0.45 + (i % 3) * 0.1)); x.quadraticCurveTo(sx + 14, h * 0.7, sx + 12, h); x.fill(); }
        [['#f2b632', 0.25, 0.35], ['#e8694f', 0.7, 0.25], ['#ffd27a', 0.55, 0.55]].forEach(([c, px, py]) => { x.fillStyle = c; x.beginPath(); x.ellipse(w * px, h * py, 26, 14, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(w * px - 22, h * py); x.lineTo(w * px - 44, h * py - 14); x.lineTo(w * px - 44, h * py + 14); x.fill(); });
      } });
      A.lightBar(-16.0, 3.05, -13.0, 10, 6, 0, 0.6);
      [[-19.0, -15.6, 0.3], [-16.0, -14.6, 0], [-13.0, -15.6, -0.3]].forEach(([x, z, ry], i) => A.standOn(x, z, ry, D.dancers[i], { arms: i === 1 ? -2.8 : -2.2, tilt: (i - 1) * 0.2 }, 0.8));
      const block = (cx, z, people) => {
        const g = K.seats(cx, z, { n: 6, ry: Math.PI, color: '#a3263a' });
        people.forEach(([i, look, pose]) => seatPerson(g, -1.86 + 0.31 + i * 0.62, 0.02, look, pose || { arms: -0.4 }, 0.5, -0.205));
      };
      for (const z of [-11.6, -10.0, -8.4]) {
        block(-18.6, z, z === -11.6 ? [[3, D.director, { arms: -0.8, nod: 0.2 }]] : []);
        block(-13.6, z, z === -10.0 ? [[1, D.fan2, { arms: -0.3 }]] : []);
      }
      A.worker(-14.6, -6.8, 0, [[-0.6, D.sound, { arms: -1.0, nod: 0.15 }], [0.6, null]], { w: 2.6, pc: 'chart', two: 'vitals', color: '#2b2f3a', chair: '#3b2a2a', items: g => {
        K.P(g, box(1.0, 0.05, 0.4), '#3b3f4a', 0.6, 0.81, 0.05);
        for (let i = 0; i < 8; i++) K.P(g, box(0.03, 0.04, 0.12), i % 3 ? '#9aa3ad' : '#f2b632', 0.2 + i * 0.11, 0.85, 0.05 + (i % 2) * 0.04);
      } });
      step(-10.14, -12.2, LL('⑥ 剧场彩排 · 试灯光', '⑥ Rehearsal · Testing the Lights'), C[5], -H);

      // ---------- ⑦ backstage: make-up, costumes and the stage manager's desk ----------
      step(-12.2, -3.86, LL('⑦ 后台准备 · 各就各位', '⑦ Backstage · Everyone in Place'), C[6]);
      A.vanity(-21.45, 3.4, H, D.dancers[3]);
      A.vanity(-21.45, 1.6, H, D.dancers[4]);
      A.vanity(-21.45, -0.2, H, null);
      A.stander(-20.2, 2.4, -H - 0.6, D.makeup, { arms: -1.3, nod: 0.1 });
      A.costumes(-19.0, 5.7, 2.4, ['#2a8fbf', '#5fd3c4', '#3559b8', '#f2b632', '#e8694f', '#c0457a']);
      A.costumes(-12.8, 5.7, 2.2, ['#9b6fe0', '#ffffff', '#2a8fbf', '#5aac5f', '#c0392b']);
      K.table(-16.4, -1.4, { w: 1.8, d: 0.9, h: 0.8, color: '#5a3b3b', items: (g, h) => {
        K.P(g, cyl(0.16, 0.16, 0.1, 12, 1, true), A.brassM, -0.55, h + 0.05, 0); for (let i = 0; i < 5; i++) K.P(g, new THREE.ConeGeometry(0.03, 0.1, 4), A.brassM, -0.55 + Math.cos(i * 1.26) * 0.15, h + 0.14, Math.sin(i * 1.26) * 0.15);
        K.P(g, new THREE.CylinderGeometry(0.24, 0.24, 0.02, 16, 1, false, 0, Math.PI), '#e85d75', 0, h + 0.02, 0.05);
        K.P(g, sph(0.14, 12, 10), '#e2483d', 0.55, h + 0.16, 0, { s: [1, 1.2, 1] }); K.P(g, cyl(0.06, 0.06, 0.04, 10), '#f2b632', 0.55, h + 0.32, 0);
        K.P(g, sph(0.1, 10, 8), '#f2b632', 0.2, h + 0.08, -0.25, { s: [1.6, 0.8, 0.8] });
      } });
      K.board(-16.4, 1.9, -3.86, { w: 3.0, h: 1.3, glow: 0.45, draw: (x, w, h) => {
        x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h);
        tx(x, LL('演出倒计时', 'Show Countdown'), w / 2, h * 0.24, h * 0.13, '#ffe9b0', 900, 'center');
        tx(x, '15:00', w / 2, h * 0.62, h * 0.32, '#ff7a6b', 900, 'center');
        tx(x, LL('舞者 · 灯光 · 音响：各就各位', 'Dancers · Lights · Sound: Places!'), w / 2, h * 0.88, h * 0.09, '#ffffff', 700, 'center');
      } });
      A.stander(-14.6, 1.8, 0.4, D.dancers[5], { arms: -2.9, tilt: 0.2 });
      A.stander(-13.4, 2.6, -0.8, D.dancers[1], { arms: -0.3, nod: 0.2 });
      K.desk(-10.6, 0.6, { ry: -H, w: 1.6, pc: 'cctv', color: '#2b2f3a', legsC: '#2b2f3a', chair: false, items: g => {
        K.P(g, box(0.36, 0.06, 0.26), '#fbfaf6', 0.45, 0.81, 0.15); K.P(g, box(0.36, 0.06, 0.02), '#c0392b', 0.45, 0.81, 0.02);
        K.P(g, cyl(0.02, 0.02, 0.4, 6), '#3b3f4a', -0.6, 0.98, -0.1); K.P(g, new THREE.ConeGeometry(0.1, 0.12, 10, 1, true), soft({ color: '#3b3f4a', side: THREE.DoubleSide }), -0.6, 1.2, 0, { rx: 0.6 });
      } });
      K.board(-10.14, 2.2, 4.0, { ry: -H, w: 2.6, h: 0.5, text: LL('后台 · 请保持安静', 'Backstage · Quiet, Please'), bg: '#26262e', fg: '#ffffff' });

      // ---------- ⑧ the workshop: everyone has a go, printing with leaves ----------
      step(-12.2, 7.14, LL('⑧ 亲手创作 · 艺术属于每个人', '⑧ Make Art · Art Is for Everyone'), C[7]);
      const printTable = (x, z, w = 2.4) => K.table(x, z, { w, d: 1.2, h: 0.62, color: '#fbfaf6', items: (g, h) => {
        [['#e8694f', -0.85], ['#2a9d8f', -0.55], ['#f2b632', -0.25]].forEach(([c, px]) => { K.P(g, cyl(0.12, 0.12, 0.04, 12), '#ffffff', px, h + 0.02, 0.38); K.P(g, cyl(0.1, 0.1, 0.01, 12), c, px, h + 0.045, 0.38); });
        for (const [px, pz, c] of [[0.1, -0.2, '#5aac5f'], [0.6, 0.1, '#e8694f'], [-0.5, -0.1, '#2a9d8f']]) { K.P(g, box(0.5, 0.005, 0.36), '#ffffff', px, h + 0.035, pz); K.P(g, sph(0.08, 8, 6), c, px, h + 0.045, pz, { s: [1.4, 0.1, 0.8] }); }
        K.P(g, sph(0.07, 8, 6), '#5aac5f', 0.85, h + 0.04, -0.35, { s: [1.5, 0.15, 0.9] });
      } });
      printTable(-18.6, 10.8); printTable(-13.6, 10.8); printTable(-16.1, 14.8, 3.0);
      [[-19.4, 10.0, 0, 0], [-17.8, 11.7, Math.PI, 1], [-14.4, 10.0, 0, 2], [-12.8, 11.7, Math.PI, 3], [-17.0, 14.0, 0, 4], [-15.2, 15.6, Math.PI, 5]].forEach(([x, z, ry, i]) => A.stander(x, z, ry, D.kids[i], { arms: -1.1, nod: 0.35 }));
      A.stander(-13.8, 15.2, Math.PI + 0.6, D.parent, { arms: -0.9, nod: 0.2 });
      K.board(-20.0, 1.6, 7.14, { w: 3.2, h: 1.4, draw: (x, w, h) => {
        x.fillStyle = '#fbf7f0'; x.fillRect(0, 0, w, h);
        tx(x, LL('小小艺术家的作品', "Little Artists' Work"), w / 2, h * 0.17, h * 0.12, '#5a3b6b', 900, 'center');
        ['#ffd27a', '#b8e3c9', '#bfe0f5', '#f9c6d0', '#e1d2f5', '#ffd2a8'].forEach((c, i) => {
          const px = w * (0.05 + (i % 3) * 0.315), py = h * (0.26 + Math.floor(i / 3) * 0.37);
          x.fillStyle = c; x.fillRect(px, py, w * 0.27, h * 0.32);
          x.fillStyle = ['#5aac5f', '#e8694f', '#2a9d8f'][i % 3]; x.beginPath(); x.ellipse(px + w * 0.135, py + h * 0.16, w * 0.07, h * 0.09, i * 0.6, 0, 7); x.fill();
        });
      } });
      K.board(-21.86, 1.7, 11.6, { ry: H, w: 3.0, h: 1.4, draw: card(LL('用树叶印画', 'Leaf Printing'), [LL('① 给树叶刷上颜料', '① Paint the leaf'), LL('② 把树叶按在纸上', '② Press it on paper'), LL('③ 轻轻揭开，看看叶脉', '③ Peel it off: see the veins'), LL('④ 洗干净手和刷子', '④ Wash hands and brushes')]) });
      K.sink(-21.45, 15.2, { ry: H, mirror: false });
      A.easel(-11.0, 15.4, -H + 0.5, 1.0, 0.8, 'dots');
      K.plant(-21.3, 16.3); K.plant(-10.7, 7.7);
    },
    spots: {
      start: [0, 15.4, Math.PI],
      mentor: [-5.4, 2.8, 0.6],
      staff: {
        handler: [12.2, 11.0, 0.7], registrar: [13.2, -2.7, 0], conservator: [15.2, -15.3, 0], designer: [1.4, 2.0, -H],
        installer: [-8.2, -11.6, -H], docent: [4.7, -15.2, -0.6], lighting: [-12.4, -5.8, Math.PI], stage: [-11.7, 0.6, H], educator: [-16.1, 12.7, 0],
      },
      guests: { student: [7.8, -6.4], visitor: [6.6, 13.6] },
      knows: { curate: [8.8, 4.6, -H], climate: [11.0, 2.4, H], flash: [8.6, -14.6, -H], theatre: [-10.9, -9.6, -H] },
      posts: [[13.4, 5.4, H], [-7.0, -13.8, -H], [-4.4, -1.8, Math.PI], [8.6, 9.6, -H]],
    },
  },

};

// mentor outfits: the course portraits' animals, dressed for the job
// who sits where in the cabin: [row from the front, seat from the left (0–3), look, pose]
const PASSENGERS = [
  [0, 0, { skin: 0, hair: 'long', hairColor: 0, outfit: '#e8694f', pants: 1 }, { turn: 0.55 }],
  [0, 1, { age: 'kid', skin: 0, hair: 'twin', hairColor: 3, outfit: '#f2b632', pants: 0 }, { turn: -0.45, tilt: 0.08 }],
  [1, 2, { skin: 3, hair: 'short', hairColor: 0, outfit: '#4a86e8', pants: 3, hold: 'book' }, { nod: 0.22 }],
  [1, 3, { skin: 2, hair: 'bun', hairColor: 1, outfit: '#9b6fe0', pants: 4 }, { sleep: true, tilt: 0.32, nod: 0.12 }],
  [2, 0, { skin: 4, hair: 'none', outfit: '#5aac5f', pants: 0, extra: 'glasses' }, { turn: 0.35 }],
  [3, 1, { skin: 1, hair: 'spiky', hairColor: 2, outfit: '#2a9d8f', pants: 0, extra: 'phones', hold: 'tablet' }, { nod: 0.25 }],
  [3, 2, { age: 'kid', skin: 2, hair: 'short', hairColor: 0, outfit: '#e5678c', pants: 3, extra: 'cap' }, { turn: 0.3 }],
  [3, 3, { skin: 2, hair: 'long', hairColor: 1, outfit: '#f2b632', pants: 1 }, { turn: -0.4 }],
  [4, 0, { skin: 1, hair: 'bun', hairColor: '#d9d4cc', outfit: '#4a86e8', pants: 4, extra: 'glasses', hold: 'cup' }, {}],
  [5, 1, { skin: 3, hair: 'short', hairColor: 0, outfit: '#ffffff', jacket: '#3b3f4a', pants: 0 }, { sleep: true, tilt: -0.28, nod: 0.1 }],
  [5, 3, { age: 'kid', skin: 1, hair: 'twin', hairColor: 4, outfit: '#5aac5f', pants: 0, extra: 'clip' }, { turn: 0.5 }],
  [6, 2, { skin: 0, hair: 'short', hairColor: 2, outfit: '#e8694f', pants: 2 }, { turn: -0.2 }],
];

export const MENTOR_LOOKS = {
  rocket: { outfit: '#3a6ea5', pants: '#2b3a55', hold: 'clipboard' },
  doctor: { coat: '#ffffff', outfit: '#bfe3e8', pants: '#2b3a55' },
  chef: { outfit: '#ffffff', apron: '#e9a21f', pants: '#4e3d31', hold: 'ladle' },
  coder: { outfit: '#4d8ff0', pants: '#34405e', hold: 'tablet' },
  eco: { outfit: '#1d9a9a', vest: '#f2e14b', pants: '#34405e', hold: 'flask' },
  money: { jacket: '#2b3a55', outfit: '#ffffff', tie: '#d39a12', pants: '#2b3a55' },
  hotel: { jacket: '#1f2d4d', outfit: '#ffffff', tie: '#3559b8', pants: '#1f2d4d' },
  curator: { coat: '#a04fc9', outfit: '#f2e6d8', pants: '#4a3f55', hold: 'book' },
};

// for the careers of other planets (js/egypt/careers/*.play.js), which build their rooms with the same kit
export { H, FONT, v, seeded, shade, tint, twoLines, SCREEN, artBits, seatPerson };
