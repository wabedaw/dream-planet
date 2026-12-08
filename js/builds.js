// Model builders for the Singapore planet: career centres, landmarks, homes, transport.
// Every builder works in a local frame (y up, +z = front) and returns a THREE.Group.
import * as THREE from './three.js';
import { LL } from './i18n.js';
import { mat, mesh, soft, vcOK, vcKey, vcMat, vcFill, vcAttrs } from './toon.js';
import { lumpy } from './nature.js';

const V3 = THREE.Vector3;
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, s = 18) => new THREE.CylinderGeometry(a, b, h, s);
export const sph = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const dome = r => new THREE.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
export function P(g, geo, color, x = 0, y = 0, z = 0, o = {}) {
  const m = mesh(geo, color);
  m.position.set(x, y, z);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
  if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
  if (o.noShadow) m.castShadow = false;
  g.add(m);
  return m;
}
const _up = new V3(0, 1, 0);
export function rod(g, a, b, r, color, seg = 6) {
  const d = new V3().subVectors(b, a), len = d.length();
  const m = mesh(cyl(r, r, len, seg), color);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(_up, d.normalize());
  g.add(m);
  return m;
}
const v = (x, y, z) => new V3(x, y, z);
// parts that move every frame stay out of the merged static meshes
export const live = g => { g.userData.live = true; return g; };
export const glowMat = (c, i = 0.9, o = {}) => soft({ color: c, emissive: c, emissiveIntensity: i, ...o });

// ---------- lit windows after dark ----------
// a facade's windows as a second picture, black except the rooms with their lights on; by day it adds nothing
// (strength 0), at night the night switch turns every registered facade up to its strength k
export const NIGHT_MATS = [];
const WARM = ['#ffd27a', '#ffe3a6', '#fff1cf', '#ffc966', '#cfe6ff'];
export function nightWindows(m, w, h, rects, k = 1, seed = 11) {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const t = canvasTex(w, h, x => {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    for (const [rx, ry, rw, rh] of rects) if (r() < 0.55) { x.fillStyle = WARM[Math.floor(r() * WARM.length)]; x.fillRect(rx, ry, rw, rh); }
  });
  // a facade that already glows a little by day keeps that picture until dusk, then swaps to its lit windows
  const dayMap = m.emissiveMap, day = dayMap ? m.emissiveIntensity : 0;
  if (!dayMap) { m.emissiveMap = t; m.emissive.set('#ffffff'); m.emissiveIntensity = 0; }
  NIGHT_MATS.push({ m, k, t, dayMap, day });
  return m;
}

// ---------- canvas textures ----------
export const FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif';
export function canvasTex(w, h, draw, repeat = false) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export function fitText(x, text, maxW, size, weight = 900) {
  let fs = size;
  x.font = `${weight} ${fs}px ${FONT}`;
  while (x.measureText(text).width > maxW && fs > 10) { fs -= 2; x.font = `${weight} ${fs}px ${FONT}`; }
}
export function signMat(text, o = {}) {
  const h = 80, w = Math.max(80, Math.min(640, Math.round(h * (o.aspect || 3))));
  const t = canvasTex(w, h, x => {
    x.fillStyle = o.bg || '#ffffff'; x.fillRect(0, 0, w, h);
    if (o.border) { x.strokeStyle = o.border; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); }
    x.fillStyle = o.fg || '#1d3c44';
    fitText(x, text, w * 0.88, o.size || 46);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2 + 3);
  });
  return soft({ map: t, roughness: 0.7, side: o.double ? THREE.DoubleSide : THREE.FrontSide, ...(o.glow ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: o.glow } : {}) });
}
export function sign(g, text, w, h, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(text, { aspect: w / h, ...o }));
  m.position.set(x, y, z);
  if (o.ry) m.rotation.y = o.ry;
  m.receiveShadow = true;
  g.add(m);
  return m;
}
// office glass: horizontal floor bands with faint mullions
const glassCache = new Map();
export function glassMat(bg, band, n = 24) {
  const k = bg + band + n;
  if (!glassCache.has(k)) {
    const t = canvasTex(64, 256, (x, w, h) => {
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = band;
      for (let i = 0; i < n; i++) x.fillRect(0, i * h / n, w, h / n * 0.42);
      x.fillStyle = 'rgba(255,255,255,.28)';
      for (let i = 1; i < 4; i++) x.fillRect(i * w / 4, 0, 1.5, h);
    });
    const rects = [];
    for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) rects.push([c * 16 + 1.5, i * 256 / n, 13, 256 / n * 0.42]);
    glassCache.set(k, nightWindows(soft({ map: t, roughness: 0.35, metalness: 0.25 }), 64, 256, rects, 0.85, 3 + n));
  }
  return glassCache.get(k);
}

// ---------- merge static meshes by material (far fewer draw calls) ----------
function mergeParts(parts, vc) {
  let n = 0;
  const gs = parts.map(p => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    g.applyMatrix4(p.m);
    n += g.attributes.position.count;
    return g;
  });
  const counts = gs.map(g => g.attributes.position.count);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0, hasUv = false;
  for (const g of gs) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) { uv.set(g.attributes.uv.array, o * 2); hasUv = true; }
    o += c;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (hasUv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (vc) { const { col, pbr } = vcAttrs(out, n); let v = 0; parts.forEach((p, i) => { vcFill(col, pbr, v, counts[i], p.mat); v += counts[i]; }); }
  out.computeBoundingSphere();
  return out;
}
// Plain shared colours (see vcOK in toon.js) all merge into one vertex-coloured mesh per side/shading; live groups (moving or
// fading parts) keep their own materials, so whatever changes them at run time still works.
export function bake(root, vc = true) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const sets = new Map(), dead = [], lives = [];
  (function walk(o) {
    for (const c of o.children) {
      if (c.userData.live) { lives.push(c); continue; }
      // already merged into vertex colours by an earlier bake: merging it again would lose its colours
      if (c.isMesh && c.geometry.attributes.aPbr) continue;
      if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material)) {
        const v = vc && vcOK(c.material);
        const key = (v ? vcKey(c.material) : c.material.uuid) + (c.castShadow ? '1' : '0');
        let s = sets.get(key);
        if (!s) sets.set(key, s = { mat: v ? vcMat(c.material) : c.material, vc: v, cast: c.castShadow, parts: [] });
        s.parts.push({ geo: c.geometry, mat: c.material, m: new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld) });
        dead.push(c);
      }
      walk(c);
    }
  })(root);
  for (const c of dead) c.parent.remove(c);
  for (const s of sets.values()) {
    const m = new THREE.Mesh(mergeParts(s.parts, s.vc), s.mat);
    m.castShadow = s.cast; m.receiveShadow = true;
    root.add(m);
  }
  for (const l of lives) bake(l, false);
  return root;
}

// ---------- shared bits ----------
export function plinth(g, r = 3.3) {
  P(g, cyl(r, r + 0.1, 1.0, 44), '#e6dfcf', 0, -0.4, 0);
  P(g, cyl(r - 0.2, r - 0.2, 0.05, 44), '#d6ccb5', 0, 0.12, 0);
}

// a friendly airliner, nose toward +z, wheels at y = -0.55
export function airliner(tail, body = '#f6f7f9') {
  const g = new THREE.Group();
  P(g, cyl(0.32, 0.32, 2.6, 14), body, 0, 0, 0, { rx: Math.PI / 2 });
  P(g, sph(0.32, 14, 10), body, 0, 0, 1.3, { s: [1, 1, 1.5] });
  P(g, new THREE.ConeGeometry(0.32, 1.0, 14), body, 0, 0.06, -1.8, { rx: -Math.PI / 2, s: [1, 1, 0.85] });
  P(g, box(0.36, 0.1, 0.14), '#2d3d4f', 0, 0.17, 1.62, { rx: 0.5 });
  P(g, box(0.66, 0.08, 2.5), tail, 0, -0.2, 0.05);
  for (const s of [-1, 1]) {
    P(g, box(0.02, 0.06, 2.2), '#33475b', 0.318 * s, 0.1, 0.1);
    P(g, box(1.6, 0.06, 0.55), body, 0.9 * s, -0.12, 0.05, { ry: 0.32 * s });
    P(g, cyl(0.13, 0.12, 0.5, 12), '#c9ced6', 0.75 * s, -0.3, 0.35, { rx: Math.PI / 2 });
    P(g, box(0.7, 0.05, 0.32), body, 0.38 * s, 0.06, -1.95, { ry: 0.3 * s });
    P(g, cyl(0.1, 0.1, 0.08, 10), '#2b2b30', 0.32 * s, -0.5, -0.2, { rz: Math.PI / 2 });
  }
  P(g, box(0.06, 0.85, 0.62), tail, 0, 0.5, -1.98, { rx: -0.35 });
  P(g, cyl(0.03, 0.03, 0.28, 6), '#777', 0, -0.4, 1.0);
  P(g, cyl(0.09, 0.09, 0.07, 10), '#2b2b30', 0, -0.5, 1.0, { rz: Math.PI / 2 });
  return g;
}

// ---------- career centres ----------
// Changi, after the real one: the control tower's tall white shaft (a blue window slot up its face) under a stack of
// flared white decks and dark window bands, the glass cab and a cream radome on top; beside it a terminal with a tall glass
// wall under a thin, far-reaching roof that shades the red departure drive, skylight rows on the roof, and on the
// airside a jet bridge to a parked airliner
export function airport(c, A) {
  const g = new THREE.Group(); plinth(g);
  const WHITE = '#f4f5f6', GLASS = mat('#8cc0dc', { roughness: 0.2, metalness: 0.15 }), DARK = '#2d4157';
  // the departure drive under the roof: red road, white kerb, a taxi waiting
  P(g, box(4.9, 0.03, 0.85), '#b4563f', 0.3, 0.13, 1.3);
  P(g, box(4.9, 0.06, 0.12), '#eceae4', 0.3, 0.15, 0.83);
  P(g, box(0.5, 0.16, 0.26), '#3f7fd0', 1.55, 0.25, 1.45);
  P(g, box(0.3, 0.12, 0.24), '#bfd7ea', 1.52, 0.38, 1.45);
  P(g, box(0.12, 0.05, 0.1), '#f2c230', 1.52, 0.46, 1.45);
  for (const x of [1.36, 1.74]) for (const z of [1.32, 1.58]) P(g, cyl(0.06, 0.06, 0.05, 8), '#2b2b30', x, 0.19, z, { rx: Math.PI / 2 });
  // low planters of bougainvillea along the drive, open in the middle where the path comes in
  for (const [x0, x1] of [[-1.9, -0.55], [0.55, 2.6]]) {
    P(g, box(x1 - x0, 0.16, 0.26), '#d9d3c6', (x0 + x1) / 2, 0.2, 2.0);
    for (let x = x0 + 0.15; x < x1 - 0.05; x += 0.27) {
      P(g, sph(0.13, 8, 6), '#4f9a45', x, 0.32, 2.0, { s: [1.1, 0.7, 1] });
      P(g, sph(0.06, 6, 4), (Math.round(x * 10) % 2) ? '#e0559a' : '#f07fb8', x + 0.05, 0.4, 2.05);
    }
  }
  // the hall: a tall glass wall in white mullions, a band of perforated metal panels at one end
  const X0 = -1.85, X1 = 2.55, Z0 = -1.3, Z1 = 0.55, H = 1.65, cx = (X0 + X1) / 2;
  P(g, box(X1 - X0, H, Z1 - Z0), '#dfe3e7', cx, 0.12 + H / 2, (Z0 + Z1) / 2);
  P(g, box(X1 - X0 - 0.7, H - 0.08, 0.03), GLASS, cx - 0.35, 0.12 + H / 2, Z1 + 0.015);
  P(g, box(0.7, H - 0.08, 0.04), '#c4cbd2', X1 - 0.36, 0.12 + H / 2, Z1 + 0.02);
  for (let x = X0 + 0.05; x < X1 - 0.7; x += 0.3) P(g, box(0.035, H - 0.08, 0.05), WHITE, x, 0.12 + H / 2, Z1 + 0.03);
  P(g, box(X1 - X0 - 0.7, 0.04, 0.05), WHITE, cx - 0.35, 0.12 + H * 0.55, Z1 + 0.03);
  // glass on both ends and along the airside too, so the hall reads as glass all round
  for (const [x, sx] of [[X0, -1], [X1, 1]]) {
    P(g, box(0.03, H - 0.08, Z1 - Z0 - 0.06), GLASS, x + sx * 0.015, 0.12 + H / 2, (Z0 + Z1) / 2);
    for (let z = Z0 + 0.1; z < Z1; z += 0.3) P(g, box(0.05, H - 0.08, 0.035), WHITE, x + sx * 0.025, 0.12 + H / 2, z);
  }
  P(g, box(X1 - X0 - 0.06, H * 0.5, 0.03), GLASS, cx, 0.12 + H * 0.68, Z0 - 0.015);
  for (let x = X0 + 0.05; x < X1; x += 0.3) P(g, box(0.035, H * 0.5, 0.05), WHITE, x, 0.12 + H * 0.68, Z0 - 0.025);
  // glass doors in the middle, on the line the player walks in on
  P(g, box(0.9, 0.5, 0.05), '#253548', 0, 0.37, Z1 + 0.04);
  for (const x of [-0.22, 0, 0.22]) P(g, box(0.025, 0.5, 0.06), WHITE, x, 0.37, Z1 + 0.045);
  // the roof: a thin slab reaching well out over the drive, warm underneath, steel above, held on slim front columns
  const RZ0 = Z0 - 0.15, RZ1 = 1.85, RW = X1 - X0 + 0.5, RY = 0.12 + H + 0.1;
  P(g, box(RW, 0.07, RZ1 - RZ0), '#d9dfe4', cx, RY, (RZ0 + RZ1) / 2);
  P(g, box(RW - 0.04, 0.02, RZ1 - RZ0 - 0.04), '#e9d4ac', cx, RY - 0.045, (RZ0 + RZ1) / 2);
  P(g, box(RW + 0.02, 0.1, 0.05), '#e8ebee', cx, RY, RZ1);
  for (let x = X0 + 0.2; x <= X1; x += 1.1) P(g, cyl(0.035, 0.035, RY - 0.12, 6), WHITE, x, 0.12 + (RY - 0.12) / 2, RZ1 - 0.12);
  for (let i = 0; i < 7; i++) {
    const z = RZ0 + 0.3 + i * 0.47;
    P(g, box(RW - 0.3, 0.06, 0.16), '#e4eef5', cx, RY + 0.06, z);
    P(g, box(RW - 0.3, 0.03, 0.05), '#8fb3c9', cx, RY + 0.1, z);
  }
  sign(g, LL('樟宜机场 · 出发', 'Changi Airport · Departures'), 2.2, 0.26, 0, RY - 0.02, RZ1 + 0.03, { bg: '#24364a', fg: '#ffffff' });
  // the control tower: a white shaft with a blue window slot, then flared decks, window bands, the cab and the radome
  const tw = new THREE.Group(); tw.position.set(-2.45, 0, -0.35); g.add(tw);
  P(tw, cyl(0.19, 0.25, 4.6, 14), WHITE, 0, 0.12 + 2.3, 0);
  P(tw, box(0.06, 4.3, 0.05), '#284a78', 0, 0.12 + 2.25, 0.21);
  const TY = 4.72;
  P(tw, cyl(0.84, 0.2, 0.55, 28), WHITE, 0, TY + 0.275, 0);
  [[0.86, DARK, 0.14], [0.93, WHITE, 0.08], [0.86, DARK, 0.14], [0.93, WHITE, 0.08]].reduce((y, [r, col, h]) => {
    P(tw, cyl(r, r, h, 28), col, 0, y + h / 2, 0); return y + h;
  }, TY + 0.55);
  const CY = TY + 0.99;
  P(tw, cyl(0.5, 0.68, 0.14, 24), WHITE, 0, CY + 0.07, 0);
  P(tw, cyl(0.6, 0.5, 0.32, 24), mat('#2f5f80', { roughness: 0.15, metalness: 0.2 }), 0, CY + 0.3, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P(tw, box(0.025, 0.32, 0.025), WHITE, Math.cos(a) * 0.56, CY + 0.3, Math.sin(a) * 0.56, { ry: -a }); }
  P(tw, cyl(0.66, 0.66, 0.07, 24), WHITE, 0, CY + 0.495, 0);
  P(tw, cyl(0.28, 0.3, 0.14, 16), WHITE, 0, CY + 0.6, 0);
  P(tw, sph(0.36, 18, 14), '#ede4cc', 0, CY + 0.98, 0);
  // airside: a jet bridge from the back of the hall to an airliner parked nose-in, and the stand's yellow lines
  const pl = airliner(c); pl.scale.setScalar(0.64); pl.position.set(1.05, 0.48, -2.3); pl.rotation.y = 0.35; g.add(pl);
  P(g, box(0.3, 0.3, 0.75), '#d9dee5', 0.62, 0.62, -1.62, { ry: 0.35 });
  P(g, box(0.1, 0.45, 0.1), '#9aa3ad', 0.5, 0.3, -1.85);
  P(g, box(0.06, 0.01, 2.2), '#f2c230', 1.2, 0.15, -2.35, { ry: 0.35 });
  P(g, box(1.6, 0.01, 0.06), '#f2c230', 1.6, 0.15, -1.45);
  return g;
}

