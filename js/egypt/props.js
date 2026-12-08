// Egypt's boats, balloons, camels and small things. Every builder returns a THREE.Group built at the origin with its
// front towards +z, standing on y = 0; boats float with their waterline at y = 0, the hull dipping a little below.
// userData.solid = [[x, z, r]] circles the explorer can't walk through (things on land only). Moving parts sit in live()
// sub-groups driven by userData.anim(t) (t in seconds); a camel's legs also by userData.walk(t).
import * as THREE from '../three.js';
import { mat, soft } from '../toon.js';
import { P, box, cyl, sph, rod, live, glowMat, canvasTex, nightWindows } from '../builds.js';

const PI = Math.PI, V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const v = (x, y, z) => new V3(x, y, z);
const g0 = (solid = []) => { const g = new THREE.Group(); g.userData.solid = solid; return g; };
const two = c => mat(c, { side: THREE.DoubleSide });          // a plain colour seen from both sides (sails, awnings)
const once = f => { let r = null; return () => r || (r = f()); };  // a texture or material made the first time it is needed
const rng = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
const tube = (a, b, h, n = 6) => new THREE.CylinderGeometry(a, b, h, n, 1, true);
const flameMat = once(() => glowMat('#ff9a2e', 1.5));
const flameCore = once(() => glowMat('#ffe27a', 1.8));
const lampMat = once(() => glowMat('#ffd27a', 1.0));

// ---------- geometry helpers ----------
function mk(pos, idx, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// turn every triangle round if, summed up, they face away from `want`
const _a = new V3(), _b = new V3(), _c = new V3(), _n = new V3();
function facing(pos, idx, want, uv) {
  _n.set(0, 0, 0);
  for (let t = 0; t < idx.length; t += 3) {
    _a.fromArray(pos, idx[t] * 3); _b.fromArray(pos, idx[t + 1] * 3).sub(_a); _c.fromArray(pos, idx[t + 2] * 3).sub(_a);
    _n.add(_b.cross(_c));
  }
  if (_n.dot(want) < 0) for (let t = 0; t < idx.length; t += 3) { const k = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = k; }
  return mk(pos, idx, uv);
}
// a strip between two lines fa(u) and fb(u), u from 0 to 1
function band(fa, fb, n, want) {
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) pos.push(...fa(i / n), ...fb(i / n));
  for (let i = 0; i < n; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  return facing(pos, idx, want);
}
// a polygon filled from its middle
function fan(pts, want) {
  const c = [0, 0, 0];
  for (const p of pts) for (let i = 0; i < 3; i++) c[i] += p[i] / pts.length;
  const pos = [...c], idx = [];
  pts.forEach((p, i) => { pos.push(...p); idx.push(0, 1 + i, 1 + (i + 1) % pts.length); });
  return facing(pos, idx, want);
}
// a round tube along points, r(t) its radius from the first point (t = 0) to the last (t = 1); the ends stay open
function taper(pts, r, seg = 8, rad = 6) {
  const cu = new THREE.CatmullRomCurve3(pts), fr = cu.computeFrenetFrames(seg, false), pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const p = cu.getPointAt(i / seg), N = fr.normals[i], B = fr.binormals[i], rr = r(i / seg);
    for (let j = 0; j < rad; j++) {
      const a = j / rad * 2 * PI, c = Math.cos(a) * rr, s = Math.sin(a) * rr;
      pos.push(p.x + c * N.x + s * B.x, p.y + c * N.y + s * B.y, p.z + c * N.z + s * B.z);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) {
    const a = i * rad + j, b = i * rad + (j + 1) % rad;
    idx.push(a, b, a + rad, b, b + rad, a + rad);
  }
  return mk(pos, idx);
}

// a tapered round limb from a (radius r0) to b (radius r1)
function limb(g, a, b, r0, r1, c, seg = 5) {
  const d = new V3().subVectors(b, a), m = P(g, new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, true), c);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}

// ---------- hulls ----------
// A hull H is L long and W wide; for s from 0 (stern) to 1 (bow): top(s) is the gunwale's height, bot(s) the keel's,
// half(s) the half-beam (0..1 of W / 2), full how boxy its sections are (1 round, 0.3 nearly square) and rake(s) how far
// the gunwale leans forward of the keel there.
const qb = (s, a = 0.5) => Math.max(0, (s - a) / (1 - a));   // 0 amidships → 1 at the bow
const qs = (s, a = 0.5) => Math.max(0, (a - s) / a);         // 0 amidships → 1 at the stern
// the hull's starboard side at height y in section s; t shrinks it to the inside of a planking t thick
function hx(H, s, y, t = 0) {
  const tp = H.top(s), bt = H.bot(s) + t, w = Math.max(0, H.W / 2 * H.half(s) - t);
  const k = Math.min(1, Math.max(0, (tp - y) / Math.max(1e-6, tp - bt)));
  return w * Math.pow(1 - k * k, H.full / 2);
}
function hz(H, s, y) {
  const tp = H.top(s), bt = H.bot(s);
  return H.L * (s - 0.5) + (H.rake ? H.rake(s) * Math.min(1.4, Math.max(0, (y - bt) / Math.max(1e-6, tp - bt))) : 0);
}
// a skin through n + 1 sections; sec(u, w) is the starboard point of section u (0..1) from its top edge (w = 0) down
// (w = 1); port is its mirror image
function skin(sec, n, m, inward = false) {
  const pos = [], idx = [];
  for (const sd of [1, -1]) {
    const b = pos.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const [x, y, z] = sec(i / n, j / m); pos.push(x * sd, y, z); }
    const out = (sd > 0) !== inward;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = b + i * (m + 1) + j, c = a + m + 1;
      if (out) idx.push(a, c, a + 1, c, c + 1, a + 1); else idx.push(a, a + 1, c, c, a + 1, c + 1);
    }
  }
  return mk(pos, idx);
}
// the part of the hull between heights hi(s) and lo(s); o: n, m, t (inside of the planking), in (facing in), off
// (pushed out, for painted stripes), s0..s1 (only part of its length)
function hullSkin(H, hi, lo, o = {}) {
  const t = o.t || 0, off = o.off || 0, s0 = o.s0 ?? 0, s1 = o.s1 ?? 1;
  return skin((u, w) => {
    const s = s0 + (s1 - s0) * u, a = hi(s), b = Math.min(a, lo(s)), y = a - (a - b) * Math.sin(w * PI / 2), x = hx(H, s, y, t);
    return [x > 1e-4 ? x + off : x, y, hz(H, s, y)];
  }, o.n || 12, o.m || 4, !!o.in);
}
// a flat deck (or floor) at height y(s) across the inside of the hull
function hullDeck(H, y, o = {}) {
  const t = o.t || 0, s0 = o.s0 ?? 0, s1 = o.s1 ?? 1;
  const at = (u, sd) => { const s = s0 + (s1 - s0) * u, yy = y(s); return [sd * Math.max(0, hx(H, s, yy, t) - (o.inset || 0)), yy, hz(H, s, yy)]; };
  return band(u => at(u, 1), u => at(u, -1), o.n || 12, UP);
}
// the flat stern board closing section s between hi and lo
function hullCap(H, s, hi, lo, m = 4) {
  const a = hi(s), b = Math.min(a, lo(s)), pts = [];
  for (let j = 0; j <= m; j++) { const y = a - (a - b) * Math.sin(j / m * PI / 2); pts.push([hx(H, s, y), y, hz(H, s, y)]); }
  for (let j = m; j >= 0; j--) { const p = pts[j]; pts.push([-p[0], p[1], p[2]]); }
  return fan(pts, v(0, 0, s < 0.5 ? -1 : 1));
}
// an open boat: outside, inside, the gunwale on top, a painted stripe and the transom
function openHull(g, H, c, o = {}) {
  const n = o.n || 12, m = o.m || 5, t = o.t || 0.045, top = H.top;
  P(g, hullSkin(H, top, H.bot, { n, m }), c.out);
  P(g, hullSkin(H, top, s => H.bot(s) + t, { n, m, t, in: true }), c.in);
  for (const sd of [1, -1]) {
    const e = (u, tt) => [sd * hx(H, u, top(u), tt), top(u), hz(H, u, top(u))];
    P(g, band(u => e(u, 0), u => e(u, t), n, UP), c.rim);
  }
  if (c.stripe) P(g, hullSkin(H, s => top(s) - (o.st0 || 0.04), s => top(s) - (o.st1 || 0.1), { n, m: 1, off: 0.006 }), c.stripe);
  if (H.half(0) > 0) P(g, hullCap(H, 0, top, H.bot, m), two(c.out));
}
// a floor across the inside of an open hull at height y, from s0 to s1
const hullFloor = (H, y, s0, s1, t = 0.045, n = 10) => hullDeck(H, () => y, { t, s0, s1, n });
// the inside half-width at z, height y (for benches and floors)
const zs = (H, z) => z / H.L + 0.5;
const inW = (H, z, y, t = 0.045) => hx(H, zs(H, z), y, t);

// a triangular sail through three corners, bellied out sideways (along x) by `belly` in the middle
function sailGeo(A, B, C, belly, K = 6) {
  const pos = [], idx = [], row = i => i * (i + 1) / 2;
  for (let i = 0; i <= K; i++) for (let j = 0; j <= i; j++) {
    const l1 = 1 - i / K, l2 = (i - j) / K, l3 = j / K, b = 27 * l1 * l2 * l3 * belly;
    pos.push(A.x * l1 + B.x * l2 + C.x * l3 + b, A.y * l1 + B.y * l2 + C.y * l3, A.z * l1 + B.z * l2 + C.z * l3);
  }
  for (let i = 0; i < K; i++) for (let j = 0; j <= i; j++) {
    idx.push(row(i) + j, row(i + 1) + j, row(i + 1) + j + 1);
    if (j < i) idx.push(row(i) + j, row(i + 1) + j + 1, row(i) + j + 1);
  }
  return mk(pos, idx);
}
// a small flag (three stripes, or one colour) flying back along -z from a pole top at (x, y, z)
function stripes(g, x, y, z, cols, w = 0.26, h = 0.06) {
  cols.forEach((c, i) => P(g, box(0.012, h, w), c, x, y - i * h, z - w / 2, { noShadow: true }));
}

