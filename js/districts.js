// Homes and streets: HDB estates, a condominium, a landed estate, Orchard Road and Chinatown.
// Every builder works in a local frame (y up, +z = front) and returns a THREE.Group. What the explorer should bump into is
// listed in userData.solid as [x, z, r] circles in that frame, and tall parts the camera should not go through in
// userData.tall as [x, z, r, h]; the world turns both into obstacles where it places the group.
import * as THREE from './three.js';
import { LL } from './i18n.js';
import { mat, soft } from './toon.js';
import { P, box, cyl, sph, rod, canvasTex, fitText, glassMat, glowMat, nightWindows } from './builds.js';

const V3 = THREE.Vector3;
const solid = (g, ...c) => { (g.userData.solid ||= []).push(...c); return g; };
const tall = (g, ...c) => { (g.userData.tall ||= []).push(...c); return g; };
const add = (g, m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };

// ---------- shared pieces ----------
// one texture with a row per label, so all the signs of a district draw together
export function labelAtlas(items) {
  const n = items.length, RH = 72, W = 360;
  const width = it => Math.min(W, Math.round(RH * (it.aspect || 3)));
  const tex = canvasTex(W, RH * n, x => items.forEach((it, i) => {
    const w = width(it), y = i * RH;
    x.fillStyle = it.bg || '#ffffff'; x.fillRect(0, y, w, RH);
    if (it.border) { x.strokeStyle = it.border; x.lineWidth = 5; x.strokeRect(4, y + 4, w - 8, RH - 8); }
    x.fillStyle = it.fg || '#1d3c44';
    fitText(x, it.text, w * 0.84, it.size || 44);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(it.text, w / 2, y + RH / 2 + 3);
  }));
  const m = soft({ map: tex, roughness: 0.7 });
  return {
    mat: m,
    mesh(i, w, h) {
      const used = width(items[i]) / W, e = 1.5 / (RH * n);
      const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * used, 1 - (i + 1) / n + e + uv.getY(k) * (1 / n - 2 * e));
      const me = new THREE.Mesh(geo, m);
      me.receiveShadow = true;
      return me;
    },
  };
}
// a sign on a post; the label faces +z
export function signPost(lbl, w = 1.1, h = 0.4, H = 1.9) {
  const g = new THREE.Group();
  P(g, cyl(0.04, 0.05, H, 8), '#46545a', 0, H / 2, 0);
  P(g, box(w + 0.08, h + 0.08, 0.04), '#46545a', 0, H - h / 2, -0.03);
  add(g, lbl, 0, H - h / 2, 0.0);
  const back = lbl.clone(); add(g, back, 0, H - h / 2, -0.06, Math.PI);
  return solid(g, [0, 0, 0.15]);
}
// a hipped roof: eaves w × d at y = 0 rising to a ridge along x; `flare` lifts the corners the way temple eaves turn up
export function hipRoof(w, d, h, flare = 0) {
  const hw = w / 2, hd = d / 2, rx = Math.max(0, hw - hd);
  const c0 = [-hw, flare, -hd], m0 = [0, 0, -hd], c1 = [hw, flare, -hd], m1 = [hw, 0, 0];
  const c2 = [hw, flare, hd], m2 = [0, 0, hd], c3 = [-hw, flare, hd], m3 = [-hw, 0, 0];
  const r0 = [-rx, h, 0], r1 = [rx, h, 0];
  const pos = [], A = new V3(), B = new V3(), C = new V3();
  const tri = (a, b, c, up) => {
    const n = B.fromArray(b).sub(A.fromArray(a)).cross(C.fromArray(c).sub(A));
    if (n.lengthSq() < 1e-12) return;
    if ((n.y > 0) !== up) [b, c] = [c, b];
    pos.push(...a, ...b, ...c);
  };
  [[c0, m0, r0], [m0, c1, r1], [m0, r1, r0], [c3, m2, r0], [m2, c2, r1], [m2, r1, r0], [c0, m3, r0], [m3, c3, r0], [c1, m1, r1], [m1, c2, r1]]
    .forEach(t => tri(...t, true));
  const ring = [c0, m0, c1, m1, c2, m2, c3, m3];
  ring.forEach((p, i) => tri([0, flare * 0.4, 0], p, ring[(i + 1) % 8], false));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// a pitched roof with its ridge along x, w long and d across the eaves
export function gableRoof(w, d, h) {
  const s = new THREE.Shape();
  s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w / 2);
  g.rotateY(Math.PI / 2);
  return g;
}
// a small family car, nose toward +z
export function car(color) {
  const g = new THREE.Group();
  P(g, box(0.78, 0.3, 1.7), color, 0, 0.33, 0);
  P(g, box(0.7, 0.3, 0.92), color, 0, 0.62, -0.12);
  P(g, box(0.72, 0.17, 0.94), '#2b3a44', 0, 0.65, -0.12);
  for (const s of [-1, 1]) {
    for (const z of [-0.55, 0.55]) P(g, cyl(0.16, 0.16, 0.12, 12), '#24282b', s * 0.36, 0.17, z, { rz: Math.PI / 2 });
    P(g, box(0.16, 0.08, 0.03), '#fff6d8', s * 0.27, 0.38, 0.86);
    P(g, box(0.16, 0.07, 0.03), '#d9342b', s * 0.27, 0.4, -0.86);
  }
  return g;
}