// a round clock face (gold rim, ticks, hands at ten past three), shared by the clock towers
let clockMat = null;
function clockFace() {
  if (!clockMat) clockMat = soft({ roughness: 0.5, transparent: true, map: canvasTex(128, 128, (x) => {
    x.fillStyle = '#c9a54a'; x.beginPath(); x.arc(64, 64, 63, 0, 7); x.fill();
    x.fillStyle = '#fffdf6'; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fill();
    x.fillStyle = '#2b2b30'; for (let k = 0; k < 12; k++) { x.save(); x.translate(64, 64); x.rotate(k * Math.PI / 6); x.fillRect(-2, -52, 4, k % 3 ? 7 : 12); x.restore(); }
    x.lineCap = 'round'; x.strokeStyle = '#2b2b30'; x.lineWidth = 6; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 30); x.stroke();
    x.lineWidth = 4; x.beginPath(); x.moveTo(64, 64); x.lineTo(92, 74); x.stroke();
  }) });
  return clockMat;
}

// the central hospital, after the old colonial block with its clock tower: white giant-order columns round a dark
// glass hall, a deep cornice and parapet, a sloping glass roof light, the square clock tower over the entrance,
// covered walkways to the sides and an ambulance at the door
export function hospital(c, A) {
  const g = new THREE.Group(); plinth(g);
  const WHITE = '#fbfbf6', TRIM = '#e9e6dc';
  const W = 3.8, D = 2.6, Z = -0.35, H = 2.05;
  // the glass hall behind the columns
  const hall = canvasTex(256, 96, (x, w, h) => {
    x.fillStyle = '#2c434c'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(160,215,235,.28)'; for (let i = 0; i < 6; i++) x.fillRect(i * 44 + 6, 4, 18, h - 8);
    x.fillStyle = '#e9e6dc'; for (let i = 0; i <= 8; i++) x.fillRect(i * 32 - 1, 0, 3, h); x.fillRect(0, h * 0.48, w, 3);
    x.fillStyle = 'rgba(255,220,150,.35)'; x.fillRect(0, h * 0.86, w, h * 0.14);
  });
  P(g, box(W - 0.5, H, D - 0.5), soft({ map: hall, roughness: 0.25, metalness: 0.2 }), 0, 0.2 + H / 2, Z);
  P(g, box(W + 0.1, 0.1, D + 0.1), TRIM, 0, 0.2, Z);
  // columns: six along the front, four down each side, three at the back
  const col = (x, z) => { P(g, cyl(0.085, 0.1, H - 0.12, 10), WHITE, x, 0.2 + (H - 0.12) / 2 + 0.04, z); P(g, box(0.24, 0.07, 0.24), WHITE, x, 0.2 + H - 0.06, z); P(g, box(0.26, 0.08, 0.26), TRIM, x, 0.28, z); };
  for (let i = 0; i < 6; i++) col(-W / 2 + 0.15 + i * (W - 0.3) / 5, Z + D / 2 - 0.08);
  for (const sx of [-1, 1]) for (let i = 1; i < 4; i++) col(sx * (W / 2 - 0.15), Z + D / 2 - 0.08 - i * (D - 0.16) / 3);
  // cornice, parapet with balusters, roof
  P(g, box(W + 0.16, 0.26, D + 0.16), WHITE, 0, 0.2 + H + 0.13, Z);
  P(g, box(W + 0.24, 0.07, D + 0.24), TRIM, 0, 0.2 + H + 0.3, Z);
  const top = 0.2 + H + 0.33;
  P(g, box(W - 0.1, 0.05, D - 0.1), '#d8d4c8', 0, top, Z);
  const bal = canvasTex(256, 32, (x, w, h) => {
    x.fillStyle = WHITE; x.fillRect(0, 0, w, h);
    x.fillStyle = '#c9c4b5'; for (let i = 0; i < 32; i++) { x.beginPath(); x.ellipse(i * 8 + 4, h * 0.55, 2.2, h * 0.26, 0, 0, 7); x.fill(); }
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, 6); x.fillRect(0, h - 5, w, 5);
  });
  const balM = soft({ map: bal, roughness: 0.8 });
  for (const sz of [-1, 1]) P(g, box(W + 0.2, 0.24, 0.07), balM, 0, top + 0.12, Z + sz * (D / 2 + 0.06));
  for (const sx of [-1, 1]) P(g, box(0.07, 0.24, D + 0.2), balM, sx * (W / 2 + 0.06), top + 0.12, Z);
  // sloping glass roof light over the back half
  const sky = soft({ color: '#9fd0e0', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.85 });
  P(g, box(W - 0.6, 0.06, 1.15), sky, 0, top + 0.3, Z - 0.55, { rx: -0.42 });
  for (let i = 0; i < 6; i++) P(g, box(0.03, 0.07, 1.17), '#e9e6dc', -W / 2 + 0.3 + i * (W - 0.6) / 5, top + 0.31, Z - 0.55, { rx: -0.42 });
  P(g, box(W - 0.6, 0.5, 0.06), '#e9e6dc', 0, top + 0.27, Z - 1.08);
  // the clock tower over the entrance
  const tz = Z + D / 2 - 0.55;
  P(g, box(0.95, 1.15, 0.95), WHITE, 0, top + 0.58, tz);
  P(g, box(1.05, 0.1, 1.05), TRIM, 0, top + 1.2, tz);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, m = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), clockFace());
    m.position.set(Math.sin(a) * 0.48, top + 0.82, tz + Math.cos(a) * 0.48); m.rotation.y = a; g.add(m);
  }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; P(g, box(0.18, 0.36, 0.02), '#3a4d56', Math.sin(a) * 0.48, top + 0.3, tz + Math.cos(a) * 0.48, { ry: a }); }
  P(g, box(0.74, 0.5, 0.74), WHITE, 0, top + 1.5, tz);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; P(g, box(0.2, 0.3, 0.02), '#3a4d56', Math.sin(a) * 0.375, top + 1.5, tz + Math.cos(a) * 0.375, { ry: a }); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, box(0.1, 0.12, 0.1), TRIM, sx * 0.42, top + 1.31, tz + sz * 0.42);
  P(g, box(0.84, 0.08, 0.84), TRIM, 0, top + 1.79, tz);
  P(g, new THREE.ConeGeometry(0.5, 0.55, 4), WHITE, 0, top + 2.1, tz, { ry: Math.PI / 4 });
  P(g, cyl(0.015, 0.015, 0.7, 6), '#9aa3ad', 0, top + 2.6, tz);
  P(g, sph(0.04, 8, 6), '#c9a54a', 0, top + 2.95, tz);
  // the entrance: a porch roof on two pairs of columns, the name on the cornice
  P(g, box(1.4, 0.1, 0.75), WHITE, 0, 1.35, Z + D / 2 + 0.3);
  for (const sx of [-0.55, 0.55]) P(g, cyl(0.06, 0.07, 1.15, 8), WHITE, sx, 0.78, Z + D / 2 + 0.6);
  sign(g, LL('中心医院', 'Central Hospital'), 1.5, 0.24, 0, 0.2 + H + 0.13, Z + D / 2 + 0.085, { bg: '#ffffff', fg: '#2f5966' });
  P(g, box(0.4, 0.4, 0.03), c, 0, 1.6, Z + D / 2 + 0.68);
  P(g, box(0.12, 0.32, 0.035), '#ffffff', 0, 1.6, Z + D / 2 + 0.69); P(g, box(0.32, 0.12, 0.035), '#ffffff', 0, 1.6, Z + D / 2 + 0.69);
  // covered walkways out to the sides
  for (const sx of [-1, 1]) {
    P(g, box(1.0, 0.07, 0.62), '#d9d3c4', sx * (W / 2 + 0.5), 1.18, Z + D / 2 - 0.1);
    for (const dx of [0.25, 0.85]) P(g, cyl(0.03, 0.03, 1.0, 6), '#f4f1ea', sx * (W / 2 + dx), 0.68, Z + D / 2 + 0.12);
  }
  // ambulance at the door
  const amb = new THREE.Group(); amb.position.set(1.75, 0.1, 1.95); amb.rotation.y = -0.4; g.add(amb);
  P(amb, box(1.0, 0.6, 0.6), '#ffffff', 0, 0.45, 0);
  P(amb, box(0.4, 0.42, 0.6), '#ffffff', 0.68, 0.36, 0);
  P(amb, box(1.01, 0.1, 0.61), c, 0, 0.42, 0);
  P(amb, box(0.25, 0.22, 0.62), '#8fd3f5', 0.73, 0.48, 0);
  for (const x of [-0.32, 0.55]) for (const z of [-0.3, 0.3]) P(amb, cyl(0.14, 0.14, 0.08, 12), '#33343d', x, 0.15, z, { rx: Math.PI / 2 });
  const siren = P(amb, box(0.22, 0.09, 0.18), glowMat('#4d8ff0'), 0.1, 0.8, 0);
  A.push(t => { siren.material.emissiveIntensity = Math.sin(t * 6) > 0 ? 1.4 : 0.1; });
  return g;
}

// the hawker centre, after the old octagonal market downtown: cream cast-iron arcades under an orange-red roof in two
// tiers with dark skylights, a white clock tower and spire in the middle, gabled porches, satay grills outside
const OCT = Math.PI / 8;   // turns an 8-sided cylinder so a flat face looks along +z
function octTex(w, h, face) {
  return canvasTex(w * 8, h, (x) => { for (let i = 0; i < 8; i++) { x.save(); x.translate(i * w, 0); face(x, w, h, i); x.restore(); } });
}
export function hawker(c, A) {
  const g = new THREE.Group(); plinth(g);
  const CREAM = '#f1e8d2', ROOF = '#cf5a3c', IRON = '#e9e1cb';
  const roofTex = octTex(128, 128, (x, w, h) => {
    x.fillStyle = ROOF; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.10)'; for (let u = 6; u < w; u += 10) x.fillRect(u, 0, 2, h);
    x.fillStyle = '#26343b'; x.fillRect(w * 0.3, h * 0.2, w * 0.4, h * 0.56);
    x.fillStyle = 'rgba(160,210,230,.35)'; x.fillRect(w * 0.33, h * 0.24, w * 0.1, h * 0.48);
    x.fillStyle = '#f6efdf'; x.fillRect(w * 0.29, h * 0.18, w * 0.42, 4); x.fillRect(0, 0, 4, h); x.fillRect(w - 4, 0, 4, h);
  });
  const lowTex = octTex(128, 48, (x, w, h) => {
    x.fillStyle = ROOF; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.10)'; for (let u = 6; u < w; u += 10) x.fillRect(u, 0, 2, h);
    x.fillStyle = '#26343b'; for (const u of [0.18, 0.62]) x.fillRect(w * u, h * 0.25, w * 0.2, h * 0.45);
    x.fillStyle = '#f6efdf'; x.fillRect(0, 0, 3, h); x.fillRect(w - 3, 0, 3, h);
  });
  // arcade: three cast-iron arches per side, warm market light inside
  const arcTex = octTex(128, 96, (x, w, h) => {
    x.fillStyle = IRON; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 3; k++) {
      const cx = w * (k + 0.5) / 3, aw = w / 3 - 10, top = h * 0.3;
      x.fillStyle = '#6a4632'; x.beginPath(); x.moveTo(cx - aw / 2, h); x.lineTo(cx - aw / 2, top + aw / 2); x.arc(cx, top + aw / 2, aw / 2, Math.PI, 0); x.lineTo(cx + aw / 2, h); x.fill();
      x.fillStyle = 'rgba(255,214,140,.55)'; x.fillRect(cx - aw / 2 + 3, h * 0.62, aw - 6, h * 0.12);
      x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.beginPath(); x.arc(cx, top + aw / 2, aw / 2 - 3, Math.PI, 0); x.stroke();
    }
    x.fillStyle = '#d9cfb4'; x.fillRect(0, 0, w, 7);
  });
  const clerTex = octTex(128, 32, (x, w, h) => {
    x.fillStyle = CREAM; x.fillRect(0, 0, w, h);
    x.fillStyle = '#3a4a52'; for (let k = 0; k < 5; k++) x.fillRect(8 + k * 24, 8, 14, h - 14);
  });
  const M = (map) => soft({ map, roughness: 0.8 });
  const oct = (rt, rb, h, open = true) => new THREE.CylinderGeometry(rt, rb, h, 8, 1, open);
  // floor, arcade and the cornice above it
  P(g, oct(2.5, 2.5, 0.12, false), '#d9cdb2', 0, 0.2, 0, { ry: OCT });
  P(g, oct(2.35, 2.35, 1.25), M(arcTex), 0, 0.88, 0, { ry: OCT });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + OCT; P(g, cyl(0.07, 0.08, 1.25, 8), '#ffffff', Math.sin(a) * 2.42, 0.88, Math.cos(a) * 2.42); }
  P(g, oct(2.52, 2.52, 0.12), '#fbf6ea', 0, 1.56, 0, { ry: OCT });
  // lower roof ring, clerestory, main roof
  P(g, oct(1.78, 2.78, 0.5), M(lowTex), 0, 1.86, 0, { ry: OCT });
  P(g, oct(2.8, 2.8, 0.08), '#fbf6ea', 0, 1.62, 0, { ry: OCT });
  P(g, oct(1.8, 1.8, 0.38), M(clerTex), 0, 2.29, 0, { ry: OCT });
  P(g, oct(1.86, 1.86, 0.07), '#fbf6ea', 0, 2.5, 0, { ry: OCT });
  P(g, oct(0.55, 1.95, 0.95, false), M(roofTex), 0, 2.99, 0, { ry: OCT });
  // ridges where the roof faces meet
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + OCT, r0 = 1.95, r1 = 0.55;
    rod(g, new V3(Math.sin(a) * r0, 2.52, Math.cos(a) * r0), new V3(Math.sin(a) * r1, 3.47, Math.cos(a) * r1), 0.035, '#fbf6ea', 4);
  }
  // clock tower: octagonal shaft, four clock faces, an open lantern, the spire
  const clockM = clockFace();
  P(g, oct(0.5, 0.56, 0.2, false), '#fbf6ea', 0, 3.52, 0, { ry: OCT });
  P(g, oct(0.42, 0.42, 1.1, false), '#ffffff', 0, 4.17, 0, { ry: OCT });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, m = new THREE.Mesh(new THREE.CircleGeometry(0.27, 24), clockM);
    m.position.set(Math.sin(a) * 0.405, 4.32, Math.cos(a) * 0.405); m.rotation.y = a; g.add(m);
  }
  P(g, oct(0.52, 0.46, 0.12, false), '#e9e1cb', 0, 4.77, 0, { ry: OCT });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + OCT; P(g, cyl(0.03, 0.03, 0.42, 6), '#ffffff', Math.sin(a) * 0.36, 5.04, Math.cos(a) * 0.36); }
  P(g, oct(0.3, 0.3, 0.42, false), '#2f3d44', 0, 5.04, 0, { ry: OCT });
  P(g, oct(0.46, 0.46, 0.08, false), '#ffffff', 0, 5.28, 0, { ry: OCT });
  P(g, new THREE.ConeGeometry(0.4, 0.85, 8), '#f4f1ea', 0, 5.74, 0, { ry: OCT });
  P(g, cyl(0.02, 0.02, 0.4, 6), '#c9a54a', 0, 6.3, 0);
  P(g, sph(0.05, 8, 6), '#c9a54a', 0, 6.5, 0);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P(g, new THREE.ConeGeometry(0.06, 0.22, 6), '#ffffff', Math.sin(a) * 0.46, 4.94, Math.cos(a) * 0.46); }
  // four gabled porches (the front one carries the name)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, pg = new THREE.Group(); pg.position.set(Math.sin(a) * 2.45, 0, Math.cos(a) * 2.45); pg.rotation.y = a; g.add(pg);
    P(pg, box(1.25, 0.16, 0.5), '#fbf6ea', 0, 1.62, 0.12);
    for (const sx of [-0.55, 0.55]) P(pg, cyl(0.06, 0.07, 1.4, 8), '#ffffff', sx, 0.9, 0.3);
    const gab = new THREE.Shape(); gab.moveTo(-0.72, 0); gab.lineTo(0.72, 0); gab.lineTo(0, 0.55); gab.lineTo(-0.72, 0);
    const pd = P(pg, new THREE.ExtrudeGeometry(gab, { depth: 0.62, bevelEnabled: false }), ROOF, 0, 1.7, -0.22);
    P(pg, new THREE.ExtrudeGeometry(gab, { depth: 0.02, bevelEnabled: false }), '#fbf6ea', 0, 1.7, 0.41, { s: [0.86, 0.82, 1] });
    void pd;
  }
  sign(g, LL('小贩中心', 'Hawker Centre'), 1.05, 0.3, 0, 1.38, 2.78, { bg: '#fffaf0', fg: '#b4472f', border: c });
  // satay street: two grills with smoke, tables and blue stools
  const steam = live(new THREE.Group()); g.add(steam);
  const puffs = [];
  for (const sx of [-1, 1]) {
    const x = sx * 2.35, z = 2.25;
    P(g, box(0.62, 0.5, 0.3), '#8f5a3a', x, 0.45, z, { ry: -sx * 0.6 });
    P(g, box(0.6, 0.06, 0.28), '#3a3a3a', x, 0.73, z, { ry: -sx * 0.6 });
    P(g, box(0.5, 0.04, 0.2), glowMat('#ff7a2d', 0.8), x, 0.77, z, { ry: -sx * 0.6 });
    for (let k = 0; k < 2; k++) puffs.push(P(steam, sph(0.14, 8, 6), mat('#ffffff', { transparent: true, opacity: 0.6 }), x + k * 0.1, 1.0, z, { noShadow: true }));
  }
  A.push(t => puffs.forEach((s, i) => { const k = (t * 0.5 + i / 4) % 1; s.position.y = 0.9 + k * 1.2; s.scale.setScalar(0.6 + k * 1.4); }));
  for (const [x, z] of [[-2.55, 1.15], [2.55, 1.15]]) {
    P(g, cyl(0.3, 0.3, 0.05, 14), '#f4f1ea', x, 0.68, z);
    P(g, cyl(0.05, 0.07, 0.56, 8), '#9aa2ad', x, 0.4, z);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.3; P(g, cyl(0.1, 0.1, 0.34, 10), "#3f8fb5", x + Math.cos(a) * 0.42, 0.29, z + Math.sin(a) * 0.42); }
  }
  return g;
}