// ---------- 1. felucca ----------
const FELUCCA = {
  L: 2.4, W: 0.86, full: 0.7,
  half: s => (s < 0.5 ? 1 - 0.42 * qs(s) ** 2 : 1 - qb(s) ** 1.8),
  top: s => 0.3 + 0.2 * qb(s) ** 2 + 0.07 * qs(s) ** 2,
  bot: s => -0.12 + 0.26 * qb(s) ** 2.2 + 0.08 * qs(s) ** 2,
  rake: s => 0.16 * qb(s) ** 2,
};
export function felucca(sail = '#f6f2e6', hull = '#3f6fa8') {
  const g = g0(), H = FELUCCA, wood = '#7a5232', in_ = '#c8955c';
  openHull(g, H, { out: hull, in: in_, rim: '#efe2c0', stripe: '#f2c94c' }, { n: 12, m: 5 });
  P(g, hullFloor(H, 0.05, 0.04, 0.92), '#b07d4a');
  // benches with cushions, a rudder and tiller at the stern
  for (const [z, c] of [[-0.55, '#d9473c'], [0.15, '#2f8f6f']]) {
    const w = inW(H, z, 0.22) * 2;
    P(g, box(w, 0.04, 0.16), in_, 0, 0.22, z);
    P(g, box(w * 0.8, 0.05, 0.13), c, 0, 0.265, z);
  }
  P(g, box(0.04, 0.5, 0.2), wood, 0, 0.05, -1.32, { rx: 0.15 });
  rod(g, v(0, 0.36, -1.27), v(0, 0.42, -0.85), 0.018, wood, 5);
  // the short mast, and the rig swung out to port: a tall slanted yard, a boom and the big triangular sail
  P(g, cyl(0.032, 0.045, 1.6, 7), wood, 0, 0.85, 0.5);
  P(g, sph(0.045, 6, 4), wood, 0, 1.66, 0.5);
  const rig = new THREE.Group(); rig.position.set(0, 0, 0.5); rig.rotation.y = -0.32; g.add(rig);
  const T = v(0.04, 0.42, 0.78), Pk = v(0.04, 3.25, -1.55), C = v(0.04, 0.5, -1.5);
  rod(rig, v(0, 0.36, 0.86), v(0, 3.32, -1.62), 0.026, wood, 5);
  rod(rig, v(0, 0.4, 0.82), v(0, 0.48, -1.56), 0.02, wood, 5);
  rod(rig, v(0, 1.4, 0), v(0, 1.62, 0), 0.012, '#5a4632', 3);
  const billow = live(new THREE.Group()); rig.add(billow);
  P(billow, sailGeo(T, Pk, C, 0.22), two(sail));
  const pen = live(new THREE.Group()); pen.position.set(0, 3.32, -1.62); rig.add(pen);
  P(pen, sailGeo(v(0, 0, 0), v(0, 0.14, 0), v(0, 0.07, -0.34), 0, 1), two('#d9473c'), 0, -0.02, 0, { noShadow: true });
  const ph = Math.random() * 9;
  g.userData.anim = t => {
    const T = t + ph;
    billow.scale.x = 1 + 0.22 * Math.sin(T * 1.1) + 0.08 * Math.sin(T * 2.9);
    pen.rotation.y = 0.35 * Math.sin(T * 5.1) + 0.15 * Math.sin(T * 8.3);
  };
  return g;
}

// ---------- 2. Nile cruise boat ----------
const CRUISER = {
  L: 6, W: 1.5, full: 0.3,
  half: s => (s < 0.25 ? 1 - 0.16 * ((0.25 - s) / 0.25) ** 2 : 1 - qb(s, 0.55) ** 2.2),
  top: s => 0.45 + 0.16 * qb(s, 0.55) ** 2,
  bot: s => -0.2 + 0.3 * qb(s, 0.55) ** 3,
  rake: s => 0.32 * qb(s, 0.55) ** 2,
};
// rows of cabin windows, lit at night
const cabinWindows = once(() => {
  const W = 512, Hh = 64, rects = [];
  for (let i = 0; i < 16; i++) rects.push([i * 32 + 6, 12, 20, 38]);
  const t = canvasTex(W, Hh, x => {
    x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, W, Hh);
    for (const [rx, ry, rw, rh] of rects) {
      x.fillStyle = '#34536c'; x.fillRect(rx, ry, rw, rh);
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(rx + 2, ry + 3, 5, rh * 0.45);
      x.fillStyle = '#c9c3b2'; x.fillRect(rx - 1, ry + rh, rw + 2, 2);
    }
  });
  return nightWindows(soft({ map: t, roughness: 0.6 }), W, Hh, rects, 0.95, 5);
});
// a box with a rounded front: w wide, h tall, from z0 back to z1 (front at z1 + w / 2)
function roundFront(g, w, h, z0, z1, y, c, seg = 10) {
  P(g, box(w, h, z1 - z0), c, 0, y, (z0 + z1) / 2);
  P(g, new THREE.CylinderGeometry(w / 2, w / 2, h, seg, 1, false, -PI / 2, PI), c, 0, y, z1);
}
export function cruiser() {
  const g = g0(), H = CRUISER, WHITE = '#f4f2ea', n = 14, t = 0.03, top = H.top;
  const yb = () => 0.05, bulw = s => top(s) + 0.09;
  // hull: navy below the waterline band, white above, a gold line and a low bulwark round the main deck
  P(g, hullSkin(H, bulw, s => Math.max(0.05, H.bot(s)), { n, m: 2 }), WHITE);
  P(g, hullSkin(H, s => Math.max(0.05, H.bot(s)), H.bot, { n, m: 3 }), '#2a3f66');
  P(g, hullSkin(H, s => top(s) - 0.05, s => top(s) - 0.1, { n, m: 1, off: 0.005 }), '#d9a441');
  P(g, hullSkin(H, bulw, top, { n, m: 1, t, in: true }), WHITE);
  for (const sd of [1, -1]) {
    const e = (u, tt) => [sd * hx(H, u, bulw(u), tt), bulw(u), hz(H, u, bulw(u))];
    P(g, band(u => e(u, 0), u => e(u, t), n, UP), '#e2ddd0');
  }
  P(g, hullDeck(H, top, { t, n }), '#d8c39a');
  P(g, hullCap(H, 0, bulw, yb, 2), WHITE);
  P(g, hullCap(H, 0, yb, H.bot, 3), '#2a3f66');
  // two decks of cabins with their rows of windows
  const win = cabinWindows();
  roundFront(g, 1.26, 0.5, -2.6, 0.9, 0.7, WHITE);
  roundFront(g, 1.34, 0.04, -2.66, 0.92, 0.95, '#e4dfd3');
  roundFront(g, 1.2, 0.45, -2.5, 0.8, 1.17, WHITE);
  roundFront(g, 1.3, 0.05, -2.56, 0.82, 1.42, '#d8c39a');
  for (const [w, y, z0, z1] of [[1.26, 0.72, -2.5, 0.85], [1.2, 1.19, -2.4, 0.75]]) {
    for (const sd of [1, -1]) P(g, new THREE.PlaneGeometry(z1 - z0, 0.24), win, sd * (w / 2 + 0.004), y, (z0 + z1) / 2, { ry: sd * PI / 2 });
    P(g, new THREE.CylinderGeometry(w / 2 + 0.004, w / 2 + 0.004, 0.24, 10, 1, true, -PI / 2, PI), win, 0, y, z1 + 0.05);
  }
  // lifebuoys
  for (const sd of [1, -1]) P(g, new THREE.TorusGeometry(0.07, 0.022, 4, 8), '#f07a2a', sd * 0.64, 0.72, -2.3, { ry: PI / 2 });
  // the sun deck: a low wall round it, the wheelhouse, a little pool, loungers and a striped awning
  for (const sd of [1, -1]) P(g, box(0.03, 0.14, 3.3), WHITE, sd * 0.63, 1.51, -0.85);
  P(g, box(1.26, 0.14, 0.03), WHITE, 0, 1.51, -2.53);
  P(g, box(0.9, 0.38, 0.55), WHITE, 0, 1.63, 0.55);
  P(g, box(0.91, 0.13, 0.56), '#2d465c', 0, 1.7, 0.55);
  P(g, box(1.0, 0.04, 0.64), '#e4dfd3', 0, 1.84, 0.55);
  P(g, cyl(0.012, 0.012, 0.32, 4), '#8a8f96', 0, 2.0, 0.5);
  P(g, box(0.58, 0.05, 0.58), WHITE, 0, 1.46, -0.25);
  P(g, box(0.48, 0.02, 0.48), '#4fc3e0', 0, 1.49, -0.25);
  const lounger = (x, z, ry = 0) => {
    const o = new THREE.Group(); o.position.set(x, 1.44, z); o.rotation.y = ry; g.add(o);
    P(o, box(0.17, 0.05, 0.36), WHITE, 0, 0.03, 0);
    P(o, box(0.15, 0.025, 0.24), '#2f6fb3', 0, 0.065, 0.05);
    P(o, box(0.15, 0.025, 0.16), '#2f6fb3', 0, 0.11, -0.17, { rx: 0.8 });
  };
  for (const x of [-0.33, 0.33]) for (const z of [-2.1, -1.45]) lounger(x, z);
  for (const x of [-0.45, 0.45]) lounger(x, -0.3);
  for (let i = 0; i < 6; i++) P(g, box(1.28, 0.03, 0.283), i % 2 ? '#f6f2e6' : '#2f6fb3', 0, 1.92, -2.45 + 0.283 * (i + 0.5));
  for (const x of [-0.6, 0.6]) for (const z of [-2.4, -1.6, -0.8]) P(g, cyl(0.016, 0.016, 0.48, 4), '#e2ddd0', x, 1.67, z);
  // a flag at the stern and a little mast at the bow
  P(g, cyl(0.012, 0.012, 0.75, 4), '#8a8f96', 0, 0.85, -2.85);
  stripes(g, 0, 1.18, -2.86, ['#ce1126', '#ffffff', '#1a1a1a'], 0.26, 0.055);
  P(g, cyl(0.012, 0.012, 0.5, 4), '#8a8f96', 0, 0.85, 2.55);
  P(g, sph(0.03, 5, 4), lampMat(), 0, 1.11, 2.55, { noShadow: true });
  return g;
}

