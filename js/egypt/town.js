// Egypt's towns, the Aswan High Dam and the first four career training centres (the other four are in centres.js), in the same soft toy style as Singapore's.
// Every builder returns a THREE.Group standing on y = 0 with its front towards +z, built round the origin;
// userData.solid = [[x, z, r]] circles nobody walks through, userData.tall = [[x, z, r, h]] parts the camera should avoid.
// Career centres take (colour, anims) like Singapore's: they fit inside a circle of radius 3.3, open towards their door at
// (0, 3.3) and push their animations into `anims` (when built on their own they run them from userData.anim instead).
import * as THREE from '../three.js';
import { LL } from '../i18n.js';
import { mat, soft } from '../toon.js';
import { P, box, cyl, sph, rod, live, glowMat, canvasTex, fitText, sign, nightWindows, NIGHT_MATS } from '../builds.js';

const V3 = THREE.Vector3, V2 = (x, y) => new THREE.Vector2(x, y), PI = Math.PI, TAU = PI * 2;
const g0 = (solid = [], tall = []) => { const g = new THREE.Group(); g.userData.solid = solid; g.userData.tall = tall; return g; };
const rnd = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const once = f => { let v = null; return () => v || (v = f()); };
const ocyl = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s, 1, true);   // open-ended
const rocky = c => mat(c, { flatShading: true });
// career centres built on their own (the model viewer) run their animations themselves
const ownAnims = (g, A) => { g.userData.anim = t => A.forEach(f => f(t)); };

// glowing colours that still merge with the plain ones (and brighten with them after dark)
const GLC = new Map();
const GL = (c, i = 0.8) => { const k = c + i; if (!GLC.has(k)) { const m = glowMat(c, i); m.userData.vc = true; GLC.set(k, m); } return GLC.get(k); };
// a picture that only lights up at night (a lit alabaster wall, a lattice glowing from inside)
function nightMap(m, t, k = 1) {
  m.emissiveMap = t; m.emissive.set('#ffffff'); m.emissiveIntensity = 0;
  NIGHT_MATS.push({ m, k, t, dayMap: null, day: 0 });
  return m;
}
// lit windows on a material whose picture repeats: the night picture repeats the same way
function nightWin(m, w, h, rects, k = 0.9, seed = 11) {
  nightWindows(m, w, h, rects, k, seed);
  const t = NIGHT_MATS[NIGHT_MATS.length - 1].t;
  if (m.map) { t.wrapS = m.map.wrapS; t.wrapT = m.map.wrapT; t.repeat.copy(m.map.repeat); }
  return m;
}
// a plane w × h showing the part [u0, u1] × [v0, v1] of its material's picture
function quad(w, h, u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
  return geo;
}
// a flat shape in the x-y plane with its picture stretched over its bounding box
function shapeGeo(shape, seg = 8) {
  const geo = new THREE.ShapeGeometry(shape, seg);
  geo.computeBoundingBox();
  const b = geo.boundingBox, p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y));
  return geo;
}
// a profile drawn in the x-y plane, pushed d along +z from z0
const prof = (shape, d, z0 = 0, seg = 6) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: seg }).translate(0, 0, z0);
// an outline drawn in plan ([x, z] points), raised from y0 to y1, with holes
function plan(pts, y0, y1, holes = []) {
  const s = new THREE.Shape(pts.map(([x, z]) => V2(x, -z)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, z]) => V2(x, -z))));
  return new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-PI / 2).translate(0, y0, 0);
}
// a pointed arch on a path: from the left springing point (cx - w/2, y0) up to the apex (cx, y0 + rise) and down again
function pointed(p, cx, w, y0, rise) {
  p.quadraticCurveTo(cx - w / 2, y0 + rise * 0.72, cx, y0 + rise);
  p.quadraticCurveTo(cx + w / 2, y0 + rise * 0.72, cx + w / 2, y0);
}
// an invented letter or glyph: a few strokes, curls and dots round (cx, cy) in a cell of size s
function glyph(x, r, cx, cy, s) {
  x.beginPath();
  const n = 2 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const k = r(), px = cx + (r() - 0.5) * s * 0.55, py = cy + (r() - 0.5) * s * 0.55;
    if (k < 0.34) { x.moveTo(px, py); x.lineTo(cx + (r() - 0.5) * s * 0.8, cy + (r() - 0.5) * s * 0.8); }
    else if (k < 0.6) { const rr = s * (0.1 + r() * 0.14), a = r() * TAU; x.moveTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); x.arc(px, py, rr, a, a + PI * (0.8 + r() * 1.2)); }
    else if (k < 0.85) { x.moveTo(px - s * 0.22, py); x.quadraticCurveTo(cx, cy + (r() - 0.5) * s * 0.9, px + s * 0.22, py + (r() - 0.5) * s * 0.3); }
    else { x.moveTo(px + s * 0.05, py); x.arc(px, py, s * 0.05, 0, TAU); }
  }
  x.stroke();
}

// ---------- shared bits ----------
// the raised floor every career centre stands on: Singapore's plinth, in warm desert stone
function dais(g, col = '#e8d8b6', rim = '#d9c49c') {
  P(g, cyl(3.3, 3.4, 1.0, 44), col, 0, -0.4, 0);
  P(g, cyl(3.1, 3.1, 0.05, 44), rim, 0, 0.12, 0);
}
// a date palm: a ringed trunk and two-part drooping fronds
const FROND = once(() => new THREE.ConeGeometry(0.1, 0.42, 4).rotateX(PI / 2).translate(0, 0, 0.21).scale(1, 0.3, 1));
function palm(g, x, z, h = 1.8, lean = 0.08, y = 0, turn = 0) {
  const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.set(lean, turn, lean * 0.6); g.add(p);
  P(p, cyl(0.045, 0.075, h, 6), '#8a6a48', 0, h / 2, 0);
  P(p, cyl(0.068, 0.068, 0.05, 6), '#6f5338', 0, h * 0.35, 0);
  P(p, cyl(0.06, 0.06, 0.05, 6), '#6f5338', 0, h * 0.7, 0);
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Group(); f.position.y = h; f.rotation.y = i / 8 * TAU; p.add(f);
    const c = i % 2 ? '#5a9442' : '#4a8238';
    P(f, FROND(), c, 0, 0, 0, { rx: -0.32 });
    P(f, FROND(), c, 0, 0.42 * Math.sin(0.32), 0.42 * Math.cos(0.32), { rx: 0.6 });
  }
  P(p, sph(0.09, 6, 4), '#9a6a2a', 0, h - 0.06, 0);
  return p;
}
// small windows for village houses: dark wooden openings, some lit after dark
const smallWinMat = once(() => {
  const t = canvasTex(32, 32, x => {
    x.fillStyle = '#5a3d28'; x.fillRect(0, 0, 32, 32);
    x.fillStyle = '#231a14'; x.fillRect(4, 4, 24, 24);
    x.fillStyle = '#6b4a30'; x.fillRect(15, 4, 2, 24); x.fillRect(4, 15, 24, 2);
  });
  return nightWin(soft({ map: t, roughness: 0.9 }), 32, 32, [[4, 4, 11, 11], [17, 4, 11, 11], [4, 17, 11, 11], [17, 17, 11, 11]], 0.8, 5);
});

// ---------- photovoltaic panels ----------
const pvMat = once(() => {
  const t = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#c9d1d9'; x.fillRect(0, 0, w, h);
    const gr = x.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#2f5590'); gr.addColorStop(0.5, '#1c3568'); gr.addColorStop(1, '#24467e');
    x.fillStyle = gr; x.fillRect(5, 5, w - 10, h - 10);
    x.fillStyle = 'rgba(185,205,235,.6)';
    for (let i = 1; i < 6; i++) x.fillRect(5 + i * (w - 10) / 6 - 0.75, 5, 1.5, h - 10);
    for (let j = 1; j < 10; j++) x.fillRect(5, 5 + j * (h - 10) / 10 - 0.6, w - 10, 1.2);
    x.fillStyle = 'rgba(255,255,255,.13)'; x.beginPath(); x.moveTo(5, 5); x.lineTo(70, 5); x.lineTo(5, 70); x.fill();
  }, true);
  return soft({ map: t, roughness: 0.32, metalness: 0.2 });
});
// a table of n panels in a row, L long (x) and D deep, tilted `tilt` to face up and towards +z, its middle at (x, y, z)
function pvRow(g, n, L, D, x, y, z, tilt, nz = 1) {
  P(g, box(L + 0.04, 0.035, D + 0.04), '#c3cbd3', x, y, z, { rx: tilt });
  const o = 0.019;
  P(g, quad(L, D, 0, n, 0, nz), pvMat(), x, y + Math.cos(tilt) * o, z + Math.sin(tilt) * o, { rx: tilt - PI / 2, noShadow: true });
}

// =====================================================================================================================
// 1. The Grand Egyptian Museum, near Giza: a long, low wedge whose great front, a screen of pale translucent alabaster in
// a pattern of triangles within triangles, rises from one end to the other; through the big glass entrance you glimpse
// the grand staircase and a colossal granite king; the hanging obelisk stands in the forecourt.
// =====================================================================================================================
const GEM_HL = 1.2, GEM_HR = 4.6, GEM_XL = -2.75, GEM_XR = 2.75;
const gemFacade = once(() => {
  const W = 640, H = 512, S = 62, th = S * Math.sqrt(3) / 2, r = rnd(5), tris = [];
  for (let j = 0; j * th < H + th; j++) for (let i = -2; i * S / 2 < W + S; i++) {
    const up = (i + j) % 2 === 0, cx = i * S / 2, y = H - (j + 1) * th;
    tris.push({ p: up ? [[cx, y], [cx - S / 2, y + th], [cx + S / 2, y + th]] : [[cx - S / 2, y], [cx + S / 2, y], [cx, y + th]], d: r() < 0.5 ? 1 : r() < 0.4 ? 2 : 0, s: r(), l: r() });
  }
  const tri = (x, p) => { x.beginPath(); x.moveTo(...p[0]); x.lineTo(...p[1]); x.lineTo(...p[2]); x.closePath(); };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const sier = (x, p, d, s, lit) => {
    const DAY = ['#f6efe0', '#e3d1ab', '#faf5ea', '#d9c49a', '#eedfc1'];
    x.fillStyle = lit ? `rgba(255,${200 + Math.round(s * 40)},${120 + Math.round(s * 60)},${0.55 + s * 0.4})` : DAY[Math.floor(s * DAY.length)];
    tri(x, p); x.fill();
    x.strokeStyle = lit ? '#1a120a' : '#ad966d'; x.lineWidth = lit ? 3 : 2.2; x.stroke();
    if (d > 0) {
      const m = [mid(p[0], p[1]), mid(p[1], p[2]), mid(p[2], p[0])];
      x.fillStyle = lit ? 'rgba(255,236,190,.9)' : '#fffbf2'; tri(x, m); x.fill(); x.stroke();
      if (d > 1) for (const q of [[p[0], m[0], m[2]], [m[0], p[1], m[1]], [m[2], m[1], p[2]]]) sier(x, q, 0, (s * 7.3) % 1, lit);
    }
  };
  const draw = lit => canvasTex(W, H, x => {
    x.fillStyle = lit ? '#120c06' : '#e4d6b8'; x.fillRect(0, 0, W, H);
    x.lineJoin = 'round';
    for (const t of tris) sier(x, t.p, t.d, lit ? t.l : t.s, lit);
  });
  return nightMap(soft({ map: draw(false), roughness: 0.55 }), draw(true), 0.85);
});
// the dark glass at the back of the entrance hall, warmly lit after dark
const hallGlow = once(() => nightMap(soft({ color: '#3a4c57', roughness: 0.3 }), canvasTex(4, 4, (x, w, h) => { x.fillStyle = '#ffcf8a'; x.fillRect(0, 0, w, h); }), 0.75));
// a column of hieroglyphs for the obelisk (repeats round its four faces)
const obeliskMat = once(() => {
  const t = canvasTex(64, 256, (x, w, h) => {
    x.fillStyle = '#b06a50'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(80,30,20,.15)'; for (let i = 0; i < 60; i++) x.fillRect((i * 37) % w, (i * 71) % h, 2, 2);
    x.strokeStyle = '#6e3626'; x.lineWidth = 3; x.lineCap = 'round';
    x.strokeRect(14, 6, 36, h - 12);
    const r = rnd(9);
    for (let y = 22; y < h - 14; y += 26) glyph(x, r, 32, y, 22);
  }, true);
  t.repeat.set(4, 1);
  return soft({ map: t, roughness: 0.6 });
});
export function gem(c = '#2a8c84', A) {
  const own = !A; A = A || [];
  const g = g0(); dais(g);
  const F = 0.145, XL = GEM_XL, XR = GEM_XR, Z0 = -1.7, Z1 = 0.45, AW = 0.95;
  const top = x => GEM_HL + (GEM_HR - GEM_HL) * (x - XL) / (XR - XL);
  const STONE = '#ebe2cd', ROOF = '#d6cbb2', GRANITE = '#b56a52';
  // the forecourt paving and the entrance hall's polished floor
  P(g, box(2.0, 0.02, 2.6), '#eee5d2', 0, F + 0.01, 1.75);
  for (let i = 0; i < 5; i++) P(g, box(2.0, 0.025, 0.035), '#d7c9ab', 0, F + 0.012, 0.75 + i * 0.5);
  P(g, box(AW * 2, 0.02, Z1 - Z0), '#f1e9d8', 0, F + 0.01, (Z0 + Z1) / 2);
  // two wings either side of the entrance hall, their roofs rising from the low end (left) to the high end (right)
  const wing = (x0, x1) => new THREE.Shape([V2(x0, 0), V2(x1, 0), V2(x1, top(x1)), V2(x0, top(x0))]);
  P(g, prof(wing(XL, -AW), Z1 - Z0, Z0), STONE, 0, F, 0);
  P(g, prof(wing(AW, XR), Z1 - Z0, Z0), STONE, 0, F, 0);
  // the hall between them: a sloping roof, a dark glass back wall
  const ta = top(-AW), tb = top(AW), sl = Math.atan2(tb - ta, 2 * AW);
  P(g, box(2 * AW / Math.cos(sl) + 0.04, 0.1, Z1 - Z0), ROOF, 0, F + (ta + tb) / 2 - 0.05, (Z0 + Z1) / 2, { rz: sl });
  P(g, prof(wing(-AW, AW), 0.05, Z0 + 0.02), hallGlow(), 0, F, 0);
  // the grand staircase climbing away on the left
  for (let i = 0; i < 6; i++) P(g, box(0.85, 0.12 * (i + 1), 0.22), '#e6dcc6', -0.5, F + 0.06 * (i + 1), -0.15 - i * 0.22);
  P(g, box(0.85, 0.72, 0.3), '#e6dcc6', -0.5, F + 0.36, -1.5);
  // the colossal king: red granite, striding, in a striped headcloth and tall crown
  const k = new THREE.Group(); k.position.set(0.45, F, -0.75); g.add(k);
  P(k, box(0.55, 0.24, 0.62), '#9a8f80', 0, 0.12, 0);
  P(k, box(0.13, 0.62, 0.15), GRANITE, -0.09, 0.55, 0.1);
  P(k, box(0.13, 0.62, 0.15), GRANITE, 0.09, 0.55, -0.06);
  P(k, box(0.38, 0.3, 0.26), '#e3d4b4', 0, 0.98, 0.02);
  P(k, box(0.06, 0.24, 0.02), '#c9a54a', 0, 0.96, 0.16);
  P(k, box(0.36, 0.46, 0.22), GRANITE, 0, 1.36, 0.02);
  P(k, box(0.52, 0.12, 0.24), GRANITE, 0, 1.54, 0.02);
  for (const s of [-1, 1]) {
    P(k, box(0.1, 0.5, 0.13), GRANITE, s * 0.25, 1.28, 0.03);
    P(k, cyl(0.045, 0.045, 0.1, 8), GRANITE, s * 0.25, 1.0, 0.05);
    P(k, box(0.07, 0.22, 0.05), '#d9b25a', s * 0.11, 1.52, 0.13);
  }
  P(k, box(0.34, 0.24, 0.22), '#d9b25a', 0, 1.74, 0.0);
  P(k, box(0.17, 0.2, 0.17), GRANITE, 0, 1.72, 0.07);
  P(k, box(0.05, 0.08, 0.05), '#8c4c3a', 0, 1.58, 0.13);
  P(k, cyl(0.07, 0.11, 0.26, 8), '#f1ead8', 0, 1.97, 0.0);
  P(k, sph(0.06, 8, 6), '#f1ead8', 0, 2.12, 0.0);
  // the alabaster screen over the whole front, cut away for the entrance
  const scr = new THREE.Shape([V2(XL, 0), V2(-AW, 0), V2(-AW, 1.8), V2(AW, 1.8), V2(AW, 0), V2(XR, 0), V2(XR, top(XR)), V2(XL, top(XL))]);
  P(g, shapeGeo(scr), gemFacade(), 0, F, Z1 + 0.012);
  const edge = Math.hypot(XR - XL, GEM_HR - GEM_HL), ea = Math.atan2(GEM_HR - GEM_HL, XR - XL);
  P(g, box(edge + 0.06, 0.07, Z1 - Z0 + 0.08), '#f7f2e6', 0, F + (GEM_HL + GEM_HR) / 2 + 0.02, (Z0 + Z1) / 2, { rz: ea });
  for (const x of [XL, XR]) P(g, box(0.07, top(x) + 0.02, Z1 - Z0 + 0.08), '#f7f2e6', x, F + top(x) / 2, (Z0 + Z1) / 2);
  // the glass entrance: a pale glass wall in slim frames, the doors in the middle, the name above
  const glass = soft({ color: '#b5d8e0', transparent: true, opacity: 0.25, roughness: 0.1, metalness: 0.2, depthWrite: false });
  P(g, new THREE.PlaneGeometry(2 * AW, 1.8), glass, 0, F + 0.9, Z1 - 0.06, { noShadow: true });
  for (const x of [-AW + 0.02, -0.48, 0.48, AW - 0.02]) P(g, box(0.035, 1.8, 0.04), '#f2f4f2', x, F + 0.9, Z1 - 0.05);
  P(g, box(2 * AW, 0.05, 0.05), '#f2f4f2', 0, F + 1.78, Z1 - 0.04);
  P(g, box(2 * AW, 0.035, 0.04), '#f2f4f2', 0, F + 1.18, Z1 - 0.05);
  P(g, box(0.84, 0.05, 0.06), '#e4e9ea', 0, F + 1.0, Z1 - 0.03);
  for (const x of [-0.42, 0, 0.42]) P(g, box(0.035, 1.0, 0.06), '#e4e9ea', x, F + 0.5, Z1 - 0.03);
  for (const x of [-0.06, 0.06]) P(g, box(0.02, 0.3, 0.03), '#c9a54a', x, F + 0.5, Z1 + 0.005);
  sign(g, LL('大埃及博物馆', 'Grand Egyptian Museum'), 1.9, 0.24, 0, F + 2.0, Z1 + 0.025, { bg: '#2f2a24', fg: '#f3d9a0' });
  // the hanging obelisk: lifted in a slim steel frame so visitors can see underneath it
  const ob = new THREE.Group(); ob.position.set(1.75, F, 1.75); g.add(ob);
  const STEEL = '#5d6a70';
  P(ob, box(0.8, 0.16, 0.8), '#d8ccb0', 0, 0.08, 0);
  P(ob, box(0.36, 0.02, 0.36), '#c9a54a', 0, 0.17, 0);
  for (const sx of [-0.32, 0.32]) for (const sz of [-0.32, 0.32]) P(ob, cyl(0.025, 0.025, 1.05, 6), STEEL, sx, 0.68, sz);
  for (const s of [-1, 1]) {
    P(ob, box(0.68, 0.05, 0.05), STEEL, 0, 1.2, s * 0.32); P(ob, box(0.05, 0.05, 0.68), STEEL, s * 0.32, 1.2, 0);
    P(ob, box(0.2, 0.04, 0.04), STEEL, s * 0.22, 1.2, 0); P(ob, box(0.04, 0.04, 0.2), STEEL, 0, 1.2, s * 0.22);
  }
  P(ob, cyl(0.1, 0.16, 2.3, 4), obeliskMat(), 0, 0.55 + 1.15, 0, { ry: PI / 4 });
  P(ob, new THREE.ConeGeometry(0.1, 0.2, 4), '#e0b84f', 0, 0.55 + 2.3 + 0.1, 0, { ry: PI / 4 });
  // palms along the forecourt
  palm(g, -2.3, 0.95, 1.75, 0.06);
  palm(g, 2.45, 0.6, 1.6, -0.07, 0, 0.5);
  // the conservator's sign: a painted vase turning above the forecourt
  const vase = live(new THREE.Group()); vase.position.set(-1.25, 2.45, 1.95); g.add(vase);
  const vp = [[0, -0.3], [0.12, -0.3], [0.2, -0.2], [0.27, -0.02], [0.23, 0.14], [0.12, 0.24], [0.09, 0.32], [0.15, 0.38], [0.14, 0.4]].map(([a, b]) => V2(a, b));
  P(vase, new THREE.LatheGeometry(vp, 14), soft({ color: c, roughness: 0.45, emissive: c, emissiveIntensity: 0.12 }), 0, 0, 0);
  const gold = soft({ color: '#e7bf55', roughness: 0.4, metalness: 0.3 });
  P(vase, ocyl(0.272, 0.272, 0.05, 14), gold, 0, -0.03, 0);
  P(vase, ocyl(0.2, 0.235, 0.04, 14), gold, 0, 0.13, 0);
  A.push(t => { vase.rotation.y = t * 0.8; vase.position.y = 2.45 + Math.sin(t * 1.6) * 0.1; });
  g.userData.solid = [[-1.85, -0.62, 1.25], [1.85, -0.62, 1.25], [0, -0.7, 1.0], [1.75, 1.75, 0.5]];
  g.userData.tall = [[1.85, -0.62, 1.3, 4.8], [-1.85, -0.62, 1.3, 2.9], [0, -0.62, 1.05, 3.7], [1.75, 1.75, 0.45, 3.1]];
  g.userData.door = [0, 3.3];
  if (own) ownAnims(g, A);
  return g;
}