// the science agency's tower, after the real one in the research park: a blue glass curtain wall in a mosaic of
// shades, lifted on white columns at one corner, a huge sloping glass roof on a white steel lattice rising behind
// it, a lower glass wing under its own glazed roof, and a planted roof garden in front
function mosaicTex() {
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const BL = ['#1f5a9e', '#2f6fb8', '#3d86cc', '#4f97d6', '#6aaee2', '#8cc3ea', '#2a63a8', '#3d86cc'];
  return canvasTex(128, 256, (x, w, h) => {
    x.fillStyle = '#dce9f3'; x.fillRect(0, 0, w, h);
    const R = 18, C = 8, ph = h / R, pw = w / C;
    for (let r = 0; r < R; r++) for (let q = 0; q < C; q++) {
      x.fillStyle = BL[Math.floor(rnd() * BL.length)];
      x.fillRect(q * pw + 1, r * ph + 1.5, pw - 2, ph - 3);
    }
    x.fillStyle = 'rgba(255,255,255,.2)'; for (let r = 0; r < R; r += 2) x.fillRect(0, r * ph, w, 2);
  });
}
function latticeGlass() {
  const t = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = 'rgba(196,226,240,0.5)'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.strokeRect(0, 0, w, h);
    x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h); x.moveTo(w, 0); x.lineTo(0, h); x.stroke();
  }, true);
  t.repeat.set(2.4, 2.4);
  return soft({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.2, metalness: 0.1 });
}
export function astar(c, A) {
  const g = new THREE.Group(); plinth(g);
  const WHITE = '#f6f7f8', TX = 0.55, TZ = -0.55, TW = 3.0, TD = 2.6, TOP = 5.8;
  const glass = latticeGlass();
  // forecourt and trees along the side street
  P(g, box(4.4, 0.06, 1.5), '#e4e1d8', 0.1, 0.18, 1.7);
  for (const [x, z] of [[2.5, -0.95], [2.55, 0.45], [2.15, 1.75]]) {
    P(g, cyl(0.04, 0.05, 0.55, 6), '#7a5a3c', x, 0.48, z);
    P(g, sph(0.32, 12, 8), '#4f8f3a', x, 0.9, z, { s: [1, 0.85, 1] });
  }
  // the tower: a mosaic of blue glass over a recessed glass lobby
  P(g, box(TW, TOP - 1.4, TD), soft({ map: mosaicTex(), roughness: 0.3, metalness: 0.25 }), TX, (TOP + 1.4) / 2, TZ);
  P(g, box(TW + 0.08, 0.08, TD + 0.08), WHITE, TX, 1.42, TZ);
  const lobby = glassMat('#3b5d78', '#2b465c', 2);
  P(g, box(2.05, 1.2, 2.45), lobby, 0.1, 0.8, -0.6);
  P(g, box(0.85, 1.2, 1.65), lobby, 1.575, 0.8, -1.0);
  // the open corner: white columns and a tree under the tower
  for (const z of [0.62, 0.0]) P(g, cyl(0.08, 0.08, 1.2, 12), WHITE, 1.92, 0.8, z);
  P(g, cyl(0.035, 0.04, 0.45, 6), '#7a5a3c', 1.55, 0.42, 0.25);
  P(g, sph(0.28, 12, 8), '#5a9a40', 1.55, 0.84, 0.25, { s: [1, 0.8, 1] });
  // roof: solar panels at the front, then the great sloping glass roof on its white lattice
  P(g, box(TW + 0.06, 0.08, TD + 0.06), '#aab3bc', TX, TOP + 0.04, TZ);
  for (const z of [0.24, 0.54]) for (const x of [-0.6, 0.1, 0.8, 1.5]) P(g, box(0.62, 0.04, 0.24), '#24406b', x, TOP + 0.12, z, { rx: -0.2 });
  const RH = 1.8, tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(1.85, 0); tri.lineTo(1.75, RH); tri.lineTo(0, 0);
  const L0 = TX - TW / 2 - 0.2, L = TW + 0.4, y0 = TOP + 0.08;
  P(g, new THREE.ExtrudeGeometry(tri, { depth: L, bevelEnabled: false }), glass, L0, y0, 0, { ry: Math.PI / 2, noShadow: true });
  for (let i = 0; i <= 7; i++) { const x = L0 + i * L / 7; rod(g, new V3(x, y0, 0), new V3(x, y0 + RH, -1.75), 0.03, WHITE); rod(g, new V3(x, y0, -1.85), new V3(x, y0 + RH, -1.75), 0.025, WHITE); }
  for (const [z, y] of [[0, 0], [-1.75, RH], [-0.875, RH / 2]]) rod(g, new V3(L0, y0 + y, z), new V3(L0 + L, y0 + y, z), 0.035, WHITE);
  // the lower glass wing on the left, under its own slanted glass roof
  P(g, box(1.65, 2.6, 2.2), glassMat('#b5d3e8', '#5f8db3', 9), -1.775, 1.5, -0.7);
  const ws = new THREE.Shape(); ws.moveTo(-2.6, 0); ws.lineTo(-0.95, 0); ws.lineTo(-0.95, 1.1); ws.lineTo(-2.6, 0);
  P(g, new THREE.ExtrudeGeometry(ws, { depth: 2.2, bevelEnabled: false }), glass, 0, 2.8, -1.8, { noShadow: true });
  for (let i = 0; i <= 3; i++) { const z = -1.8 + i * 2.2 / 3; rod(g, new V3(-2.6, 2.8, z), new V3(-0.95, 3.9, z), 0.025, WHITE); }
  rod(g, new V3(-0.95, 3.9, -1.8), new V3(-0.95, 3.9, 0.4), 0.03, WHITE);
  // a roof garden in front of the wing: timber deck and planted strips
  P(g, box(1.5, 0.62, 1.0), '#d8d2c4', -1.775, 0.51, 1.0);
  P(g, box(1.52, 0.3, 0.02), glassMat('#a8cbe0', '#5f87a6', 2), -1.775, 0.45, 1.505);
  P(g, box(1.46, 0.04, 0.96), '#9a7656', -1.775, 0.84, 1.0);
  for (const z of [0.68, 1.0, 1.32]) P(g, box(1.3, 0.09, 0.12), z === 1.0 ? '#b5d96a' : '#7cc04a', -1.775, 0.89, z);
  // the entrance: canopy, glass doors, the name over the door and high on the tower
  P(g, box(1.5, 0.06, 0.6), WHITE, 0.1, 1.24, 0.92);
  for (const x of [-0.55, 0.75]) P(g, cyl(0.03, 0.03, 1.0, 6), WHITE, x, 0.72, 1.17);
  P(g, box(0.56, 0.78, 0.03), '#1f3346', 0.1, 0.6, 0.64);
  P(g, box(0.02, 0.78, 0.035), '#c9d4de', 0.1, 0.6, 0.645);
  sign(g, LL('新加坡科技研究局', 'A*STAR'), 1.5, 0.17, 0.1, 1.36, 1.225, { bg: '#ffffff', fg: '#1d3f8f' });
  sign(g, 'A*STAR', 1.3, 0.36, 1.35, TOP - 0.5, TZ + TD / 2 + 0.01, { bg: '#ffffff', fg: '#1d3f8f' });
  // the career's sign: a glowing code screen floating over the roof garden
  const scr = live(new THREE.Group()); scr.position.set(-1.775, 2.05, 1.1); g.add(scr);
  const code = canvasTex(192, 128, (x, w, h) => {
    x.fillStyle = '#14284d'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#7fe3ff'; x.font = `900 64px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('</>', w / 2, h * 0.42);
    x.fillStyle = 'rgba(127,227,255,.55)'; for (const [l, ww] of [[0, 70], [1, 110], [2, 54]]) x.fillRect(30 + l * 8, 88 + l * 11, ww, 5);
  });
  P(scr, box(0.92, 0.6, 0.05), soft({ map: code, emissive: '#ffffff', emissiveMap: code, emissiveIntensity: 0.55 }), 0, 0, 0);
  P(scr, box(0.98, 0.66, 0.03), c, 0, 0, -0.03);
  A.push(t => { scr.rotation.y = Math.sin(t * 0.7) * 0.5; scr.position.y = 2.05 + Math.sin(t * 1.8) * 0.07; });
  return g;
}