// ---------- 3. container ship ----------
const SHIP = {
  L: 9, W: 2.0, full: 0.25,
  half: s => (s < 0.15 ? 1 - 0.12 * ((0.15 - s) / 0.15) ** 2 : 1 - qb(s, 0.6) ** 2),
  top: s => 1.0 + 0.24 * qb(s, 0.6) ** 2.5,
  bot: s => -0.45 + 0.32 * qb(s, 0.6) ** 3,
  rake: s => 0.55 * qb(s, 0.6) ** 2,
};
const BOXES = ['#d9473c', '#2f6fb3', '#e8a33d', '#3f9a5a', '#e9e4d8', '#4fb3c9', '#8a5a9e', '#c9c23d', '#b8462e', '#5a7fb8', '#e07a9a'];
export function ship() {
  const g = g0(), H = SHIP, n = 16, top = H.top, yb = () => 0.14, lo = s => Math.max(0.14, H.bot(s));
  P(g, hullSkin(H, top, lo, { n, m: 2 }), '#22354f');
  P(g, hullSkin(H, lo, H.bot, { n, m: 4 }), '#b8392f');
  P(g, hullSkin(H, s => top(s) - 0.06, s => top(s) - 0.12, { n, m: 1, off: 0.006 }), '#f4f2ea');
  P(g, hullDeck(H, top, { n }), '#6f7c74');
  P(g, hullCap(H, 0, top, yb, 2), '#22354f');
  P(g, hullCap(H, 0, yb, H.bot, 4), '#b8392f');
  // containers stacked in bays along the deck, fewer towards the narrowing bow
  const r = rng(29), tiers = [3, 4, 4, 4, 3, 2];
  for (let b = 0; b < 6; b++) {
    const z = -2.3 + b * 1.15, sf = zs(H, z + 0.55), hw = H.W / 2 * H.half(sf) - 0.06;
    const across = Math.min(3, Math.floor((2 * hw) / 0.6)), y0 = top(zs(H, z - 0.55));
    P(g, box(across * 0.6 + 0.04, 0.1, 1.12), '#4d5a56', 0, y0 + 0.05, z);
    for (let j = 0; j < across; j++) {
      const x = (j - (across - 1) / 2) * 0.6, hgt = Math.max(1, tiers[b] - (r() < 0.35 ? 1 : 0) - (j !== 1 && across === 3 && r() < 0.3 ? 1 : 0));
      for (let k = 0; k < hgt; k++) P(g, box(0.56, 0.42, 1.08), BOXES[Math.floor(r() * BOXES.length)], x, y0 + 0.1 + 0.21 + k * 0.44, z);
    }
  }
  // the white bridge tower at the stern: decks with window bands, wide bridge wings, a funnel and a radar mast
  const W = '#f4f2ea', DK = '#2d3f52';
  P(g, box(1.7, 1.6, 0.8), W, 0, 1.8, -3.85);
  for (const y of [1.3, 1.65, 2.0, 2.35]) P(g, box(1.72, 0.08, 0.82), DK, 0, y, -3.85);
  P(g, box(2.3, 0.34, 0.55), W, 0, 2.77, -3.62);
  P(g, box(2.31, 0.13, 0.56), DK, 0, 2.8, -3.62);
  P(g, box(2.36, 0.04, 0.62), '#dcd8cc', 0, 2.96, -3.62);
  P(g, box(0.5, 0.75, 0.36), W, 0, 2.97, -4.08);
  P(g, box(0.51, 0.14, 0.37), '#3aa6a0', 0, 3.1, -4.08);
  P(g, box(0.51, 0.08, 0.37), '#1c1c1c', 0, 3.31, -4.08);
  P(g, cyl(0.025, 0.025, 0.5, 5), '#9aa3a8', 0, 3.22, -3.62);
  P(g, box(0.36, 0.03, 0.06), '#9aa3a8', 0, 3.42, -3.62);
  for (const sd of [1, -1]) P(g, sph(1, 8, 6), '#f07a2a', sd * 0.93, 2.0, -3.85, { s: [0.11, 0.1, 0.32] });
  // a mast and lamp on the forecastle
  P(g, cyl(0.02, 0.02, 0.6, 5), '#9aa3a8', 0, top(0.95) + 0.3, 3.95);
  P(g, sph(0.035, 5, 4), lampMat(), 0, top(0.95) + 0.62, 3.95, { noShadow: true });
  return g;
}

// ---------- 4. Red Sea dive dhow ----------
const DHOW = {
  L: 3, W: 1.0, full: 0.6,
  half: s => (s < 0.45 ? 1 - 0.32 * ((0.45 - s) / 0.45) ** 2 : 1 - ((s - 0.45) / 0.55) ** 1.6),
  top: s => 0.4 + 0.14 * qb(s) ** 2 + 0.3 * qs(s, 0.36) ** 1.5,
  bot: s => -0.15 + 0.3 * qb(s) ** 2.2 + 0.08 * qs(s, 0.36),
  rake: s => 0.45 * qb(s, 0.55) ** 2 - 0.14 * qs(s, 0.3),
};
const diveFlag = once(() => soft({
  map: canvasTex(64, 44, (x, w, h) => {
    x.fillStyle = '#d7262e'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ffffff'; x.lineWidth = 10; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h); x.stroke();
  }),
  side: THREE.DoubleSide, roughness: 0.8,
}));
export function dhow() {
  const g = g0(), H = DHOW, wood = '#6b4429', in_ = '#c8925a', t = 0.045;
  openHull(g, H, { out: '#9a6438', in: in_, rim: '#4f3220', stripe: '#f2e3c2' }, { n: 14, m: 4 });
  P(g, hullSkin(H, s => H.top(s) - 0.15, s => H.top(s) - 0.19, { n: 14, m: 1, off: 0.007 }), '#2f6fb3');
  P(g, hullFloor(H, 0.05, 0.05, 0.92, t, 12), '#a8743f');
  // the raised stern deck with its rail, a little door and the steering wheel
  const sd0 = 0.26, zd = H.L * (sd0 - 0.5);
  P(g, hullDeck(H, () => 0.52, { t, s0: 0, s1: sd0, n: 4 }), '#b8844c');
  P(g, box(inW(H, zd, 0.3) * 2, 0.47, 0.04), '#8a5a34', 0, 0.285, zd);
  P(g, box(0.2, 0.3, 0.01), '#4f3220', 0, 0.22, zd + 0.025);
  for (const s of [0.02, 0.13, 0.24]) for (const sd of [1, -1]) P(g, cyl(0.016, 0.016, 0.3, 4), '#4f3220', sd * (inW(H, H.L * (s - 0.5), 0.52) - 0.02), 0.67, H.L * (s - 0.5));
  for (const sd of [1, -1]) rod(g, v(sd * (inW(H, -1.44, 0.52) - 0.02), 0.82, -1.44), v(sd * (inW(H, zd - 0.06, 0.52) - 0.02), 0.82, zd - 0.06), 0.018, '#4f3220', 4);
  rod(g, v(-inW(H, -1.44, 0.52) + 0.02, 0.82, -1.44), v(inW(H, -1.44, 0.52) - 0.02, 0.82, -1.44), 0.018, '#4f3220', 4);
  P(g, cyl(0.02, 0.02, 0.3, 5), wood, 0, 0.67, -0.85);
  P(g, new THREE.TorusGeometry(0.1, 0.014, 3, 8), wood, 0, 0.83, -0.83);
  // the mast with its sail furled along a slanted yard
  P(g, cyl(0.035, 0.05, 2.0, 6), wood, 0, 1.03, 0.72);
  P(g, sph(0.05, 5, 3), wood, 0, 2.05, 0.72);
  rod(g, v(0, 1.05, 1.55), v(0, 2.85, -0.55), 0.025, wood, 5);
  P(g, taper([v(0, 1.0, 1.42), v(0, 1.7, 0.6), v(0, 2.62, -0.45)], u => 0.02 + 0.065 * Math.sin(PI * u) ** 0.6, 7, 6), '#efe6cf');
  // a shade canopy over the middle, with dive tanks along each side under it
  for (const x of [-0.4, 0.4]) for (const z of [-0.5, 0.38]) P(g, cyl(0.018, 0.018, 1.0, 4), '#d8d0bc', x, 0.88, z);
  for (let i = 0; i < 4; i++) P(g, box(0.92, 0.03, 0.22), i % 2 ? '#f6f2e6' : '#2f8fb3', 0, 1.39, -0.5 + 0.22 * (i + 0.5));
  for (const sd of [1, -1]) for (const z of [-0.3, -0.02]) {
    const x = sd * (inW(H, z, 0.3) - 0.08);
    P(g, cyl(0.055, 0.055, 0.34, 6), '#f2c230', x, 0.25, z);
    P(g, cyl(0.03, 0.03, 0.05, 4), '#2a2a2a', x, 0.44, z);
  }
  // a ladder over the stern for the divers, a lifebuoy and the dive flag
  const zs0 = hz(H, 0, 0.5);
  for (const x of [-0.12, 0.12]) rod(g, v(x, 0.72, zs0 - 0.02), v(x, -0.3, zs0 - 0.12), 0.014, '#b8c2cc', 4);
  for (const k of [0, 1, 2]) rod(g, v(-0.12, 0.45 - k * 0.27, zs0 - 0.04 - k * 0.03), v(0.12, 0.45 - k * 0.27, zs0 - 0.04 - k * 0.03), 0.012, '#b8c2cc', 4);
  P(g, new THREE.TorusGeometry(0.08, 0.024, 3, 8), '#f07a2a', 0.35, 0.68, -1.42);
  P(g, cyl(0.012, 0.012, 0.55, 4), '#8a8f96', -0.3, 1.0, -1.38);
  const flag = live(new THREE.Group()); flag.position.set(-0.3, 1.18, -1.38); g.add(flag);
  P(flag, new THREE.PlaneGeometry(0.3, 0.2), diveFlag(), 0, 0, -0.15, { ry: PI / 2, noShadow: true });
  const ph = Math.random() * 9;
  g.userData.anim = t => { flag.rotation.y = 0.25 * Math.sin((t + ph) * 3.7) + 0.1 * Math.sin((t + ph) * 7.1); };
  return g;
}