// =====================================================================================================================
// 2. The Bibliotheca Alexandrina: a giant tilted disc of glass and aluminium panels, like the sun rising out of the
// ground, sloping down towards the sea (+z); under it a drum wall of grey granite carved with letters from many scripts
// and a curved glass front; the planetarium, a sphere on a plinth, stands in the plaza.
// =====================================================================================================================
// the wall of a cylinder (centre x 0, z zc) from angle a0 to a1 (0 looks along +z), from y0 up to top(z);
// uv in world units: round the wall / us, up the wall / vs
function drumGeo(R, zc, a0, a1, n, top, y0, us, vs) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n, sx = Math.sin(a), cz = Math.cos(a), x = R * sx, z = zc + R * cz, t = top(z), u = R * (a - a0) / us;
    pos.push(x, y0, z, x, t, z); nor.push(sx, 0, cz, sx, 0, cz); uv.push(u, y0 / vs, u, t / vs);
    if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}
const baGranite = once(() => {
  const t = canvasTex(1024, 256, (x, w, h) => {
    const r = rnd(23);
    x.fillStyle = '#a49f97'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(40,36,34,.22)' : 'rgba(235,230,220,.2)'; x.fillRect(r() * w, r() * h, 2, 2); }
    x.fillStyle = 'rgba(50,46,42,.3)';
    for (let y = 0; y < h; y += 64) { x.fillRect(0, y, w, 2); for (let s = (y / 64) % 2 ? 64 : 0; s < w; s += 128) x.fillRect(s, y, 2, 64); }
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (let row = 0; row < 4; row++) for (let col = 0; col < 16; col++) {
      const cx = col * 64 + 32 + (r() - 0.5) * 6, cy = row * 64 + 33, s = 40 + r() * 14, seed = 1 + Math.floor(r() * 1e6);
      x.lineWidth = 6.5; x.strokeStyle = 'rgba(232,228,218,.5)'; glyph(x, rnd(seed), cx + 1.5, cy + 2, s);
      x.lineWidth = 5; x.strokeStyle = '#45413d'; glyph(x, rnd(seed), cx, cy, s);
    }
  }, true);
  return soft({ map: t, roughness: 0.72 });
});
const baGlass = once(() => {
  const rects = [];
  const t = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#5f8aa3'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      x.fillStyle = (i + j) % 3 ? '#4d7690' : '#6f9bb4'; x.fillRect(i * 32 + 3, j * 32 + 3, 26, 26);
      rects.push([i * 32 + 3, j * 32 + 3, 26, 26]);
    }
    x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, 0, w, 3);
    x.fillStyle = '#e8edf0'; for (let i = 0; i < 4; i++) { x.fillRect(i * 32, 0, 3, h); x.fillRect(0, i * 32, w, 3); }
  }, true);
  return nightWin(soft({ map: t, roughness: 0.25, metalness: 0.2 }), 128, 128, rects, 0.85, 7);
});
const baRoof = once(() => {
  const N = 16, C = 512 / N;
  const cell = (i, j) => ((i + j) % 4 === 0) ? 'glass' : ((i - j + 64) % 6 === 3 ? 'lid' : 'alu');
  const draw = lit => canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = lit ? '#000' : '#aab4bb'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const k = cell(i, j), x0 = i * C + 2, y0 = j * C + 2, s = C - 4;
      if (lit) { if (k === 'glass' && (i * 7 + j * 3) % 5) { x.fillStyle = '#ffe2a6'; x.fillRect(x0, y0, s, s); } continue; }
      if (k === 'glass') {
        const gr = x.createLinearGradient(x0, y0, x0 + s, y0 + s); gr.addColorStop(0, '#5d86a3'); gr.addColorStop(1, '#2f4f6a');
        x.fillStyle = gr; x.fillRect(x0, y0, s, s);
        x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(x0 + 2, y0 + 2, s * 0.35, 3);
      } else {
        x.fillStyle = (i * 5 + j * 3) % 7 ? '#dde3e7' : '#d2d9de'; x.fillRect(x0, y0, s, s);
        if (k === 'lid') { x.fillStyle = '#bcc5cb'; x.beginPath(); x.moveTo(x0, y0 + s); x.lineTo(x0 + s, y0 + s); x.lineTo(x0 + s, y0); x.fill(); }
      }
    }
  });
  return nightMap(soft({ map: draw(false), roughness: 0.35, metalness: 0.3 }), draw(true), 0.7);
});
const PAPYRUS = new Map();
function papyrusMat(c) {
  if (!PAPYRUS.has(c)) {
    const t = canvasTex(128, 96, (x, w, h) => {
      x.fillStyle = '#f1e2b8'; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(150,110,50,.18)'; for (let i = 0; i < 12; i++) x.fillRect(0, i * 8, w, 1);
      x.strokeStyle = c; x.lineWidth = 2.6; x.lineCap = 'round';
      const r = rnd(4);
      for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) glyph(x, r, 16 + col * 24, 18 + row * 30, 18);
    });
    PAPYRUS.set(c, soft({ map: t, roughness: 0.8, side: THREE.DoubleSide }));
  }
  return PAPYRUS.get(c);
}
export function bibliotheca(c = '#3559b8', A) {
  const own = !A; A = A || [];
  const g = g0(); dais(g);
  const F = 0.145, R = 2.55, ZC = -0.6, YC = 3.05, S = 0.52;
  const roofY = z => F + YC - S * (z - ZC);
  // the drum: grey granite carved with letters round the back, a curved glass wall facing the sea
  const GA = 0.95;
  P(g, drumGeo(R, ZC, GA, TAU - GA, 30, z => roofY(z) - 0.02, F, 5.6, 1.4), baGranite(), 0, 0, 0);
  P(g, drumGeo(R, ZC, -GA, GA, 12, z => roofY(z) - 0.02, F, 1.0, 1.0), baGlass(), 0, 0, 0);
  for (const a of [-GA, GA]) {
    const x = R * Math.sin(a), z = ZC + R * Math.cos(a), h = roofY(z) - F;
    P(g, box(0.12, h, 0.12), '#d9dde0', x, F + h / 2, z);
  }
  // the tilted disc roof and its aluminium rim
  const shear = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, -S, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  P(g, new THREE.CircleGeometry(R + 0.12, 44).rotateX(-PI / 2).applyMatrix4(shear), baRoof(), 0, F + YC, ZC);
  P(g, new THREE.CylinderGeometry(R + 0.13, R + 0.13, 0.16, 44, 1, true).applyMatrix4(shear), '#b7c0c7', 0, F + YC - 0.05, ZC);
  // the glass porch under the low front edge, its canopy carrying the name
  P(g, box(1.5, 1.2, 0.7), baGlass(), 0, F + 0.6, 2.1);
  P(g, box(1.56, 0.06, 0.76), '#e9edf0', 0, F + 1.23, 2.1);
  P(g, box(0.6, 0.9, 0.03), '#24384a', 0, F + 0.45, 2.46);
  P(g, box(0.02, 0.9, 0.04), '#e9edf0', 0, F + 0.45, 2.47);
  P(g, box(1.9, 0.07, 0.6), '#eef1f3', 0, F + 1.3, 2.62);
  for (const x of [-0.85, 0.85]) P(g, cyl(0.03, 0.03, 1.27, 6), '#eef1f3', x, F + 0.64, 2.86);
  sign(g, LL('亚历山大图书馆', 'Bibliotheca Alexandrina'), 1.85, 0.24, 0, F + 1.47, 2.6, { bg: '#ffffff', fg: '#2a3f6e' });
  P(g, box(1.9, 0.26, 0.04), '#d8dde1', 0, F + 1.47, 2.57);
  // the planetarium: a dark sphere in a ring, on its plinth in the plaza
  P(g, cyl(0.34, 0.42, 0.3, 16), '#9b9a95', -2.0, F + 0.15, 1.9);
  P(g, new THREE.TorusGeometry(0.47, 0.035, 6, 28), '#d0d4d6', -2.0, F + 0.72, 1.9, { rx: PI / 2 });
  P(g, sph(0.45, 18, 12), '#3d4653', -2.0, F + 0.72, 1.9);
  // a reflecting pool along the front, on the sea side
  P(g, box(1.1, 0.08, 0.6), '#dfe3e4', 1.6, F + 0.04, 2.15);
  P(g, box(0.98, 0.03, 0.48), mat('#5aa6c4', { roughness: 0.12, metalness: 0.2 }), 1.6, F + 0.08, 2.15);
  // the Egyptologist's sign: an open papyrus scroll floating over the pool
  const sc = live(new THREE.Group()); sc.position.set(1.6, 2.35, 2.15); g.add(sc);
  P(sc, new THREE.PlaneGeometry(0.62, 0.42), papyrusMat(c), 0, 0, 0);
  for (const y of [-0.22, 0.22]) {
    P(sc, cyl(0.045, 0.045, 0.7, 10), soft({ color: '#e8d6a6', roughness: 0.7 }), 0, y, 0, { rz: PI / 2 });
    for (const x of [-0.37, 0.37]) P(sc, cyl(0.05, 0.05, 0.06, 8), soft({ color: c, roughness: 0.5 }), x, y, 0, { rz: PI / 2 });
  }
  A.push(t => { sc.rotation.y = Math.sin(t * 0.6) * 0.6; sc.position.y = 2.35 + Math.sin(t * 1.7) * 0.08; });
  g.userData.solid = [[0, -0.6, 2.55], [-2.0, 1.9, 0.5], [0, 2.15, 0.75], [1.6, 2.15, 0.55]];
  g.userData.tall = [[0, -0.6, 2.6, 4.7]];
  g.userData.door = [0, 3.3];
  if (own) ownAnims(g, A);
  return g;
}