// water reclamation plant: treatment hall, membrane racks, a blue water tower with a bobbing drop
// the NEWater plant and visitor centre: a long white factory block with blue lettering, a wavy silver roof over the
// glass entrance hall, a long glass-railed ramp across a shallow reflecting pool, white storage tanks behind
export function newater(c, A) {
  const g = new THREE.Group(); plinth(g);
  const BLUE = '#2f6fb5', WHITE = '#f3f5f6';
  // reflecting pool with moving ripples
  const ripple = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#5fa9c4'; x.fillRect(0, 0, w, h);
    const r = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(7);
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.25})`; x.beginPath(); x.ellipse(r() * w, r() * h, 4 + r() * 9, 1 + r() * 2, 0, 0, 7); x.fill(); }
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(20,70,100,.18)'; x.beginPath(); x.ellipse(r() * w, r() * h, 6 + r() * 10, 2, 0, 0, 7); x.fill(); }
  }, true);
  ripple.repeat.set(3, 1.2);
  A.push(t => { ripple.offset.set(t * 0.03, Math.sin(t * 0.4) * 0.05); });
  P(g, box(4.7, 0.16, 1.85), '#dfe3e4', 0, 0.2, 1.15);
  P(g, box(4.5, 0.04, 1.65), soft({ map: ripple, roughness: 0.08, metalness: 0.25 }), 0, 0.29, 1.15);
  // the factory block: pale panels, a dark window band, the name in blue
  const panels = canvasTex(256, 96, (x, w, h) => {
    x.fillStyle = WHITE; x.fillRect(0, 0, w, h);
    x.fillStyle = '#d6dcdf'; for (let i = 1; i < 16; i++) x.fillRect(i * 16, 0, 1, h); x.fillRect(0, h * 0.5, w, 1);
    x.fillStyle = '#3d5965'; x.fillRect(0, h * 0.08, w, h * 0.12);
    x.fillStyle = 'rgba(150,200,220,.4)'; for (let i = 0; i < 16; i++) x.fillRect(i * 16 + 3, h * 0.09, 6, h * 0.1);
  });
  P(g, box(3.0, 1.4, 1.4), soft({ map: panels, roughness: 0.7 }), -0.9, 0.9, -1.15);
  P(g, box(3.06, 0.08, 1.46), '#cfd6da', -0.9, 1.62, -1.15);
  sign(g, LL('新生水厂', 'NEWater Plant'), 1.3, 0.3, -0.2, 1.15, -0.445, { bg: WHITE, fg: BLUE });
  // wavy roof: a silver sheet that rises and dips like flowing water, held on slim white posts
  const wave = x => 1.86 + 0.13 * Math.sin(x * 2.4 + 0.6) + 0.05 * Math.sin(x * 5.1);
  const sh = new THREE.Shape(), X0 = -2.55, X1 = 0.75, N = 28;
  for (let i = 0; i <= N; i++) { const x = X0 + (X1 - X0) * i / N; i ? sh.lineTo(x, wave(x)) : sh.moveTo(x, wave(x)); }
  for (let i = N; i >= 0; i--) { const x = X0 + (X1 - X0) * i / N; sh.lineTo(x, wave(x) - 0.07); }
  const roof = new THREE.ExtrudeGeometry(sh, { depth: 2.35, bevelEnabled: false, curveSegments: 1 });
  P(g, roof, soft({ color: '#d7dde1', roughness: 0.3, metalness: 0.55 }), 0, 0, -2.0);
  P(g, roof, '#c9a27a', 0, -0.035, -2.0, { s: [1, 1, 1] });
  for (const x of [-2.35, -1.35, -0.35, 0.55]) P(g, cyl(0.03, 0.03, wave(x) - 0.25, 6), '#ffffff', x, 0.2 + (wave(x) - 0.25) / 2, 0.28);
  // glass entrance hall under the roof's front edge
  P(g, box(1.3, 1.15, 0.62), glassMat('#8cc4d4', '#4f8ea3', 5), -1.65, 0.85, -0.15);
  P(g, box(1.36, 0.06, 0.68), '#e9eef0', -1.65, 1.45, -0.15);
  // the long ramp: up from the front-right, across the pool, to a landing at the hall
  const rampTo = (x0, y0, x1, y1, z) => {
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    P(g, box(L, 0.05, 0.56), '#e8e4da', cx, cy, z, { rz: a });
    P(g, box(L, 0.12, 0.04), WHITE, cx, cy - 0.07, z + 0.29, { rz: a });
    for (const dz of [-0.27, 0.27]) P(g, box(L, 0.24, 0.02), soft({ color: '#cfeaf3', roughness: 0.1, transparent: true, opacity: 0.45 }), cx, cy + 0.15, z + dz, { rz: a, noShadow: true });
    for (const dz of [-0.27, 0.27]) P(g, box(L, 0.025, 0.035), '#c7cdd1', cx, cy + 0.28, z + dz, { rz: a });
  };
  rampTo(2.25, 0.32, -0.15, 0.68, 1.12);
  P(g, box(1.8, 0.05, 0.56), '#e8e4da', -1.05, 0.68, 1.12);
  P(g, box(0.56, 0.05, 0.9), '#e8e4da', -1.65, 0.68, 0.58);
  for (const [x, z] of [[1.3, 1.12], [0.3, 1.12], [-0.9, 1.12], [-1.65, 0.5]]) P(g, cyl(0.04, 0.04, 0.45, 6), WHITE, x, 0.45, z);
  // storage tanks: white, a blue band, a domed top and a ladder
  const tank = (x, z, r, h, label) => {
    P(g, cyl(r, r, h, 24), '#f6f7f8', x, 0.2 + h / 2, z);
    P(g, cyl(r + 0.01, r + 0.01, 0.12, 24), BLUE, x, 0.2 + h * 0.72, z);
    P(g, new THREE.SphereGeometry(r, 24, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#e9edef', x, 0.2 + h, z, { s: [1, 0.25, 1] });
    for (let k = 0; k < 6; k++) P(g, box(0.12, 0.02, 0.02), '#9aa5af', x + r + 0.03, 0.35 + k * h / 6.5, z);
    if (label) sign(g, label, r * 1.1, 0.22, x, 0.2 + h * 0.48, z + r + 0.005, { bg: '#f6f7f8', fg: BLUE });
  };
  tank(1.6, -1.6, 0.7, 1.7, LL('新生水', 'NEWater'));
  tank(1.85, -0.3, 0.48, 1.2);
  rod(g, new V3(0.6, 0.55, -1.25), new V3(1.0, 0.55, -1.45), 0.06, BLUE);
  rod(g, new V3(1.6, 0.4, -0.95), new V3(1.75, 0.4, -0.7), 0.05, BLUE);
  // the floating water drop over the hall
  const drop = live(new THREE.Group()); drop.position.set(-0.9, 3.0, -1.15); g.add(drop);
  const dm = soft({ color: '#5ec8ef', emissive: '#2a8fc0', emissiveIntensity: 0.35, roughness: 0.25 });
  P(drop, sph(0.3, 16, 12), dm, 0, 0, 0);
  P(drop, new THREE.ConeGeometry(0.26, 0.4, 16), dm, 0, 0.32, 0);
  A.push(t => { drop.position.y = 3.0 + Math.sin(t * 2) * 0.15; drop.rotation.y = t * 0.8; });
  return g;
}

// Raffles Place: a lawn square with the cream gabled entrance to the underground station, ringed by towers in
// several styles (twin octagons with stepped crowns, a slender triangular prism, a granite-framed slab with a
// slanted crown, a stout grid block); the bank branch sits in the podium on the square
export function raffles(c, A) {
  const g = new THREE.Group(); plinth(g);
  const CREAM = '#f3ead6', STONE = '#e4ddcc';
  // the square: lawn, stone walks, planters, a few trees
  P(g, box(4.4, 0.08, 2.9), STONE, 0, 0.2, 0.75);
  P(g, box(1.7, 0.1, 1.15), '#6fae4a', -1.15, 0.22, 0.95);
  P(g, box(1.7, 0.1, 1.15), '#6fae4a', 1.15, 0.22, 0.95);
  for (const sx of [-1, 1]) for (const [dx, dz] of [[0, 0.6], [0, -0.6]]) P(g, box(1.74, 0.16, 0.05), '#cfc6b2', sx * 1.15 + dx, 0.25, 0.95 + dz);
  for (const [x, z] of [[-1.7, 1.25], [1.7, 1.25], [-0.75, 0.55]]) {
    P(g, cyl(0.04, 0.05, 0.6, 6), '#7a5a3c', x, 0.52, z);
    P(g, sph(0.32, 12, 8), '#4f8f3a', x, 0.95, z, { s: [1, 0.8, 1] });
  }
  // the station entrance: cream pavilion, white columns, a decorated gable with a finial
  const st = new THREE.Group(); st.position.set(0, 0.24, 1.55); g.add(st);
  P(st, box(1.1, 0.7, 0.62), CREAM, 0, 0.35, -0.08);
  P(st, box(0.5, 0.5, 0.02), '#3b3f48', 0, 0.27, 0.24);
  for (const x of [-0.5, -0.28, 0.28, 0.5]) P(st, cyl(0.035, 0.04, 0.72, 8), '#ffffff', x, 0.36, 0.26);
  P(st, box(1.22, 0.08, 0.72), '#ffffff', 0, 0.76, -0.04);
  const gab = new THREE.Shape(); gab.moveTo(-0.62, 0); gab.lineTo(0.62, 0); gab.lineTo(0, 0.42); gab.lineTo(-0.62, 0);
  P(st, new THREE.ExtrudeGeometry(gab, { depth: 0.7, bevelEnabled: false }), CREAM, 0, 0.8, -0.38);
  P(st, new THREE.ExtrudeGeometry(gab, { depth: 0.02, bevelEnabled: false }), '#ffffff', 0, 0.83, 0.33, { s: [0.8, 0.75, 1] });
  P(st, cyl(0.06, 0.06, 0.04, 12), '#c9a54a', 0, 1.0, 0.35, { rx: Math.PI / 2 });
  P(st, new THREE.ConeGeometry(0.05, 0.3, 6), '#ffffff', 0, 1.36, -0.03);
  for (const x of [-0.6, 0.6]) P(st, new THREE.ConeGeometry(0.035, 0.18, 6), '#ffffff', x, 0.9, 0.3);
  sign(st, LL('地铁站', 'MRT'), 0.42, 0.11, 0, 0.6, 0.255, { bg: '#ffffff', fg: '#c0392b' });
  // a bronze sculpture on the lawn
  P(g, cyl(0.12, 0.14, 0.2, 10), '#9a9a92', 1.05, 0.35, 0.6);
  P(g, new THREE.TorusGeometry(0.2, 0.05, 6, 16, Math.PI * 1.5), '#8a6a3a', 1.05, 0.62, 0.6, { ry: 0.6 });
  // twin octagonal towers with stepped crowns
  const oct = (x, z, r, h, k) => {
    P(g, new THREE.CylinderGeometry(r, r, h, 8), glassMat('#c9cfd6', '#7d8794', Math.round(h * 4)), x, 0.2 + h / 2, z, { ry: Math.PI / 8 });
    for (let i = 0; i < 3; i++) P(g, new THREE.CylinderGeometry(r * (0.9 - i * 0.17), r * (0.92 - i * 0.17), 0.22, 8), i % 2 ? '#d9dee4' : '#aeb7c1', x, 0.2 + h + 0.11 + i * 0.22, z, { ry: Math.PI / 8 + i * Math.PI / 8 });
    if (k) P(g, cyl(0.02, 0.02, 0.6, 6), '#b8c2cc', x, 0.2 + h + 0.95, z);
  };
  oct(-1.75, -1.55, 0.62, 7.4, 1);
  oct(-2.35, -0.2, 0.46, 5.2, 0);
  // slender triangular prism with a sliced top
  P(g, new THREE.CylinderGeometry(0.85, 0.85, 8.6, 3), glassMat('#6f8796', '#33495a', 34), 0.15, 4.5, -2.15, { ry: Math.PI });
  P(g, new THREE.CylinderGeometry(0.55, 0.85, 0.6, 3), '#5b7180', 0.15, 9.1, -2.15, { ry: Math.PI });
  // granite-framed slab, blue glass, slanted crown
  P(g, box(1.15, 9.4, 1.0), '#b9b2a6', 1.75, 4.9, -1.25);
  P(g, box(0.95, 9.0, 1.04), glassMat('#9cc0d8', '#4f6f8a', 36), 1.75, 4.9, -1.25);
  const wedge = new THREE.Shape(); wedge.moveTo(-0.58, 0); wedge.lineTo(0.58, 0); wedge.lineTo(0.58, 0.9); wedge.lineTo(-0.58, 0);
  P(g, new THREE.ExtrudeGeometry(wedge, { depth: 1.0, bevelEnabled: false }), '#c9c2b6', 1.75, 9.6, -1.75);
  // stout grid block on the east side
  const grid = canvasTex(64, 128, (x, w, h) => { x.fillStyle = '#e8e0cf'; x.fillRect(0, 0, w, h); x.fillStyle = '#3b4652'; for (let r = 0; r < 12; r++) for (let q = 0; q < 5; q++) x.fillRect(4 + q * 12, 4 + r * 10, 8, 6); });
  P(g, box(0.9, 3.3, 1.3), soft({ map: grid, roughness: 0.8 }), 2.45, 1.85, 0.25);
  // the bank branch in the podium facing the square
  P(g, box(2.2, 1.2, 0.8), '#efe8da', -0.2, 0.8, -0.85);
  P(g, box(2.3, 0.1, 0.9), '#ffffff', -0.2, 1.45, -0.85);
  P(g, box(1.9, 0.75, 0.04), glassMat('#a8cbe0', '#5f87a6', 3), -0.2, 0.62, -0.44);
  P(g, box(0.5, 0.62, 0.05), '#2b3a55', -0.2, 0.55, -0.42);
  sign(g, LL('莱佛士坊分行', 'Raffles Place Branch'), 1.7, 0.26, -0.2, 1.17, -0.43, { bg: '#2b3a55', fg: '#ffd27a' });
  // the career's gold coin turns above the square
  const coin = live(new THREE.Group()); coin.position.set(0, 3.3, 0.4); g.add(coin);
  const gold = soft({ color: '#ffcf3f', emissive: '#7a5200', emissiveIntensity: 0.35 });
  P(coin, cyl(0.55, 0.55, 0.16, 32), gold, 0, 0, 0, { rx: Math.PI / 2 });
  P(coin, cyl(0.41, 0.41, 0.2, 32), '#f2b51f', 0, 0, 0, { rx: Math.PI / 2 });
  for (const z of [0.11, -0.11]) {
    P(coin, box(0.28, 0.05, 0.04), '#fff2b8', 0, 0.09, z);
    P(coin, box(0.05, 0.36, 0.04), '#fff2b8', 0, 0, z);
    P(coin, box(0.28, 0.05, 0.04), '#fff2b8', 0, -0.09, z);
  }
  A.push(t => { coin.rotation.y = t * 1.2; });
  return g;
}

// ---------- the Supertree grove (behind Marina Bay Sands) ----------
// the steel skin's outline (radius, height): a flared foot, a slim planted trunk, then a trumpet-shaped canopy
const ST_LINE = [[1.02, 0.3], [0.8, 0.85], [0.64, 1.8], [0.57, 3.4], [0.56, 5.4], [0.6, 6.45], [0.84, 7.35], [1.45, 8.2], [2.35, 8.85], [3.3, 9.28]];
export const ST_RIM = 3.3, ST_TOP = 9.28;
const ST_NECK = 6.45;   // where the trunk opens out into the canopy
let stLine = null;
function stProfile() {
  if (stLine) return stLine;
  const pts = new THREE.SplineCurve(ST_LINE.map(([r, y]) => new THREE.Vector2(r, y))).getSpacedPoints(120);
  // a member that crosses the meridians at a fixed angle winds fast round the slim trunk and slowly over the wide canopy
  const tw = [0];
  for (let i = 1; i < pts.length; i++) tw.push(tw[i - 1] + Math.tan(0.5) * pts[i].distanceTo(pts[i - 1]) / ((pts[i].x + pts[i - 1].x) / 2));
  return (stLine = { pts, tw });
}
// the vertical garden on the trunk: ferns, mosses and flowering bromeliads (tiles seamlessly)
let stGardenTex = null;
export function supertreeGarden() {
  if (stGardenTex) return stGardenTex;
  const t = canvasTex(256, 256, (x, w, h) => {
    let s = 11;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const wrap = (px, py, f) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) f(px + dx, py + dy); };
    x.fillStyle = '#2d5527'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const px = r() * w, py = r() * h, rr = 6 + r() * 12;
      wrap(px, py, (X, Y) => { x.fillStyle = 'rgba(12,32,14,.32)'; x.beginPath(); x.ellipse(X, Y, rr, rr * 0.7, 0, 0, Math.PI * 2); x.fill(); });
    }
    const greens = ['#24481f', '#33642a', '#3f7a32', '#4f8f3a', '#62a040', '#7cb54a', '#9cc957'];
    for (let i = 0; i < 260; i++) {
      const px = r() * w, py = r() * h, L = 7 + r() * 13, a0 = r() * Math.PI * 2, nl = 4 + Math.floor(r() * 4);
      const c = greens[Math.min(greens.length - 1, Math.floor((i / 260) * greens.length * 0.8 + r() * 2))];
      const leaves = Array.from({ length: nl }, (_, k) => [a0 + k * Math.PI * 2 / nl + (r() - 0.5) * 0.5, L * (0.7 + r() * 0.4)]);
      wrap(px, py, (X, Y) => {
        x.fillStyle = c;
        for (const [a, l] of leaves) {
          x.save(); x.translate(X, Y); x.rotate(a);
          x.beginPath(); x.ellipse(l / 2, 0, l / 2, l * 0.17, 0, 0, Math.PI * 2); x.fill();
          x.restore();
        }
      });
    }
    // bromeliads and orchids
    const blooms = ['#e2559a', '#f2c53d', '#d8433a', '#a25bc4', '#f08a2c', '#ff8fc0', '#f7f0e4'];
    for (let i = 0; i < 46; i++) {
      const px = r() * w, py = r() * h, R0 = 3 + r() * 4, np = 5 + Math.floor(r() * 3), a0 = r() * 6.3, c = blooms[Math.floor(r() * blooms.length)];
      wrap(px, py, (X, Y) => {
        x.fillStyle = c;
        for (let k = 0; k < np; k++) {
          x.save(); x.translate(X, Y); x.rotate(a0 + k * Math.PI * 2 / np);
          x.beginPath(); x.ellipse(R0 * 0.55, 0, R0 * 0.55, R0 * 0.24, 0, 0, Math.PI * 2); x.fill();
          x.restore();
        }
        x.fillStyle = 'rgba(255,248,210,.85)'; x.beginPath(); x.arc(X, Y, R0 * 0.22, 0, Math.PI * 2); x.fill();
      });
    }
  }, true);
  t.repeat.set(3, 5);
  return (stGardenTex = t);
}
// m: { frame, garden, base, soil, leaves[], flowers[], lights[] }: the big tree passes see-through materials so it can fade
export function supertree(m, o = {}) {
  const g = new THREE.Group(), lite = !!o.lite;
  const { pts, tw } = stProfile(), n = pts.length - 1;
  const at = (i, a, out = 0) => { const r = pts[i].x + out; return v(Math.cos(a) * r, pts[i].y, Math.sin(a) * r); };
  const from = y => pts.findIndex(p => p.y >= y);
  const run = (i0, step) => { const r = []; for (let i = i0; i < n; i += step) r.push(i); r.push(n); return r; };
  const tube = (list, r, seg, rad) => P(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list), seg, r, rad), m.frame);
  const ring = (i, r, seg) => P(g, new THREE.TorusGeometry(pts[i].x + 0.02, r, 5, seg), m.frame, 0, pts[i].y, 0, { rx: Math.PI / 2 });
  // a round planter at the foot, edged with shrubs
  P(g, cyl(1.42, 1.52, 0.5, 28), m.base, 0, 0.17, 0);
  P(g, cyl(1.32, 1.32, 0.04, 28), m.soil, 0, 0.43, 0);
  for (let k = 0; k < 11; k++) {
    const a = k * Math.PI * 2 / 11 + 0.2;
    P(g, lumpy(0.2, k, 0.25, 1), m.leaves[k % m.leaves.length], Math.cos(a) * 1.15, 0.52, Math.sin(a) * 1.15, { s: [1, 0.75, 1] });
  }
  // the planted trunk inside the steel skin, closed at the neck of the canopy
  const top = from(ST_NECK + 0.3);
  const line = pts.slice(0, top + 1).map(p => new THREE.Vector2(p.x * 0.9, p.y));
  line.push(new THREE.Vector2(0, pts[top].y - 0.12));
  P(g, new THREE.LatheGeometry(line, lite ? 20 : 32), m.garden);
  // ferns and bromeliads poking out between the steel
  const NC = lite ? 24 : 40, NF = lite ? 14 : 24;
  for (let k = 0; k < NC; k++) {
    const i = from(0.75 + 5.5 * (k + 0.5) / NC), a = k * 2.39996, r = pts[i].x * 0.96, s = 0.6 + ((k * 37) % 10) / 25;
    P(g, lumpy(0.2, k + 3, 0.3, 1), m.leaves[k % m.leaves.length], Math.cos(a) * r, pts[i].y, Math.sin(a) * r, { s: [s, s * 1.15, s * 0.6], ry: Math.PI / 2 - a });
  }
  for (let k = 0; k < NF; k++) {
    const i = from(0.9 + 5.3 * (k + 0.5) / NF), a = k * 2.39996 + 1.3, r = pts[i].x;
    P(g, ico(0.11, 0), m.flowers[k % m.flowers.length], Math.cos(a) * r, pts[i].y, Math.sin(a) * r, { s: [1.15, 1.15, 0.5], ry: Math.PI / 2 - a });
  }
  // the steel skin: two sets of members winding opposite ways, crossing in diamonds up the trunk and across the canopy
  const NM = lite ? 8 : 10, step = lite ? 3 : 2;
  for (const d of [1, -1]) for (let k = 0; k < NM; k++) {
    const a0 = (k + (d > 0 ? 0 : 0.5)) * Math.PI * 2 / NM;
    tube(run(0, step).map(i => at(i, a0 + d * tw[i], 0.02)), 0.04, lite ? 70 : 110, lite ? 4 : 5);
  }
  for (const y of [1.15, 2.05, 2.95, 3.85, 4.75, 5.65]) ring(from(y), 0.03, lite ? 24 : 36);
  // the canopy: curved ribs fanning out from the neck, rings between them and a heavy rim
  const neck = from(ST_NECK), NR = lite ? 16 : 24;
  for (let k = 0; k < NR; k++) {
    const a = (k + 0.5) * Math.PI * 2 / NR, list = run(neck, step).map(i => at(i, a, 0.03));
    list.push(at(n, a, 0.2).setY(ST_TOP + 0.04));
    tube(list, 0.05, lite ? 24 : 40, 4);
  }
  for (const r of [1.0, 1.7, 2.5]) ring(pts.findIndex((p, j) => j > neck && p.x >= r), 0.035, lite ? 32 : 48);
  P(g, new THREE.TorusGeometry(ST_RIM + 0.02, 0.085, 6, lite ? 48 : 64), m.frame, 0, ST_TOP, 0, { rx: Math.PI / 2 });
  // fairy lights round the rim and the middle of the canopy
  const NL = lite ? 16 : 24, mid = pts.findIndex((p, j) => j > neck && p.x >= 1.7);
  for (let k = 0; k < NL; k++) {
    const a = k / NL * Math.PI * 2;
    P(g, sph(0.09, 8, 6), m.lights[k % m.lights.length], Math.cos(a) * ST_RIM, ST_TOP + 0.1, Math.sin(a) * ST_RIM, { noShadow: true });
    if (k % 2 === 0) P(g, sph(0.06, 6, 5), m.lights[(k + 1) % m.lights.length], Math.cos(a + 0.13) * (pts[mid].x + 0.06), pts[mid].y + 0.05, Math.sin(a + 0.13) * (pts[mid].x + 0.06), { noShadow: true });
  }
  return g;
}

export function bench() {
  const b = new THREE.Group();
  P(b, box(1.3, 0.1, 0.42), '#a27a55', 0, 0.45, 0);
  P(b, box(1.3, 0.35, 0.08), '#a27a55', 0, 0.7, -0.2);
  for (const x of [-0.5, 0.5]) P(b, box(0.08, 0.45, 0.38), '#3f4a4d', x, 0.22, 0);
  return b;
}
const lampGlow = glowMat('#fff0c2', 0.7);
export function lamp() {
  const l = new THREE.Group();
  P(l, cyl(0.06, 0.09, 2.5, 8), '#3d4a4e', 0, 1.25, 0);
  P(l, box(0.08, 0.06, 0.6), '#3d4a4e', 0, 2.5, 0.26);
  P(l, box(0.26, 0.1, 0.36), '#3d4a4e', 0, 2.48, 0.55);
  P(l, box(0.2, 0.04, 0.3), lampGlow, 0, 2.42, 0.55, { noShadow: true });
  return l;
}

// ---------- landmarks ----------
// three hotel towers carrying a long ship-shaped sky garden; +z faces the bay
// ---------- Marina Bay Sands: three glass towers carrying a long sky garden ----------
// a slab W wide whose back/front faces follow zb(t)/zf(t) from the bottom (t = 0) to the top (t = 1)
function slab(W, H, zb, zf, N = 18) {
  const faces = [];
  const face = rows => {
    const pos = [], uv = [], idx = [];
    rows.forEach(([a, b, ua, ub, v]) => { pos.push(...a, ...b); uv.push(ua, v, ub, v); });
    for (let i = 0; i < rows.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    faces.push(g);
  };
  const w = W / 2, T = Array.from({ length: N + 1 }, (_, i) => i / N);
  face(T.map(t => [[-w, t * H, zf(t)], [w, t * H, zf(t)], 0, 1, t]));
  face(T.map(t => [[w, t * H, zb(t)], [-w, t * H, zb(t)], 0, 1, t]));
  face(T.map(t => [[-w, t * H, zb(t)], [-w, t * H, zf(t)], 0, 0.3, t]));
  face(T.map(t => [[w, t * H, zf(t)], [w, t * H, zb(t)], 0, 0.3, t]));
  face([[[-w, H, zf(1)], [w, H, zf(1)], 0, 1, 0], [[-w, H, zb(1)], [w, H, zb(1)], 0, 1, 0.05]]);
  return faces;
}
let mbsGlassMat = null;
function mbsGlass() {
  if (mbsGlassMat) return mbsGlassMat;
  const t = canvasTex(128, 512, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w * 0.6, h);
    gr.addColorStop(0, '#a9bfc9'); gr.addColorStop(0.35, '#86a0ae'); gr.addColorStop(0.7, '#6f8a99'); gr.addColorStop(1, '#5c7684');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const F = 55, Cn = 16;
    for (let f = 0; f < F; f++) for (let c = 0; c < Cn; c++) {
      const k = r();
      if (k < 0.25) { x.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.1})`; x.fillRect(c * w / Cn, f * h / F, w / Cn, h / F); }
      else if (k > 0.85) { x.fillStyle = `rgba(20,40,55,${0.06 + r() * 0.1})`; x.fillRect(c * w / Cn, f * h / F, w / Cn, h / F); }
    }
    // a soft band of sky reflected across the glass
    const sky = x.createLinearGradient(0, h * 0.15, w, h * 0.55);
    sky.addColorStop(0, 'rgba(230,240,245,0)'); sky.addColorStop(0.5, 'rgba(230,240,245,.28)'); sky.addColorStop(1, 'rgba(230,240,245,0)');
    x.fillStyle = sky; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(35,52,62,.42)';
    for (let f = 0; f <= F; f++) x.fillRect(0, f * h / F, w, 1.6);
    x.fillStyle = 'rgba(225,236,240,.32)';
    for (let c = 0; c <= Cn; c++) x.fillRect(c * w / Cn, 0, 1.2, h);
    x.fillStyle = 'rgba(30,42,52,.55)';
    for (const y of [0.3, 0.62]) x.fillRect(0, h * y, w, 5);
  });
  const rects = [];
  for (let f = 0; f < 55; f++) for (let c = 0; c < 16; c++) rects.push([c * 8 + 1, f * 512 / 55 + 1.2, 6, 512 / 55 - 2.6]);
  return (mbsGlassMat = nightWindows(soft({ map: t, roughness: 0.3, metalness: 0.12, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.2 }), 128, 512, rects, 0.9, 77));
}
export function mbs() {
  const g = new THREE.Group();
  const SP = 3.45, TW = 2.3, H = 7.6, glass = mbsGlass();
  // podium: the shops along the bay, with dark tent roofs held up by white masts
  P(g, box(12.6, 1.8, 2.7), '#e3e6e8', 0, -0.38, 2.05);   // deep enough to meet the curving ground at its ends
  P(g, box(12.5, 0.3, 0.06), soft({ color: '#7d97a3', roughness: 0.25, metalness: 0.15 }), 0, 0.2, 3.42);
  P(g, box(12.7, 0.08, 2.8), '#f3f4f2', 0, 0.55, 2.05);
  for (let i = 0; i < 10; i++) for (const z of [1.42, 2.68]) {
    const x = -5.65 + i * 1.255;
    if (Math.abs(x) < 1.0) continue;
    P(g, new THREE.ConeGeometry(0.88, 0.46 + (i % 2) * 0.14, 4), '#56636e', x, 0.82 + (i % 2) * 0.07, z, { ry: Math.PI / 4 });
  }
  for (const x of [-5.0, -2.5, 2.5, 5.0]) {
    P(g, cyl(0.028, 0.04, 1.4, 6), '#f5f5f2', x, 1.25, 2.4);
    for (const [dx, dz] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.6], [0.6, 0.6]]) rod(g, new V3(x, 1.9, 2.4), new V3(x + dx, 0.62, 2.4 + dz), 0.008, '#e8e8e4', 4);
  }
  // the curved glass vault over the main entrance
  P(g, new THREE.CylinderGeometry(0.75, 0.75, 2.2, 18, 1, true, 0, Math.PI), soft({ color: '#cfe0e6', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), 0, 0.58, 2.6, { rz: Math.PI / 2, ry: 0 });
  for (let i = 0; i < 7; i++) P(g, new THREE.TorusGeometry(0.76, 0.025, 4, 18, Math.PI), '#f4f4f0', -1.05 + i * 0.35, 0.58, 2.6, { ry: Math.PI / 2 });
  // three towers: a straight back leg and a front leg that curves out toward the bay at the bottom
  const front = t => -0.36 + 0.95 * Math.max(0, 1 - t / 0.78) ** 2;
  for (const x of [-SP, 0, SP]) {
    for (const geo of slab(TW, H + 0.5, () => -1.2, () => -0.36)) P(g, geo, glass, x, -0.5, 0);
    for (const geo of slab(TW, H + 0.5, front, t => front(t) + 0.78)) P(g, geo, glass, x, -0.5, 0);
    P(g, box(TW + 0.06, 0.12, 1.75), '#d9dde0', x, H + 0.02, -0.4);
  }
  // the hotel lobby door on the city side of the middle tower, under a white canopy
  P(g, box(1.2, 0.64, 0.05), '#2c4a5a', 0, 0.32, -1.23);
  P(g, box(1.9, 0.06, 0.8), '#f4f4f0', 0, 0.78, -1.6);
  for (const x of [-0.85, 0.85]) P(g, cyl(0.03, 0.03, 0.76, 6), '#f4f4f0', x, 0.38, -1.95);
  sign(g, LL('酒店大堂', 'Hotel Lobby'), 1.0, 0.24, 0, 0.94, -1.96, { ry: Math.PI, bg: '#3559b8', fg: '#ffffff' });
  // the SkyPark: a long, ship-like deck with a cantilever past the left tower
  const XL = -6.95, XR = 5.0, N = 48, top = [], bot = [];
  const under = x => x < -4.6 ? -0.06 - 0.66 * ((x - XL) / (-4.6 - XL)) ** 0.7
    : x > 4.4 ? -0.72 + 0.4 * ((x - 4.4) / (XR - 4.4)) : -0.72 - 0.08 * (1 - ((x + 0.1) / 4.5) ** 2);
  for (let i = 0; i <= N; i++) { const x = XL + (XR - XL) * i / N; top.push([x, x < -5.6 ? 0.05 * (-5.6 - x) : 0]); bot.push([x, under(x)]); }
  const hull = new THREE.Shape();
  hull.moveTo(...top[N]);
  for (let i = N - 1; i >= 0; i--) hull.lineTo(...top[i]);
  for (let i = 0; i <= N; i++) hull.lineTo(...bot[i]);
  const deck = new THREE.ExtrudeGeometry(hull, { depth: 1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 1 });
  deck.translate(0, 0, -0.5);
  const width = x => x < -4.3 ? 0.3 + 1.0 * Math.sqrt(Math.max(0, (x - XL) / (-4.3 - XL))) : x > 4.4 ? 1.3 - 0.5 * ((x - 4.4) / (XR - 4.4)) ** 2 : 1.3;
  const dp = deck.attributes.position;
  for (let i = 0; i < dp.count; i++) dp.setZ(i, dp.getZ(i) * width(Math.max(XL, Math.min(XR, dp.getX(i)))));
  deck.computeVertexNormals();
  const DY = H + 0.78, DZ = -0.4;
  P(g, deck, '#e9ecee', 0, DY, DZ);
  // a dark band of restaurant windows along both sides of the deck
  for (const sd of [-1, 1]) {
    const pts = top.filter((_, i) => i % 2 === 0).map(([x]) => new V3(x, DY - 0.16, DZ + sd * (width(x) / 2 + 0.03)));
    P(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.045, 4), '#4e5b66', 0, 0, 0);
  }
  // the garden on top: lawn, the long infinity pool, little palms and rooftop pavilions
  const lawn = new THREE.Shape();
  top.forEach(([x], i) => i ? lawn.lineTo(x, width(x) * 0.42) : lawn.moveTo(x, width(x) * 0.42));
  for (let i = N; i >= 0; i--) lawn.lineTo(top[i][0], -width(top[i][0]) * 0.42);
  P(g, new THREE.ExtrudeGeometry(lawn, { depth: 0.05, bevelEnabled: false }), '#6aa84f', 0, DY + 0.03, DZ, { rx: -Math.PI / 2 });
  P(g, box(3.6, 0.06, 0.34), soft({ color: '#44c2e6', emissive: '#1d86b0', emissiveIntensity: 0.45, roughness: 0.1 }), 2.2, DY + 0.07, DZ - 0.28);
  for (const [x, w] of [[-SP - 0.2, 0.9], [SP + 0.35, 0.8]]) P(g, box(w, 0.4, 0.62), '#f2f2ee', x, DY + 0.24, DZ + 0.15);
  for (let i = 0; i < 16; i++) {
    const x = -5.9 + i * 0.68 + (i % 3) * 0.08, z = DZ + (i % 2 ? 0.34 : -0.3) * Math.min(1, width(x) / 1.3);
    if (x > 0.2 && x < 4.2 && i % 2 === 0) continue;
    P(g, cyl(0.026, 0.038, 0.6, 5), '#8a7558', x, DY + 0.34, z);
    for (let k = 0; k < 6; k++) P(g, sph(0.17, 6, 3), k % 2 ? '#3f7f3a' : '#4f9440', x + Math.cos(k * 1.05) * 0.14, DY + 0.62, z + Math.sin(k * 1.05) * 0.14, { s: [1.3, 0.28, 0.45], ry: -k * 1.05, rz: -0.25 });
  }
  return g;
}