// ---------- 5. Alexandria fishing boats ----------
const FISHB = {
  L: 1.8, W: 0.72, full: 0.75,
  half: s => (s < 0.5 ? 1 - 0.5 * qs(s) ** 2 : 1 - qb(s) ** 1.7),
  top: s => 0.26 + 0.15 * qb(s) ** 2 + 0.08 * qs(s) ** 2,
  bot: s => -0.1 + 0.22 * qb(s) ** 2.2 + 0.08 * qs(s) ** 2,
  rake: s => 0.1 * qb(s) ** 2,
};
const FISH_LOOKS = [
  { out: '#2f7fd0', in: '#f2e6c8', rim: '#f6c544', stripe: '#e8473c' },
  { out: '#e8603f', in: '#f6d9a8', rim: '#2f7fd0', stripe: '#f6efe0' },
  { out: '#2fa36b', in: '#efe3c6', rim: '#f6c544', stripe: '#e8473c' },
];
export function fishBoat(k = 0) {
  const g = g0(), H = FISHB, c = FISH_LOOKS[((k % 3) + 3) % 3], wood = '#8a6a4a';
  openHull(g, H, c, { n: 10, m: 4, st0: 0.035, st1: 0.08 });
  P(g, hullFloor(H, 0.04, 0.06, 0.9, 0.045, 8), '#a8794a');
  P(g, box(inW(H, 0.05, 0.18) * 2, 0.035, 0.13), c.rim, 0, 0.18, 0.05);
  // an eye painted on each side of the bow
  const s = 0.82, y = 0.24, x = hx(H, s, y), z = hz(H, s, y);
  const ry = Math.atan2(0.02 * H.L, -(hx(H, s + 0.01, y) - hx(H, s - 0.01, y))), nx = Math.sin(ry), nz = Math.cos(ry);
  for (const sd of [1, -1]) {
    const at = d => [sd * (x + nx * d), y, z + nz * d];
    P(g, sph(1, 7, 4), '#ffffff', ...at(0.004), { s: [0.1, 0.055, 0.014], ry: sd * ry });
    P(g, sph(1, 5, 3), '#1d2226', ...at(0.013), { s: [0.036, 0.038, 0.01], ry: sd * ry });
    const [bx, , bz] = at(0.008);
    P(g, box(0.15, 0.016, 0.01), c.stripe, bx, y + 0.068, bz, { ry: sd * ry });
  }
  // oars, a pile of orange net, a basket of fish and a little pole with a pennant
  for (const sd of [1, -1]) {
    rod(g, v(sd * 0.12, 0.24, -0.55), v(sd * 0.2, 0.3, 0.6), 0.014, wood, 4);
    P(g, box(0.07, 0.012, 0.22), wood, sd * 0.2, 0.3, 0.68, { ry: sd * 0.07 });
  }
  P(g, new THREE.IcosahedronGeometry(1, 1), '#e07a3a', 0, 0.1, -0.45, { s: [0.2, 0.09, 0.2] });
  P(g, cyl(0.1, 0.08, 0.1, 7), '#b8894a', 0.08, 0.1, 0.38);
  for (const dx of [-0.03, 0.03]) P(g, sph(1, 4, 3), '#a9b8c0', 0.08 + dx, 0.15, 0.38, { s: [0.022, 0.018, 0.07], ry: dx * 10 });
  P(g, cyl(0.012, 0.016, 0.9, 4), wood, 0, 0.55, -0.7);
  P(g, sailGeo(v(0, 0, 0), v(0, 0.12, 0), v(0, 0.06, -0.26), 0, 1), two(c.stripe), 0, 0.88, -0.71, { noShadow: true });
  return g;
}

// ---------- 5b. the river taxi the explorer rides from dock to dock ----------
// An open wooden boat with a striped awning over the bow, benches, a little outboard motor and a pennant. The
// explorer stands amidships (z = 0), so nothing tall stands behind them to hide them from the camera.
const TAXI = {
  L: 3.4, W: 1.36, full: 0.62,
  half: s => (s < 0.5 ? 1 - 0.3 * qs(s) ** 2 : 1 - qb(s) ** 1.8),
  top: s => 0.34 + 0.2 * qb(s) ** 2 + 0.05 * qs(s) ** 2,
  bot: s => -0.14 + 0.28 * qb(s) ** 2.2 + 0.06 * qs(s) ** 2,
  rake: s => 0.2 * qb(s) ** 2,
};
export function rideBoat() {
  const g = g0(), H = TAXI, wood = '#7a5232', in_ = '#e3c48f';
  openHull(g, H, { out: '#2f8fbf', in: in_, rim: '#f2c94c', stripe: '#e8473c' }, { n: 14, m: 5 });
  P(g, hullFloor(H, 0.06, 0.04, 0.93), '#b07d4a');
  for (const [z, c] of [[-1.05, '#d9473c'], [0.62, '#2f8f6f']]) {
    const w = inW(H, z, 0.26) * 2;
    P(g, box(w, 0.04, 0.2), in_, 0, 0.26, z);
    P(g, box(w * 0.82, 0.05, 0.16), c, 0, 0.305, z);
  }
  // the awning over the bow: four posts and a roof of coloured stripes
  const z0 = 0.55, z1 = 1.25, yA = 1.3, half = z => inW(H, z, 0.34) - 0.04;
  for (const z of [z0, z1]) for (const sx of [-1, 1]) P(g, cyl(0.022, 0.022, yA - 0.3, 6), wood, sx * half(z), 0.3 + (yA - 0.3) / 2, z);
  const AW = ['#e8473c', '#f6efe0', '#f2b632', '#f6efe0', '#2f8fbf'], aw = half(z0) * 2 + 0.16;
  AW.forEach((c, i) => P(g, box(aw / AW.length + 0.002, 0.035, z1 - z0 + 0.22), c, -aw / 2 + (i + 0.5) * aw / AW.length, yA + 0.02, (z0 + z1) / 2));
  for (const sd of [-1, 1]) P(g, box(aw, 0.09, 0.02), AW[0], 0, yA - 0.04, sd > 0 ? z1 + 0.11 : z0 - 0.11, { noShadow: true });
  // the pennant on a little pole at the front of the awning
  P(g, cyl(0.012, 0.012, 0.5, 4), wood, 0, yA + 0.25, z1);
  P(g, sailGeo(v(0, 0, 0), v(0, 0.14, 0), v(0, 0.07, -0.32), 0, 1), two('#2f8f6f'), 0, yA + 0.34, z1, { noShadow: true });
  // the outboard motor hanging off the stern, and its tiller
  P(g, box(0.2, 0.3, 0.24), '#3a3f44', 0, 0.5, -1.86);
  P(g, box(0.16, 0.06, 0.2), '#d9473c', 0, 0.68, -1.86);
  P(g, cyl(0.035, 0.035, 0.5, 6), '#3a3f44', 0, 0.16, -1.9);
  rod(g, v(0, 0.52, -1.75), v(0, 0.56, -1.4), 0.016, '#2a2d31', 4);
  return g;
}

// ---------- 6. hot-air balloons ----------
// the envelope's outline from the mouth up to the crown: [radius, height]
const ENV = [[0.3, 1.0], [0.42, 1.2], [0.68, 1.52], [0.98, 1.9], [1.2, 2.3], [1.3, 2.66], [1.25, 3.0], [1.06, 3.28], [0.72, 3.48], [0.3, 3.6], [0, 3.62]];
const ENV_BANDS = [[0, 2], [2, 4], [4, 7], [7, 10]];
const BALLOONS = [
  (i, b) => (b === 0 ? '#d9473c' : i % 2 ? '#f6c544' : '#e8473c'),
  (i, b) => (b === 0 ? '#5a3a8a' : ['#e8473c', '#f29a3a', '#f6d04a', '#4caf6a', '#3f86d8', '#8a5ac9'][i % 6]),
  (i, b) => ['#f29a3a', '#2f5fb3', i % 2 ? '#f29a3a' : '#f6f2e6', '#2f5fb3'][b],
  (i, b) => (b === 0 ? '#d9473c' : (i + b) % 2 ? '#4caf6a' : '#f6efd8'),
];
export function balloon(k = 0) {
  const g = g0(), col = BALLOONS[((k % 4) + 4) % 4], G = 12, SUB = 2, bul = 0.035;
  // the envelope: twelve puffy gores in four bands, each panel in its colour
  const parts = new Map();
  for (let gi = 0; gi < G; gi++) for (let bi = 0; bi < ENV_BANDS.length; bi++) {
    const c = col(gi, bi), [p0, p1] = ENV_BANDS[bi];
    if (!parts.has(c)) parts.set(c, { pos: [], idx: [] });
    const P_ = parts.get(c), base = P_.pos.length / 3, cols = SUB + 1;
    for (let p = p0; p <= p1; p++) for (let f = 0; f <= SUB; f++) {
      const a = (gi + f / SUB) / G * 2 * PI, r = ENV[p][0] * (1 + bul * Math.sin(PI * f / SUB));
      P_.pos.push(r * Math.sin(a), ENV[p][1], r * Math.cos(a));
    }
    for (let p = 0; p < p1 - p0; p++) for (let f = 0; f < SUB; f++) {
      const a = base + p * cols + f, b = a + 1, c2 = a + cols, d = c2 + 1;
      P_.idx.push(a, b, c2, b, d, c2);
    }
  }
  for (const [c, { pos, idx }] of parts) P(g, mk(pos, idx), c);
  P(g, new THREE.CircleGeometry(0.3, 10), '#3a2a22', 0, 1.02, 0, { rx: PI / 2, noShadow: true });
  // ropes down to a wicker basket with a padded rim and sandbags, and the burner above it
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    rod(g, v(x * 0.26, 0.44, z * 0.26), v(x * 0.21, 1.01, z * 0.21), 0.01, '#5a4632', 3);
    rod(g, v(x * 0.25, 0.44, z * 0.25), v(x * 0.09, 0.82, z * 0.09), 0.012, '#8a8f96', 3);
  }
  P(g, box(0.56, 0.42, 0.56), '#b8894a', 0, 0.21, 0);
  for (const y of [0.11, 0.25]) P(g, box(0.566, 0.035, 0.566), '#94683a', 0, y, 0);
  P(g, new THREE.TorusGeometry(0.396, 0.035, 4, 4), '#6a3f26', 0, 0.43, 0, { rx: PI / 2, rz: PI / 4 });
  for (const [x, z] of [[0.3, 0.12], [-0.3, -0.1], [0.1, -0.3], [-0.12, 0.3]]) P(g, sph(1, 6, 4), '#a08a62', x, 0.27, z, { s: [0.06, 0.075, 0.06] });
  P(g, cyl(0.1, 0.12, 0.1, 8), '#9aa3a8', 0, 0.86, 0);
  const flame = live(new THREE.Group()); flame.position.y = 0.92; g.add(flame);
  P(flame, cone(0.075, 0.3, 7), flameMat(), 0, 0.15, 0, { noShadow: true });
  P(flame, cone(0.04, 0.2, 6), flameCore(), 0, 0.1, 0, { noShadow: true });
  const ph = Math.random() * 20;
  g.userData.anim = t => {
    const T = t + ph, burst = Math.max(0, Math.sin(T * 0.9)) ** 6;
    flame.scale.set(1 + burst * 0.4, 0.45 + 0.15 * Math.sin(T * 23) + 0.1 * Math.sin(T * 37) + burst * 1.3, 1 + burst * 0.4);
  };
  return g;
}