// ---------- HDB estates ----------
export const HDB_COLORS = [['#f1e3c8', '#e07a5f'], ['#dfeee6', '#3d9a8b'], ['#e7e3f3', '#7c6cc4'], ['#f6dfe0', '#d16a7c'], ['#e3eef6', '#3f7fb5']];
let hdbMat = null;
// every colour scheme side by side in one texture: all the blocks of an estate share one material
function hdbFacadeMat() {
  if (hdbMat) return hdbMat;
  const CW = 128, floors = 16;
  const t = canvasTex(CW * HDB_COLORS.length, 256, (x, w, h) => HDB_COLORS.forEach(([base, accent], i) => {
    x.save(); x.translate(i * CW, 0);
    x.fillStyle = base; x.fillRect(0, 0, CW, h);
    const fh = h / floors;
    for (let f = 0; f < floors; f++) {
      const y = f * fh;
      x.fillStyle = '#fbf8f1'; x.fillRect(0, y + fh * 0.72, CW, fh * 0.28);
      x.fillStyle = '#6f8592';
      for (const wx of [5, 20, 35, 81, 96, 111]) x.fillRect(wx, y + fh * 0.14, 12, fh * 0.5);
      x.fillStyle = 'rgba(255,255,255,.35)';
      for (const wx of [5, 20, 35, 81, 96, 111]) x.fillRect(wx + 1, y + fh * 0.16, 4, fh * 0.2);
      // laundry poles out of some windows
      x.fillStyle = 'rgba(80,80,80,.5)';
      if ((f * 7 + i) % 3 === 0) x.fillRect(18, y + fh * 0.62, 22, 1.5);
      if ((f * 5 + i) % 4 === 1) x.fillRect(92, y + fh * 0.62, 22, 1.5);
    }
    x.fillStyle = accent; x.fillRect(CW * 0.42, 0, CW * 0.16, h);
    x.fillRect(0, 0, CW, fh * 0.45);
    x.fillStyle = 'rgba(255,255,255,.5)';
    for (let f = 1; f < floors; f++) x.fillRect(CW * 0.45, f * fh + fh * 0.25, CW * 0.1, fh * 0.3);
    x.restore();
  }));
  const rects = [];
  HDB_COLORS.forEach((c, i) => { for (let f = 0; f < floors; f++) for (const wx of [5, 20, 35, 81, 96, 111]) rects.push([i * CW + wx, f * 16 + 16 * 0.14, 12, 16 * 0.5]); });
  return hdbMat = nightWindows(soft({ map: t, roughness: 0.85 }), CW * HDB_COLORS.length, 256, rects, 0.8, 41);
}
// a 16-storey slab over an open "void deck"; `lbl` is its block number (painted on the end wall)
export function hdbBlock(k, lbl) {
  const n = HDB_COLORS.length, [base, accent] = HDB_COLORS[k % n];
  const g = new THREE.Group();
  const W = 4.6, D = 1.6, H = 7.0, VD = 0.85;
  P(g, box(W + 0.1, 0.3, D + 0.2), '#d9d2c4', 0, -0.12, 0);
  for (const x of [-2.1, -1.05, 1.05, 2.1]) for (const z of [-0.6, 0.6]) P(g, box(0.18, VD, 0.18), '#ece6d8', x, VD / 2, z);
  P(g, box(1.1, VD, 0.9), accent, 0, VD / 2, 0);
  P(g, box(W, H, D), base, 0, VD + H / 2, 0);
  for (const s of [1, -1]) {
    const geo = new THREE.PlaneGeometry(W - 0.02, H), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (k % n + 0.004 + uv.getX(i) * 0.992) / n);
    const f = new THREE.Mesh(geo, hdbFacadeMat());
    f.position.set(0, VD + H / 2, s * (D / 2 + 0.012));
    if (s < 0) f.rotation.y = Math.PI;
    f.receiveShadow = true;
    g.add(f);
  }
  P(g, box(W + 0.12, 0.14, D + 0.12), '#ebe7de', 0, VD + H + 0.07, 0);
  P(g, box(0.9, 0.5, 0.7), '#d7d2c6', -1.3, VD + H + 0.39, 0);
  P(g, box(0.7, 0.62, 0.8), accent, 1.2, VD + H + 0.45, 0);
  if (lbl) add(g, lbl, W / 2 + 0.012, VD + H - 0.55, 0, Math.PI / 2);
  solid(g, [-1.6, 0, 0.95], [0, 0, 0.95], [1.6, 0, 0.95]);
  return tall(g, [0, 0, 2.5, VD + H + 0.8]);
}
// the fitness corner in the middle of an estate: a rubber mat with pull-up bars, a sit-up bench, a waist twister,
// an air walker and parallel bars
export function fitnessCorner(lbl) {
  const g = new THREE.Group();
  const Y = '#f2b632', B = '#3f7fb5', O = '#e8743b', STEEL = '#c9d1d6', DARK = '#46545a';
  P(g, box(4.4, 0.06, 3.0), '#4f9a6e', 0, 0.03, 0);
  for (const z of [-1.52, 1.52]) P(g, box(4.5, 0.09, 0.1), '#dcd3bf', 0, 0.045, z);
  for (const x of [-2.22, 2.22]) P(g, box(0.1, 0.09, 3.1), '#dcd3bf', x, 0.045, 0);
  // pull-up bars at three heights
  const px = [-1.95, -1.5, -1.05, -0.6], bh = [1.15, 1.4, 1.65];
  px.forEach((x, i) => { const h = Math.max(bh[i - 1] || 0, bh[i] || 0) + 0.05; P(g, cyl(0.045, 0.05, h, 8), Y, x, h / 2, -0.85); });
  bh.forEach((h, i) => P(g, cyl(0.028, 0.028, 0.46, 6), STEEL, (px[i] + px[i + 1]) / 2, h, -0.85, { rz: Math.PI / 2 }));
  // sit-up bench, head end raised
  P(g, box(0.42, 0.07, 1.25), B, 0.35, 0.42, -0.75, { rx: 0.28 });
  P(g, box(0.36, 0.56, 0.08), DARK, 0.35, 0.28, -1.25);
  P(g, box(0.36, 0.26, 0.08), DARK, 0.35, 0.13, -0.25);
  P(g, cyl(0.06, 0.06, 0.4, 8), O, 0.35, 0.3, -0.1, { rz: Math.PI / 2 });
  // waist twister: a turning disc with a handlebar in front
  P(g, cyl(0.3, 0.32, 0.08, 18), O, 1.3, 0.1, -0.75);
  P(g, cyl(0.045, 0.045, 1.05, 8), Y, 1.3, 0.55, -1.1);
  P(g, cyl(0.025, 0.025, 0.62, 6), STEEL, 1.3, 1.05, -1.1, { rz: Math.PI / 2 });
  // air walker: two swinging foot plates under an A-frame
  const aw = new THREE.Group(); aw.position.set(0.95, 0, 0.7); g.add(aw);
  const v = (x, y, z) => new V3(x, y, z);
  for (const x of [0, 1.0]) { rod(aw, v(x, 0, -0.38), v(x, 1.45, 0), 0.04, Y); rod(aw, v(x, 0, 0.38), v(x, 1.45, 0), 0.04, Y); }
  rod(aw, v(0, 1.45, 0), v(1.0, 1.45, 0), 0.04, Y);
  [[0.33, 0.12], [0.67, -0.12]].forEach(([x, z]) => {
    rod(aw, v(x, 1.45, 0), v(x, 0.32, z), 0.025, STEEL);
    P(aw, box(0.2, 0.04, 0.3), B, x, 0.3, z);
  });
  rod(aw, v(0.12, 1.1, 0.24), v(0.88, 1.1, 0.24), 0.025, STEEL);
  // parallel bars
  for (const z of [0.5, 1.0]) {
    P(g, cyl(0.03, 0.03, 1.2, 6), STEEL, -1.25, 0.95, z, { rz: Math.PI / 2 });
    for (const x of [-1.8, -0.7]) P(g, cyl(0.045, 0.05, 0.95, 8), B, x, 0.475, z);
  }
  if (lbl) {
    P(g, cyl(0.035, 0.04, 1.75, 8), DARK, 1.95, 0.875, 1.3);
    add(g, lbl, 1.95, 1.55, 1.33);
  }
  return solid(g, [-1.3, -0.85, 0.75], [0.35, -0.75, 0.55], [1.3, -0.85, 0.42], [1.45, 0.7, 0.6], [-1.25, 0.75, 0.6]);
}
export function playground() {
  const g = new THREE.Group();
  P(g, cyl(1.4, 1.4, 0.06, 28), '#e3714f', 0, 0.03, 0);
  P(g, box(0.6, 0.9, 0.6), '#f2c230', -0.4, 0.45, -0.2);
  P(g, box(0.5, 0.06, 1.3), '#4d8ff0', -0.4, 0.5, 0.65, { rx: 0.62 });
  P(g, new THREE.ConeGeometry(0.5, 0.5, 4), '#e85d75', -0.4, 1.15, -0.2, { ry: Math.PI / 4 });
  for (const x of [0.55, 1.05]) for (const z of [-0.35, 0.35]) P(g, cyl(0.04, 0.04, 1.1, 6), '#5cc46b', x, 0.55, z);
  P(g, cyl(0.04, 0.04, 0.6, 6), '#5cc46b', 0.8, 1.1, 0, { rz: Math.PI / 2 });
  return solid(g, [-0.4, 0.1, 0.65], [0.8, 0, 0.45]);
}