// half lion, half fish, spouting water into the bay (+z)
// a smooth tube swept along a curve, radius r(t) (t = 0 at the start)
function sweep(curve, r, radial = 18, segs = 56, vRep = 1) {
  const fr = curve.computeFrenetFrames(segs, false), pos = [], uv = [], idx = [], p = new V3(), n = new V3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, p);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2;
      n.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
      pos.push(p.x + n.x * r(t), p.y + n.y * r(t), p.z + n.z * r(t));
      uv.push(j / radial, t * vRep);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// overlapping fish scales, used for colour and as a bump map
let scaleTex = null;
function fishScales() {
  if (scaleTex) return scaleTex;
  scaleTex = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#d8d3c8'; x.fillRect(0, 0, w, h);
    const sw = w / 6, sh = h / 8;
    for (let row = -1; row <= 8; row++) for (let col = -1; col <= 6; col++) {
      const cx = col * sw + (row % 2 ? sw / 2 : 0) + sw / 2, cy = row * sh;
      const gr = x.createRadialGradient(cx, cy, 1, cx, cy, sw * 0.62);
      gr.addColorStop(0, '#fbf9f4'); gr.addColorStop(0.75, '#efebe2'); gr.addColorStop(1, '#bdb6a8');
      x.fillStyle = gr;
      x.beginPath(); x.arc(cx, cy, sw * 0.58, 0, Math.PI); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(120,110,95,.55)'; x.lineWidth = 1.4;
      x.beginPath(); x.arc(cx, cy, sw * 0.58, 0, Math.PI); x.stroke();
    }
  }, true);
  return scaleTex;
}
export function merlion(A) {
  const g = new THREE.Group();
  const W = '#f4f1ea', MANE = '#ebe6db', STONE = '#c4beb1';
  // pedestal carved with breaking waves
  P(g, cyl(1.0, 1.15, 1.0, 24), STONE, 0, 0.0, 0);
  P(g, cyl(1.04, 1.04, 0.08, 24), '#d6d0c3', 0, 0.5, 0);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2, r = 0.9 + (i % 2) * 0.06;
    P(g, sph(0.2, 12, 8), i % 2 ? '#e9e5db' : '#d9d3c6', Math.cos(a) * r, 0.52, Math.sin(a) * r, { s: [0.55, 0.32 + (i % 3) * 0.08, 1.6], ry: -a });
  }
  // the fish body: rises from the waves, curls back and lifts its tail
  const spine = new THREE.CatmullRomCurve3([
    v(0, 2.12, 0.02), v(0, 1.62, 0.14), v(0, 1.08, 0.1), v(0, 0.66, -0.16), v(0, 0.52, -0.62), v(0, 0.64, -1.04), v(0, 1.0, -1.28), v(0, 1.42, -1.32),
  ]);
  const RAD = [0.4, 0.5, 0.5, 0.45, 0.36, 0.26, 0.17, 0.09];
  const rad = t => { const f = t * (RAD.length - 1), i = Math.min(RAD.length - 2, Math.floor(f)); return RAD[i] + (RAD[i + 1] - RAD[i]) * (f - i); };
  const tex = fishScales();
  const body = soft({ color: '#ffffff', map: tex, bumpMap: tex, bumpScale: 1.6, roughness: 0.75 });
  tex.repeat.set(4, 1);
  P(g, sweep(spine, rad, 20, 64, 6), body, 0, 0, 0);
  // tail fin: two ribbed lobes fanning out at the tip
  const tip = spine.getPointAt(1);
  for (const sd of [-1, 1]) {
    P(g, sph(0.1, 12, 8), W, tip.x + sd * 0.16, tip.y + 0.2, tip.z - 0.02, { s: [1, 3.0, 0.45], rz: -sd * 0.62, rx: -0.25 });
    for (let k = 0; k < 3; k++) P(g, cyl(0.012, 0.012, 0.52, 4), MANE, tip.x + sd * (0.1 + k * 0.05), tip.y + 0.2, tip.z + 0.01, { rz: -sd * (0.4 + k * 0.2), rx: -0.25 });
  }
  // a low ridge of fins down the back
  for (let i = 0; i < 6; i++) {
    const t = 0.16 + i * 0.1, q = spine.getPointAt(t), tg = spine.getTangentAt(t);
    const back = new V3(0, -tg.z, tg.y).normalize().multiplyScalar(rad(t) * 0.92);
    P(g, new THREE.ConeGeometry(0.07, 0.2, 4), MANE, 0, q.y + back.y, q.z + back.z, { rx: Math.atan2(back.z, back.y), s: [0.35, 1, 1] });
  }
  // the lion head: a big, snarling face
  const HY = 2.44, HZ = 0.16;
  P(g, sph(0.46, 20, 16), W, 0, HY, HZ, { s: [1.05, 1, 0.95] });
  for (const sd of [-1, 1]) {
    P(g, sph(0.3, 16, 12), W, sd * 0.16, HY - 0.14, HZ + 0.36, { s: [1, 0.85, 0.95] });                     // cheeks
    P(g, sph(0.16, 12, 10), W, sd * 0.11, HY - 0.24, HZ + 0.55, { s: [1, 0.75, 0.8] });                     // lip pads
    P(g, sph(0.14, 12, 8), W, sd * 0.18, HY + 0.2, HZ + 0.42, { s: [1.5, 0.6, 0.85], rz: sd * 0.3 });      // heavy brow
    P(g, sph(0.065, 10, 8), '#4a3530', sd * 0.18, HY + 0.1, HZ + 0.49);                                     // eyes
    P(g, sph(0.1, 10, 8), MANE, sd * 0.32, HY + 0.44, HZ - 0.04, { s: [1, 1.25, 0.6], rz: sd * 0.3 });      // ears
  }
  P(g, sph(0.12, 12, 8), W, 0, HY + 0.1, HZ + 0.48, { s: [1, 1.6, 1], rx: 0.35 });                           // nose bridge
  P(g, sph(0.14, 12, 10), W, 0, HY - 0.04, HZ + 0.6, { s: [1.35, 0.85, 0.9] });                              // nose
  P(g, sph(0.2, 12, 10), '#6b4c45', 0, HY - 0.3, HZ + 0.5, { s: [1.1, 0.6, 0.6] });                          // open mouth
  P(g, sph(0.2, 12, 10), W, 0, HY - 0.45, HZ + 0.42, { s: [1.05, 0.45, 0.85] });                             // lower jaw
  // the mane: rings of pointed, flame-like locks framing the face, and more spilling down the back of the neck
  const lock = new THREE.ConeGeometry(1, 1, 8);
  [[0.5, 0.18, 16, -0.5], [0.62, 0.04, 18, -0.85], [0.72, -0.12, 20, -1.15], [0.62, -0.32, 18, -1.6]].forEach(([r, z, n, tilt], ring) => {
    for (let i = 0; i < n; i++) {
      const a = (i + ring * 0.5) / n * Math.PI * 2;
      P(g, lock, (ring + i) % 2 ? MANE : W, Math.cos(a) * r, HY + 0.02 + Math.sin(a) * r, HZ + z, { s: [0.13, 0.2, 0.06], rx: tilt - 0.35, rz: a - Math.PI / 2, order: 'ZXY' });
    }
  });
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.17, y = HY + 0.15 - row * 0.28, z = HZ - 0.44 - row * 0.04 + Math.abs(i - 2) * 0.05;
    P(g, lock, (row + i) % 2 ? MANE : W, x, y, z, { s: [0.11, 0.26, 0.05], rx: -2.7, rz: (i - 2) * 0.12, order: 'ZXY' });
  }
  // the water jet
  const curve = new THREE.QuadraticBezierCurve3(v(0, 2.14, 0.72), v(0, 3.15, 2.4), v(0, -0.35, 4.3));
  const jm = soft({ color: '#cdeef8', emissive: '#7fc9e6', emissiveIntensity: 0.45, transparent: true, opacity: 0.6, roughness: 0.2 });
  P(g, new THREE.TubeGeometry(curve, 24, 0.075, 6), jm, 0, 0, 0, { noShadow: true });
  const fx = live(new THREE.Group()); g.add(fx);
  const drops = Array.from({ length: 9 }, () => P(fx, sph(0.07, 6, 4), jm, 0, 0, 0, { noShadow: true }));
  const splash = P(fx, new THREE.TorusGeometry(0.35, 0.06, 6, 18), mat('#e8f7fc', { transparent: true, opacity: 0.8 }), 0, -0.3, 4.3, { rx: Math.PI / 2, noShadow: true });
  const pt = new V3();
  A.push(t => {
    drops.forEach((d, i) => { curve.getPoint((t * 0.7 + i / 9) % 1, pt); d.position.set((i % 3 - 1) * 0.06, pt.y, pt.z); });
    const k = (t * 1.4) % 1;
    splash.scale.setScalar(0.5 + k * 1.2);
    splash.material.opacity = 0.8 * (1 - k);
  });
  return g;
}

