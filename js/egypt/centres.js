// Egypt's four newer career training centres: the Suez Canal Pilot Station, the Siwa Oasis Farm, the Nile Animal
// Hospital and the Red Sea Marine Station. Same rules as the first four in town.js: each builder (colour, anims) returns
// a THREE.Group standing on y = 0 with its front towards +z, built round the origin inside a circle of radius 3.3 and
// open towards its door at (0, 3.3); userData.solid = [[x, z, r]] circles nobody walks through, userData.tall =
// [[x, z, r, h]] parts the camera should avoid. Animations go into `anims` (when built on their own, the model viewer,
// they run from userData.anim instead).
import * as THREE from '../three.js';
import { LL } from '../i18n.js';
import { mat, soft } from '../toon.js';
import { lumpy } from '../nature.js';
import { P, box, cyl, sph, rod, live, glowMat, canvasTex, sign, nightWindows, NIGHT_MATS } from '../builds.js';

const V3 = THREE.Vector3, V2 = (x, y) => new THREE.Vector2(x, y), PI = Math.PI, TAU = PI * 2;
const v3 = (x, y, z) => new V3(x, y, z);
const g0 = () => { const g = new THREE.Group(); g.userData.solid = []; g.userData.tall = []; return g; };
const rnd = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const once = f => { let v = null; return () => v || (v = f()); };
const ocyl = (a, b, h, s = 12, t0 = 0, tl = TAU) => new THREE.CylinderGeometry(a, b, h, s, 1, true, t0, tl);   // open-ended
const cone = (r, h, s = 6) => new THREE.ConeGeometry(r, h, s);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const flat = c => mat(c, { flatShading: true });
const ownAnims = (g, A) => { g.userData.anim = t => A.forEach(f => f(t)); };
const F = 0.145;   // the top of the dais every centre stands on

// glowing colours that still merge with the plain ones (and brighten with them after dark)
const GLC = new Map();
const GL = (c, i = 0.8) => { const k = c + i; if (!GLC.has(k)) { const m = glowMat(c, i); m.userData.vc = true; GLC.set(k, m); } return GLC.get(k); };
// a picture that only lights up at night
function nightMap(m, t, k = 1) {
  m.emissiveMap = t; m.emissive.set('#ffffff'); m.emissiveIntensity = 0;
  NIGHT_MATS.push({ m, k, t, dayMap: null, day: 0 });
  return m;
}
// lit windows on a material whose picture may repeat: the night picture repeats the same way
function nightWin(m, w, h, rects, k = 0.9, seed = 11) {
  nightWindows(m, w, h, rects, k, seed);
  const t = NIGHT_MATS[NIGHT_MATS.length - 1].t;
  if (m.map) { t.wrapS = m.map.wrapS; t.wrapT = m.map.wrapT; t.repeat.copy(m.map.repeat); }
  return m;
}
// squeeze a geometry's whole picture into the part [u0, u1] × [v0, v1] of its material's
function uvPart(geo, u0, u1, v0, v1) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
  return geo;
}
const quad = (w, h, u0 = 0, u1 = 1, v0 = 0, v1 = 1) => uvPart(new THREE.PlaneGeometry(w, h), u0, u1, v0, v1);
const disc = (r, n, u0 = 0, u1 = 1, v0 = 0, v1 = 1) => uvPart(new THREE.CircleGeometry(r, n), u0, u1, v0, v1);
// an outline drawn in plan ([x, z] points), raised from y0 to y1
function plan(pts, y0, y1) {
  const s = new THREE.Shape(pts.map(([x, z]) => V2(x, -z)));
  return new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-PI / 2).translate(0, y0, 0);
}

// ---------- shared bits ----------
// the raised floor every career centre stands on: warm desert stone, like the first four
function dais(g, col = '#e8d8b6', rim = '#d9c49c') {
  P(g, cyl(3.3, 3.4, 1.0, 44), col, 0, -0.4, 0);
  P(g, cyl(3.1, 3.1, 0.05, 44), rim, 0, 0.12, 0);
}
// the glass behind a front door: dark by day, warmly lit after dark
const doorGlow = once(() => nightMap(soft({ color: '#2f4150', roughness: 0.3, metalness: 0.15 }), canvasTex(4, 4, (x, w, h) => { x.fillStyle = '#ffd08a'; x.fillRect(0, 0, w, h); }), 0.8));
// a date palm: a ringed trunk, drooping two-part fronds and (if asked) orange bunches of dates under the crown
const FROND = once(() => new THREE.ConeGeometry(0.1, 0.42, 4).rotateX(PI / 2).translate(0, 0, 0.21).scale(1, 0.3, 1));
function palm(g, x, z, h = 1.8, lean = 0.08, turn = 0, dates = false) {
  const p = new THREE.Group(); p.position.set(x, F, z); p.rotation.set(lean, turn, lean * 0.6); g.add(p);
  P(p, cyl(0.045, 0.075, h, 6), '#8a6a48', 0, h / 2, 0);
  for (const k of [0.35, 0.7]) P(p, cyl(0.07 - k * 0.025, 0.07 - k * 0.025, 0.05, 6), '#6f5338', 0, h * k, 0);
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Group(); f.position.y = h; f.rotation.y = i / 8 * TAU; p.add(f);
    const c = i % 2 ? '#5a9442' : '#4a8238';
    P(f, FROND(), c, 0, 0, 0, { rx: -0.32 });
    P(f, FROND(), c, 0, 0.42 * Math.sin(0.32), 0.42 * Math.cos(0.32), { rx: 0.6 });
  }
  P(p, sph(0.09, 6, 4), '#9a6a2a', 0, h - 0.06, 0);
  if (dates) for (let i = 0; i < 2; i++) { const a = i * PI + 0.4; P(p, sph(0.085, 6, 4), i ? '#c8742c' : '#b5562a', Math.cos(a) * 0.12, h - 0.2, Math.sin(a) * 0.12, { s: [1, 1.5, 1] }); }
  return p;
}
// a life ring: red with four white bands
function lifeRing(g, x, y, z, ry = 0) {
  const r = new THREE.Group(); r.position.set(x, y, z); r.rotation.y = ry; g.add(r);
  P(r, new THREE.TorusGeometry(0.13, 0.042, 4, 12), '#e8463a', 0, 0, 0);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; P(r, box(0.05, 0.1, 0.1), '#f7f7f2', Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0, { rz: a }); }
  return r;
}
// a small motor boat on a road trailer, its bow towards +z: o = { L, B, hull, foot, strip, deck, top(b, y) }
function trailerBoat(g, x, z, ry, o) {
  const b = new THREE.Group(); b.position.set(x, F, z); b.rotation.y = ry; g.add(b);
  const L = o.L, B = o.B, HL = L / 2, Y1 = 0.7, FRAME = '#3b4046';
  // the trailer: two rails on an axle, mudguards over the wheels, a drawbar to the hitch, a jockey wheel and a bow post
  P(b, box(0.7, 0.04, 0.04), FRAME, 0, 0.13, -0.12);
  for (const s of [-1, 1]) {
    P(b, box(0.05, 0.05, L * 0.8), FRAME, s * 0.17, 0.3, -0.06);
    P(b, box(0.04, 0.17, 0.06), FRAME, s * 0.17, 0.215, -0.12);
    P(b, cyl(0.13, 0.13, 0.08, 10), '#26282b', s * 0.37, 0.13, -0.12, { rz: PI / 2 });
    P(b, cyl(0.065, 0.065, 0.09, 8), '#c3c8cd', s * 0.37, 0.13, -0.12, { rz: PI / 2 });
    P(b, box(0.13, 0.025, 0.38), FRAME, s * 0.37, 0.285, -0.12);
    rod(b, v3(s * 0.17, 0.3, HL * 0.74), v3(0, 0.28, HL + 0.3), 0.02, FRAME, 4);
  }
  P(b, box(0.08, 0.06, 0.12), FRAME, 0, 0.28, HL + 0.32);
  P(b, cyl(0.018, 0.018, 0.22, 5), '#9aa3ab', 0, 0.17, HL + 0.16);
  P(b, cyl(0.05, 0.05, 0.03, 8), '#26282b', 0, 0.05, HL + 0.16, { rz: PI / 2 });
  P(b, box(0.05, 0.28, 0.05), FRAME, 0, 0.42, HL + 0.06);
  // the hull: a narrow keel, the topsides, a rubbing strip all round and the deck
  const hp = (k, kz = 1) => [[-B * k, -HL * kz], [B * k, -HL * kz], [B * k, HL * 0.1], [B * k * 0.86, HL * 0.5], [B * k * 0.48, HL * 0.82 * kz], [0, HL * kz],
    [-B * k * 0.48, HL * 0.82 * kz], [-B * k * 0.86, HL * 0.5], [-B * k, HL * 0.1]];
  P(b, plan(hp(0.6, 0.9), 0.32, 0.44), o.foot);
  P(b, plan(hp(1), 0.44, Y1), o.hull);
  P(b, plan(hp(1.05, 1.02), Y1 - 0.08, Y1 - 0.02), o.strip);
  P(b, plan(hp(0.9, 0.92), Y1, Y1 + 0.012), o.deck);
  o.top(b, Y1 + 0.012, HL, B);
  return b;
}
// a little group of fish swimming to and fro inside a box (x ± ax, y ± ay round the middle, at depth z)
function fishTank(g, x, y, z, ax, ay, n, A) {
  // (parts inside one live group are merged together, so the shoal swims as one and the bubbles rise as one column)
  const s = live(new THREE.Group()); s.position.set(x, y, z); g.add(s);
  const COLS = ['#f6d04a', '#f08a2a', '#f6d04a', '#f08a2a'], spot = [[-0.12, 0.06], [0.08, -0.03], [-0.04, -0.12], [0.15, 0.1]];
  for (let i = 0; i < n; i++) {
    const a = COLS[i % COLS.length], [fx, fy] = spot[i % spot.length], fz = (i % 2) * 0.04 - 0.02;
    P(s, sph(1, 6, 4), a, fx, fy, fz, { s: [0.078, 0.05, 0.022], noShadow: true });
    P(s, cone(0.042, 0.05, 3), a, fx - 0.095, fy, fz, { rz: -PI / 2, s: [1, 1, 0.35], noShadow: true });
    if (a === '#f08a2a') P(s, box(0.014, 0.064, 0.048), '#ffffff', fx + 0.02, fy, fz, { noShadow: true });
  }
  const bub = live(new THREE.Group()); bub.position.set(x + ax * 0.55, y, z); g.add(bub);
  const D = ay * 0.5;
  for (let i = 0; i < 4; i++) P(bub, sph(0.018 + i * 0.003, 5, 3), '#ffffff', (i % 2) * 0.02, i * D, 0, { noShadow: true });
  A.push(t => {
    const ph = t * 0.45, sx = Math.sin(ph), vx = Math.cos(ph);
    s.position.x = x + sx * (ax - 0.12);
    s.position.y = y + Math.sin(t * 0.9) * ay * 0.35;
    s.rotation.y = PI / 2 * (1 - Math.max(-1, Math.min(1, vx * 5)));
    bub.position.y = y - ay - D + ((t * 0.35) % 1) * D;
  });
  return s;
}