// ---------- 7. camels ----------
const CAMEL = { fur: '#cf9f62', shade: '#bb8a52', eye: '#2a1d14' };
// the hump, the barrel and the chest: [y, z, radii x y z, segments]
const CAMEL_BODY = [[1.52, -0.06, 0.26, 0.4, 0.37, 8, 6], [1.3, -0.02, 0.32, 0.32, 0.62, 10, 6], [1.25, 0.38, 0.27, 0.3, 0.28, 7, 4]];
// a leg hangs from its hip at (x, y, z)
function leg(g, x, y, z, build) {
  const p = live(new THREE.Group());
  p.position.set(x, y, z); p.userData.y0 = y;
  build(p); g.add(p);
  return p;
}
// swing the legs: phase ph (radians), pairs[i] = 0 or 1 says which half of the stride each leg is in; a leg swinging
// forward lifts its foot, the others keep theirs on the ground
function stride(legs, ph, amp, lift, len, pairs) {
  legs.forEach((l, i) => {
    const a = ph + pairs[i] * PI, th = -amp * Math.sin(a);
    l.rotation.x = th;
    l.position.y = l.userData.y0 - len * (1 - Math.cos(th)) + lift * Math.max(0, Math.cos(a));
  });
}
function rest(legs, k) {
  for (const l of legs) { l.rotation.x *= k; l.position.y = l.userData.y0 + (l.position.y - l.userData.y0) * k; }
}
export function camel(k = 0) {
  const c = CAMEL, g = g0([[0, 0.3, 0.42], [0, -0.32, 0.42]]);
  // the barrel of a body, a deep chest and the big hump
  for (const [y, z, sx, sy, sz, w, h] of CAMEL_BODY) P(g, sph(1, w, h), c.fur, 0, y, z, { s: [sx, sy, sz] });
  // four long legs with knobbly knees and wide soft feet
  const legs = [[0.15, 1.12, 0.4, 0], [-0.15, 1.12, 0.4, 0], [0.15, 1.15, -0.42, 1], [-0.15, 1.15, -0.42, 1]].map(([x, y, z, hind]) => leg(g, x, y, z, p => {
    const kn = hind ? -0.5 : -0.54;
    P(p, tube(hind ? 0.12 : 0.095, 0.062, -kn, 6), c.fur, 0, kn / 2, hind ? -0.02 : 0);
    P(p, sph(0.068, 5, 3), c.fur, 0, kn, hind ? -0.03 : 0.012, { s: [1, 1.2, 1] });
    P(p, tube(0.05, 0.043, y + kn - 0.07, 6), c.fur, 0, (kn - y + 0.07) / 2, 0);
    P(p, sph(1, 6, 3), c.fur, 0, -y + 0.045, 0.03, { s: [0.1, 0.05, 0.14] });
  }));
  // the long curved neck and the head (a live part, so it can look about)
  const neck = live(new THREE.Group()); neck.position.set(0, 1.42, 0.5); g.add(neck);
  P(neck, taper([v(0, -0.02, -0.1), v(0, -0.07, 0.15), v(0, 0.04, 0.34), v(0, 0.3, 0.45), v(0, 0.5, 0.48)], u => 0.17 - 0.085 * u, 7, 6), c.fur);
  const head = new THREE.Group(); head.position.set(0, 0.56, 0.52); head.rotation.x = 0.16; neck.add(head);
  P(head, sph(1, 8, 5), c.fur, 0, 0, 0.02, { s: [0.105, 0.115, 0.19] });
  P(head, sph(1, 7, 4), c.shade, 0, -0.035, 0.17, { s: [0.085, 0.08, 0.11] });
  P(head, sph(1, 5, 3), c.shade, 0, -0.095, 0.16, { s: [0.06, 0.035, 0.08] });
  for (const sd of [-1, 1]) {
    P(head, sph(0.025, 5, 3), c.eye, 0.088 * sd, 0.04, 0.05);
    P(head, sph(1, 5, 3), c.shade, 0.09 * sd, 0.058, 0.05, { s: [0.03, 0.017, 0.034] });
    P(head, cone(0.028, 0.08, 4), c.shade, 0.07 * sd, 0.1, -0.09, { rx: -0.7, rz: -0.6 * sd });
  }
  // the little tail with its darker tuft
  const tail = live(new THREE.Group()); tail.position.set(0, 1.4, -0.6); tail.rotation.x = 0.25; g.add(tail);
  P(tail, tube(0.03, 0.018, 0.4, 5), c.shade, 0, -0.2, 0);
  P(tail, cone(0.04, 0.14, 5), c.shade, 0, -0.43, 0, { rx: PI });
  if (k % 2) dressCamel(g, head);
  // walking: a camel paces, both legs on one side moving together; standing, it looks about and swishes its tail
  const ph = Math.random() * 20, now = () => performance.now();
  let walked = -1e9;
  g.userData.walk = t => {
    walked = now();
    const a = t * 2 * PI * 0.85;
    stride(legs, a, 0.3, 0.07, 1.1, [0, 1, 0, 1]);
    neck.rotation.x = 0.05 * Math.sin(a * 2);
    neck.rotation.y *= 0.9;
  };
  g.userData.anim = t => {
    const T = t + ph;
    if (now() - walked > 250) {
      rest(legs, 0.85);
      neck.rotation.x += (0.05 * Math.sin(T * 0.5) - 0.02 - neck.rotation.x) * 0.1;
      neck.rotation.y += (0.22 * Math.sin(T * 0.21) - neck.rotation.y) * 0.1;
    }
    tail.rotation.z = 0.25 * Math.sin(T * 1.7) * (0.4 + 0.6 * Math.max(0, Math.sin(T * 0.37)));
  };
  return g;
}
// where the camel's back is in section z, along a ray from (0, 1.36) at angle al from straight up: the outermost of
// the hump and the barrel
function camelBack(z, al) {
  const oy = 1.36, sn = Math.sin(al), cs = Math.cos(al);
  let best = 0;
  for (const [cy, cz, a, b, d] of CAMEL_BODY.slice(0, 2)) {
    const k = 1 - ((z - cz) / d) ** 2;
    if (k <= 0) continue;
    const A = Math.sqrt(k) * a, B = Math.sqrt(k) * b, dy = oy - cy;
    const qa = sn * sn / (A * A) + cs * cs / (B * B), qb2 = 2 * dy * cs / (B * B), qc = dy * dy / (B * B) - 1, disc = qb2 * qb2 - 4 * qa * qc;
    if (disc >= 0) best = Math.max(best, (-qb2 + Math.sqrt(disc)) / (2 * qa));
  }
  return best;
}
// a striped saddle blanket draped over the hump with tassels on its hem, a saddle with two horns, saddlebags, and a
// rope halter with a red pompom
function dressCamel(g, head) {
  const Z0 = -0.4, Z1 = 0.28, HEM = 1.12;
  // u from 0 (along the spine) to 1 (the hem): over the back to the widest point (u = 0.7), then hanging straight down
  const cloth = (zu, u) => {
    const z = Z0 + (Z1 - Z0) * zu;
    if (u <= 0.7) { const al = u / 0.7 * PI / 2, r = camelBack(z, al) + 0.04; return [Math.sin(al) * r, 1.36 + Math.cos(al) * r, z]; }
    const r = camelBack(z, PI / 2) + 0.04, y90 = 1.36;
    return [r, y90 - (u - 0.7) / 0.3 * (y90 - HEM), z];
  };
  for (const [u0, u1, col, m] of [[0, 0.72, '#c0392b', 6], [0.72, 0.8, '#f2b632', 1], [0.8, 0.89, '#2f8f6f', 1], [0.89, 1, '#2f5fa8', 1]]) {
    P(g, skin((zu, w) => cloth(zu, u0 + (u1 - u0) * w), 5, m), col);
  }
  const tcol = ['#f2b632', '#e8473c', '#2f8f6f'];
  for (const sd of [-1, 1]) [0.25, 0.75].forEach((zu, i) => {
    const [x, y, z] = cloth(zu, 1);
    P(g, cone(0.028, 0.09, 4), tcol[i], sd * x, y - 0.04, z, { rx: PI });
  });
  // the saddle on the hump, and a bag hanging on each side
  P(g, box(0.26, 0.07, 0.3), '#f2b632', 0, 1.975, -0.07);
  for (const [z, h] of [[0.1, 0.13], [-0.24, 0.1]]) { P(g, cyl(0.022, 0.03, h, 5), '#7a5232', 0, 2.0 + h / 2, z); P(g, sph(0.036, 5, 3), '#7a5232', 0, 2.0 + h, z); }
  for (const sd of [-1, 1]) {
    const x = camelBack(-0.1, PI / 2) + 0.07;
    P(g, box(0.07, 0.2, 0.24), '#8a4a2a', sd * x, 1.24, -0.12);
  }
  const rope = '#e8d6a8';
  P(head, new THREE.TorusGeometry(0.092, 0.012, 3, 8), rope, 0, -0.03, 0.18);
  for (const sd of [-1, 1]) rod(head, v(sd * 0.09, -0.02, 0.17), v(sd * 0.1, 0.09, -0.08), 0.01, rope, 3);
  P(head, sph(0.035, 5, 3), '#e8473c', 0, 0.12, -0.06);
  rod(head, v(0, -0.12, 0.18), v(0, -0.32, 0.1), 0.01, rope, 3);
  rod(head, v(0, -0.32, 0.1), v(0, -0.5, -0.12), 0.01, rope, 3);
}