// ---------- the arts centre on the bay, after the real one ----------
// Two full, loaf-like domes (a superellipse in section: steep sides and a broad crown that leans a little to the outer
// end), each skinned in a diamond grid of pointed triangular aluminium sunshades over dark green glass: "the durians".
// Each stands on a ring of white V-shaped steel struts in front of a glass wall. Between them a low terracotta podium with
// a round drum and the gallery entrance under a blue-grey canopy; on the water's edge, the outdoor stage under white sails.
function durianDome(rx, rz, H, sp, lean) {
  const e = 2 / 2.6;
  const at = (t, f, o = new V3()) => {
    const r = Math.pow(Math.max(Math.cos(t), 0), e), y = Math.pow(Math.max(Math.sin(t), 0), e);
    return o.set(rx * r * Math.cos(f), H * y, rz * r * Math.sin(f));
  };
  // the glass shell under the shades
  const NT = 16, NF = 60, pos = [], idx = [], q = new V3();
  for (let i = 0; i <= NT; i++) for (let j = 0; j <= NF; j++) { at(i / NT * Math.PI / 2, j / NF * Math.PI * 2, q); pos.push(q.x, q.y, q.z); }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NF; j++) { const a = i * (NF + 1) + j, b = a + NF + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shell.setIndex(idx);
  // rows of shades evenly spaced up an average meridian, each row offset half a step from the last (a diamond grid)
  const ra = Math.sqrt((rx * rx + rz * rz) / 2), M = 240, arc = [0], ts = [0];
  let px = ra, py = 0;
  for (let k = 1; k <= M; k++) {
    const t = k / M * Math.PI / 2, x = ra * Math.pow(Math.cos(t), e), y = H * Math.pow(Math.sin(t), e);
    arc.push(arc[k - 1] + Math.hypot(x - px, y - py)); ts.push(t); px = x; py = y;
  }
  const tAt = s => { let k = 1; while (k < M && arc[k] < s) k++; const f = (s - arc[k - 1]) / (arc[k] - arc[k - 1]); return ts[k - 1] + f * (ts[k] - ts[k - 1]); };
  const sp_ = [], E = 1e-3, A = new V3(), B = new V3(), du = new V3(), df = new V3(), n = new V3(), c = new V3();
  const T = new V3(), L = new V3(), Rr = new V3(), X = new V3(), mid = new V3(), fc = new V3(), e1 = new V3(), e2 = new V3();
  const tri = (a, b, d) => {
    fc.copy(a).add(b).add(d).multiplyScalar(1 / 3).sub(mid);
    e1.subVectors(b, a); e2.subVectors(d, a);
    const flip = e1.cross(e2).dot(fc) < 0, [p1, p2] = flip ? [d, b] : [b, d];
    sp_.push(a.x, a.y, a.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
  };
  for (let row = 0; ; row++) {
    const s = sp * (0.95 + row);
    if (s > arc[M] - sp * 0.45) break;
    const t = tAt(s), rho = Math.pow(Math.cos(t), e);
    const cnt = Math.max(5, Math.round(2 * Math.PI * ra * rho / (sp * 1.04)));
    for (let j = 0; j < cnt; j++) {
      const f = (j + (row % 2) * 0.5) / cnt * Math.PI * 2;
      at(t, f, c);
      du.subVectors(at(t + E, f, A), at(t - E, f, B));
      df.subVectors(at(t, f + E, A), at(t, f - E, B));
      const wide = df.length() / (2 * E) * (Math.PI * 2 / cnt) * 0.47;
      n.crossVectors(du, df).normalize(); du.normalize(); df.normalize();
      const a = sp * 0.47, d = sp * 0.42;
      T.copy(c).addScaledVector(du, a);
      L.copy(c).addScaledVector(du, -a).addScaledVector(df, -wide);
      Rr.copy(c).addScaledVector(du, -a).addScaledVector(df, wide);
      // the tip stands out from the glass and tips down a little, so each shade is a hood: lit on top, shadowed below
      X.copy(c).addScaledVector(n, d).addScaledVector(du, -a * 0.5);
      mid.copy(T).add(L).add(Rr).multiplyScalar(1 / 3).addScaledVector(n, d * 0.3);
      tri(T, L, X); tri(T, X, Rr); tri(L, Rr, X);
    }
  }
  const shades = new THREE.BufferGeometry();
  shades.setAttribute('position', new THREE.Float32BufferAttribute(sp_, 3));
  // the crown leans toward the dome's outer end, like the real pair
  const shear = new THREE.Matrix4().makeShear(0, 0, lean / H, 0, 0, 0);
  for (const gg of [shell, shades]) { gg.applyMatrix4(shear); gg.computeVertexNormals(); }
  return { shell, shades };
}
// a white tensile roof: an arch across its width that rises toward the open (+z) side
function sailRoof(w, d, rise) {
  const geo = new THREE.PlaneGeometry(w, d, 10, 6);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (w / 2), z = p.getZ(i) / (d / 2);
    p.setY(i, rise * (1 - x * x) * (0.7 + 0.3 * z) + rise * 0.35 * z);
  }
  geo.computeVertexNormals();
  return geo;
}
export function esplanade(A, o = {}) {
  const g = new THREE.Group();
  const sp = o.lite ? 0.21 : 0.16;
  const SHELL = mat('#6a8a84', { roughness: 0.3, metalness: 0.1 }), SHADE = mat('#e6e5dc', { roughness: 0.45, metalness: 0.1 });
  const GLASS = mat('#86bcc6', { roughness: 0.2, metalness: 0.15 }), WHITE = '#f5f5f1', TERRA = '#c48e78', BAND = '#34404e', CANOPY = '#8fa1b5';
  // the paved plaza the whole complex stands on (it dips into the ground at the ends, where the planet curves away)
  P(g, cyl(1, 1, 0.5, 40), '#e3dccd', 0.2, -0.19, -0.1, { s: [4.1, 1, 2.5] });
  function durian(x, z, ry, rx, rz, H, lean) {
    const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = ry; g.add(d);
    const Y0 = 0.42, { shell, shades } = durianDome(rx, rz, H, sp, lean);
    P(d, shell, SHELL, 0, Y0, 0);
    P(d, shades, SHADE, 0, Y0, 0);
    // the glass wall, set back under the shell's rim, and the white zigzag of struts that carries it
    P(d, new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), GLASS, 0, (Y0 - 0.35) / 2, 0, { s: [rx * 0.88, Y0 + 0.35, rz * 0.88] });
    P(d, new THREE.TorusGeometry(1, 0.03, 5, 56), WHITE, 0, Y0, 0, { rx: Math.PI / 2, s: [rx * 1.01, rz * 1.01, 1] });
    const k = Math.round((rx + rz) * 4.4), on = (f, r, y) => v(Math.cos(f) * rx * r, y, Math.sin(f) * rz * r);
    for (let i = 0; i < k; i++) {
      const f0 = i / k * Math.PI * 2, f1 = (i + 0.5) / k * Math.PI * 2, f2 = (i + 1) / k * Math.PI * 2;
      rod(d, on(f0, 0.95, -0.3), on(f1, 1.0, Y0), 0.03, WHITE, 5);
      rod(d, on(f1, 1.0, Y0), on(f2, 0.95, -0.3), 0.03, WHITE, 5);
    }
  }
  durian(-1.9, -0.1, 0.08, 2.05, 1.45, 1.7, -0.32);   // the theatre: the bigger one
  durian(2.1, -0.35, -0.1, 1.75, 1.3, 1.5, 0.28);     // the concert hall
  // the podium between them: terracotta blocks with strip windows, a roof terrace, and a round drum
  P(g, box(1.0, 1.4, 1.8), TERRA, 0.25, 0.4, -0.75);
  for (const y of [0.55, 0.85]) P(g, box(1.02, 0.1, 1.82), BAND, 0.25, y, -0.75);
  P(g, cyl(0.42, 0.42, 1.2, 28), TERRA, 0.05, 0.3, 0.6);
  P(g, cyl(0.425, 0.425, 0.12, 28), BAND, 0.05, 0.62, 0.6);
  P(g, cyl(0.47, 0.47, 0.07, 28), CANOPY, 0.05, 0.93, 0.6);
  P(g, box(2.3, 1.0, 1.0), TERRA, 0.55, 0.2, 1.75);
  P(g, box(2.32, 0.1, 1.02), BAND, 0.55, 0.3, 1.75);
  P(g, box(2.4, 0.06, 1.1), '#e8dfd0', 0.55, 0.73, 1.75);
  [[-0.35, 1.45], [0.0, 2.0], [1.2, 1.4], [1.5, 2.0], [0.7, 1.55]].forEach(([x, z], i) => P(g, sph(0.13 + (i % 2) * 0.04, 8, 6), i % 2 ? '#5aa469' : '#6fb85a', x, 0.82, z, { s: [1, 0.75, 1] }));
  // the gallery entrance: a glass door under a blue-grey canopy, with a banner for the current show
  P(g, box(0.6, 0.48, 0.04), '#2b3446', 0.55, 0.2, 2.27);
  P(g, box(0.025, 0.46, 0.05), WHITE, 0.55, 0.2, 2.27);
  P(g, box(1.3, 0.04, 0.42), CANOPY, 0.55, 0.47, 2.44, { rx: -0.12 });
  sign(g, LL('艺术展览', 'Art Show'), 0.9, 0.18, 0.55, 0.6, 2.26, { bg: '#a04fc9', fg: '#ffffff' });
  // the outdoor stage on the waterfront: a round stage under two white sails, held up by leaning masts and cables
  const st = new THREE.Group(); st.position.set(2.85, 0, 2.55); st.rotation.y = -0.35; g.add(st);
  P(st, cyl(0.66, 0.7, 0.22, 28), '#efe9dc', 0, -0.02, 0);
  P(st, cyl(0.55, 0.55, 0.03, 28), '#b98a5e', 0, 0.1, 0);
  const SAIL = mat('#fbfbf8', { side: THREE.DoubleSide, roughness: 0.6 });
  P(st, sailRoof(1.5, 1.25, 0.34), SAIL, -0.1, 0.72, 0.0, { ry: 0.15 });
  P(st, sailRoof(1.0, 0.8, 0.24), SAIL, 0.62, 0.55, 0.3, { ry: -0.6 });
  const m1 = v(-0.55, 1.55, -0.5), m2 = v(0.85, 1.2, -0.1);
  rod(st, v(-0.75, 0, -0.8), m1, 0.035, WHITE, 6);
  rod(st, v(0.95, 0, -0.5), m2, 0.03, WHITE, 6);
  for (const [a, b] of [[m1, v(-0.1, 1.02, 0.05)], [m1, v(-0.8, 0.72, 0.6)], [m1, v(0.6, 0.72, -0.6)], [m2, v(0.6, 0.78, 0.35)], [m2, v(1.1, 0.55, 0.6)]]) rod(st, a, b, 0.01, '#9aa3ab', 3);
  return g;
}