// =====================================================================================================================
// 5. The Suez Canal Pilot Station: a crisp white two-storey harbour office, its balcony doubling as the porch roof, a
// glass-walled lookout room on top with a radar scanner turning on its mast, a signal mast flying bright code flags,
// an anchor and bollards by the walk to the door, and an orange pilot boat on its trailer. The canal runs behind (−z).
// =====================================================================================================================
// harbour-office windows: four tall two-pane windows in navy frames on white; repeats along the facade
const harbourWin = once(() => {
  const rects = [];
  const t = canvasTex(256, 64, (x, w, h) => {
    x.fillStyle = '#f7f8f6'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x0 = i * 64 + 7;
      x.fillStyle = '#25405b'; x.fillRect(x0, 3, 50, 58);
      for (const dx of [3, 26]) {
        const gr = x.createLinearGradient(x0 + dx, 6, x0 + dx + 21, 58);
        gr.addColorStop(0, '#7fa9c2'); gr.addColorStop(1, '#3d6682');
        x.fillStyle = gr; x.fillRect(x0 + dx, 6, 21, 52);
        x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(x0 + dx + 3, 8, 4, 46);
      }
      rects.push([x0 + 3, 6, 44, 52]);
    }
  }, true);
  return nightWin(soft({ map: t }), 256, 64, rects, 0.85, 29);
});
// the lookout room's glass: eight tall panes, one per face of the octagon
const cabGlass = once(() => {
  const rects = [];
  const t = canvasTex(256, 64, (x, w, h) => {
    x.fillStyle = '#eef1f2'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const x0 = i * 32 + 2.5, gr = x.createLinearGradient(x0, 0, x0 + 27, h);
      gr.addColorStop(0, '#8fbfd4'); gr.addColorStop(0.55, '#4a7f9c'); gr.addColorStop(1, '#2c5068');
      x.fillStyle = gr; x.fillRect(x0, 3, 27, h - 6);
      x.fillStyle = 'rgba(255,255,255,.32)'; x.fillRect(x0 + 4, 6, 5, h - 12);
      rects.push([x0, 3, 27, h - 6]);
    }
  });
  return nightWin(soft({ map: t, roughness: 0.2, metalness: 0.25 }), 256, 64, rects, 0.95, 13);
});
// six signal flags side by side: stripes, halves, checks, a diagonal, a square in the middle, quarters
const flagMat = once(() => {
  const t = canvasTex(384, 48, (x, w, h) => {
    const W = 64, Y = '#f6c624', B = '#1f4fa8', R = '#d8322c', Wh = '#ffffff';
    // 0: yellow and blue upright stripes
    for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? B : Y; x.fillRect(i * W / 6, 0, W / 6 + 0.5, h); }
    // 1: white and red halves
    x.fillStyle = Wh; x.fillRect(W, 0, W / 2, h); x.fillStyle = R; x.fillRect(W * 1.5, 0, W / 2, h);
    // 2: blue and white checks
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? Wh : B; x.fillRect(W * 2 + i * W / 4, j * h / 4, W / 4 + 0.5, h / 4 + 0.5); }
    // 3: red and yellow split on the diagonal
    x.fillStyle = Y; x.fillRect(W * 3, 0, W, h);
    x.fillStyle = R; x.beginPath(); x.moveTo(W * 3, 0); x.lineTo(W * 4, 0); x.lineTo(W * 4, h); x.fill();
    // 4: blue with a white square
    x.fillStyle = B; x.fillRect(W * 4, 0, W, h); x.fillStyle = Wh; x.fillRect(W * 4 + 21, 15, 22, 18);
    // 5: red and white quarters
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? Wh : R; x.fillRect(W * 5 + i * W / 2, j * h / 2, W / 2, h / 2); }
    x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; for (let i = 0; i < 6; i++) x.strokeRect(i * W + 1, 1, W - 2, h - 2);
  });
  return soft({ map: t, roughness: 0.85, side: THREE.DoubleSide });
});
export function pilotStation(c = '#2f5d9e', A) {
  const own = !A; A = A || [];
  const g = g0(); dais(g);
  const W = 3.0, D = 1.8, Z0 = -1.75, Z1 = Z0 + D, ZC = (Z0 + Z1) / 2, H1 = 1.5, H2 = 1.1, H = H1 + H2;
  const WHITE = '#f7f8f6', TRIM = '#dfe3e3', GREY = '#d3d7d8', IRON = '#30363c', ORANGE = '#f06a1f';
  // the quay: concrete round the building with a yellow edge along the canal at the back, the walk to the door
  P(g, box(4.4, 0.02, 2.3), '#e4e0d6', 0, F + 0.01, -1.0);
  P(g, box(4.4, 0.025, 0.08), '#f2c230', 0, F + 0.012, -2.11);
  P(g, box(1.1, 0.02, 2.95), '#ece6d8', 0, F + 0.012, Z1 + 1.475);
  for (let i = 1; i < 6; i++) P(g, box(1.1, 0.024, 0.03), '#d6cdb8', 0, F + 0.013, Z1 + i * 0.5);
  // the office: two white storeys with a band of the career colour between them and a cornice on top
  P(g, box(W, H, D), WHITE, 0, F + H / 2, ZC);
  P(g, box(W + 0.04, 0.16, D + 0.04), GREY, 0, F + 0.08, ZC);
  P(g, box(W + 0.05, 0.09, D + 0.05), c, 0, F + H1, ZC);
  P(g, box(W + 0.1, 0.1, D + 0.1), TRIM, 0, F + H + 0.05, ZC);
  P(g, box(W - 0.1, 0.03, D - 0.1), '#c9ced0', 0, F + H + 0.11, ZC);
  // windows all round: two each side of the door and upstairs, three down each side, five along the back
  for (const s of [-1, 1]) {
    const u = s > 0 ? 0.5 : 0;   // (different windows of the picture, so they light up differently at night)
    P(g, quad(0.9, 0.62, u, u + 0.5), harbourWin(), s * 0.96, F + 0.86, Z1 + 0.006);
    P(g, quad(0.9, 0.55, u + 0.25, u + 0.75), harbourWin(), s * 0.96, F + H1 + 0.6, Z1 + 0.006);
    for (const y of [F + 0.86, F + H1 + 0.6]) P(g, quad(1.35, y < 1 ? 0.62 : 0.55, u + (y < 1 ? 0.25 : 0), u + (y < 1 ? 1 : 0.75)), harbourWin(), s * (W / 2 + 0.006), y, ZC, { ry: s * PI / 2 });
  }
  for (const y of [F + 0.86, F + H1 + 0.6]) P(g, quad(2.6, y < 1 ? 0.62 : 0.55, 0, 1.25), harbourWin(), 0, y, Z0 - 0.006, { ry: PI });
  // the door: glass in a frame of the career colour, a step, a lamp under the balcony
  P(g, box(0.86, 1.32, 0.03), doorGlow(), 0, F + 0.66, Z1 + 0.012);
  P(g, box(0.03, 1.32, 0.04), '#e8ecee', 0, F + 0.66, Z1 + 0.02);
  for (const s of [-1, 1]) { P(g, box(0.06, 1.39, 0.06), c, s * 0.46, F + 0.695, Z1 + 0.02); P(g, box(0.02, 0.24, 0.03), '#d9b25a', s * 0.07, F + 0.7, Z1 + 0.035); }
  P(g, box(0.98, 0.07, 0.06), c, 0, F + 1.355, Z1 + 0.02);
  P(g, box(1.2, 0.05, 0.28), GREY, 0, F + 0.025, Z1 + 0.14);
  P(g, box(0.2, 0.05, 0.14), GL('#fff1c4', 1.0), 0, F + H1 - 0.08, Z1 + 0.3);
  // the balcony right across the front: the porch roof over the door, the name on its white balustrade, life rings
  const BD = 0.58, BZ = Z1 + BD;
  P(g, box(W + 0.1, 0.1, BD), WHITE, 0, F + H1, Z1 + BD / 2);
  P(g, box(W + 0.1, 0.1, 0.02), c, 0, F + H1, BZ + 0.01);
  P(g, box(W + 0.1, 0.36, 0.05), WHITE, 0, F + H1 + 0.23, BZ - 0.025);
  P(g, box(W + 0.16, 0.045, 0.09), c, 0, F + H1 + 0.43, BZ - 0.025);
  for (const s of [-1, 1]) {
    P(g, box(0.04, 0.04, BD), c, s * (W / 2 + 0.03), F + H1 + 0.43, Z1 + BD / 2);
    P(g, box(0.035, 0.38, 0.035), WHITE, s * (W / 2 + 0.03), F + H1 + 0.24, Z1 + BD / 2);
    P(g, cyl(0.04, 0.045, H1 - 0.05, 8), WHITE, s * (W / 2 - 0.08), F + (H1 - 0.05) / 2, BZ - 0.1);
    lifeRing(g, s * 1.3, F + H1 + 0.22, BZ + 0.05);
  }
  sign(g, LL('苏伊士运河引航站', 'Suez Canal Pilot Station'), 2.0, 0.26, 0, F + H1 + 0.23, BZ + 0.004, { bg: '#ffffff', fg: '#1f3b63', border: c });
  // the career's colour: a ship's wheel on the wall upstairs, rocking to and fro
  const wh = live(new THREE.Group()); wh.position.set(0, F + H1 + 0.66, Z1 + 0.06); g.add(wh);
  P(wh, new THREE.TorusGeometry(0.21, 0.024, 4, 16), c, 0, 0, 0);
  P(wh, new THREE.TorusGeometry(0.075, 0.018, 4, 10), c, 0, 0, 0);
  P(wh, cyl(0.05, 0.05, 0.07, 8), '#d9b25a', 0, 0, 0, { rx: PI / 2 });
  for (let i = 0; i < 4; i++) P(wh, cyl(0.014, 0.014, 0.56, 4), c, 0, 0, 0, { rz: i * PI / 4 });
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; P(wh, cyl(0.022, 0.028, 0.1, 5), '#d9b25a', Math.sin(a) * 0.31, Math.cos(a) * 0.31, 0, { rz: -a }); }
  A.push(t => { wh.rotation.z = Math.sin(t * 0.7) * 0.7; });
  // the lookout room on the roof: an octagon of glass leaning outwards, a roof of the career colour, the radar mast
  const LX = 0.55, LZ = ZC - 0.1, RY = F + H + 0.1;
  P(g, cyl(0.56, 0.6, 0.22, 8), WHITE, LX, RY + 0.11, LZ, { ry: PI / 8 });
  P(g, ocyl(0.74, 0.6, 0.62, 8), cabGlass(), LX, RY + 0.53, LZ, { ry: PI / 8 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8; rod(g, v3(LX + Math.sin(a) * 0.6, RY + 0.22, LZ + Math.cos(a) * 0.6), v3(LX + Math.sin(a) * 0.74, RY + 0.84, LZ + Math.cos(a) * 0.74), 0.018, WHITE, 4); }
  P(g, cyl(0.84, 0.84, 0.08, 8), c, LX, RY + 0.88, LZ, { ry: PI / 8 });
  P(g, cyl(0.32, 0.66, 0.12, 8), WHITE, LX, RY + 0.98, LZ, { ry: PI / 8 });
  P(g, cyl(0.06, 0.08, 0.22, 6), '#9aa3ab', LX, RY + 1.15, LZ);
  rod(g, v3(LX + 0.42, RY + 0.92, LZ - 0.3), v3(LX + 0.42, RY + 1.5, LZ - 0.3), 0.01, '#9aa3ab', 3);
  P(g, sph(0.035, 6, 4), GL('#ff4a3a', 1.0), LX + 0.42, RY + 1.52, LZ - 0.3);
  const scan = live(new THREE.Group()); scan.position.set(LX, RY + 1.3, LZ); g.add(scan);
  P(scan, box(0.14, 0.1, 0.14), '#9aa3ab', 0, -0.03, 0);
  P(scan, box(1.0, 0.07, 0.09), WHITE, 0, 0.05, 0);
  P(scan, box(0.96, 0.035, 0.01), '#33475b', 0, 0.05, 0.05);
  A.push(t => { scan.rotation.y = t * 1.3; });
  // a radome and an aerial on the main roof
  P(g, cyl(0.12, 0.12, 0.12, 10), GREY, -0.95, RY + 0.06, ZC - 0.3);
  P(g, sph(0.15, 10, 6), WHITE, -0.95, RY + 0.17, ZC - 0.3, { s: [1, 0.85, 1] });
  // the signal mast: a yardarm with two hoists of code flags, a pennant of the career colour at the top, a red light
  const mx = 2.05, mz = 0.75, MH = 4.0, YA = F + 3.2;
  P(g, box(0.34, 0.12, 0.34), GREY, mx, F + 0.06, mz);
  P(g, cyl(0.028, 0.05, MH, 6), WHITE, mx, F + MH / 2, mz);
  P(g, box(1.12, 0.045, 0.045), WHITE, mx, YA, mz);
  for (const s of [-1, 1]) rod(g, v3(mx, YA - 0.42, mz), v3(mx + s * 0.48, YA - 0.02, mz), 0.011, WHITE, 4);
  P(g, sph(0.055, 8, 6), '#d9b25a', mx, F + MH + 0.03, mz);
  P(g, sph(0.045, 6, 4), GL('#ff4a3a', 1.0), mx, YA + 0.06, mz + 0.03);
  // (each hoist flutters as one piece about its halyard: parts inside one live group are merged together)
  const flags = [];
  const hoist = (hx, n, k0) => {
    const yb = YA - 0.1 - n * 0.27, h = live(new THREE.Group()); h.position.set(hx, 0, mz); g.add(h); flags.push(h);
    rod(g, v3(hx, YA, mz), v3(hx, yb, mz), 0.005, '#4a4f55', 3);
    rod(g, v3(hx, yb, mz), v3(mx, F + 1.1, mz), 0.005, '#4a4f55', 3);
    for (let i = 0; i < n; i++) P(h, quad(0.32, 0.22, (k0 + i) / 6, (k0 + i + 1) / 6).translate(0.16, 0, 0), flagMat(), 0, YA - 0.17 - i * 0.27, 0, { rz: (i % 2 ? 1 : -1) * 0.03 });
  };
  hoist(mx + 0.52, 4, 0); hoist(mx - 0.52, 2, 4);
  const pen = live(new THREE.Group()); pen.position.set(mx, F + MH - 0.12, mz); g.add(pen); flags.push(pen);
  P(pen, new THREE.ShapeGeometry(new THREE.Shape([V2(0, 0.07), V2(0.55, 0), V2(0, -0.07)])), mat(c, { side: THREE.DoubleSide }), 0, 0, 0);
  A.push(t => { flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 2.6 + i * 1.3) * 0.3 + Math.sin(t * 6.1 + i) * 0.05; }); });
  // an old anchor on a plinth by the walk, a coil of rope at its foot
  const an = new THREE.Group(); an.position.set(-1.3, F, 2.2); an.rotation.y = 0.35; g.add(an);
  P(an, box(0.6, 0.14, 0.4), GREY, 0, 0.07, 0);
  P(an, box(0.06, 0.84, 0.05), IRON, 0, 0.6, 0);
  P(an, new THREE.TorusGeometry(0.27, 0.032, 4, 10, PI), IRON, 0, 0.47, 0, { rz: PI });
  for (const s of [-1, 1]) P(an, cone(0.075, 0.18, 3), IRON, s * 0.27, 0.5, 0, { rz: -s * 0.5 });
  P(an, cyl(0.022, 0.022, 0.46, 6), IRON, 0, 0.92, 0, { rz: PI / 2 });
  for (const s of [-1, 1]) P(an, sph(0.035, 6, 4), IRON, s * 0.23, 0.92, 0);
  P(an, new THREE.TorusGeometry(0.07, 0.018, 4, 10), IRON, 0, 1.08, 0);
  P(an, new THREE.TorusGeometry(0.13, 0.035, 4, 12), '#c9a978', 0.12, 0.17, 0.06, { rx: PI / 2 });
  P(an, new THREE.TorusGeometry(0.08, 0.03, 4, 10), '#c9a978', 0.12, 0.22, 0.06, { rx: PI / 2 });
  // bollards: a pair by the walk, a pair on the canal side, ropes coiled round them
  const bollard = (x, z) => {
    P(g, cyl(0.1, 0.12, 0.3, 8), IRON, x, F + 0.15, z);
    P(g, cyl(0.14, 0.14, 0.05, 8), IRON, x, F + 0.32, z);
    P(g, new THREE.TorusGeometry(0.115, 0.025, 4, 10), '#c9a978', x, F + 0.16, z, { rx: PI / 2 });
  };
  bollard(-0.75, 2.75); bollard(0.75, 2.75); bollard(-1.45, -2.45); bollard(1.45, -2.45);
  // a spare life ring ready on its post by the mast
  P(g, box(0.06, 0.8, 0.06), WHITE, 1.55, F + 0.4, 1.55);
  P(g, box(0.1, 0.04, 0.12), c, 1.55, F + 0.82, 1.55);
  lifeRing(g, 1.55, F + 0.56, 1.6);
  // the pilot boat on its trailer: orange hull, black rubbing strip, white wheelhouse, its name on both sides
  trailerBoat(g, -2.2, 0.7, 0, {
    L: 1.7, B: 0.3, hull: ORANGE, foot: '#2a2c2f', strip: '#2a2c2f', deck: '#d9dcdc',
    top: (b, y, HL, B) => {
      P(b, box(0.44, 0.34, 0.62), WHITE, 0, y + 0.17, -0.12);
      P(b, box(0.46, 0.12, 0.64), '#2c3d4a', 0, y + 0.24, -0.12);
      P(b, box(0.5, 0.05, 0.7), ORANGE, 0, y + 0.365, -0.12);
      P(b, cyl(0.012, 0.012, 0.36, 4), WHITE, 0, y + 0.56, -0.3);
      P(b, sph(0.03, 6, 4), GL('#ffe7a8', 1.0), 0, y + 0.75, -0.3);
      P(b, box(0.08, 0.06, 0.04), GL('#ff4a3a', 1.0), 0, y + 0.42, 0.18);
      for (const s of [-1, 1]) {
        rod(b, v3(s * 0.22, y + 0.14, 0.24), v3(s * 0.06, y + 0.14, HL - 0.08), 0.008, '#c3c8cd', 3);
        P(b, cyl(0.007, 0.007, 0.14, 3), '#c3c8cd', s * 0.15, y + 0.07, 0.48);
      }
      const nm = sign(b, LL('引航', 'PILOT'), 0.5, 0.13, B + 0.004, 0.53, -0.38, { ry: PI / 2, bg: ORANGE, fg: '#ffffff' });
      const n2 = nm.clone(); n2.position.x = -B - 0.004; n2.rotation.y = -PI / 2; b.add(n2);
    },
  });
  g.userData.solid = [[-0.75, ZC, 1.05], [0.75, ZC, 1.05], [-2.2, 0.15, 0.45], [-2.2, 1.15, 0.45], [-1.3, 2.2, 0.35], [mx, mz, 0.25], [1.55, 1.58, 0.17], [-0.75, 2.75, 0.17], [0.75, 2.75, 0.17]];
  g.userData.tall = [[0, ZC, 1.75, F + H + 0.15], [LX, LZ, 0.85, RY + 1.55], [mx, mz, 0.3, F + MH + 0.1]];
  g.userData.door = [0, 3.3];
  if (own) ownAnims(g, A);
  return g;
}