// the inside of the tomb: dark by day, lamp-lit after dark
const tombGlow = once(() => nightMap(soft({ color: '#1c140f', roughness: 0.95 }), canvasTex(4, 4, (x, w, h) => { x.fillStyle = '#c98a3c'; x.fillRect(0, 0, w, h); }), 0.8));
// =====================================================================================================================
// 3. The Valley of the Kings dig: a layered rock cliff at the back with a dark rectangular tomb entrance at the foot of a
// stair cut down into the valley floor; in front, the archaeologists' camp: a shade awning over the finds table, a
// trench under a string grid, a rocking sieve, buckets, a wheelbarrow and the site gate with its sign.
// =====================================================================================================================
export function digHouse(c = '#c8742c', A) {
  const own = !A; A = A || [];
  const g = g0();
  const T = 0.4, SAND = '#dfc79c', WOOD = '#8a6440', DIRT = '#b08a5e';
  // the valley floor: a thick sandy dais with a stair well cut down to the tomb, a trench, and a notch for the steps
  const rr = 3.3, a0 = Math.acos(0.75 / rr), out = [];
  for (let i = 0; i <= 40; i++) { const a = PI - a0 + i / 40 * (PI + 2 * a0); out.push([rr * Math.cos(a), rr * Math.sin(a)]); }
  out.push([0.75, 2.92], [-0.75, 2.92]);
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  P(g, plan(out, -0.6, T, [rect(-0.5, -1.5, 0.5, -0.45), rect(1.0, 0.35, 2.2, 1.3)]), SAND);
  P(g, box(1.5, 0.27, 0.18), '#d3b98c', 0, 0.135, 3.01);
  P(g, box(1.5, 0.13, 0.18), '#d3b98c', 0, 0.065, 3.19);
  // the cliff: layers of sandstone stepping back, jagged along their fronts
  const layer = (zf, r, y0, y1, jag, seed, col) => {
    const q = rnd(seed), xe = Math.sqrt(r * r - zf * zf), pts = [], n = 15;
    for (let i = 0; i <= n; i++) { const x = -xe + 2 * xe * i / n; pts.push([x, zf + (i === 0 || i === n || Math.abs(x) < 0.8 ? 0 : (q() - 0.35) * jag)]); }
    const b0 = Math.atan2(zf, xe), b1 = Math.atan2(zf, -xe), m = 12;
    for (let i = 1; i < m; i++) { const a = b0 + (b1 - b0) * i / m; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
    P(g, plan(pts, y0, y1), col);
  };
  layer(-1.5, 3.25, T - 0.05, 1.95, 0.62, 3, '#d4a56c');
  layer(-1.42, 3.27, 1.95, 2.05, 0.5, 3, '#bb8b58');
  layer(-1.9, 3.15, 2.05, 2.95, 0.75, 7, '#cf9f64');
  layer(-1.84, 3.17, 2.95, 3.03, 0.6, 7, '#b98a56');
  layer(-2.35, 3.05, 3.03, 3.75, 0.6, 11, '#dcb27a');
  layer(-2.75, 2.9, 3.75, 4.1, 0.4, 13, '#cfa36a');
  // tumbled boulders at the foot of the cliff
  const rock = (x, y, z, s, col = '#c99c64') => P(g, new THREE.IcosahedronGeometry(s, 0), rocky(col), x, y, z, { s: [1, 0.7, 1], ry: x * 3 });
  rock(-1.55, T + 0.12, -1.3, 0.28); rock(-2.2, T + 0.1, -1.05, 0.22, '#d4a56c'); rock(1.5, T + 0.12, -1.3, 0.3); rock(2.35, T + 0.1, -0.9, 0.2, '#be8f5a');
  // and a few more resting on the ledges
  rock(-1.95, 2.13, -1.72, 0.17, '#c4945c'); rock(1.25, 2.12, -1.7, 0.15); rock(-1.15, 3.1, -2.15, 0.16, '#d4a56c'); rock(1.75, 3.1, -2.12, 0.19, '#be8f5a');
  // the tomb: a dark doorway in a cut stone frame, reached down three steps
  P(g, box(0.8, 1.44, 0.4), tombGlow(), 0, 0.74, -1.66);
  for (const s of [-1, 1]) P(g, box(0.12, 1.55, 0.1), '#e4c696', s * 0.46, 0.775, -1.47);
  P(g, box(1.12, 0.18, 0.13), '#e7ca9b', 0, 1.6, -1.46);
  for (let i = 0; i < 3; i++) { const h = T - 0.1 * (i + 1); P(g, box(1.0, h, 0.22), '#d2b78b', 0, h / 2, -0.56 - i * 0.22); }
  P(g, box(1.0, 0.02, 0.4), '#bfa47a', 0, 0.01, -1.31);
  for (const s of [-1, 1]) P(g, box(0.05, T, 1.05), '#c7ab80', s * 0.475, T / 2, -0.975);
  // a work light on a tripod, shining down the stair
  const lx = 0.78, lz = -0.55;
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; rod(g, new V3(lx + Math.cos(a) * 0.2, T, lz + Math.sin(a) * 0.2), new V3(lx, T + 0.85, lz), 0.012, '#3a3d40', 4); }
  P(g, box(0.16, 0.12, 0.1), '#33383c', lx, T + 0.9, lz, { ry: 0.6 });
  P(g, box(0.12, 0.08, 0.02), GL('#fff1c4', 1.0), lx - 0.03, T + 0.9, lz - 0.05, { ry: 0.6 });
  // the path from the gate to the stair, with a string of work bulbs on little posts leading down into the tomb
  P(g, box(0.8, 0.012, 3.35), '#ceb184', 0, T + 0.006, 1.22);
  const bulbs = [new V3(-0.55, T + 0.72, 2.4), new V3(-0.55, T + 0.72, 1.6), new V3(-0.55, T + 0.72, 0.8), new V3(-0.55, T + 0.72, 0.0), new V3(-0.38, 1.45, -1.38)];
  bulbs.slice(0, 4).forEach(b => P(g, box(0.04, 0.74, 0.04), WOOD, b.x, T + 0.37, b.z));
  for (let i = 0; i < 4; i++) {
    const a = bulbs[i], b = bulbs[i + 1], m = a.clone().lerp(b, 0.5); m.y -= 0.1;
    rod(g, a, m, 0.006, '#2e2a27', 3); rod(g, m, b, 0.006, '#2e2a27', 3);
    P(g, new THREE.OctahedronGeometry(0.045, 0), GL('#ffe7a8', 1.0), m.x, m.y - 0.05, m.z);
    P(g, new THREE.OctahedronGeometry(0.045, 0), GL('#ffe7a8', 1.0), a.x, a.y - 0.05, a.z);
  }
  // the site gate with its sign and pennants
  for (const s of [-1, 1]) P(g, cyl(0.06, 0.07, 1.95, 8), WOOD, s * 0.85, T + 0.975, 2.72);
  P(g, box(2.0, 0.1, 0.12), WOOD, 0, T + 1.92, 2.72);
  for (const s of [-1, 1]) rod(g, new V3(s * 0.6, T + 1.87, 2.72), new V3(s * 0.6, T + 1.78, 2.72), 0.01, '#3a2f2a', 4);
  P(g, box(1.5, 0.38, 0.04), '#6f4f32', 0, T + 1.58, 2.7);
  sign(g, LL('帝王谷考古队', 'Valley of the Kings Dig'), 1.42, 0.3, 0, T + 1.58, 2.725, { bg: '#f4e7c8', fg: '#7a3f18', border: c });
  for (let i = 0; i < 6; i++) P(g, new THREE.ConeGeometry(0.06, 0.16, 3), i % 2 ? c : '#f4e7c8', -0.75 + i * 0.3, T + 1.8, 2.79, { rx: PI, s: [1, 1, 0.2] });
  // the shade awning over the finds table
  const ax = -1.6, az = 1.0;
  for (const dx of [-0.8, 0.8]) for (const dz of [-0.75, 0.75]) P(g, cyl(0.03, 0.035, 1.45 - dz * 0.06, 6), WOOD, ax + dx, T + (1.45 - dz * 0.06) / 2, az + dz);
  P(g, box(1.8, 0.025, 1.7), '#efe2c4', ax, T + 1.46, az, { rx: 0.07 });
  for (let i = 0; i < 5; i++) P(g, box(0.34, 0.13, 0.02), i % 2 ? '#efe2c4' : c, ax - 0.72 + i * 0.36, T + 1.34, az + 0.86);
  P(g, box(1.0, 0.04, 0.5), '#b08560', ax, T + 0.55, az);
  for (const dx of [-0.44, 0.44]) for (const dz of [-0.2, 0.2]) P(g, box(0.035, 0.53, 0.035), '#6f5338', ax + dx, T + 0.27, az + dz);
  for (const [dx, dz] of [[-0.25, -0.05], [0.12, 0.08]]) {
    P(g, box(0.3, 0.04, 0.22), '#e6dcc4', ax + dx, T + 0.59, az + dz);
    for (let i = 0; i < 4; i++) P(g, box(0.06, 0.02, 0.045), ['#b65e3c', '#c98a5a', '#8e5a3a', '#d9a066'][i], ax + dx - 0.09 + i * 0.06, T + 0.62, az + dz + (i % 2 ? 0.04 : -0.04), { ry: i });
  }
  P(g, sph(0.09, 10, 8), '#b8693f', ax + 0.38, T + 0.66, az - 0.1, { s: [1, 1.2, 1] });
  P(g, cyl(0.035, 0.05, 0.06, 8), '#b8693f', ax + 0.38, T + 0.79, az - 0.1);
  P(g, box(0.16, 0.012, 0.11), '#fdfaf2', ax + 0.3, T + 0.575, az + 0.15, { ry: 0.3 });
  for (const dx of [-0.3, 0.35]) P(g, cyl(0.11, 0.11, 0.3, 8), '#6f5338', ax + dx, T + 0.15, az + 0.45);
  P(g, sph(0.15, 10, 8), '#b5794e', -2.3, T + 0.24, 0.35, { s: [1, 1.25, 1] });
  // a hurricane lamp hanging from the awning
  P(g, box(0.008, 0.22, 0.008), '#2e2a27', ax + 0.1, T + 1.33, az);
  P(g, cyl(0.05, 0.05, 0.11, 6), GL('#ffd27a', 1.0), ax + 0.1, T + 1.15, az);
  P(g, new THREE.ConeGeometry(0.065, 0.06, 6), '#3a3d40', ax + 0.1, T + 1.23, az);
  // the flag of the dig, waving
  P(g, cyl(0.025, 0.03, 2.3, 6), '#d9d9d9', -2.45, T + 1.15, 1.95);
  const flag = live(new THREE.Group()); flag.position.set(-2.45, T + 2.05, 1.95); g.add(flag);
  P(flag, box(0.5, 0.3, 0.012), soft({ color: c, roughness: 0.8 }), 0.26, 0, 0);
  P(flag, box(0.16, 0.1, 0.014), soft({ color: '#fff6dc', roughness: 0.8 }), 0.26, 0, 0);
  A.push(t => { flag.rotation.y = 0.5 + Math.sin(t * 2.3) * 0.28; });
  // the trench: dug down below the floor, pegged out with a string grid
  P(g, box(1.2, 0.14, 0.95), DIRT, 1.6, 0.07, 0.825);
  for (const [x, z, w, d] of [[1.6, 0.36, 1.2, 0.03], [1.6, 1.29, 1.2, 0.03], [1.015, 0.825, 0.03, 0.95], [2.185, 0.825, 0.03, 0.95]]) P(g, box(w, T - 0.14, d), '#c2a074', x, 0.14 + (T - 0.14) / 2, z);
  P(g, new THREE.SphereGeometry(0.12, 10, 6, 0, TAU, 0, PI / 2), '#b8693f', 1.35, 0.14, 0.7);
  P(g, box(0.2, 0.05, 0.12), '#d9cdb6', 1.85, 0.165, 1.0, { ry: 0.4 });
  for (const x of [0.98, 1.6, 2.22]) for (const z of [0.33, 1.32]) P(g, box(0.03, 0.22, 0.03), '#a87b4f', x, T + 0.11, z);
  for (const z of [0.33, 0.825, 1.32]) P(g, box(1.26, 0.008, 0.008), '#fffaf0', 1.6, T + 0.17, z);
  for (const x of [0.98, 1.6, 2.22]) P(g, box(0.008, 0.008, 1.0), '#fffaf0', x, T + 0.17, 0.825);
  // the sieve: a mesh tray hung from an A-frame, rocked to and fro to sift the soil
  const sx = 1.95, sz = 2.05;
  for (const dx of [-0.42, 0.42]) {
    rod(g, new V3(sx + dx, T, sz - 0.25), new V3(sx + dx, T + 1.0, sz), 0.022, WOOD, 5);
    rod(g, new V3(sx + dx, T, sz + 0.25), new V3(sx + dx, T + 1.0, sz), 0.022, WOOD, 5);
  }
  P(g, cyl(0.025, 0.025, 0.9, 6), WOOD, sx, T + 1.0, sz, { rz: PI / 2 });
  P(g, new THREE.ConeGeometry(0.3, 0.18, 9), '#c9a678', sx, T + 0.09, sz);
  const sv = live(new THREE.Group()); sv.position.set(sx, T + 1.0, sz); g.add(sv);
  for (const dx of [-0.3, 0.3]) for (const dz of [-0.18, 0.18]) rod(sv, new V3(dx, 0, 0), new V3(dx, -0.42, dz), 0.006, '#4a4440', 3);
  P(sv, box(0.7, 0.05, 0.04), WOOD, 0, -0.44, 0.2); P(sv, box(0.7, 0.05, 0.04), WOOD, 0, -0.44, -0.2);
  P(sv, box(0.04, 0.05, 0.44), WOOD, 0.33, -0.44, 0); P(sv, box(0.04, 0.05, 0.44), WOOD, -0.33, -0.44, 0);
  P(sv, box(0.64, 0.012, 0.38), '#7d7364', 0, -0.455, 0);
  P(sv, box(0.4, 0.03, 0.22), '#b59670', 0.03, -0.435, 0.02);
  A.push(t => { sv.rotation.z = Math.sin(t * 4.5) * 0.12; });
  // buckets and a wheelbarrow
  for (const [x, z, col] of [[0.8, 1.5, '#2e2a27'], [0.88, 1.75, '#2e2a27'], [2.45, 1.45, '#e2752f']]) {
    P(g, cyl(0.11, 0.085, 0.17, 8), col, x, T + 0.085, z);
    P(g, cyl(0.1, 0.1, 0.01, 8), DIRT, x, T + 0.15, z);
  }
  const wb = new THREE.Group(); wb.position.set(0.95, T, 2.4); wb.rotation.y = 0.5; g.add(wb);
  P(wb, box(0.48, 0.17, 0.34), '#4f7f5a', 0, 0.3, 0);
  P(wb, box(0.4, 0.02, 0.28), DIRT, 0, 0.39, 0);
  P(wb, cyl(0.1, 0.1, 0.05, 10), '#2b2b30', -0.33, 0.1, 0, { rx: PI / 2 });
  for (const s of [-1, 1]) {
    rod(wb, new V3(-0.33, 0.1, s * 0.08), new V3(0.5, 0.3, s * 0.15), 0.014, '#5b5f63', 4);
    P(wb, box(0.03, 0.2, 0.03), '#5b5f63', 0.15, 0.1, s * 0.12);
  }
  // a shovel leaning on the trench pegs, and crates by the cliff
  rod(g, new V3(2.3, T, 0.2), new V3(2.42, T + 0.95, 0.05), 0.015, WOOD, 4);
  P(g, box(0.14, 0.18, 0.02), '#7a7f84', 2.31, T + 0.08, 0.19, { rz: -0.12 });
  P(g, box(0.4, 0.3, 0.32), '#a77b4f', -1.05, T + 0.15, -1.1);
  P(g, box(0.3, 0.22, 0.26), '#b98d5f', -1.0, T + 0.41, -1.12, { ry: 0.3 });
  g.userData.solid = [[0, -2.3, 1.0], [-1.75, -2.0, 0.9], [1.75, -2.0, 0.9], [-1.6, 1.0, 0.85], [1.6, 0.83, 0.7], [1.95, 2.05, 0.45], [0.95, 2.4, 0.35]];
  g.userData.tall = [[0, -2.4, 1.0, 4.1], [-1.8, -2.1, 1.0, 3.0], [1.8, -2.1, 1.0, 3.0]];
  g.userData.door = [0, 3.3];
  if (own) ownAnims(g, A);
  return g;
}