// the giant observation wheel: wheel plane is y-z, axle along x
export function flyer(A) {
  const g = new THREE.Group();
  P(g, box(4.6, 1.0, 1.8), '#e9e4d8', 0, 0.3, 0);
  P(g, box(4.8, 0.14, 2.0), '#5aa469', 0, 0.86, 0);
  P(g, box(4.0, 0.5, 0.05), '#8fd3f5', 0, 0.45, 0.91);
  const hubY = 5.4;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(g, v(sx * 1.25, 0.8, sz * 1.5), v(sx * 0.42, hubY, 0), 0.12, '#e8ecef', 8);
  const wheel = live(new THREE.Group()); wheel.position.y = hubY; g.add(wheel);
  for (const x of [-0.3, 0.3]) P(wheel, new THREE.TorusGeometry(3.6, 0.07, 6, 72), '#f2f4f6', x, 0, 0, { ry: Math.PI / 2 });
  P(wheel, cyl(0.32, 0.32, 1.0, 14), '#c9d0d6', 0, 0, 0, { rz: Math.PI / 2 });
  const capM = soft({ color: '#d6eef6', emissive: '#7fc0d8', emissiveIntensity: 0.25, roughness: 0.2, metalness: 0.2 });
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, s = i % 2 ? 0.3 : -0.3;
    rod(wheel, v(s, 0, 0), v(s, Math.sin(a) * 3.6, Math.cos(a) * 3.6), 0.025, '#dfe4e8', 4);
    P(wheel, new THREE.CapsuleGeometry(0.22, 0.5, 4, 10), capM, 0, Math.sin(a) * 3.88, Math.cos(a) * 3.88, { rz: Math.PI / 2 });
  }
  A.push((t, dt) => { wheel.rotation.x += dt * 0.06; });
  return g;
}