// =====================================================================================================================
// 6. The Siwa Oasis Farm: a farmhouse of kershef (Siwa's salt-and-mud brick, grey-beige, soft and lumpy, palm-trunk
// beams poking out), the engineer's workshop under a lean-to of palm fronds, beds of young plants along black drip
// lines, a solar panel driving the pump that fills the raised tank, date palms and olive trees, crates of dates.
// =====================================================================================================================
// a block of kershef, centred like a box (w × h × d): walls leaning in a little, soft rounded corners and top, lumpy
function kershef(w, h, d, seed, nx = 5, nz = 4) {
  const geo = new THREE.BoxGeometry(w, h, d, nx, 2, nz), p = geo.attributes.position, hx = w / 2, hz = d / 2;
  const n = (x, y, z, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 13.3 + k * 51.9) * 43758.5453; return s - Math.floor(s) - 0.5; };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = (y + h / 2) / h;
    const u = Math.abs(x / hx), s = Math.abs(z / hz), m = Math.max(u, s), r = Math.pow(u ** 4 + s ** 4, 0.25);
    const k = (r > 1e-6 ? m / r : 1) * (1 - 0.07 * v), a = 0.035;
    p.setXYZ(i, x * k + n(x, y, z, 1) * a, y - h * 0.09 * v * m ** 3 + n(x, y, z, 2) * a * v, z * k + n(x, y, z, 3) * a);
  }
  geo.computeVertexNormals();
  return geo;
}
// small windows in the mud walls: dark openings behind a palm-rib grille, some lit after dark
const siwaWin = once(() => {
  const t = canvasTex(32, 32, x => {
    x.fillStyle = '#5a3d28'; x.fillRect(0, 0, 32, 32);
    x.fillStyle = '#231a14'; x.fillRect(4, 4, 24, 24);
    x.fillStyle = '#7a5a3a'; for (const i of [10, 15, 20]) x.fillRect(i, 4, 2, 24);
  });
  return nightWin(soft({ map: t, roughness: 0.9 }), 32, 32, [[4, 4, 24, 24]], 0.8, 7);
});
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
// a small olive tree: a gnarled forked trunk and three grey-green clumps
function olive(g, x, z, s = 1, seed = 1) {
  const o = new THREE.Group(); o.position.set(x, F, z); o.scale.setScalar(s); o.rotation.y = seed; g.add(o);
  const BARK = '#7a6a55';
  rod(o, v3(0, 0, 0), v3(0.05, 0.42, 0.02), 0.055, BARK, 5);
  rod(o, v3(0.05, 0.42, 0.02), v3(-0.14, 0.78, 0), 0.04, BARK, 5);
  rod(o, v3(0.05, 0.42, 0.02), v3(0.22, 0.72, 0.06), 0.035, BARK, 5);
  P(o, lumpy(0.3, seed, 0.22, 1), flat('#8a9a5c'), -0.12, 0.9, 0);
  P(o, lumpy(0.24, seed + 1, 0.18, 0), flat('#7c8d52'), 0.24, 0.82, 0.08);
  P(o, lumpy(0.2, seed + 2, 0.18, 0), flat('#94a466'), 0.05, 1.1, -0.06);
  return o;
}
// a wooden crate heaped with dates
function dateCrate(g, x, y, z, ry, seed) {
  const k = new THREE.Group(); k.position.set(x, y, z); k.rotation.y = ry; g.add(k);
  P(k, box(0.42, 0.2, 0.3), '#b98d5a', 0, 0.1, 0);
  for (const s of [-1, 1]) P(k, box(0.44, 0.04, 0.02), '#9a7046', 0, 0.12, s * 0.15);
  P(k, ico(0.2, 0), flat('#7a3418'), 0, 0.19, 0, { s: [0.95, 0.22, 0.65], ry: seed });
  const r = rnd(seed);
  for (let i = 0; i < 3; i++) P(k, ico(0.04, 0), flat(i % 2 ? '#8e3f1c' : '#a24a1e'), (r() - 0.5) * 0.26, 0.225, (r() - 0.5) * 0.14, { s: [1, 0.8, 1.5], ry: r() * 3 });
  return k;
}
// dry palm fronds laid side by side: a midrib with leaflets either side; cut out, for thatching shade roofs
const frondMat = once(() => {
  const t = canvasTex(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const r = rnd(41), COL = ['#b8994f', '#a8873f', '#c9ab62', '#8f9a48', '#b39553', '#9c8446'];
    x.lineCap = 'round';
    for (let j = 0; j < 9; j++) {
      const y0 = 8 + j * 30 + (r() - 0.5) * 6, bend = (r() - 0.5) * 14, col = COL[j % COL.length];
      x.strokeStyle = col;
      for (let i = 0; i < 46; i++) {
        const px = 2 + i * 5.5, py = y0 + bend * Math.sin(px / w * PI), L = 20 + r() * 8 - Math.abs(i - 22) * 0.25;
        x.lineWidth = 3.2;
        for (const s of [-1, 1]) { x.beginPath(); x.moveTo(px, py); x.lineTo(px + 9, py + s * L); x.stroke(); }
      }
      x.strokeStyle = '#7d6534'; x.lineWidth = 3.5;
      x.beginPath(); for (let px = 0; px <= w; px += 16) { const py = y0 + bend * Math.sin(px / w * PI); px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    }
  });
  return soft({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95 });
});
export function oasisFarm(c = '#5f9a3a', A) {
  const own = !A; A = A || [];
  const g = g0(); dais(g, '#e6d6b2', '#d8c49a');
  const K1 = '#c4b496', K2 = '#b7a688', WOOD = '#7a5a3a', LOG = '#6e5136', SOIL = '#8b6a48';
  // the farmhouse: a big kershef room and a smaller one stepped back on its roof
  const HX = -0.15, HZ = -1.35, HW = 2.3, HD = 1.5, HH = 1.6, HF = HZ + HD / 2;
  P(g, kershef(HW, HH, HD, 3), flat(K1), HX, F + HH / 2, HZ);
  const UX = HX - 0.55, UZ = HZ - 0.15, UW = 1.1, UD = 1.0, UH = 0.95;
  P(g, kershef(UW, UH, UD, 7, 4, 3), flat(K2), UX, F + HH + UH / 2 - 0.05, UZ);
  // palm-trunk beams poking out under the roofs, front and sides
  for (let x = HX - 0.9; x <= HX + 0.95; x += 0.34) if (Math.abs(x) > 0.3) P(g, cyl(0.035, 0.04, 0.32, 5), LOG, x, F + HH - 0.22, HF - 0.02, { rx: PI / 2 });
  for (const z of [HZ - 0.45, HZ, HZ + 0.45]) P(g, cyl(0.035, 0.04, 0.32, 5), LOG, HX + HW / 2 - 0.04, F + HH - 0.22, z, { rz: PI / 2 });
  for (const x of [UX - 0.3, UX, UX + 0.3]) P(g, cyl(0.03, 0.035, 0.28, 5), LOG, x, F + HH + UH - 0.26, UZ + UD / 2 - 0.04, { rx: PI / 2 });
  // the door: palm-wood planks under a log lintel; small grilled windows
  P(g, box(0.52, 1.12, 0.08), WOOD, 0, F + 0.56, HF);
  for (const x of [-0.13, 0.13]) P(g, box(0.02, 1.08, 0.09), '#5e4430', x, F + 0.56, HF);
  P(g, cyl(0.05, 0.05, 0.8, 6), LOG, 0, F + 1.18, HF + 0.02, { rz: PI / 2 });
  P(g, box(0.64, 0.06, 0.24), '#b3a283', 0, F + 0.03, HF + 0.1);
  const win = (x, y, z, ry = 0) => { P(g, box(0.3, 0.3, 0.06), '#a89878', x, y, z, { ry }); P(g, quad(0.24, 0.24), siwaWin(), x + Math.sin(ry) * 0.032, y, z + Math.cos(ry) * 0.032, { ry }); };
  win(HX - 0.75, F + 0.92, HF - 0.01); win(HX + 0.78, F + 0.92, HF - 0.01);
  win(UX, F + HH + 0.42, UZ + UD / 2 - 0.04);
  win(HX + HW / 2 - 0.06, F + 0.92, HZ + 0.1, PI / 2);
  // on the roof: a bundle of palm fronds drying and a water jar
  P(g, quad(0.8, 0.5), frondMat(), HX + 0.55, F + HH + 0.03, HZ - 0.2, { rx: -PI / 2, rz: 0.4 });
  P(g, sph(0.13, 8, 6), '#b5794e', HX + 0.7, F + HH + 0.12, HZ + 0.35, { s: [1, 1.2, 1] });
  // the workshop: a lean-to thatched with palm fronds against the house, on palm-trunk posts
  const SX0 = -2.65, SX1 = -1.33, SZ0 = -1.2, SZ1 = 0.1, Y0 = 1.38, Y1 = 1.66, sl = Math.atan2(Y1 - Y0, SX1 - SX0);
  for (const [x, h] of [[SX0, Y0], [SX1, Y1]]) for (const z of [SZ0, SZ1]) P(g, cyl(0.05, 0.065, h, 6), '#8a6a48', x, F + h / 2, z);
  for (const [x, h] of [[SX0, Y0], [SX1, Y1]]) P(g, cyl(0.045, 0.045, SZ1 - SZ0 + 0.3, 6), LOG, x, F + h + 0.02, (SZ0 + SZ1) / 2, { rx: PI / 2 });
  const RW = (SX1 - SX0) / Math.cos(sl) + 0.3, RD = SZ1 - SZ0 + 0.4, rcx = (SX0 + SX1) / 2, rcy = F + (Y0 + Y1) / 2 + 0.07, rcz = (SZ0 + SZ1) / 2;
  P(g, quad(RW, RD, 0, 1, 0, 1.2).rotateX(-PI / 2).rotateZ(sl), frondMat(), rcx, rcy, rcz);
  P(g, quad(RW, RD, 1, 0, 0.1, 1.1).rotateX(-PI / 2).rotateZ(sl), frondMat(), rcx, rcy + 0.035, rcz);
  // the workbench: a coil of drip pipe, a red toolbox, a tablet showing the plants' water; pipes, a barrel, a bucket
  const bx = -2.02, bz = -0.92;
  P(g, box(1.05, 0.05, 0.42), '#9a7a52', bx, F + 0.62, bz);
  for (const dx of [-0.46, 0.46]) for (const dz of [-0.16, 0.16]) P(g, box(0.05, 0.6, 0.05), '#7a5c3c', bx + dx, F + 0.3, bz + dz);
  P(g, box(0.95, 0.03, 0.34), '#8a6a46', bx, F + 0.16, bz);
  P(g, new THREE.TorusGeometry(0.12, 0.024, 3, 10), '#1f2124', bx - 0.3, F + 0.67, bz + 0.02, { rx: PI / 2 });
  P(g, new THREE.TorusGeometry(0.09, 0.022, 3, 10), '#1f2124', bx - 0.3, F + 0.71, bz + 0.02, { rx: PI / 2 });
  P(g, box(0.28, 0.13, 0.14), '#c8402a', bx + 0.08, F + 0.71, bz - 0.06);
  P(g, box(0.16, 0.03, 0.03), '#2b2b30', bx + 0.08, F + 0.79, bz - 0.06);
  P(g, box(0.22, 0.15, 0.02), '#2b2b30', bx + 0.36, F + 0.73, bz - 0.04, { rx: -0.35 });
  P(g, box(0.19, 0.12, 0.01), GL('#9fe08a', 0.8), bx + 0.36, F + 0.733, bz - 0.031, { rx: -0.35 });
  for (let i = 0; i < 3; i++) rod(g, v3(SX0 + 0.08 + i * 0.06, F, SZ1 - 0.12), v3(SX0 + 0.04 + i * 0.07, F + 1.15, SZ1 - 0.3), 0.022, '#eef0ee', 5);
  P(g, cyl(0.17, 0.17, 0.46, 10), '#2f6fb3', -2.3, F + 0.23, -0.15);
  P(g, cyl(0.175, 0.175, 0.03, 10), '#285f9a', -2.3, F + 0.4, -0.15);
  P(g, cyl(0.1, 0.08, 0.17, 8), '#e2752f', -1.75, F + 0.085, -0.25);
  // the field: soil beds, each row of young plants with a black drip line along it, fed from a header pipe
  const FX0 = 0.55, FX1 = 2.35, FZ0 = 0.42, FZ1 = 1.95, fxc = (FX0 + FX1) / 2;
  P(g, box(FX1 - FX0, 0.05, FZ1 - FZ0), SOIL, fxc, F + 0.025, (FZ0 + FZ1) / 2);
  const rows = [0.62, 1.0, 1.38, 1.76];
  rows.forEach((z, j) => {
    P(g, box(1.7, 0.04, 0.22), '#7a5b3d', fxc - 0.05, F + 0.06, z);
    P(g, box(1.66, 0.022, 0.022), '#1c1d1f', fxc - 0.03, F + 0.09, z + 0.07);
    for (let i = 0; i < 6; i++) {
      const x = 0.72 + i * 0.3 + (j % 2) * 0.08;
      if (j % 2) for (let k = 0; k < 2; k++) { const a = k * PI + i; P(g, cone(0.032, 0.17, 3), k ? '#6fbf4f' : '#5aa84a', x + Math.cos(a) * 0.035, F + 0.15, z + Math.sin(a) * 0.035, { rz: Math.cos(a) * 0.45, rx: -Math.sin(a) * 0.45 }); }
      else P(g, ico(0.085, 0), flat(i % 2 ? '#62b04e' : '#4f9a3e'), x, F + 0.12, z, { s: [1, 0.7, 1], ry: i });
    }
  });
  P(g, box(0.035, 0.035, FZ1 - FZ0 - 0.15), '#1c1d1f', FX1 - 0.07, F + 0.09, (FZ0 + FZ1) / 2);
  // the water tower: a steel frame, a tank of the career colour, a ladder; pipes from the pump up and down to the field
  const TX = 1.85, TZ = -1.45, TH = 1.75, STEEL = '#8f989f';
  for (const dx of [-0.28, 0.28]) for (const dz of [-0.28, 0.28]) P(g, box(0.05, TH, 0.05), STEEL, TX + dx, F + TH / 2, TZ + dz);
  for (const s of [-1, 1]) {
    rod(g, v3(TX - 0.28, F + 0.1, TZ + s * 0.28), v3(TX + 0.28, F + TH * 0.5, TZ + s * 0.28), 0.014, STEEL, 4);
    rod(g, v3(TX + s * 0.28, F + 0.1, TZ - 0.28), v3(TX + s * 0.28, F + TH * 0.5, TZ + 0.28), 0.014, STEEL, 4);
    rod(g, v3(TX - 0.28, F + TH * 0.5, TZ + s * 0.28), v3(TX + 0.28, F + TH - 0.05, TZ + s * 0.28), 0.014, STEEL, 4);
  }
  P(g, box(0.72, 0.05, 0.72), STEEL, TX, F + TH + 0.025, TZ);
  P(g, cyl(0.4, 0.4, 0.62, 14), c, TX, F + TH + 0.36, TZ);
  P(g, cyl(0.405, 0.405, 0.06, 14), '#f2f0e6', TX, F + TH + 0.45, TZ);
  P(g, cone(0.43, 0.16, 14), '#e8e6dc', TX, F + TH + 0.75, TZ);
  for (const s of [-1, 1]) P(g, box(0.025, TH + 0.3, 0.025), '#c3c8cd', TX + s * 0.11, F + (TH + 0.3) / 2, TZ + 0.42);
  for (let i = 1; i < 9; i++) P(g, box(0.22, 0.02, 0.02), '#c3c8cd', TX, F + i * 0.22, TZ + 0.42);
  // the well and its solar pump; the panel on a frame, wired to the pump
  const WX = 1.42, WZ = -0.3;
  P(g, cyl(0.22, 0.24, 0.2, 10), '#cfc6b4', WX, F + 0.1, WZ);
  P(g, cyl(0.2, 0.2, 0.03, 10), '#7f8a8e', WX, F + 0.21, WZ);
  P(g, box(0.2, 0.15, 0.15), '#2f6fb3', WX, F + 0.3, WZ);
  P(g, cyl(0.06, 0.06, 0.16, 8), '#2b5f9a', WX + 0.17, F + 0.3, WZ, { rz: PI / 2 });
  const fan = live(new THREE.Group()); fan.position.set(WX + 0.26, F + 0.3, WZ); g.add(fan);
  for (let i = 0; i < 3; i++) P(fan, box(0.012, 0.1, 0.03), '#e8e6dc', 0, 0, 0, { rx: i * PI / 3 });
  A.push(t => { fan.rotation.x = t * 9; });
  const PX = 2.48, PZ = -0.42;
  for (const dx of [-0.36, 0.36]) { P(g, box(0.05, 0.5, 0.05), STEEL, PX + dx, F + 0.25, PZ + 0.12); P(g, box(0.05, 0.85, 0.05), STEEL, PX + dx, F + 0.425, PZ - 0.14); }
  P(g, box(0.94, 0.035, 0.62), '#c3cbd3', PX, F + 0.68, PZ, { rx: 0.5 });
  P(g, quad(0.9, 0.58, 0, 1.5, 0, 1), pvMat(), PX, F + 0.68 + Math.cos(0.5) * 0.019, PZ + Math.sin(0.5) * 0.019, { rx: 0.5 - PI / 2, noShadow: true });
  P(g, box(0.16, 0.12, 0.06), '#e4e7e9', PX - 0.36, F + 0.4, PZ + 0.18);
  rod(g, v3(PX - 0.36, F + 0.36, PZ + 0.2), v3(WX + 0.1, F + 0.24, WZ + 0.06), 0.008, '#1c1d1f', 3);
  const PIPE = '#e9ecea';
  rod(g, v3(WX - 0.06, F + 0.32, WZ - 0.08), v3(TX - 0.3, F + 0.32, TZ + 0.34), 0.025, PIPE, 5);
  rod(g, v3(TX - 0.3, F + 0.32, TZ + 0.34), v3(TX - 0.3, F + TH + 0.72, TZ + 0.34), 0.025, PIPE, 5);
  rod(g, v3(TX - 0.3, F + TH + 0.72, TZ + 0.34), v3(TX - 0.12, F + TH + 0.72, TZ + 0.14), 0.025, PIPE, 5);
  rod(g, v3(TX + 0.1, F + TH, TZ + 0.1), v3(TX + 0.1, F + 0.07, TZ + 0.1), 0.025, '#1c1d1f', 5);
  rod(g, v3(TX + 0.1, F + 0.07, TZ + 0.1), v3(FX1 - 0.07, F + 0.07, FZ0 + 0.05), 0.022, '#1c1d1f', 5);
  P(g, new THREE.TorusGeometry(0.06, 0.012, 3, 8), '#d8322c', TX + 0.1, F + 0.5, TZ + 0.13);
  // date palms and olive trees round the farm; crates of dates by the door
  palm(g, -1.6, 1.45, 2.75, 0.07, 0.3, true);
  palm(g, 0.95, -2.3, 3.3, 0.07, 1.1, true);
  palm(g, -2.3, 0.75, 2.3, -0.06, 2.0);
  olive(g, -0.95, 2.35, 1.0, 3);
  olive(g, -2.35, 1.6, 0.85, 7);
  dateCrate(g, -0.72, F, -0.3, 0.2, 3); dateCrate(g, -0.68, F + 0.2, -0.32, -0.15, 5); dateCrate(g, -0.98, F, 0.05, 0.6, 9);
  dateCrate(g, 0.6, F, -0.32, -0.25, 11);
  // the farm gate over the path: palm-trunk posts, a frond thatch and the name
  P(g, box(0.75, 0.015, 3.6), '#d9c49c', 0, F + 0.008, 1.2);
  for (const s of [-1, 1]) P(g, cyl(0.065, 0.08, 1.95, 6), '#8a6a48', s * 0.8, F + 0.975, 2.75);
  P(g, cyl(0.055, 0.055, 1.9, 6), LOG, 0, F + 1.9, 2.75, { rz: PI / 2 });
  for (const s of [-1, 1]) P(g, quad(2.0, 0.34, 0, 1.2, 0.5, 0.9).rotateX(-PI / 2 + s * 0.55), frondMat(), 0, F + 1.96, 2.75 + s * 0.14);
  for (const s of [-1, 1]) rod(g, v3(s * 0.6, F + 1.86, 2.75), v3(s * 0.6, F + 1.74, 2.75), 0.008, '#3a2f2a', 3);
  P(g, box(1.5, 0.36, 0.05), '#6f4f32', 0, F + 1.56, 2.74);
  sign(g, LL('锡瓦绿洲农场', 'Siwa Oasis Farm'), 1.42, 0.29, 0, F + 1.56, 2.768, { bg: '#f4e7c8', fg: '#3f6b25', border: c });
  // the career's colour: a sprout floating over the field, slowly turning
  const sp = live(new THREE.Group()); sp.position.set(1.45, F + 2.3, 1.2); g.add(sp);
  const LEAF = GL(c, 0.55);
  P(sp, cyl(0.025, 0.035, 0.36, 6), LEAF, 0, -0.12, 0);
  for (const s of [-1, 1]) P(sp, sph(0.16, 8, 4), LEAF, s * 0.15, 0.1, 0, { s: [1, 0.3, 0.55], rz: s * 0.45 });
  P(sp, sph(0.08, 6, 4), LEAF, 0, 0.17, 0, { s: [0.6, 1.2, 0.5] });
  A.push(t => { sp.rotation.y = t * 0.7; sp.position.y = F + 2.3 + Math.sin(t * 1.5) * 0.08; });
  g.userData.solid = [[-0.7, HZ, 0.85], [0.35, HZ, 0.85], [-2.05, -0.6, 0.65], [TX, TZ, 0.45], [PX, PZ, 0.45], [WX, WZ, 0.25], [1.0, 1.2, 0.62], [1.9, 1.2, 0.62],
    [-1.6, 1.45, 0.15], [-2.3, 0.75, 0.15], [-0.95, 2.35, 0.2], [-2.35, 1.6, 0.18], [-0.8, 2.75, 0.1], [0.8, 2.75, 0.1], [-0.82, -0.15, 0.3]];
  g.userData.tall = [[HX, HZ, 1.3, F + HH + UH], [TX, TZ, 0.5, F + TH + 0.85], [0.95, -2.3, 0.6, F + 3.4], [-1.6, 1.45, 0.6, F + 2.9]];
  g.userData.door = [0, 3.3];
  if (own) ownAnims(g, A);
  return g;
}

