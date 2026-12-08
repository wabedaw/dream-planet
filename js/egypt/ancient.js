// Egypt's ancient monuments, as soft low-poly toys. Every builder returns a THREE.Group standing on y = 0 with its front
// towards +z; userData.solid = [[x, z, r]] circles nobody walks through, userData.tall = [[x, z, r, h]] parts the camera
// should not pass through. Plain colours go through P() and merge when the world bakes; the few textured stone
// materials (limestone courses, carved reliefs, weathered strata, granite) are made once here and shared.
import * as THREE from '../three.js';
import { P, live, canvasTex } from '../builds.js';
import { soft } from '../toon.js';
import { noise3 } from '../nature.js';
import { R as SR } from '../sphere.js';

const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2;
// builds.js's box / cyl / sph with every option passed through (segments, open ends, partial sweeps)
const box = (w, h, d, sx = 1, sy = 1, sz = 1) => new THREE.BoxGeometry(w, h, d, sx, sy, sz);
const cyl = (a, b, h, s = 18, hs = 1, open = false, t0 = 0, tl = TAU) => new THREE.CylinderGeometry(a, b, h, s, hs, open, t0, tl);
const sph = (r, w = 16, h = 12, p0 = 0, pl = TAU, t0 = 0, tl = PI) => new THREE.SphereGeometry(r, w, h, p0, pl, t0, tl);
const g0 = (solid = [], tall = []) => { const g = new THREE.Group(); g.userData.solid = solid; g.userData.tall = tall; return g; };
// a sub-group placed at (x, y, z), turned by ry and scaled by s, for parts built in their own frame
const grp = (g, x = 0, y = 0, z = 0, s = 1, ry = 0) => { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; f.scale.setScalar(s); g.add(f); return f; };
const rng = (seed = 1) => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

// ---------- geometry helpers ----------
// a box w × h × d standing on y = 0 whose top shrinks to tw × td: the battered walls of pylons, torsos, plinths
function frustum(w, h, d, tw = w, td = d) {
  const geo = box(w, h, d).translate(0, h / 2, 0), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > h / 2) p.setXYZ(i, p.getX(i) * tw / w, p.getY(i), p.getZ(i) * td / d);
  geo.computeVertexNormals();
  return geo;
}
// box-projected texture coordinates in the geometry's own frame, chosen per triangle: walls read (along, y), tops (x, z);
// one texture tile covers tw × th units
function projUV(geo, tw = 1, th = tw, ou = 0, ov = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new V3(), b = new V3(), c = new V3(), n = new V3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(b, a).cross(c.clone().sub(a));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    [a, b, c].forEach((q, k) => {
      let u, v;
      if (ay > ax && ay > az) { u = q.x; v = q.z; } else if (ax > az) { u = -q.z * Math.sign(n.x); v = q.y; } else { u = q.x * Math.sign(n.z); v = q.y; }
      uv[(i + k) * 2] = u / tw + ou; uv[(i + k) * 2 + 1] = v / th + ov;
    });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
// stretch a geometry's own 0..1 texture coordinates (cylinders: su times round, sv times up)
function scaleUV(geo, su, sv, ou = 0, ov = 0) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su + ou, uv.getY(i) * sv + ov);
  return geo;
}
// push the vertices of a geometry about by smooth noise (the same at the same place, so shared edges stay closed)
function warp(geo, amt, f = 1.6, seed = 0, keep = () => 1) {
  const p = geo.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = amt * keep(v), nx = noise3(v.x * f + seed, v.y * f, v.z * f) - 0.5, ny = noise3(v.x * f, v.y * f + seed + 7, v.z * f) - 0.5, nz = noise3(v.x * f, v.y * f, v.z * f + seed + 13) - 0.5;
    p.setXYZ(i, v.x + nx * k, v.y + ny * k, v.z + nz * k);
  }
  geo.computeVertexNormals();
  return geo;
}
// a triangle, wound to face `out`
function tri(pos, uvs, A, B, C, ua, ub, uc, out) {
  const e1 = new V3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), e2 = new V3(C[0] - A[0], C[1] - A[1], C[2] - A[2]);
  if (e1.cross(e2).dot(out) < 0) { [B, C] = [C, B]; [ub, uc] = [uc, ub]; }
  pos.push(...A, ...B, ...C);
  if (uvs) uvs.push(...ua, ...ub, ...uc);
}
function geoOf(pos, uvs) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (uvs) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