// ---------- the condominium: white towers with a teal glass spine and arched balconies, a red-brick base,
// round a pool; a guardhouse at the gate ----------
let condoMat = null;
function condoFacade() {
  if (condoMat) return condoMat;
  const t = canvasTex(256, 512, (x, w, h) => {
    const floors = 18, fh = h / floors;
    x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, w, h);
    for (let f = 0; f < floors; f++) {
      const y = f * fh;
      for (const cx of [30, 76, 180, 226]) {
        x.fillStyle = '#86a0aa';
        x.beginPath(); x.moveTo(cx - 13, y + fh - 4); x.lineTo(cx - 13, y + 15); x.arc(cx, y + 15, 13, Math.PI, 0); x.lineTo(cx + 13, y + fh - 4); x.closePath(); x.fill();
        x.fillStyle = 'rgba(205,232,240,.6)'; x.fillRect(cx - 9, y + 12, 7, fh - 18);
        x.fillStyle = '#ffffff'; x.fillRect(cx - 15, y + fh - 8, 30, 4);
      }
      x.fillStyle = '#e4e0d6'; x.fillRect(0, y + fh - 3, w, 3);
    }
    x.fillStyle = '#3f9e9a'; x.fillRect(104, 0, 48, h);
    x.fillStyle = 'rgba(255,255,255,.35)';
    for (let f = 0; f < floors; f++) x.fillRect(104, f * fh + fh - 3, 48, 2);
    x.fillRect(126, 0, 2, h);
    x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(110, 0, 7, h);
  });
  const rects = [], fh = 512 / 18;
  for (let f = 0; f < 18; f++) for (const cx of [30, 76, 180, 226]) rects.push([cx - 13, f * fh + 3, 26, fh - 8]);
  return condoMat = nightWindows(soft({ map: t, roughness: 0.55 }), 256, 512, rects, 0.8, 23);
}
export function condoTower() {
  const g = new THREE.Group(), W = 3.4, D = 1.5, H = 8.2, B = 0.8;
  P(g, box(W + 0.5, B, D + 0.5), '#a9533b', 0, B / 2 - 0.05, 0);
  for (let i = 1; i < 4; i++) P(g, box(W + 0.52, 0.025, D + 0.52), '#8e4532', 0, i * B / 4, 0);
  P(g, box(0.9, 0.62, 0.03), '#30454d', 0, 0.36, (D + 0.5) / 2 + 0.01);
  P(g, box(1.5, 0.07, 0.7), '#ffffff', 0, 0.78, (D + 0.5) / 2 + 0.33);
  P(g, box(W, H, D), '#f4f2ec', 0, B + H / 2, 0);
  for (const s of [1, -1]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.02, H), condoFacade());
    f.position.set(0, B + H / 2, s * (D / 2 + 0.012));
    if (s < 0) f.rotation.y = Math.PI;
    f.receiveShadow = true;
    g.add(f);
  }
  for (const s of [-1, 1]) P(g, box(0.03, H, 0.42), '#3f9e9a', s * (W / 2 + 0.012), B + H / 2, 0);
  // a white frame over the roof garden
  const top = B + H;
  P(g, box(W + 0.12, 0.12, D + 0.12), '#ffffff', 0, top + 0.06, 0);
  for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) for (const z of [-D / 2 + 0.08, D / 2 - 0.08]) P(g, box(0.1, 0.72, 0.1), '#ffffff', x, top + 0.46, z);
  for (const z of [-D / 2 + 0.08, D / 2 - 0.08]) P(g, box(W, 0.1, 0.1), '#ffffff', 0, top + 0.82, z);
  for (let i = 0; i < 7; i++) P(g, box(0.06, 0.06, D), '#ffffff', -W / 2 + 0.25 + i * (W - 0.5) / 6, top + 0.82, 0);
  P(g, box(1.0, 0.45, 0.8), '#dedbd2', 0.7, top + 0.34, 0);
  for (const x of [-1.1, -0.5]) P(g, sph(0.22, 8, 6), '#5a9a42', x, top + 0.25, 0.2);
  solid(g, [-1.3, 0, 1.05], [0, 0, 1.05], [1.3, 0, 1.05]);
  return tall(g, [0, 0, 2.1, top + 0.9]);
}
const poolWater = mat('#5ec8dc', { roughness: 0.15 });
export function poolDeck() {
  const g = new THREE.Group();
  P(g, box(5.0, 0.1, 3.0), '#eadfc8', 0, 0.0, 0);
  P(g, box(4.0, 0.06, 2.0), poolWater, 0, 0.06, 0);
  for (const z of [-1.04, 1.04]) P(g, box(4.16, 0.1, 0.1), '#ffffff', 0, 0.07, z);
  for (const x of [-2.04, 2.04]) P(g, box(0.1, 0.1, 2.18), '#ffffff', x, 0.07, 0);
  for (const z of [-0.5, 0, 0.5]) P(g, box(3.6, 0.01, 0.05), '#3aa3b8', 0, 0.095, z);
  for (const x of [-1.6, -0.8, 0, 0.8]) {
    P(g, box(0.38, 0.07, 0.8), '#ffffff', x, 0.2, 1.22 + 0.0);
    P(g, box(0.38, 0.32, 0.06), '#ffffff', x, 0.32, 1.42, { rx: -0.5 });
  }
  for (const [x, c] of [[1.75, '#e07a5f'], [-2.2, '#3f9e9a']]) {
    P(g, cyl(0.03, 0.03, 1.3, 6), '#ececec', x, 0.65, 1.25);
    P(g, new THREE.ConeGeometry(0.65, 0.3, 8), c, x, 1.35, 1.25);
  }
  return solid(g, [-1.3, 0, 1.02], [0, 0, 1.02], [1.3, 0, 1.02]);
}
export function clubhouse(lbl) {
  const g = new THREE.Group();
  P(g, box(2.4, 1.15, 1.6), mat('#b8dbe2', { roughness: 0.15, metalness: 0.1 }), 0, 0.6, 0);
  for (let i = 0; i <= 6; i++) P(g, box(0.05, 1.15, 1.62), '#f4f2ec', -1.2 + i * 0.4, 0.6, 0);
  P(g, box(2.9, 0.14, 2.0), '#f4f2ec', 0, 1.24, 0);
  P(g, box(2.4, 0.18, 0.04), '#3f9e9a', 0, 1.1, 0.82);
  // treadmills and a bike behind the glass
  for (const x of [-0.7, 0, 0.7]) { P(g, box(0.3, 0.12, 0.6), '#30393d', x, 0.06, 0.1); P(g, box(0.3, 0.45, 0.05), '#30393d', x, 0.3, -0.2); }
  if (lbl) add(g, lbl, 0, 1.24, 1.012);
  solid(g, [-0.65, 0, 0.95], [0.65, 0, 0.95]);
  return g;
}
// the gatehouse, with a red-and-white barrier swinging over the drive (toward -x)
export function guardhouse(lbl) {
  const g = new THREE.Group();
  P(g, box(1.0, 0.95, 0.9), '#f4f2ec', 0, 0.475, 0);
  P(g, box(1.02, 0.32, 0.92), '#2e4a57', 0, 0.62, 0);
  P(g, box(1.45, 0.1, 1.3), '#3f9e9a', 0, 1.0, 0);
  if (lbl) add(g, lbl, 0, 1.13, 0.66);
  P(g, box(0.2, 0.6, 0.2), '#d8d2c6', -0.75, 0.3, 0.2);
  for (let i = 0; i < 6; i++) P(g, box(0.34, 0.07, 0.07), i % 2 ? '#ffffff' : '#d9342b', -1.0 - i * 0.34, 0.56, 0.2);
  return solid(g, [0, 0, 0.7], [-0.75, 0.2, 0.2]);
}
// a stretch of boundary wall: a low plinth with dark railings and piers at each end
export function fence(len) {
  const g = new THREE.Group();
  P(g, box(len, 0.32, 0.16), '#ebe4d4', 0, 0.16, 0);
  P(g, box(len, 0.05, 0.06), '#33403f', 0, 0.82, 0);
  const n = Math.max(2, Math.round(len / 0.24));
  for (let i = 1; i < n; i++) P(g, box(0.035, 0.5, 0.035), '#33403f', -len / 2 + i * len / n, 0.57, 0);
  for (const x of [-len / 2, len / 2]) { P(g, box(0.24, 0.92, 0.24), '#d9cfbb', x, 0.46, 0); P(g, box(0.3, 0.06, 0.3), '#c9bea8', x, 0.95, 0); }
  const s = [];
  for (let x = -len / 2 + 0.25; x <= len / 2 - 0.2; x += 0.5) s.push([x, 0, 0.27]);
  return solid(g, ...s);
}