// ---------- Jewel: a glass-and-steel doughnut over a terraced forest valley and the Rain Vortex ----------
// the glass skin's outline (radius, height): steep sides that roll over a wide crown and dip into the oculus
const JW_LINE = [[3.45, 0], [3.42, 0.42], [3.31, 0.9], [3.08, 1.38], [2.72, 1.8], [2.24, 2.14], [1.7, 2.36], [1.2, 2.45], [0.86, 2.41], [0.64, 2.29], [0.52, 2.12]];
export const JW_R = 3.45;
let jwLine = null;
function jwProfile() {
  if (jwLine) return jwLine;
  const pts = new THREE.SplineCurve(JW_LINE.map(([r, y]) => new THREE.Vector2(r, y))).getSpacedPoints(90);
  // outward normal of the skin at each sample, and how far a grid member has wound round by then:
  // crossing the meridians at a fixed angle makes the grid swirl faster as it closes in on the oculus
  const nor = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    return new THREE.Vector2(b.y - a.y, a.x - b.x).normalize();
  });
  const tw = [0];
  for (let i = 1; i < pts.length; i++) tw.push(tw[i - 1] + Math.tan(0.62) * pts[i].distanceTo(pts[i - 1]) / ((pts[i].x + pts[i - 1].x) / 2));
  return (jwLine = { pts, nor, tw });
}
// turn a mesh inside out so a ring wall faces the middle of the valley
function inward(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const swap = (a, i, j) => { const s = a.itemSize, r = a.array; for (let c = 0; c < s; c++) { const t = r[i * s + c]; r[i * s + c] = r[j * s + c]; r[j * s + c] = t; } };
  for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) swap(a, i + 1, i + 2);
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}
// stretch a cylinder's uv so a tiling texture keeps its size whatever the radius
export function uvTile(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}
let jwTex = null;
function jewelTextures() {
  if (jwTex) return jwTex;
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  // falling water: bright streaks on a pale veil, wrapping top to bottom
  const water = canvasTex(64, 256, (x, w, h) => {
    const r = seeded(5);
    x.fillStyle = 'rgba(200,236,252,.55)'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const px = r() * (w - 3), py = r() * h, L = 30 + r() * 80, wd = 1 + r() * 2.5;
      x.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`;
      for (const dy of [-h, 0]) x.fillRect(px, py + dy, wd, L);
    }
  }, true);
  water.repeat.set(5, 1);
  // the pool in the acrylic bowl: water spiralling down the drain
  const swirl = canvasTex(128, 128, (x, w, h) => {
    const gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, '#1f6fa8'); gr.addColorStop(0.6, '#4fb2de'); gr.addColorStop(1, '#a8e4f6');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; x.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      x.beginPath();
      for (let s = 0; s <= 36; s++) { const a = k * Math.PI / 3 + s * 0.13, rr = 6 + s * 1.6; const X = 64 + Math.cos(a) * rr, Y = 64 + Math.sin(a) * rr; s ? x.lineTo(X, Y) : x.moveTo(X, Y); }
      x.stroke();
    }
  });
  swirl.center.set(0.5, 0.5);
  // four floors of shops round the outside of the valley, lit warm behind the glass
  const shops = canvasTex(256, 128, (x, w, h) => {
    const r = seeded(9), fh = h / 4;
    const lit = ['#ffd89a', '#ffe7bf', '#ffc98a', '#fff1d8', '#ffdcae'], awn = ['#e07a5f', '#3d9a8b', '#7c6cc4', '#f2c230', '#4d8ff0', '#e85d75'];
    x.fillStyle = '#ece6d8'; x.fillRect(0, 0, w, h);
    for (let f = 0; f < 4; f++) {
      const y = f * fh;
      for (let i = 0; i < 8; i++) {
        const sx = i * 32;
        x.fillStyle = lit[Math.floor(r() * lit.length)]; x.fillRect(sx + 3, y + fh * 0.34, 26, fh * 0.5);
        x.fillStyle = 'rgba(120,90,60,.25)'; x.fillRect(sx + 6, y + fh * 0.55, 8, fh * 0.29);
        x.fillStyle = awn[Math.floor(r() * awn.length)]; x.fillRect(sx + 2, y + fh * 0.2, 28, fh * 0.13);
      }
      x.fillStyle = '#bfb6a4'; x.fillRect(0, y + fh - 4, w, 4);
    }
  }, true);
  // the planted cliffs of the valley reuse the Supertree garden, tiled by world size
  const wall = supertreeGarden().clone();
  wall.repeat.set(1, 1); wall.needsUpdate = true;
  return (jwTex = { water, swirl, shops, wall });
}
export function jewel(A, o = {}) {
  const g = new THREE.Group(), lite = !!o.lite;
  const { pts, nor, tw } = jwProfile(), n = pts.length - 1;
  const T = jewelTextures();
  const from = y => pts.findIndex(p => p.y >= y);
  const domeR = y => pts[from(y)].x;   // radius of the glass at height y on the rising side
  const at = (i, a, out) => { const r = pts[i].x + nor[i].x * out; return v(Math.cos(a) * r, pts[i].y + nor[i].y * out, Math.sin(a) * r); };
  const RS = lite ? 40 : 72;
  const flatRing = (r0, r1, y, c) => P(g, new THREE.RingGeometry(r0, r1, RS, 1), c, 0, y, 0, { rx: -Math.PI / 2 });

  // ground: a stone apron, the floor inside, and planters round the foot of the glass
  P(g, cyl(JW_R + 0.22, JW_R + 0.3, 0.16, RS), '#d9d4c6', 0, 0, 0);
  flatRing(0.9, JW_R, 0.09, '#e9e3d5');
  const LEAF = ['#3f7a32', '#4f8f3a', '#2f6a2c', '#6aa845', '#7cb54a'], BLOOM = ['#e2559a', '#f2c53d', '#d8433a', '#a25bc4', '#f08a2c'];
  const NP = lite ? 16 : 26;
  for (let k = 0; k < NP; k++) {
    const a = (k + 0.5) / NP * Math.PI * 2;
    if (Math.abs(Math.sin(a)) > 0.94) continue;   // keep the two doorways clear
    P(g, lumpy(0.2, k + 40, 0.25, 1), LEAF[k % LEAF.length], Math.cos(a) * (JW_R + 0.45), 0.14, Math.sin(a) * (JW_R + 0.45), { s: [1.2, 0.7, 1.2] });
  }

  // the Rain Vortex: a ring of water pouring from the oculus into a clear acrylic bowl
  const waterM = soft({ map: T.water, color: '#e8f8ff', emissive: '#8fd3f0', emissiveIntensity: 0.5, transparent: true, opacity: 0.9, depthWrite: false });
  const innerM = soft({ map: T.water, color: '#d4f0fb', emissive: '#6cc2e6', emissiveIntensity: 0.35, transparent: true, opacity: 0.55, depthWrite: false });
  const LIP = pts[n], TOPY = LIP.y - 0.03, BOTY = 0.3, H = TOPY - BOTY;
  P(g, new THREE.CylinderGeometry(LIP.x - 0.04, 0.34, H, 28, 1, true), waterM, 0, BOTY + H / 2, 0, { noShadow: true });
  P(g, new THREE.CylinderGeometry(LIP.x - 0.12, 0.26, H, 20, 1, true), innerM, 0, BOTY + H / 2, 0, { noShadow: true });
  P(g, new THREE.TorusGeometry(LIP.x - 0.03, 0.05, 6, 32), waterM, 0, TOPY + 0.02, 0, { rx: Math.PI / 2, noShadow: true });
  const bowlM = soft({ color: '#cfeef7', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
  P(g, new THREE.CylinderGeometry(0.9, 0.36, 0.3, 32, 1, true), bowlM, 0, 0.27, 0, { noShadow: true });
  P(g, new THREE.TorusGeometry(0.9, 0.035, 6, 40), '#f4f7f8', 0, 0.42, 0, { rx: Math.PI / 2 });
  P(g, new THREE.CircleGeometry(0.68, 32), soft({ map: T.swirl, emissive: '#3aa0d8', emissiveIntensity: 0.25, roughness: 0.2 }), 0, BOTY, 0, { rx: -Math.PI / 2, noShadow: true });
  const mistM = soft({ color: '#ffffff', emissive: '#e8f8ff', emissiveIntensity: 0.4, transparent: true, opacity: 0.35, depthWrite: false });
  for (let k = 0; k < 7; k++) { const a = k * 0.9; P(g, sph(0.17, 10, 8), mistM, Math.cos(a) * 0.42, 0.38 + (k % 3) * 0.05, Math.sin(a) * 0.42, { s: [1.3, 0.8, 1.3], noShadow: true }); }
  A.push(t => {
    T.water.offset.y = (t * 0.9) % 1;
    T.swirl.rotation = -t * 0.9;
    mistM.opacity = 0.3 + 0.08 * Math.sin(t * 1.7);
  });

  // the Forest Valley: planted terraces stepping up from the falls to the Canopy Park under the glass
  const TER = [[1.15, 0.3], [1.45, 0.56], [1.77, 0.83], [2.09, 1.1], [2.38, 1.37], [2.66, 1.62]];
  const wallM = soft({ map: T.wall });
  flatRing(0.9, 1.15, 0.12, '#e4ddcc');
  TER.forEach(([r, y], k) => {
    const r1 = k + 1 < TER.length ? TER[k + 1][0] : domeR(y) - 0.04, y0 = k ? TER[k - 1][1] : 0.12, h = y - y0;
    const wg = uvTile(new THREE.CylinderGeometry(r, r, h, RS, 1, true), 2 * Math.PI * r / 0.9, h / 0.9);
    P(g, inward(wg), wallM, 0, y0 + h / 2, 0);
    flatRing(r, r1, y, k === TER.length - 1 ? '#6aa845' : '#5d9b45');
  });
  // trees and shrubs on every terrace, a few taller ones, and flowers along the edges
  const bridgeZ = 0.95;
  let seed = 0;
  TER.slice(0, 5).forEach(([r, y], k) => {
    const rm = (r + TER[k + 1][0]) / 2, cnt = Math.round(2 * Math.PI * rm / (lite ? 0.55 : 0.4));
    for (let j = 0; j < cnt; j++) {
      const a = (j + (k % 2) * 0.5) / cnt * Math.PI * 2 + 0.07 * Math.sin(j * 2.3), rr = rm + 0.05 * Math.sin(j * 1.7 + k);
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr, s = 0.75 + ((j * 7 + k * 3) % 5) / 10;
      if (k >= 3 && Math.abs(z - bridgeZ) < 0.3) continue;
      P(g, lumpy(0.17, ++seed, 0.3, 1), LEAF[(j + k) % LEAF.length], x, y + 0.1 * s, z, { s: [s, s * 0.85, s] });
    }
  });
  const NT = lite ? 7 : 12;
  for (let k = 0; k < NT; k++) {
    const t = k % 3, [r, y] = TER[t], rm = r + 0.15, a = k * 2.39996 + 0.4, x = Math.cos(a) * rm, z = Math.sin(a) * rm, th = 0.45 + (k % 4) * 0.1;
    P(g, cyl(0.03, 0.045, th, 5), '#7a5a3c', x, y + th / 2, z);
    P(g, lumpy(0.26, k + 90, 0.28, 1), LEAF[(k + 2) % LEAF.length], x, y + th + 0.1, z, { s: [1, 0.8, 1] });
  }
  const NF = lite ? 18 : 32;
  for (let k = 0; k < NF; k++) {
    const t = k % 5, [r, y] = TER[t], a = k * 2.39996 + 1.1, rr = r + 0.04;
    P(g, ico(0.055, 0), BLOOM[k % BLOOM.length], Math.cos(a) * rr, y + 0.05, Math.sin(a) * rr, { noShadow: true });
  }
  // shops and their floor slabs round the outer ring, under the Canopy Park
  const SH = TER[TER.length - 1][1], SR = TER[TER.length - 1][0];
  P(g, uvTile(new THREE.CylinderGeometry(SR, SR, SH - 0.09, RS, 1, true), 9, 1), soft({ map: T.shops, emissive: '#ffffff', emissiveMap: T.shops, emissiveIntensity: 0.3 }), 0, 0.09 + (SH - 0.09) / 2, 0);
  for (const y of [0.49, 0.87, 1.25]) {
    const ro = domeR(y + 0.05) - 0.05;
    flatRing(SR, ro, y, '#e9e3d5');
    P(g, new THREE.CylinderGeometry(ro, ro, 0.05, RS, 1, true), '#d6cfbf', 0, y - 0.025, 0);
  }
  // the Canopy Bridge: a gentle arch across the valley, beside the falls
  const span = Math.sqrt(SR * SR - bridgeZ * bridgeZ) + 0.05, NB = 12;
  const by = x => SH + 0.03 + 0.17 * (1 - (x / span) ** 2);
  for (let i = 0; i < NB; i++) {
    const x0 = -span + i * 2 * span / NB, x1 = x0 + 2 * span / NB, m = (x0 + x1) / 2;
    const len = Math.hypot(x1 - x0, by(x1) - by(x0)), tilt = Math.atan2(by(x1) - by(x0), x1 - x0);
    P(g, box(len + 0.01, 0.05, 0.3), '#f3f1ec', m, by(m), bridgeZ, { rz: tilt });
    for (const dz of [-0.14, 0.14]) rod(g, v(x0, by(x0) + 0.16, bridgeZ + dz), v(x1, by(x1) + 0.16, bridgeZ + dz), 0.012, '#f3f1ec', 4);
  }

  // doorways front and back: a slim canopy over dark glass doors
  for (const s of [1, -1]) {
    P(g, box(1.1, 0.48, 0.05), '#2f5966', 0, 0.32, s * (JW_R + 0.02));
    P(g, box(1.3, 0.05, 0.5), '#f3f1ec', 0, 0.6, s * (JW_R + 0.15));
    for (const x of [-0.58, 0.58]) P(g, cyl(0.025, 0.025, 0.52, 6), '#f3f1ec', x, 0.33, s * (JW_R + 0.34));
  }

  // the steel grid: two sets of members swirling opposite ways into the oculus, crossing in diamonds,
  // tied by a few rings, with a heavy ring round the oculus and a shoe round the foot
  const frame = soft({ color: '#e4eaed', roughness: 0.45, metalness: 0.3 });
  const NM = lite ? 16 : 28, step = lite ? 3 : 2;
  const run = []; for (let i = 0; i < n; i += step) run.push(i); run.push(n);
  for (const d of [1, -1]) for (let k = 0; k < NM; k++) {
    const a0 = (k + (d > 0 ? 0 : 0.5)) * Math.PI * 2 / NM;
    P(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run.map(i => at(i, a0 + d * tw[i], 0.012))), lite ? 30 : 44, 0.018, 3), frame);
  }
  const crest = pts.reduce((b, p, i) => p.y > pts[b].y ? i : b, 0);
  for (const i of [from(0.55), from(1.25), from(1.85), crest]) {
    const c = at(i, 0, 0.012);
    P(g, new THREE.TorusGeometry(c.x, 0.016, 4, RS), frame, 0, c.y, 0, { rx: Math.PI / 2 });
  }
  P(g, new THREE.TorusGeometry(LIP.x + 0.02, 0.06, 8, 40), frame, 0, LIP.y + 0.02, 0, { rx: Math.PI / 2 });
  P(g, new THREE.TorusGeometry(JW_R + 0.02, 0.045, 6, RS), frame, 0, 0.06, 0, { rx: Math.PI / 2 });
  // the glass itself, drawn last so the falls and the forest show through it
  const glass = soft({ color: '#9fcfe2', emissive: '#d8f0f8', emissiveIntensity: 0.06, transparent: true, opacity: 0.26, roughness: 0.06, metalness: 0.4, side: THREE.DoubleSide, depthWrite: false });
  P(g, new THREE.LatheGeometry(pts, RS), glass, 0, 0, 0, { noShadow: true });
  return g;
}

export function hill(grass = '#4c8a3b') {
  const g = new THREE.Group();
  P(g, new THREE.SphereGeometry(3.7, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), grass, 0, -0.35, 0, { s: [1, 0.62, 1] });
  P(g, box(0.34, 0.7, 0.34), '#bdb5a3', 0, 2.1, 0);
  P(g, cyl(0.03, 0.03, 0.9, 6), '#6b5a48', 0.3, 2.3, 0.1);
  sign(g, LL('163 米', '163 m'), 0.62, 0.3, 0.3, 2.6, 0.12, { bg: '#2f6b3a', fg: '#ffffff', double: true });
  return g;
}
export const hillHeight = rho => Math.max(0, 3.7 * 0.62 * Math.sqrt(Math.max(0, 1 - (rho / 3.7) ** 2)) - 0.35);

export function pagoda() {
  const g = new THREE.Group();
  P(g, cyl(1.05, 1.15, 0.4, 8), '#d8cfbd', 0, 0.05, 0);
  let y = 0.25;
  for (let i = 0; i < 7; i++) {
    const r = 0.62 - i * 0.055, h = 0.42 - i * 0.015;
    P(g, cyl(r, r, h, 8), '#f1e7d2', 0, y + h / 2, 0);
    P(g, cyl(r + 0.02, r + 0.02, 0.06, 8), '#a8432f', 0, y + 0.03, 0);
    P(g, new THREE.ConeGeometry(r + 0.32, 0.22, 8), '#2f6e5e', 0, y + h + 0.08, 0);
    y += h + 0.12;
  }
  P(g, new THREE.ConeGeometry(0.1, 0.55, 8), '#e2b84a', 0, y + 0.25, 0);
  return g;
}

// suspension walkway high in the rainforest, spanning local x
export function treetop() {
  const g = new THREE.Group();
  const wood = '#8a6a4a', steel = '#6f7a80';
  for (const sx of [-1, 1]) {
    const x = sx * 3.6;
    for (const [dx, dz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) P(g, cyl(0.05, 0.06, 3.0, 6), steel, x + dx, 1.5, dz);
    P(g, box(1.0, 0.1, 1.0), wood, x, 2.65, 0);
    for (const dz of [-0.35, 0.35]) P(g, cyl(0.04, 0.04, 1.2, 6), steel, x, 3.25, dz);
  }
  const deckY = x => 2.65 - 0.45 * (1 - (x / 3.1) ** 2);
  for (let i = 0; i < 12; i++) {
    const x0 = -3.1 + i * 6.2 / 12, x1 = x0 + 6.2 / 12;
    rod(g, v(x0, deckY(x0), 0), v(x1, deckY(x1), 0), 0.24, wood, 4);
    for (const z of [-0.3, 0.3]) rod(g, v(x0, deckY(x0) + 0.45, z), v(x1, deckY(x1) + 0.45, z), 0.02, steel, 4);
  }
  for (const z of [-0.35, 0.35]) for (let i = 0; i < 8; i++) {
    const x0 = -3.6 + i * 0.9, x1 = x0 + 0.9, cy = x => 3.85 - 0.9 * (1 - (x / 3.6) ** 2);
    rod(g, v(x0, cy(x0), z), v(x1, cy(x1), z), 0.02, steel, 4);
  }
  return g;
}

export function macaque() {
  const g = new THREE.Group();
  P(g, sph(0.2, 10, 8), '#8a6a4a', 0, 0.24, 0, { s: [1, 1.1, 1.2] });
  P(g, sph(0.13, 10, 8), '#8a6a4a', 0, 0.52, 0.14);
  P(g, sph(0.08, 8, 6), '#e3a99a', 0, 0.5, 0.23, { s: [1, 0.9, 0.6] });
  for (const s of [-1, 1]) P(g, sph(0.02, 6, 4), '#2a1e16', 0.035 * s, 0.53, 0.28);
  P(g, cyl(0.03, 0.015, 0.45, 5), '#7a5a3c', 0, 0.3, -0.34, { rx: -1.1 });
  return g;
}

// ---------- transport ----------
export function busStop(code) {
  const g = new THREE.Group();
  P(g, box(2.6, 0.1, 1.2), '#f4f4f2', 0, 2.08, 0, { rx: 0.06 });
  for (const x of [-1.15, 1.15]) P(g, cyl(0.05, 0.05, 2.05, 8), '#7c8b94', x, 1.02, -0.45);
  P(g, box(2.4, 1.3, 0.04), soft({ color: '#bfe1ee', transparent: true, opacity: 0.45, roughness: 0.1 }), 0, 1.2, -0.48, { noShadow: true });
  P(g, box(1.8, 0.08, 0.4), '#a7b3ba', 0, 0.48, -0.22);
  for (const x of [-0.75, 0.75]) P(g, box(0.06, 0.45, 0.32), '#7c8b94', x, 0.24, -0.22);
  P(g, box(0.7, 1.0, 0.06), '#33475b', -0.75, 1.25, -0.44);
  P(g, cyl(0.045, 0.045, 2.5, 8), '#7c8b94', 1.55, 1.25, 0.4);
  const t = canvasTex(128, 160, (x, w, h) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#1d1d1d'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6);
    x.fillStyle = '#1d1d1d';
    x.fillRect(30, 22, 68, 54); x.fillStyle = '#ffffff'; x.fillRect(38, 30, 52, 22);
    x.fillStyle = '#1d1d1d'; x.beginPath(); x.arc(44, 80, 8, 0, 7); x.arc(84, 80, 8, 0, 7); x.fill();
    fitText(x, code, 110, 34); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(code, 64, 125);
  });
  const sm = soft({ map: t, roughness: 0.7, side: THREE.DoubleSide });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.7), sm);
  s.position.set(1.55, 2.3, 0.45); s.castShadow = true; g.add(s);
  return g;
}

// a green double-decker, nose toward +z
export function bus() {
  const g = new THREE.Group();
  const body = '#4fa63a';
  P(g, box(1.15, 1.95, 4.2), body, 0, 1.25, 0);
  for (const y of [1.0, 1.9]) P(g, box(1.17, 0.42, 3.9), '#24333a', 0, y, -0.05);
  P(g, box(1.0, 0.75, 0.03), '#24333a', 0, 1.12, 2.105);
  P(g, box(1.0, 0.42, 0.03), '#24333a', 0, 1.9, 2.105);
  P(g, box(1.17, 0.08, 4.22), '#f3f3f0', 0, 2.25, 0);
  P(g, box(1.17, 0.2, 4.22), '#e9eef0', 0, 0.38, 0);
  sign(g, LL('环岛线', 'Ring Line'), 0.8, 0.18, 0, 2.15, 2.115, { bg: '#111', fg: '#ffb63c', glow: 0.6 });
  for (const s of [-1, 1]) {
    P(g, box(0.16, 0.1, 0.03), glowMat('#fff6d8', 0.9), 0.42 * s, 0.55, 2.11, { noShadow: true });
    for (const z of [-1.35, 1.35]) P(g, cyl(0.3, 0.3, 0.2, 14), '#222', 0.52 * s, 0.3, z, { rz: Math.PI / 2 });
  }
  return g;
}

export function bumboat() {
  const g = new THREE.Group();
  P(g, box(0.7, 0.3, 1.6), '#8a3b2a', 0, 0.05, 0);
  P(g, new THREE.ConeGeometry(0.35, 0.5, 4), '#8a3b2a', 0, 0.05, 1.05, { rx: Math.PI / 2, ry: Math.PI / 4, s: [1, 1, 0.6] });
  for (const x of [-0.3, 0.3]) for (const z of [-0.45, 0.45]) P(g, cyl(0.025, 0.025, 0.5, 5), '#5a3a2a', x, 0.42, z);
  P(g, box(0.74, 0.05, 1.15), '#d0573f', 0, 0.68, 0);
  P(g, sph(0.08, 8, 6), glowMat('#ff4a3a', 0.7), 0, 0.55, 0.62, { noShadow: true });
  return g;
}

export function officeTower(h, k) {
  const g = new THREE.Group();
  const looks = [['#9ec3dd', '#4d7ea3'], ['#bfd5d9', '#6e9197'], ['#c9d0e0', '#6f7ba0'], ['#a7cbc4', '#4f8a80']][k % 4];
  P(g, box(1.6, 0.6, 1.6), '#e2ddd2', 0, 0.0, 0);
  P(g, box(1.3, h, 1.3), glassMat(looks[0], looks[1], Math.round(h * 3.4)), 0, h / 2, 0);
  P(g, box(1.0, 0.4, 1.0), '#e8edf0', 0, h + 0.2, 0);
  if (k % 2) P(g, cyl(0.03, 0.03, 1.0, 6), '#b8c2cc', 0, h + 0.9, 0);
  return g;
}

// flat footbridge: deck spans local x (across the river)
export function footbridge(len, width) {
  const g = new THREE.Group();
  P(g, box(len, 0.16, width), '#ddd6c6', 0, 0.12, 0);
  for (const z of [-width / 2 + 0.06, width / 2 - 0.06]) {
    P(g, box(len, 0.06, 0.08), '#f4f4f0', 0, 0.62, z);
    for (let i = 0; i <= 6; i++) P(g, box(0.06, 0.46, 0.06), '#f4f4f0', -len / 2 + i * len / 6, 0.38, z);
  }
  return g;
}