// ---------- textures (light and neutral: each material's colour tints them) ----------
const tex = {};
// dressed stone blocks in 8 courses, joints offset from row to row
function ashlarTex() {
  return tex.ashlar ||= canvasTex(256, 256, (x, w, h) => {
    const r = rng(7), R = 8, rh = h / R;
    x.fillStyle = '#c2b6a2'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < R; j++) {
      const y = j * rh, start = r() * 60;
      for (let u = start; u < start + w - 4;) {
        const bw = Math.min(30 + r() * 54, start + w - u), c = 212 + r() * 40 | 0, wm = r() * 9 | 0, chip = r() < 0.35, cx = 5 + r() * 9, cy = 5 + r() * 8;
        for (const X of [u, u - w]) {
          x.fillStyle = `rgb(${c},${c - 3 - wm},${c - 13 - wm})`; x.fillRect(X + 1.5, y + 1.5, bw - 3, rh - 3);
          x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(X + 1.5, y + 1.5, bw - 3, 3);
          x.fillStyle = 'rgba(80,55,30,.1)'; x.fillRect(X + 1.5, y + rh - 7, bw - 3, 5.5);
          if (chip) { x.fillStyle = 'rgba(110,85,60,.32)'; x.beginPath(); x.moveTo(X + bw - 1.5, y + 1.5); x.lineTo(X + bw - 1.5 - cx, y + 1.5); x.lineTo(X + bw - 1.5, y + 1.5 + cy); x.fill(); }
        }
        u += bw;
      }
    }
    for (let i = 0; i < 2200; i++) { x.fillStyle = r() < 0.5 ? 'rgba(90,65,40,.16)' : 'rgba(255,255,255,.2)'; x.fillRect(r() * w, r() * h, 1.6, 1.6); }
  }, true);
}
// wind-worn rock: wavy horizontal layers, grooves and pits (the Sphinx, the Colossi, the cliff at Abu Simbel)
function strataTex() {
  return tex.strata ||= canvasTex(256, 256, (x, w, h) => {
    const img = x.createImageData(w, h), d = img.data, r = rng(3);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = i / w, v = j / h;
      const wv = v + 0.014 * Math.sin(TAU * (u * 2 + v * 3)) + 0.009 * Math.sin(TAU * (u * 5 - v * 2) + 1);
      let b = 0.55 + 0.2 * Math.sin(TAU * wv * 5) + 0.12 * Math.sin(TAU * wv * 11 + 2) + 0.07 * Math.sin(TAU * wv * 23 + 4);
      const gq = Math.abs(Math.sin(TAU * wv * 7 + 0.5));
      if (gq < 0.08) b -= 0.22 * (1 - gq / 0.08);
      b += (r() - 0.5) * 0.08;
      const c = 196 + b * 52;
      const k = (j * w + i) * 4;
      d[k] = c + 6; d[k + 1] = c; d[k + 2] = c - 10; d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    for (let i = 0; i < 45; i++) {
      const px = r() * w, py = r() * h, rr = 1 + r() * 3;
      for (const ox of [0, -w, w]) { x.fillStyle = 'rgba(90,65,40,.2)'; x.beginPath(); x.ellipse(px + ox, py, rr * 1.6, rr, 0, 0, TAU); x.fill(); }
    }
  }, true);
}
// invented glyph-like marks, drawn in a unit box (-1..1)
const GLYPHS = [
  x => { x.beginPath(); x.arc(0, 0, 0.7, 0, TAU); x.fill(); },
  x => { x.beginPath(); x.moveTo(-0.95, 0); for (let i = 0; i < 6; i++) x.lineTo(-0.95 + (i + 1) * 0.32, i % 2 ? 0 : -0.32); x.stroke(); },
  x => {
    x.beginPath(); x.ellipse(-0.05, 0.1, 0.52, 0.32, -0.25, 0, TAU); x.fill();
    x.beginPath(); x.arc(0.45, -0.38, 0.2, 0, TAU); x.fill();
    x.beginPath(); x.moveTo(0.6, -0.42); x.lineTo(0.92, -0.32); x.lineTo(0.6, -0.28); x.fill();
    x.beginPath(); x.moveTo(-0.45, 0.12); x.lineTo(-0.98, 0.5); x.lineTo(-0.38, 0.4); x.fill();
    x.beginPath(); x.moveTo(0, 0.4); x.lineTo(-0.05, 0.92); x.moveTo(0.16, 0.38); x.lineTo(0.22, 0.92); x.stroke();
  },
  x => { x.beginPath(); x.moveTo(0, -0.95); x.quadraticCurveTo(0.45, -0.2, 0.08, 0.92); x.lineTo(-0.08, 0.92); x.quadraticCurveTo(-0.3, -0.2, 0, -0.95); x.fill(); },
  x => { x.fillRect(-0.9, -0.12, 1.4, 0.24); x.beginPath(); x.ellipse(0.6, 0, 0.32, 0.2, 0, 0, TAU); x.fill(); },
  x => { x.beginPath(); x.arc(0, 0.35, 0.75, PI, 0); x.closePath(); x.fill(); },
  x => { x.beginPath(); x.ellipse(0, -0.1, 0.85, 0.36, 0, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, -0.1, 0.22, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-0.2, 0.25); x.lineTo(-0.35, 0.8); x.stroke(); },
  x => { x.beginPath(); x.moveTo(-0.9, 0.6); x.bezierCurveTo(-0.3, -0.5, 0.2, 1.0, 0.8, -0.3); x.stroke(); x.beginPath(); x.arc(0.8, -0.4, 0.17, 0, TAU); x.fill(); },
  x => { x.beginPath(); x.moveTo(-0.15, 0.7); x.lineTo(-0.7, 0.7); x.lineTo(-0.7, -0.7); x.lineTo(0.7, -0.7); x.lineTo(0.7, 0.7); x.lineTo(0.15, 0.7); x.stroke(); },
  x => { x.beginPath(); x.ellipse(0, -0.48, 0.28, 0.36, 0, 0, TAU); x.stroke(); x.fillRect(-0.1, -0.12, 0.2, 1.05); x.fillRect(-0.6, -0.08, 1.2, 0.2); },
  x => { for (const s of [-0.5, 0, 0.5]) x.fillRect(s - 0.09, -0.8, 0.18, 1.6); },
  x => { x.beginPath(); x.arc(0, -0.25, 0.75, 0, PI); x.closePath(); x.fill(); },
  x => { x.beginPath(); x.ellipse(0, 0, 0.2, 0.92, 0.18, 0, TAU); x.fill(); },
  x => { x.fillRect(-0.85, 0.35, 1.7, 0.22); x.beginPath(); x.arc(0, 0.3, 0.5, PI, 0); x.fill(); },
];
const CARVE = 'rgb(198,180,150)', PAINT = ['rgb(112,146,178)', 'rgb(186,118,88)', 'rgb(116,164,138)'];
function carve(x, draw, cx, cy, s, ink = CARVE, lw = 0.22) {
  for (const [ox, oy, c] of [[0.12, 0.14, 'rgba(90,62,36,.3)'], [0, 0, ink]]) {
    x.save(); x.translate(cx + ox * s, cy + oy * s); x.scale(s, s);
    x.fillStyle = x.strokeStyle = c; x.lineWidth = lw; x.lineCap = x.lineJoin = 'round';
    draw(x); x.restore();
  }
}
// a figure in sunk relief, feet at (cx, base), H tall, facing dir (1 = right): an offering king or a crowned god
function reliefFigure(x, cx, base, H, dir, kind) {
  carve(x, x => {
    x.scale(dir, 1);
    x.beginPath(); x.moveTo(-0.11, 0); x.lineTo(-0.05, 0); x.lineTo(-0.02, -0.4); x.lineTo(-0.08, -0.4); x.fill();
    x.beginPath(); x.moveTo(0.07, 0); x.lineTo(0.14, 0); x.lineTo(0.06, -0.4); x.lineTo(0.0, -0.4); x.fill();
    x.fillRect(-0.13, -0.025, 0.1, 0.025); x.fillRect(0.06, -0.025, 0.11, 0.025);
    x.beginPath(); x.moveTo(-0.08, -0.37); x.lineTo(0.13, -0.36); x.lineTo(0.06, -0.55); x.lineTo(-0.06, -0.55); x.fill();
    x.beginPath(); x.moveTo(-0.07, -0.55); x.lineTo(0.06, -0.55); x.lineTo(0.11, -0.78); x.lineTo(-0.12, -0.78); x.fill();
    x.beginPath(); x.arc(0.0, -0.85, 0.07, 0, TAU); x.fill();
    x.beginPath(); x.moveTo(0.06, -0.87); x.lineTo(0.1, -0.83); x.lineTo(0.05, -0.81); x.fill();
    x.lineWidth = 0.05;
    x.beginPath(); x.moveTo(0.08, -0.75); x.lineTo(0.27, -0.68); x.lineTo(0.31, -0.74); x.stroke();
    x.beginPath(); x.moveTo(-0.1, -0.75); x.lineTo(-0.13, -0.5); x.stroke();
    if (kind === 0) { x.beginPath(); x.ellipse(0.0, -1.0, 0.045, 0.11, 0, 0, TAU); x.fill(); x.beginPath(); x.arc(0.34, -0.78, 0.045, 0, TAU); x.fill(); }
    else if (kind === 1) { x.beginPath(); x.arc(0.0, -1.0, 0.065, 0, TAU); x.fill(); x.lineWidth = 0.03; x.beginPath(); x.arc(0, -0.97, 0.09, PI * 1.05, PI * 1.95); x.stroke(); x.fillRect(0.3, -0.86, 0.02, 0.22); }
    else { x.fillRect(-0.04, -1.08, 0.03, 0.18); x.fillRect(0.01, -1.08, 0.03, 0.18); x.fillRect(0.28, -0.84, 0.1, 0.04); }
  }, cx, base, H);
}
// a wall of carved reliefs: a frieze on top, two registers of figures facing each other, columns of glyphs
function reliefTex() {
  return tex.relief ||= canvasTex(512, 256, (x, w, h) => {
    const r = rng(11);
    x.fillStyle = '#e6d8be'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? 'rgba(120,90,60,.06)' : 'rgba(255,255,255,.1)'; x.fillRect(r() * w, r() * h, 6 + r() * 26, 3 + r() * 10); }
    x.fillStyle = 'rgba(90,65,40,.2)';
    for (let j = 0; j < 4; j++) { x.fillRect(0, j * 64, w, 1.5); for (let i = 0; i < 4; i++) x.fillRect(i * 128 + (j % 2) * 64, j * 64, 1.5, 64); }
    for (let i = 0; i < 32; i++) carve(x, x => x.fillRect(-0.5, -1, 1, 2), i * 16 + 8, 14, 5, i % 4 === 0 ? PAINT[0] : CARVE);
    carve(x, x => x.fillRect(-1, -0.5, 2, 1), w / 2, 25, w / 2 - 1, CARVE, 0.1);
    const column = (cx, y0, n, s) => { for (let k = 0; k < n; k++) { const gi = r() * GLYPHS.length | 0; carve(x, GLYPHS[gi], cx, y0 + k * s * 2.4, s, r() < 0.2 ? PAINT[r() * 3 | 0] : CARVE); } };
    const register = (base, a, b, cols) => {
      reliefFigure(x, a, base, 96, 1, r() * 3 | 0);
      reliefFigure(x, b, base, 96, -1, 1);
      carve(x, x => { x.fillRect(-0.8, -0.1, 1.6, 0.2); x.fillRect(-0.12, 0, 0.24, 1); x.beginPath(); x.arc(-0.35, -0.3, 0.22, 0, TAU); x.arc(0.3, -0.35, 0.25, 0, TAU); x.fill(); }, (a + b) / 2, base - 26, 22);
      for (let c = 0; c < 3; c++) column((a + b) / 2 - 18 + c * 18, base - 86, 3, 6.5);
      for (const cx of cols) { carve(x, x => x.fillRect(-0.06, -1, 0.12, 2), cx - 12, base - 50, 48, CARVE); column(cx, base - 92, 5, 7.5); }
    };
    register(136, 46, 176, [236, 262, 288, 314, 340, 366, 392, 418, 444, 470, 496]);
    register(246, 300, 436, [24, 50, 76, 102, 128, 154, 180, 206, 232]);
  }, true);
}
// polished pink granite with a carved column of glyphs down the middle (one obelisk face per tile across)
function graniteTex() {
  return tex.granite ||= canvasTex(64, 256, (x, w, h) => {
    const img = x.createImageData(w, h), d = img.data, r = rng(5);
    for (let i = 0; i < w * h; i++) {
      const q = r(), c = q < 0.06 ? 120 + r() * 50 : q < 0.14 ? 250 : 222 + r() * 20;
      d[i * 4] = c + (q > 0.9 ? 8 : 0); d[i * 4 + 1] = c - 4; d[i * 4 + 2] = c - 6; d[i * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    for (const lx of [19, 45]) carve(x, x => x.fillRect(-0.5, -1, 1, 2), lx, h / 2, 1.2, 'rgb(170,150,140)', 0.2);
    for (let k = 0; k < 10; k++) carve(x, GLYPHS[(k * 5 + 3) % GLYPHS.length], 32, 14 + k * 24.6, 8, 'rgb(150,128,118)');
  }, true);
}
const mats = {};
const stoneMat = (key, map, color, o = {}) => (mats[key] ||= soft({ map: map(), color, roughness: 0.95, ...o }));
const LIME = () => stoneMat('lime', ashlarTex, '#f0d6a2');
const PALE = () => stoneMat('pale', ashlarTex, '#f0e3c6');
const WALL = () => stoneMat('wall', ashlarTex, '#dcbd8a');
const RELIEF = () => stoneMat('relief', reliefTex, '#ecd2a0');
const SPHINX = () => stoneMat('sphinx', strataTex, '#e2bb80');
const QUARTZ = () => stoneMat('quartz', strataTex, '#dcb08a');
const CLIFF = () => stoneMat('cliff', strataTex, '#e8a466');
const GRANITE = () => stoneMat('granite', graniteTex, '#dd9f88', { roughness: 0.6 });

// ---------- statues ----------
// a standing figure about s tall, feet at (x, y, z), facing +z turned by ry. kind: 'king' (tall crown), 'queen' (long
// dress, disc and plumes), 'osiris' (arms crossed, nemes), 'falcon' (falcon head under a sun disc)
function statue(g, x, y, z, s, c, kind = 'king', ry = 0) {
  const f = grp(g, x, y, z, s, ry), B = (geo, ...a) => P(f, geo, c, ...a);
  if (kind === 'queen') {
    B(cyl(0.085, 0.13, 0.6, 6), 0, 0.3, 0);
    B(frustum(0.17, 0.27, 0.11, 0.21, 0.12), 0, 0.58, 0);
  } else {
    B(box(0.08, 0.42, 0.1), -0.055, 0.21, 0.035);
    B(box(0.08, 0.42, 0.1), 0.055, 0.21, -0.02);
    B(frustum(0.2, 0.18, 0.13, 0.17, 0.12), 0, 0.4, 0);
    B(frustum(0.16, 0.27, 0.1, 0.25, 0.12), 0, 0.57, 0);
  }
  if (kind === 'osiris') for (const sd of [-1, 1]) B(box(0.22, 0.055, 0.05), 0, 0.74 + sd * 0.03, 0.07, { rz: sd * 0.45 });
  else for (const sd of [-1, 1]) B(box(0.055, 0.3, 0.07), sd * 0.145, 0.68, 0);
  if (kind === 'falcon') {
    B(sph(0.075, 6, 4), 0, 0.93, 0, { s: [1, 1.05, 1.2] });
    B(new THREE.ConeGeometry(0.03, 0.08, 4), 0, 0.9, 0.09, { rx: 2.2 });
    B(cyl(0.08, 0.08, 0.025, 10), 0, 1.1, -0.01, { rx: PI / 2 });
    return f;
  }
  B(sph(0.07, 6, 4), 0, 0.93, 0.01, { s: [1, 1.15, 1] });
  if (kind === 'queen') {
    B(sph(0.085, 6, 4), 0, 0.92, -0.025, { s: [1.05, 1.15, 1] });
    B(cyl(0.065, 0.065, 0.02, 8), 0, 1.08, 0, { rx: PI / 2 });
    for (const sd of [-1, 1]) B(box(0.025, 0.2, 0.02), sd * 0.022, 1.2, -0.01);
  } else if (kind === 'osiris') {
    B(frustum(0.21, 0.15, 0.1, 0.13, 0.1), 0, 0.82, -0.03);
    B(cyl(0.035, 0.07, 0.2, 7), 0, 1.08, 0);
  } else {
    B(cyl(0.035, 0.068, 0.22, 6), 0, 1.07, 0);
    B(sph(0.04, 5, 3), 0, 1.18, 0);
  }
  return f;
}
// a king seated on his throne facing +z, feet at y = 0 (× s): knees at 1.25, head top 2.52, crown top 2.95.
// o.crown: 'double' (the double crown, false beard and a calm face) or 'nemes' (headcloth only, worn smooth);
// o.back: a throne back behind him; o.broken: the upper body has fallen and lies at his feet
function seated(g, x, y, z, s, m, o = {}) {
  const f = grp(g, x, y, z, s), B = (geo, px, py, pz, opt) => P(f, projUV(geo, 1.3), m, px, py, pz, opt), tw = o.tw || 0.94;
  B(box(tw, 1.0, 1.0), 0, 0.5, -0.12);
  if (o.back) B(box(tw, 1.05, 0.24), 0, 1.5, -0.5);
  for (const sd of [-1, 1]) {
    B(box(0.2, 1.0, 0.27), sd * 0.16, 0.5, 0.5);
    B(box(0.21, 0.11, 0.44), sd * 0.16, 0.055, 0.6);
    B(box(0.13, 0.1, 0.5), sd * 0.24, 1.3, 0.29);
  }
  B(box(0.54, 0.27, 0.8), 0, 1.115, 0.22);
  const up = new THREE.Group(); up.position.set(0, 1.2, -0.14);
  const U = (geo, px, py, pz, opt) => P(up, projUV(geo, 1.3), m, px, py, pz, opt);
  U(frustum(0.48, 0.78, 0.3, 0.7, 0.33), 0, 0, 0);
  for (const sd of [-1, 1]) U(box(0.14, 0.5, 0.18), sd * 0.36, 0.43, 0.05, { rz: sd * 0.06 });
  U(cyl(0.09, 0.1, 0.14, 6, 1, true), 0, 0.84, 0);
  U(sph(0.165, 8, 6), 0, 1.07, 0.04, { s: [1, 1.2, 1] });
  U(frustum(0.52, 0.42, 0.24, 0.36, 0.24), 0, 0.72, -0.05);
  U(sph(0.18, 8, 3, 0, TAU, 0, PI / 2), 0, 1.13, 0.0, { s: [1.04, 0.9, 1.06] });
  for (const sd of [-1, 1]) U(box(0.11, 0.3, 0.05), sd * 0.17, 0.72, 0.14, { rx: -0.08 });
  if (o.crown === 'double') {
    const D = o.dark || '#6a4630';
    for (const sd of [-1, 1]) P(up, box(0.065, 0.03, 0.02), D, sd * 0.065, 1.1, 0.2);
    P(up, box(0.04, 0.07, 0.04), m, 0, 1.03, 0.22);
    P(up, box(0.09, 0.02, 0.02), D, 0, 0.97, 0.205);
    U(box(0.065, 0.15, 0.06), 0, 0.86, 0.17);
    U(cyl(0.165, 0.16, 0.16, 8), 0, 1.3, 0);
    U(box(0.3, 0.3, 0.07), 0, 1.42, -0.12);
    U(cyl(0.07, 0.13, 0.4, 8, 1, true), 0, 1.53, 0.0);
    U(sph(0.075, 6, 3), 0, 1.72, 0);
  }
  if (!o.broken) { f.add(up); return f; }
  // the fallen half: on its back at his feet, the stump left rough
  B(frustum(0.48, 0.2, 0.3, 0.44, 0.24), 0, 1.2, -0.14);
  B(box(0.22, 0.14, 0.2), 0.08, 1.45, -0.12, { rz: 0.4 });
  up.position.set(0.3, 0.2, 1.0); up.rotation.set(-PI / 2 + 0.08, PI - 0.35, 0, 'YXZ');
  f.add(up);
  return f;
}

// ---------- 1. the pyramids ----------
// Stepped courses of limestone with worn, chamfered corners. The world uses (8, 5.1) for Khufu, whose top is gone
// (a little platform with the surveyors' mast marking the old apex), (7.6, 4.9) for Khafre, who still wears a cap of
// smooth white casing stones, and (4, 2.6) for Menkaure, whose lowest courses are cased in red granite. A small gabled
// entrance sits on the north face (+z).
export function pyramid(base = 8, h = 5.1, kind = Math.abs(base - 7.6) < 0.05 ? 'khafre' : base < 5.5 ? 'menkaure' : 'khufu') {
  const b = base / 2, k = base / 8, r = rng(Math.round(base * 100 + h * 7));
  const g0b = b * 2 / 3, rr = b * 0.4;
  const solid = [];
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) solid.push([i * g0b, j * g0b, rr]);
  const g = g0(solid, [[0, 0, b * 0.9, h]]);
  const yTop = h * (kind === 'khafre' ? 0.74 : kind === 'menkaure' ? 0.93 : 0.955);
  const N = Math.max(8, Math.round(yTop * 5)), hc = yTop / N, S = y => b * (1 - y / h), TW = 2.4 * k;
  const ring = [];
  for (let i = 0; i <= N; i++) { const s = S(i * hc) * (i ? 1 - 0.014 * r() : 1); ring.push({ s, c: Math.min(s * 0.45, s * 0.035 + 0.05 + 0.1 * r() * k) }); }
  const oct = ({ s, c }) => [[s, -s + c], [s, s - c], [s - c, s], [-s + c, s], [-s, s - c], [-s, -s + c], [-s + c, -s], [s - c, -s]];
  // a course's outline: each long side cut into NS pieces so the course can follow the ground's curve along it
  const NS = Math.max(1, Math.round(base / 1.6));
  const outline = rg => { const o = oct(rg), pts = []; for (let q = 0; q < 8; q++) { const [ax, az] = o[q], [bx, bz] = o[(q + 1) % 8], n = q % 2 ? 1 : NS; for (let t = 0; t < n; t++) pts.push([ax + (bx - ax) * t / n, az + (bz - az) * t / n]); } return pts; };
  const rp = [], ru = [], gp = [], tp = [], UP = new V3(0, 1, 0), granite = kind === 'menkaure' ? 3 : 0;
  for (let i = 0; i < N; i++) {
    // the bottom course goes a little into the sand
    const y0 = i ? i * hc : -0.12, y1 = (i + 1) * hc, o = outline(ring[i]), M = o.length, row = r() * 8 | 0, v0 = row / 8 + 0.004, v1 = (row + 1) / 8 - 0.004;
    let along = r() * 4;
    for (let q = 0; q < M; q++) {
      const [ax, az] = o[q], [bx, bz] = o[(q + 1) % M], len = Math.hypot(bx - ax, bz - az), u0 = along / TW, u1 = (along + len) / TW;
      along += len;
      const out = new V3(ax + bx, 0, az + bz), P0 = [ax, y0, az], P1 = [bx, y0, bz], P2 = [bx, y1, bz], P3 = [ax, y1, az];
      const [pp, uu] = i < granite ? [gp, null] : [rp, ru];
      tri(pp, uu, P0, P1, P2, [u0, v0], [u1, v0], [u1, v1], out);
      tri(pp, uu, P0, P2, P3, [u0, v0], [u1, v1], [u0, v1], out);
    }
    if (i < N - 1) {
      const n = outline(ring[i + 1]);
      for (let q = 0; q < M; q++) {
        const a = o[q], c = o[(q + 1) % M], d = n[(q + 1) % M], e = n[q];
        tri(tp, null, [a[0], y1, a[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], 0, 0, 0, UP);
        tri(tp, null, [a[0], y1, a[1]], [d[0], y1, d[1]], [e[0], y1, e[1]], 0, 0, 0, UP);
      }
    } else for (let q = 1; q < M - 1; q++) tri(tp, null, [o[0][0], y1, o[0][1]], [o[q][0], y1, o[q][1]], [o[q + 1][0], y1, o[q + 1][1]], 0, 0, 0, UP);
  }
  // the planet curves away under a wide base (more than a unit at the Great Pyramid's corners): every point goes down
  // by the curve below it, so the courses follow the ground and the bottom one sits on the sand all the way round
  const sag = (x, z) => SR - Math.sqrt(SR * SR - x * x - z * z);
  for (const pp of [rp, gp, tp]) for (let i = 0; i < pp.length; i += 3) pp[i + 1] -= sag(pp[i], pp[i + 2]);
  P(g, geoOf(rp, ru), LIME());
  P(g, geoOf(tp), '#efd8a6');
  if (gp.length) P(g, geoOf(gp), '#b97862');
  if (kind === 'khafre') {
    const s = S(yTop) + 0.04 * k, ch = h - yTop + 0.02;
    P(g, new THREE.ConeGeometry(s * Math.SQRT2, ch, 4, 1).rotateY(PI / 4), '#f3e6c8', 0, yTop - 0.02 + ch / 2, 0);
    // the casing's ragged lower edge
    for (let q = 0; q < 10; q++) {
      const side = q % 4, t = (r() - 0.5) * 1.5 * s, d = s + 0.03 * k, w = (0.25 + r() * 0.3) * k;
      const [px, pz, ry] = [[t, d, 0], [d, t, PI / 2], [t, -d, PI], [-d, t, -PI / 2]][side];
      P(g, box(w, 0.13 * k, 0.12 * k), '#f3e6c8', px, yTop - 0.06 * k - sag(px, pz), pz, { ry });
    }
  } else if (kind === 'menkaure') {
    const s = S(yTop);
    P(g, new THREE.ConeGeometry(s * Math.SQRT2, h - yTop, 4, 1).rotateY(PI / 4), '#efd8a6', 0, yTop + (h - yTop) / 2, 0);
  } else {
    P(g, cyl(0.03 * k, 0.04 * k, h - yTop, 6), '#8a6a4a', 0, yTop + (h - yTop) / 2, 0);
    for (let q = 0; q < 3; q++) P(g, box(0.16 * k, 0.1 * k, 0.12 * k), '#e2c690', (r() - 0.5) * 0.2 * k, yTop + 0.05 * k, (r() - 0.5) * 0.2 * k, { ry: r() * 3 });
  }
  // the entrance: a dark doorway in a frame of big stones under a chevron of leaning slabs, lying in the north face
  // (the Great Pyramid's is 17 m up and 7.9 m east of the middle; east is -x)
  const ye = h * 0.12, xe = kind === 'khufu' ? -0.0343 * base : 0.3 * k, ze = b * (1 - ye / h) + b * hc / h, en = new THREE.Group();
  const face = (x, z) => Math.atan(h / b + z / Math.sqrt(SR * SR - x * x - z * z));   // the face's slope after the curve
  en.position.set(xe, ye - sag(xe, ze), ze); en.rotation.x = -(PI / 2 - face(xe, ze)); g.add(en);
  P(en, box(0.52 * k, 0.6 * k, 0.16 * k), '#f0d9a8', 0, 0.26 * k, 0);
  P(en, box(0.24 * k, 0.34 * k, 0.06 * k), '#3b2a1c', 0, 0.2 * k, 0.07 * k);
  for (const sd of [-1, 1]) {
    P(en, box(0.36 * k, 0.1 * k, 0.16 * k), '#f5e2b6', sd * 0.13 * k, 0.6 * k, 0.01, { rz: -sd * 0.6 });
    P(en, box(0.44 * k, 0.1 * k, 0.16 * k), '#ead19e', sd * 0.17 * k, 0.74 * k, -0.01, { rz: -sd * 0.6 });
  }
  if (kind === 'khufu') {
    // the way in today: the tunnel cut low in the middle of the north face, about 7 m up, with steps up the courses
    // to it and a little sign (made bigger than life, so an explorer can walk in)
    const yt = h * 0.048, zt = b * (1 - yt / h) + b * hc / h, tn = new THREE.Group();
    tn.position.set(0, yt - sag(0, zt), zt); tn.rotation.x = -(PI / 2 - face(0, zt)); g.add(tn);
    P(tn, box(0.95, 1.05, 0.2), '#e2c690', 0, 0.42, -0.02);
    P(tn, box(0.62, 0.8, 0.22), '#2a1d14', 0, 0.38, 0.01);
    for (let q = 0; q < 5; q++) P(tn, box(0.16 + r() * 0.1, 0.12, 0.2), '#d9bb84', (r() - 0.5) * 0.8, 0.84 + r() * 0.12, 0, { rz: (r() - 0.5) * 0.5 });
    const st = grp(g, 0, -sag(0, b + 0.4), b + 0.18);
    for (let q = 0; q < 4; q++) P(st, box(1.0, 0.12, 0.3), '#e8d3a4', 0, 0.06 + q * 0.1, 0.36 - q * 0.22);
    for (const sd of [-1, 1]) P(st, cyl(0.025, 0.025, 0.7, 6), '#7a5a3a', sd * 0.55, 0.45, 0.2);
    P(st, box(0.03, 0.03, 0.8), '#7a5a3a', 0.55, 0.78, 0.0, { rx: -0.45 });
    P(st, box(0.03, 0.03, 0.8), '#7a5a3a', -0.55, 0.78, 0.0, { rx: -0.45 });
  }
  return g;
}

// ---------- 2. the Great Sphinx ----------
// A lion lying with its paws stretched out in front (+z) and a calm human face in the striped nemes headcloth, its
// tail curled round the right haunch, carved from layered rock in a low enclosure; between its paws the Dream Stela.
export function sphinx() {
  const g = g0([[0, -1.7, 1.25], [0, -0.45, 1.25], [0, 0.7, 1.0], [0, 1.6, 0.6], [0, 2.15, 0.45]], [[0, -0.8, 1.0, 1.0], [0, 0.7, 0.55, 1.95]]);
  const M = SPHINX(), S = (geo, ...a) => P(g, projUV(geo, 1.4), M, ...a);
  const STONE = '#dcb47c', FACE = '#e8c48c', STR1 = '#efd6a2', STR2 = '#c08f58', DARK = '#4a3222';
  // bedrock bed and a low enclosure wall (open in front)
  P(g, box(2.5, 0.08, 5.2), '#d4b480', 0, 0.04, -0.2);
  for (const sd of [-1, 1]) S(box(0.24, 0.28, 4.4), sd * 1.3, 0.14, -0.6);
  S(box(2.84, 0.28, 0.24), 0, 0.14, -2.82);
  // body: a long side profile, extruded and rounded
  const pr = new THREE.Shape();
  pr.moveTo(-2.05, 0.15); pr.quadraticCurveTo(-2.28, 0.18, -2.22, 0.5); pr.quadraticCurveTo(-2.16, 0.74, -1.8, 0.76);
  pr.quadraticCurveTo(-1.0, 0.68, -0.2, 0.76); pr.quadraticCurveTo(0.3, 0.8, 0.5, 0.92); pr.lineTo(0.7, 0.92);
  pr.quadraticCurveTo(0.88, 0.62, 0.78, 0.36); pr.quadraticCurveTo(0.7, 0.15, 0.4, 0.15); pr.closePath();
  const body = new THREE.ExtrudeGeometry(pr, { depth: 0.72, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14, bevelSegments: 2, curveSegments: 4 });
  body.translate(0, 0, -0.36).rotateY(-PI / 2);
  S(body, 0, 0, 0);
  // haunches and hind paws folded along the sides, elbows, front legs and paws stretched out
  for (const sd of [-1, 1]) {
    S(sph(1, 10, 7), sd * 0.52, 0.38, -1.45, { s: [0.24, 0.34, 0.7] });
    S(sph(1, 8, 5), sd * 0.6, 0.12, -0.7, { s: [0.14, 0.11, 0.36] });
    S(sph(1, 9, 6), sd * 0.4, 0.36, 0.55, { s: [0.22, 0.3, 0.38] });
    S(new THREE.CapsuleGeometry(0.16, 1.2, 3, 8).rotateX(PI / 2), sd * 0.36, 0.16, 1.35, { s: [1, 0.95, 1] });
    S(sph(1, 9, 6), sd * 0.36, 0.14, 2.02, { s: [0.2, 0.14, 0.22] });
    for (let t = -1; t <= 1; t++) P(g, box(0.014, 0.08, 0.04), '#b88a58', sd * 0.36 + t * 0.07, 0.15, 2.215);
  }
  const tail = new THREE.CatmullRomCurve3([new V3(-0.25, 0.5, -2.3), new V3(-0.68, 0.36, -2.1), new V3(-0.8, 0.2, -1.5), new V3(-0.78, 0.12, -1.0)]);
  P(g, new THREE.TubeGeometry(tail, 10, 0.05, 5), STONE);
  P(g, sph(0.08, 6, 4), STONE, -0.78, 0.13, -0.95);
  // the head: a calm face framed by the striped nemes headcloth, whose wings flare out over the shoulders and whose
  // lappets hang down over the chest
  const RING = [[1.38, 0.38], [1.46, 0.38], [1.54, 0.375], [1.62, 0.365], [1.7, 0.345], [1.78, 0.31], [1.86, 0.25], [1.94, 0.12]];
  for (let i = 0; i < RING.length - 1; i++) {
    const [ya, ra] = RING[i], [yb, rb] = RING[i + 1];
    P(g, cyl(rb, ra, yb - ya, 14), i % 2 ? STR2 : STR1, 0, (ya + yb) / 2, 0.6);
  }
  for (let i = 0; i < 5; i++) P(g, box(0.8 + i * 0.045, 0.075, 0.44), i % 2 ? STR1 : STR2, 0, 1.34 - i * 0.075, 0.57);
  for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) P(g, box(0.17, 0.075, 0.1), i % 2 ? STR1 : STR2, sd * 0.3, 1.1 - i * 0.075, 1.0 + i * 0.006);
  P(g, cyl(0.07, 0.1, 0.5, 6), STR1, 0, 1.2, 0.2, { rx: 0.35 });
  P(g, sph(1, 16, 12), FACE, 0, 1.43, 0.86, { s: [0.27, 0.33, 0.2] });
  P(g, box(0.52, 0.06, 0.12), STR2, 0, 1.68, 0.95, { rx: -0.35 });
  // a calm face: almond eyes, brows, a worn nose, a little smile, ears in front of the headcloth
  for (const sd of [-1, 1]) {
    P(g, sph(0.05, 8, 5), DARK, sd * 0.1, 1.47, 1.035, { s: [1.35, 0.72, 0.45] });
    P(g, sph(0.014, 5, 4), '#fff6e0', sd * 0.1 + 0.02, 1.485, 1.055);
    P(g, box(0.14, 0.022, 0.04), '#a87a4c', sd * 0.1, 1.545, 1.025, { rz: sd * -0.14 });
    P(g, sph(1, 7, 5), FACE, sd * 0.275, 1.44, 0.84, { s: [0.04, 0.085, 0.065] });
  }
  P(g, sph(1, 6, 4), '#dfb47c', 0, 1.4, 1.05, { s: [0.035, 0.065, 0.035], rx: -0.3 });
  S(sph(1, 10, 6), 0, 0.6, 0.86, { s: [0.48, 0.42, 0.2] });
  P(g, new THREE.TorusGeometry(0.06, 0.013, 4, 8, PI), '#8a5e3a', 0, 1.31, 1.035, { rz: PI, rx: 0.3 });
  // the Dream Stela between the paws
  const st = grp(g, 0, 0, 1.55);
  P(st, projUV(box(0.34, 0.45, 0.08), 1.2, 0.6, 0.1, 0.2), RELIEF(), 0, 0.27, 0);
  P(st, projUV(cyl(0.17, 0.17, 0.08, 10, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), 1.2, 0.6, 0.1, 0.2), RELIEF(), 0, 0.495, 0);
  return g;
}

// ---------- 3. obelisk ----------
// A tall tapering shaft of pink granite with a column of carved glyphs on every face, on a stepped plinth, under a
// gilded pyramidion. The pyramidion has its own material and stays out of the baked mesh: userData.tip, so the game
// can light it up.
export function obelisk(h = 5) {
  const k = h / 5, g = g0([[0, 0, 0.62 * k]], [[0, 0, 0.45 * k, h]]);
  P(g, frustum(1.15 * k, 0.24 * k, 1.15 * k, 1.05 * k, 1.05 * k), '#c9ae80', 0, 0, 0);
  P(g, frustum(0.82 * k, 0.3 * k, 0.82 * k, 0.74 * k, 0.74 * k), '#d8bf92', 0, 0.24 * k, 0);
  P(g, box(0.62 * k, 0.04 * k, 0.62 * k), '#b99e72', 0, 0.56 * k, 0);
  const y0 = 0.58 * k, tipH = 0.42 * k, sh = h - y0 - tipH, rb = 0.27 * k, rt = 0.18 * k;
  const shaft = new THREE.CylinderGeometry(rt * Math.SQRT2, rb * Math.SQRT2, sh, 4, 1, true).rotateY(PI / 4);
  P(g, scaleUV(shaft, 4, sh / (2.1 * k)), GRANITE(), 0, y0 + sh / 2, 0);
  const tip = live(P(g, new THREE.ConeGeometry(rt * Math.SQRT2, tipH, 4).rotateY(PI / 4), soft({ color: '#ecc458', metalness: 0.35, roughness: 0.35 }), 0, y0 + sh + tipH / 2, 0));
  g.userData.tip = tip;
  return g;
}

// ---------- shared temple parts ----------
// a pylon: two battered towers with reliefs, a cornice and flagstaffs, either side of a gateway (centred on x = 0,
// front face at z = 0 going back to -D). Returns the towers' centres for the solids.
function pylon(g, W, H, D, gate, o = {}) {
  const jw = o.jamb || 0.4, tw = (W - gate) / 2 - jw, tx = gate / 2 + jw + tw / 2, bat = H * 0.09, R = RELIEF();
  for (const sd of [-1, 1]) {
    const f = grp(g, sd * tx, 0, -D / 2);
    P(f, projUV(frustum(tw, H, D, tw - 2 * bat, D - 2 * bat * 0.6), 3.6, 1.8, sd * 0.3, 0.05), R);
    P(f, frustum(tw - 2 * bat + 0.04, 0.08, D - 1.2 * bat + 0.04), '#c9a46c', 0, H - 0.02, 0);
    P(f, frustum(tw - 2 * bat, 0.32, D - 1.2 * bat, tw - 2 * bat + 0.36, D - 1.2 * bat + 0.36), '#e2c58e', 0, H + 0.06, 0);
    P(f, box(tw - 2 * bat + 0.36, 0.06, D - 1.2 * bat + 0.36), '#c99f63', 0, H + 0.41, 0);
    if (o.flags) for (const fx of [-0.28, 0.28]) {
      const px = fx * tw, top = H + 0.9, pz = D / 2 + 0.1;
      P(f, cyl(0.035, 0.05, top, 6), '#8a6440', px, top / 2, pz);
      P(f, box(0.5, 0.26, 0.03), fx < 0 ? '#d84f3c' : '#3f7fc0', px + sd * 0.27, top - 0.18, pz, { rz: sd * 0.08 });
    }
  }
  // the gateway: jambs, a lintel with a winged sun, a cornice, and the dark passage
  const gh = o.gateH || H * 0.72, ph = gh - 0.55, zf = -D / 2 + D * 0.43;
  for (const sd of [-1, 1]) P(g, projUV(box(jw, gh, D * 0.86), 3.6, 1.8), R, sd * (gate / 2 + jw / 2), gh / 2, -D / 2);
  P(g, projUV(box(gate + 0.02, gh - ph, D * 0.86), 3.6, 1.8), R, 0, ph + (gh - ph) / 2, -D / 2);
  P(g, frustum(gate + 2 * jw, 0.26, D * 0.86, gate + 2 * jw + 0.3, D * 0.86 + 0.3), '#e2c58e', 0, gh, -D / 2);
  P(g, sph(0.11, 8, 5), '#d9a441', 0, ph + 0.27, zf + 0.02, { s: [1, 0.9, 0.35] });
  for (const sd of [-1, 1]) P(g, box(0.34, 0.08, 0.03), '#4f86c0', sd * 0.25, ph + 0.29, zf + 0.015, { rz: sd * 0.12 });
  P(g, box(gate, 0.02, D * 0.86), '#a88a60', 0, 0.01, -D / 2);
  return tx;
}
// a column standing on y, s tall to the top of its abacus: a fat shaft (carved, on the relief material), a painted
// band, and an open papyrus capital (or a closed bud). Returns the height of its top.
function column(g, x, z, s, r, open = true, paint = '#4f86c0', y = 0) {
  const sh = s * 0.74, capH = s * 0.16, ab = s * 0.06, y1 = y + 0.1 + sh;
  P(g, cyl(r * 1.25, r * 1.3, 0.1, 8), '#d6b781', x, y + 0.05, z);
  P(g, scaleUV(cyl(r * 0.92, r, sh, 8, 1, true), 2, sh / 1.6, x * 0.13, z * 0.11), RELIEF(), x, y + 0.1 + sh / 2, z);
  P(g, cyl(r * 0.94, r * 0.94, s * 0.05, 8, 1, true), paint, x, y1 - s * 0.04, z);
  P(g, open ? cyl(r * 1.75, r * 0.9, capH, 8, 1, true) : cyl(r * 0.8, r * 1.2, capH, 8, 1, true), '#e6c992', x, y1 + capH / 2, z);
  P(g, box(r * (open ? 2.4 : 1.7), ab, r * (open ? 2.4 : 1.7)), '#d9b880', x, y1 + capH + ab / 2, z);
  return y1 + capH + ab;
}
// a ram-headed sphinx on its plinth, facing +z in its own frame, a little king standing between its paws
function ramSphinx(g, x, z, ry) {
  const f = grp(g, x, 0, z, 1, ry), ST = '#d3b07a';
  P(f, box(0.46, 0.22, 0.96), '#c4a171', 0, 0.11, 0);
  P(f, sph(1, 6, 4), ST, 0, 0.36, -0.1, { s: [0.19, 0.16, 0.37] });
  P(f, box(0.3, 0.1, 0.32), ST, 0, 0.27, 0.28);
  P(f, box(0.2, 0.22, 0.16), ST, 0, 0.5, 0.18);
  P(f, sph(1, 6, 4), ST, 0, 0.62, 0.3, { s: [0.1, 0.11, 0.16], rx: 0.35 });
  for (const sd of [-1, 1]) P(f, new THREE.TorusGeometry(0.055, 0.022, 3, 5, PI * 1.5), '#c09a64', sd * 0.1, 0.62, 0.26, { ry: sd * PI / 2, rz: 0.5 });
  P(f, box(0.08, 0.2, 0.07), '#c9a46c', 0, 0.32, 0.4);
}

// ---------- 4. Karnak ----------
// The great temple of Amun: an avenue of ram-headed sphinxes (z ≈ 4.5 to 8, walkable down the middle) leads to the
// huge first pylon with its flagstaffs; through its gate an open court with the lone column of Taharqa's kiosk and a
// standing colossus, then the hypostyle hall's forest of fat columns (tall open-papyrus columns down the middle aisle,
// shorter bud columns either side) under stone beams, and behind it an obelisk. About 11 × 4.6 × 9, plus the avenue.
export function karnak() {
  const g = g0([], [[0, -3.95, 0.5, 5.4], ...[1.6, 2.6, 3.6, 4.6].flatMap(x => [[-x, 3.85, 0.68, 4.6], [x, 3.85, 0.68, 4.6]])]);
  const solid = g.userData.solid, Wm = WALL();
  // the processional floor
  P(g, box(1.3, 0.03, 12.2), '#e0c89a', 0, 0.015, 1.9);
  // the avenue of rams
  for (let i = 0; i < 4; i++) {
    const z = 5.1 + i * 0.92;
    for (const sd of [-1, 1]) { ramSphinx(g, sd * 1.15, z, -sd * PI / 2); solid.push([sd * 1.2, z, 0.38]); }
  }
  // first pylon: front face at z = 4.5
  pylon(grp(g, 0, 0, 4.5), 11, 4.2, 1.3, 1.2, { flags: true, gateH: 3.1 });
  for (const sd of [-1, 1]) {
    for (const x of [1.55, 2.55, 3.55, 4.55]) solid.push([sd * x, 3.85, 0.68]);
    solid.push([sd * 0.85, 3.85, 0.25]);
  }
  // the court: side walls, Taharqa's column and a standing colossus
  for (const sd of [-1, 1]) {
    P(g, projUV(box(0.4, 1.7, 2.8), 2, 2), Wm, sd * 4.9, 0.85, 1.8);
    P(g, projUV(box(1.25, 1.7, 0.4), 2, 2), Wm, sd * 4.48, 0.85, 0.6);
    for (const z of [0.7, 1.7, 2.7]) solid.push([sd * 4.9, z, 0.5]);
  }
  column(g, -2.0, 2.0, 3.3, 0.3, true, '#c0563f');
  solid.push([-2.0, 2.0, 0.42]);
  P(g, box(0.7, 0.4, 0.8), '#cfae7c', 2.0, 0.2, 1.7);
  statue(g, 2.0, 0.4, 1.75, 2.2, '#c9a372', 'osiris');
  statue(g, 2.0, 0.4, 2.0, 0.75, '#c9a372', 'queen');
  solid.push([2.0, 1.75, 0.5]);
  // the hypostyle hall
  const ROWS = [0.3, -0.75, -1.8, -2.85], NAVE = 0.95, SIDE = [2.15, 3.3];
  const tops = [];
  for (const z of ROWS) {
    for (const sd of [-1, 1]) {
      tops[0] = column(g, sd * NAVE, z, 3.4, 0.3, true, z === ROWS[0] ? '#4f86c0' : '#c0563f');
      solid.push([sd * NAVE, z, 0.33]);
      for (const x of SIDE) { tops[1] = column(g, sd * x, z, 2.45, 0.24, false, '#5aa58a'); solid.push([sd * x, z, 0.28]); }
    }
  }
  // stone beams on the columns, roof slabs over parts of the side aisles, a clerestory grille along the middle
  const z0 = ROWS[0] + 0.35, z1 = ROWS[3] - 0.35, zl = z0 - z1, zc = (z0 + z1) / 2;
  for (const sd of [-1, 1]) {
    P(g, box(0.5, 0.26, zl), '#dcbc86', sd * NAVE, tops[0] + 0.13, zc);
    for (const x of SIDE) P(g, box(0.42, 0.22, zl), '#dcbc86', sd * x, tops[1] + 0.11, zc);
    for (const [za, zb] of [[ROWS[0], ROWS[1]], [ROWS[2], ROWS[3]]]) P(g, box(1.6, 0.12, za - zb + 0.5), '#cfae78', sd * (SIDE[0] + SIDE[1]) / 2, tops[1] + 0.28, (za + zb) / 2);
    P(g, box(0.9, 0.12, ROWS[1] - ROWS[2] + 0.5), '#cfae78', sd * (NAVE + SIDE[0]) / 2, tops[1] + 0.28, (ROWS[1] + ROWS[2]) / 2);
    P(g, box(0.12, 0.62, zl - 0.2), '#c9a46c', sd * (NAVE + 0.32), tops[1] + 0.6, zc);
  }
  P(g, box(NAVE * 2 + 0.5, 0.2, 1.3), '#d4b47c', 0, tops[0] + 0.36, (ROWS[2] + ROWS[3]) / 2);
  // the hall's walls: ruined to uneven heights so the columns show; a gateway in the back wall
  const wall = (x, z, w, d, h) => P(g, projUV(box(w, h, d), 2, 2, x * 0.2, 0), Wm, x, h / 2, z);
  for (const sd of [-1, 1]) {
    [[0.25, 2.2], [-0.95, 1.6], [-2.1, 2.0], [-3.05, 1.4]].forEach(([z, h], i) => wall(sd * 4.05, z, 0.4, 1.2 - (i === 3 ? 0.5 : 0), h));
    for (const z of [0.2, -0.9, -2.0, -3.0]) solid.push([sd * 4.05, z, 0.5]);
    [[0.95, 2.3], [2.0, 1.8], [3.25, 1.5]].forEach(([x, h]) => wall(sd * x, -3.55, 1.15, 0.4, h));
    for (const x of [1.0, 1.9, 2.8, 3.7]) solid.push([sd * x, -3.55, 0.45]);
  }
  P(g, box(1.7, 0.3, 0.5), '#e2c58e', 0, 2.45, -3.55);
  // the obelisk in the back court
  const ob = obelisk(5.4); ob.position.set(0, 0, -3.95); g.add(ob);
  solid.push([0, -3.95, 0.66]);
  return g;
}

// ---------- 5. the Colossi of Memnon ----------
// Two weathered seated giants on worn plinths, side by side at x = ±1.6, with the small standing figures of the
// queen and the king's mother beside their legs. Their faces are worn smooth by three thousand years of sand and wind.
export function memnon() {
  const g = g0([[-1.6, 0.35, 0.8], [-1.6, -0.45, 0.75], [1.6, 0.35, 0.8], [1.6, -0.45, 0.75]], [[-1.6, 0, 0.85, 3], [1.6, 0, 0.85, 3]]);
  const M = QUARTZ();
  for (const [i, sd] of [[0, -1], [1, 1]]) {
    const x = sd * 1.6;
    P(g, projUV(frustum(1.3, 0.42, 1.75, 1.22, 1.67), 1.3), M, x, 0, 0);
    P(g, box(1.36, 0.06, 1.8), '#b8936c', x, 0.03, 0);
    seated(g, x, 0.42, -0.15, 1.02, M, { crown: 'nemes', back: true, tw: 1.12 });
    for (const s2 of [-1, 1]) statue(g, x + s2 * 0.4, 0.42, 0.44, 0.72, '#caa078', 'queen');
    // a few fallen chips at the foot of the plinth
    const r = rng(17 + i);
    for (let q = 0; q < 3; q++) P(g, box(0.22, 0.14, 0.18), '#c39a70', x + (r() - 0.5) * 1.2, 0.07, 0.95 + r() * 0.3, { ry: r() * 3 });
  }
  return g;
}

// ---------- 6. Philae ----------
// The temple of Isis on its island quay: the first pylon carved with big figures, a court lined with colonnades of
// painted flower capitals and a smaller second pylon behind; to the +x side Trajan's Kiosk, an open pavilion of tall
// columns joined by low screen walls. About 7 × 2.9 × 5.
export function philae() {
  const g = g0([], [[-2.6, 1.9, 0.75, 2.9], [-1.75, 1.9, 0.6, 2.9], [-0.25, 1.9, 0.6, 2.9], [0.6, 1.9, 0.75, 2.9], [-2.0, -2.0, 0.7, 2.3], [0.0, -2.0, 0.7, 2.3]]);
  const solid = g.userData.solid, Wm = WALL();
  // the quay it stands on: a low stone terrace with a step down at the front
  P(g, projUV(box(7.2, 0.16, 5.2), 2, 2), Wm, 0, 0.08, 0);
  P(g, box(7.0, 0.08, 0.3), '#e0c89a', 0, 0.04, 2.72);
  // the temple of Isis, on the -x side
  const T = grp(g, -1.0, 0.16, 2.3);
  pylon(T, 4.9, 2.6, 0.8, 0.8, { jamb: 0.25, gateH: 1.95 });
  for (const sd of [-1, 1]) for (const x of [0.8, 1.55, 2.2]) solid.push([-1.0 + sd * x, 1.9, 0.45]);
  // the court's colonnades: painted flower capitals under a roof of slabs
  const CAPS = ['#5aa58a', '#4f86c0', '#d9a441'];
  for (const sd of [-1, 1]) {
    const cx = -1.0 + sd * 1.75;
    [0.95, 0.15, -0.65].forEach((z, i) => {
      const top = column(g, cx, z, 1.75, 0.15, true, CAPS[(i + (sd > 0 ? 1 : 0)) % 3], 0.16);
      if (i === 0) P(g, box(0.72, 0.16, 2.2), '#dcbc86', cx + sd * 0.2, top + 0.08, 0.15);
      solid.push([cx, z, 0.22]);
    });
    P(g, projUV(box(0.25, 1.75, 2.3), 2, 2), Wm, cx + sd * 0.42, 0.16 + 0.875, 0.15);
    for (const z of [0.85, 0.15, -0.55]) solid.push([cx + sd * 0.42, z, 0.3]);
  }
  // the second pylon and the sanctuary roof behind it
  const T2 = grp(g, -1.0, 0.16, -1.55);
  pylon(T2, 3.4, 2.1, 0.6, 0.6, { jamb: 0.25, gateH: 1.55 });
  P(g, projUV(box(2.4, 1.5, 0.5), 2, 2), Wm, -1.0, 0.16 + 0.75, -2.3);
  for (const x of [-2.2, -1.5, -0.5, 0.2]) solid.push([x, -2.2, 0.5]);
  // Trajan's Kiosk
  const K = grp(g, 2.5, 0.16, 0.3), KX = 0.72, KZ = [-1.1, -0.37, 0.37, 1.1];
  P(K, box(1.85, 0.1, 2.7), '#e3cc9e', 0, 0.05, 0);
  let kt = 0;
  for (const sd of [-1, 1]) for (const z of KZ) {
    const f = grp(K, sd * KX, 0.1, z);
    P(f, cyl(0.12, 0.13, 0.08, 8), '#d6b781', 0, 0.04, 0);
    P(f, cyl(0.1, 0.11, 1.55, 8, 1, true), '#e6cb96', 0, 0.85, 0);
    P(f, cyl(0.2, 0.1, 0.2, 8), '#5aa58a', 0, 1.72, 0);
    P(f, cyl(0.24, 0.2, 0.12, 8), '#e6c992', 0, 1.88, 0);
    P(f, box(0.22, 0.42, 0.22), '#e8cf9c', 0, 2.15, 0);
    kt = 0.1 + 2.36;
    solid.push([2.5 + sd * KX, 0.3 + z, 0.16]);
  }
  for (const sd of [-1, 1]) {
    for (let i = 0; i < 3; i++) P(K, box(0.12, 0.75, 0.62), '#e2c592', sd * KX, 0.1 + 0.375, (KZ[i] + KZ[i + 1]) / 2);
    P(K, box(0.3, 0.3, 2.62), '#e8cf9c', sd * KX, kt + 0.15, 0);
    P(K, box(0.4, 0.12, 2.75), '#dcbc86', sd * KX, kt + 0.36, 0);
    P(K, box(1.74, 0.3, 0.3), '#e8cf9c', 0, kt + 0.15, sd * 1.16);
    P(K, box(1.88, 0.12, 0.42), '#dcbc86', 0, kt + 0.36, sd * 1.16);
    for (const sx of [-1, 1]) P(K, box(0.12, 0.75, 0.22), '#e2c592', sx * KX, 0.1 + 0.375, sd * 1.22);
  }
  return g;
}

// ---------- 7. Abu Simbel ----------
// The Great Temple cut into a sandstone cliff (about 10 wide and 5.5 tall, its rock going back into -z): four seated
// colossi of Ramesses II in the double crown, the second from the left broken with its upper half lying at its feet,
// a doorway in the middle under the falcon-headed god in his niche, small family statues by the giants' legs and a
// row of baboons greeting the sun along the top. To the +x side, the smaller temple of Nefertari with six standing
// statues between buttresses. The front faces the lake (+z).
export function abuSimbel() {
  const g = g0([], [[-1.4, -2.0, 3.4, 5.5], [3.3, -1.9, 2.0, 4.4]]);
  const solid = g.userData.solid, M = CLIFF(), ST = '#e2a468', DK = '#2e1f16';
  // the cliff: a box pulled into a rocky, rounded hill, highest over the great temple
  const W = 10.6, D = 4.6, cl = box(W, 1, D, 12, 3, 4).translate(0, 0.5, -D / 2 - 0.05), p = cl.attributes.position, v = new V3();
  const top = x => x < -4.7 ? 3.4 + 2.1 * Math.max(0, (x + 5.3) / 0.6) : x < 2.0 ? 5.5 : x < 4.6 ? 4.4 : 4.4 - 1.6 * (x - 4.6) / 0.7;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const back = Math.min(1, -v.z / D), H = top(Math.max(-5.3, Math.min(5.3, v.x))) * (1 - 0.45 * back * back);
    const n = noise3(v.x * 0.9 + 3, v.y * 2.3, v.z * 0.9) - 0.5, front = v.z > -0.2, end = Math.abs(v.x) > 5.2, rear = v.z < -D;
    const y = v.y * (H + (v.y > 0.99 ? n * 0.6 : 0));
    // the sides and back bulge a little and lean in towards the top, like a weathered hill
    const out = front ? 0 : n * 0.5 * Math.sin(PI * Math.min(1, v.y)), lean = v.y * 0.75;
    p.setXYZ(i, v.x + (end ? out - Math.sign(v.x) * lean : 0), y, v.z + (v.y > 0.99 && front ? -0.15 : 0) + (front ? 0 : out * 0.4) + (rear ? lean : 0));
  }
  cl.computeVertexNormals();
  P(g, projUV(cl, 3.2, 2.2), M);
  for (const [x, z, r] of [[-4.4, -1.0, 1.1], [-2.6, -1.0, 1.1], [-0.8, -1.0, 1.1], [1.0, -1.0, 1.1], [2.8, -1.0, 1.1], [4.5, -1.0, 1.1],
    [-3.9, -3.3, 1.4], [-1.3, -3.3, 1.4], [1.3, -3.3, 1.4], [3.9, -3.3, 1.4]]) solid.push([x, z, r]);
  // the Great Temple's facade: battered, crowned by a cornice, a band of glyphs and the baboons
  const FX = -1.4, FW = 6.4;
  P(g, projUV(frustum(FW, 5.0, 0.7, FW - 0.4, 0.4), 3.2, 2.2, 0.3, 0), M, FX, 0, 0.0);
  P(g, projUV(box(FW - 0.5, 0.36, 0.08), 2.4, 1.2, 0, 0.62), RELIEF(), FX, 4.42, 0.2);
  P(g, box(FW - 0.3, 0.12, 0.3), '#d6955a', FX, 4.66, 0.12);
  for (let i = 0; i < 14; i++) {
    const bx = FX - FW / 2 + 0.55 + i * (FW - 1.1) / 13;
    P(g, box(0.17, 0.22, 0.13), ST, bx, 4.83, 0.14);
    P(g, sph(0.075, 5, 3), ST, bx, 5.0, 0.16);
    P(g, box(0.2, 0.04, 0.04), ST, bx, 4.98, 0.24);
  }
  // the doorway and the falcon-headed sun god in his niche above it
  P(g, box(1.15, 1.85, 0.1), '#c98b52', FX, 0.925, 0.33);
  P(g, box(0.82, 1.6, 0.12), DK, FX, 0.8, 0.36);
  P(g, box(0.9, 1.4, 0.12), '#b3703e', FX, 2.85, 0.3);
  statue(g, FX, 2.15, 0.36, 1.25, ST, 'falcon');
  // the four colossi; the second from the left is broken
  const CX = [FX - 2.4, FX - 0.8, FX + 0.8, FX + 2.4], CS = 1.45;
  CX.forEach((x, i) => {
    seated(g, x, 0, 0.42, CS, M, { crown: 'double', broken: i === 1, dark: '#7a4a2a' });
    solid.push([x, 1.1, 0.78]);
    statue(g, x, 0, 0.42 + 0.7 * CS, 0.72, ST, i % 2 ? 'queen' : 'king');
    statue(g, x + (i < 2 ? -0.47 : 0.47) * CS, 0, 0.42 + 0.45 * CS, 0.95, ST, i % 2 ? 'king' : 'queen');
  });
  solid.push([CX[1] + 0.3, 2.2, 0.5], [CX[1] - 0.05, 3.05, 0.45], [CX[1] - 0.35, 3.85, 0.42]);
  // Nefertari's temple: a smaller battered facade, six standing statues between buttresses, a doorway in the middle
  const NX = 3.3, NW = 3.0, NH = 3.1;
  P(g, projUV(frustum(NW, NH, 0.5, NW - 0.2, 0.3), 3.2, 2.2, 0.6, 0), M, NX, 0, 0.0);
  P(g, box(NW - 0.1, 0.12, 0.34), '#d6955a', NX, NH - 0.08, 0.1);
  P(g, box(0.42, 0.95, 0.1), DK, NX, 0.475, 0.26);
  P(g, box(0.56, 1.05, 0.06), '#c98b52', NX, 0.525, 0.24);
  for (const sd of [-1, 1]) {
    for (const bx of [0.29, 0.71, 1.13, 1.5]) P(g, frustum(0.11, NH - 0.25, 0.52, 0.11, 0.3), '#dd9c60', NX + sd * bx, 0, 0.15);
    [0.5, 0.92, 1.32].forEach((sx, i) => statue(g, NX + sd * sx, 0.05, 0.36, 2.15, ST, i === 1 ? 'queen' : 'king'));
  }
  for (const x of [NX - 1.0, NX, NX + 1.0]) solid.push([x, 0.3, 0.6]);
  return g;
}