// =====================================================================================================================
// 7. The Nile Animal Hospital: a friendly whitewashed clinic trimmed in the career colour, shutters at its windows, a
// big paw print on its parapet and a little dome on the roof; beside it an open-sided treatment shed where a donkey
// with a bandaged leg waits at the tethering rail by its water trough; a fenced paddock, a straw bale with a cat on it.
// =====================================================================================================================
// clinic windows: four panes in a white frame, lit after dark
const clinicWin = once(() => {
  const t = canvasTex(64, 64, (x, w, h) => {
    x.fillStyle = '#f8f5ee'; x.fillRect(0, 0, w, h);
    const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#9ccbe0'); gr.addColorStop(1, '#4f88a6');
    x.fillStyle = gr; x.fillRect(5, 5, w - 10, h - 10);
    x.fillStyle = '#f8f5ee'; x.fillRect(w / 2 - 2, 5, 4, h - 10); x.fillRect(5, h / 2 - 2, w - 10, 4);
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(9, 9, 6, 18); x.fillRect(w / 2 + 5, h / 2 + 5, 6, 18);
  });
  return nightWin(soft({ map: t, roughness: 0.35 }), 64, 64, [[5, 5, 25, 25], [34, 5, 25, 25], [5, 34, 25, 25], [34, 34, 25, 25]], 0.85, 17);
});
// a paw print of the career colour on white: one round pad and four toes
const PAW = new Map();
function pawMat(c) {
  if (!PAW.has(c)) {
    const t = canvasTex(128, 128, (x, w, h) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
      x.fillStyle = c;
      x.beginPath(); x.ellipse(64, 82, 25, 22, 0, 0, TAU); x.fill();
      for (const [px, py, a] of [[33, 55, -0.5], [52, 34, -0.15], [76, 34, 0.15], [95, 55, 0.5]]) { x.beginPath(); x.ellipse(px, py, 10.5, 13, a, 0, TAU); x.fill(); }
    });
    PAW.set(c, soft({ map: t, roughness: 0.6 }));
  }
  return PAW.get(c);
}
// a grey donkey (about 1.1 tall at the ears), its head up or down to graze; its tail swishes now and then
function donkey(g, x, z, ry, A, o = {}) {
  const d = new THREE.Group(); d.position.set(x, F, z); d.rotation.y = ry; d.scale.setScalar(o.s || 0.85); g.add(d);
  const grey = o.fur || '#8d8a86', pale = '#d8d2c8', dark = '#4a4440', by = 0.72;
  P(d, sph(1, 10, 7), grey, 0, by, 0, { s: [0.2, 0.21, 0.4] });
  P(d, sph(1, 7, 5), pale, 0, by - 0.1, 0.02, { s: [0.16, 0.12, 0.3] });
  for (const [lx, lz] of [[0.1, 0.25], [-0.1, 0.25], [0.1, -0.25], [-0.1, -0.25]]) {
    P(d, cyl(0.055, 0.035, 0.6, 5), grey, lx, 0.36, lz);
    P(d, cyl(0.04, 0.045, 0.07, 5), dark, lx, 0.035, lz);
  }
  if (o.bandage) { P(d, cyl(0.052, 0.05, 0.16, 6), '#ffffff', 0.1, 0.24, 0.25); P(d, cyl(0.054, 0.054, 0.03, 6), o.bandage, 0.1, 0.24, 0.25); }
  P(d, box(0.06, 0.08, 0.36), dark, 0, by + 0.21, 0.12, { rx: -0.15 });
  // the head on its neck, pivoting at the shoulders: up and alert, or down to the grass
  const head = new THREE.Group(); head.position.set(0, by + 0.12, 0.32); head.rotation.x = o.graze ? 0.6 : 0.05; d.add(head);
  rod(head, v3(0, -0.05, -0.05), v3(0, 0.18, 0.12), 0.09, grey, 7);
  P(head, sph(1, 7, 5), grey, 0, 0.22, 0.2, { s: [0.09, 0.1, 0.17], rx: 0.6 });
  P(head, sph(1, 6, 4), pale, 0, 0.14, 0.33, { s: [0.075, 0.07, 0.08] });
  for (const s of [-1, 1]) {
    P(head, cone(0.04, 0.24, 5), grey, s * 0.05, 0.4, 0.12, { rz: -s * 0.3, rx: -0.3 });
    P(head, sph(0.018, 5, 3), dark, s * 0.075, 0.26, 0.24);
  }
  if (o.halter) P(head, new THREE.TorusGeometry(0.085, 0.012, 3, 10), o.halter, 0, 0.17, 0.3, { rx: PI / 2 + 0.6, s: [1, 1.15, 1] });
  const tail = live(new THREE.Group()); tail.position.set(0, by + 0.05, -0.38); d.add(tail);
  P(tail, cone(0.03, 0.3, 4), dark, 0, -0.12, -0.03, { rx: PI - 0.2 });
  const ph = x * 3;
  A.push(t => { tail.rotation.z = 0.35 * Math.sin(t * 2.4 + ph) * (Math.sin(t * 0.5 + ph) > 0.3 ? 1 : 0.2); });
  return d;
}
// a sitting cat, spotted like an Egyptian Mau; its tail sways
function cat(g, x, y, z, ry, A) {
  const k = new THREE.Group(); k.position.set(x, y, z); k.rotation.y = ry; g.add(k);
  const FUR = '#d8cba8', SPOT = '#7a6a55';
  P(k, sph(1, 8, 6), FUR, 0, 0.13, 0, { s: [0.095, 0.13, 0.11] });
  P(k, sph(0.08, 8, 6), FUR, 0, 0.3, 0.03, { s: [1, 0.92, 0.95] });
  for (const s of [-1, 1]) {
    P(k, cone(0.032, 0.07, 4), FUR, s * 0.045, 0.375, 0.025, { rz: -s * 0.25 });
    P(k, sph(0.013, 4, 3), '#4f8a3a', s * 0.028, 0.31, 0.098);
    P(k, sph(0.03, 6, 4), FUR, s * 0.045, 0.03, 0.08, { s: [1, 0.6, 1.4] });
  }
  P(k, sph(0.012, 4, 3), '#e08a8a', 0, 0.287, 0.108);
  for (const [sx, sy, sz] of [[0.07, 0.15, 0.04], [-0.075, 0.12, 0.0], [0.05, 0.09, -0.07], [-0.04, 0.2, -0.05]]) P(k, sph(0.016, 4, 3), SPOT, sx, sy, sz);
  const tail = live(new THREE.Group()); tail.position.set(0, 0.04, -0.09); k.add(tail);
  rod(tail, v3(0, 0, 0), v3(0.1, 0.0, -0.08), 0.018, FUR, 4);
  rod(tail, v3(0.1, 0, -0.08), v3(0.18, 0.08, -0.02), 0.016, FUR, 4);
  A.push(t => { tail.rotation.y = Math.sin(t * 1.6) * 0.45; });
  return k;
}
export function animalHospital(c = '#d4607a', A) {
  const own = !A; A = A || [];
  const g = g0(); dais(g);
  const W = 2.8, D = 1.7, Z0 = -2.0, Z1 = Z0 + D, ZC = (Z0 + Z1) / 2, H = 2.4, WHITE = '#f8f5ee', SHADE = '#e6dfd0', WOOD = '#8a6440';
  // the walk to the door; grass round the paddock and the palm
  P(g, box(1.0, 0.02, 3.28), '#ece2cc', 0, F + 0.01, Z1 + 1.64);
  P(g, cyl(0.85, 0.85, 0.02, 14), '#9cc46a', -1.75, F + 0.01, 1.2);
  // the clinic: whitewashed walls, the career colour along the foot and round the top, a white cornice
  P(g, box(W, H, D), WHITE, 0, F + H / 2, ZC);
  P(g, box(W + 0.04, 0.22, D + 0.04), c, 0, F + 0.11, ZC);
  P(g, box(W + 0.06, 0.08, D + 0.06), c, 0, F + H - 0.04, ZC);
  P(g, box(W + 0.14, 0.12, D + 0.14), WHITE, 0, F + H + 0.06, ZC);
  P(g, box(W - 0.06, 0.03, D - 0.06), SHADE, 0, F + H + 0.125, ZC);
  // the door: two leaves of the career colour with little windows, a glass fanlight, a scalloped canopy, a lamp
  P(g, box(0.76, 1.38, 0.05), c, 0, F + 0.69, Z1 + 0.01);
  P(g, box(0.02, 1.38, 0.06), '#b84a63', 0, F + 0.69, Z1 + 0.012);
  for (const s of [-1, 1]) {
    P(g, box(0.22, 0.3, 0.02), '#cfe8f2', s * 0.19, F + 1.02, Z1 + 0.04);
    P(g, box(0.06, 1.66, 0.07), WHITE, s * 0.41, F + 0.83, Z1 + 0.02);
    P(g, box(0.02, 0.18, 0.03), '#d9b25a', s * 0.06, F + 0.68, Z1 + 0.045);
  }
  P(g, box(0.76, 0.24, 0.03), doorGlow(), 0, F + 1.52, Z1 + 0.01);
  P(g, box(0.88, 0.06, 0.07), WHITE, 0, F + 1.67, Z1 + 0.02);
  P(g, box(0.76, 0.04, 0.06), WHITE, 0, F + 1.4, Z1 + 0.02);
  P(g, box(1.3, 0.05, 0.55), WHITE, 0, F + 1.78, Z1 + 0.275);
  for (let i = 0; i < 7; i++) P(g, sph(0.1, 8, 4, ), i % 2 ? WHITE : c, -0.6 + i * 0.2, F + 1.75, Z1 + 0.55, { s: [1, 0.55, 0.25] });
  for (const s of [-1, 1]) rod(g, v3(s * 0.55, F + 1.45, Z1 + 0.01), v3(s * 0.55, F + 1.76, Z1 + 0.45), 0.018, WHITE, 4);
  P(g, box(0.14, 0.05, 0.14), GL('#fff1c4', 1.0), 0, F + 1.73, Z1 + 0.3);
  P(g, box(1.1, 0.06, 0.32), SHADE, 0, F + 0.03, Z1 + 0.16);
  // windows with shutters of the career colour, front and sides
  const win = (x, z, ry) => {
    const sx = Math.cos(ry), sz = -Math.sin(ry), nx = Math.sin(ry), nz = Math.cos(ry);
    P(g, box(0.54, 0.74, 0.03), WHITE, x + nx * 0.005, F + 1.0, z + nz * 0.005, { ry });
    P(g, quad(0.44, 0.64), clinicWin(), x + nx * 0.022, F + 1.0, z + nz * 0.022, { ry });
    P(g, box(0.6, 0.05, 0.1), WHITE, x + nx * 0.04, F + 0.64, z + nz * 0.04, { ry });
    for (const s of [-1, 1]) P(g, box(0.17, 0.64, 0.03), c, x + sx * s * 0.355 + nx * 0.02, F + 1.0, z + sz * s * 0.355 + nz * 0.02, { ry });
  };
  win(-0.9, Z1, 0); win(0.9, Z1, 0); win(-W / 2, ZC, -PI / 2);
  sign(g, LL('尼罗河动物医院', 'Nile Animal Hospital'), 2.2, 0.28, 0, F + 2.04, Z1 + 0.006, { bg: '#ffffff', fg: '#8a2f47', border: c });
  // the big paw print on the parapet, and a little white dome on the roof
  P(g, box(0.56, 0.14, 0.2), WHITE, 0, F + H + 0.19, Z1 - 0.12);
  P(g, cyl(0.46, 0.46, 0.08, 22), c, 0, F + H + 0.72, Z1 - 0.12, { rx: PI / 2 });
  P(g, disc(0.39, 22), pawMat(c), 0, F + H + 0.72, Z1 - 0.075);
  P(g, cyl(0.42, 0.44, 0.16, 12), WHITE, -0.7, F + H + 0.2, ZC - 0.25);
  P(g, new THREE.SphereGeometry(0.42, 12, 5, 0, TAU, 0, PI / 2), WHITE, -0.7, F + H + 0.28, ZC - 0.25);
  P(g, sph(0.06, 8, 6), c, -0.7, F + H + 0.74, ZC - 0.25);
  P(g, box(0.36, 0.26, 0.5), '#dfe3e5', 0.75, F + H + 0.26, ZC - 0.3);
  // the treatment shed: open on three sides, a low back wall, a gable roof, a horseshoe over the front
  const SX0 = 1.55, SX1 = 2.62, SZ0 = -1.55, SZ1 = 0.3, SH = 1.55, sxc = (SX0 + SX1) / 2, szc = (SZ0 + SZ1) / 2;
  P(g, box(SX1 - SX0 + 0.12, 0.03, SZ1 - SZ0 + 0.12), '#d9c9a5', sxc, F + 0.015, szc);
  P(g, box(SX1 - SX0 - 0.1, 0.025, SZ1 - SZ0 - 0.2), '#e3c56b', sxc, F + 0.035, szc - 0.05);
  for (const x of [SX0, SX1]) for (const z of [SZ0, szc, SZ1]) P(g, box(0.07, SH, 0.07), '#f0ebe0', x, F + SH / 2, z);
  P(g, box(SX1 - SX0, 0.8, 0.05), '#e9e2d3', sxc, F + 0.4, SZ0);
  for (const x of [SX0, SX1]) P(g, box(0.05, 0.07, SZ1 - SZ0), WOOD, x, F + SH - 0.03, szc);
  const half = (SX1 - SX0) / 2 + 0.12, ra = 0.48, rl = half / Math.cos(ra), rise = half * Math.tan(ra), RL = SZ1 - SZ0 + 0.3;
  for (const s of [-1, 1]) {
    P(g, box(rl, 0.045, RL), '#c96f55', sxc + s * half / 2, F + SH + rise / 2, szc, { rz: -s * ra });
    P(g, box(rl, 0.06, 0.03), c, sxc + s * half / 2, F + SH + rise / 2 - 0.01, szc + RL / 2, { rz: -s * ra });
  }
  const gab = new THREE.Shape([V2(-half + 0.12, 0), V2(half - 0.12, 0), V2(0, rise - 0.12 * Math.tan(ra))]);
  for (const z of [SZ0, SZ1]) P(g, new THREE.ShapeGeometry(gab), mat('#f0ebe0', { side: THREE.DoubleSide }), sxc, F + SH, z);
  P(g, new THREE.TorusGeometry(0.09, 0.022, 3, 10, PI * 1.4), '#8f989f', sxc, F + SH + 0.15, SZ1 + 0.02, { rz: -PI * 0.2 });
  // the tethering rail across the front, the trough down the side, a hay bale and the first-aid box on the back wall
  P(g, cyl(0.025, 0.025, SX1 - SX0, 6), WOOD, sxc, F + 0.82, SZ1, { rz: PI / 2 });
  for (const dx of [-0.25, 0.25]) P(g, new THREE.TorusGeometry(0.04, 0.008, 3, 8), '#8f989f', sxc + dx, F + 0.78, SZ1 + 0.02);
  P(g, box(0.26, 0.26, 0.75), '#b8b0a2', SX1 - 0.17, F + 0.13, -0.85);
  P(g, box(0.2, 0.02, 0.68), mat('#5aa6c4', { roughness: 0.15, metalness: 0.2 }), SX1 - 0.17, F + 0.255, -0.85);
  P(g, box(0.45, 0.28, 0.3), '#e3c467', SX0 + 0.3, F + 0.14, SZ0 + 0.22);
  for (const dx of [-0.1, 0.1]) P(g, box(0.02, 0.29, 0.31), '#b0903a', SX0 + 0.3 + dx, F + 0.14, SZ0 + 0.22);
  P(g, box(0.3, 0.26, 0.1), '#ffffff', sxc + 0.2, F + 1.05, SZ0 + 0.04);
  P(g, box(0.06, 0.18, 0.02), c, sxc + 0.2, F + 1.05, SZ0 + 0.1); P(g, box(0.18, 0.06, 0.02), c, sxc + 0.2, F + 1.05, SZ0 + 0.1);
  rod(g, v3(sxc, F + SH, -0.6), v3(sxc, F + SH - 0.25, -0.6), 0.006, '#2e2a27', 3);
  P(g, sph(0.05, 6, 4), GL('#fff1c4', 1.0), sxc, F + SH - 0.28, -0.6);
  // the patient: a donkey with a bandaged leg, tied at the rail; a lead rope from its halter
  donkey(g, sxc - 0.05, -0.62, 0, A, { bandage: c, halter: c });
  rod(g, v3(sxc - 0.05, F + 0.86, 0.06), v3(sxc - 0.05, F + 0.82, SZ1), 0.01, '#c9a978', 3);
  // the paddock: grass in a post-and-rail fence, a young donkey getting better, munching at the hay rack
  const PX0 = 0.85, PX1 = 2.35, PZ0 = 0.72, PZ1 = 1.85, pxc = (PX0 + PX1) / 2, pzc = (PZ0 + PZ1) / 2;
  P(g, box(PX1 - PX0, 0.02, PZ1 - PZ0), '#93bf5e', pxc, F + 0.01, pzc);
  for (const x of [PX0, (PX0 + PX1) / 2, PX1]) for (const z of [PZ0, PZ1]) P(g, box(0.07, 0.62, 0.07), WOOD, x, F + 0.31, z);
  for (const x of [PX0, PX1]) P(g, box(0.07, 0.62, 0.07), WOOD, x, F + 0.31, pzc);
  for (const y of [0.3, 0.52]) {
    for (const z of [PZ0, PZ1]) P(g, box(PX1 - PX0, 0.05, 0.03), '#a07650', pxc, F + y, z);
    for (const x of [PX0, PX1]) P(g, box(0.03, 0.05, PZ1 - PZ0), '#a07650', x, F + y, pzc);
  }
  donkey(g, 1.38, 1.3, PI / 2, A, { graze: true, s: 0.68, fur: '#9a958e' });
  P(g, box(0.24, 0.16, 0.44), WOOD, 2.05, F + 0.34, 1.32);
  P(g, box(0.2, 0.06, 0.4), '#e3c467', 2.05, F + 0.44, 1.32);
  for (const dz of [-0.17, 0.17]) P(g, box(0.04, 0.26, 0.04), WOOD, 2.05, F + 0.13, 1.32 + dz);
  P(g, cyl(0.16, 0.14, 0.12, 10), '#8f989f', PX1 - 0.25, F + 0.06, PZ0 + 0.2);
  P(g, cyl(0.14, 0.14, 0.02, 10), '#5aa6c4', PX1 - 0.25, F + 0.115, PZ0 + 0.2);
  // a straw bale by the clinic with the clinic cat on it; a palm on the grass; a water bowl by the door
  P(g, box(0.62, 0.34, 0.4), '#e3c467', -1.3, F + 0.17, 0.42, { ry: 0.2 });
  for (const dx of [-0.15, 0.15]) P(g, box(0.02, 0.35, 0.41), '#b0903a', -1.3 + dx * Math.cos(0.2), F + 0.17, 0.42 - dx * Math.sin(0.2), { ry: 0.2 });
  cat(g, -1.25, F + 0.34, 0.45, 0.5, A);
  palm(g, -2.0, 1.15, 2.6, -0.06, 0.4);
  P(g, cyl(0.1, 0.08, 0.05, 10), c, 0.68, F + 0.025, -0.05);
  P(g, cyl(0.08, 0.08, 0.01, 10), '#5aa6c4', 0.68, F + 0.052, -0.05);
  // the career's colour: a heart floating over the paddock
  const hs = new THREE.Shape();
  hs.moveTo(0, -0.2); hs.bezierCurveTo(-0.06, -0.13, -0.22, -0.04, -0.22, 0.07); hs.bezierCurveTo(-0.22, 0.18, -0.08, 0.22, 0, 0.12);
  hs.bezierCurveTo(0.08, 0.22, 0.22, 0.18, 0.22, 0.07); hs.bezierCurveTo(0.22, -0.04, 0.06, -0.13, 0, -0.2);
  const hgeo = new THREE.ExtrudeGeometry(hs, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1, curveSegments: 5 }).translate(0, 0, -0.035);
  const HTX = 2.05, HTY = F + 2.5, ht = live(new THREE.Group()); ht.position.set(HTX, HTY, pzc); g.add(ht);
  P(ht, hgeo, GL(c, 0.6), 0, 0, 0);
  for (const s of [-1, 1]) { P(ht, box(0.04, 0.13, 0.02), '#ffffff', 0, 0.02, s * 0.068); P(ht, box(0.13, 0.04, 0.02), '#ffffff', 0, 0.02, s * 0.068); }
  A.push(t => { ht.rotation.y = t * 0.9; ht.position.y = HTY + Math.sin(t * 1.6) * 0.08; });
  g.userData.solid = [[-0.7, ZC, 0.95], [0.7, ZC, 0.95], [2.08, -0.62, 0.75], [1.6, 1.28, 0.72], [-1.3, 0.42, 0.38], [-2.0, 1.15, 0.15]];
  g.userData.tall = [[0, ZC, 1.6, F + H + 1.2], [sxc, szc, 0.95, F + SH + rise + 0.1]];
  g.userData.door = [0, 3.3];
  if (own) ownAnims(g, A);
  return g;
}

