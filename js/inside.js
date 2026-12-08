// Inside a career building: walk through its rooms, read the knowledge boards, chat with the people who
// work there, pass the career test with the animal mentor, then work each post (the training lessons).
// The building is a flat floor plan (x right, z toward the entrance) seen from a follow camera.
import * as THREE from './three.js';
import { soft } from './toon.js';
import { box, cyl, signMat, canvasTex, glowMat, bake } from './builds.js';
import { makeCharacter, LOOKS } from './avatar.js';
import { LAYOUTS, WALL_H, makeKit, floorMat, MENTOR_LOOKS } from './rooms.js';
import { PEOPLE } from './people/index.js';
import { state, save } from './state.js';
import { sfx } from './audio.js';
import { face, courseInfo } from './games.js';
import { LL, EN } from './i18n.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 'an' before a vowel sound: an Aircraft Engineer, a Hawker
const aOrAn = w => `${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}`;
const H = Math.PI / 2, CELL = 0.5, PR = 0.32, DOOR_W = 3.2, CORE = 3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif';
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const tint = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), k).getHexString();
const angTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

// ---------- progress inside each building (kept with the rest of the save) ----------
export function careerOf(id) {
  state.career = state.career || {};
  const c = (state.career[id] = state.career[id] || {});
  c.k = c.k || []; c.s = c.s || []; c.g = c.g || []; c.q = c.q || {};
  c.t = c.t || 0; c.pass = !!c.pass;
  return c;
}
const trainOf = id => { const t = ((state.train || {})[id] || []).slice(); while (t.length < 4) t.push(0); return t; };
// posts open once the test is passed (or, for older saves, once training had already started)
const clearedFor = id => careerOf(id).pass || trainOf(id).some(Boolean);
const postOpen = (id, i) => {
  if (!clearedFor(id)) return false;
  const t = trainOf(id);
  return i === 0 || (i < CORE ? t[i - 1] > 0 : t.slice(0, CORE).every(Boolean));
};

// ---------- a small cartoon portrait for the chat panel, drawn from the character's look ----------
const pickC = (arr, v, d = 0) => (typeof v === 'string' ? v : (arr[v] ?? arr[d]));
function bust(look, bg) {
  const skin = pickC(LOOKS.skin, look.skin, 1), hairC = pickC(LOOKS.hairColor, look.hairColor, 0);
  const shirt = pickC(LOOKS.outfit, look.outfit, 0), top = look.coat || look.jacket || look.vest || shirt;
  const hw = look.head, hat = look.hat || '#ffffff', hs = typeof look.hair === 'string' ? look.hair : 'short';
  const kid = look.age === 'kid', hr = kid ? 14 : 13, hy = kid ? 30 : 28;
  let back = '', hair = '', front = '';
  if (hw === 'tudung') back = `<path d="M15 ${hy + 2}C13 ${hy - 18} 51 ${hy - 18} 49 ${hy + 2}C50 ${hy + 13} 44 ${hy + 21} 32 ${hy + 23}C20 ${hy + 21} 14 ${hy + 13} 15 ${hy + 2}z" fill="${hat}"/>`;
  else if (hs !== 'none') {
    const cap = `<path d="M${32 - hr} ${hy}C${32 - hr} ${hy - hr - 2} ${32 + hr} ${hy - hr - 2} ${32 + hr} ${hy}C${32 + hr - 4} ${hy - 7} ${32 - hr + 4} ${hy - 7} ${32 - hr} ${hy}z" fill="${hairC}"/>`;
    if (hs === 'long') back = `<path d="M${32 - hr - 1} ${hy - 2}C${32 - hr - 4} ${hy + 10} ${32 - hr - 2} ${hy + 17} ${32 - hr + 3} ${hy + 18}L${32 - hr + 5} ${hy}zM${32 + hr + 1} ${hy - 2}C${32 + hr + 4} ${hy + 10} ${32 + hr + 2} ${hy + 17} ${32 + hr - 3} ${hy + 18}L${32 + hr - 5} ${hy}z" fill="${hairC}"/>`;
    if (hs === 'twin') back = `<circle cx="${32 - hr - 3}" cy="${hy + 2}" r="4.5" fill="${hairC}"/><circle cx="${32 + hr + 3}" cy="${hy + 2}" r="4.5" fill="${hairC}"/>`;
    if (hs === 'bun') back = `<circle cx="32" cy="${hy - hr - 2}" r="5" fill="${hairC}"/>`;
    hair = hs === 'spiky'
      ? `<path d="M${32 - hr} ${hy}L${32 - hr + 2} ${hy - 11}L${32 - 7} ${hy - 8}L${32 - 4} ${hy - 15}L32 ${hy - 10}L${32 + 4} ${hy - 16}L${32 + 7} ${hy - 9}L${32 + hr - 2} ${hy - 12}L${32 + hr} ${hy}C${32 + 8} ${hy - 6} ${32 - 8} ${hy - 6} ${32 - hr} ${hy}z" fill="${hairC}"/>`
      : cap;
  }
  if (hw === 'chef') front = `<path d="M${32 - 11} ${hy - 9}C${32 - 16} ${hy - 22} ${32 - 6} ${hy - 27} 32 ${hy - 23}C${32 + 6} ${hy - 27} ${32 + 16} ${hy - 22} ${32 + 11} ${hy - 9}z" fill="#ffffff" stroke="#d9dde2"/><rect x="${32 - 11}" y="${hy - 12}" width="22" height="5" fill="#f1f3f5"/>`;
  else if (hw === 'peak') front = `<path d="M${32 - hr} ${hy - 5}C${32 - hr} ${hy - 17} ${32 + hr} ${hy - 17} ${32 + hr} ${hy - 5}z" fill="${hat}"/><rect x="${32 - hr - 2}" y="${hy - 6}" width="${2 * hr + 4}" height="3.5" rx="1.5" fill="${shade(hat, 0.7)}"/><circle cx="32" cy="${hy - 9}" r="2" fill="#f2c94c"/>`;
  else if (hw === 'beret') front = `<ellipse cx="30" cy="${hy - 10}" rx="${hr + 2}" ry="6" fill="${hat}"/><circle cx="30" cy="${hy - 16}" r="1.6" fill="${hat}"/>`;
  else if (hw === 'helmet') front = `<path d="M${32 - hr - 1} ${hy - 3}C${32 - hr - 1} ${hy - 19} ${32 + hr + 1} ${hy - 19} ${32 + hr + 1} ${hy - 3}z" fill="${hat}"/><rect x="${32 - hr - 3}" y="${hy - 4}" width="${2 * hr + 6}" height="3" rx="1.5" fill="${shade(hat, 0.8)}"/>`;
  else if (hw === 'cap') front = `<path d="M${32 - hr} ${hy - 4}C${32 - hr} ${hy - 17} ${32 + hr} ${hy - 17} ${32 + hr} ${hy - 4}z" fill="${hat}"/><rect x="${32 + 2}" y="${hy - 6}" width="${hr + 6}" height="3.5" rx="1.5" fill="${shade(hat, 0.75)}"/>`;
  const glasses = look.glasses ? `<g fill="none" stroke="#3b2f3f" stroke-width="1.3"><circle cx="27.3" cy="${hy + 1}" r="3.6"/><circle cx="36.7" cy="${hy + 1}" r="3.6"/><path d="M30.9 ${hy + 1}h2.2"/></g>` : '';
  const headset = look.headset ? `<path d="M${32 - hr - 1} ${hy}C${32 - hr - 1} ${hy - hr - 4} ${32 + hr + 1} ${hy - hr - 4} ${32 + hr + 1} ${hy}" fill="none" stroke="#2b2f3a" stroke-width="2"/><rect x="${32 - hr - 3}" y="${hy - 3}" width="4" height="7" rx="2" fill="#2b2f3a"/><path d="M${32 - hr - 1} ${hy + 3}q2 7 9 7" fill="none" stroke="#2b2f3a" stroke-width="1.4"/>` : '';
  let clothes = `<path d="M7 64C9 49 19 44 32 44S55 49 57 64z" fill="${top}"/>`;
  if (look.jacket || look.coat) clothes += `<path d="M27 44.2L32 56L37 44.2z" fill="${shirt}"/>${look.tie ? `<path d="M30.8 46h2.4l1 9-2.2 2.2-2.2-2.2z" fill="${look.tie}"/>` : ''}`;
  if (look.vest) clothes += `<path d="M14 54h36" stroke="#e9eef0" stroke-width="2.4"/>`;
  if (look.apron) clothes += `<path d="M22 49h20v15H22z" fill="${look.apron}"/>`;
  const face2 = hw === 'tudung' ? `<ellipse cx="32" cy="${hy + 1}" rx="${hr - 3}" ry="${hr - 1.5}" fill="${skin}"/>` : `<circle cx="32" cy="${hy}" r="${hr}" fill="${skin}"/>`;
  return `<svg viewBox="0 0 64 64" class="bust" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="${bg}"/><clipPath id="bc"><circle cx="32" cy="32" r="32"/></clipPath><g clip-path="url(#bc)">${back}${clothes}<rect x="28.5" y="${hy + 8}" width="7" height="8" fill="${skin}"/>${face2}${hair}
    <circle cx="27.3" cy="${hy + 1}" r="1.7" fill="#3b2f3f"/><circle cx="36.7" cy="${hy + 1}" r="1.7" fill="#3b2f3f"/><ellipse cx="24.5" cy="${hy + 5}" rx="2.2" ry="1.3" fill="#ff9fae" opacity=".55"/><ellipse cx="39.5" cy="${hy + 5}" rx="2.2" ry="1.3" fill="#ff9fae" opacity=".55"/>
    <path d="M28.8 ${hy + 6}q3.2 2.8 6.4 0" fill="none" stroke="#3b2f3f" stroke-width="1.4" stroke-linecap="round"/>${glasses}${front}${headset}</g></svg>`;
}