// ---------- the landed estate: terraces, a semi-detached pair and a bungalow, tiled roofs, cars in the porches ----------
const ROOF = ['#c8623e', '#b9553a', '#d0703f'], WALL = ['#f6f1e6', '#f2e6cf', '#eef0ea', '#f5e9dc', '#e9efe9'];
const CARS = ['#d9342b', '#f4f4f2', '#2f5f8d', '#3d3f44', '#c9a24a', '#7f8c93'];
function windowsRow(g, w, y, z, n, h = 0.42) {
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * w / n, ww = w / n * 0.56;
    P(g, box(ww + 0.08, h + 0.08, 0.03), '#ffffff', x, y, z);
    P(g, box(ww, h, 0.04), '#355564', x, y, z + 0.006);
    P(g, box(0.03, h, 0.05), '#ffffff', x, y, z + 0.01);
  }
}
// porch, car and gate in front of a house whose front wall is at z = zf
function frontYard(g, w, zf, k, carX = 0.1) {
  P(g, box(w, 0.04, 1.8), '#cfc8ba', 0, 0.02, zf + 0.9);
  add(g, car(CARS[k % CARS.length]), carX, 0.0, zf + 0.85);
  for (const s of [-1, 1]) P(g, box(0.14, 0.55, 1.8), '#e8e1d2', s * (w / 2 - 0.07), 0.275, zf + 0.9);
  P(g, box(w - 0.3, 0.5, 0.04), '#3a4146', 0, 0.3, zf + 1.78);
  for (let i = 1; i < 8; i++) P(g, box(0.03, 0.5, 0.05), '#59636a', -w / 2 + 0.15 + i * (w - 0.3) / 8, 0.3, zf + 1.79);
}
export function terraceHouse(k) {
  const g = new THREE.Group(), W = 1.7, D = 2.6, H = 1.95, zf = D / 2;
  P(g, box(W, H, D), WALL[k % WALL.length], 0, H / 2, 0);
  P(g, gableRoof(W + 0.02, D + 0.34, 0.62), ROOF[k % ROOF.length], 0, H, 0);
  for (const s of [-1, 1]) P(g, box(0.06, 0.1, D + 0.36), '#e8e1d2', s * W / 2, H + 0.05, 0);
  P(g, box(0.42, 0.78, 0.04), '#8a5a3a', -0.42, 0.39, zf + 0.02);
  windowsRow(g, 0.8, 0.58, zf + 0.02, 1, 0.5);
  g.children[g.children.length - 1].position.x += 0.35; g.children[g.children.length - 2].position.x += 0.35; g.children[g.children.length - 3].position.x += 0.35;
  windowsRow(g, W - 0.2, 1.5, zf + 0.02, 2);
  P(g, box(W * 0.8, 0.06, 0.36), '#ffffff', 0, 1.05, zf + 0.18);
  P(g, box(W * 0.8, 0.28, 0.03), '#bcd3d8', 0, 1.22, zf + 0.35);
  frontYard(g, W, zf, k);
  return solid(g, [0, -0.6, 0.95], [0, 0.55, 0.95], [-0.45, zf + 1.8, 0.4], [0.45, zf + 1.8, 0.4], [0, zf + 0.85, 0.5]);
}
export function semiDetached(k) {
  const g = new THREE.Group(), UW = 2.2, D = 2.8, H = 2.0, zf = D / 2;
  for (const s of [-1, 1]) {
    const x0 = s * UW / 2, kk = k + (s > 0 ? 1 : 0);
    const u = new THREE.Group(); u.position.x = x0; g.add(u);
    P(u, box(UW, H, D), WALL[kk % WALL.length], 0, H / 2, 0);
    P(u, box(0.46, 0.8, 0.04), '#7a4e33', s * 0.55, 0.4, zf + 0.02);
    windowsRow(u, 1.0, 0.6, zf + 0.02, 1, 0.5);
    u.children.slice(-3).forEach(c => { c.position.x -= s * 0.35; });
    windowsRow(u, UW - 0.3, 1.5, zf + 0.02, 2, 0.46);
    frontYard(u, UW, zf, kk, -s * 0.35);
  }
  P(g, hipRoof(UW * 2 + 0.36, D + 0.36, 0.78), ROOF[k % ROOF.length], 0, H, 0);
  P(g, box(0.05, 0.12, D), '#e8e1d2', 0, H + 0.06, 0);
  return solid(g, [-1.1, -0.6, 1.0], [1.1, -0.6, 1.0], [-1.1, 0.6, 1.0], [1.1, 0.6, 1.0],
    [-1.6, zf + 1.8, 0.45], [-0.6, zf + 1.8, 0.45], [0.6, zf + 1.8, 0.45], [1.6, zf + 1.8, 0.45], [-1.45, zf + 0.85, 0.5], [1.45, zf + 0.85, 0.5]);
}
export function bungalow(k) {
  const g = new THREE.Group(), W = 3.4, D = 3.0, H = 2.1, zf = D / 2;
  P(g, box(W, H, D), WALL[(k + 2) % WALL.length], 0, H / 2, 0);
  P(g, hipRoof(W + 0.5, D + 0.5, 0.95), ROOF[(k + 1) % ROOF.length], 0, H, 0);
  // a front porch under its own little gable
  P(g, box(1.3, 0.08, 0.7), '#f4f2ec', -0.5, 1.1, zf + 0.35);
  for (const x of [-1.05, 0.05]) P(g, cyl(0.06, 0.06, 1.1, 10), '#f4f2ec', x, 0.55, zf + 0.62);
  P(g, gableRoof(0.7, 1.5, 0.42), ROOF[(k + 1) % ROOF.length], -0.5, 1.14, zf + 0.3, { ry: Math.PI / 2 });
  P(g, box(0.5, 0.85, 0.04), '#7a4e33', -0.5, 0.43, zf + 0.02);
  windowsRow(g, 1.4, 0.62, zf + 0.02, 2, 0.55);
  g.children.slice(-6).forEach(c => { c.position.x += 0.95; });
  windowsRow(g, W - 0.4, 1.62, zf + 0.02, 3, 0.44);
  frontYard(g, W, zf, k, 0.9);
  return solid(g, [-0.9, -0.3, 1.25], [0.9, -0.3, 1.25], [-0.5, zf + 0.5, 0.55],
    [-1.3, zf + 1.8, 0.45], [-0.4, zf + 1.8, 0.45], [0.5, zf + 1.8, 0.45], [1.35, zf + 1.8, 0.45], [0.9, zf + 0.85, 0.5]);
}