// =====================================================================================================================
// 8. The Red Sea Marine Station: a white-and-turquoise seaside lab, streamlined like a ship, with a rounded end, big
// round portholes and a deck on top; a glowing seawater tank full of fish beside the door, a rack of dive cylinders, a
// research boat on its trailer and a weather station turning in the sea breeze. The beach and the sea lie behind (−z).
// =====================================================================================================================
// porthole glass: four looks in a 2 × 2 picture, so neighbouring portholes light up differently after dark
const portMat = once(() => {
  const rects = [];
  const t = canvasTex(128, 128, (x, w, h) => {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const cx = i * 64 + 32, cy = j * 64 + 32, gr = x.createRadialGradient(cx - 10, cy - 12, 4, cx, cy, 34);
      gr.addColorStop(0, (i + j) % 2 ? '#a9d8e8' : '#9ccfe2'); gr.addColorStop(1, (i + j) % 2 ? '#2e6a86' : '#245a76');
      x.fillStyle = gr; x.fillRect(i * 64, j * 64, 64, 64);
      x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, 20, PI * 1.05, PI * 1.45); x.stroke();
      rects.push([i * 64, j * 64, 64, 64]);
    }
  });
  return nightWin(soft({ map: t, roughness: 0.2, metalness: 0.2 }), 128, 128, rects, 0.9, 23);
});
const tankGlass = once(() => soft({ color: '#d8f3fa', transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, depthWrite: false }));
export function marineStation(c = '#1f8fb0', A) {
  const own = !A; A = A || [];
  const g = g0(); dais(g, '#ecdfc0', '#dfcfaa');
  const WHITE = '#f6f8f7', X0 = -1.3, X1 = 1.6, Z0 = -2.0, Z1 = -0.3, ZC = (Z0 + Z1) / 2, D = Z1 - Z0, R = D / 2, H1 = 1.75, H2 = 0.85;
  const xc = (X0 + X1) / 2, CHROME = '#c3cbd0';
  // a boardwalk from the beach-side dais edge to the door
  P(g, box(1.0, 0.04, 3.25), '#c49a6a', 0, F + 0.02, Z1 + 1.625);
  for (let i = 1; i < 13; i++) P(g, box(1.0, 0.042, 0.018), '#a37a4f', 0, F + 0.021, Z1 + i * 0.25);
  // the ground floor: a long white block rounded at its left end, turquoise along its foot and its top
  P(g, box(X1 - X0, H1, D), WHITE, xc, F + H1 / 2, ZC);
  P(g, cyl(R, R, H1, 20), WHITE, X0, F + H1 / 2, ZC);
  P(g, box(X1 - X0 + 0.04, 0.2, D + 0.04), c, xc, F + 0.1, ZC);
  P(g, cyl(R + 0.02, R + 0.02, 0.2, 20), c, X0, F + 0.1, ZC);
  P(g, box(X1 - X0 + 0.1, 0.1, D + 0.1), c, xc, F + H1 + 0.05, ZC);
  P(g, cyl(R + 0.05, R + 0.05, 0.1, 20), c, X0, F + H1 + 0.05, ZC);
  P(g, box(X1 - X0, 0.02, D - 0.04), '#d9dfe1', xc, F + H1 + 0.105, ZC);
  P(g, cyl(R - 0.02, R - 0.02, 0.02, 20), '#d9dfe1', X0, F + H1 + 0.105, ZC);
  // speed stripes round the rounded end
  for (const y of [0.42, 0.52]) P(g, ocyl(R + 0.006, R + 0.006, 0.04, 20, PI, PI), c, X0, F + y, ZC);
  for (const y of [0.42, 0.52]) P(g, box(0.5, 0.04, 0.01), c, X0 + 0.25, F + y, Z1 + 0.005);
  // portholes: round glass in thick turquoise rims
  const port = (x, y, z, ry, r, k) => {
    const nx = Math.sin(ry), nz = Math.cos(ry);
    P(g, cyl(r + 0.055, r + 0.055, 0.05, 12), c, x + nx * 0.015, y, z + nz * 0.015, { rx: PI / 2, ry, order: 'YXZ' });
    P(g, disc(r, 12, (k % 2) / 2, (k % 2) / 2 + 0.5, Math.floor(k / 2 % 2) / 2, Math.floor(k / 2 % 2) / 2 + 0.5), portMat(), x + nx * 0.042, y, z + nz * 0.042, { ry });
  };
  port(-0.7, F + 0.95, Z1, 0, 0.2, 0); port(-1.21, F + 0.95, Z1, 0, 0.2, 1);
  for (const [a, k] of [[-0.8, 2], [-1.75, 3]]) port(X0 + Math.sin(a) * R, F + 0.95, ZC + Math.cos(a) * R, a, 0.22, k);
  for (const [z, k] of [[-0.8, 1], [-1.5, 3]]) port(X1, F + 0.95, z, PI / 2, 0.2, k);
  for (let i = 0; i < 3; i++) port(-0.6 + i * 0.95, F + 0.95, Z0, PI, 0.22, i);
  // the door: two turquoise leaves with portholes, a lamp over it, the name above
  P(g, box(0.8, 1.36, 0.05), c, 0, F + 0.68, Z1 + 0.01);
  P(g, box(0.02, 1.36, 0.06), '#176f8a', 0, F + 0.68, Z1 + 0.012);
  for (const s of [-1, 1]) {
    P(g, box(0.06, 1.42, 0.07), WHITE, s * 0.43, F + 0.71, Z1 + 0.02);
    P(g, cyl(0.12, 0.12, 0.03, 12), WHITE, s * 0.2, F + 0.98, Z1 + 0.04, { rx: PI / 2 });
    P(g, disc(0.09, 12, 0, 0.5, 0, 0.5), doorGlow(), s * 0.2, F + 0.98, Z1 + 0.056);
    P(g, box(0.02, 0.2, 0.03), CHROME, s * 0.06, F + 0.66, Z1 + 0.045);
  }
  P(g, box(0.92, 0.06, 0.08), WHITE, 0, F + 1.39, Z1 + 0.02);
  P(g, box(1.2, 0.05, 0.3), '#d9dfe1', 0, F + 0.025, Z1 + 0.15);
  sign(g, LL('红海海洋研究站', 'Red Sea Marine Station'), 2.2, 0.26, 0.05, F + 1.56, Z1 + 0.006, { bg: '#ffffff', fg: '#13607a', border: c });
  // the seawater tank beside the door: glowing water, sand and corals, fish and bubbles, behind glass in a turquoise frame
  const QX = 1.0, QY = F + 0.72, QW = 0.86, QH = 0.78;
  P(g, box(QW + 0.18, 0.09, 0.22), c, QX, QY + QH / 2 + 0.045, Z1 + 0.11);
  P(g, box(QW + 0.18, 0.12, 0.24), c, QX, QY - QH / 2 - 0.06, Z1 + 0.12);
  for (const s of [-1, 1]) P(g, box(0.09, QH + 0.21, 0.22), c, QX + s * (QW / 2 + 0.045), QY, Z1 + 0.11);
  P(g, box(QW, QH, 0.02), GL('#3fb8d8', 0.75), QX, QY, Z1 + 0.01);
  P(g, box(QW, 0.08, 0.2), '#ead9a6', QX, QY - QH / 2 + 0.04, Z1 + 0.1);
  P(g, cone(0.05, 0.2, 5), '#f2789a', QX - 0.28, QY - QH / 2 + 0.16, Z1 + 0.07);
  P(g, cone(0.035, 0.14, 5), '#f2789a', QX - 0.22, QY - QH / 2 + 0.13, Z1 + 0.1, { rz: -0.3 });
  P(g, ico(0.06, 0), flat('#f29a3a'), QX + 0.25, QY - QH / 2 + 0.11, Z1 + 0.08, { s: [1, 0.7, 1] });
  P(g, ico(0.045, 0), flat('#9b6fe0'), QX + 0.08, QY - QH / 2 + 0.1, Z1 + 0.12, { s: [1, 0.8, 1] });
  for (const [dx, h] of [[-0.06, 0.3], [0.32, 0.36], [0.36, 0.24]]) P(g, box(0.025, h, 0.012), '#3f9a5a', QX + dx, QY - QH / 2 + 0.08 + h / 2, Z1 + 0.05, { rz: dx * 0.3 });
  fishTank(g, QX, QY + 0.06, Z1 + 0.08, QW / 2 - 0.08, QH / 2 - 0.14, 4, A);
  P(g, new THREE.PlaneGeometry(QW, QH), tankGlass(), QX, QY, Z1 + 0.2, { noShadow: true });
  // the upper deck: a smaller white block, rounded the same way, with portholes, behind a railing round the roof
  const UX0 = -1.0, UX1 = 1.0, UZ0 = -1.7, UZ1 = -0.6, UZC = (UZ0 + UZ1) / 2, UR = (UZ1 - UZ0) / 2, UY = F + H1 + 0.1;
  P(g, box(UX1 - UX0, H2, UZ1 - UZ0), WHITE, (UX0 + UX1) / 2, UY + H2 / 2, UZC);
  P(g, cyl(UR, UR, H2, 16), WHITE, UX0, UY + H2 / 2, UZC);
  P(g, box(UX1 - UX0 + 0.1, 0.08, UZ1 - UZ0 + 0.1), c, (UX0 + UX1) / 2, UY + H2 + 0.04, UZC);
  P(g, cyl(UR + 0.05, UR + 0.05, 0.08, 16), c, UX0, UY + H2 + 0.04, UZC);
  for (let i = 0; i < 4; i++) port(-0.65 + i * 0.47, UY + 0.45, UZ1, 0, 0.15, i + 1);
  port(UX0 + Math.sin(-1.2) * UR, UY + 0.45, UZC + Math.cos(-1.2) * UR, -1.2, 0.15, 2);
  P(g, box(0.5, 0.7, 0.04), c, UX1 - 0.02, UY + 0.35, UZC, { ry: PI / 2 });
  const RH = 0.38;
  for (const y of [RH, RH * 0.5]) {
    P(g, box(X1 - X0 - 0.08, 0.03, 0.03), WHITE, xc, UY + y, Z1 - 0.06);
    P(g, box(0.03, 0.03, D - 0.12), WHITE, X1 - 0.06, UY + y, ZC);
    P(g, ocyl(R - 0.06, R - 0.06, 0.03, 16, PI, PI), WHITE, X0, UY + y, ZC);
  }
  for (let i = 0; i < 7; i++) P(g, box(0.03, RH, 0.03), WHITE, X0 + 0.05 + i * (X1 - X0 - 0.1) / 6, UY + RH / 2, Z1 - 0.06);
  for (const a of [-0.8, -1.57, -2.35]) P(g, box(0.03, RH, 0.03), WHITE, X0 + Math.sin(a) * (R - 0.06), UY + RH / 2, ZC + Math.cos(a) * (R - 0.06));
  lifeRing(g, -1.6, UY + 0.24, Z1 - 0.02, 0.3);
  // the weather station on the top deck: a mast with a cup anemometer and a wind vane, a dish and an aerial
  const MX = 0.5, MZ = UZC, MY = UY + H2 + 0.08, MH = 0.95;
  P(g, cyl(0.03, 0.04, MH, 6), CHROME, MX, MY + MH / 2, MZ);
  P(g, box(0.15, 0.18, 0.1), '#eceff1', MX, MY + 0.45, MZ + 0.06);
  P(g, box(0.04, 0.04, 0.01), GL('#4be07a', 0.9), MX + 0.03, MY + 0.49, MZ + 0.115);
  P(g, box(0.86, 0.03, 0.03), CHROME, MX, MY + MH - 0.04, MZ);
  P(g, sph(0.04, 6, 4), GL('#ff4a3a', 1.0), MX, MY + MH + 0.03, MZ);
  P(g, box(0.025, 0.14, 0.025), CHROME, MX - 0.4, MY + MH + 0.03, MZ);
  const anem = live(new THREE.Group()); anem.position.set(MX - 0.4, MY + MH + 0.1, MZ); g.add(anem);
  P(anem, cyl(0.025, 0.025, 0.1, 6), '#e9ecee', 0, 0, 0);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU, cx = Math.cos(a) * 0.2, cz = Math.sin(a) * 0.2;
    P(anem, box(0.2, 0.014, 0.014), '#e9ecee', cx / 2, 0.04, cz / 2, { ry: -a });
    P(anem, new THREE.SphereGeometry(0.06, 6, 3, 0, TAU, 0, PI / 2), c, cx, 0.04, cz, { rx: PI / 2, ry: -a, order: 'YXZ' });
  }
  const vane = live(new THREE.Group()); vane.position.set(MX + 0.4, MY + MH + 0.02, MZ); g.add(vane);
  P(vane, cyl(0.012, 0.012, 0.08, 4), '#e9ecee', 0, -0.03, 0);
  P(vane, box(0.42, 0.015, 0.015), '#e9ecee', 0, 0.01, 0);
  P(vane, box(0.01, 0.12, 0.14), c, -0.2, 0.03, 0);
  P(vane, cone(0.035, 0.09, 4), c, 0.23, 0.01, 0, { rz: -PI / 2 });
  A.push(t => { anem.rotation.y = t * 5; vane.rotation.y = Math.sin(t * 0.6) * 0.6 + Math.sin(t * 1.7) * 0.15; });
  P(g, cyl(0.025, 0.025, 0.2, 5), CHROME, -0.45, MY + 0.1, MZ - 0.1);
  P(g, new THREE.SphereGeometry(0.2, 10, 4, 0, TAU, 0, PI / 2.6), WHITE, -0.45, MY + 0.32, MZ - 0.1, { rx: -0.9, s: [1, 0.45, 1] });
  rod(g, v3(0.0, MY, MZ - 0.3), v3(0.0, MY + 0.8, MZ - 0.3), 0.008, CHROME, 3);
  // the career's colour: a fish swimming round the weather mast
  const fsh = live(new THREE.Group()); fsh.position.set(MX, MY + 0.55, MZ); g.add(fsh);
  const fb = new THREE.Group(); fb.position.set(0.72, 0, 0); fsh.add(fb);
  const FM = GL(c, 0.55);
  P(fb, sph(1, 10, 6), FM, 0, 0, 0, { s: [0.07, 0.14, 0.24] });
  P(fb, cone(0.12, 0.16, 3), FM, 0, 0, -0.28, { rx: PI / 2, s: [0.25, 1, 1] });
  P(fb, cone(0.06, 0.12, 3), FM, 0, 0.14, -0.02, { s: [0.2, 1, 1.2] });
  for (const s of [-1, 1]) P(fb, sph(0.024, 5, 3), '#1d2a33', s * 0.058, 0.035, 0.145);
  A.push(t => { fsh.rotation.y = -t * 0.55; fsh.position.y = MY + 0.55 + Math.sin(t * 1.3) * 0.08; });
  // the dive store: a rack of cylinders, a pair of fins and a mask
  const KX = -1.65, KZ = 0.42;
  P(g, box(1.3, 0.05, 0.36), '#b9a27e', KX, F + 0.025, KZ);
  for (const s of [-1, 1]) P(g, box(0.05, 0.75, 0.05), '#9aa3ab', KX + s * 0.62, F + 0.375, KZ - 0.13);
  for (const y of [0.35, 0.62]) P(g, box(1.28, 0.04, 0.04), '#9aa3ab', KX, F + y, KZ - 0.13);
  const TANKS = ['#f2c230', '#f2c230', c, '#f2c230', '#e8463a', '#f2c230'];
  TANKS.forEach((col, i) => {
    const x = KX - 0.5 + i * 0.2;
    P(g, ocyl(0.075, 0.075, 0.52, 8), col, x, F + 0.31, KZ);
    P(g, ocyl(0.035, 0.075, 0.08, 8), col, x, F + 0.61, KZ);
    P(g, box(0.05, 0.06, 0.05), CHROME, x, F + 0.67, KZ);
    P(g, box(0.035, 0.035, 0.06), '#2b2b30', x, F + 0.67, KZ + 0.05);
  });
  for (const s of [-1, 1]) P(g, box(0.15, 0.02, 0.42), c, KX + 0.45 + s * 0.09, F + 0.32, KZ + 0.25, { rx: -1.15, ry: s * 0.08 });
  P(g, box(0.2, 0.08, 0.04), '#2b2b30', KX - 0.2, F + 0.66, KZ - 0.11);
  P(g, box(0.17, 0.06, 0.02), '#9fd6e8', KX - 0.2, F + 0.66, KZ - 0.09);
  // the research boat on its trailer: white hull, a stripe of the career colour, a console under a T-top, an outboard
  trailerBoat(g, 2.25, 0.35, 0, {
    L: 1.8, B: 0.32, hull: WHITE, foot: '#20617a', strip: c, deck: '#dfe4e6',
    top: (b, y, HL) => {
      P(b, box(0.3, 0.34, 0.3), WHITE, 0, y + 0.17, 0.05);
      P(b, box(0.3, 0.14, 0.02), '#2c3d4a', 0, y + 0.4, 0.17, { rx: -0.4 });
      P(b, box(0.22, 0.2, 0.16), '#e4e8ea', 0, y + 0.1, -0.3);
      for (const dx of [-0.17, 0.17]) for (const dz of [-0.12, 0.2]) P(b, cyl(0.012, 0.012, 0.74, 4), CHROME, dx, y + 0.37, dz);
      P(b, box(0.48, 0.04, 0.5), c, 0, y + 0.76, 0.04);
      P(b, cyl(0.01, 0.01, 0.32, 4), CHROME, 0.15, y + 0.94, -0.12);
      P(b, box(0.18, 0.12, 0.01), '#d8322c', 0.24, y + 1.03, -0.12);
      P(b, box(0.2, 0.025, 0.012), '#ffffff', 0.24, y + 1.03, -0.12, { rz: -0.55 });
      P(b, box(0.16, 0.2, 0.14), '#33383d', 0, y + 0.02, -HL - 0.06);
      P(b, box(0.17, 0.1, 0.18), '#f6f8f7', 0, y + 0.16, -HL - 0.07);
      P(b, box(0.05, 0.34, 0.06), '#33383d', 0, y - 0.18, -HL - 0.08);
      for (const s of [-1, 1]) rod(b, v3(s * 0.25, y, -HL + 0.15), v3(0, y + 0.55, -HL + 0.02), 0.014, c, 4);
      P(b, sph(0.1, 7, 5), '#f2c230', 0.12, y + 0.08, HL - 0.3);
    },
  });
  // shells and a starfish on the sand by the boardwalk
  P(g, cone(0.09, 0.03, 5), '#f08a5a', 0.75, F + 0.015, 2.5, { s: [1, 1, 1], ry: 0.3 });
  P(g, sph(0.06, 6, 3), '#f3e2cf', -0.75, F + 0.02, 2.2, { s: [1, 0.4, 0.8] });
  g.userData.solid = [[X0, ZC, 0.95], [-0.15, ZC, 0.95], [0.85, ZC, 0.95], [1.0, -0.25, 0.4], [2.25, -0.1, 0.45], [2.25, 0.85, 0.45], [KX, KZ, 0.5], [KX - 0.4, KZ, 0.25]];
  g.userData.tall = [[-0.15, ZC, 1.95, UY + H2 + 0.1], [MX, MZ, 0.6, MY + MH + 0.2]];
  g.userData.door = [0, 3.3];
  if (own) ownAnims(g, A);
  return g;
}