// ---------- textures for the boards and floor decals ----------
// Chinese breaks between any two characters; text with spaces (English) breaks between words, and a word too long
// for the line is still cut into pieces
function wrapLines(x, text, maxW) {
  const out = []; let line = '';
  const fits = s => x.measureText(s).width <= maxW;
  if (!EN || !/ /.test(text)) {
    for (const ch of text) { if (!fits(line + ch) && line) { out.push(line); line = ch; } else line += ch; }
  } else {
    for (const word of text.split(/ +/)) {
      const tryLine = line ? `${line} ${word}` : word;
      if (fits(tryLine)) { line = tryLine; continue; }
      if (line) out.push(line);
      line = '';
      for (const ch of word) { if (!fits(line + ch) && line) { out.push(line); line = ch; } else line += ch; }
    }
  }
  if (line) out.push(line);
  return out;
}
function boardTexture(k, color) {
  return canvasTex(256, 320, (x, w, h) => {
    x.fillStyle = '#fbf9f3'; x.fillRect(0, 0, w, h);
    x.fillStyle = color; x.fillRect(0, 0, w, 54);
    x.fillStyle = '#ffffff'; x.font = `900 26px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(LL('知识展板', 'Info Board'), w / 2, 29, w - 16);
    x.font = `92px ${EMOJI}`; x.fillText(k.icon, w / 2, 132);
    // the title takes at most two lines; a longer (English) title gets a smaller font rather than being cut off
    let size = 30, lines;
    for (;;) {
      x.fillStyle = '#1d3c44'; x.font = `900 ${size}px ${FONT}`;
      lines = wrapLines(x, k.title, w - 36);
      if (lines.length <= 2 || size <= 20) break;
      size -= 2;
    }
    lines = lines.slice(0, 2);
    lines.forEach((l, i) => x.fillText(l, w / 2, 222 + (i - (lines.length - 1) / 2) * Math.round(size * 1.27)));
    x.fillStyle = tint(color, 0.6);
    for (let i = 0; i < 3; i++) x.fillRect(40, 270 + i * 13, w - 80 - i * 40, 6);
  });
}
function exitTexture() {
  return canvasTex(512, 200, (x, w, h) => {
    x.fillStyle = '#2f8f4e'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ffffff'; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20);
    x.fillStyle = '#ffffff'; x.font = `900 50px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(LL('出口 · 回到星球', 'Exit to Planet'), w / 2, h / 2 + 3, w - 50);
  });
}
function windowTexture(kind) {
  return canvasTex(256, 128, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#9fd0ea'); g.addColorStop(1, '#e6f1ee');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = kind === 'rocket' ? '#8fa0ad' : '#7f9db0';
    for (let i = 0; i < 10; i++) { const bh = 20 + ((i * 47) % 55); x.fillRect(i * 26, h - bh, 20, bh); }
    if (kind === 'rocket') { x.fillStyle = '#6a7a62'; x.fillRect(0, h - 14, w, 14); }
    x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 1; i < 4; i++) x.fillRect(i * w / 4 - 2, 0, 4, h);
    x.fillRect(0, 0, w, 4); x.fillRect(0, h - 4, w, 4);
  }, true);
}