// ---------- Orchard Road: Ngee Ann City and the malls ----------
let graniteM = null;
function granite() {
  if (graniteM) return graniteM;
  const t = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#7d3b33'; x.fillRect(0, 0, w, h);
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 700; i++) { x.fillStyle = r() < 0.5 ? 'rgba(40,10,8,.25)' : 'rgba(230,180,160,.18)'; x.fillRect(r() * w, r() * h, 1.5, 1.5); }
    x.fillStyle = '#8f4a40'; x.fillRect(22, 18, 84, 88);
    x.fillStyle = '#2c2629'; x.fillRect(30, 26, 68, 72);
    x.fillStyle = 'rgba(150,185,205,.35)'; x.fillRect(32, 28, 20, 30);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, w, 4); x.fillRect(0, 0, 3, h);
  }, true);
  return graniteM = soft({ map: t, roughness: 0.4, metalness: 0.05 });
}
const GRANITE_CAP = '#6a2f29';
// a granite block whose window grid keeps the same size on every face; a plain cap hides the windows on its roof
function graniteBox(g, w, h, d, x, y, z, tile = 0.62) {
  const geo = box(w, h, d), uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile); }
  const m = new THREE.Mesh(geo, granite());
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  P(g, box(w + 0.04, 0.05, d + 0.04), GRANITE_CAP, x, y + h / 2 + 0.02, z);
  return m;
}
const steel = mat('#d9dee2', { metalness: 0.8, roughness: 0.25 });
// twin towers with notched corners and stepped crowns rising out of a long granite podium; a fountain, two
// stainless-steel sculptures and a row of flags on the plaza in front. `nameLbl` goes over the atrium.
export function ngeeAnnCity(nameLbl) {
  const g = new THREE.Group();
  const PW = 9.0, PD = 3.4, PH = 2.6, fz = PD / 2;
  for (const s of [-1, 1]) graniteBox(g, 3.6, PH, PD, s * 2.7, PH / 2, 0);
  graniteBox(g, 1.8, 0.55, PD, 0, PH - 0.275, 0);
  // the tall glass atrium in the middle, set back under the lintel
  P(g, box(1.8, PH - 0.55, PD - 0.5), '#3d3333', 0, (PH - 0.55) / 2, -0.25);
  P(g, box(1.76, PH - 0.6, 0.04), mat('#9cc2cf', { roughness: 0.12, metalness: 0.3 }), 0, (PH - 0.6) / 2, fz - 0.5);
  for (let i = 0; i <= 5; i++) P(g, box(0.04, PH - 0.6, 0.06), '#5a3a34', -0.88 + i * 0.352, (PH - 0.6) / 2, fz - 0.47);
  for (const y of [0.75, 1.45]) P(g, box(1.78, 0.04, 0.06), '#5a3a34', 0, y, fz - 0.47);
  P(g, box(2.4, 0.08, 0.9), '#d8d4cc', 0, 1.0, fz + 0.4);
  for (const x of [-1.1, 1.1]) P(g, cyl(0.04, 0.04, 1.0, 8), '#b9bec2', x, 0.5, fz + 0.8);
  for (const s of [-1, 1]) P(g, box(3.62, 0.32, PD + 0.06), '#5c2925', s * 2.7, 0.16, 0);
  if (nameLbl) add(g, nameLbl, 0, PH - 0.27, fz + 0.012);
  // the two towers
  const T = 2.1, N = 0.36, TH = 6.4, y0 = PH;
  for (const s of [-1, 1]) {
    const x = s * 2.6, z = -0.55;
    graniteBox(g, T, TH, T - 2 * N, x, y0 + TH / 2, z);
    graniteBox(g, T - 2 * N, TH, T, x, y0 + TH / 2, z);
    graniteBox(g, T - 0.6, 0.6, T - 0.6, x, y0 + TH + 0.3, z);
    graniteBox(g, T - 1.15, 0.5, T - 1.15, x, y0 + TH + 0.85, z);
    P(g, new THREE.ConeGeometry((T - 1.15) * 0.72, 0.55, 4), GRANITE_CAP, x, y0 + TH + 1.38, z, { ry: Math.PI / 4 });
    P(g, cyl(0.025, 0.025, 0.7, 6), '#c9ced2', x, y0 + TH + 1.95, z);
  }
  // the fountain
  const F = fz + 1.6;
  P(g, cyl(1.0, 1.06, 0.36, 30), '#8a4a40', 0, 0.18, F);
  P(g, cyl(0.9, 0.9, 0.06, 30), poolWater, 0, 0.33, F);
  P(g, cyl(0.34, 0.4, 0.3, 18), '#8a4a40', 0, 0.48, F);
  P(g, cyl(0.04, 0.1, 0.9, 8), mat('#e6f6fa', { roughness: 0.2 }), 0, 1.05, F);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P(g, new THREE.ConeGeometry(0.05, 0.45, 6), '#e6f6fa', Math.cos(a) * 0.62, 0.55, F + Math.sin(a) * 0.62); }
  // two steel sculptures
  for (const s of [-1, 1]) {
    P(g, box(0.55, 0.32, 0.55), '#d8d2c6', s * 3.4, 0.16, fz + 1.4);
    P(g, new THREE.TorusKnotGeometry(0.24, 0.07, 64, 8, 2, 3), steel, s * 3.4, 0.82, fz + 1.4, { s: [1, 1.35, 1] });
  }
  // flags along the front of the plaza
  const FLAGS = ['#d9342b', '#2f6fb3', '#f2c230', '#3a9a5b', '#ffffff', '#e8743b', '#7c6cc4', '#d9342b'];
  [-3.9, -3.1, -2.3, -1.5, 1.5, 2.3, 3.1, 3.9].forEach((x, i) => {
    P(g, cyl(0.022, 0.03, 2.1, 6), '#e8e8e8', x, 1.05, fz + 2.7);
    P(g, box(0.44, 0.27, 0.015), FLAGS[i], x + 0.23, 1.92, fz + 2.7);
  });
  // planters with clipped shrubs along the plaza's sides
  for (const s of [-1, 1]) {
    P(g, box(0.6, 0.32, 2.2), '#8a4a40', s * 4.55, 0.16, fz + 1.4);
    for (const z of [-0.7, 0, 0.7]) P(g, sph(0.3, 10, 8), '#4f8f3a', s * 4.55, 0.45, fz + 1.4 + z, { s: [1, 0.75, 1] });
  }
  solid(g, [-3.4, 0, 1.75], [-1.15, 0, 1.75], [1.15, 0, 1.75], [3.4, 0, 1.75], [0, F, 1.15], [-3.4, fz + 1.4, 0.38], [3.4, fz + 1.4, 0.38],
    [-4.55, fz + 0.8, 0.4], [-4.55, fz + 2.0, 0.4], [4.55, fz + 0.8, 0.4], [4.55, fz + 2.0, 0.4]);
  return tall(g, [-2.6, -0.55, 1.6, y0 + TH + 1.5], [2.6, -0.55, 1.6, y0 + TH + 1.5], [0, 0, 4.6, PH]);
}
const MALL_LOOK = [['#e8743b', '#f2efe6'], ['#7c6cc4', '#eef0f2'], ['#3f9e9a', '#f4efe4'], ['#d16a7c', '#f2f0ea']];
const SCREEN = ['#5ec8dc', '#f2b632', '#e85d75', '#6fcf7f'].map(c => mat(c, { emissive: c, emissiveIntensity: 0.55 }));
// a glass shopping mall with a big screen and a canopy; `lbl` is its name on the crown band
export function mall(k, lbl) {
  const g = new THREE.Group(), W = 6.4, D = 2.6, H = 3.0, [accent, frame] = MALL_LOOK[k % MALL_LOOK.length];
  P(g, box(W, H, D), glassMat('#a9cfe0', '#5f8fa8', 9), 0, H / 2, 0);
  P(g, box(W + 0.16, 0.4, D + 0.16), frame, 0, H + 0.12, 0);
  P(g, box(W + 0.1, 0.32, D + 0.1), frame, 0, 0.16, 0);
  for (const x of [-W / 2, W / 2]) P(g, box(0.2, H, D + 0.12), frame, x, H / 2, 0);
  P(g, box(W * 0.45, 0.08, 0.95), accent, W * 0.18, 1.1, D / 2 + 0.47);
  P(g, box(1.5, 0.95, 0.06), '#24333a', -W * 0.26, 2.05, D / 2 + 0.04);
  P(g, box(1.36, 0.82, 0.02), SCREEN[k % SCREEN.length], -W * 0.26, 2.05, D / 2 + 0.075);
  P(g, box(1.2, 0.9, 0.04), '#30393d', W * 0.18, 0.45, D / 2 + 0.01);
  if (lbl) add(g, lbl, W * 0.18, H + 0.12, D / 2 + 0.092);
  solid(g, [-2.4, 0, 1.35], [-0.8, 0, 1.35], [0.8, 0, 1.35], [2.4, 0, 1.35]);
  return tall(g, [0, 0, 3.3, H + 0.3]);
}

// ---------- Chinatown: pastel shophouses, a red temple, lanterns over the street, market stalls ----------
export const SHOP_COLORS = ['#f4b6c2', '#a8dcc8', '#f6dc8a', '#a9c8ec', '#f5c3a0', '#cbb8e8', '#bfe3a8', '#f7e7c4'];
const SHUTTER = ['#2f7d5b', '#2f5f8d', '#2f7d5b', '#8a3b2a', '#2f5f8d', '#2f7d5b', '#2f5f8d', '#2f7d5b'];
const SHOP_WORDS = LL(['茶室', '布庄', '药材', '书局', '饼家', '金铺', '肉干', '纪念品'],   // i18n-ok: the Chinese list
  ['Kopitiam', 'Cloth', 'Herbs', 'Books', 'Bakery', 'Gold', 'Bak Kwa', 'Gifts']);