// ---------- 8. the Citadel of Qaitbay ----------
// A square keep with round corner turrets, small arched windows and a crenellated top, inside a lower curtain wall
// with round towers at its corners and middles. The gate, between two towers, is on the +z side and leads into the
// courtyard round the keep. Pale sandstone, about 6 × 3.4 × 6.
export function qaitbay() {
  const g = g0([], [[0, 0, 1.9, 3.4]]);
  const solid = g.userData.solid, M = PALE(), CAP = '#efe0bc', DK = '#3a2c22', H = 1.3, Wd = 0.32, E = 2.85;
  const wallUV = geo => projUV(geo, 1.7, 1.7);
  const merlons = (f, len, y, along = 'x', step = 0.36) => {
    const n = Math.floor(len / step);
    for (let i = 0; i < n; i++) { const t = -len / 2 + (i + 0.5) * len / n; P(f, box(along === 'x' ? 0.17 : 0.22, 0.2, along === 'x' ? 0.22 : 0.17), CAP, along === 'x' ? t : 0, y + 0.1, along === 'x' ? 0 : t); }
  };
  const tower = (x, z, r, h, n = 7) => {
    const f = grp(g, x, 0, z);
    P(f, wallUV(cyl(r, r * 1.08, h, 10)), M, 0, h / 2, 0);
    P(f, cyl(r * 1.08, r * 1.05, 0.08, 10), CAP, 0, h + 0.04, 0);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; P(f, box(0.15, 0.2, 0.12), CAP, Math.cos(a) * r * 0.95, h + 0.18, Math.sin(a) * r * 0.95, { ry: -a }); }
    P(f, box(0.08, 0.2, 0.04), DK, 0, h * 0.6, r * 1.02);
    return f;
  };
  // the curtain wall, with its gate gap on the +z side
  P(g, box(6.2, 0.04, 6.2), '#e6d6b0', 0, 0.02, 0);
  for (const sd of [-1, 1]) {
    const f = grp(g, sd * E, 0, 0);
    P(f, wallUV(box(Wd, H, 2 * E)), M, 0, H / 2, 0);
    merlons(f, 2 * E - 0.6, H, 'z');
    if (sd > 0) { const b = grp(g, 0, 0, -E); P(b, wallUV(box(2 * E, H, Wd)), M, 0, H / 2, 0); merlons(b, 2 * E - 0.6, H, 'x'); }
    const fr = grp(g, sd * (E + 0.95) / 2, 0, E);
    P(fr, wallUV(box(E - 0.95, H, Wd)), M, 0, H / 2, 0);
    merlons(fr, E - 1.45, H, 'x');
    for (let i = 0; i < 8; i++) {
      const t = -E + 0.35 + i * (2 * E - 0.7) / 7;
      solid.push([sd * E, t, 0.42]);
      if (sd > 0) solid.push([t, -E, 0.42]);
      if (Math.abs(t) > 1.0) solid.push([t, E, 0.42]);
    }
  }
  for (const [x, z] of [[-E, -E], [E, -E], [-E, E], [E, E]]) { tower(x, z, 0.5, 1.75, 8); solid.push([x, z, 0.55]); }
  for (const [x, z] of [[-E, 0], [E, 0], [0, -E]]) { tower(x, z, 0.38, 1.5, 6); solid.push([x, z, 0.42]); }
  // the gate: two round towers and a dark arched doorway with a striped arch
  for (const sd of [-1, 1]) { tower(sd * 0.95, E + 0.05, 0.42, 1.85, 7); solid.push([sd * 0.95, E + 0.05, 0.42]); }
  P(g, wallUV(box(1.4, 1.6 - 1.1, 0.5)), M, 0, 1.1 + 0.25, E);
  P(g, box(1.46, 0.08, 0.56), CAP, 0, 1.64, E);
  P(g, box(1.06, 0.02, 0.5), '#cdb88f', 0, 0.05, E);
  for (let i = 0; i < 5; i++) P(g, box(0.14, 0.12, 0.06), i % 2 ? '#b8573f' : '#f2e6c8', -0.28 + i * 0.14, 1.02, E + 0.26);
  // the keep: four storeys of pale stone, round turrets at the corners, rows of small arched windows
  const K = 1.35, KH = 3.0;
  P(g, wallUV(frustum(2 * K, KH, 2 * K, 2 * K - 0.12, 2 * K - 0.12)), M, 0, 0, 0);
  P(g, box(2 * K - 0.02, 0.08, 2 * K - 0.02), CAP, 0, KH + 0.02, 0);
  for (const a of [0, 1, 2, 3]) {
    const f = grp(g, 0, 0, 0, 1, a * PI / 2);
    merlons(grp(f, 0, 0, K - 0.1), 2 * K - 0.8, KH + 0.04, 'x', 0.34);
    for (const y of [1.3, 2.25]) for (const x of [-0.55, 0, 0.55]) {
      if (a === 0 && y === 1.3 && x === 0) continue;
      P(f, box(0.16, 0.3, 0.05), DK, x, y, K - 0.03);
      P(f, cyl(0.08, 0.08, 0.05, 8, 1, false, 0, PI).rotateX(PI / 2), DK, x, y + 0.15, K - 0.03, { rz: PI / 2 });
    }
  }
  for (const [x, z] of [[-K, -K], [K, -K], [-K, K], [K, K]]) {
    const f = tower(x, z, 0.36, 3.25, 6);
    P(f, sph(0.3, 8, 4, 0, TAU, 0, PI / 2), CAP, 0, 3.43, 0);
  }
  // the keep's door, up a few steps, under a striped arch
  P(g, box(0.5, 0.75, 0.06), DK, 0, 0.62, K + 0.01);
  P(g, cyl(0.25, 0.25, 0.06, 10, 1, false, 0, PI).rotateX(PI / 2), DK, 0, 1.0, K + 0.01, { rz: PI / 2 });
  for (let i = 0; i < 7; i++) { const a = PI * (i + 0.5) / 7; P(g, box(0.1, 0.08, 0.05), i % 2 ? '#b8573f' : '#f2e6c8', Math.cos(a) * 0.33, 1.0 + Math.sin(a) * 0.33, K + 0.04, { rz: a - PI / 2 }); }
  for (let i = 0; i < 3; i++) P(g, box(0.9 - i * 0.12, 0.08, 0.3 - i * 0.08), '#e0cfa6', 0, 0.04 + i * 0.08, K + 0.17 - i * 0.04);
  for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) solid.push([x, z, 0.95]);
  return g;
}