// ---------- the indoor scene ----------
export function createInside(ctx) {
  const { camera, player } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c9d6d3');
  const hemi = new THREE.HemisphereLight('#ffffff', '#c9bfae', 1.3);
  const sun = new THREE.DirectionalLight('#fff1dc', 1.55);
  sun.castShadow = true;
  const touch = matchMedia('(pointer: coarse)').matches;
  sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  sun.shadow.camera.updateProjectionMatrix();
  const fill = new THREE.DirectionalLight('#dfe9f0', 0.35);
  scene.add(hemi, sun, sun.target, fill, fill.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), soft({ color: '#aebdb2' }));
  ground.rotation.x = -H; ground.position.y = -0.04; ground.receiveShadow = true;
  scene.add(ground);

  const built = new Map();
  let B = null, job = null, PPL = null, active = false, T = 0;
  const me = { x: 0, z: 0, yaw: 0, speed: 0, path: null, pend: null, stuckT: 0, lastD: 0, auto: false };
  const view = { yaw: 0, pitch: 0.92, zoom: 1, tx: 0, tz: 0, ly: 0, snap: true };
  // a layout may raise the floor in places (the airport's sloping jet bridge)
  const liftAt = (x, z) => (B && B.L.lift ? B.L.lift(x, z) : 0);

  // a bobbing arrow over wherever the explorer is being guided
  const beacon = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 16), glowMat('#e3ef7d', 0.8));
  cone.rotation.x = Math.PI;
  beacon.add(cone);
  const dest = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 32), new THREE.MeshBasicMaterial({ color: '#e3ef7d', transparent: true, opacity: 0.9, depthWrite: false }));
  dest.rotation.x = -H; dest.position.y = 0.03;
  beacon.visible = dest.visible = false;
  scene.add(beacon, dest);

  // ---------- building ----------
  function build(j) {
    const L = LAYOUTS[j.id], people = PEOPLE[j.id];
    const [W, D] = L.size, hx = W / 2, hz = D / 2;
    const group = new THREE.Group(), stat = new THREE.Group(), dyn = new THREE.Group();
    group.add(stat, dyn);
    const obs = [], walls = [], wallRects = [], targets = [];
    const b = { id: j.id, L, group, dyn, obs, walls, wallRects, targets, hx, hz, npcs: [], labels: [], rooms: L.rooms };
    const roomAt = (x, z) => L.rooms.find(r => x >= r[1] && x <= r[3] && z >= r[2] && z <= r[4]);
    b.roomAt = roomAt;

    // floors
    const base = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.5, D + 0.5), soft({ color: shade(L.wall, 0.86) }));
    base.rotation.x = -H; base.receiveShadow = true; stat.add(base);
    for (const [, x0, z0, x1, z1, kind, color] of L.rooms) {
      if (kind === 'none') continue; // a named area with its own floor (the jet bridge)
      const f = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), floorMat(kind, color, x1 - x0, z1 - z0));
      f.rotation.x = -H; f.position.set((x0 + x1) / 2, 0.004, (z0 + z1) / 2); f.receiveShadow = true;
      stat.add(f);
    }

    // walls: every straight piece fades out when it stands between the camera and the explorer
    const wallC = L.wall, capC = shade(L.wall, 0.62);
    const winTex = L.outer === 'glass' ? windowTexture(j.id) : null;
    const glassM = () => soft({ color: '#cfeaf4', transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false });
    function piece(x0, z0, x1, z1, { h = WALL_H, y0 = 0, glass = false, outer = false, window = false } = {}) {
      const horiz = Math.abs(z0 - z1) < 1e-6, len = horiz ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
      if (len < 0.05) return null;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = 0.25, g = new THREE.Group(), mats = [];
      const add = (geo, m, x, y, z, o = {}) => { const mm = new THREE.Mesh(geo, m); mm.position.set(x, y, z); if (o.ry) mm.rotation.y = o.ry; mm.castShadow = !o.noShadow; mm.receiveShadow = true; g.add(mm); mats.push(m); return mm; };
      const sx = horiz ? len : t, sz = horiz ? t : len;
      if (glass) {
        add(box(sx, 0.3, sz), soft({ color: '#9aa3ad' }), 0, y0 + 0.15, 0);
        add(box(horiz ? len : 0.06, h - 0.42, horiz ? 0.06 : len), glassM(), 0, y0 + 0.3 + (h - 0.42) / 2, 0, { noShadow: true });
        add(box(sx + (horiz ? 0 : 0.02), 0.12, sz + (horiz ? 0.02 : 0)), soft({ color: '#9aa3ad' }), 0, y0 + h - 0.06, 0);
        const n = Math.floor(len / 2.2);
        for (let i = 1; i <= n; i++) { const o = -len / 2 + i * len / (n + 1); add(box(horiz ? 0.08 : 0.12, h - 0.42, horiz ? 0.12 : 0.08), soft({ color: '#9aa3ad' }), horiz ? o : 0, y0 + 0.3 + (h - 0.42) / 2, horiz ? 0 : o); }
      } else {
        add(box(sx, h, sz), soft({ color: outer ? shade(wallC, 0.96) : wallC }), 0, y0 + h / 2, 0);
        add(box(sx + (horiz ? 0 : 0.02), 0.06, sz + (horiz ? 0.02 : 0)), soft({ color: capC }), 0, y0 + h + 0.03, 0, { noShadow: true });
        if (window && winTex) {
          // a band of windows on the inside face, looking out over the city (or the apron)
          const tx = winTex.clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(len / 4)), 1);
          const wm = soft({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.35, roughness: 0.3 });
          const pl = add(new THREE.PlaneGeometry(len - 0.4, 1.7), wm, 0, 1.85, 0, { noShadow: true });
          // face the inside of the building
          if (horiz) { pl.position.z = cz < 0 ? t / 2 + 0.01 : -t / 2 - 0.01; pl.rotation.y = cz < 0 ? 0 : Math.PI; }
          else { pl.position.x = cx < 0 ? t / 2 + 0.01 : -t / 2 - 0.01; pl.rotation.y = cx < 0 ? H : -H; }
        }
      }
      g.position.set(cx, 0, cz);
      dyn.add(g);
      for (const m of mats) m.userData.op0 = m.opacity;
      const w = { a: [x0, z0], b: [x1, z1], mats, op: 1, h: y0 + h };
      walls.push(w);
      return w;
    }
    function solidRect(x0, z0, x1, z1) {
      const horiz = Math.abs(z0 - z1) < 1e-6, t = 0.3;
      const r = horiz ? { t: 'r', x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: z0 - t / 2, z1: z0 + t / 2 } : { t: 'r', x0: x0 - t / 2, x1: x0 + t / 2, z0: Math.min(z0, z1), z1: Math.max(z0, z1) };
      obs.push(r); wallRects.push(r);
    }
    // a wall line with door gaps; parts listed in L.glass are glass, outer lines may carry windows
    function line(x0, z0, x1, z1, doors = [], o = {}) {
      const horiz = Math.abs(z0 - z1) < 1e-6, lo = horiz ? Math.min(x0, x1) : Math.min(z0, z1), hi = horiz ? Math.max(x0, x1) : Math.max(z0, z1), c = horiz ? z0 : x0;
      const P2 = (u) => (horiz ? [u, c] : [c, u]);
      const gaps = doors.map(d => [Math.max(lo, d - DOOR_W / 2), Math.min(hi, d + DOOR_W / 2)]).sort((a, b) => a[0] - b[0]);
      const glass = (L.glass || []).filter(g => (horiz ? Math.abs(g[1] - g[3]) < 1e-6 && Math.abs(g[1] - c) < 1e-6 : Math.abs(g[0] - g[2]) < 1e-6 && Math.abs(g[0] - c) < 1e-6))
        .map(g => (horiz ? [Math.min(g[0], g[2]), Math.max(g[0], g[2])] : [Math.min(g[1], g[3]), Math.max(g[1], g[3])]));
      const runs = []; let u = lo;
      for (const [a, b2] of gaps) { if (a > u) runs.push([u, a]); u = Math.max(u, b2); }
      if (u < hi) runs.push([u, hi]);
      for (const [a, b2] of runs) {
        // split the run where glass starts and stops
        const cuts = [a, b2];
        for (const [ga, gb] of glass) { if (ga > a && ga < b2) cuts.push(ga); if (gb > a && gb < b2) cuts.push(gb); }
        cuts.sort((p, q) => p - q);
        for (let i = 0; i < cuts.length - 1; i++) {
          const m = (cuts[i] + cuts[i + 1]) / 2, isG = glass.some(([ga, gb]) => m > ga && m < gb);
          piece(...P2(cuts[i]), ...P2(cuts[i + 1]), { glass: isG, outer: o.outer, window: o.window, h: o.h });
          solidRect(...P2(cuts[i]), ...P2(cuts[i + 1]));
        }
      }
      // door headers, each with the name of the room it leads into on both faces
      if (!o.outer) for (const [a, b2] of gaps) {
        const w = piece(...P2(a), ...P2(b2), { y0: 2.55, h: WALL_H - 2.55 });
        if (!w) continue;
        const m = (a + b2) / 2;
        for (const s of [-1, 1]) {
          const [px, pz] = horiz ? [m, c + s * 0.8] : [c + s * 0.8, m], [qx, qz] = horiz ? [m, c - s * 0.8] : [c - s * 0.8, m];
          const r = roomAt(qx, qz);
          if (!r || roomAt(px, pz) === r) continue;
          const sm = signMat(`→ ${r[0]}`, { aspect: 4.6, bg: '#1d3c44', fg: '#ffffff', size: 40 });
          const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.42), sm);
          sp.position.set(horiz ? m : c + s * 0.14, 2.86, horiz ? c + s * 0.14 : m);
          sp.rotation.y = horiz ? (s > 0 ? 0 : Math.PI) : (s > 0 ? H : -H);
          dyn.add(sp); w.mats.push(sm); sm.userData.op0 = 1;
        }
      }
    }
    // outer shell: the entrance is in the front (+z) wall
    const open = L.outer === 'open', oh = open ? 1.05 : WALL_H, win = L.outer === 'glass';
    line(-hx, -hz, hx, -hz, [], { outer: true, window: win, h: oh });
    line(-hx, -hz, -hx, hz, [], { outer: true, window: win, h: oh });
    line(hx, -hz, hx, hz, [], { outer: true, window: win, h: oh });
    line(-hx, hz, hx, hz, [L.door], { outer: true, h: Math.min(oh, 1.2) });
    if (open) {
      // the hawker centre is open-sided: tall columns hold up a roof we leave off so you can look in
      const K0 = makeKit(stat, obs);
      for (let x = -hx; x <= hx + 0.01; x += 5) for (const z of [-hz, hz]) if (Math.abs(x - L.door) > 2) K0.pillar(x, z, 0.32, '#e9e4d8');
      for (let z = -hz + 5; z < hz; z += 5) for (const x of [-hx, hx]) K0.pillar(x, z, 0.32, '#e9e4d8');
    }
    for (const w of L.walls) line(w[0], w[1], w[2], w[3], w.slice(4));

    // furniture
    const K = makeKit(stat, obs);
    L.props(K);
    b.fades = K.fades.map(f => { const mats = new Set(); f.group.traverse(o => { if (o.isMesh) mats.add(o.material); }); return { ...f, mats: [...mats], op: 1 }; });
    const courses = courseInfo(j.id);

    // knowledge boards on stands
    for (const k of people.knows) {
      const [x, z, ry] = L.spots.knows[k.id];
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; dyn.add(g);
      K.P(g, box(1.5, 0.08, 0.5), '#3b3f4a', 0, 0.04, 0);
      for (const s of [-1, 1]) K.P(g, cyl(0.04, 0.04, 2.0, 8), '#3b3f4a', s * 0.66, 1.0, 0);
      K.P(g, box(1.38, 1.7, 0.06), j.color, 0, 1.3, 0);
      const face1 = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 1.58), soft({ map: boardTexture(k, j.color), roughness: 0.7 }));
      face1.position.set(0, 1.3, 0.035); g.add(face1);
      K.solid(x, z, 1.5, 0.45, ry);
      const t = { kind: 'board', k, x, z, gx: x + Math.sin(ry) * 1.15, gz: z + Math.cos(ry) * 1.15, r: 1.5, gr: 0.6, y: 2.45, obj: g };
      g.userData.target = t;
      targets.push(t);
    }
    // work posts: a glowing ring on the floor where the explorer stands to work
    L.spots.posts.forEach(([x, z, ry], i) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); dyn.add(g);
      const ringM = new THREE.MeshBasicMaterial({ color: j.color, transparent: true, opacity: 0.95, depthWrite: false });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.66, 40), ringM); ring.rotation.x = -H; ring.position.y = 0.025; g.add(ring);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ color: j.color, transparent: true, opacity: 0.22, depthWrite: false })); disc.rotation.x = -H; disc.position.y = 0.02; g.add(disc);
      const t = { kind: 'post', i, c: courses[i], x, z, gx: x, gz: z, ry, r: 1.05, gr: 0.5, y: 1.6, obj: g, ring, disc };
      g.userData.target = t;
      targets.push(t);
    });
    // the way out
    {
      const x = L.door, z = hz - 0.75;
      const mat = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.1), soft({ map: exitTexture(), roughness: 0.8 }));
      mat.rotation.x = -H; mat.position.set(x, 0.02, z); mat.receiveShadow = true; dyn.add(mat);
      targets.push({ kind: 'exit', x, z, gx: x, gz: z, r: 1.3, gr: 0.4, y: 2.2, obj: mat });
    }
    bake(stat);

    // people
    const voice = i => [0, -4, 5, 9, 2, -2, 7][i % 7];
    const person = (kind, data, spot, look, i) => {
      const c = makeCharacter(look);
      c.compact();
      const s = look.age === 'kid' ? 0.8 : kind === 'mentor' ? 1.06 : 1;
      c.root.scale.setScalar(s);
      dyn.add(c.root);
      const [x, z, ry = 0, mode] = spot;
      const n = { kind, data, c, x, z, yaw: ry, home: { x, z, yaw: ry }, path: null, wait: 1 + Math.random() * 4, speed: 0, scale: s, look,
        wander: kind === 'guest' ? 6 : mode === 'wander' ? 3.5 : 0, voice: voice(i) };
      const t = { kind: 'npc', npc: n, x, z, gx: x, gz: z, r: kind === 'staff' ? 2.35 : 2.0, gr: kind === 'staff' ? 2.0 : 1.4, y: 2.25 * s + 0.1 + (L.lift ? L.lift(x, z) : 0), obj: c.root };
      n.t = t; c.root.userData.target = t;
      targets.push(t); b.npcs.push(n);
      return n;
    };
    people.staff.forEach((p, i) => person('staff', p, L.spots.staff[p.id], p.look, i));
    people.guests.forEach((p, i) => person('guest', p, L.spots.guests[p.id], p.look, i + 5));
    const M = j.mentor;
    b.mentor = person('mentor', M, L.spots.mentor, { animal: { kind: M.kind, fur: M.fur }, ...MENTOR_LOOKS[j.id] }, 6);

    // a walking grid (cells blocked by walls and furniture, grown by the explorer's size)
    const nx = Math.ceil(W / CELL), nz = Math.ceil((D + 1) / CELL), grid = new Uint8Array(nx * nz);
    b.grid = { nx, nz, g: grid };
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const [px, pz] = [-hx + (i + 0.5) * CELL, -hz + (k + 0.5) * CELL];
      grid[k * nx + i] = freeAt(b, px, pz, PR + 0.08) ? 0 : 1;
    }
    return b;
  }

  // ---------- geometry helpers ----------
  function hitObs(o, x, z, r) {
    if (o.t === 'c') return (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + r) ** 2;
    const qx = clamp(x, o.x0, o.x1), qz = clamp(z, o.z0, o.z1);
    return (x - qx) ** 2 + (z - qz) ** 2 < r * r;
  }
  function freeAt(b, x, z, r) {
    if (x < -b.hx + r || x > b.hx - r || z < -b.hz + r || z > b.hz - r) return false;
    for (const o of b.obs) if (hitObs(o, x, z, r)) return false;
    return true;
  }
  // nothing but walls between two points (furniture doesn't block talking)
  function sees(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.15);
    for (let i = 1; i < n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      for (const r of B.wallRects) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return false;
    }
    return true;
  }
  const cellOf = (x, z) => [Math.floor((x + B.hx) / CELL), Math.floor((z + B.hz) / CELL)];
  const cellPos = (i, k) => [-B.hx + (i + 0.5) * CELL, -B.hz + (k + 0.5) * CELL];
  const blocked = (i, k) => i < 0 || k < 0 || i >= B.grid.nx || k >= B.grid.nz || B.grid.g[k * B.grid.nx + i] === 1;
  function nearestFree(i, k) {
    for (let r = 0; r < 8; r++) for (let di = -r; di <= r; di++) for (let dk = -r; dk <= r; dk++) {
      if (Math.max(Math.abs(di), Math.abs(dk)) !== r) continue;
      if (!blocked(i + di, k + dk)) return [i + di, k + dk];
    }
    return null;
  }
  function lineFree(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.2));
    for (let i = 0; i <= n; i++) { const [ci, ck] = cellOf(ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (blocked(ci, ck)) return false; }
    return true;
  }
  // breadth-first search over the grid until `goal(x, z)` holds; returns smoothed waypoints
  function findPath(fx, fz, goal) {
    const { nx, nz } = B.grid;
    let s = cellOf(fx, fz);
    if (blocked(...s)) s = nearestFree(...s);
    if (!s) return null;
    const prev = new Int32Array(nx * nz).fill(-1), q = new Int32Array(nx * nz);
    let h = 0, tl = 0, found = -1;
    const si = s[1] * nx + s[0];
    prev[si] = si; q[tl++] = si;
    const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (h < tl) {
      const c = q[h++], ci = c % nx, ck = (c - ci) / nx, [px, pz] = cellPos(ci, ck);
      if (goal(px, pz)) { found = c; break; }
      for (const [di, dk] of N8) {
        const i2 = ci + di, k2 = ck + dk;
        if (blocked(i2, k2)) continue;
        if (di && dk && (blocked(ci + di, ck) || blocked(ci, ck + dk))) continue;
        const n = k2 * nx + i2;
        if (prev[n] !== -1) continue;
        prev[n] = c; q[tl++] = n;
      }
    }
    if (found < 0) return null;
    const cells = [];
    for (let c = found; ; c = prev[c]) { const ci = c % nx; cells.push(cellPos(ci, (c - ci) / nx)); if (c === si) break; }
    cells.reverse();
    // string-pull: keep only the corners we can't see past
    const out = []; let cx = fx, cz = fz, k = 0;
    while (k < cells.length) {
      let far = k;
      for (let m = cells.length - 1; m > k; m--) if (lineFree(cx, cz, cells[m][0], cells[m][1])) { far = m; break; }
      out.push({ x: cells[far][0], z: cells[far][1] });
      [cx, cz] = cells[far]; k = far + 1;
    }
    return out;
  }
  const level = (ax, az, bx, bz) => Math.abs(liftAt(ax, az) - liftAt(bx, bz)) < 0.6;
  const goalFor = t => (x, z) => Math.hypot(x - t.gx, z - t.gz) < (t.gr ?? 0.4) && (t.kind === 'post' || (sees(x, z, t.x, t.z) && level(x, z, t.x, t.z)));

  // ---------- labels over people, boards and posts ----------
  const labelBox = $('#labels');
  function addLabel(t, cls) {
    const el = document.createElement('div');
    el.className = 'lbl in ' + cls;
    el.style.display = 'none';
    labelBox.appendChild(el);
    t.label = el;
    B.labels.push(t);
  }
  function labelHTML(t) {
    const c = careerOf(B.id);
    if (t.kind === 'npc') {
      const n = t.npc, d = n.data;
      const mentorTag = LL('职业导师', 'Mentor');
      if (n.kind === 'mentor') return `<i class="m">★</i><b>${esc(d.name)}</b><small>${mentorTag}</small>`;
      if (n.kind === 'guest') return `<b>${esc(d.name)}</b><small>${esc(d.role)}</small>`;
      const done = c.s.includes(d.id);
      return `<i class="${done ? 'ok' : 'new'}">${done ? '✓' : '💬'}</i><b>${esc(d.name)}</b><small>${esc(d.role)}</small>`;
    }
    if (t.kind === 'board') { const done = c.k.includes(t.k.id); return `<i class="${done ? 'ok' : 'new'}">${done ? '✓' : t.k.icon}</i><b>${esc(t.k.title)}</b>`; }
    if (t.kind === 'post') {
      const tr = trainOf(B.id), open = postOpen(B.id, t.i), done = tr[t.i] > 0;
      const post = t.i < CORE ? LL(`岗位 ${t.i + 1}`, `Station ${t.i + 1}`) : LL('主管岗位', 'Supervisor');
      return `<i class="${done ? 'ok' : open ? 'go' : 'lock'}">${done ? '✓' : open ? t.i + 1 : '🔒'}</i><b>${post} · ${esc(t.c.rank)}</b><small>${esc(t.c.name)}</small>`;
    }
    return '<i class="go">↓</i><b>' + LL('出口', 'Exit') + '</b>';
  }
  function refreshLabels() {
    for (const t of B.labels) t.label.innerHTML = labelHTML(t);
    // post rings: gold when done, grey when locked
    const tr = trainOf(B.id);
    for (const t of B.targets) if (t.kind === 'post') {
      const open = postOpen(B.id, t.i), col = tr[t.i] > 0 ? '#f2b632' : open ? job.color : '#9aa3ad';
      t.ring.material.color.set(col); t.disc.material.color.set(col);
      t.disc.material.opacity = open ? 0.28 : 0.12;
    }
  }
  const _v = new THREE.Vector3();
  function updateLabels() {
    const show = active && ctx.mode() === 'play';
    for (const t of B.labels) {
      if (!show || talk.t === t || (t === near && (t.kind === 'exit' || t.kind === 'post'))) { t.label.style.display = 'none'; continue; }
      const d = Math.hypot(t.x - me.x, t.z - me.z), max = t.kind === 'npc' ? 9 : 12;
      if (d > max) { t.label.style.display = 'none'; continue; }
      _v.set(t.x, t.y, t.z).project(camera);
      if (_v.z > 1 || Math.abs(_v.x) > 1.1 || Math.abs(_v.y) > 1.1) { t.label.style.display = 'none'; continue; }
      const sx = (_v.x * 0.5 + 0.5) * innerWidth, sy = (-_v.y * 0.5 + 0.5) * innerHeight;
      t.label.style.display = '';
      t.label.style.opacity = Math.min(1, (max - d) / 3).toFixed(2);
      t.label.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
      t.label.classList.toggle('near', t === near);
    }
  }

  // ---------- the task card ----------
  function steps() {
    const c = careerOf(B.id), tr = trainOf(B.id), staff = PPL.staff, nK = PPL.knows.filter(k => c.k.includes(k.id)).length;
    const nS = staff.filter(s => c.s.includes(s.id)).length, nP = tr.filter(Boolean).length;
    return [
      { n: LL('读完知识展板', 'Read the info boards'), v: `${nK}/${PPL.knows.length}`, done: nK >= PPL.knows.length },
      { n: LL('和每位同事聊天', 'Chat with every colleague'), v: `${nS}/${staff.length}`, done: nS >= staff.length },
      { n: LL('通过职业测试', 'Pass the career test'), v: c.pass ? `${c.t}/6 ✓` : LL(`找${job.mentor.name}`, `See ${job.mentor.name}`), done: c.pass },
      { n: LL('在各个岗位上班', 'Work at every station'), v: `${nP}/4`, done: nP >= 4 },
    ];
  }
  function nextTarget() {
    const c = careerOf(B.id), st = steps(), cur = st.findIndex(s => !s.done);
    const nearest = list => list.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
    if (cur === 0) return { t: nearest(B.targets.filter(t => t.kind === 'board' && !c.k.includes(t.k.id))), label: LL('带我去展板', 'Take me to a board') };
    if (cur === 1) return { t: nearest(B.targets.filter(t => t.kind === 'npc' && t.npc.kind === 'staff' && !c.s.includes(t.npc.data.id))), label: LL('带我找同事', 'Take me to a colleague') };
    if (cur === 2) return { t: B.mentor.t, label: LL(`去找${job.mentor.name}`, `Go to ${job.mentor.name}`) };
    if (cur === 3) {
      const tr = trainOf(B.id), i = [0, 1, 2, 3].find(k => !tr[k] && postOpen(B.id, k));
      if (i != null) return { t: B.targets.find(t => t.kind === 'post' && t.i === i), label: i < CORE ? LL(`去岗位 ${i + 1}`, `Go to Station ${i + 1}`) : LL('去主管岗位', 'Go to Supervisor') };
    }
    return { t: B.targets.find(t => t.kind === 'exit'), label: LL('任务完成 · 离开', 'All done · Leave') };
  }
  function renderTask() {
    const st = steps(), cur = st.findIndex(s => !s.done), nt = nextTarget();
    $('#itPlace').textContent = job.place;
    $('#itCount').textContent = `${st.filter(s => s.done).length} / 4`;
    $('#itTitle').textContent = cur < 0 ? LL(`你已经是一名${job.job}啦！`, `You're ${aOrAn(job.job)} now!`) : LL(`成为一名${job.job}`, `Become ${aOrAn(job.job)}`);
    $('#itSteps').innerHTML = st.map((s, i) => `<li class="${s.done ? 'done' : ''}${i === cur ? ' cur' : ''}"><i>${s.done ? '✓' : i + 1}</i><span>${s.n}</span><em>${s.v}</em></li>`).join('');
    $('#itGo').textContent = nt.label;
    $('#itGo').classList.toggle('go-arrow', true);
  }

  // ---------- chat panel ----------
  const talk = { t: null, t0: 0 };
  const panel = $('#talk');
  function show(head, say, opts) {
    const close = LL('关闭', 'Close');
    panel.innerHTML = `<div class="tk-head">${head}<button class="x" id="tkX" aria-label="${close}">×</button></div><div class="tk-say" id="tkSay">${say}</div><div class="tk-opts" id="tkOpts">${opts}</div>`;
    panel.classList.remove('hidden');
    document.body.classList.add('talking');
    $('#tkX').onclick = () => { sfx.click(); closeTalk(); };
    ctx.renderPrompt();
  }
  function closeTalk() {
    if (!talk.t) return false;
    talk.t = null;
    panel.classList.add('hidden');
    panel.innerHTML = '';
    document.body.classList.remove('talking');
    ctx.renderPrompt();
    return true;
  }
  const sayAgain = html => { const s = $('#tkSay'); s.innerHTML = html; s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); };
  const headHTML = (pic, name, role, extra = '') => `<span class="tk-face">${pic}</span><span class="tk-who"><small>${role}</small><b>${name}</b>${extra}</span>`;

  function openStaff(n) {
    const c = careerOf(B.id), d = n.data, fresh = !c.s.includes(d.id);
    if (fresh) {
      c.s.push(d.id); save();
      ctx.addPoints(3);
      sfx.friend();
      ctx.toast(LL(`认识了新同事：${d.name}（${d.role}）+3 梦想值`, `New colleague: ${d.name} (${d.role}) +3 Dream Points`), 2600);
      const allRead = PPL.knows.every(k => c.k.includes(k.id));
      if (PPL.staff.every(s => c.s.includes(s.id))) setTimeout(() => ctx.toast(allRead
        ? LL(`大楼里的同事你都认识啦！去找${job.mentor.name}参加职业测试吧。`, `You've met everyone in the building! Go and see ${job.mentor.name} for the career test.`)
        : LL('大楼里的同事你都认识啦！别忘了看完知识展板。', "You've met everyone in the building! Don't forget to read all the info boards."), 3400), 2800);
      renderTask(); refreshLabels();
    } else sfx.talk(n.voice);
    const seen = (c.q[d.id] = c.q[d.id] || []);
    const qs = () => d.qa.map(([q], k) => `<button class="tq${seen.includes(k) ? ' seen' : ''}" data-k="${k}">${esc(q)}</button>`).join('');
    show(headHTML(bust(d.look, tint(job.color, 0.75)), esc(d.name), esc(d.role)), `<p>${esc(d.hello)}</p>`, qs() + (seen.length === d.qa.length ? nextStaffBtn() : ''));
    const onQ = k => {
      const first = !seen.includes(k);
      if (first) { seen.push(k); save(); ctx.addPoints(1); }
      sfx.talk(n.voice);
      const all = seen.length === d.qa.length;
      const doneMsg = LL(`✓ 你已经了解了${esc(d.name)}的工作！`, `✓ Now you know all about ${esc(d.name)}'s job!`);
      sayAgain(`<p><em class="q">“${esc(d.qa[k][0])}”</em>${esc(d.qa[k][1])}${first ? ' <i class="plus">+1</i>' : ''}</p>${all && first ? `<p class="tk-done">${doneMsg}</p>` : ''}`);
      $('#tkOpts').innerHTML = qs() + (all ? nextStaffBtn() : '');
      panel.querySelector(`.tq[data-k="${k}"]`).classList.add('on');
      bindQ(onQ);
    };
    bindQ(onQ);
  }
  function nextStaffBtn() {
    const c = careerOf(B.id), left = PPL.staff.filter(s => !c.s.includes(s.id));
    return left.length ? '<button class="tk-go" data-go="staff">' + LL('下一位同事 ↗', 'Next colleague ↗') + '</button>' : '';
  }
  // question buttons, plus the little "take me to the next one" buttons
  function bindQ(fn) {
    panel.querySelectorAll('.tq[data-k]').forEach(b => { b.onclick = () => { panel.querySelectorAll('.tq').forEach(x => x.classList.toggle('on', x === b)); b.classList.add('seen'); fn(+b.dataset.k); }; });
    bindGo();
  }
  function bindGo() { panel.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { sfx.click(); closeTalk(); guideNext(); }; }); }

  function openGuest(n) {
    const c = careerOf(B.id), d = n.data;
    if (!c.g.includes(d.id)) { c.g.push(d.id); save(); ctx.addPoints(2); }
    sfx.talk(n.voice);
    show(headHTML(bust(d.look, '#efe5c3'), esc(d.name), esc(d.role)), `<p>${esc(d.lines[0])}</p>`, '<button class="tq">' + LL('再聊聊', 'Tell me more') + '</button>');
    panel.querySelector('.tq').onclick = e => {
      sfx.talk(n.voice);
      sayAgain(`<p>${esc(d.lines[1])}</p>`);
      e.currentTarget.remove();
    };
  }

  function openBoard(t) {
    const c = careerOf(B.id), k = t.k, fresh = !c.k.includes(k.id);
    if (fresh) {
      c.k.push(k.id); save(); ctx.addPoints(2);
      if (PPL.knows.every(x => c.k.includes(x.id))) setTimeout(() => ctx.toast(LL('四块知识展板都读完啦！+2 梦想值', "You've read all four info boards! +2 Dream Points")), 400);
      renderTask(); refreshLabels();
    }
    sfx.page();
    const room = B.roomAt(t.x, t.z);
    const left = PPL.knows.filter(x => !c.k.includes(x.id)).length;
    const readBtn = fresh ? LL('读完了 +2', 'Done +2') : LL('知道了', 'Got it');
    const nextBtn = left ? '<button class="tk-go" data-go="board">' + LL('下一块展板 ↗', 'Next board ↗') + '</button>' : '';
    const where = LL('知识展板', 'Info board') + ' · ' + (room ? room[0] : job.place);
    show(headHTML(`<span class="tk-icon" style="--jc:${job.color}">${k.icon}</span>`, esc(k.title), where),
      `<p>${esc(k.text)}</p><p class="tk-fact">${esc(k.fact)}</p>`,
      `<button class="tq on" data-close>${readBtn}</button>${nextBtn}`);
    panel.querySelector('[data-close]').onclick = () => { sfx.click(); closeTalk(); };
    bindGo();
  }

  function mentorSay() {
    const c = careerOf(B.id), st = steps(), M = job.mentor;
    if (!st[0].done || !st[1].done) {
      const need = [];
      if (!st[0].done) need.push(LL(`读完大楼里的知识展板（${st[0].v}）`, `read the info boards in the building (${st[0].v})`));
      if (!st[1].done) need.push(LL(`和这里的每位同事聊聊天（${st[1].v}）`, `chat with each colleague here (${st[1].v})`));
      const todo = LL(`想参加职业测试，先去${need.join('，再')}。`, `To take the career test, first ${need.join(', then ')}.`);
      return `${esc(M.hello)}<br><b class="tk-need">${todo}</b>`;
    }
    if (!c.pass) return LL('准备好了吗？你已经看完了展板，也认识了大家。职业测试一共 6 题，答对 4 题就算通过。通过后，就能去各个岗位上班啦！',
      "Ready? You've read the boards and met everyone. The career test has 6 questions: get 4 right to pass. Then you can start work at the stations!");
    const nt = nextTarget();
    if (nt.t && nt.t.kind === 'post') return LL(`测试通过啦！下一个岗位是「${esc(nt.t.c.rank)}」，任务是：${esc(nt.t.c.task)}`, `You passed the test! Your next station is “${esc(nt.t.c.rank)}”. Your task: ${esc(nt.t.c.task)}`);
    return LL('你已经在每个岗位上都工作过了，真了不起！随时可以回来再练一练，把成绩练到「优秀」。',
      "You've worked at every station. Amazing! Come back any time to practise and get to “Excellent”.");
  }
  function openMentor() {
    const c = careerOf(B.id), st = steps(), M = job.mentor, ready = st[0].done && st[1].done;
    sfx.talk(2);
    const asked = (state.asked = state.asked || {})[job.id] = (state.asked[job.id] || []);
    const grad = trainOf(B.id).slice(0, CORE).every(Boolean);
    const nt = nextTarget(), toPost = c.pass && nt.t && nt.t.kind === 'post';
    const testBtn = c.pass ? LL('再考一次职业测试', 'Retake the test') : LL('参加职业测试', 'Take the career test');
    const fileBtn = LL('职业档案', 'Career file'), certBtn = LL('结业证书', 'Certificate'), askWho = LL(`问问${esc(M.name)}：`, `Ask ${esc(M.name)}:`);
    const opts = () => `
      <div class="tk-acts">
        <button class="tk-btn lime" id="tkTest"${ready ? '' : ' disabled'}>${testBtn}${ready ? '' : ' 🔒'}</button>
        ${toPost ? `<button class="tk-btn" id="tkPost">${nt.label} ↗</button>` : ''}
        <button class="tk-btn ghost" id="tkFile">${fileBtn}</button>
        ${grad ? `<button class="tk-btn ghost" id="tkCert">${certBtn}</button>` : ''}
      </div>
      <p class="tk-sub">${askWho}</p>
      ${job.ask.map(([q], k) => `<button class="tq${asked.includes(k) ? ' seen' : ''}" data-k="${k}">${esc(q)}</button>`).join('')}`;
    show(headHTML(face(M.kind, M.fur, true), esc(M.name), esc(M.role), '<em class="tk-tag">' + LL('职业导师', 'Mentor') + '</em>'), `<p>${mentorSay()}</p>`, opts());
    const bind = () => {
      $('#tkTest').onclick = () => { sfx.click(); closeTalk(); startTest(); };
      if ($('#tkPost')) $('#tkPost').onclick = () => { sfx.click(); closeTalk(); guideNext(); };
      $('#tkFile').onclick = () => { sfx.click(); closeTalk(); ctx.runJob(job, { start: { tab: 'file' } }, afterJob); };
      if ($('#tkCert')) $('#tkCert').onclick = () => { sfx.click(); closeTalk(); ctx.runJob(job, { start: { cert: true } }, afterJob); };
      bindQ(k => {
        const first = !asked.includes(k);
        if (first) { asked.push(k); save(); ctx.addPoints(2); }
        sfx.talk(2);
        sayAgain(`<p><em class="q">“${esc(job.ask[k][0])}”</em>${job.ask[k][1]}${first ? ' <i class="plus">+2</i>' : ''}</p>`);
      });
    };
    bind();
  }

  function openTalk(t) {
    if (talk.t === t) return;
    closeTalk();
    talk.t = t; talk.t0 = T;
    if (t.kind === 'board') openBoard(t);
    else if (t.npc.kind === 'staff') openStaff(t.npc);
    else if (t.npc.kind === 'guest') openGuest(t.npc);
    else openMentor();
    talk.t = t;
  }

  // ---------- test and work ----------
  function startTest() {
    const c = careerOf(B.id);
    const items = [
      ...PPL.knows.map(k => ({ ...k.q, src: LL(`知识展板《${k.title}》`, `Info board: “${k.title}”`) })),
      ...PPL.staff.map(s => ({ ...s.q, src: `${s.name} · ${s.role}` })),
    ];
    ctx.openTest(job, items, { reward: c.pass ? 0 : 15 }, res => {
      if (res) {
        c.t = Math.max(c.t, res.right);
        if (res.pass && !c.pass) { c.pass = true; ctx.addPoints(15); }
        save();
      }
      renderTask(); refreshLabels();
      if (res && res.go != null) guideTo(B.targets.find(t => t.kind === 'post' && t.i === res.go));
    });
  }
  function work(t) {
    if (!clearedFor(B.id)) { sfx.bad(); ctx.toast(LL(`先通过职业测试，才能上岗哦！去找${job.mentor.name}。`, `Pass the career test before you start work! Go and see ${job.mentor.name}.`), 3200); return; }
    if (!postOpen(B.id, t.i)) {
      sfx.bad();
      ctx.toast(t.i < CORE
        ? LL(`先完成「岗位 ${t.i}：${courseInfo(B.id)[t.i - 1].rank}」，才能来这里。`, `Finish “Station ${t.i}: ${courseInfo(B.id)[t.i - 1].rank}” first, then come here.`)
        : LL('拿到结业证书（完成前三个岗位）后，才能当主管哦。', 'Get your graduation certificate (finish the first three stations) before you can be the supervisor.'), 3200);
      return;
    }
    me.yaw = t.ry;
    ctx.runJob(job, { start: { lesson: t.i } }, afterJob);
  }
  function afterJob(res) {
    renderTask(); refreshLabels();
    if (res && res.go != null) {
      const t = B.targets.find(x => x.kind === 'post' && x.i === res.go);
      if (t) { ctx.toast(LL(`下一个岗位：${t.c.rank}。跟着箭头走过去吧！`, `Next station: ${t.c.rank}. Follow the arrow!`), 2600); guideTo(t); }
    }
  }

  function act(t) {
    if (!t) return;
    if (t.kind === 'post') work(t);
    else if (t.kind === 'exit') ctx.requestExit();
    else openTalk(t);
  }

  // ---------- walking ----------
  function guideTo(t, doAct = true) {
    if (!t) return;
    const p = findPath(me.x, me.z, goalFor(t));
    if (!p) { ctx.toast(LL('这里走不过去，换个方向试试。', "Can't get through here. Try another way."), 1800); return; }
    if (t.kind === 'post' && freeAt(B, t.x, t.z, PR)) p.push({ x: t.x, z: t.z });
    me.path = p; me.pend = doAct ? t : null; me.stuckT = 0; me.auto = true;
    beacon.visible = true; dest.visible = false;
    beaconT = t;
    sfx.click();
    if (p.length === 1 && Math.hypot(p[0].x - me.x, p[0].z - me.z) < 0.3) arrive();
  }
  function walkTo(x, z) {
    const p = findPath(me.x, me.z, (px, pz) => Math.hypot(px - x, pz - z) < 0.45);
    if (!p) return;
    me.path = p; me.pend = null; me.stuckT = 0; me.auto = true;
    beacon.visible = false; beaconT = null;
    dest.visible = true; dest.position.x = p[p.length - 1].x; dest.position.z = p[p.length - 1].z; dest.position.y = liftAt(dest.position.x, dest.position.z) + 0.03;
    sfx.click();
  }
  function guideNext() { const nt = nextTarget(); if (nt.t) guideTo(nt.t); }
  let beaconT = null;
  function arrive() {
    const t = me.pend;
    me.path = null; me.pend = null; me.auto = false;
    beacon.visible = false; dest.visible = false; beaconT = null;
    if (t) {
      const tx = t.kind === 'post' ? null : t.x, tz = t.z;
      if (t.kind === 'post') me.yaw = t.ry; else if (tx != null) me.yaw = Math.atan2(tx - me.x, tz - me.z);
      act(t);
    }
  }

  function collide(r) {
    for (let it = 0; it < 3; it++) {
      for (const o of B.obs) {
        if (o.t === 'c') {
          const dx = me.x - o.x, dz = me.z - o.z, d = Math.hypot(dx, dz), m = o.r + r;
          if (d < m) { if (d < 1e-5) { me.x += m; continue; } me.x = o.x + dx / d * m; me.z = o.z + dz / d * m; }
          continue;
        }
        const qx = clamp(me.x, o.x0, o.x1), qz = clamp(me.z, o.z0, o.z1), dx = me.x - qx, dz = me.z - qz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d > 1e-5) { me.x = qx + dx / d * r; me.z = qz + dz / d * r; }
        else {
          // inside the box: leave by the nearest side
          const l = me.x - o.x0, rr = o.x1 - me.x, f = me.z - o.z0, bk = o.z1 - me.z, m = Math.min(l, rr, f, bk);
          if (m === l) me.x = o.x0 - r; else if (m === rr) me.x = o.x1 + r; else if (m === f) me.z = o.z0 - r; else me.z = o.z1 + r;
        }
      }
      for (const n of B.npcs) {
        const dx = me.x - n.x, dz = me.z - n.z, d = Math.hypot(dx, dz), m = r + 0.3 * n.scale;
        if (d < m && d > 1e-5) { me.x = n.x + dx / d * m; me.z = n.z + dz / d * m; }
      }
    }
    me.x = clamp(me.x, -B.hx + r, B.hx - r);
    me.z = clamp(me.z, -B.hz + r, B.hz + 1.2);
  }

  let near = null, nearKey = '', stepSurf = 'stone';
  function updateMe(dt, input) {
    let mx = 0, mz = 0;
    if (input && Math.hypot(input.x, input.z) > 0.08) {
      if (me.path) { me.path = null; me.pend = null; beacon.visible = false; dest.visible = false; beaconT = null; }
      const fx = -Math.sin(view.yaw), fz = -Math.cos(view.yaw), rx = Math.cos(view.yaw), rz = -Math.sin(view.yaw);
      mx = fx * input.z + rx * input.x; mz = fz * input.z + rz * input.x;
      const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
    } else if (me.path && input) {
      const w = me.path[0], dx = w.x - me.x, dz = w.z - me.z, d = Math.hypot(dx, dz);
      if (d < 0.22) { me.path.shift(); if (!me.path.length) arrive(); }
      else { mx = dx / d; mz = dz / d; if (me.path.length === 1 && d < 0.8) { mx *= Math.max(0.4, d / 0.8); mz *= Math.max(0.4, d / 0.8); } }
    }
    const want = Math.hypot(mx, mz) * 4.4;
    me.speed += (want - me.speed) * (1 - Math.exp(-10 * dt));
    if (want > 0.05) {
      me.yaw += angTo(me.yaw, Math.atan2(mx, mz)) * (1 - Math.exp(-12 * dt));
      const ox = me.x, oz = me.z;
      me.x += mx / Math.hypot(mx, mz) * me.speed * dt;
      me.z += mz / Math.hypot(mx, mz) * me.speed * dt;
      collide(PR);
      if (me.path) {
        const moved = Math.hypot(me.x - ox, me.z - oz);
        me.stuckT = moved < me.speed * dt * 0.3 ? me.stuckT + dt : 0;
        if (me.stuckT > 0.8) { me.path = null; me.pend = null; beacon.visible = false; dest.visible = false; beaconT = null; }
      }
    }
    // walked out through the front door
    if (me.z > B.hz - 0.15 && Math.abs(me.x - B.L.door) < DOOR_W / 2) { me.z = B.hz - 0.4; me.speed = 0; me.path = null; ctx.requestExit(); }
    player.root.position.set(me.x, liftAt(me.x, me.z), me.z);
    player.root.rotation.set(0, me.yaw, 0);
    const room = B.roomAt(me.x, me.z);
    stepSurf = !room ? 'stone' : room[5] === 'carpet' ? 'sand' : room[5] === 'wood' ? 'path' : 'stone';
    player.animate(dt, me.speed, T, { onStep: me.speed > 0.5 ? side => ctx.footstep(stepSurf, side) : null });
  }

  function updateNPCs(dt) {
    for (const n of B.npcs) {
      const dx = me.x - n.x, dz = me.z - n.z, d = Math.hypot(dx, dz), talking = talk.t === n.t;
      let moving = false, wantYaw = n.home.yaw;
      if (talking || d < 2.8) { wantYaw = Math.atan2(dx, dz); }
      else if (n.path) {
        const w = n.path[0], wx = w.x - n.x, wz = w.z - n.z, wd = Math.hypot(wx, wz);
        if (wd < 0.2) { n.path.shift(); if (!n.path.length) { n.path = null; n.wait = 3 + Math.random() * 5; } }
        else { n.x += wx / wd * 1.1 * dt; n.z += wz / wd * 1.1 * dt; wantYaw = Math.atan2(wx, wz); moving = true; }
      } else if (n.wander && (n.wait -= dt) <= 0) {
        n.wait = 1.5;
        for (let k = 0; k < 6 && !n.path; k++) {
          const a = Math.random() * Math.PI * 2, r = 1 + Math.random() * n.wander, gx = n.home.x + Math.cos(a) * r, gz = n.home.z + Math.sin(a) * r;
          if (!freeAt(B, gx, gz, 0.45)) continue;
          const p = findPathFrom(n.x, n.z, gx, gz);
          if (p && p.length < 12) n.path = p;
        }
      } else if (!n.wander) wantYaw = n.home.yaw;
      else if (d >= 2.8) wantYaw = n.yaw;
      n.yaw += angTo(n.yaw, wantYaw) * (1 - Math.exp(-6 * dt));
      n.speed += ((moving ? 1.1 : 0) - n.speed) * (1 - Math.exp(-8 * dt));
      n.c.animate(dt, n.speed, T, { wave: talking && T - talk.t0 < 1.4 });
      n.c.root.position.set(n.x, liftAt(n.x, n.z), n.z);
      n.c.root.rotation.set(0, n.yaw, 0);
      n.t.x = n.x; n.t.z = n.z; n.t.gx = n.x; n.t.gz = n.z;
    }
  }
  const findPathFrom = (fx, fz, gx, gz) => findPath(fx, fz, (x, z) => Math.hypot(x - gx, z - gz) < 0.5);

  // the closest thing to talk to, read or use
  function updateNear() {
    let best = null, bs = 1;
    if (!me.path) for (const t of B.targets) {
      const d = Math.hypot(me.x - t.gx, me.z - t.gz);
      if (d > t.r) continue;
      if (t.kind !== 'post' && t.kind !== 'exit' && (!sees(me.x, me.z, t.x, t.z) || !level(me.x, me.z, t.x, t.z))) continue;
      const s = d / t.r;
      if (s < bs) { bs = s; best = t; }
    }
    const key = best ? best.kind + (best.i ?? '') + (best.k ? best.k.id : '') + (best.npc ? best.npc.data.name : '') : '';
    near = best;
    if (key !== nearKey) { nearKey = key; ctx.renderPrompt(); }
    // walking away ends a chat
    if (talk.t && Math.hypot(me.x - talk.t.gx, me.z - talk.t.gz) > talk.t.r + 1.4) closeTalk();
  }

  function renderPrompt() {
    const el = $('#prompt');
    if (!active || !near || talk.t || ctx.mode() !== 'play') { el.classList.add('hidden'); return; }
    const t = near, c = careerOf(B.id);
    el.style.setProperty('--jc', job.color);
    let icon, title, sub, btn;
    if (t.kind === 'board') { icon = t.k.icon; title = t.k.title; sub = c.k.includes(t.k.id) ? LL('知识展板 · 已读 ✓', 'Info board · Read ✓') : LL('知识展板', 'Info board'); btn = LL('阅读', 'Read'); }
    else if (t.kind === 'post') {
      const open = postOpen(B.id, t.i), done = trainOf(B.id)[t.i] > 0;
      const post = t.i < CORE ? LL(`岗位 ${t.i + 1}`, `Station ${t.i + 1}`) : LL('主管岗位', 'Supervisor');
      icon = done ? '✓' : open ? t.i + 1 : '🔒'; title = `${post} · ${t.c.rank}`; sub = t.c.name + (done ? LL(' · 已上岗 ✓', ' · Done ✓') : open ? '' : LL(' · 还没解锁', ' · Locked')); btn = done ? LL('再上一次岗', 'Work again') : LL('上岗工作', 'Start work');
    } else if (t.kind === 'exit') { icon = '🚪'; title = LL('出口', 'Exit'); sub = LL('回到星球上继续探索', 'Go back out and explore the planet'); btn = LL('离开大楼', 'Leave building'); }
    else {
      const n = t.npc, d = n.data;
      icon = n.kind === 'mentor' ? '★' : '💬'; title = d.name; sub = n.kind === 'mentor' ? LL('职业导师 · 职业测试', 'Mentor · Career test') : d.role; btn = n.kind === 'mentor' ? LL('找导师', 'Talk') : LL('聊天', 'Chat');
    }
    $('#promptText').innerHTML = `<i class="em">${icon}</i><span><b>${esc(title)}</b><small>${esc(sub)}</small></span>`;
    $('#promptBtn').innerHTML = `${btn} <kbd>E</kbd>`;
    el.classList.remove('hidden');
  }

  // ---------- camera and walls ----------
  function segX(ax, az, bx, bz, cx, cz, dx, dz) {
    const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
    if (Math.abs(d) < 1e-9) return false;
    const u = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, v = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
    return u > 0 && u < 1 && v >= 0 && v <= 1;
  }
  const _t = new THREE.Vector3();
  function updateCamera(dt) {
    const k = view.snap ? 1 : 1 - Math.exp(-7 * dt);
    view.tx += (me.x - view.tx) * k; view.tz += (me.z - view.tz) * k; view.ly += (liftAt(me.x, me.z) - view.ly) * k;
    const narrow = camera.aspect < 0.8 ? 1.3 : 1;
    const dist = 12.5 * view.zoom * narrow, h = Math.cos(view.pitch) * dist;
    _t.set(view.tx, 1.1 + view.ly, view.tz);
    camera.up.set(0, 1, 0);
    camera.position.set(_t.x + Math.sin(view.yaw) * h, _t.y + Math.sin(view.pitch) * dist, _t.z + Math.cos(view.yaw) * h);
    camera.lookAt(_t);
    view.snap = false;
    sun.position.set(me.x + 7, 16, me.z + 9);
    sun.target.position.set(me.x, 0, me.z);
    fill.position.copy(camera.position);
    fill.target.position.copy(_t);
    // fade the walls between the camera and the explorer
    const cx = camera.position.x, cz = camera.position.z;
    for (const w of B.walls) {
      const hide = segX(cx, cz, me.x, me.z, w.a[0], w.a[1], w.b[0], w.b[1]);
      const to = hide ? 0.14 : 1;
      if (Math.abs(w.op - to) < 0.004) continue;
      w.op += (to - w.op) * (1 - Math.exp(-10 * dt));
      if (Math.abs(w.op - to) < 0.01) w.op = to;
      for (const m of w.mats) {
        const o = (m.userData.op0 ?? 1) * w.op;
        const tr = o < 0.999 || m.userData.op0 < 1;
        if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
        m.opacity = o;
        m.depthWrite = !tr;
      }
    }
    // parts that fade away while you are inside them (the plane's skin); they stop casting shadows so the inside stays lit
    for (const f of B.fades) {
      const to = f.test(me.x, me.z) ? 0 : 1;
      if (f.inside) f.inside.visible = f.op < 0.995 || to < 1;
      if (Math.abs(f.op - to) < 0.004) continue;
      f.op += (to - f.op) * (1 - Math.exp(-8 * dt));
      if (Math.abs(f.op - to) < 0.01) f.op = to;
      const tr = f.op < 0.999;
      for (const m of f.mats) { if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = f.op; m.depthWrite = !tr; }
      f.group.traverse(o => { if (o.isMesh) o.castShadow = f.op > 0.6; });
      f.group.visible = f.op > 0.02;
    }
  }

  // ---------- picking ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), floorP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  function pick(cx, cy) {
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const objs = B.targets.map(t => t.obj).filter(o => o && o.parent);
    const hit = ray.intersectObjects(objs, true)[0];
    if (hit) {
      let o = hit.object;
      while (o && !o.userData.target) o = o.parent;
      if (o) {
        const t = o.userData.target;
        const d = Math.hypot(me.x - t.gx, me.z - t.gz);
        if (d < t.r && (t.kind === 'post' || t.kind === 'exit' || sees(me.x, me.z, t.x, t.z))) { act(t); return; }
        guideTo(t); return;
      }
    }
    if (ray.ray.intersectPlane(floorP, hitP)) {
      if (B.L.lift) { // aim at a raised floor (the jet bridge, the cabin) rather than the ground behind it
        const o = ray.ray.origin, d = ray.ray.direction, far = o.distanceTo(hitP);
        for (let t = 0; t < far; t += 0.08) { const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t; if (py <= liftAt(px, pz) + 0.02) { hitP.set(px, py, pz); break; } }
      }
      walkTo(hitP.x, hitP.z);
    }
  }

  // ---------- enter / leave ----------
  function enter(j) {
    job = j; PPL = PEOPLE[j.id];
    if (B) scene.remove(B.group);
    B = built.get(j.id);
    if (!B) { B = build(j); built.set(j.id, B); }
    scene.add(B.group);
    // labels are made fresh for each visit (the planet's labels share the same layer)
    B.labels = [];
    for (const t of B.targets) addLabel(t, t.kind === 'npc' ? 'in-who' + (t.npc.kind === 'mentor' ? ' in-mentor' : '') : 'in-' + t.kind);
    refreshLabels();
    const [sx, sz, sry] = B.L.spots.start;
    Object.assign(me, { x: sx, z: sz, yaw: sry, speed: 0, path: null, pend: null, auto: false });
    view.yaw = sry - Math.PI; view.pitch = 0.92; view.tx = sx; view.tz = sz; view.snap = true;
    for (const n of B.npcs) { n.x = n.home.x; n.z = n.home.z; n.yaw = n.home.yaw; n.path = null; }
    for (const w of B.walls) { w.op = 1; for (const m of w.mats) { m.opacity = m.userData.op0 ?? 1; m.transparent = (m.userData.op0 ?? 1) < 1; m.depthWrite = !m.transparent; m.needsUpdate = true; } }
    for (const f of B.fades) { f.op = 1; for (const m of f.mats) { m.opacity = 1; m.transparent = false; m.depthWrite = true; m.needsUpdate = true; } f.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); f.group.visible = true; if (f.inside) f.inside.visible = false; }
    player.root.scale.setScalar(1);
    scene.add(player.root);
    beacon.visible = dest.visible = false; beaconT = null;
    near = null; nearKey = '';
    active = true;
    document.body.classList.add('inside');
    renderTask();
    $('#whereText').textContent = job.place;
    updateMe(0, null);
    updateCamera(0);
    const c = careerOf(j.id);
    if (!c.seen) {
      c.seen = true; save();
      setTimeout(() => ctx.toast(LL(`欢迎来到${job.place}！左上角是你的职业任务：读展板、和同事聊天、通过测试，然后上岗。`, `Welcome to ${job.place}! Your career tasks are at the top left: read the boards, chat with colleagues, pass the test, then start work.`), 5200), 700);
    }
  }
  function leave() {
    closeTalk();
    active = false;
    for (const t of B.labels) t.label.remove();
    B.labels = [];
    document.body.classList.remove('inside');
    $('#prompt').classList.add('hidden');
  }

  let whereT = 0;
  function update(dt, t, input) {
    T = t;
    if (!active) return;
    updateMe(dt, input);
    updateNPCs(dt);
    if (ctx.mode() === 'play') updateNear();
    updateCamera(dt);
    // the arrow over the target bobs; the post rings breathe
    if (beacon.visible && beaconT) { beacon.position.set(beaconT.x, beaconT.y + 0.35 + Math.sin(T * 4) * 0.12, beaconT.z); cone.rotation.y = T * 2; }
    for (const x of B.targets) if (x.kind === 'post') x.ring.scale.setScalar(1 + Math.sin(T * 3 + x.i) * 0.05);
    updateLabels();
    if ((whereT -= dt) <= 0) {
      whereT = 0.3;
      const r = B.roomAt(me.x, me.z), name = r ? r[0] : LL('走廊', 'Corridor');
      if ($('#whereText').textContent !== name) $('#whereText').textContent = name;
    }
  }

  function interact() { if (near) act(near); }
  function drag(dx, dy) {
    view.yaw -= dx * 0.006;
    view.pitch = clamp(view.pitch + dy * 0.004, 0.5, 1.2);
  }
  function zoom(dy) { view.zoom = clamp(view.zoom * (1 + dy * 0.001), 0.55, 1.5); }

  $('#itGo').addEventListener('click', () => { if (!active || ctx.mode() !== 'play') return; const nt = nextTarget(); if (nt.t) guideTo(nt.t); });
  $('#itExit').addEventListener('click', () => { if (active && ctx.mode() === 'play') { sfx.click(); ctx.requestExit(); } });

  // check every building's plan: is each person, board and post somewhere you can actually walk to?
  function audit(j) {
    const keep = { B, me: { ...me } };
    B = built.get(j.id) || build(j); built.set(j.id, B);
    const out = [];
    const [sx, sz] = B.L.spots.start;
    me.x = sx; me.z = sz;
    if (!freeAt(B, sx, sz, PR)) out.push('start blocked');
    for (const t of B.targets) {
      const name = t.kind === 'npc' ? t.npc.data.name || t.npc.data.id : t.kind === 'board' ? t.k.id : t.kind === 'post' ? 'post' + t.i : t.kind;
      if (t.kind === 'npc') for (const o of B.obs) if (hitObs(o, t.x, t.z, 0.22)) { out.push(`${name}: stands inside something`); break; }
      if (t.kind === 'post' && !freeAt(B, t.x, t.z, PR)) out.push(`${name}: post spot blocked`);
      const p = findPath(sx, sz, goalFor(t));
      if (!p) out.push(`${name}: unreachable`);
    }
    B = keep.B; Object.assign(me, keep.me);
    return out;
  }

  // test hooks (used by the scratch test pages)
  const findT = key => key === 'mentor' ? B.mentor.t : B.targets.find(t => (t.kind === 'post' && 'post' + t.i === key) || t.kind === key || (t.k && t.k.id === key) || (t.npc && t.npc.data.id === key));
  return {
    scene, enter, leave, update, interact, pick, drag, zoom, closeTalk, renderPrompt, audit,
    __me: me, __view: view, __cam: camera,
    __guide: key => guideTo(findT(key)),
    __talk: key => { const t = findT(key); if (t) act(t); },
    get active() { return active; },
    get talking() { return !!talk.t; },
    get job() { return job; },
  };
}