const SH_CW = 128, SH_UH = 176, SH_LH = 104;
let shopM = null;
// one column per colour: the upper floors on top, the shop front under them
function shopMat() {
  if (shopM) return shopM;
  const t = canvasTex(SH_CW * SHOP_COLORS.length, SH_UH + SH_LH, x => SHOP_COLORS.forEach((color, i) => {
    const w = SH_CW, h = SH_UH, sh = SHUTTER[i];
    x.save(); x.translate(i * w, 0);
    x.fillStyle = color; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fbf7ee';
    x.fillRect(0, 0, 8, h); x.fillRect(w - 8, 0, 8, h); x.fillRect(0, 0, w, 12); x.fillRect(0, h / 2 - 4, w, 8);
    x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(0, 12, w, 2); x.fillRect(0, h / 2 + 4, w, 2);
    // a strip of painted tiles under the top cornice
    for (let j = 0; j < 10; j++) { x.fillStyle = j % 2 ? sh : '#fbf7ee'; x.fillRect(10 + j * 10.8, 15, 9, 6); }
    for (const [y0, arch] of [[26, true], [h / 2 + 10, false]]) {
      const wh = h / 2 - (arch ? 32 : 22);
      for (const cx of [34, 64, 94]) {
        const ww = 20;
        x.fillStyle = '#fbf7ee'; x.fillRect(cx - ww / 2 - 3, y0 - 3, ww + 6, wh + 6);
        x.fillStyle = sh;
        if (arch) {
          x.fillRect(cx - ww / 2, y0 + 10, ww, wh - 10);
          x.fillStyle = '#fbf7ee'; x.beginPath(); x.arc(cx, y0 + 10, ww / 2 + 3, Math.PI, 0); x.fill();
          x.fillStyle = '#e8d9a8'; x.beginPath(); x.arc(cx, y0 + 10, ww / 2, Math.PI, 0); x.fill();
          x.strokeStyle = sh; x.lineWidth = 1.5;
          for (let r = 0; r < 3; r++) { x.beginPath(); x.moveTo(cx, y0 + 10); x.lineTo(cx + Math.cos(Math.PI + r * Math.PI / 2 + Math.PI / 4) * 10, y0 + 10 + Math.sin(Math.PI + r * Math.PI / 2 + Math.PI / 4) * 10); x.stroke(); }
        } else x.fillRect(cx - ww / 2, y0, ww, wh);
        x.fillStyle = 'rgba(255,255,255,.3)';
        for (let y = y0 + (arch ? 13 : 3); y < y0 + wh - 2; y += 4) x.fillRect(cx - ww / 2 + 2, y, ww - 4, 1.4);
        x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(cx - 0.75, y0 + (arch ? 10 : 0), 1.5, wh - (arch ? 10 : 0));
      }
    }
    // the shop front: a black signboard with gold words, folding timber doors, goods on the shelves
    x.translate(0, h);
    const L = SH_LH;
    x.fillStyle = color; x.fillRect(0, 0, w, L);
    x.fillStyle = '#2b2422'; x.fillRect(10, 4, w - 20, 24);
    x.fillStyle = '#f2c94c'; fitText(x, SHOP_WORDS[i], w - 34, 19);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(SHOP_WORDS[i], w / 2, 17);
    x.fillStyle = '#3a2a24'; x.fillRect(14, 32, w - 28, L - 32);
    const goods = ['#c94f3c', '#e8b94a', '#7fb069', '#e07a5f', '#f2efe6'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { x.fillStyle = goods[(r * 3 + c + i) % goods.length]; x.fillRect(32 + c * 8, 40 + r * 18, 6, 10); }
    x.fillStyle = '#8a5a3a'; x.fillRect(14, 32, 14, L - 32); x.fillRect(w - 28, 32, 14, L - 32);
    x.fillStyle = 'rgba(0,0,0,.25)'; for (const fx of [21, w - 21]) x.fillRect(fx, 32, 1.5, L - 32);
    x.fillStyle = '#d9342b'; x.beginPath(); x.ellipse(22, 46, 6, 8, 0, 0, 7); x.ellipse(w - 22, 46, 6, 8, 0, 0, 7); x.fill();
    x.restore();
  }));
  return shopM = soft({ map: t, roughness: 0.85 });
}
function shopPlane(c, w, h, upper) {
  const n = SHOP_COLORS.length, T = SH_UH + SH_LH, geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = (c + 0.004 + uv.getX(i) * 0.992) / n, y = uv.getY(i);
    uv.setXY(i, u, upper ? 1 - SH_UH / T + y * SH_UH / T : y * (SH_LH - 1) / T);
  }
  const m = new THREE.Mesh(geo, shopMat());
  m.receiveShadow = true;
  return m;
}
// a three-storey shophouse: shop below behind the covered "five-foot way", home above, roof ridge along the street
export function shophouse(k) {
  const g = new THREE.Group(), c = k % SHOP_COLORS.length, color = SHOP_COLORS[c];
  const W = 1.5, D = 2.2, G = 1.25, H = 3.2, FW = 0.5;
  P(g, box(W, H, D - FW), color, 0, H / 2, -FW / 2);
  P(g, box(W, H - G, FW), color, 0, G + (H - G) / 2, D / 2 - FW / 2);
  for (const s of [-1, 1]) P(g, box(0.13, G, 0.13), '#fbf7ee', s * (W / 2 - 0.065), G / 2, D / 2 - 0.065);
  P(g, box(W, 0.04, FW), '#d6cdb9', 0, 0.02, D / 2 - FW / 2);
  add(g, shopPlane(c, W - 0.02, H - G, true), 0, G + (H - G) / 2, D / 2 + 0.006);
  add(g, shopPlane(c, W - 0.02, G, false), 0, G / 2, D / 2 - FW + 0.006);
  P(g, box(W + 0.04, 0.12, 0.12), '#fbf7ee', 0, H + 0.02, D / 2 - 0.02);
  P(g, box(W + 0.02, 0.08, 0.08), '#fbf7ee', 0, G, D / 2 + 0.02);
  P(g, gableRoof(W + 0.02, D + 0.28, 0.55), '#b9573b', 0, H + 0.02, 0);
  for (const s of [-1, 1]) P(g, box(0.05, 0.1, D + 0.06), '#e9e2d3', s * W / 2, H + 0.06, 0);
  return solid(g, [0, -0.5, 0.85], [0, 0.45, 0.85]);
}
const LANTERN = [mat('#e0383a', { emissive: '#e0383a', emissiveIntensity: 0.35 }), mat('#f2b632', { emissive: '#f2b632', emissiveIntensity: 0.3 })];
const GOLD = '#d4a640';
function lantern(g, x, y, z, red = true, s = 1) {
  P(g, sph(0.13 * s, 10, 8), LANTERN[red ? 0 : 1], x, y, z, { s: [1, 1.22, 1] });
  P(g, cyl(0.065 * s, 0.065 * s, 0.04, 8), GOLD, x, y + 0.16 * s, z);
  P(g, cyl(0.065 * s, 0.065 * s, 0.04, 8), GOLD, x, y - 0.16 * s, z);
  P(g, cyl(0.018, 0.004, 0.14 * s, 5), '#e8b94a', x, y - 0.25 * s, z);
}
// a string of lanterns across the street (local x), hung between the upper floors on either side
export function lanternString(len, k = 0) {
  const g = new THREE.Group(), n = 6;
  const pt = t => new V3(-len / 2 + len * t, 2.85 - Math.sin(Math.PI * t) * 0.3, 0);
  for (let i = 0; i < 8; i++) rod(g, pt(i / 8), pt((i + 1) / 8), 0.012, '#3a2f2a', 4);
  for (let i = 1; i <= n; i++) {
    const p = pt(i / (n + 1));
    P(g, cyl(0.006, 0.006, 0.1, 4), '#3a2f2a', p.x, p.y - 0.05, 0);
    lantern(g, p.x, p.y - 0.27, 0, (i + k) % 3 !== 0);
  }
  return g;
}
// a market stall: a counter of goods under a striped awning (front +z)
export function stall(k) {
  const g = new THREE.Group(), C = ['#d9342b', '#2f7d5b', '#e8743b'][k % 3];
  P(g, box(1.0, 0.7, 0.55), '#8a5a3a', 0, 0.35, 0);
  const goods = ['#e8b94a', '#c94f3c', '#f2efe6', '#7fb069', '#e07a5f'];
  for (let i = 0; i < 5; i++) P(g, box(0.15, 0.12, 0.3), goods[(i + k) % goods.length], -0.38 + i * 0.19, 0.76, 0.02);
  for (const x of [-0.48, 0.48]) for (const z of [-0.26, 0.26]) P(g, cyl(0.025, 0.025, 1.55, 6), '#5a4a40', x, 0.775, z);
  for (let i = 0; i < 5; i++) P(g, box(0.22, 0.04, 0.82), i % 2 ? '#ffffff' : C, -0.44 + i * 0.22, 1.56, 0.08, { rx: 0.14 });
  lantern(g, 0.3, 1.32, 0.38, true, 0.7);
  return solid(g, [-0.28, 0, 0.42], [0.28, 0, 0.42]);
}
// a red temple in the Tang style: three storeys under dark tiled roofs with up-turned eaves and gold ridges
export function toothTemple(plaque) {
  const g = new THREE.Group();
  const RED = '#b3302a', DARK = '#33353a', WOOD = '#5a2418', STONE = '#d8d0c0', COL = '#8e231f';
  P(g, box(5.0, 0.3, 4.2), STONE, 0, 0.15, 0);
  P(g, box(2.4, 0.15, 0.5), STONE, 0, 0.075, 2.35);
  P(g, box(2.4, 0.15, 0.3), STONE, 0, 0.225, 2.2);
  // ground storey
  P(g, box(3.8, 1.6, 3.0), RED, 0, 1.1, 0);
  P(g, box(1.16, 1.32, 0.04), GOLD, 0, 0.96, 1.51);
  P(g, box(1.0, 1.2, 0.06), WOOD, 0, 0.9, 1.53);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) P(g, sph(0.025, 5, 4), GOLD, -0.3 + c * 0.3, 0.5 + r * 0.25, 1.57);
  for (const s of [-1, 1]) {
    P(g, box(0.72, 0.82, 0.04), GOLD, s * 1.25, 1.15, 1.51);
    P(g, box(0.62, 0.72, 0.05), '#7a3424', s * 1.25, 1.15, 1.53);
    for (let i = 1; i < 4; i++) P(g, box(0.62, 0.03, 0.06), '#d8a640', s * 1.25, 0.79 + i * 0.18, 1.54);
    for (let i = 1; i < 3; i++) P(g, box(0.03, 0.72, 0.06), '#d8a640', s * 1.25 - 0.31 + i * 0.207, 1.15, 1.54);
  }
  for (const x of [-1.62, -0.72, 0.72, 1.62]) P(g, cyl(0.09, 0.09, 1.6, 10), COL, x, 1.1, 1.78);
  P(g, box(3.9, 0.12, 0.14), GOLD, 0, 1.86, 1.78);
  P(g, hipRoof(5.1, 4.3, 0.55, 0.24), DARK, 0, 1.92, 0.05);
  // second storey
  P(g, box(3.0, 0.95, 2.4), RED, 0, 2.58, 0);
  for (const x of [-0.95, 0.95]) { P(g, box(0.6, 0.5, 0.04), GOLD, x, 2.6, 1.21); P(g, box(0.52, 0.42, 0.05), '#7a3424', x, 2.6, 1.22); }
  if (plaque) add(g, plaque, 0, 2.62, 1.215);
  P(g, box(3.1, 0.1, 0.1), GOLD, 0, 3.05, 1.22);
  P(g, hipRoof(4.1, 3.4, 0.5, 0.2), DARK, 0, 3.08, 0);
  // top storey and roof
  P(g, box(2.4, 0.85, 1.9), RED, 0, 3.68, 0);
  for (const x of [-0.6, 0, 0.6]) { P(g, box(0.36, 0.42, 0.04), GOLD, x, 3.7, 0.96); P(g, box(0.3, 0.36, 0.05), '#7a3424', x, 3.7, 0.97); }
  P(g, box(2.5, 0.1, 0.1), GOLD, 0, 4.12, 0.97);
  P(g, hipRoof(3.4, 2.8, 0.95, 0.26), DARK, 0, 4.15, 0);
  P(g, box(0.74, 0.12, 0.14), GOLD, 0, 5.1, 0);
  for (const s of [-1, 1]) P(g, box(0.1, 0.28, 0.14), GOLD, s * 0.37, 5.2, 0, { rz: s * 0.25 });
  P(g, sph(0.09, 10, 8), GOLD, 0, 5.24, 0);
  for (const s of [-1, 1]) {
    lantern(g, s * 1.15, 1.45, 1.95, true, 1.1);
    P(g, box(0.36, 0.3, 0.5), '#b9b4aa', s * 1.45, 0.15, 2.55);
    P(g, sph(0.17, 10, 8), '#b9b4aa', s * 1.45, 0.45, 2.6);
  }
  solid(g, [-1.1, -0.1, 2.0], [1.1, -0.1, 2.0], [-1.45, 2.55, 0.3], [1.45, 2.55, 0.3]);
  return tall(g, [0, 0, 2.5, 5.3]);
}