// ---------- 9. the Cairo Citadel and the Muhammad Ali Mosque ----------
// Fortress walls with round towers make a terrace; on it the mosque: a square prayer hall under a big central dome
// on a drum, with four half-domes and four small corner domes cascading down, and in front (+z) a courtyard ringed
// by little domes round a fountain. Two very tall, slim pencil minarets (about 7 tall) stand where the hall meets
// the courtyard. About 7 × 7, 7 tall to the minaret tips.
export function citadel() {
  const g = g0([], [[0, -0.9, 2.6, 4.4], [-1.75, 0.45, 0.3, 7], [1.75, 0.45, 0.3, 7]]);
  const solid = g.userData.solid, Wm = WALL(), T = 1.0, WHITE = '#efe9da', LEAD = '#929ba1', DK = '#3a3a40', GOLD = '#d9a441';
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) solid.push([i * 2.3, j * 2.3, 1.5]);
  for (const i of [-1, 1]) for (const j of [-1, 1]) solid.push([i * 3.3, j * 3.3, 0.6]);
  // the fortress terrace: battered walls, a parapet, round towers at the corners and a gate in front
  P(g, projUV(frustum(7.0, T, 7.0, 6.8, 6.8), 2.2, 2.2), Wm, 0, 0, 0);
  P(g, box(6.8, 0.04, 6.8), '#d9c4a0', 0, T + 0.02, 0);
  for (const sd of [-1, 1]) {
    P(g, box(6.6, 0.25, 0.14), '#ccb088', 0, T + 0.12, sd * 3.33);
    P(g, box(0.14, 0.25, 6.6), '#ccb088', sd * 3.33, T + 0.12, 0);
  }
  for (const [x, z] of [[-3.3, -3.3], [3.3, -3.3], [-3.3, 3.3], [3.3, 3.3]]) {
    P(g, projUV(cyl(0.55, 0.62, T + 0.45, 10), 2.2, 2.2), Wm, x, (T + 0.45) / 2, z);
    P(g, cyl(0.6, 0.6, 0.06, 10), '#ccb088', x, T + 0.48, z);
  }
  P(g, box(0.9, 0.8, 0.12), DK, 0, 0.4, 3.45);
  P(g, cyl(0.45, 0.45, 0.12, 10, 1, false, 0, PI).rotateX(PI / 2), DK, 0, 0.8, 3.45, { rz: PI / 2 });
  P(g, box(1.4, 1.1, 0.2), '#cdb187', 0, 0.55, 3.4);
  // the prayer hall and its cascade of domes
  const HZ = -1.15, HW = 3.3, HH = 1.6, y0 = T, top = y0 + HH;
  P(g, box(HW, HH, HW), WHITE, 0, y0 + HH / 2, HZ);
  P(g, box(HW + 0.06, 0.1, HW + 0.06), '#d8d0bc', 0, top, HZ);
  for (const a of [0, 1, 2, 3]) {
    const f = grp(g, 0, y0, HZ, 1, a * PI / 2);
    for (const y of [0.5, 1.15]) for (let i = 0; i < 4; i++) {
      const x = -1.05 + i * 0.7;
      P(f, box(0.2, 0.32, 0.04), DK, x, y, HW / 2 + 0.005);
      P(f, cyl(0.1, 0.1, 0.04, 8, 1, false, 0, PI).rotateX(PI / 2), DK, x, y + 0.16, HW / 2 + 0.005, { rz: PI / 2 });
    }
    // half-dome on its own little wall, and a small dome at the corner
    P(f, box(1.7, 0.35, 0.4), WHITE, 0, HH + 0.18, 0.95);
    P(f, sph(0.75, 12, 5, 0, PI, 0, PI / 2), LEAD, 0, HH + 0.32, 0.78);
    P(f, cyl(0.42, 0.42, 0.2, 10), WHITE, 1.2, HH + 0.1, 1.2);
    P(f, sph(0.42, 10, 4, 0, TAU, 0, PI / 2), LEAD, 1.2, HH + 0.2, 1.2);
    P(f, cyl(0.02, 0.02, 0.22, 4), GOLD, 1.2, HH + 0.7, 1.2);
  }
  P(g, cyl(1.05, 1.05, 0.5, 16), WHITE, 0, top + 0.55, HZ);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P(g, box(0.12, 0.24, 0.04), DK, Math.cos(a) * 1.06, top + 0.55, HZ + Math.sin(a) * 1.06, { ry: -a + PI / 2 }); }
  P(g, sph(1.07, 18, 7, 0, TAU, 0, PI / 2), LEAD, 0, top + 0.8, HZ, { s: [1, 1.08, 1] });
  P(g, cyl(0.03, 0.05, 0.35, 5), GOLD, 0, top + 2.05, HZ);
  P(g, sph(0.06, 6, 4), GOLD, 0, top + 2.24, HZ);
  // the courtyard: low arcades under rows of little domes, and the fountain's domed pavilion in the middle
  const CZ = 1.55, CW = 3.3, CD = 2.5;
  for (const sd of [-1, 1]) {
    P(g, box(0.5, 0.8, CD), WHITE, sd * (CW / 2 - 0.25), y0 + 0.4, CZ);
    for (let i = 0; i < 4; i++) {
      const z = CZ - CD / 2 + 0.31 + i * 0.63;
      P(g, sph(0.22, 8, 3, 0, TAU, 0, PI / 2), LEAD, sd * (CW / 2 - 0.25), y0 + 0.8, z);
      P(g, box(0.04, 0.42, 0.3), DK, sd * (CW / 2 - 0.51), y0 + 0.3, z);
    }
  }
  P(g, box(CW, 0.8, 0.5), WHITE, 0, y0 + 0.4, CZ + CD / 2 - 0.25);
  for (let i = 0; i < 4; i++) {
    const x = -CW / 2 + 0.66 + i * 0.66;
    P(g, sph(0.22, 8, 3, 0, TAU, 0, PI / 2), LEAD, x, y0 + 0.8, CZ + CD / 2 - 0.25);
    if (i !== 1 && i !== 2) P(g, box(0.3, 0.42, 0.04), DK, x, y0 + 0.3, CZ + CD / 2 - 0.51);
  }
  P(g, box(0.5, 0.55, 0.06), DK, 0, y0 + 0.28, CZ + CD / 2 + 0.005);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P(g, cyl(0.03, 0.03, 0.45, 4), WHITE, Math.cos(a) * 0.38, y0 + 0.23, CZ + Math.sin(a) * 0.38); }
  P(g, cyl(0.5, 0.45, 0.1, 8), WHITE, 0, y0 + 0.5, CZ);
  P(g, sph(0.42, 10, 4, 0, TAU, 0, PI / 2), LEAD, 0, y0 + 0.54, CZ, { s: [1, 0.8, 1] });
  P(g, cyl(0.3, 0.3, 0.1, 10), '#8fc4d4', 0, y0 + 0.05, CZ);
  // the two pencil minarets
  for (const sd of [-1, 1]) {
    const f = grp(g, sd * 1.75, y0, 0.45);
    P(f, box(0.42, 1.2, 0.42), WHITE, 0, 0.6, 0);
    P(f, cyl(0.15, 0.17, 4.2, 10), WHITE, 0, 1.2 + 2.1, 0);
    for (const y of [2.9, 4.4]) {
      P(f, cyl(0.25, 0.16, 0.14, 10), WHITE, 0, y, 0);
      P(f, cyl(0.25, 0.25, 0.1, 10, 1, true), '#d8d0bc', 0, y + 0.12, 0);
    }
    P(f, new THREE.ConeGeometry(0.17, 0.75, 10), LEAD, 0, 5.4 + 0.375, 0);
    P(f, cyl(0.015, 0.015, 0.2, 4), GOLD, 0, 5.85, 0);
    P(f, sph(0.035, 6, 4), GOLD, 0, 5.98, 0);
  }
  return g;
}