// =====================================================================================================================
// 4. Benban Solar Park's control building: a low white block with panels on the roof, a sheltered row of inverter
// cabinets, a fenced substation with two transformers, a weather mast with a spinning cup anemometer, and a demo
// tracker that follows the sun across the sky.
// =====================================================================================================================
const ribbonMat = once(() => {
  const rects = [];
  const t = canvasTex(256, 32, (x, w, h) => {
    x.fillStyle = '#2f4f63'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 3 ? '#3b6178' : '#4f7790'; x.fillRect(i * 32 + 2, 2, 28, h - 4); rects.push([i * 32 + 2, 2, 28, h - 4]); }
    x.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 4, 3, 6, h - 6);
    x.fillStyle = '#eef0ef'; for (let i = 0; i <= 8; i++) x.fillRect(i * 32 - 1, 0, 2.5, h);
  }, true);
  return nightWin(soft({ map: t, roughness: 0.3, metalness: 0.15 }), 256, 32, rects, 0.85, 19);
});
const fenceMat = once(() => {
  const t = canvasTex(32, 32, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.strokeStyle = '#c4cacf'; x.lineWidth = 2.2;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h); x.moveTo(w, 0); x.lineTo(0, h); x.stroke();
  }, true);
  return soft({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 });
});
export function solarHub(c = '#e39a14', A) {
  const own = !A; A = A || [];
  const g = g0(); dais(g, '#eadcc0');
  const F = 0.145, W = 2.9, D = 1.75, H = 1.55, Z0 = -1.65, Z1 = Z0 + D, WHITE = '#f5f4ef';
  // gravel round the building
  P(g, box(5.4, 0.02, 2.4), '#ddd0b4', 0, F, -0.55);
  // the control building
  P(g, box(W, H, D), WHITE, 0, F + H / 2, (Z0 + Z1) / 2);
  P(g, box(W + 0.04, 0.2, D + 0.04), '#dcd8cc', 0, F + 0.1, (Z0 + Z1) / 2);
  P(g, box(W + 0.08, 0.08, D + 0.08), '#e3e1d8', 0, F + H + 0.04, (Z0 + Z1) / 2);
  for (const s of [-1, 1]) {
    P(g, quad(0.9, 0.42, 0, 3.5), ribbonMat(), s * 0.95, F + 0.78, Z1 + 0.006);
    P(g, quad(1.4, 0.42, 0, 5.5), ribbonMat(), s * (W / 2 + 0.006), F + 0.78, -0.75, { ry: s * PI / 2 });
  }
  P(g, quad(2.6, 0.42, 0, 10), ribbonMat(), 0, F + 0.78, Z0 - 0.006, { ry: PI });
  // entrance: glass doors, a canopy on two columns, the name above
  P(g, box(0.72, 1.0, 0.03), '#2c3d4a', 0, F + 0.5, Z1 + 0.01);
  P(g, box(0.025, 1.0, 0.04), '#e6eaec', 0, F + 0.5, Z1 + 0.015);
  P(g, box(1.4, 0.06, 0.62), '#e9ebe8', 0, F + 1.12, Z1 + 0.3);
  P(g, box(1.42, 0.05, 0.02), c, 0, F + 1.12, Z1 + 0.61);
  for (const x of [-0.62, 0.62]) P(g, cyl(0.03, 0.03, 1.1, 6), '#e9ebe8', x, F + 0.55, Z1 + 0.55);
  sign(g, LL('本班太阳能公园', 'Benban Solar Park'), 2.3, 0.27, 0, F + 1.36, Z1 + 0.008, { bg: '#ffffff', fg: '#1f4f86', border: c });
  // roof: two rows of panels on low racks, an air-conditioning unit
  for (const z of [-1.22, -0.48]) {
    pvRow(g, 3, 2.2, 0.6, -0.25, F + H + 0.27, z, 0.42);
    for (const x of [-1.25, -0.25, 0.75]) P(g, box(0.05, 0.22, 0.4), '#9aa3ab', x, F + H + 0.15, z);
  }
  P(g, box(0.36, 0.24, 0.5), '#d9dde0', 1.15, F + H + 0.16, -0.85);
  P(g, cyl(0.12, 0.12, 0.02, 10), '#8d969c', 1.15, F + H + 0.29, -0.85);
  // inverter cabinets under a shade roof
  P(g, box(1.3, 0.06, 0.62), '#cfcac0', 2.22, F + 0.03, -0.28);
  for (const x of [1.82, 2.22, 2.62]) {
    P(g, box(0.34, 0.62, 0.3), '#e1e5e8', x, F + 0.37, -0.3);
    P(g, box(0.22, 0.18, 0.01), '#8d969c', x, F + 0.22, -0.145);
    P(g, box(0.05, 0.05, 0.01), GL('#4be07a', 0.9), x + 0.1, F + 0.6, -0.145);
  }
  P(g, box(1.36, 0.04, 0.66), '#b9c1c7', 2.22, F + 0.95, -0.28);
  for (const x of [1.58, 2.86]) for (const z of [-0.56, 0.0]) P(g, cyl(0.02, 0.02, 0.92, 5), '#9aa3ab', x, F + 0.48, z);
  P(g, box(0.36, 0.06, 0.08), '#8d969c', 1.6, F + 0.75, -0.3);
  // the substation: gravel yard, chain-link fence, two transformers and a gantry
  const SX0 = -2.85, SX1 = -1.7, SZ0 = -1.3, SZ1 = 0.65, sxc = (SX0 + SX1) / 2, szc = (SZ0 + SZ1) / 2;
  P(g, box(SX1 - SX0, 0.03, SZ1 - SZ0), '#b8b1a3', sxc, F + 0.015, szc);
  const fh = 0.72;
  P(g, quad(SX1 - SX0, fh, 0, (SX1 - SX0) / 0.12, 0, fh / 0.12), fenceMat(), sxc, F + fh / 2, SZ1);
  P(g, quad(SX1 - SX0, fh, 0, (SX1 - SX0) / 0.12, 0, fh / 0.12), fenceMat(), sxc, F + fh / 2, SZ0);
  for (const x of [SX0, SX1]) P(g, quad(SZ1 - SZ0, fh, 0, (SZ1 - SZ0) / 0.12, 0, fh / 0.12), fenceMat(), x, F + fh / 2, szc, { ry: PI / 2 });
  for (const [x, z] of [[SX0, SZ0], [SX1, SZ0], [SX0, SZ1], [SX1, SZ1], [sxc, SZ1], [sxc, SZ0], [SX1, szc], [SX0, szc]]) P(g, cyl(0.022, 0.022, fh + 0.06, 5), '#8f989f', x, F + (fh + 0.06) / 2, z);
  P(g, box(0.18, 0.15, 0.01), '#f2c230', sxc, F + 0.45, SZ1 + 0.01);
  P(g, box(0.04, 0.09, 0.012), '#2b2b30', sxc, F + 0.45, SZ1 + 0.012, { rz: 0.4 });
  for (const z of [-0.75, 0.15]) {
    P(g, box(0.5, 0.44, 0.36), '#8e9c92', -2.3, F + 0.25, z);
    for (const s of [-1, 1]) for (const dz of [-0.1, 0, 0.1]) P(g, box(0.06, 0.34, 0.03), '#7d8a81', -2.3 + s * 0.28, F + 0.24, z + dz);
    for (const dx of [-0.15, 0, 0.15]) { P(g, cyl(0.025, 0.035, 0.22, 6), '#7a4b33', -2.3 + dx, F + 0.58, z); P(g, cyl(0.045, 0.045, 0.02, 6), '#7a4b33', -2.3 + dx, F + 0.62, z); }
  }
  for (const x of [-2.75, -1.85]) P(g, box(0.06, 1.35, 0.06), '#9aa3ab', x, F + 0.675, -1.2);
  P(g, box(1.0, 0.06, 0.06), '#9aa3ab', -2.3, F + 1.35, -1.2);
  for (const dx of [-0.15, 0, 0.15]) {
    P(g, cyl(0.03, 0.03, 0.16, 6), '#7a4b33', -2.3 + dx, F + 1.24, -1.2);
    rod(g, new V3(-2.3 + dx, F + 1.16, -1.2), new V3(-2.3 + dx, F + 0.64, -0.75), 0.006, '#4a4f53', 3);
  }
  // the weather mast: a slim pole on guy wires, a cup anemometer and a wind vane on the cross-arm, a red light on top
  const mx = 2.05, mz = 1.55, MH = 3.3;
  P(g, box(0.3, 0.08, 0.3), '#cfcac0', mx, F + 0.04, mz);
  P(g, cyl(0.03, 0.045, MH, 6), '#c9ced2', mx, F + MH / 2, mz);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4; rod(g, new V3(mx + Math.cos(a) * 0.62, F, mz + Math.sin(a) * 0.45), new V3(mx, F + 2.2, mz), 0.005, '#7d868c', 3); }
  P(g, box(0.18, 0.22, 0.1), '#eceff1', mx, F + 1.15, mz + 0.07);
  P(g, box(0.04, 0.04, 0.01), GL('#4be07a', 0.9), mx + 0.04, F + 1.2, mz + 0.125);
  pvRow(g, 1, 0.3, 0.24, mx, F + 1.62, mz + 0.12, 0.6);
  P(g, box(0.96, 0.03, 0.03), '#c9ced2', mx, F + MH - 0.05, mz);
  P(g, sph(0.05, 8, 6), GL('#ff4a3a', 1.0), mx, F + MH + 0.04, mz);
  P(g, box(0.025, 0.14, 0.025), '#c9ced2', mx - 0.44, F + MH + 0.03, mz);
  const anem = live(new THREE.Group()); anem.position.set(mx - 0.44, F + MH + 0.1, mz); g.add(anem);
  P(anem, cyl(0.025, 0.025, 0.1, 6), '#e9ecee', 0, 0, 0);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU, cxp = Math.cos(a) * 0.22, czp = Math.sin(a) * 0.22;
    P(anem, box(0.22, 0.014, 0.014), '#e9ecee', cxp / 2, 0.04, czp / 2, { ry: -a });
    P(anem, new THREE.SphereGeometry(0.065, 8, 4, 0, TAU, 0, PI / 2), c, cxp, 0.04, czp, { rx: PI / 2, ry: -a, order: 'YXZ' });
  }
  const vane = live(new THREE.Group()); vane.position.set(mx + 0.42, F + MH + 0.02, mz); g.add(vane);
  P(vane, cyl(0.012, 0.012, 0.08, 4), '#e9ecee', 0, -0.03, 0);
  P(vane, box(0.36, 0.015, 0.015), '#e9ecee', 0, 0.01, 0);
  P(vane, box(0.01, 0.1, 0.12), c, -0.17, 0.03, 0);
  P(vane, new THREE.ConeGeometry(0.03, 0.08, 4), c, 0.2, 0.01, 0, { rz: -PI / 2 });
  A.push(t => { anem.rotation.y = t * 5.5; vane.rotation.y = Math.sin(t * 0.7) * 0.5 + Math.sin(t * 1.9) * 0.12; });
  // a single-axis tracker that tilts to follow the sun: two panels on a torque tube
  const tx = -1.75, tz = 1.6;
  for (const dz of [-0.55, 0.55]) P(g, box(0.07, 0.62, 0.07), '#9aa3ab', tx, F + 0.31, tz + dz);
  const trk = live(new THREE.Group()); trk.position.set(tx, F + 0.66, tz); g.add(trk);
  P(trk, cyl(0.035, 0.035, 1.3, 8), '#aab2b9', 0, 0, 0, { rx: PI / 2 });
  P(trk, box(0.94, 0.035, 1.32), '#c3cbd3', 0, 0.04, 0);
  P(trk, quad(0.9, 1.28, 0, 1, 0, 2), pvMat(), 0, 0.06, 0, { rx: -PI / 2 });
  A.push(t => { trk.rotation.z = Math.sin(t * 0.25) * 0.55; });
  // the career's colour: a little sun floating over the cabinets, its rays slowly turning
  const sun = live(new THREE.Group()); sun.position.set(2.22, F + 1.5, -0.28); g.add(sun);
  P(sun, sph(0.16, 12, 8), GL(c, 0.7), 0, 0, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P(sun, new THREE.ConeGeometry(0.05, 0.14, 4), GL(c, 0.7), Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0, { rz: a - PI / 2, s: [1, 1, 0.4] }); }
  A.push(t => { sun.rotation.z = t * 0.5; sun.position.y = F + 1.5 + Math.sin(t * 1.4) * 0.08; });
  g.userData.solid = [[0, -0.78, 1.65], [-2.27, -0.33, 0.95], [2.22, -0.28, 0.7], [mx, mz, 0.3], [tx, tz, 0.65]];
  g.userData.tall = [[0, -0.78, 1.65, 2.1], [mx, mz, 0.3, 3.6]];
  g.userData.door = [0, 3.3];
  if (own) ownAnims(g, A);
  return g;
}

// 5. A field of photovoltaic panels: `rows` rows of `cols` tilted panels on posts, rows 1.6 apart, facing +z.
export function solarField(cols = 6, rows = 4) {
  const g = g0(), L = 1.04, D = 0.95, tilt = 0.45, sol = [], ys = Math.sin(tilt) * D / 2, zs = Math.cos(tilt) * D / 2;
  const posts = [];
  for (let i = 0; i < cols; i += 2) posts.push(i);
  posts.push(cols);
  for (let j = 0; j < rows; j++) {
    const z = (j - (rows - 1) / 2) * 1.6, yc = 0.4 + ys;
    pvRow(g, cols, cols * L, D, 0, yc, z, tilt);
    for (const i of posts) {
      const x = -cols * L / 2 + i * L + (i === 0 ? 0.12 : i === cols ? -0.12 : 0), f = 0.75;
      const hf = yc - ys * f - 0.02, hb = yc + ys * f - 0.02;
      P(g, box(0.05, hf, 0.05), '#9aa3ab', x, hf / 2, z + zs * f);
      P(g, box(0.05, hb, 0.05), '#9aa3ab', x, hb / 2, z - zs * f);
    }
    for (let i = 0; i < cols; i++) sol.push([-cols * L / 2 + (i + 0.5) * L, z, 0.55]);
  }
  g.userData.solid = sol;
  return g;
}

// =====================================================================================================================
// 6. The Cairo Tower: a slender shaft in a lotus lattice, flaring at the top like an opening flower into the
// observation deck and the round restaurant, a mast with a red light on top.
// =====================================================================================================================
const towerLattice = once(() => {
  const draw = lit => canvasTex(64, 64, (x, w, h) => {
    x.fillStyle = lit ? '#ffb45c' : '#b0876a'; x.fillRect(0, 0, w, h);
    if (lit) { const gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,240,200,.9)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }
    x.strokeStyle = lit ? '#000' : '#f1e8d6'; x.lineWidth = 8; x.lineCap = 'square';
    x.beginPath(); x.moveTo(-4, -4); x.lineTo(w + 4, h + 4); x.moveTo(w + 4, -4); x.lineTo(-4, h + 4); x.stroke();
    x.fillStyle = lit ? '#000' : '#f4ecda';
    for (const [px, py] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) { x.beginPath(); x.ellipse(px, py, 7, 9, 0, 0, TAU); x.fill(); }
    if (!lit) { x.fillStyle = '#d7c6a6'; for (const [px, py] of [[w / 2, 6], [w / 2, h - 6]]) { x.beginPath(); x.ellipse(px, py, 3, 5, 0, 0, TAU); x.fill(); } }
  }, true);
  const day = draw(false), night = draw(true);
  day.repeat.set(9, 24); night.repeat.set(9, 24);
  return nightMap(soft({ map: day, roughness: 0.8 }), night, 0.7);
});
const ringWin = once(() => {
  const rects = [];
  const t = canvasTex(256, 32, (x, w, h) => {
    x.fillStyle = '#e9e1cf'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#35556a' : '#41657c'; x.fillRect(i * 16 + 2, 4, 12, h - 8); rects.push([i * 16 + 2, 4, 12, h - 8]); }
    x.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 16; i++) x.fillRect(i * 16 + 3, 5, 3, h - 10);
  }, true);
  t.repeat.set(2, 1);
  return nightWin(soft({ map: t, roughness: 0.35, metalness: 0.1 }), 256, 32, rects, 0.9, 13);
});
export function cairoTower() {
  const g = g0([[0, 0, 0.95]], [[0, 0, 1.1, 9.4]]);
  const CREAM = '#eee5d2', TEAL = '#3f8f8a';
  // the pedestal and a small entrance on the front
  P(g, cyl(1.05, 1.15, 0.3, 16), '#cbbd9e', 0, 0.15, 0);
  P(g, cyl(0.9, 0.95, 0.12, 16), '#ddd2b9', 0, 0.36, 0);
  P(g, box(0.72, 0.9, 0.42), '#d8c9a8', 0, 0.75, 0.7);
  P(g, box(0.8, 0.08, 0.5), '#c9b896', 0, 1.24, 0.72);
  P(g, box(0.36, 0.62, 0.02), '#3a2f28', 0, 0.73, 0.92);
  P(g, box(0.4, 0.06, 0.03), '#c9a54a', 0, 1.08, 0.925);
  // the lattice shaft, widening near the top
  const pts = [[0.7, 0.42], [0.64, 1.2], [0.57, 2.6], [0.53, 4.2], [0.53, 5.4], [0.57, 6.2], [0.68, 6.75], [0.9, 7.15]].map(([r, y]) => V2(r, y));
  const shaft = new THREE.LatheGeometry(pts, 16), p = shaft.attributes.position, uv = shaft.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (p.getY(i) - 0.42) / 6.73);
  P(g, shaft, towerLattice(), 0, 0, 0);
  // lotus petals opening round the top of the shaft
  const ps = new THREE.Shape([V2(-0.15, 0), V2(0.15, 0)]);
  ps.quadraticCurveTo(0.27, 0.4, 0, 0.86); ps.quadraticCurveTo(-0.27, 0.4, -0.15, 0);
  const petal = prof(ps, 0.05, -0.025, 3);
  for (let i = 0; i < 12; i++) {
    const f = new THREE.Group(); f.position.y = 5.98; f.rotation.y = i / 12 * TAU + PI / 12; g.add(f);
    P(f, petal, i % 2 ? CREAM : '#e2d6bc', 0, 0, i % 2 ? 0.6 : 0.58, { rx: i % 2 ? 0.55 : 0.3 });
  }
  P(g, new THREE.TorusGeometry(0.6, 0.05, 6, 20), TEAL, 0, 6.02, 0, { rx: PI / 2 });
  // the observation deck, the round restaurant above it, the cap and the mast
  P(g, cyl(1.0, 0.9, 0.1, 18), CREAM, 0, 7.2, 0);
  P(g, ocyl(0.9, 0.9, 0.42, 18), ringWin(), 0, 7.46, 0);
  P(g, cyl(1.1, 1.02, 0.08, 18), CREAM, 0, 7.71, 0);
  P(g, ocyl(1.08, 1.08, 0.12, 18), '#cfd6d8', 0, 7.81, 0);
  P(g, ocyl(1.09, 1.09, 0.02, 18), TEAL, 0, 7.87, 0);
  P(g, ocyl(0.8, 0.84, 0.36, 18), ringWin(), 0, 7.93, 0);
  P(g, cyl(0.56, 0.86, 0.12, 18), CREAM, 0, 8.17, 0);
  P(g, new THREE.SphereGeometry(0.5, 16, 4, 0, TAU, 0, PI / 2), '#e2d6bc', 0, 8.2, 0, { s: [1, 0.35, 1] });
  P(g, cyl(0.03, 0.07, 1.0, 6), '#c9ced2', 0, 8.75, 0);
  P(g, sph(0.06, 8, 6), GL('#ff4a3a', 1.0), 0, 9.28, 0);
  return g;
}