// ---------- along the ring road ----------
const POLE = '#5d6a70', lampHead = mat('#fff4d6', { emissive: '#fff4d6', emissiveIntensity: 0.6 });
// a tall street light whose arm reaches out over the road (+z)
export function streetLight() {
  const g = new THREE.Group();
  P(g, box(0.26, 0.2, 0.26), '#8e979b', 0, 0.1, 0);
  P(g, cyl(0.05, 0.08, 3.3, 8), POLE, 0, 1.75, 0);
  rod(g, new V3(0, 3.3, 0), new V3(0, 3.48, 0.55), 0.035, POLE);
  rod(g, new V3(0, 3.48, 0.55), new V3(0, 3.42, 1.05), 0.035, POLE);
  P(g, box(0.2, 0.08, 0.5), '#46545a', 0, 3.42, 1.18);
  P(g, box(0.15, 0.02, 0.42), lampHead, 0, 3.37, 1.18, { noShadow: true });
  return solid(g, [0, 0, 0.2]);
}
const SIG = { red: mat('#5a1a18'), green: mat('#46e07a', { emissive: '#46e07a', emissiveIntensity: 0.9 }), amber: mat('#f2b632', { emissive: '#f2b632', emissiveIntensity: 0.25 }) };
// the pedestrian signal at a crossing: a red man (dark) over a lit green man, facing +z, with a push button
export function crossingSignal() {
  const g = new THREE.Group();
  P(g, cyl(0.045, 0.05, 2.3, 8), '#33383c', 0, 1.15, 0);
  P(g, box(0.24, 0.52, 0.16), '#22262a', 0, 2.05, 0.05);
  P(g, box(0.16, 0.16, 0.02), SIG.red, 0, 2.17, 0.14);
  P(g, box(0.16, 0.16, 0.02), SIG.green, 0, 1.93, 0.14);
  P(g, box(0.14, 0.2, 0.1), '#f2c230', 0, 1.05, 0.07);
  P(g, cyl(0.03, 0.03, 0.02, 8), '#30393d', 0, 1.08, 0.13, { rx: Math.PI / 2 });
  return solid(g, [0, 0, 0.15]);
}
export function litterBin() {
  const g = new THREE.Group();
  P(g, cyl(0.17, 0.15, 0.6, 12), '#2f7d5b', 0, 0.3, 0);
  P(g, cyl(0.19, 0.19, 0.08, 12), '#24333a', 0, 0.64, 0);
  P(g, box(0.2, 0.06, 0.02), '#f2efe6', 0, 0.45, 0.165);
  return solid(g, [0, 0, 0.2]);
}
export function hydrant() {
  const g = new THREE.Group();
  P(g, cyl(0.1, 0.12, 0.5, 10), '#d9342b', 0, 0.25, 0);
  P(g, sph(0.11, 10, 6), '#d9342b', 0, 0.5, 0, { s: [1, 0.7, 1] });
  for (const s of [-1, 1]) P(g, cyl(0.045, 0.045, 0.12, 8), '#f2c230', s * 0.13, 0.32, 0, { rz: Math.PI / 2 });
  return solid(g, [0, 0, 0.15]);
}
// a covered linkway running along +z for `len`, a shallow pitched metal roof on slim posts
export function linkway(len) {
  const g = new THREE.Group(), n = Math.max(2, Math.round(len / 1.6));
  for (let i = 0; i <= n; i++) for (const x of [-0.72, 0.72]) P(g, cyl(0.045, 0.045, 1.95, 8), '#7c8b94', x, 0.975, -len / 2 + i * len / n);
  for (const s of [-1, 1]) P(g, box(0.86, 0.05, len + 0.2), '#3f7f6a', s * 0.42, 2.05, 0, { rz: s * -0.16 });
  for (const s of [-1, 1]) P(g, box(0.06, 0.08, len + 0.2), '#d8dde0', s * 0.84, 1.98, 0);
  const sol = [];
  for (let i = 0; i <= n; i++) for (const x of [-0.72, 0.72]) sol.push([x, -len / 2 + i * len / n, 0.1]);
  return solid(g, ...sol);
}
// a green road sign on two posts, the label facing +z
export function roadSign(lbl, w = 1.9, h = 0.62) {
  const g = new THREE.Group();
  for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) P(g, cyl(0.04, 0.04, 2.3, 8), '#8e979b', x, 1.15, -0.03);
  P(g, box(w + 0.06, h + 0.06, 0.04), '#e8ece9', 0, 2.0, -0.04);
  add(g, lbl, 0, 2.0, -0.015);
  const back = lbl.clone();
  add(g, back, 0, 2.0, -0.065, Math.PI);
  return solid(g, [-w / 2 + 0.15, 0, 0.12], [w / 2 - 0.15, 0, 0.12]);
}
// a taxi or a family car, ready to drive round the ring road
export function traffic(k) {
  const C = ['#2f6fb3', '#f4f4f2', '#d9342b', '#3d3f44', '#c9a24a', '#2f7d5b'], g = car(C[k % C.length]);
  if (k % 3 === 0) P(g, box(0.32, 0.1, 0.18), '#f2c230', 0, 0.82, -0.12);
  return g;
}