// ---------- 10. Shali ----------
// The old mud-and-salt brick town of Siwa on its low hill: terraces of lumpy, rain-melted houses with small doors,
// windows and palm-trunk beams poking out, climbing to a crumbling top and the tapering minaret of the old mosque.
// About 5 × 3 × 5.
function meltBox(w, h, d, seed) {
  const geo = box(w, h, d, 3, 3, 3).translate(0, h / 2, 0), p = geo.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const t = v.y / h, ex = Math.abs(v.x) / (w / 2), ez = Math.abs(v.z) / (d / 2), e = Math.max(ex, ez), n = noise3(v.x * 2.1 + seed, v.y * 2.1, v.z * 2.1 + seed * 0.7) - 0.5;
    // the top's edges slump and round over, the walls bulge and spread at the foot like melting wax
    const top = t > 0.99, droop = top ? (e > 0.99 ? 0.13 + n * 0.12 : n * 0.06) : 0, shrink = top && e > 0.99 ? 0.9 : 1, flare = (1 + 0.14 * (1 - t) ** 2) * shrink;
    p.setXYZ(i, v.x * flare + n * 0.14, v.y - droop + n * 0.05 * t, v.z * flare + n * 0.14);
  }
  geo.computeVertexNormals();
  return geo;
}
export function shali() {
  const g = g0([[0, 0, 2.35], [1.6, 1.4, 0.7], [-1.6, 1.4, 0.7], [1.6, -1.4, 0.7], [-1.6, -1.4, 0.7]], [[0, 0, 2.1, 3.0]]);
  const r = rng(42), MUD = ['#b8976f', '#a88763', '#c3a57d', '#cdb48f', '#9c7c5a'], DK = '#4a3628', BEAM = '#6b4a30';
  const hillH = rho => 0.75 * Math.max(0, 1 - (rho / 2.55) ** 2);
  P(g, warp(new THREE.SphereGeometry(2.6, 14, 5, 0, TAU, 0, PI / 2), 0.35, 1.2, 4).scale(1, 0.3, 1), '#c2a274', 0, -0.03, 0);
  // terraces of houses: an outer ring low on the hill, a middle ring, and a crowded top
  const houses = [];
  const ring = (n, rho, hMin, hMax, a0, wMin) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + (r() - 0.5) * 0.3; houses.push([Math.cos(a) * rho * (0.92 + r() * 0.16), Math.sin(a) * rho * (0.92 + r() * 0.16), hMin + r() * (hMax - hMin), wMin + r() * 0.35, a]); } };
  ring(11, 1.95, 0.55, 0.95, 0.2, 0.75);
  ring(8, 1.2, 1.2, 1.6, 0.5, 0.8);
  ring(4, 0.45, 1.9, 2.3, 1.0, 0.75);
  houses.forEach(([x, z, h, w, a], i) => {
    const y = hillH(Math.hypot(x, z)) - 0.12, d = w * (0.8 + r() * 0.3), ry = -a + (r() - 0.5) * 0.4;
    const f = grp(g, x, y, z, 1, ry + PI / 2);
    P(f, meltBox(w, h, d, i * 3.1), MUD[i % 5], 0, 0, 0);
    // a door low down on the outward face (+z of the house), a window or two higher up, a beam or two poking out
    const fz = d / 2 * (1 + 0.12 * 0.5) + 0.06;
    if (r() < 0.55) P(f, box(0.16, 0.26, 0.06), DK, (r() - 0.5) * w * 0.4, 0.28, fz);
    for (let q = 0; q < 1 + (r() * 3 | 0); q++) P(f, box(0.08, 0.1, 0.06), DK, (r() - 0.5) * w * 0.65, h * (0.45 + r() * 0.35), fz - 0.02);
    if (r() < 0.5) P(f, cyl(0.025, 0.025, 0.35, 4), BEAM, (r() - 0.5) * w * 0.5, h * 0.78, fz, { rx: PI / 2 });
  });
  // the crumbling top and the old mosque's minaret
  P(g, meltBox(0.9, 2.55, 0.9, 77), MUD[2], -0.15, hillH(0.15) - 0.1, 0.1);
  P(g, meltBox(0.55, 2.8, 0.55, 91), MUD[0], 0.55, hillH(0.6) - 0.1, -0.35);
  const mn = grp(g, -0.95, hillH(1.0) - 0.1, 0.2);
  P(mn, warp(cyl(0.12, 0.3, 2.2, 7, 3), 0.1, 2.0, 5), '#c4a982', 0, 1.1, 0);
  P(mn, sph(0.13, 7, 4), '#c4a982', 0, 2.22, 0);
  for (const y of [1.0, 1.6]) P(mn, box(0.06, 0.12, 0.08), DK, 0, y, 0.24 - y * 0.06);
  // a few salt-white patches where the plaster has flaked
  for (let i = 0; i < 6; i++) { const a = r() * TAU, rho = 1.2 + r(); P(g, sph(0.16, 6, 4), '#e9e1cf', Math.cos(a) * rho, hillH(rho) + 0.25 + r() * 0.3, Math.sin(a) * rho, { s: [1.2, 0.6, 1] }); }
  return g;
}