// =====================================================================================================================
// 7. Khan el-Khalili: a market lane running along x (kept clear 1.6 wide), shops on both sides facing it with wooden
// mashrabiya bays, striped awnings, spice cones, brass lamps, carpets and coloured glass lanterns, and an old stone gate
// with a pointed arch at the east end.
// =====================================================================================================================
const BZ_WALL = ['#d9bf93', '#e3cfa7', '#cfa977', '#e8d8b8'], BZ_CW = 128, BZ_UH = 128, BZ_LH = 96;
const bazaarMat = once(() => {
  const rects = [];
  const t = canvasTex(BZ_CW * 4, BZ_UH + BZ_LH, x => BZ_WALL.forEach((wall, k) => {
    const r = rnd(41 + k);
    x.save(); x.translate(k * BZ_CW, 0);
    x.fillStyle = wall; x.fillRect(0, 0, BZ_CW, BZ_UH + BZ_LH);
    // upper floor: stone courses, a frieze, a small grilled window, old stains
    x.fillStyle = 'rgba(120,85,45,.12)'; for (let y = 16; y < BZ_UH; y += 14) x.fillRect(0, y, BZ_CW, 1.5);
    x.fillStyle = '#8a5a3a'; x.fillRect(0, 0, BZ_CW, 7);
    x.fillStyle = '#e9d9b6'; for (let i = 0; i < 16; i++) x.fillRect(i * 8 + 2, 2, 4, 3);
    x.fillStyle = '#2a1d14'; x.fillRect(90, 36, 22, 34); rects.push([k * BZ_CW + 90, 36, 22, 34]);
    x.fillStyle = '#6a4a30'; for (let i = 0; i < 4; i++) { x.fillRect(90 + i * 7, 36, 2, 34); x.fillRect(90, 36 + i * 11, 22, 2); }
    for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(90,60,30,${0.05 + r() * 0.07})`; x.fillRect(r() * BZ_CW, 10 + r() * 80, 6 + r() * 10, 20 + r() * 30); }
    // the shop opening under an arch, full of goods
    const y0 = BZ_UH;
    x.fillStyle = '#2a1d14'; x.beginPath(); x.moveTo(8, y0 + BZ_LH); x.lineTo(8, y0 + 22); x.quadraticCurveTo(64, y0 - 4, 120, y0 + 22); x.lineTo(120, y0 + BZ_LH); x.fill();
    rects.push([k * BZ_CW + 10, y0 + 14, 108, BZ_LH - 14]);
    x.fillStyle = '#6a4a30'; for (const y of [y0 + 40, y0 + 64]) x.fillRect(10, y, 108, 3);
    const goods = [['#e3a21a', '#c8402a', '#7c8f3a', '#a8722e', '#e86a1a'], ['#d9b04a', '#f0c860', '#c0392b', '#2e86c1', '#27ae60'], ['#c0392b', '#2e5fa8', '#e3a21a', '#7d3c98', '#16a085'], ['#d9a441', '#b87333', '#e8c66a', '#9a6a30', '#f0d080']][k];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
      x.fillStyle = goods[(i + row * 2) % goods.length];
      const gx = 16 + i * 11.5, gy = y0 + 28 + row * 24;
      if (k === 0) { x.fillRect(gx, gy + 4, 8, 10); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(gx + 1, gy + 4, 2, 10); }
      else if (k === 1) { x.beginPath(); x.moveTo(gx + 4, gy); x.lineTo(gx + 9, gy + 8); x.lineTo(gx + 4, gy + 16); x.lineTo(gx - 1, gy + 8); x.fill(); }
      else if (k === 2) x.fillRect(gx, gy - 2, 9, 20);
      else { x.beginPath(); x.arc(gx + 4, gy + 8, 5, 0, TAU); x.fill(); }
    }
    x.restore();
  }));
  return nightWin(soft({ map: t, roughness: 0.85 }), BZ_CW * 4, BZ_UH + BZ_LH, rects, 0.9, 23);
});
const mashMat = once(() => {
  const t = canvasTex(64, 64, (x, w, h) => {
    x.fillStyle = '#2b1b10'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#7a5232';
    for (let i = 0; i <= 8; i++) { x.fillRect(i * 8 - 1, 0, 2, h); x.fillRect(0, i * 8 - 1, w, 2); }
    x.fillStyle = '#9a6c44'; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { x.beginPath(); x.arc(i * 8, j * 8, 2.4, 0, TAU); x.fill(); }
    x.fillStyle = '#5a3a22'; x.fillRect(0, 0, w, 4); x.fillRect(0, h - 4, w, 4); x.fillRect(0, 0, 4, h); x.fillRect(w - 4, 0, 4, h);
  });
  return soft({ map: t, roughness: 0.8 });
});
const carpetMat = once(() => {
  const t = canvasTex(256, 128, x => {
    const C = [['#a8322a', '#1f3f6e', '#e8c97a'], ['#1f3f6e', '#a8322a', '#efe2c4'], ['#7a2e4a', '#d9a441', '#f2e6cc'], ['#2f6f5a', '#b8432f', '#f0d9a0']];
    C.forEach(([a, b, l], i) => {
      x.save(); x.translate(i * 64, 0);
      x.fillStyle = a; x.fillRect(0, 0, 64, 128);
      x.fillStyle = b; x.fillRect(5, 5, 54, 118);
      x.fillStyle = a; x.fillRect(10, 10, 44, 108);
      x.fillStyle = l; x.beginPath(); x.moveTo(32, 30); x.lineTo(48, 64); x.lineTo(32, 98); x.lineTo(16, 64); x.fill();
      x.fillStyle = b; x.beginPath(); x.moveTo(32, 44); x.lineTo(40, 64); x.lineTo(32, 84); x.lineTo(24, 64); x.fill();
      x.fillStyle = l; for (let j = 0; j < 8; j++) { x.fillRect(12 + j * 5.5, 14, 3, 3); x.fillRect(12 + j * 5.5, 111, 3, 3); }
      x.fillStyle = '#f4ecda'; for (let j = 0; j < 12; j++) { x.fillRect(4 + j * 5, 0, 2, 4); x.fillRect(4 + j * 5, 124, 2, 4); }
      x.restore();
    });
  });
  return soft({ map: t, roughness: 0.95 });
});
const AWN = [['#c0392b', '#f4ecda'], ['#1f6f8b', '#f4ecda'], ['#2f7d4b', '#f2c94c'], ['#8e3b6e', '#f4ecda']];
const awnMat = once(() => AWN.map(([a, b]) => soft({ map: canvasTex(64, 8, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * 8, 0, 8, h); } }), roughness: 0.9 })));
const SPICE = ['#e3a21a', '#c8402a', '#a8722e', '#7c8f3a', '#e86a1a', '#8c2f3a', '#d9b53a'];
const LANTERN_C = ['#e8463a', '#3fae5a', '#3a7fe0', '#f2b632', '#b25ad8'];
function bzShop(g, x, side, w, h, k, seed) {
  const s = new THREE.Group(); s.position.set(x, 0, side * 0.85); if (side > 0) s.rotation.y = PI; g.add(s);
  const r = rnd(seed), wall = BZ_WALL[k], LOW = 1.45, D = 1.6, REC = 0.42, WOOD = '#6a4428';
  P(s, box(w, LOW, D - REC), wall, 0, LOW / 2, -REC - (D - REC) / 2);
  P(s, box(w, h - LOW, D), wall, 0, LOW + (h - LOW) / 2, -D / 2);
  P(s, quad(w - 0.06, LOW - 0.02, (k + 0.01) / 4, (k + 0.99) / 4, 0, BZ_LH / (BZ_UH + BZ_LH)), bazaarMat(), 0, LOW / 2, -REC + 0.006);
  P(s, quad(w, h - LOW, (k + 0.01) / 4, (k + 0.99) / 4, BZ_LH / (BZ_UH + BZ_LH), 1), bazaarMat(), 0, LOW + (h - LOW) / 2, 0.006);
  P(s, box(w + 0.02, 0.08, 0.1), WOOD, 0, LOW - 0.02, -0.03);
  P(s, box(w + 0.04, 0.08, D + 0.06), '#f0e4cc', 0, h + 0.04, -D / 2);
  // a mashrabiya bay on the upper floor, off to one side
  const mw = Math.min(0.95, w * 0.42), mx = -w * 0.18, my = LOW + Math.min(0.55, (h - LOW) * 0.5);
  P(s, box(mw, 0.58, 0.26), mashMat(), mx, my, 0.13);
  P(s, box(mw + 0.1, 0.06, 0.32), WOOD, mx, my + 0.32, 0.14);
  P(s, box(mw + 0.06, 0.05, 0.3), WOOD, mx, my - 0.31, 0.13);
  // the striped awning over the shop front
  const ak = (k + seed) % 4;
  P(s, box(w * 0.88, 0.025, 0.46), awnMat()[ak], 0, LOW - 0.14, 0.2, { rx: 0.38 });
  P(s, box(w * 0.88, 0.07, 0.02), AWN[ak][0], 0, LOW - 0.26, 0.42);
  if (k === 0 || k === 2) {
    // a table of spice cones
    P(s, box(w * 0.62, 0.4, 0.34), '#8a5a3a', 0, 0.2, -0.22);
    for (let i = 0; i < 5; i++) {
      const cx = -w * 0.26 + i * w * 0.13, ch = 0.16 + r() * 0.06;
      P(s, new THREE.ConeGeometry(0.08, ch, 5), SPICE[(i + seed) % SPICE.length], cx, 0.4 + ch / 2, -0.2);
    }
    if (k === 2) P(s, quad(0.42, 0.8, (seed % 4) / 4, (seed % 4 + 1) / 4, 0, 1), carpetMat(), w / 2 - 0.3, LOW / 2 + 0.05, -REC + 0.012);
  } else {
    // brass lamps hanging under the awning, trays and pots on the counter
    P(s, box(w * 0.62, 0.4, 0.3), '#7a4e32', 0, 0.2, -0.24);
    for (let i = 0; i < 2; i++) P(s, cyl(0.13, 0.13, 0.02, 7), '#d4a640', -w * 0.12 + i * w * 0.24, 0.41, -0.24);
    for (let i = 0; i < 3; i++) {
      const lx = -w * 0.3 + i * w * 0.3;
      P(s, new THREE.OctahedronGeometry(0.075, 0), GL(i === 1 ? LANTERN_C[(seed + i) % 5] : '#f3c35a', 0.75), lx, LOW - 0.42, -0.18, { s: [1, 1.35, 1] });
      P(s, new THREE.ConeGeometry(0.06, 0.07, 4), '#c9a54a', lx, LOW - 0.31, -0.18);
    }
    if (k === 3) P(s, quad(0.42, 0.8, ((seed + 1) % 4) / 4, ((seed + 1) % 4 + 1) / 4, 0, 1), carpetMat(), -w / 2 + 0.3, LOW / 2 + 0.05, -REC + 0.012);
  }
  // the plain back wall gets two small windows
  win(s, (seed % 2 ? 0.25 : -0.25) * w, h - 0.6 - (seed % 3) * 0.1, -D - 0.016, PI, 0.3);
  return s;
}
export function bazaar() {
  const g = g0();
  // the lane: worn stone paving
  P(g, box(9.95, 0.04, 1.7), '#cbb895', -0.025, 0.02, 0);
  for (let i = 0; i < 14; i++) P(g, quad(0.035, 1.7).rotateX(-PI / 2), '#b9a684', -4.8 + i * 0.66, 0.042, 0);
  // the shops, four on each side, all different
  const N = [[2.2, 2.35, 0], [2.3, 2.85, 1], [2.2, 2.55, 2], [2.3, 2.95, 3]];
  const S = [[2.25, 2.7, 1], [2.2, 2.4, 2], [2.3, 2.9, 3], [2.25, 2.5, 0]];
  const solid = [], tall = [];
  for (const [side, row] of [[-1, N], [1, S]]) {
    let x = -4.95;
    row.forEach(([w, h, k], i) => {
      bzShop(g, x + w / 2, side, w, h, k, i * 3 + (side > 0 ? 2 : 0));
      solid.push([x + w / 2 - 0.55, side * 1.7, 0.85], [x + w / 2 + 0.55, side * 1.7, 0.85]);
      tall.push([x + w / 2, side * 1.65, 1.2, h]);
      x += w;
    });
  }
  // strings of coloured glass lanterns across the lane
  for (const [lx, sag] of [[-3.6, 0.12], [-1.3, 0.16], [1.0, 0.12], [3.2, 0.15]]) {
    const pt = t => new V3(lx, 2.3 - Math.sin(PI * t) * sag, -0.85 + 1.7 * t);
    for (let i = 0; i < 2; i++) rod(g, pt(i / 2), pt((i + 1) / 2), 0.008, '#3a2f2a', 3);
    for (let i = 1; i <= 3; i++) {
      const p = pt(i / 4), q = i % 2 ? 1.25 : 1, y = p.y - 0.06 - 0.155 * q;
      P(g, new THREE.OctahedronGeometry(0.08 * q, 0), GL(LANTERN_C[(i + Math.round(lx * 3) + 10) % 5], 0.85), lx, y, p.z, { s: [1, 1.45, 1] });
      P(g, new THREE.ConeGeometry(0.065 * q, 0.08, 4), '#c9a54a', lx, y + 0.115 * q + 0.02, p.z);
    }
  }
  // the old stone gate at the east end: a pointed arch between two piers, striped courses, merlons
  const GX = 4.25, GD = 0.7, GW = 1.95, GH = 3.3, STONE = '#d2b78c';
  const gs = new THREE.Shape();
  gs.moveTo(-GW, 0); gs.lineTo(-0.85, 0); gs.lineTo(-0.85, 1.85); pointed(gs, 0, 1.7, 1.85, 0.8); gs.lineTo(0.85, 0); gs.lineTo(GW, 0); gs.lineTo(GW, GH); gs.lineTo(-GW, GH); gs.lineTo(-GW, 0);
  P(g, prof(gs, GD, 0, 8).rotateY(PI / 2), STONE, GX, 0, 0);
  for (const y of [0.6, 1.2]) for (const s of [-1, 1]) P(g, box(GD + 0.04, 0.1, GW - 0.85), y === 0.6 ? '#b46a45' : '#ead9b8', GX + GD / 2, y, s * (GW + 0.85) / 2);
  for (const [y, col] of [[2.75, '#b46a45'], [3.22, '#ead9b8']]) P(g, box(GD + 0.04, 0.1, 2 * GW + 0.02), col, GX + GD / 2, y, 0);
  for (let i = 0; i < 7; i++) P(g, new THREE.ConeGeometry(0.2, 0.36, 4, 1).rotateY(PI / 4), STONE, GX + GD / 2, GH + 0.18, -GW + 0.25 + i * (2 * GW - 0.5) / 6, { s: [1.2, 1, 0.8] });
  const lbl = sign(g, LL('汗·哈利利市场', 'Khan el-Khalili'), 1.75, 0.3, GX + GD + 0.01, 3.0, 0, { ry: PI / 2, bg: '#3b2a1e', fg: '#f2d07a' });
  const back = lbl.clone(); back.position.x = GX - 0.01; back.rotation.y = -PI / 2; g.add(back);
  // a lamp hanging in the archway
  P(g, box(0.008, 0.3, 0.008), '#3a2f2a', GX + GD / 2, 2.45, 0);
  P(g, new THREE.OctahedronGeometry(0.1, 0), GL('#f3c35a', 0.9), GX + GD / 2, 2.2, 0, { s: [1, 1.4, 1] });
  solid.push([GX + GD / 2, -1.45, 0.6], [GX + GD / 2, 1.45, 0.6]);
  tall.push([GX + GD / 2, -1.4, 0.7, GH + 0.3], [GX + GD / 2, 1.4, 0.7, GH + 0.3]);
  g.userData.solid = solid; g.userData.tall = tall;
  return g;
}

// =====================================================================================================================
// 8. Cairo apartment blocks, six kinds: sand, ochre and cream walls, shuttered windows, balconies with washing,
// water tanks and dishes on the roof, and on some a little shop at street level.
// =====================================================================================================================
const CB = [
  { w: 2.0, d: 1.8, f: 4, wall: '#d9c08f', sh: '#5f7f5a', shop: 1, bal: 'mid' },
  { w: 1.8, d: 1.7, f: 3, wall: '#c99f68', sh: '#7a5236', shop: 0, bal: 'none' },
  { w: 2.2, d: 1.8, f: 5, wall: '#e8dabc', sh: '#5b7083', shop: 1, bal: 'pair' },
  { w: 1.6, d: 1.6, f: 3, wall: '#dcb18a', sh: '#2f6f6a', shop: 1, bal: 'mid' },
  { w: 2.0, d: 1.9, f: 4, wall: '#e3c98f', sh: '#8a5a3a', shop: 0, bal: 'pair' },
  { w: 1.9, d: 1.9, f: 5, wall: '#d4ad76', sh: '#4f6f8f', shop: 0, bal: 'mid', rebar: 1 },
];
const CB_W = 128, CB_F = 64, CB_N = 5, CB_H = CB_F * (CB_N + 1), CB_G = 0.85, CB_FH = 0.78;
const CB_SHOP = () => LL(['杂货', '面包', '果汁', '五金', '药房', '咖啡'], ['Grocery', 'Bakery', 'Juice', 'Hardware', 'Pharmacy', 'Café']); // i18n-ok: lists
const cbMat = once(() => {
  const rects = [], words = CB_SHOP();
  const t = canvasTex(CB_W * CB.length, CB_H, x => CB.forEach((b, i) => {
    const r = rnd(31 + i * 7);
    x.save(); x.translate(i * CB_W, 0);
    x.fillStyle = b.wall; x.fillRect(0, 0, CB_W, CB_H);
    for (let s = 0; s < 14; s++) { x.fillStyle = `rgba(90,60,30,${0.04 + r() * 0.06})`; x.fillRect(r() * CB_W, r() * CB_H * 0.8, 4 + r() * 14, 20 + r() * 50); }
    for (let f = 0; f < CB_N; f++) {
      const y = f * CB_F;
      x.fillStyle = 'rgba(255,250,235,.55)'; x.fillRect(0, y + CB_F - 5, CB_W, 5);
      x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, y + CB_F - 1, CB_W, 1);
      for (let q = 0; q < 3; q++) {
        const wx = 14 + q * 38, wy = y + 12, ww = 26, wh = 38;
        x.fillStyle = '#f3ead8'; x.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
        if (r() < 0.55) {
          x.fillStyle = '#2d3640'; x.fillRect(wx, wy, ww, wh);
          x.fillStyle = 'rgba(160,200,220,.35)'; x.fillRect(wx + 2, wy + 2, 6, wh - 4);
          rects.push([i * CB_W + wx, wy, ww, wh]);
          x.fillStyle = b.sh; x.fillRect(wx - 10, wy, 7, wh); x.fillRect(wx + ww + 3, wy, 7, wh);
        } else {
          x.fillStyle = b.sh; x.fillRect(wx, wy, ww, wh);
          x.fillStyle = 'rgba(0,0,0,.22)'; for (let l = wy + 3; l < wy + wh; l += 4) x.fillRect(wx + 1, l, ww - 2, 1.5);
          x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(wx + ww / 2 - 0.5, wy, 1, wh);
        }
        if (r() < 0.2) { x.fillStyle = '#e6e8ea'; x.fillRect(wx + 3, wy + wh + 3, 20, 9); x.fillStyle = '#9aa1a6'; x.fillRect(wx + 5, wy + wh + 5, 16, 2); }
      }
    }
    // street level: a shop with its sign, or the building's door between two barred windows
    const y = CB_N * CB_F;
    x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, y, CB_W, CB_F);
    if (b.shop) {
      const SC = ['#2f7d5b', '#c0392b', '#e08a1e', '#2f5f8d', '#16a085', '#8e3b6e'][i];
      x.fillStyle = SC; x.fillRect(6, y + 2, CB_W - 12, 15);
      x.fillStyle = '#ffffff'; fitText(x, words[i], CB_W - 24, 12, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(words[i], CB_W / 2, y + 10);
      x.fillStyle = '#2b2420'; x.fillRect(10, y + 20, CB_W - 20, CB_F - 20);
      rects.push([i * CB_W + 10, y + 20, CB_W - 20, CB_F - 20]);
      x.fillStyle = '#8c939a'; x.fillRect(10, y + 20, CB_W - 20, 10);
      x.fillStyle = 'rgba(0,0,0,.25)'; for (let l = y + 22; l < y + 30; l += 3) x.fillRect(10, l, CB_W - 20, 1);
      const goods = ['#e3a21a', '#c8402a', '#f2efe6', '#7fb069', '#2e86c1'];
      for (let row = 0; row < 2; row++) for (let q = 0; q < 10; q++) { x.fillStyle = goods[(q + row + i) % 5]; x.fillRect(16 + q * 10, y + 36 + row * 12, 7, 8); }
    } else {
      x.fillStyle = '#efe4cc'; x.fillRect(48, y + 10, 32, CB_F - 10);
      x.fillStyle = '#5a3d28'; x.fillRect(52, y + 14, 24, CB_F - 14);
      x.fillStyle = '#7a5538'; x.fillRect(54, y + 16, 9, CB_F - 18); x.fillRect(65, y + 16, 9, CB_F - 18);
      for (const wx of [12, 92]) { x.fillStyle = '#2d3640'; x.fillRect(wx, y + 18, 24, 22); rects.push([i * CB_W + wx, y + 18, 24, 22]); x.fillStyle = '#4a4440'; for (let l = 0; l < 5; l++) x.fillRect(wx + 2 + l * 5, y + 18, 1.5, 22); }
    }
    x.restore();
  }));
  return nightWin(soft({ map: t, roughness: 0.9 }), CB_W * CB.length, CB_H, rects, 0.9, 17);
});
const CLOTH = ['#e8463a', '#3a7fe0', '#f2b632', '#f4f1ea', '#3fae5a', '#e07ab0'];
export function cairoBlock(k = 0) {
  const i = ((k % CB.length) + CB.length) % CB.length, b = CB[i], r = rnd(7 + k * 13);
  const { w, d, f } = b, H0 = CB_G + (f - 1) * CB_FH, up = (f - 1) * CB_FH;
  const g = g0([[0, 0, Math.max(w, d) / 2 * 0.95]], [[0, 0, Math.max(w, d) / 2 + 0.15, H0 + 0.7]]);
  const u0 = (i + 0.01) / CB.length, u1 = (i + 0.99) / CB.length, vg = CB_F / CB_H, vu = vg + (f - 1) * CB_F / CB_H;
  P(g, box(w, H0, d), b.wall, 0, H0 / 2, 0);
  P(g, box(w + 0.04, 0.12, d + 0.04), '#cdbb98', 0, 0.06, 0);
  // the facades: windows and shutters on every side, the shop or the front door at street level
  for (const [ry, ww, ox, oz] of [[0, w, 0, d / 2], [PI, w, 0, -d / 2], [PI / 2, d, w / 2, 0], [-PI / 2, d, -w / 2, 0]]) {
    P(g, quad(ww, up, u0, ww < w ? u0 + (u1 - u0) * Math.max(0.67, ww / w) : u1, vg, vu), cbMat(), ox + Math.sin(ry) * 0.006, CB_G + up / 2, oz + Math.cos(ry) * 0.006, { ry });
  }
  P(g, quad(w, CB_G - 0.12, u0, u1, 0.004, vg - 0.003), cbMat(), 0, 0.12 + (CB_G - 0.12) / 2, d / 2 + 0.006);
  for (let n = 1; n < f; n++) P(g, box(w + 0.03, 0.04, d + 0.03), '#efe4cc', 0, CB_G + (n - 1) * CB_FH, 0);
  // parapet
  for (const s of [-1, 1]) {
    P(g, box(w + 0.04, 0.22, 0.06), b.wall, 0, H0 + 0.11, s * (d / 2 - 0.01));
    P(g, box(0.06, 0.22, d), b.wall, s * (w / 2 - 0.01), H0 + 0.11, 0);
  }
  // balconies with iron railings, some hung with washing
  const bx = b.bal === 'mid' ? [0] : b.bal === 'pair' ? [-0.3 * w, 0.3 * w] : [];
  for (let n = 1; n < f; n++) for (const x of bx) {
    const yb = CB_G + (n - 1) * CB_FH + 0.12;
    P(g, box(0.62, 0.05, 0.32), '#e2d6bc', x, yb, d / 2 + 0.16);
    P(g, box(0.62, 0.26, 0.02), '#3d3a36', x, yb + 0.15, d / 2 + 0.31);
    for (const s of [-1, 1]) P(g, box(0.02, 0.26, 0.3), '#3d3a36', x + s * 0.3, yb + 0.15, d / 2 + 0.16);
    if (r() < 0.5) for (let j = 0; j < 3; j++) P(g, box(0.13, 0.16, 0.012), CLOTH[Math.floor(r() * CLOTH.length)], x - 0.18 + j * 0.18, yb + 0.2, d / 2 + 0.33);
  }
  // the shop's awning and crates of fruit
  if (b.shop) {
    const AW = ['#2f7d5b', '#c0392b', '#e08a1e', '#2f5f8d', '#16a085', '#8e3b6e'][i];
    P(g, box(w * 0.86, 0.03, 0.42), AW, 0, CB_G - 0.1, d / 2 + 0.2, { rx: 0.32 });
    P(g, box(w * 0.86, 0.06, 0.02), '#f4ecda', 0, CB_G - 0.2, d / 2 + 0.41);
    for (const [x, c] of [[-w * 0.3, '#e86a1a'], [w * 0.3, '#7fb069']]) { P(g, box(0.3, 0.16, 0.22), '#a77b4f', x, 0.08, d / 2 + 0.14); P(g, box(0.26, 0.05, 0.18), c, x, 0.18, d / 2 + 0.14); }
  }
  // the roof: water tanks on a stand, a dish, the stair hut, washing lines or bare steel waiting for another floor
  const tx = (r() - 0.5) * w * 0.4, tz = -d * 0.18;
  P(g, box(0.5, 0.14, 0.4), '#7a7f83', tx, H0 + 0.07, tz);
  for (const dx of [-0.12, 0.12]) P(g, cyl(0.15, 0.15, 0.34, 8), (k + Math.round(dx * 10)) % 2 ? '#2f3133' : '#eceae4', tx + dx, H0 + 0.31, tz);
  P(g, new THREE.SphereGeometry(0.17, 8, 3, 0, TAU, 0, PI / 3), '#eef0f1', w / 2 - 0.3, H0 + 0.3, d / 2 - 0.3, { rx: -0.9, ry: 0.4, s: [1, 0.5, 1] });
  P(g, cyl(0.015, 0.015, 0.25, 4), '#9aa1a6', w / 2 - 0.3, H0 + 0.12, d / 2 - 0.35);
  if (f > 3) { P(g, box(0.62, 0.6, 0.6), b.wall, -w / 2 + 0.36, H0 + 0.3, -d / 2 + 0.35); P(g, box(0.3, 0.45, 0.02), '#5a3d28', -w / 2 + 0.36, H0 + 0.25, -d / 2 + 0.66); }
  if (b.rebar) for (const [x, z] of [[-w / 2 + 0.08, d / 2 - 0.08], [w / 2 - 0.08, d / 2 - 0.08], [w / 2 - 0.08, -d / 2 + 0.08], [0, d / 2 - 0.08]]) for (const o of [-0.04, 0.04]) P(g, cyl(0.012, 0.012, 0.45, 4), '#6b4a3a', x + o, H0 + 0.42, z);
  else if (f <= 4) {
    for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) P(g, cyl(0.015, 0.015, 0.6, 4), '#8a8f93', x, H0 + 0.3, d * 0.2);
    P(g, box(w - 0.4, 0.008, 0.008), '#ddd', 0, H0 + 0.58, d * 0.2);
    for (let j = 0; j < 4; j++) P(g, box(0.18, 0.2 + r() * 0.08, 0.012), CLOTH[(j + k) % CLOTH.length], -w / 2 + 0.45 + j * (w - 0.9) / 3, H0 + 0.46, d * 0.2);
  }
  return g;
}

// =====================================================================================================================
// 9. A small neighbourhood mosque, two kinds: a prayer hall with a dome, an arcade of pointed arches at the front and one
// minaret with balconies (a cream hall with a green dome, or striped Mamluk stone with a carved dome).
// =====================================================================================================================
const mosqueWall = once(() => {
  const rects = [];
  const t = canvasTex(512, 128, x => [0, 1].forEach(v => {
    x.save(); x.translate(v * 256, 0);
    x.fillStyle = v ? '#dcc196' : '#efe6d3'; x.fillRect(0, 0, 256, 128);
    if (v) { x.fillStyle = '#c98a5a'; for (let y = 8; y < 128; y += 20) x.fillRect(0, y, 256, 8); }
    x.fillStyle = v ? '#b8794a' : '#d9cdb2'; x.fillRect(0, 0, 256, 6);
    for (let i = 0; i < 3; i++) {
      const cx = 48 + i * 80, w = 30, y0 = 40, y1 = 112;
      x.fillStyle = v ? '#efe0c0' : '#fbf6ea'; x.beginPath(); x.moveTo(cx - w / 2 - 6, y1 + 4); x.lineTo(cx - w / 2 - 6, y0); x.quadraticCurveTo(cx - w / 2 - 6, y0 - 22, cx, y0 - 30); x.quadraticCurveTo(cx + w / 2 + 6, y0 - 22, cx + w / 2 + 6, y0); x.lineTo(cx + w / 2 + 6, y1 + 4); x.fill();
      x.fillStyle = '#2c3b3a'; x.beginPath(); x.moveTo(cx - w / 2, y1); x.lineTo(cx - w / 2, y0); x.quadraticCurveTo(cx - w / 2, y0 - 16, cx, y0 - 22); x.quadraticCurveTo(cx + w / 2, y0 - 16, cx + w / 2, y0); x.lineTo(cx + w / 2, y1); x.fill();
      rects.push([v * 256 + cx - w / 2, y0, w, y1 - y0]);
      x.strokeStyle = v ? '#8a5a3a' : '#5f9e7c'; x.lineWidth = 2;
      for (let j = 1; j < 4; j++) { x.beginPath(); x.moveTo(cx - w / 2, y0 + j * 18); x.lineTo(cx + w / 2, y0 + j * 18); x.stroke(); }
      x.beginPath(); x.moveTo(cx, y0 - 20); x.lineTo(cx, y1); x.stroke();
    }
    x.restore();
  }));
  return nightWin(soft({ map: t, roughness: 0.85 }), 512, 128, rects, 0.8, 29);
});
const domeCarved = once(() => {
  const t = canvasTex(128, 64, (x, w, h) => {
    x.fillStyle = '#d6bd92'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#a97f52'; x.lineWidth = 3;
    for (let y = 6; y < h; y += 12) { x.beginPath(); for (let i = 0; i <= 16; i++) x.lineTo(i * 8, y + (i % 2 ? 5 : -1)); x.stroke(); }
  }, true);
  t.repeat.set(4, 1);
  return soft({ map: t, roughness: 0.8 });
});
function crescent(g, x, y, z) {
  P(g, cyl(0.012, 0.012, 0.22, 4), '#c9a54a', x, y + 0.11, z);
  P(g, sph(0.04, 6, 4), '#d9b25a', x, y + 0.08, z);
  P(g, sph(0.03, 6, 4), '#d9b25a', x, y + 0.17, z);
  P(g, new THREE.TorusGeometry(0.055, 0.012, 4, 10, PI * 1.4), '#d9b25a', x, y + 0.28, z, { rz: -PI * 1.2 });
}
export function mosque(k = 0) {
  const v = Math.abs(k) % 2, g = g0();
  const WALL = v ? '#dcc196' : '#efe6d3', TRIM = v ? '#b8794a' : '#d9cdb2', W = 2.5, D = 2.1, H = 1.65, X = -0.2, Z = -0.25;
  // the prayer hall: windows on three sides, a roof slab, a crest of merlons
  P(g, box(W + 0.1, 0.1, D + 0.1), '#cfc3a8', X, 0.05, Z);
  P(g, box(W, H, D), WALL, X, H / 2, Z);
  for (const [ry, ww, ox, oz] of [[PI, W, 0, -D / 2], [PI / 2, D, W / 2, 0], [-PI / 2, D, -W / 2, 0]]) {
    P(g, quad(ww, H - 0.1, v / 2 + 0.002, (v + 1) / 2 - 0.002, 0, 1), mosqueWall(), X + ox + Math.sin(ry) * 0.006, (H - 0.1) / 2 + 0.05, Z + oz + Math.cos(ry) * 0.006, { ry });
  }
  P(g, box(W + 0.12, 0.1, D + 0.12), TRIM, X, H + 0.05, Z);
  const merlon = new THREE.ConeGeometry(0.07, 0.2, 4);
  for (let i = 0; i < 10; i++) P(g, merlon, WALL, X - W / 2 + 0.12 + i * (W - 0.24) / 9, H + 0.2, Z + D / 2 + 0.02, { ry: PI / 4 });
  for (const s of [-1, 1]) for (let i = 1; i < 8; i++) P(g, merlon, WALL, X + s * (W / 2 + 0.02), H + 0.2, Z - D / 2 + i * D / 8, { ry: PI / 4 });
  // the front: a doorway and two windows behind an arcade of three pointed arches
  const ZF = Z + D / 2;
  const door = new THREE.Shape(); door.moveTo(-0.3, 0); door.lineTo(0.3, 0); door.lineTo(0.3, 0.85); pointed(door, 0, -0.6, 0.85, 0.3); door.lineTo(-0.3, 0);
  P(g, shapeGeo(door), TRIM, X, 0.1, ZF + 0.005, { s: [1.18, 1.08, 1] });
  P(g, shapeGeo(door), '#5a3a24', X, 0.1, ZF + 0.012);
  for (const s of [-1, 1]) { P(g, shapeGeo(door), '#2c3b3a', X + s * 0.78, 0.55, ZF + 0.008, { s: [0.45, 0.6, 1] }); }
  const arc = new THREE.Shape(), AH = 1.35, ZA = ZF + 0.5;
  arc.moveTo(-W / 2, 0);
  for (const cx of [-0.8, 0, 0.8]) { arc.lineTo(cx - 0.3, 0); arc.lineTo(cx - 0.3, 0.85); pointed(arc, cx, 0.6, 0.85, 0.3); arc.lineTo(cx + 0.3, 0); }
  arc.lineTo(W / 2, 0); arc.lineTo(W / 2, AH); arc.lineTo(-W / 2, AH); arc.lineTo(-W / 2, 0);
  P(g, prof(arc, 0.14, ZA - 0.07, 6), WALL, X, 0.1, 0);
  P(g, box(W + 0.06, 0.08, 0.66), TRIM, X, 0.1 + AH + 0.04, ZF + 0.3);
  P(g, box(W, 0.1, 0.62), '#e2d8c2', X, 0.05, ZF + 0.3);
  for (let i = 0; i < 9; i++) P(g, merlon, WALL, X - W / 2 + 0.14 + i * (W - 0.28) / 8, 0.1 + AH + 0.18, ZA + 0.06, { ry: PI / 4 });
  // the dome on its drum, with a crescent finial
  P(g, cyl(0.6, 0.62, 0.3, 14), WALL, X, H + 0.25, Z);
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; P(g, box(0.07, 0.15, 0.02), '#2c3b3a', X + Math.sin(a) * 0.61, H + 0.26, Z + Math.cos(a) * 0.61, { ry: a }); }
  const dp = [[0.6, 0], [0.58, 0.18], [0.5, 0.38], [0.36, 0.56], [0.18, 0.69], [0, 0.75]].map(([a, b]) => V2(a, b));
  P(g, new THREE.LatheGeometry(dp, 16), v ? domeCarved() : '#4f9a78', X, H + 0.4, Z);
  crescent(g, X, H + 1.14, Z);
  // the minaret on the front corner: square shaft, octagonal storeys, balconies, a pointed cap or a bulb on columns
  const MX = 1.27, MZ = 0.55, MW = v ? '#d6b98a' : '#f4ede0';
  P(g, box(0.56, 2.05, 0.56), MW, MX, 1.025, MZ);
  if (v) for (const y of [0.5, 1.0, 1.5]) P(g, box(0.58, 0.08, 0.58), '#c98a5a', MX, y, MZ);
  P(g, box(0.5, 0.22, 0.02), '#2c3b3a', MX, 1.45, MZ + 0.285);
  P(g, box(0.64, 0.08, 0.64), TRIM, MX, 2.07, MZ);
  P(g, cyl(0.21, 0.24, 1.1, 8), MW, MX, 2.66, MZ);
  P(g, cyl(0.34, 0.24, 0.14, 8), TRIM, MX, 3.28, MZ);
  P(g, ocyl(0.33, 0.33, 0.14, 8), MW, MX, 3.42, MZ);
  P(g, ocyl(0.335, 0.335, 0.03, 8), GL('#5be08a', 0.7), MX, 3.36, MZ);
  P(g, cyl(0.16, 0.18, 0.66, 8), MW, MX, 3.68, MZ);
  if (v) {
    P(g, cyl(0.24, 0.17, 0.08, 8), TRIM, MX, 4.05, MZ);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P(g, cyl(0.018, 0.018, 0.28, 4), MW, MX + Math.cos(a) * 0.13, 4.23, MZ + Math.sin(a) * 0.13); }
    P(g, cyl(0.18, 0.18, 0.04, 8), TRIM, MX, 4.38, MZ);
    P(g, sph(0.15, 10, 8), MW, MX, 4.5, MZ, { s: [1, 1.3, 1] });
    crescent(g, MX, 4.66, MZ);
  } else {
    P(g, cyl(0.22, 0.17, 0.07, 8), TRIM, MX, 4.04, MZ);
    P(g, new THREE.ConeGeometry(0.19, 0.55, 8), '#4f9a78', MX, 4.35, MZ);
    crescent(g, MX, 4.6, MZ);
  }
  g.userData.solid = [[X, Z, 1.3], [MX, MZ, 0.36], [X, ZF + 0.35, 0.5]];
  g.userData.tall = [[MX, MZ, 0.4, 4.95], [X, Z, 1.3, 2.9]];
  return g;
}

// =====================================================================================================================
// 10. Nile-village houses, four kinds: flat-roofed mud brick with palm-trunk beams poking out and a stair to the roof,
// a two-storey house, a courtyard house with a palm, and a tall pigeon tower studded with clay pots.
// =====================================================================================================================
const doveMat = once(() => {
  const t = canvasTex(128, 64, (x, w, h) => {
    x.fillStyle = '#eee6d6'; x.fillRect(0, 0, w, h);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
      const cx = i * 21.33 + (row % 2) * 10.6 + 6, cy = 11 + row * 20;
      x.fillStyle = '#b8693f'; x.beginPath(); x.arc(cx, cy, 7, 0, TAU); x.fill();
      x.fillStyle = '#2a1d14'; x.beginPath(); x.arc(cx, cy, 4, 0, TAU); x.fill();
    }
  }, true);
  t.repeat.set(5, 2);
  return soft({ map: t, roughness: 0.9 });
});
const MUD = ['#b98d62', '#a87e57', '#c49a6c', '#b38559'];
function beams(g, x0, x1, y, z, dir = 1) {
  for (let x = x0; x <= x1 + 1e-6; x += 0.34) P(g, cyl(0.035, 0.04, 0.3, 5), '#6e5136', x, y, z + dir * 0.1, { rx: PI / 2 });
}
function steps(g, x, z0, z1, h, w = 0.36, col = '#a87e57', n = 6) {
  for (let i = 0; i < n; i++) { const hh = h * (i + 1) / n, dz = (z1 - z0) / n; P(g, box(w, hh, Math.abs(dz)), col, x, hh / 2, z0 + dz * (i + 0.5)); }
}
function win(g, x, y, z, ry = 0, s = 0.24) { P(g, box(s + 0.06, s + 0.06, 0.03), '#e8dcc2', x, y, z, { ry }); P(g, quad(s, s), smallWinMat(), x + Math.sin(ry) * 0.017, y, z + Math.cos(ry) * 0.017, { ry }); }
export function mudHouse(k = 0) {
  const v = ((k % 4) + 4) % 4, col = MUD[v], PLASTER = '#d8c19d', DOOR = ['#3f7f8a', '#6a4a30', '#2f6fa8', '#6a4a30'][v];
  const g = g0();
  if (v === 3) {
    // the pigeon tower: a tapering mud cone, whitewashed above and studded with clay pots, perching sticks all round
    P(g, cyl(0.62, 0.85, 2.2, 12), col, 0, 1.1, 0);
    P(g, cyl(0.54, 0.62, 0.95, 12), doveMat(), 0, 2.67, 0);
    P(g, cyl(0.6, 0.6, 0.06, 12), '#efe6d4', 0, 2.2, 0);
    P(g, new THREE.ConeGeometry(0.58, 0.45, 12), '#eee6d6', 0, 3.37, 0);
    P(g, sph(0.07, 6, 4), '#b8693f', 0, 3.62, 0);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + (i % 2) * 0.3, y = 2.35 + (i % 2) * 0.45, rr = 0.56; rod(g, new V3(Math.cos(a) * (rr - 0.05), y, Math.sin(a) * (rr - 0.05)), new V3(Math.cos(a) * (rr + 0.3), y, Math.sin(a) * (rr + 0.3)), 0.014, '#6e5136', 4); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P(g, cyl(0.06, 0.05, 0.16, 6), '#b8693f', Math.cos(a) * 0.6, 3.12, Math.sin(a) * 0.6, { rz: Math.cos(a) * 1.3, rx: -Math.sin(a) * 1.3 }); }
    P(g, box(0.36, 0.6, 0.04), '#5a3d28', 0, 0.3, 0.82);
    // a little mud hut at its foot
    P(g, box(1.1, 1.05, 1.0), MUD[0], -1.05, 0.525, 0.2);
    beams(g, -1.45, -0.7, 0.95, 0.7);
    P(g, box(0.4, 0.75, 0.04), DOOR, -1.05, 0.375, 0.71);
    P(g, box(1.14, 0.08, 1.04), PLASTER, -1.05, 1.07, 0.2);
    // pigeons: two on the cap, three circling
    for (const [x, z] of [[0.18, 0.1], [-0.15, -0.12]]) { P(g, sph(0.055, 6, 4), '#d9dde0', x, 3.42, z, { s: [1, 0.8, 1.4] }); P(g, sph(0.03, 6, 4), '#9aa1a6', x, 3.48, z + 0.06); }
    const fl = live(new THREE.Group()); fl.position.y = 3.2; g.add(fl);
    const birds = [];
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Group(), a = i / 3 * TAU; b.position.set(Math.cos(a) * 1.3, i * 0.2, Math.sin(a) * 1.3); b.rotation.y = -a; fl.add(b);
      P(b, sph(0.05, 6, 4), '#eef0f1', 0, 0, 0, { s: [1, 0.8, 1.6] });
      const wing = P(b, box(0.22, 0.01, 0.07), '#d9dde0', 0, 0.02, 0);
      birds.push([b, wing]);
    }
    g.userData.anim = t => { fl.rotation.y = -t * 0.7; birds.forEach(([b, w], i) => { w.rotation.z = Math.sin(t * 9 + i * 2) * 0.5; b.position.y = i * 0.2 + Math.sin(t * 1.3 + i) * 0.12; }); };
    g.userData.solid = [[0, 0, 0.9], [-1.05, 0.2, 0.65]];
    g.userData.tall = [[0, 0, 0.9, 3.7]];
    return g;
  }
  if (v === 2) {
    // a courtyard house: the room at the back, a mud wall round the yard, a palm and a water jar inside
    P(g, box(1.5, 1.4, 1.3), col, -0.35, 0.7, -0.45);
    P(g, box(1.54, 0.08, 1.34), PLASTER, -0.35, 1.42, -0.45);
    P(g, box(1.52, 0.28, 1.32), PLASTER, -0.35, 0.14, -0.45);
    beams(g, -0.95, 0.3, 1.28, 0.2);
    P(g, box(0.42, 0.85, 0.04), DOOR, -0.65, 0.425, 0.21);
    win(g, -0.05, 0.85, 0.215);
    for (const [x, z, w, d] of [[0.15, 1.05, 2.0, 0.14], [1.08, 0.35, 0.14, 1.55], [-1.08, 0.5, 0.14, 1.0]]) P(g, box(w, 0.85, d), col, x, 0.425, z);
    P(g, box(0.14, 0.85, 0.5), col, 1.08, 0.425, -0.65);
    P(g, box(2.02, 0.05, 0.16), PLASTER, 0.15, 0.87, 1.05);
    palm(g, 0.6, 0.45, 1.9, 0.1, 0, 0.3);
    P(g, sph(0.15, 10, 8), '#b5794e', -0.75, 0.2, 0.65, { s: [1, 1.25, 1] });
    P(g, box(0.5, 0.25, 0.3), '#cdb48c', 0.1, 0.125, 0.65);
    P(g, new THREE.SphereGeometry(0.28, 8, 4, 0, TAU, 0, PI / 2), '#a8774f', -0.75, 0, -1.4);
    g.userData.solid = [[-0.35, -0.45, 0.85], [0.5, 0.5, 0.65]];
    g.userData.tall = [];
    return g;
  }
  const W = v ? 2.2 : 2.0, D = v ? 1.6 : 1.5, H = 1.32;
  P(g, box(W, H, D), col, 0, H / 2, 0);
  P(g, box(W + 0.03, 0.3, D + 0.03), PLASTER, 0, 0.15, 0);
  P(g, box(W + 0.06, 0.07, D + 0.06), PLASTER, 0, H + 0.035, 0);
  for (const s of [-1, 1]) { P(g, box(W + 0.06, 0.14, 0.06), col, 0, H + 0.12, s * (D / 2 + 0.0)); P(g, box(0.06, 0.14, D), col, s * (W / 2), H + 0.12, 0); }
  beams(g, -W / 2 + 0.15, W / 2 - 0.15, H - 0.1, D / 2);
  beams(g, -W / 2 + 0.15, W / 2 - 0.15, H - 0.1, -D / 2, -1);
  P(g, box(0.42, 0.85, 0.04), DOOR, -0.35, 0.425, D / 2 + 0.02);
  P(g, box(0.56, 0.07, 0.08), '#6e5136', -0.35, 0.9, D / 2 + 0.03);
  win(g, v === 1 ? -0.9 : 0.45, 0.82, D / 2 + 0.015);
  win(g, -W / 2 - 0.015, 0.82, 0, -PI / 2);
  if (v === 0) {
    // a stair up the side to the roof, firewood and a dish up there, a bread oven by the wall
    steps(g, W / 2 + 0.18, D / 2, -D / 2, H, 0.36, col);
    for (let i = 0; i < 5; i++) P(g, cyl(0.03, 0.03, 0.7, 5), '#7a5a3a', -0.5 + i * 0.07, H + 0.1, -0.35, { rz: PI / 2, ry: 0.2 });
    for (let i = 0; i < 4; i++) P(g, box(0.75, 0.04, 0.16), '#a39250', -0.45 + (i % 2) * 0.05, H + 0.04 + i * 0.04, 0.1 + i * 0.03, { ry: i * 0.15 });
    P(g, new THREE.SphereGeometry(0.16, 8, 3, 0, TAU, 0, PI / 3), '#eef0f1', 0.6, H + 0.2, 0.3, { rx: -0.8, s: [1, 0.5, 1] });
    P(g, new THREE.SphereGeometry(0.3, 8, 4, 0, TAU, 0, PI / 2), '#a8774f', -W / 2 - 0.4, 0, 0.3);
    P(g, box(0.16, 0.14, 0.05), '#2a1d14', -W / 2 - 0.4, 0.08, 0.58);
    g.userData.solid = [[-0.3, 0, 1.05], [0.75, 0, 0.75], [-W / 2 - 0.4, 0.3, 0.3]];
  } else {
    // a second storey on part of the roof, the stair climbing the front to the terrace
    P(g, box(1.05, 0.95, 1.1), col, -0.5, H + 0.475, -0.2);
    P(g, box(1.09, 0.07, 1.14), PLASTER, -0.5, H + 0.98, -0.2);
    beams(g, -0.9, -0.1, H + 0.85, 0.35);
    win(g, -0.5, H + 0.5, 0.36);
    P(g, box(0.36, 0.7, 0.04), DOOR, 0.045, H + 0.35, -0.2, { ry: PI / 2 });
    for (let i = 0; i < 6; i++) { const hh = H * (i + 1) / 6; P(g, box(0.2, hh, 0.34), col, W / 2 - 1.15 + i * 0.2, hh / 2, D / 2 + 0.17); }
    P(g, sph(0.15, 10, 8), '#b5794e', -W / 2 + 0.25, 0.2, D / 2 + 0.25, { s: [1, 1.25, 1] });
    P(g, box(0.5, 0.25, 0.3), '#cdb48c', 0.45, 0.125, D / 2 + 0.6);
    g.userData.solid = [[-0.4, 0, 1.15], [0.55, 0.2, 0.9]];
    g.userData.tall = [[-0.5, -0.2, 0.8, 2.4]];
  }
  return g;
}

// =====================================================================================================================
// 11. Nubian houses on the west bank at Aswan, four kinds: blue, yellow, pink or turquoise walls painted with white
// zigzags, diamonds and flowers, a whitewashed portal round the door with plates set in the wall, domes and vaults on top.
// =====================================================================================================================
const NB = [['#3f8fd0', '#f2c84b'], ['#f2c84b', '#3f8fd0'], ['#ef8fb0', '#3fae9a'], ['#4fc3b8', '#e8694f']];
const nubianMat = once(() => {
  const t = canvasTex(1024, 320, x => NB.forEach(([wall, acc], i) => {
    for (const side of [0, 1]) {
      x.save(); x.translate(i * 256, side * 160);
      const W = 256, H = 160;
      x.fillStyle = wall; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, H - 14, W, 14);
      // a white zigzag band along the top, a chain of diamonds under it
      x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, W, 12);
      x.beginPath(); for (let j = 0; j <= 16; j++) { x.lineTo(j * 16, 12); x.lineTo(j * 16 + 8, 26); } x.lineTo(W, 12); x.fill();
      x.fillStyle = acc; for (let j = 0; j < 16; j++) { x.beginPath(); x.moveTo(j * 16 + 8, 32); x.lineTo(j * 16 + 13, 37); x.lineTo(j * 16 + 8, 42); x.lineTo(j * 16 + 3, 37); x.fill(); }
      x.fillStyle = '#fbf8f0'; for (let j = 0; j < 16; j++) { x.beginPath(); x.arc(j * 16, 37, 2, 0, TAU); x.fill(); }
      const flower = (cx, cy, s) => {
        x.fillStyle = '#fbf8f0'; for (let p = 0; p < 6; p++) { const a = p / 6 * TAU; x.beginPath(); x.ellipse(cx + Math.cos(a) * s, cy + Math.sin(a) * s, s * 0.7, s * 0.4, a, 0, TAU); x.fill(); }
        x.fillStyle = acc; x.beginPath(); x.arc(cx, cy, s * 0.55, 0, TAU); x.fill();
        x.strokeStyle = '#fbf8f0'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy + s * 1.6); x.lineTo(cx, cy + s * 4); x.stroke();
        x.beginPath(); x.ellipse(cx + s * 0.8, cy + s * 2.8, s * 0.8, s * 0.3, -0.5, 0, TAU); x.fill();
      };
      if (!side) {
        flower(56, 82, 8); flower(200, 82, 8);
        for (const wx of [20, 216]) { x.fillStyle = '#fbf8f0'; x.fillRect(wx - 4, 56, 28, 34); x.fillStyle = acc; x.fillRect(wx, 60, 20, 26); x.fillStyle = '#fbf8f0'; x.fillRect(wx + 9, 60, 2, 26); x.fillRect(wx, 72, 20, 2); }
        x.fillStyle = '#fbf8f0'; for (let j = 0; j < 4; j++) { x.beginPath(); x.moveTo(84 + j * 10, H - 14); x.lineTo(89 + j * 10, H - 24); x.lineTo(94 + j * 10, H - 14); x.fill(); x.beginPath(); x.moveTo(134 + j * 10, H - 14); x.lineTo(139 + j * 10, H - 24); x.lineTo(144 + j * 10, H - 14); x.fill(); }
      } else {
        flower(70, 80, 9);
        x.fillStyle = '#fbf8f0'; x.fillRect(146, 58, 40, 40); x.fillStyle = acc; x.fillRect(150, 62, 32, 32);
        x.fillStyle = '#fbf8f0'; for (let j = 0; j < 4; j++) x.fillRect(150 + j * 8 + 3, 62, 2, 32);
        x.fillStyle = 'rgba(255,255,255,.85)'; for (let j = 0; j < 8; j++) { x.beginPath(); x.moveTo(j * 32 + 4, H - 14); x.lineTo(j * 32 + 16, H - 30); x.lineTo(j * 32 + 28, H - 14); x.fill(); }
      }
      x.restore();
    }
  }));
  return soft({ map: t, roughness: 0.85 });
});
export function nubianHouse(k = 0) {
  const v = ((k % 4) + 4) % 4, [wall, acc] = NB[v], WH = '#f6f1e7', W = 2.2, D = 1.7, H = 1.75, flip = v % 2 ? -1 : 1;
  const g = g0([[0, 0, 1.2]], [[0, 0, 1.2, 2.7]]);
  P(g, box(W, H, D), wall, 0, H / 2, 0);
  P(g, box(W + 0.04, 0.12, D + 0.04), '#e2d6bc', 0, 0.06, 0);
  // painted walls all round
  P(g, quad(W, H, v / 4, (v + 1) / 4, 0.5, 1), nubianMat(), 0, H / 2, D / 2 + 0.006);
  for (const [ry, ox, oz, ww] of [[PI, 0, -D / 2, W], [PI / 2, W / 2, 0, D], [-PI / 2, -W / 2, 0, D]]) P(g, quad(ww, H, v / 4, v / 4 + 0.25 * Math.min(1, ww / W + 0.1), 0, 0.5), nubianMat(), ox + Math.sin(ry) * 0.006, H / 2, oz + Math.cos(ry) * 0.006, { ry });
  // the parapet with a white crest of little steps
  P(g, box(W + 0.06, 0.08, D + 0.06), WH, 0, H + 0.04, 0);
  const tooth = new THREE.ConeGeometry(0.07, 0.16, 4);
  for (let i = 0; i < 9; i++) P(g, tooth, WH, -W / 2 + 0.12 + i * (W - 0.24) / 8, H + 0.16, D / 2 - 0.02, { ry: PI / 4 });
  // a barrel vault on one side of the roof, a dome on the other
  const vault = new THREE.CylinderGeometry(0.46, 0.46, D - 0.3, 12, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2);
  P(g, vault, WH, flip * -0.5, H + 0.08, 0);
  P(g, cyl(0.5, 0.52, 0.12, 14), WH, flip * 0.55, H + 0.14, -0.1);
  P(g, new THREE.SphereGeometry(0.48, 14, 6, 0, TAU, 0, PI / 2), v === 2 ? '#fbe7ee' : WH, flip * 0.55, H + 0.2, -0.1);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; P(g, cyl(0.03, 0.03, 0.06, 5), '#7a6a5a', flip * 0.55 + Math.cos(a) * 0.32, H + 0.52, -0.1 + Math.sin(a) * 0.32); }
  if (v === 2) P(g, new THREE.SphereGeometry(0.3, 12, 5, 0, TAU, 0, PI / 2), WH, flip * -0.5, H + 0.5, 0);
  // the decorated portal: whitewashed frame and round arch, a painted door, plates set in the wall above
  const ZF = D / 2;
  P(g, box(0.86, 1.2, 0.08), WH, 0, 0.6, ZF + 0.04);
  P(g, new THREE.CylinderGeometry(0.43, 0.43, 0.08, 14, 1, false, -PI / 2, PI).rotateX(-PI / 2), WH, 0, 1.2, ZF + 0.04);
  P(g, new THREE.CylinderGeometry(0.33, 0.33, 0.04, 14, 1, false, -PI / 2, PI).rotateX(-PI / 2), acc, 0, 1.12, ZF + 0.09);
  P(g, box(0.56, 1.1, 0.04), acc, 0, 0.56, ZF + 0.09);
  P(g, box(0.02, 1.0, 0.05), '#5a3d28', 0, 0.56, ZF + 0.1);
  for (let i = 0; i < 6; i++) P(g, sph(0.018, 4, 3), '#e9e3d0', (i % 2 ? 0.14 : -0.14), 0.3 + Math.floor(i / 2) * 0.28, ZF + 0.115);
  P(g, new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8), WH, 0, 1.25, ZF + 0.11, { rx: PI / 2 });
  for (const [x, c] of [[-0.62, '#fbf8f0'], [0.62, v % 2 ? '#e8694f' : '#3f6fd0']]) {
    P(g, cyl(0.085, 0.085, 0.02, 10), c, x, 1.18, ZF + 0.012, { rx: PI / 2 });
    P(g, cyl(0.045, 0.045, 0.024, 8), acc, x, 1.18, ZF + 0.014, { rx: PI / 2 });
  }
  // a bench by the door and a potted plant
  P(g, box(0.62, 0.3, 0.32), '#e8e0cf', flip * 0.82, 0.15, ZF + 0.18);
  P(g, cyl(0.09, 0.07, 0.18, 8), '#b8693f', flip * -0.75, 0.09, ZF + 0.2);
  P(g, sph(0.13, 8, 6), '#4f9a45', flip * -0.75, 0.3, ZF + 0.2);
  return g;
}

// =====================================================================================================================
// 12. The Aswan High Dam as seen across the river: a long rock-fill embankment along x, a road on its flat top
// (y = 0.3, between railings) lit by lamp posts, the slopes running down into the water on both sides. Past each end
// the road runs `ramp` further down a ramp to the ground, on a wedge of the same rock.
// =====================================================================================================================
const rockMat = once(() => {
  const t = canvasTex(256, 256, (x, w, h) => {
    const r = rnd(61);
    x.fillStyle = '#857d70'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const px = r() * w, py = r() * h, rr = 6 + r() * 12, c = ['#9a9184', '#a79f92', '#7a7266', '#b3a999', '#8f8578'][Math.floor(r() * 5)];
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        x.fillStyle = 'rgba(50,44,38,.35)'; x.beginPath(); x.ellipse(px + dx + 2, py + dy + 3, rr, rr * 0.75, r() * 3, 0, TAU); x.fill();
        x.fillStyle = c; x.beginPath(); x.ellipse(px + dx, py + dy, rr, rr * 0.72, (px % 3), 0, TAU); x.fill();
      }
    }
  }, true);
  t.repeat.set(0.45, 0.45);
  return soft({ map: t, roughness: 0.95 });
});
export const roadMat = once(() => {
  const t = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#d3cab7'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 32, 0, 1.5, 24); x.fillRect(i * 32, h - 24, 1.5, 24); }
    x.fillStyle = '#4b4c4f'; x.fillRect(0, 26, w, h - 52);
    x.fillStyle = '#f4f1e8'; x.fillRect(0, 29, w, 2.5); x.fillRect(0, h - 31.5, w, 2.5);
    x.fillStyle = '#f2c230'; x.fillRect(8, h / 2 - 1.5, 48, 3); x.fillRect(72, h / 2 - 1.5, 48, 3);
  }, true);
  return soft({ map: t, roughness: 0.9 });
});
export function highDam(len = 9, ramp = 0, foot = 0.03) {
  const g = g0(), HW = 0.9, Y = 0.3, BW = 3.3, BY = -1.3;
  const s = new THREE.Shape([V2(-HW, Y - 0.04), V2(-BW, BY), V2(BW, BY), V2(HW, Y - 0.04)]);
  P(g, new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).rotateY(PI / 2).translate(-len / 2, 0, 0), rockMat());
  P(g, box(len, 0.16, 2 * HW), '#bdb4a3', 0, Y - 0.085, 0);
  P(g, quad(len, 2 * HW, 0, len / 2, 0, 1), roadMat(), 0, Y, 0, { rx: -PI / 2 });
  if (ramp > 0) for (const sd of [-1, 1]) {
    // the ramp's road, sloping down from the deck to the ground, and the rock wedge under it
    const slope = Math.atan2(Y - foot, ramp), L = Math.hypot(ramp, Y - foot), xm = sd * (len / 2 + ramp / 2);
    P(g, quad(L, 2 * HW, 0, L / 2, 0, 1), roadMat(), xm, (Y + foot) / 2, 0, { rx: -PI / 2, rz: -sd * slope, order: 'ZXY' });
    const x0 = sd * len / 2, x1 = sd * (len / 2 + ramp), w0 = HW + (BW - HW) * Y / (Y - BY);
    const v = [[x0, -0.06, -w0], [x0, Y - 0.04, -HW], [x1, foot - 0.03, -HW], [x1, -0.06, -HW - 0.08], [x0, -0.06, w0], [x0, Y - 0.04, HW], [x1, foot - 0.03, HW], [x1, -0.06, HW + 0.08]];
    const pos = [], uv = [];
    for (const [a, b, c, d] of [[0, 1, 2, 3], [7, 6, 5, 4], [3, 2, 6, 7]]) for (const k of [a, b, c, a, c, d]) { pos.push(...v[k]); uv.push(v[k][0] * 0.8, (v[k][1] + v[k][2]) * 0.8); }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (sd < 0) flipWinding(wg);
    wg.computeVertexNormals();
    P(g, wg, rockMat());
  }
  // big boulders where the slopes meet the water
  const r = rnd(5);
  for (let i = 0; i < Math.round(len / 1.6); i++) for (const sd of [-1, 1]) {
    const x = -len / 2 + 0.6 + (i + r() * 0.5) * 1.6;
    if (x > len / 2 - 0.3) continue;
    P(g, new THREE.IcosahedronGeometry(0.18 + r() * 0.12, 0), rocky('#9a9184'), x, -0.02, sd * (1.45 + r() * 0.2), { s: [1.3, 0.7, 1], ry: r() * 3 });
  }
  // railings along both edges
  const RZ = HW - 0.04, n = Math.max(2, Math.round(len / 0.75));
  for (const sd of [-1, 1]) {
    for (let i = 0; i <= n; i++) P(g, box(0.04, 0.42, 0.04), '#cfd8dc', -len / 2 + 0.05 + i * (len - 0.1) / n, Y + 0.21, sd * RZ);
    for (const y of [0.22, 0.42]) P(g, box(len - 0.06, 0.035, 0.035), '#e6ecee', 0, Y + y, sd * RZ);
  }
  // lamp posts, staggered along both sides
  const lights = [];
  for (let x = -len / 2 + 1.0, i = 0; x < len / 2 - 0.5; x += 1.6, i++) {
    const sd = i % 2 ? -1 : 1, z = sd * (RZ + 0.06);
    P(g, cyl(0.03, 0.045, 1.6, 6), '#5d6a70', x, Y + 0.8, z);
    rod(g, new V3(x, Y + 1.58, z), new V3(x, Y + 1.66, z - sd * 0.3), 0.022, '#5d6a70', 4);
    P(g, box(0.12, 0.05, 0.2), '#46545a', x, Y + 1.66, z - sd * 0.36);
    P(g, box(0.09, 0.02, 0.16), GL('#fff1c4', 0.9), x, Y + 1.63, z - sd * 0.36);
    lights.push([+x.toFixed(2), +(Y + 1.6).toFixed(2), +(z - sd * 0.36).toFixed(2)]);
  }
  g.userData.lights = lights;
  g.userData.deck = { y: Y, half: HW - 0.06 };
  return g;
}

// turn every triangle of a non-indexed geometry over
function flipWinding(geo) {
  const p = geo.attributes.position, u = geo.attributes.uv;
  for (let i = 0; i < p.count; i += 3) for (const a of [p, u]) {
    const n = a.itemSize, t = [];
    for (let k = 0; k < n; k++) t.push(a.array[(i + 1) * n + k]);
    for (let k = 0; k < n; k++) { a.array[(i + 1) * n + k] = a.array[(i + 2) * n + k]; a.array[(i + 2) * n + k] = t[k]; }
  }
}
// a lamp post beside the desert roads, the same as the dam's: a grey pole with its arm out over the road (+z)
export function roadLamp() {
  const g = g0([[0, 0, 0.12]]);
  P(g, cyl(0.035, 0.05, 1.9, 6), '#5d6a70', 0, 0.95, 0);
  P(g, cyl(0.07, 0.08, 0.12, 6), '#4a555a', 0, 0.06, 0);
  rod(g, new V3(0, 1.86, 0), new V3(0, 1.96, 0.36), 0.024, '#5d6a70', 4);
  P(g, box(0.14, 0.05, 0.24), '#46545a', 0, 1.96, 0.44);
  P(g, box(0.1, 0.02, 0.18), GL('#fff1c4', 0.9), 0, 1.93, 0.44);
  g.userData.light = [0, 1.9, 0.44];
  return g;
}

// =====================================================================================================================
// 13. The monument by the dam: four tall concrete lotus leaves leaning together, joined near the top by a ring.
// =====================================================================================================================
export function lotusMonument() {
  const g = g0([[0, 0, 1.6]], [[0, 0, 1.6, 7.0]]);
  const CON = '#e6e0d0', B = 0.55, HL = 6.4, R0 = 1.15, RT = 0.32;
  // the podium with relief panels
  P(g, box(3.6, 0.25, 3.6), '#d7cfbd', 0, 0.125, 0);
  P(g, box(2.9, 0.3, 2.9), CON, 0, 0.4, 0);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; P(g, box(1.7, 0.18, 0.02), '#c9bea4', Math.sin(a) * 1.46, 0.4, Math.cos(a) * 1.46, { ry: a }); }
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; P(g, box(1.0, 0.12, 0.35), '#d7cfbd', Math.sin(a) * 1.95, 0.06, Math.cos(a) * 1.95, { ry: a }); }
  // one leaf: wide in the middle, pointed at the top, bending in towards the others as it rises
  const sh = new THREE.Shape();
  sh.moveTo(-0.2, 0);
  sh.lineTo(0.2, 0);
  sh.splineThru([V2(0.42, 1.3), V2(0.55, 2.9), V2(0.47, 4.5), V2(0.28, 5.6), V2(0, HL)]);
  sh.splineThru([V2(-0.28, 5.6), V2(-0.47, 4.5), V2(-0.55, 2.9), V2(-0.42, 1.3), V2(-0.2, 0)]);
  const leaf = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -0.11);
  const rad = y => R0 - (R0 - RT) * Math.pow(Math.max(0, y) / HL, 1.6);
  const p = leaf.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) - (R0 - rad(y)) + 0.12 * Math.sin(PI * y / HL) * (1 - y / HL)); }
  leaf.computeVertexNormals();
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; P(g, leaf, CON, Math.sin(a) * R0, B, Math.cos(a) * R0, { ry: a }); }
  // the ring tying them together near the top
  const yr = 5.0, rr = rad(yr) + 0.16;
  P(g, new THREE.TorusGeometry(rr, 0.09, 6, 28), '#ddd6c4', 0, B + yr, 0, { rx: PI / 2 });
  P(g, new THREE.TorusGeometry(rr, 0.025, 4, 28), '#c9a54a', 0, B + yr, 0, { rx: PI / 2 });
  return g;
}

// =====================================================================================================================
// 14. A street lamp from the Alexandria corniche: dark green cast iron with gold rings, curled brackets, a glowing
// six-sided lantern under a pointed crown. userData.light is the lantern's middle.
// =====================================================================================================================
const SCROLL = once(() => new THREE.TorusGeometry(0.075, 0.014, 3, 6, PI * 1.25));
export function lampEg() {
  const g = g0([[0, 0, 0.2]]);
  const IRON = '#2c4a3f', GOLD = '#c9a54a';
  P(g, cyl(0.15, 0.19, 0.28, 8), IRON, 0, 0.14, 0);
  P(g, ocyl(0.17, 0.17, 0.04, 8), GOLD, 0, 0.29, 0);
  P(g, ocyl(0.045, 0.075, 1.72, 8), IRON, 0, 0.28 + 0.86, 0);
  P(g, cyl(0.075, 0.075, 0.05, 6), GOLD, 0, 0.78, 0);
  P(g, cyl(0.055, 0.045, 0.1, 6), IRON, 0, 1.55, 0);
  P(g, cyl(0.07, 0.05, 0.08, 6), GOLD, 0, 2.0, 0);
  for (const a of [0, PI]) P(g, SCROLL(), IRON, Math.cos(a) * 0.09, 1.92, Math.sin(a) * 0.09, { ry: -a, rz: 0.3 });
  P(g, cyl(0.11, 0.06, 0.07, 6), IRON, 0, 2.07, 0);
  P(g, cyl(0.13, 0.1, 0.3, 6), GL('#ffd98a', 0.95), 0, 2.25, 0);
  P(g, ocyl(0.145, 0.145, 0.03, 6), GOLD, 0, 2.41, 0);
  P(g, new THREE.ConeGeometry(0.16, 0.2, 6), IRON, 0, 2.52, 0);
  P(g, new THREE.OctahedronGeometry(0.035, 0), GOLD, 0, 2.65, 0);
  g.userData.light = [0, 2.25, 0];
  return g;
}