// ---------- 8. felucca landing ----------
export function dock(lbl) {
  const g = g0([[-0.62, -0.1, 0.13], [0.62, -0.1, 0.13], [-2.05, -0.35, 0.1], [-0.85, -0.35, 0.1], [-2.05, -1.45, 0.1], [-0.85, -1.45, 0.1]]);
  const wood = '#9a7048', wood2 = '#a77d52', dark = '#6e4c30', Y = 0.22, L = 2.8;
  // a plank deck on two stringers and piles reaching down into the water
  for (let i = 0; i < 11; i++) P(g, box(1.2, 0.05, 0.23), i % 2 ? wood : wood2, 0, Y - 0.025, 0.13 + i * 0.255, { ry: (i % 3 - 1) * 0.012 });
  for (const x of [-0.45, 0.45]) P(g, box(0.08, 0.1, L), dark, x, Y - 0.1, L / 2);
  for (const z of [0.1, 1.4, 2.7]) for (const sd of [-1, 1]) {
    const tall = z > 0.2, h = tall ? 1.6 : 1.25;
    P(g, tube(0.07, 0.075, h, 7), dark, sd * 0.62, Y + (tall ? 0.35 : 0.05) - h / 2, z);
    if (tall) { P(g, sph(0.075, 7, 3), dark, sd * 0.62, Y + 0.35, z, { s: [1, 0.6, 1] }); P(g, new THREE.TorusGeometry(0.085, 0.025, 3, 7), '#d8c49a', sd * 0.62, Y + 0.2, z, { rx: PI / 2 }); }
  }
  // a rope dangling from the far post, a coil of rope on the deck and a lantern on a pole
  rod(g, v(0.7, Y + 0.2, 2.7), v(0.78, Y - 0.05, 2.45), 0.02, '#d8c49a', 4);
  rod(g, v(0.78, Y - 0.05, 2.45), v(0.82, Y - 0.35, 2.2), 0.02, '#d8c49a', 4);
  P(g, new THREE.TorusGeometry(0.12, 0.03, 3, 8), '#d8c49a', 0.3, Y + 0.02, 2.35, { rx: PI / 2 });
  P(g, cyl(0.03, 0.03, 1.3, 6), dark, -0.62, Y + 0.95, 2.7);
  P(g, box(0.3, 0.03, 0.03), dark, -0.5, Y + 1.58, 2.7);
  P(g, box(0.1, 0.14, 0.1), '#3a3a3a', -0.4, Y + 1.47, 2.7);
  P(g, box(0.07, 0.1, 0.07), lampMat(), -0.4, Y + 1.47, 2.7, { noShadow: true });
  // the gateway at the land end that carries the dock's sign, facing the land
  for (const sd of [-1, 1]) { P(g, box(0.1, 1.95, 0.1), dark, sd * 0.62, 0.975, -0.1); P(g, box(0.16, 0.06, 0.16), dark, sd * 0.62, 1.98, -0.1); }
  P(g, box(1.42, 0.08, 0.1), dark, 0, 1.88, -0.1);
  if (lbl) {
    P(g, box(1.1, 0.48, 0.04), wood2, 0, 1.6, -0.08);
    lbl.position.set(0, 1.6, -0.105); lbl.rotation.set(0, PI, 0);
    g.add(lbl);
  }
  // a shade canopy with a bench, for those waiting for the boat
  for (const x of [-2.05, -0.85]) for (const z of [-0.35, -1.45]) P(g, tube(0.035, 0.04, 1.9, 5), dark, x, 0.95, z);
  for (let i = 0; i < 5; i++) P(g, box(1.36, 0.03, 0.25), i % 2 ? '#f6f2e6' : '#2f8f9f', -1.45, 1.9 + (i < 3 ? i : 4 - i) * 0.04, -1.5 + 0.25 * (i + 0.5), { rx: i < 2 ? -0.16 : i > 2 ? 0.16 : 0 });
  P(g, box(1.0, 0.05, 0.3), wood2, -1.45, 0.42, -1.25);
  for (const x of [-1.85, -1.05]) P(g, box(0.06, 0.4, 0.26), dark, x, 0.2, -1.25);
  P(g, box(1.0, 0.28, 0.04), wood2, -1.45, 0.62, -1.4, { rx: -0.12 });
  return g;
}

// ---------- 9. Bedouin tent ----------
const tentCloth = once(() => {
  const r = rng(5);
  const t = canvasTex(64, 128, (x, w, h) => {
    const cs = ['#2b2420', '#3b2f27', '#2b2420', '#4a3628'];
    for (let i = 0; i < 8; i++) { x.fillStyle = cs[i % 4]; x.fillRect(0, i * 16, w, 16); }
    for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.25)' : 'rgba(255,240,220,.08)'; x.fillRect(r() * w, r() * h, 3, 1); }
    x.fillStyle = '#d8c49a'; for (const y of [15, 47, 79, 111]) x.fillRect(0, y, w, 2);
    x.fillStyle = '#b5482f'; for (const y of [31, 95]) x.fillRect(0, y, w, 2);
  }, true);
  return soft({ map: t, side: THREE.DoubleSide, roughness: 0.95 });
});
const rugMat = once(() => soft({
  map: canvasTex(128, 96, (x, w, h) => {
    x.fillStyle = '#a8322d'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#e8b04a'; x.fillRect(4, 4, w - 8, 8); x.fillRect(4, h - 12, w - 8, 8); x.fillRect(4, 4, 8, h - 8); x.fillRect(w - 12, 4, 8, h - 8);
    x.fillStyle = '#23395d';
    for (let i = 0; i < 4; i++) {
      const cx = 24 + i * 27, cy = h / 2;
      x.beginPath(); x.moveTo(cx, cy - 22); x.lineTo(cx + 11, cy); x.lineTo(cx, cy + 22); x.lineTo(cx - 11, cy); x.fill();
    }
    x.fillStyle = '#f2e6c8';
    for (let i = 0; i < 4; i++) { const cx = 24 + i * 27; x.fillRect(cx - 3, h / 2 - 3, 6, 6); }
    x.fillStyle = '#1d1d1d'; for (let i = 0; i < 14; i++) x.fillRect(16 + i * 7, 16, 3, 3), x.fillRect(16 + i * 7, h - 19, 3, 3);
  }),
  roughness: 0.95,
}));
export function tent() {
  const g = g0([[0, -0.4, 1.05], [0.75, 1.45, 0.32]]);
  const X = 1.35, ZF = 0.95, ZB = -1.05, ZR = -0.1, nx = 12, cloth = tentCloth(), pole = '#6e4c30';
  const ZS = [ZB, -0.73, -0.42, ZR, 0.25, 0.6, ZF], nz = ZS.length - 1;
  // the roof: one woven goat-hair sheet over a ridge of poles and a lower front row, sagging between them
  const sag = x => { const a = Math.abs(x); return a > 1.15 ? (a - 1.15) * 1.7 : 0.12 * Math.sin(PI * a / 1.15) ** 2; };
  const base = z => (z >= ZR ? 1.62 + (z - ZR) / (ZF - ZR) * (1.2 - 1.62) : 1.62 + (ZR - z) / (ZR - ZB) * (0.92 - 1.62));
  const yAt = (x, z) => base(z) - sag(x) - 0.05 * Math.sin(PI * (z >= ZR ? (z - ZR) / (ZF - ZR) : (ZR - z) / (ZR - ZB)));
  const pos = [], idx = [], uv = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const x = -X + 2 * X * i / nx, z = ZS[j];
    pos.push(x, yAt(x, z), z); uv.push(x * 0.6, (z - ZB) / (ZF - ZB));
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  P(g, facing(pos, idx, UP, uv), cloth);
  // the back wall hanging from the roof's back edge, and the sides closed over the back half
  const wall = (pts, n) => {
    const p = [], ix = [], u = [];
    pts.forEach(([x, z, y], i) => { p.push(x, y, z, x, 0, z); u.push(i / n * 2, y / 1.6, i / n * 2, 0); });
    for (let i = 0; i < pts.length - 1; i++) { const a = 2 * i; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    return mk(p, ix, u);
  };
  const back = []; for (let i = 0; i <= nx; i++) { const x = -X + 2 * X * i / nx; back.push([x, ZB, yAt(x, ZB)]); }
  P(g, wall(back, nx), cloth);
  for (const sd of [-1, 1]) { const side = []; for (let j = 0; j <= 3; j++) { const z = ZB + (ZR + 0.2 - ZB) * j / 3; side.push([sd * X, z, yAt(sd * X, z)]); } P(g, wall(side, 3), cloth); }
  // poles and guy ropes
  for (const x of [-1.15, 0, 1.15]) {
    for (const z of [ZR, ZF]) { const h = yAt(x, z) - 0.03; P(g, tube(0.028, 0.035, h, 5), pole, x, h / 2, z); }
  }
  for (const sd of [-1, 1]) {
    rod(g, v(sd * 1.15, yAt(sd * 1.15, ZF), ZF), v(sd * 1.55, 0, ZF + 0.75), 0.01, '#d8c49a', 3);
    rod(g, v(sd * X, yAt(sd * X, ZR), ZR), v(sd * (X + 0.7), 0, ZR), 0.01, '#d8c49a', 3);
  }
  // inside: a rug, cushions along the back and a low brass tray with tea glasses
  P(g, box(2.3, 0.02, 1.7), rugMat(), 0, 0.01, -0.15);
  [['#c0392b', -0.85], ['#f29a3a', -0.3], ['#2f8f6f', 0.25], ['#e8b04a', 0.8]].forEach(([c, x]) => P(g, sph(1, 6, 4), c, x, 0.15, -0.82, { s: [0.26, 0.14, 0.16] }));
  for (const sd of [-1, 1]) P(g, cyl(0.09, 0.09, 0.7, 6), '#7a2f5a', sd * 1.1, 0.1, -0.35, { rx: PI / 2 });
  P(g, cyl(0.26, 0.26, 0.03, 10), '#c9a043', 0, 0.17, 0.05);
  P(g, tube(0.03, 0.04, 0.15, 5), '#6e4c30', 0, 0.08, 0.05);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; P(g, cyl(0.022, 0.018, 0.06, 5), '#d9eef0', Math.cos(a) * 0.14, 0.215, 0.05 + Math.sin(a) * 0.14); }
  // the fire ring outside the front, with a brass teapot warming on a stone beside it
  const fx = 0.75, fz = 1.45;
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; P(g, new THREE.IcosahedronGeometry(0.075, 0), i % 2 ? '#8a8378' : '#a39b8c', fx + Math.cos(a) * 0.22, 0.05, fz + Math.sin(a) * 0.22, { s: [1, 0.75, 1] }); }
  for (const a of [0.5, 2.1]) P(g, cyl(0.03, 0.03, 0.34, 5), '#4a3020', fx, 0.05, fz, { rz: PI / 2, ry: a });
  const fire = live(new THREE.Group()); fire.position.set(fx, 0.06, fz); g.add(fire);
  P(fire, cone(0.1, 0.32, 6), flameMat(), 0, 0.16, 0, { noShadow: true });
  P(fire, cone(0.055, 0.2, 5), flameCore(), 0, 0.1, 0, { noShadow: true });
  const tx = fx - 0.34, tz = fz - 0.18;
  P(g, new THREE.IcosahedronGeometry(0.09, 0), '#8a8378', tx, 0.05, tz, { s: [1.1, 0.7, 1.1] });
  P(g, sph(0.08, 7, 5), '#c9a043', tx, 0.17, tz, { s: [1, 0.85, 1] });
  P(g, cone(0.05, 0.06, 8), '#c9a043', tx, 0.26, tz);
  P(g, sph(0.015, 5, 3), '#c9a043', tx, 0.3, tz);
  rod(g, v(tx + 0.06, 0.16, tz), v(tx + 0.15, 0.24, tz), 0.012, '#c9a043', 4);
  P(g, new THREE.TorusGeometry(0.05, 0.01, 3, 6, PI), '#c9a043', tx - 0.07, 0.18, tz, { rz: PI / 2 });
  const ph = Math.random() * 9;
  g.userData.anim = t => {
    const T = t + ph;
    fire.scale.set(1 + 0.08 * Math.sin(T * 13), 0.85 + 0.2 * Math.sin(T * 17) + 0.1 * Math.sin(T * 29), 1 + 0.08 * Math.sin(T * 11));
    fire.rotation.y = T * 0.8;
  };
  return g;
}