// ---------- 11. White Desert chalk formations ----------
// Chalk-white rocks carved by wind and sand, in six shapes picked by k (and turned and sized a little by it too):
// 0 a mushroom on a thin stalk, 1 the "chicken", 2 a tent, 3 a tall pillar, 4 a wide flat cap, 5 a cluster of spires.
// Each sits in a little drift of sand.
function chalk(rx, ry, rz, seed, detail = 1) {
  return warp(new THREE.IcosahedronGeometry(1, detail), 0.32, 1.7, seed).scale(rx, ry, rz);
}
const CHALK = '#f6f3ea', CREAM = '#ece3cf', DRIFT = '#e8d3a6';
export function whiteRock(k = 0) {
  const kind = ((k % 6) + 6) % 6, r = rng(k * 13 + 5), s = 0.9 + r() * 0.25, g = g0();
  const f = grp(g, 0, 0, 0, s, r() * TAU);
  let base = 0.5;
  const stalk = (rb, rt, h, y = 0) => P(f, warp(cyl(rt, rb, h, 7, 3), 0.12, 2.2, k + 1), CREAM, 0, y + h / 2, 0);
  if (kind === 0) {
    stalk(0.34, 0.2, 0.95);
    P(f, chalk(0.72, 0.36, 0.66, k), CHALK, 0.05, 1.15, 0);
    P(f, chalk(0.42, 0.22, 0.4, k + 9), CHALK, -0.15, 1.38, 0.05);
    base = 0.4;
  } else if (kind === 1) {
    stalk(0.36, 0.24, 0.5);
    P(f, chalk(0.6, 0.45, 0.42, k), CHALK, 0, 0.88, 0);
    P(f, chalk(0.17, 0.28, 0.17, k + 3), CHALK, 0.42, 1.28, 0, { rz: -0.25 });
    P(f, chalk(0.2, 0.2, 0.19, k + 5), CHALK, 0.5, 1.58, 0);
    P(f, new THREE.ConeGeometry(0.07, 0.22, 5), CREAM, 0.76, 1.56, 0, { rz: -PI / 2 - 0.15 });
    P(f, chalk(0.1, 0.12, 0.06, k + 6), CREAM, 0.5, 1.8, 0);
    P(f, chalk(0.16, 0.34, 0.24, k + 7), CHALK, -0.55, 1.18, 0, { rz: 0.45 });
    base = 0.5;
  } else if (kind === 2) {
    const t = new THREE.IcosahedronGeometry(1, 1), tp = t.attributes.position;
    for (let i = 0; i < tp.count; i++) { const y = tp.getY(i), q = y > 0 ? 1 - 0.75 * y : 1; tp.setXYZ(i, tp.getX(i) * q, y > 0 ? y : y * 0.25, tp.getZ(i) * (y > 0 ? 1 - 0.45 * y : 1)); }
    P(f, warp(t, 0.28, 1.6, k).scale(0.95, 1.2, 0.75), CHALK, 0, 0.22, 0);
    P(f, chalk(0.45, 0.3, 0.35, k + 2), CREAM, 0.6, 0.2, 0.25);
    base = 0.85;
  } else if (kind === 3) {
    P(f, warp(cyl(0.3, 0.42, 2.3, 7, 4), 0.16, 1.8, k), CREAM, 0, 1.15, 0);
    P(f, chalk(0.44, 0.34, 0.42, k), CHALK, 0, 2.38, 0);
    P(f, chalk(0.3, 0.25, 0.3, k + 4), CHALK, 0.3, 0.18, 0.2);
    base = 0.45;
  } else if (kind === 4) {
    stalk(0.6, 0.42, 0.62);
    P(f, chalk(1.15, 0.3, 0.95, k, 1), CHALK, 0, 0.85, 0);
    base = 0.6;
  } else {
    [[0, 0, 1.6, 0.3], [0.5, 0.25, 1.05, 0.26], [-0.4, 0.35, 0.8, 0.24], [0.1, -0.5, 1.25, 0.27], [-0.55, -0.3, 0.6, 0.22]].forEach(([x, z, h, rr], i) => {
      P(f, warp(new THREE.ConeGeometry(rr, h, 6, 2), 0.14, 2.0, k + i), i % 2 ? CREAM : CHALK, x, h / 2, z);
      P(f, chalk(rr * 0.9, rr * 0.7, rr * 0.9, k + i * 5), CHALK, x, h - rr * 0.2, z);
    });
    base = 0.85;
  }
  P(f, chalk(base + 0.4, 0.12, base + 0.3, k + 11), DRIFT, 0.05, 0.0, 0.0);
  g.userData.solid = [[0, 0, base * s]];
  return g;
}

// for the temple interiors (temples.js): the statue builders and the shared stone materials
export { statue, seated, frustum, projUV };
export const STONE = { cliff: CLIFF, relief: RELIEF, wall: WALL, granite: GRANITE, lime: LIME };