// ---------- bridges over the river ----------
// The deck runs across the river along z, L long and W wide, and rises in a smooth hump: y = H/2 (1 + cos 2πz/L).
// Over the water (|z| < UB, 1.35 unless the river is wider) it is a thin deck boats pass under; on the banks it is a
// solid ramp down to the ground.
const UB0 = 1.35;
const hump = (L, H) => z => H / 2 * (1 + Math.cos(2 * Math.PI * z / L));
function deckGeo(L, W, H, t, top, UB) {
  const h = hump(L, H), zs = [];
  for (let i = 0; i <= 44; i++) zs.push(-L / 2 + L * i / 44);
  zs.push(-UB - 0.01, -UB + 0.01, UB - 0.01, UB + 0.01);
  zs.sort((a, b) => a - b);
  const yT = z => h(z) + (top ? 0.006 : 0), yB = z => top ? h(z) - 0.004 : Math.abs(z) > UB ? -0.06 : h(z) - t;
  const pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const x0 = -W / 2, x1 = W / 2;
  for (let i = 0; i < zs.length - 1; i++) {
    const z0 = zs[i], z1 = zs[i + 1];
    quad([x0, yT(z0), z0], [x0, yT(z1), z1], [x1, yT(z1), z1], [x1, yT(z0), z0]);
    if (top) continue;
    quad([x0, yB(z0), z0], [x1, yB(z0), z0], [x1, yB(z1), z1], [x0, yB(z1), z1]);
    quad([x0, yB(z0), z0], [x0, yB(z1), z1], [x0, yT(z1), z1], [x0, yT(z0), z0]);
    quad([x1, yB(z0), z0], [x1, yT(z0), z0], [x1, yT(z1), z1], [x1, yB(z1), z1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
class Path3 extends THREE.Curve {
  constructor(f) { super(); this.f = f; }
  getPoint(t, out = new V3()) { return out.copy(this.f(t)); }
}
const tube = (f, r, n = 40, rs = 6) => new THREE.TubeGeometry(new Path3(f), n, r, rs, false);
const BR_LOOK = {
  white: { body: '#eef0ea', top: '#cfc7b6', rail: '#fbfbf7' },
  steel: { body: '#d9d4c8', top: '#bdb5a5', rail: '#6f817c' },
  helix: { body: '#e4e7ea', top: '#a9b4bb', rail: '#dfe4e8' },
  color: { body: '#f2e3c9', top: '#c9b89a', rail: '#e8505b' },
};
const RAINBOW = ['#e8505b', '#f9b44a', '#f6dc5a', '#3fbf9f', '#4f86f7', '#9a6ee0'];
export function riverBridge(L, W, H, style, UB = UB0) {
  const g = new THREE.Group(), lk = BR_LOOK[style] || BR_LOOK.white, h = hump(L, H);
  P(g, deckGeo(L, W, H, 0.16, false, UB), lk.body);
  P(g, deckGeo(L, W - 0.08, H, 0, true, UB), lk.top, 0, 0, 0, { noShadow: true });
  // railings: posts and two rails that follow the hump
  const RH = 0.62, zEnd = L / 2 - 0.25, nPost = Math.round(zEnd * 2 / 0.42);
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - 0.05);
    for (const yy of [RH, RH * 0.5]) P(g, tube(t => new V3(x, h(-zEnd + 2 * zEnd * t) + yy, -zEnd + 2 * zEnd * t), yy === RH ? 0.035 : 0.022), lk.rail);
    for (let i = 0; i <= nPost; i++) {
      const z = -zEnd + 2 * zEnd * i / nPost;
      P(g, cyl(0.03, 0.03, RH, 6), style === 'color' ? RAINBOW[i % RAINBOW.length] : lk.rail, x, h(z) + RH / 2, z);
    }
  }
  const sol = [];
  for (const sx of [-1, 1]) for (let z = -L / 2 + 0.15; z <= L / 2 - 0.15; z += 0.32) sol.push([sx * (W / 2 - 0.05), z, 0.1]);
  if (style === 'white') {
    // stone piers at the four corners with chains swinging down to the middle
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const z = sz * (UB + 0.45), y0 = h(z);
      P(g, box(0.24, y0 + 1.25, 0.24), '#f4f3ee', sx * (W / 2 + 0.14), (y0 + 1.25) / 2, z);
      P(g, sph(0.1, 10, 8), '#f4f3ee', sx * (W / 2 + 0.14), y0 + 1.32, z);
      sol.push([sx * (W / 2 + 0.14), z, 0.18]);
    }
    for (const sx of [-1, 1]) {
      const zA = -(UB + 0.45), yA = h(zA) + 1.2;
      P(g, tube(t => { const z = zA + t * 2 * -zA; return new V3(sx * (W / 2 + 0.1), yA + (h(z) + 0.75 - yA) * Math.sin(Math.PI * t) ** 0.6, z); }, 0.03), '#3c4a52');
      for (let i = 1; i < 6; i++) { const z = zA + i / 6 * 2 * -zA; rod(g, new V3(sx * (W / 2 + 0.08), h(z) + RH, z), new V3(sx * (W / 2 + 0.1), h(z) + 0.78 + (yA - h(z) - 0.78) * (1 - Math.sin(Math.PI * i / 6) ** 0.6), z), 0.012, '#3c4a52'); }
    }
  } else if (style === 'steel') {
    // three steel ribs arching over the water on each side, tied across the top
    for (const sx of [-1, 1]) for (const k of [0, 1, 2]) {
      const x = sx * (W / 2 + 0.06 + k * 0.05), A = 1.15 + k * 0.12;
      P(g, tube(t => { const z = -UB + 2 * UB * t; return new V3(x, h(z) + 0.1 + A * Math.sin(Math.PI * t), z); }, 0.035), '#6f817c');
    }
    for (const z of [-0.6, 0, 0.6]) P(g, box(W + 0.3, 0.06, 0.06), '#6f817c', 0, h(z) + 0.1 + 1.27 * Math.sin(Math.PI * (z + UB) / (2 * UB)), z);
  } else if (style === 'helix') {
    // two steel spirals wind round the walkway, with little coloured lights along them
    const rH = W / 2 + 0.12, z0 = -L / 2 + 0.7, z1 = L / 2 - 0.7, turns = 3;
    const at = (t, ph) => { const z = z0 + (z1 - z0) * t, a = t * turns * Math.PI * 2 + ph; return new V3(rH * Math.cos(a), h(z) + 0.95 + rH * 0.75 * Math.sin(a), z); };
    for (const ph of [0, Math.PI]) P(g, tube(t => at(t, ph), 0.04, 120), '#d5dbe0');
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      rod(g, at(t, 0), at(t, Math.PI), 0.012, '#c4ccd2');
      if (i % 2 === 0) P(g, sph(0.05, 8, 6), glowMat(RAINBOW[(i / 2) % RAINBOW.length], 0.9), ...at(t, Math.PI / 2).toArray(), { noShadow: true });
    }
  } else if (style === 'color') {
    // a gaily painted bridge: coloured bands down its sides
    for (let i = 0; i < 6; i++) {
      const z = -UB + (i + 0.5) * 2 * UB / 6;
      for (const sx of [-1, 1]) P(g, box(0.02, 0.14, 2 * UB / 6 - 0.02), RAINBOW[i], sx * (W / 2 + 0.006), h(z) - 0.08, z, { rx: -Math.atan(-H * Math.PI / L * Math.sin(2 * Math.PI * z / L)) });
    }
  }
  return solid(g, ...sol);
}