// ---------- 10. coral ----------
const CORAL_COLS = [
  ['#f2789a', '#f6b3c4', '#ffd27a'],
  ['#f29a3a', '#ffd08a', '#8a5ac9'],
  ['#9b6fe0', '#d2b8ff', '#4fd0c0'],
  ['#f6d04a', '#fff0a8', '#e8473c'],
];
const brainTex = once(() => {
  const r = rng(17);
  const t = canvasTex(128, 64, (x, w, h) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(110,70,70,.45)'; x.lineWidth = 2; x.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      let px = r() * w, py = r() * h, a = r() * 2 * PI;
      x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 1.6; px += Math.cos(a) * 4; py += Math.sin(a) * 4; x.lineTo(px, py); }
      x.stroke();
    }
  }, true);
  return t;
});
const brainMats = new Map();
const brainMat = c => brainMats.get(c) || brainMats.set(c, soft({ map: brainTex(), color: c, roughness: 0.9 })).get(c);
const fanTex = once(() => canvasTex(128, 128, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  x.strokeStyle = '#ffffff'; x.lineCap = 'round';
  const r = rng(3);
  const branch = (px, py, a, len, wd, d) => {
    const qx = px + Math.cos(a) * len, qy = py - Math.sin(a) * len;
    x.lineWidth = wd; x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke();
    if (d > 0) for (const s of [-1, 1]) branch(qx, qy, a + s * (0.25 + r() * 0.25), len * 0.78, Math.max(1.4, wd * 0.72), d - 1);
  };
  for (const a of [1.0, 1.57, 2.14]) branch(64, 126, a, 26, 6, 5);
  x.lineWidth = 1.3;
  for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(64, 126, 26 + k * 12, PI * 1.18, PI * 1.82); x.stroke(); }
}));
const fanMats = new Map();
const fanMat = c => fanMats.get(c) || fanMats.set(c, soft({ map: fanTex(), color: c, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 })).get(c);
function reefFish(g, n, seed) {
  const r = rng(seed), school = live(new THREE.Group()); g.add(school);
  const cols = ['#f6d04a', '#3f8fe0', '#f08a2a'];
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI + r(), rad = 0.55 + r() * 0.25, y = 0.35 + r() * 0.45, f = new THREE.Group();
    f.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); f.rotation.y = -a; school.add(f);
    const c = cols[(seed + i) % 3];
    P(f, sph(1, 5, 3), c, 0, 0, 0, { s: [0.022, 0.05, 0.08], noShadow: true });
    P(f, cone(0.04, 0.05, 3), c, 0, 0, -0.095, { rx: -PI / 2, s: [0.3, 1, 1], noShadow: true });
    if (c === '#f08a2a') P(f, box(0.046, 0.08, 0.014), '#ffffff', 0, 0, 0.02, { noShadow: true });
  }
  return school;
}
export function coral(k = 0) {
  const g = g0(), kind = ((k % 6) + 6) % 6, [c1, c2, c3] = CORAL_COLS[Math.floor(Math.abs(k) / 6 + kind) % CORAL_COLS.length], r = rng(11 + k * 7);
  if (kind === 0) {
    // brain coral: a squashed dome with winding grooves
    const geo = new THREE.SphereGeometry(0.42, 14, 6, 0, 2 * PI, 0, PI / 2), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.06 * Math.sin(x * 9 + Math.sin(z * 7) * 2) * Math.cos(z * 8);
      p.setXYZ(i, x * n * 1.1, y * n * 0.75, z * n);
    }
    geo.computeVertexNormals();
    P(g, geo, brainMat(c1), 0, -0.02, 0);
    P(g, new THREE.SphereGeometry(0.2, 9, 3, 0, 2 * PI, 0, PI / 2), brainMat(c2), 0.42, -0.02, 0.18, { s: [1, 0.7, 1] });
  } else if (kind === 1) {
    // staghorn: forking antler branches with pale tips
    const grow = (p, dir, len, rad, d) => {
      const q = p.clone().addScaledVector(dir, len);
      limb(g, p, q, rad, rad * 0.7, c1);
      if (d === 0) { P(g, sph(rad * 0.75, 5, 3), c2, q.x, q.y, q.z); return; }
      for (const s of [-1, 1]) {
        const nd = dir.clone().applyAxisAngle(UP, r() * 2).applyAxisAngle(new V3(1, 0, 0), s * (0.35 + r() * 0.3)).normalize();
        nd.y = Math.max(0.35, nd.y); nd.normalize();
        grow(q, nd, len * 0.72, rad * 0.72, d - 1);
      }
    };
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * 2 * PI + r() * 0.6, tilt = 0.35 + r() * 0.35;
      grow(new V3(Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08), new V3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).normalize(), 0.42 + r() * 0.1, 0.07, 1);
    }
  } else if (kind === 2) {
    // sea fans: lacy fans on short stalks, gently curved
    for (const [x, z, ry, s] of [[0, 0, 0.2, 1], [0.28, -0.12, 1.1, 0.7], [-0.25, 0.1, -0.7, 0.6]]) {
      const geo = new THREE.PlaneGeometry(1.0, 1.0, 4, 1), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 * p.getX(i) ** 2);
      geo.computeVertexNormals();
      P(g, geo, fanMat(s === 1 ? c1 : c3), x, 0.5 * s, z, { ry, s });
      P(g, cyl(0.025, 0.035, 0.1 * s, 5), c1, x, 0.05 * s, z);
    }
  } else if (kind === 3) {
    // table coral: flat wavy plates on stout stalks
    for (const [x, z, y, rr] of [[0, 0, 0.42, 0.5], [0.32, 0.25, 0.22, 0.28], [-0.3, -0.2, 0.18, 0.24]]) {
      const geo = new THREE.CylinderGeometry(rr, rr * 0.75, 0.07, 14), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), d = Math.hypot(p.getX(i), p.getZ(i)); if (d > rr * 0.6) p.setY(i, p.getY(i) + 0.03 * Math.sin(a * 5 + x * 9)); }
      geo.computeVertexNormals();
      P(g, geo, c1, x, y, z);
      P(g, cyl(rr * 0.22, rr * 0.3, y, 6), c2, x, y / 2, z);
    }
  } else if (kind === 4) {
    // soft coral: bendy stalks with puffy, lumpy heads
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * 2 * PI + r(), d = i ? 0.2 + r() * 0.08 : 0, h = 0.25 + r() * 0.25, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const tip = v(x * 1.8, h, z * 1.8);
      limb(g, v(x, 0, z), tip, 0.065, 0.04, c2);
      for (let j = 0; j < 2; j++) P(g, sph(0.1 - j * 0.025, 5, 3), j ? c3 : c1, tip.x + (r() - 0.5) * 0.08, h + 0.03 + j * 0.07, tip.z + (r() - 0.5) * 0.08);
    }
  } else {
    // tube coral: a bunch of open tubes on a rock
    P(g, sph(0.3, 7, 4), '#9a8f86', 0, 0, 0, { s: [1.1, 0.5, 1] });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 2 * PI + r(), d = i ? 0.17 : 0, h = 0.3 + r() * 0.35, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const tg = new THREE.Group(); tg.position.set(x, 0.06, z); tg.rotation.set(z * 1.4, 0, -x * 1.4); g.add(tg);
      P(tg, tube(0.07, 0.06, h, 7), two(c1), 0, h / 2, 0);
      P(tg, new THREE.TorusGeometry(0.07, 0.018, 3, 6), c2, 0, h, 0, { rx: PI / 2 });
    }
  }
  if (kind % 2 === 0 || k >= 6) {
    const school = reefFish(g, 3, k + 3), sp = 0.25 + (k % 3) * 0.08;
    g.userData.anim = t => { school.rotation.y = -t * sp; school.position.y = 0.04 * Math.sin(t * 1.3); };
  }
  return g;
}

// ---------- 11. shadoof ----------
export function shadoof() {
  const g = g0([[0, 0, 0.42]]), mud = '#a88462', wood = '#7a5232', rope = '#c9b48a';
  for (const sd of [-1, 1]) {
    P(g, cyl(0.11, 0.16, 1.5, 6), mud, sd * 0.28, 0.75, 0);
    P(g, cyl(0.12, 0.12, 0.05, 6), '#c9a57a', sd * 0.28, 1.5, 0);
  }
  rod(g, v(-0.4, 1.53, 0), v(0.4, 1.53, 0), 0.035, wood, 6);
  P(g, box(0.9, 0.06, 0.5), '#b8956a', 0, 0.03, 0);
  // the pole see-saws on the crossbar: a leather bucket on a rope at the front, a lump of clay at the back
  const pole = live(new THREE.Group()); pole.position.set(0, 1.57, 0); pole.rotation.x = 0.2; g.add(pole);
  rod(pole, v(0, 0, -0.85), v(0, 0, 1.6), 0.032, wood, 6);
  rod(pole, v(-0.05, 0, 0), v(0.05, 0, 0), 0.045, wood, 6);
  P(pole, sph(1, 7, 5), '#7a5a40', 0, -0.1, -0.85, { s: [0.17, 0.15, 0.17] });
  const hang = live(new THREE.Group()); hang.position.set(0, 0, 1.6); pole.add(hang);
  rod(hang, v(0, 0, 0), v(0, -1.0, 0), 0.01, rope, 3);
  P(hang, cyl(0.1, 0.075, 0.17, 8), '#6e4a2e', 0, -1.08, 0);
  P(hang, new THREE.TorusGeometry(0.1, 0.012, 3, 8, PI), rope, 0, -1.0, 0);
  // a water jar and a little channel at its foot
  P(g, sph(1, 8, 6), '#b5603a', 0.55, 0.2, -0.25, { s: [0.14, 0.2, 0.14] });
  P(g, cyl(0.06, 0.08, 0.08, 7), '#b5603a', 0.55, 0.41, -0.25);
  P(g, box(0.3, 0.08, 0.9), '#9a7a58', -0.55, 0.04, 0.35);
  P(g, box(0.2, 0.02, 0.86), '#5fa8c8', -0.55, 0.085, 0.35);
  const ph = Math.random() * 20;
  g.userData.anim = t => {
    const a = 0.12 + 0.3 * Math.sin((t + ph) * 0.55);
    pole.rotation.x = a; hang.rotation.x = -a;
  };
  return g;
}

// ---------- 12. beach umbrella and sun lounger ----------
const UMBRELLAS = [['#e8473c', '#f6f2e6'], ['#2f7fd0', '#f6f2e6'], ['#f2b632', '#3f9a8a']];
export function umbrella(k = 0) {
  const [c, c2] = UMBRELLAS[((k % 3) + 3) % 3], g = g0([[0, 0, 0.12], [0.75, 0.15, 0.45]]);
  P(g, cyl(0.022, 0.026, 2.05, 6), '#f4f2ea', 0, 1.02, 0);
  for (let i = 0; i < 8; i++) {
    P(g, new THREE.ConeGeometry(1.05, 0.34, 1, 1, true, i / 8 * 2 * PI, 2 * PI / 8), two(i % 2 ? c2 : c), 0, 1.92, 0);
    P(g, new THREE.CylinderGeometry(1.05, 1.05, 0.09, 1, 1, true, i / 8 * 2 * PI, 2 * PI / 8), two(i % 2 ? c : c2), 0, 1.71, 0);
  }
  P(g, sph(0.045, 6, 4), c, 0, 2.11, 0);
  // the lounger beside it, in its shade, with a towel over the back
  const lo = new THREE.Group(); lo.position.set(0.75, 0, 0.15); lo.rotation.y = 0.25; g.add(lo);
  for (const sd of [-1, 1]) {
    P(lo, box(0.035, 0.035, 1.25), '#f4f2ea', sd * 0.25, 0.26, 0);
    for (const z of [-0.5, 0.5]) P(lo, box(0.035, 0.26, 0.035), '#f4f2ea', sd * 0.25, 0.13, z);
  }
  P(lo, box(0.48, 0.05, 0.78), c, 0, 0.3, 0.2);
  P(lo, box(0.48, 0.05, 0.5), c, 0, 0.46, -0.38, { rx: 0.7 });
  P(lo, box(0.3, 0.012, 0.45), c2, 0, 0.495, -0.36, { rx: 0.7 });
  P(lo, box(0.3, 0.012, 0.3), c2, 0, 0.33, 0.0);
  return g;
}

// ---------- extras ----------
// a grey donkey pulling a two-wheeled cart of vegetables; walk(t) trots the donkey and turns the wheels
export function donkeyCart() {
  const g = g0([[0, 0.75, 0.35], [0, -0.45, 0.6]]), grey = '#8d8a86', pale = '#d8d2c8', dark = '#4a4440', wood = '#8a5a34';
  // the donkey, facing +z ahead of the cart
  const D = new THREE.Group(); D.position.z = 0.75; g.add(D);
  P(D, sph(1, 10, 7), grey, 0, 0.72, 0, { s: [0.2, 0.21, 0.4] });
  P(D, sph(1, 7, 5), pale, 0, 0.62, 0.02, { s: [0.16, 0.12, 0.3] });
  const legs = [[0.1, 0.66, 0.25], [-0.1, 0.66, 0.25], [0.1, 0.66, -0.25], [-0.1, 0.66, -0.25]].map(([x, y, z]) => leg(D, x, y, z, p => {
    P(p, tube(0.055, 0.035, y - 0.06, 5), grey, 0, -(y - 0.06) / 2, 0);
    P(p, cyl(0.04, 0.045, 0.07, 5), grey, 0, -y + 0.035, 0);
  }));
  const head = live(new THREE.Group()); head.position.set(0, 0.84, 0.32); D.add(head);
  rod(head, v(0, -0.05, -0.05), v(0, 0.18, 0.12), 0.09, grey, 7);
  P(head, sph(1, 7, 5), grey, 0, 0.22, 0.2, { s: [0.09, 0.1, 0.17], rx: 0.6 });
  P(head, sph(1, 6, 4), pale, 0, 0.14, 0.33, { s: [0.075, 0.07, 0.08] });
  for (const sd of [-1, 1]) {
    P(head, cone(0.04, 0.24, 5), grey, sd * 0.05, 0.4, 0.12, { rz: -sd * 0.3, rx: -0.3 });
    P(head, sph(0.018, 5, 3), dark, sd * 0.075, 0.26, 0.24);
  }
  P(head, box(0.025, 0.1, 0.22), dark, 0, 0.22, 0.02, { rx: 0.6 });
  P(D, cone(0.03, 0.3, 4), dark, 0, 0.6, -0.48, { rx: 0.25 + PI });
  P(D, box(0.44, 0.05, 0.34), '#c0392b', 0, 0.92, -0.02);
  P(D, box(0.45, 0.02, 0.35), '#f2b632', 0, 0.86, -0.02);
  // the cart: shafts to the harness, a plank bed with low sides, two spoked wheels, and a heap of vegetables
  for (const sd of [-1, 1]) rod(g, v(sd * 0.22, 0.6, 0.9), v(sd * 0.3, 0.52, -0.1), 0.022, wood, 4);
  P(g, box(0.86, 0.06, 0.95), wood, 0, 0.5, -0.5);
  for (const sd of [-1, 1]) P(g, box(0.04, 0.16, 0.95), '#a06a3c', sd * 0.43, 0.6, -0.5);
  P(g, box(0.86, 0.16, 0.04), '#a06a3c', 0, 0.6, -0.97);
  P(g, box(0.86, 0.16, 0.04), '#a06a3c', 0, 0.6, -0.03);
  const wheels = [];
  for (const sd of [-1, 1]) {
    const w = live(new THREE.Group()); w.position.set(sd * 0.5, 0.36, -0.5); g.add(w); wheels.push(w);
    P(w, new THREE.TorusGeometry(0.33, 0.035, 3, 10), '#5a3a22', 0, 0, 0, { ry: PI / 2 });
    for (let i = 0; i < 3; i++) P(w, box(0.03, 0.64, 0.03), '#5a3a22', 0, 0, 0, { rx: i * PI / 3 });
    P(w, cyl(0.06, 0.06, 0.08, 6), '#5a3a22', 0, 0, 0, { rz: PI / 2 });
  }
  rod(g, v(-0.5, 0.36, -0.5), v(0.5, 0.36, -0.5), 0.025, '#5a3a22', 5);
  const r = rng(23);
  for (let i = 0; i < 9; i++) P(g, sph(0.07, 5, 3), '#e0402e', (r() - 0.5) * 0.6, 0.6 + r() * 0.08, -0.35 + (r() - 0.5) * 0.3);
  for (let i = 0; i < 3; i++) P(g, sph(0.12, 6, 4), '#5aa84a', -0.2 + i * 0.2, 0.64, -0.75, { s: [1, 0.85, 1] });
  for (let i = 0; i < 4; i++) P(g, cone(0.03, 0.2, 5), '#f08a2a', 0.25 - i * 0.05, 0.7, -0.62 + i * 0.03, { rz: 1.2 + i * 0.2, rx: 0.3 });
  const now = () => performance.now();
  let walked = -1e9;
  g.userData.walk = t => {
    walked = now();
    const a = t * 2 * PI * 1.4;
    stride(legs, a, 0.4, 0.05, 0.6, [0, 1, 1, 0]);
    head.rotation.x = 0.05 * Math.sin(a * 2);
    for (const w of wheels) w.rotation.x = t * 2.2;
  };
  g.userData.anim = t => {
    if (now() - walked > 250) { rest(legs, 0.85); head.rotation.x = 0.06 * Math.sin(t * 0.7) + 0.04; }
  };
  return g;
}
// a sakia: a wooden water wheel with clay pots round its rim, turning slowly on its axle (along x) between mud pillars
export function waterWheel() {
  const g = g0([[-0.75, 0, 0.25], [0.75, 0, 0.25]]), wood = '#7a5232', clay = '#b5603a', mud = '#a88462', Y = 0.95, R = 0.85;
  for (const sd of [-1, 1]) {
    P(g, box(0.3, Y + 0.15, 0.4), mud, sd * 0.75, (Y + 0.15) / 2, 0);
    P(g, box(0.34, 0.06, 0.44), '#c9a57a', sd * 0.75, Y + 0.18, 0);
  }
  rod(g, v(-0.8, Y, 0), v(0.8, Y, 0), 0.05, wood, 6);
  const wheel = live(new THREE.Group()); wheel.position.y = Y; g.add(wheel);
  for (const x of [-0.17, 0.17]) P(wheel, new THREE.TorusGeometry(R, 0.035, 3, 14), wood, x, 0, 0, { ry: PI / 2 });
  for (let i = 0; i < 6; i++) P(wheel, box(0.05, 2 * R, 0.05), wood, 0, 0, 0, { rx: i * PI / 6 });
  P(wheel, cyl(0.12, 0.12, 0.42, 8), wood, 0, 0, 0, { rz: PI / 2 });
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * 2 * PI, y = Math.sin(a) * (R + 0.04), z = Math.cos(a) * (R + 0.04);
    P(wheel, cyl(0.075, 0.055, 0.2, 6), clay, 0, y, z, { rx: -a });
    P(wheel, tube(0.05, 0.06, 0.04, 6), clay, 0, y + Math.cos(a) * 0.11, z - Math.sin(a) * 0.11, { rx: -a });
  }
  P(g, box(0.36, 0.12, 0.9), '#9a7a58', 0, 0.06, -1.1);
  P(g, box(0.26, 0.02, 0.86), '#5fa8c8', 0, 0.11, -1.1);
  g.userData.anim = (t) => { wheel.rotation.x = -t * 0.35; };
  return g;
}
// a stack of palm trunks: three, two and one
export function palmLog() {
  const g = g0([[0, 0, 0.8]]), bark = '#7a5a3a', ring = '#5e4430', cut = '#d9c39a', r = 0.15, len = 1.5;
  const rows = [[-0.31, 0, 0.31], [-0.155, 0.155], [0]];
  rows.forEach((xs, row) => xs.forEach((x, i) => {
    const y = r + row * r * 1.72, ry = (row + i) % 2 ? 0.04 : -0.04;
    const lg = new THREE.Group(); lg.position.set(x, y, 0); lg.rotation.y = ry; g.add(lg);
    P(lg, tube(r, r, len, 8), bark, 0, 0, 0, { rx: PI / 2 });
    for (const z of [-0.3, 0.36]) P(lg, tube(r + 0.012, r + 0.012, 0.06, 8), ring, 0, 0, z + i * 0.05, { rx: PI / 2 });
    for (const sd of [-1, 1]) P(lg, new THREE.CircleGeometry(r, 8), cut, 0, 0, sd * len / 2, { ry: sd > 0 ? 0 : PI });
  }));
  return g;
}
