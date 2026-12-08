// Inside Egypt's temples: Karnak's temple of Amun at Luxor, the temple of Isis at Philae, and at Abu Simbel the Great
// Temple of Ramesses II and the small temple of Nefertari and Hathor. Each is laid out after the real temple's plan,
// front (+z) to back (-z), the way a visitor walks in: x is across, + to the right as you go in. Abu Simbel, Nefertari's
// temple and Philae are in metres; Karnak, far bigger, is at half size (one unit = 2 m) and a little shortened between
// its courts. Walls are flat panels painted on their inner side with the temple's reliefs (murals.js), so from outside
// a room the near walls drop away; columns, statues and pylons are cut away round the line from the camera to the
// explorer (interior.js). The walking ways, the places to read and their words make each temple's plan.
import * as THREE from '../three.js';
import { soft } from '../toon.js';
import { canvasTex } from '../builds.js';
import { LL } from '../i18n.js';
import { createInterior, cutaway } from './interior.js';
import { mural, ceilingTex, columnTex, hathorTex } from './murals.js';
import { statue, seated, obelisk, STONE } from './ancient.js';

const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2;
const v = (x, y, z) => new V3(x, y, z);
const rng = (seed = 1) => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

// ---------- textures ----------
const TONE = { sand: ['#e2c79a', '#c9ab7c'], rock: ['#dcae7c', '#bf8f5f'], pale: ['#e9dcc0', '#cdbd9c'], granite: ['#bb7f6e', '#9d6457'], mud: ['#9c7650', '#7d5c3c'] };
// stone slabs for the floors
function slabTex(tone = 'sand') {
  const [a, b] = TONE[tone];
  return canvasTex(256, 256, (x, w, h) => {
    const r = rng(tone.length * 7 + 3);
    x.fillStyle = a; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const o = (j % 2) * 32;
      x.fillStyle = `rgba(${120 + r() * 60 | 0},${90 + r() * 40 | 0},${50 + r() * 30 | 0},${0.05 + r() * 0.08})`; x.fillRect(i * 64 + o, j * 64, 64, 64);
      x.fillStyle = b; x.fillRect(i * 64 + o, j * 64, 64, 2); x.fillRect(i * 64 + o, j * 64, 2, 64);
    }
    for (let i = 0; i < 700; i++) { x.fillStyle = r() < 0.5 ? 'rgba(90,60,30,.1)' : 'rgba(255,250,235,.14)'; x.fillRect(r() * w, r() * h, 2, 2); }
  }, true);
}
// courses of dressed stone, for the plain faces of pylons and walls
function stoneTex(tone = 'sand') {
  const [a, b] = TONE[tone];
  return canvasTex(256, 256, (x, w, h) => {
    const r = rng(tone.length * 5 + 1);
    x.fillStyle = a; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 6; j++) {
      let u = -r() * 60;
      while (u < w) { const L = 40 + r() * 60; x.fillStyle = `rgba(${130 + r() * 60 | 0},${100 + r() * 40 | 0},${60 + r() * 30 | 0},${0.06 + r() * 0.1})`; x.fillRect(u, j * h / 6, L, h / 6); x.fillStyle = b; x.fillRect(u, j * h / 6, 2, h / 6); u += L; }
      x.fillStyle = b; x.fillRect(0, j * h / 6, w, 2);
    }
    for (let i = 0; i < 600; i++) { x.fillStyle = r() < 0.5 ? 'rgba(90,60,30,.1)' : 'rgba(255,250,235,.12)'; x.fillRect(r() * w, r() * h, 3, 2); }
  }, true);
}
function brickTex() {
  return canvasTex(128, 128, (x, w, h) => {
    const r = rng(41);
    x.fillStyle = '#8c6a48'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { x.fillStyle = `rgb(${140 + r() * 30 | 0},${104 + r() * 24 | 0},${70 + r() * 20 | 0})`; x.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); }
  }, true);
}
// the capitals: rings of petals painted in the old colours
function capTex(kind) {
  return canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = '#e6cc98'; x.fillRect(0, 0, w, h);
    const cols = kind === 'floral' ? ['#3f8f6a', '#3d6fb3', '#c9473a', '#e2b33c'] : kind === 'tent' ? ['#b8452f', '#3d6fb3'] : ['#4c9a6c', '#3d6fb3'];
    const n = kind === 'floral' ? 16 : 12;
    for (let row = 0; row < (kind === 'floral' ? 3 : 1); row++) for (let i = 0; i < n; i++) {
      const cx = (i + 0.5 + row * 0.5) * w / n, y0 = h - row * h * 0.28, ph = kind === 'floral' ? h * 0.5 : h * 0.9;
      x.fillStyle = cols[(i + row) % cols.length]; x.globalAlpha = 0.85;
      x.beginPath(); x.moveTo(cx - w / n * 0.42, y0); x.quadraticCurveTo(cx, y0 - ph * 1.2, cx + w / n * 0.42, y0); x.fill();
      x.globalAlpha = 1; x.strokeStyle = 'rgba(80,50,25,.6)'; x.lineWidth = 1.5; x.stroke();
    }
    if (kind === 'tent') for (let j = 0; j < 4; j++) { x.fillStyle = j % 2 ? '#3d6fb3' : '#e2b33c'; x.fillRect(0, j * 10, w, 6); }
  }, true);
}
function glowTex() {
  return canvasTex(128, 128, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,236,170,1)'); g.addColorStop(0.4, 'rgba(255,214,120,0.55)'); g.addColorStop(1, 'rgba(255,200,100,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
}
const skyTex = () => canvasTex(2, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5d9bd6'); g.addColorStop(0.5, '#a9d0ec'); g.addColorStop(0.62, '#f3dfb8'); g.addColorStop(0.7, '#cfae7c'); g.addColorStop(1, '#8c6c48');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});

// ---------- the kit every temple is built with ----------
function kit(api) {
  const { scene, walkOn, cut } = api;
  const M = o => cutaway(soft(o), cut);
  const TM = (map, color = '#ffffff', o = {}) => M({ map, color, ...o });
  const W = spec => TM(mural(spec));
  const plain = o => soft(o);
  const cm = new Map();
  const cl = m => { if (m.userData.cut) return m; let c = cm.get(m); if (!c) { c = cutaway(m.clone(), cut); cm.set(m, c); } return c; };
  const cutG = g => { g.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(cl) : cl(o.material); }); return g; };
  const add = (geo, m, x = 0, y = 0, z = 0, root = scene) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); root.add(me); return me; };
  const tile = (g, su, sv) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return g; };
  // the day: sky, sun and a warm bounce off the sand
  function env(o = {}) {
    scene.background = skyTex();
    scene.add(new THREE.HemisphereLight('#fff4e0', '#8a6a48', o.hemi || 1.25));
    const sun = new THREE.DirectionalLight('#ffe6c0', o.sun || 1.1); sun.position.set(40, 80, 60); scene.add(sun);
    if (o.ground === false) return;
    const gw = o.gw || 260, gd = o.gd || 300;
    add(tile(new THREE.PlaneGeometry(gw, gd).rotateX(-PI / 2), gw / 12, gd / 12), plain({ map: slabTex('sand'), color: '#e8cf9e' }), o.gx || 0, -0.04, o.gz || -40);
  }
  // a flat wall from (ax, az) to (bx, bz), from y0 up to y1, painted on the side towards the point inn = [x, z];
  // holes: [[c, w, h]] doorways centred at c along the wall's own axis (x or z), w wide and h high
  function wall(ax, az, bx, bz, y0, y1, m, inn, holes = []) {
    let dx = bx - ax, dz = bz - az;
    if (-dz * (inn[0] - ax) + dx * (inn[1] - az) < 0) { [ax, bx] = [bx, ax]; [az, bz] = [bz, az]; dx = -dx; dz = -dz; }
    const L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, alongX = Math.abs(dx) > Math.abs(dz), H = y1 - y0;
    const hs = holes.map(([c, w, h]) => { const s = alongX ? (c - ax) * Math.sign(dx) : (c - az) * Math.sign(dz); return [s - w / 2, s + w / 2, h]; }).sort((a, b) => a[0] - b[0]);
    const pos = [], uv = [];
    const quad = (s0, s1, ya, yb) => {
      const x0 = ax + ux * s0, z0 = az + uz * s0, x1 = ax + ux * s1, z1 = az + uz * s1, u0 = s0 / L, u1 = s1 / L, v0 = (ya - y0) / H, v1 = (yb - y0) / H;
      pos.push(x0, ya, z0, x1, ya, z1, x1, yb, z1, x0, ya, z0, x1, yb, z1, x0, yb, z0);
      uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    };
    let s = 0;
    for (const [h0, h1, hh] of hs) { if (h0 > s) quad(s, h0, y0, y1); if (y0 + hh < y1) quad(Math.max(s, h0), h1, y0 + hh, y1); s = Math.max(s, h1); }
    if (s < L) quad(s, L, y0, y1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    return add(g, m);
  }
  function floor(x0, z0, x1, z1, y, m, walk = true, t = 2) {
    const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0), me = add(tile(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), w / t, d / t), m, (x0 + x1) / 2, y, (z0 + z1) / 2);
    if (walk) walkOn.push(me);
    return me;
  }
  function ceil(x0, z0, x1, z1, y, m, t = 2) {
    const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0);
    return add(tile(new THREE.PlaneGeometry(w, d).rotateX(PI / 2), w / t, d / t), m, (x0 + x1) / 2, y, (z0 + z1) / 2);
  }
  // a room from x0 to x1 (left to right) and zf to zb (front to back): o.front/back/left/right a material (or none),
  // o.doors = { front: [[x, w, h]], left: [[z, w, h]], ... }, o.floor, o.ceil (material), o.y the floor's height
  function room(x0, x1, zf, zb, h, o = {}) {
    const inn = [(x0 + x1) / 2, (zf + zb) / 2], y0 = o.y || 0, D = o.doors || {};
    if (o.front) wall(x0, zf, x1, zf, y0, y0 + h, o.front, inn, D.front);
    if (o.back) wall(x0, zb, x1, zb, y0, y0 + h, o.back, inn, D.back);
    if (o.left) wall(x0, zf, x0, zb, y0, y0 + h, o.left, inn, D.left);
    if (o.right) wall(x1, zf, x1, zb, y0, y0 + h, o.right, inn, D.right);
    if (o.floor) floor(x0, zf, x1, zb, y0, o.floor);
    if (o.ceil) ceil(x0, zf, x1, zb, y0 + h, o.ceil, o.ct || 2);
  }
  // a solid block with its own materials per face [+x, -x, top, bottom, front (+z), back (-z)], its top drawn in by bat
  // (a pylon's sloping faces); y is its foot
  function block(x0, x1, zf, zb, h, mats, bat = 0, y = 0) {
    const w = x1 - x0, d = zf - zb, g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
    if (bat) {
      const p = g.attributes.position, tw = Math.max(0.3, w - 2 * bat * h), td = Math.max(0.3, d - bat * h);
      for (let i = 0; i < p.count; i++) if (p.getY(i) > h / 2) p.setXYZ(i, p.getX(i) * tw / w, p.getY(i), p.getZ(i) * td / d);
      g.computeVertexNormals();
    }
    return add(g, mats, (x0 + x1) / 2, y, (zf + zb) / 2);
  }
  // rows of columns, drawn as instances: list [[x, z]], r the shaft's radius at the foot, h to the top of the abacus;
  // cap 'open' (papyrus flower), 'bud', 'floral' (Philae's), 'tent' (Thutmose III's tent poles)
  function columns(list, r, h, cap, shaft) {
    const hs = h * 0.76, hc = h * (cap === 'tent' ? 0.1 : 0.17), ha = h - hs - hc - 0.12 * r;
    const parts = [
      [new THREE.CylinderGeometry(r * 1.28, r * 1.32, 0.12 * r * 2, 20), TM(slabTex('sand'), '#e8d2a8'), 0.12 * r],
      [tile(new THREE.CylinderGeometry(cap === 'tent' ? r * 1.15 : r * 0.92, r, hs, 24, 1, true), 2, 1), shaft, 0.24 * r + hs / 2],
      [cap === 'bud' ? new THREE.CylinderGeometry(r * 0.75, r * 1.12, hc, 20) : cap === 'tent' ? new THREE.CylinderGeometry(r * 1.0, r * 1.45, hc, 20) : new THREE.CylinderGeometry(r * (cap === 'floral' ? 1.65 : 1.8), r * 0.98, hc, 24, 1, true), TM(capTex(cap), '#ffffff', { side: THREE.DoubleSide }), 0.24 * r + hs + hc / 2],
      [new THREE.BoxGeometry(r * (cap === 'bud' ? 1.6 : 2.3), Math.max(0.1, ha), r * (cap === 'bud' ? 1.6 : 2.3)), TM(stoneTex('sand'), '#ead3a6'), h - Math.max(0.1, ha) / 2],
    ];
    const mm = new THREE.Matrix4();
    for (const [g, m, y] of parts) {
      const im = new THREE.InstancedMesh(g, m, list.length);
      list.forEach(([x, z], i) => im.setMatrixAt(i, mm.makeTranslation(x, y, z)));
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); scene.add(im);
    }
  }
  // a pylon: two battered towers either side of a gateway, a lintel over it. faces: { front, back, gate: [left tower's
  // inner face, right tower's inner face], side }; hL, hR the towers' heights (one may be lower, ruined or unfinished)
  function pylon(x0, x1, zf, zb, gw, gh, hL, hR, f) {
    const s = f.side, g = f.gate || [s, s];
    block(x0, -gw / 2, zf, zb, hL, [g[0], s, s, s, f.frontL || f.front || s, f.backL || f.back || s], 0.06);
    block(gw / 2, x1, zf, zb, hR, [s, g[1], s, s, f.frontR || f.front || s, f.backR || f.back || s], 0.06);
    const lh = Math.min(hL, hR) * 0.82 - gh;
    if (lh > 0.4) block(-gw / 2 - 0.3, gw / 2 + 0.3, zf - 0.4, zb + 0.4, lh, s, 0, gh);
    floor(-gw / 2, zf, gw / 2, zb, 0.005, f.floor || TM(slabTex('sand')));
  }
  // a standing king dressed as Osiris against a pillar: arms crossed holding the crook and flail, a headcloth, a
  // false beard and a crown ('white' or 'double'); H to the top of his head, facing +z turned by ry
  function osiride(x, z, H, ry, crown, col = '#dba46c') {
    const g = new THREE.Group(), S = M({ map: STONE.cliff().map, color: col }), W2 = M({ color: '#efe6d0' }), R2 = M({ color: '#b5533c' }), D = M({ color: '#4a3424' });
    const P = (geo, m, px, py, pz, rx = 0, rz = 0) => { const me = add(geo, m, px * H, py * H, pz * H, g); me.rotation.set(rx, 0, rz); return me; };
    P(new THREE.BoxGeometry(0.4 * H, 0.05 * H, 0.32 * H), S, 0, 0.025, 0.02);
    P(new THREE.CylinderGeometry(0.115, 0.1, 0.52, 10).scale(H, H, H * 0.8), S, 0, 0.31, 0);
    P(new THREE.BoxGeometry(0.34 * H, 0.26 * H, 0.2 * H), S, 0, 0.69, 0);
    for (const sd of [-1, 1]) P(new THREE.BoxGeometry(0.3 * H, 0.055 * H, 0.07 * H), S, 0, 0.7 + sd * 0.025, 0.11, 0, sd * 0.42);
    const GO = M({ color: '#d9a531' }), BL = M({ color: '#3d62b3' });
    for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) P(new THREE.CylinderGeometry(0.007 * H, 0.007 * H, 0.05 * H, 6), k % 2 ? BL : GO, sd * (0.05 + k * 0.012), 0.72 + k * 0.035, 0.13, 0, sd * 0.3);
    P(new THREE.TorusGeometry(0.025 * H, 0.006 * H, 5, 10, PI), GO, -0.1, 0.875, 0.13);
    P(new THREE.SphereGeometry(0.075 * H, 10, 8), S, 0, 0.9, 0.02);
    P(new THREE.BoxGeometry(0.22 * H, 0.17 * H, 0.15 * H), S, 0, 0.88, -0.035);
    for (const sd of [-1, 1]) P(new THREE.BoxGeometry(0.06 * H, 0.16 * H, 0.04 * H), S, sd * 0.09, 0.78, 0.05);
    P(new THREE.BoxGeometry(0.03 * H, 0.08 * H, 0.03 * H), D, 0, 0.8, 0.085);
    if (crown === 'double') {
      P(new THREE.CylinderGeometry(0.085 * H, 0.085 * H, 0.08 * H, 12), R2, 0, 1.0, 0);
      P(new THREE.BoxGeometry(0.05 * H, 0.16 * H, 0.05 * H), R2, 0, 1.08, -0.06);
      P(new THREE.CylinderGeometry(0.025 * H, 0.06 * H, 0.2 * H, 10), W2, 0, 1.12, 0.01);
      P(new THREE.SphereGeometry(0.03 * H, 8, 6), W2, 0, 1.22, 0.01);
    } else {
      P(new THREE.CylinderGeometry(0.03 * H, 0.075 * H, 0.26 * H, 12), W2, 0, 1.09, 0);
      P(new THREE.SphereGeometry(0.035 * H, 8, 6), W2, 0, 1.22, 0);
    }
    g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    return g;
  }
  // a ram-headed sphinx lying on its plinth, L long, facing +z turned by ry
  function ram(x, z, L, ry) {
    const g = new THREE.Group(), S = M({ map: STONE.cliff().map, color: '#dcb27c' }), B = M({ color: '#c9a271' });
    const P = (geo, m, px, py, pz, rx = 0) => { const me = add(geo, m, px * L, py * L, pz * L, g); me.rotation.x = rx; return me; };
    P(new THREE.BoxGeometry(0.46 * L, 0.2 * L, 1.0 * L), B, 0, 0.1, 0);
    P(new THREE.SphereGeometry(1, 10, 8).scale(0.19 * L, 0.16 * L, 0.38 * L), S, 0, 0.34, -0.08);
    P(new THREE.BoxGeometry(0.3 * L, 0.1 * L, 0.34 * L), S, 0, 0.26, 0.3);
    P(new THREE.BoxGeometry(0.2 * L, 0.24 * L, 0.18 * L), S, 0, 0.48, 0.2);
    P(new THREE.SphereGeometry(1, 8, 6).scale(0.1 * L, 0.11 * L, 0.17 * L), S, 0, 0.6, 0.32, 0.35);
    for (const sd of [-1, 1]) { const h = add(new THREE.TorusGeometry(0.06 * L, 0.024 * L, 5, 8, PI * 1.5), S, sd * 0.1 * L, 0.6 * L, 0.27 * L, g); h.rotation.set(0, sd * PI / 2, 0.5); }
    P(new THREE.BoxGeometry(0.08 * L, 0.22 * L, 0.07 * L), S, 0, 0.31, 0.42);
    g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    return g;
  }
  // the see-through rock a temple is cut into: a faint box with its edges drawn
  function glassRock(x0, x1, zf, zb, h, color = '#d9a46c') {
    const g = new THREE.BoxGeometry(x1 - x0, h, zf - zb).translate((x0 + x1) / 2, h / 2, (zf + zb) / 2);
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide })));
    scene.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: '#f3d6a8', transparent: true, opacity: 0.35 })));
  }
  return { M, TM, W, plain, cl, cutG, add, tile, env, wall, floor, ceil, room, block, columns, pylon, osiride, ram, glassRock };
}

// ---------- a few murals the temples share ----------
const OFFER = (seed, paint = 0.75, o = {}) => ({ seed, paint, frieze: 'kheker', ...o,
  rows: o.rows || [[['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'amun', -1], ['fig', 'mut', -1], ['gap'], ['fig', 'king', 1, 'incense'], ['glyphs', 2], ['fig', 'ra', -1]],
    [['fig', 'king', 1, 'offer'], ['table'], ['fig', 'horus', -1], ['glyphs', 3], ['fig', 'king', 1, 'flowers'], ['fig', 'hathor', -1], ['glyphs', 2]]] });

// =====================================================================================================================
// Abu Simbel: the Great Temple of Ramesses II, cut 50 m and more into the sandstone cliff
// =====================================================================================================================
function buildAbuSimbel(api) {
  const K = kit(api), { scene } = api;
  K.env({ gz: -20, gd: 200 });
  const rockFloor = K.TM(slabTex('rock')), cliffTex = STONE.cliff().map.clone();
  cliffTex.repeat.set(9, 7); cliffTex.needsUpdate = true;
  const cliff = K.TM(cliffTex, '#e8a466'), plainRock = K.TM(stoneTex('rock'), '#f0c896');
  // the terrace in front, the cliff face with the door, the four seated giants, the sun god over the door
  K.floor(-24, 16, 24, 0, 0, K.TM(slabTex('sand')));
  K.wall(-19, 0, 19, 0, 0, 31, cliff, [0, 10], [[0, 4, 6]]);
  {
    const g = new THREE.Group(), m = K.M({ map: STONE.cliff().map, color: '#e8a466' });
    [-13.5, -5.5, 5.5, 13.5].forEach((x, i) => seated(g, x, 0, 2.1, 6.6, m, { crown: 'double', broken: i === 1, dark: '#7a4a2a' }));
    K.cutG(g); scene.add(g);
    const f = new THREE.Group(); statue(f, 0, 8.4, 0.5, 4.4, '#e2a468', 'falcon'); K.cutG(f); scene.add(f);
    K.add(new THREE.PlaneGeometry(4.2, 6.2), K.M({ color: '#9a5d34' }), 0, 11.6, 0.05);
    // the row of baboons greeting the sun along the top
    const bm = K.M({ color: '#e2a468' });
    K.add(new THREE.BoxGeometry(38, 0.7, 1.0), K.M({ color: '#d08c52' }), 0, 29.55, 0.5);
    for (let i = 0; i < 18; i++) { K.add(new THREE.BoxGeometry(0.9, 1.3, 0.8), bm, -15 + i * 30 / 17, 30.2, 0.4); K.add(new THREE.SphereGeometry(0.42, 8, 6), bm, -15 + i * 30 / 17, 31.2, 0.5); }
  }
  K.glassRock(-24, 24, -0.2, -52, 33);
  // the dome of concrete built over the temple when it was moved, under the man-made hill
  {
    const dg = new THREE.SphereGeometry(28, 24, 10, 0, TAU, 0, PI / 2);
    const d = new THREE.LineSegments(new THREE.WireframeGeometry(dg), new THREE.LineBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.16 }));
    d.position.set(0, 0, -26); d.scale.set(1, 1.05, 1); scene.add(d);
  }
  const H1 = 9.5;
  // the entrance passage, cut through the rock
  K.room(-2, 2, 0, -8, 5.8, {
    left: K.W({ w: 8, h: 5.8, seed: 3, paint: 0.75, rows: [[['fig', 'king', -1, 'offer'], ['glyphs', 2], ['fig', 'amun', 1]]] }),
    right: K.W({ w: 8, h: 5.8, seed: 4, paint: 0.75, rows: [[['fig', 'ra', -1], ['glyphs', 2], ['fig', 'king', 1, 'offer']]] }),
    floor: rockFloor, ceil: K.TM(ceilingTex('stars')),
  });
  // the Great Hall: eight pillars, a giant Ramesses as Osiris against each, white crowns on the left, double on the right
  K.room(-8.35, 8.35, -8, -26, H1, {
    front: K.W(OFFER(11, 0.75, { w: 16.7, h: H1 })),
    back: K.W(OFFER(12, 0.75, { w: 16.7, h: H1, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'amun', -1], ['fig', 'mut', -1], ['gap'], ['gap'], ['gap'], ['fig', 'king', 1, 'incense'], ['fig', 'ra', -1], ['fig', 'hathor', -1]],
      [['soldiers', 4, 1], ['glyphs', 2], ['gap'], ['gap'], ['gap'], ['glyphs', 2], ['soldiers', 4, -1]]] })),
    // the north wall: the Battle of Kadesh, the chariots above, the camp (with the king's lion) and the army below
    right: K.W({ w: 18, h: H1, seed: 21, paint: 0.7, frieze: 'kheker', rows: [[['soldiers', 4, -1], ['chariot', -1], ['chariot', -1], ['glyphs', 2], ['chariot', -1], ['soldiers', 3, -1]], [['camp'], ['fig', 'king', -1, 'none'], ['glyphs', 3], ['soldiers', 5, -1]]] }),
    left: K.W({ w: 18, h: H1, seed: 22, paint: 0.7, frieze: 'kheker', rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'amun', -1], ['gap'], ['fig', 'king', 1, 'incense'], ['glyphs', 2], ['fig', 'ra', -1], ['gap'], ['fig', 'king', 1, 'offer'], ['fig', 'ptah', -1]], [['chariot', 1], ['soldiers', 4, 1], ['glyphs', 2], ['chariot', 1], ['soldiers', 3, 1]]] }),
    doors: { front: [[0, 4, 5.8]], back: [[0, 2.6, 4.2]], left: [[-21.3, 1.4, 2.6]] },
    floor: rockFloor,
  });
  K.ceil(-2.6, -8, 2.6, -26, H1 - 0.02, K.TM(ceilingTex('vultures')), 5.2);
  for (const sd of [-1, 1]) K.ceil(sd * 2.6, -8, sd * 8.35, -26, H1 - 0.02, K.TM(stoneTex('rock'), '#e9b98a'), 3);
  {
    const pm = K.W({ w: 1.6, h: H1, seed: 31, paint: 0.7, dado: 0.08, rows: [[['fig', 'king', 1, 'offer']], [['fig', 'amun', -1]]] });
    for (const z of [-10.8, -15, -19.2, -23.4]) for (const sd of [-1, 1]) {
      K.block(sd * 3.6 - 0.8, sd * 3.6 + 0.8, z + 0.8, z - 0.8, H1, [pm, pm, plainRock, pm, pm, pm]);
      K.osiride(sd * 2.62, z, 7.2, -sd * PI / 2, sd < 0 ? 'white' : 'double');
    }
  }
  // a storeroom off the south side
  K.room(-9.3, -8.35, -20.6, -22, 2.6, { front: plainRock, back: plainRock, ceil: K.TM(stoneTex('rock')), floor: rockFloor });
  K.room(-12.6, -9.3, -12, -23.5, 3.4, {
    front: plainRock, back: plainRock, left: K.W({ w: 11.5, h: 3.4, seed: 41, paint: 0.6, rows: [[['fig', 'king', 1, 'offer'], ['table'], ['fig', 'amun', -1], ['table'], ['glyphs', 2], ['fig', 'king', 1, 'offer'], ['table'], ['fig', 'ra', -1], ['table'], ['fig', 'king', 1, 'incense'], ['fig', 'ptah', -1]]] }),
    right: K.W({ w: 11.5, h: 3.4, seed: 42, paint: 0.6, rows: [[['table'], ['fig', 'king', -1, 'offer'], ['glyphs', 3], ['table'], ['fig', 'hathor', 1], ['table'], ['glyphs', 2], ['fig', 'king', -1, 'flowers']]] }),
    doors: { right: [[-21.3, 1.4, 2.6]] }, floor: rockFloor, ceil: K.TM(stoneTex('rock')),
  });
  {
    const jm = K.M({ color: '#c98f52' }), r = rng(5);
    for (let i = 0; i < 7; i++) { const x = -12.1 + r() * 0.3, z = -13 - i * 1.5; K.add(new THREE.CylinderGeometry(0.22, 0.16, 0.6, 8), jm, x, 0.3, z); K.add(new THREE.SphereGeometry(0.2, 8, 6), jm, x, 0.62, z); }
  }
  // the four-pillared hall, the god's boat on its walls
  K.room(-1.3, 1.3, -26, -28, 4.2, { left: plainRock, right: plainRock, ceil: K.TM(stoneTex('rock')), floor: rockFloor });
  K.room(-5.6, 5.6, -28, -35.5, 4.4, {
    left: K.W({ w: 7.5, h: 4.4, seed: 51, paint: 0.8, rows: [[['fig', 'king', 1, 'incense'], ['fig', 'queen', 1, 'sistrum'], ['boat', 1]]] }),
    right: K.W({ w: 7.5, h: 4.4, seed: 52, paint: 0.8, rows: [[['boat', -1], ['fig', 'queen', -1, 'flowers'], ['fig', 'king', -1, 'offer']]] }),
    front: K.W(OFFER(53, 0.75, { w: 11.2, h: 4.4, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'amun', -1], ['gap'], ['gap'], ['fig', 'king', 1, 'offer'], ['fig', 'ra', -1]]] })),
    back: K.W(OFFER(54, 0.75, { w: 11.2, h: 4.4, rows: [[['fig', 'king', 1, 'incense'], ['fig', 'ptah', -1], ['gap'], ['gap'], ['fig', 'king', 1, 'offer'], ['fig', 'horus', -1]]] })),
    doors: { front: [[0, 2.6, 4.2]], back: [[0, 2.2, 3.3]] }, floor: rockFloor, ceil: K.TM(stoneTex('rock'), '#efc493'),
  });
  {
    const pm = K.W({ w: 1.2, h: 4.4, seed: 55, paint: 0.8, dado: 0.1, rows: [[['fig', 'king', 1, 'none', 0.9]]] }), pm2 = K.W({ w: 1.2, h: 4.4, seed: 56, paint: 0.8, dado: 0.1, rows: [[['fig', 'amun', -1, 'was', 0.9]]] });
    for (const z of [-30.2, -33.3]) for (const sd of [-1, 1]) K.block(sd * 2.3 - 0.6, sd * 2.3 + 0.6, z + 0.6, z - 0.6, 4.4, [pm, pm, plainRock, pm, pm2, pm]);
  }
  // the vestibule, then the sanctuary with its four seated gods and the stand for the boat
  K.room(-1.1, 1.1, -35.5, -37, 3.3, { left: plainRock, right: plainRock, ceil: K.TM(stoneTex('rock')), floor: rockFloor });
  K.room(-7.6, 7.6, -37, -40.5, 3.8, {
    front: K.W(OFFER(61, 0.75, { w: 15.2, h: 3.8, frieze: null, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'amun', -1], ['glyphs', 2], ['gap'], ['gap'], ['glyphs', 2], ['fig', 'king', 1, 'incense'], ['fig', 'ra', -1]]] })),
    back: K.W(OFFER(62, 0.75, { w: 15.2, h: 3.8, frieze: null, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'hathor', -1], ['gap'], ['fig', 'king', 1, 'flowers'], ['gap'], ['gap'], ['fig', 'king', 1, 'offer'], ['fig', 'horus', -1], ['gap'], ['fig', 'king', 1, 'incense'], ['fig', 'mut', -1]]] })),
    left: plainRock, right: plainRock,
    doors: { front: [[0, 2.2, 3.3]], back: [[0, 1.7, 2.8]] }, floor: rockFloor, ceil: K.TM(stoneTex('rock'), '#efc493'),
  });
  for (const sd of [-1, 1]) K.add(new THREE.PlaneGeometry(1.2, 2.4), K.M({ color: '#3a2618' }), sd * 4.6, 1.2, -40.48);
  K.room(-0.85, 0.85, -40.5, -42, 2.8, { left: plainRock, right: plainRock, ceil: K.TM(stoneTex('rock')), floor: rockFloor });
  K.room(-2.2, 2.2, -42, -46.6, 3.6, {
    left: K.W({ w: 4.6, h: 3.6, seed: 71, paint: 0.7, rows: [[['fig', 'king', 1, 'incense'], ['boat', 1]]] }),
    right: K.W({ w: 4.6, h: 3.6, seed: 72, paint: 0.7, rows: [[['boat', -1], ['fig', 'king', -1, 'offer']]] }),
    back: plainRock, front: plainRock, doors: { front: [[0, 1.7, 2.8]] }, floor: rockFloor, ceil: K.TM(stoneTex('rock')),
  });
  const gods = new THREE.Group();
  {
    const m = K.M({ map: STONE.cliff().map, color: '#e0a06a' }), s = 0.86, Z = -45.75;
    [-1.5, -0.5, 0.5, 1.5].forEach((x, i) => seated(gods, x, 0, Z, s, m, { crown: i === 2 ? 'double' : 'nemes', dark: '#6a4630' }));
    const head = (x, geo, col, y, z = Z - 0.12 * s) => { const me = new THREE.Mesh(geo, K.M({ color: col })); me.position.set(x, y, z); gods.add(me); return me; };
    head(-1.5, new THREE.SphereGeometry(0.17, 10, 6, 0, TAU, 0, PI / 2), '#3d62b3', 2.34 * s, Z - 0.1);     // Ptah's blue cap
    for (const dx of [-0.05, 0.05]) head(-0.5 + dx, new THREE.BoxGeometry(0.07, 0.62, 0.05), '#e4b53d', 2.85 * s, Z - 0.16);   // Amun's plumes
    head(-0.5, new THREE.BoxGeometry(0.32, 0.08, 0.3), '#c4412f', 2.5 * s, Z - 0.14);
    head(1.5, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16).rotateX(PI / 2), '#c4412f', 2.78 * s, Z - 0.16);   // the sun's disc
    head(1.5, new THREE.ConeGeometry(0.05, 0.14, 6).rotateX(PI / 2), '#e4b53d', 2.3 * s, Z + 0.1);           // the falcon's beak
    K.cutG(gods); scene.add(gods);
    K.block(-0.5, 0.5, -43.0, -44.3, 0.95, K.M({ map: STONE.cliff().map, color: '#d39563' }));
  }
  // the sun: twice a year its first light runs down the whole temple to three of the four gods
  const sun = new THREE.Group(); sun.visible = false; scene.add(sun);
  const beamM = new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  {
    const a = v(0, 4.2, 14), b = v(0.4, 1.7, -45.4), L = a.distanceTo(b), g = new THREE.CylinderGeometry(0.55, 1.5, L, 16, 1, true);
    const beam = new THREE.Mesh(g, beamM); beam.position.copy(a).add(b).multiplyScalar(0.5); beam.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize()); sun.add(beam);
    const gm = new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const x of [-0.5, 0.5, 1.5]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4), gm); p.position.set(x, 1.6, -45.0); sun.add(p); }
    sun.userData.glow = gm;
  }
  let sunOn = false, sunK = 0;
  return {
    labels: [[v(-17, 24, -34), 'in-post', `<b>${LL('混凝土穹顶', 'Concrete dome')}</b><small>${LL('1960 年代搬迁时建', 'built for the move, 1960s')}</small>`, true]],
    card: s => { sunOn = !!s && s.id === 'sun'; if (sunOn) sun.visible = true; },
    update: dt => {
      sunK += ((sunOn ? 1 : 0) - sunK) * (1 - Math.exp(-1.6 * dt));
      if (!sunOn && sunK < 0.01) { sun.visible = false; return; }
      beamM.opacity = 0.55 * sunK; sun.userData.glow.opacity = sunK;
    },
  };
}

// =====================================================================================================================
// Abu Simbel: the small temple of Queen Nefertari and the goddess Hathor
// =====================================================================================================================
function buildNefertari(api) {
  const K = kit(api), { scene } = api;
  K.env({ gz: -10, gd: 160 });
  const rockFloor = K.TM(slabTex('rock')), cliffTex = STONE.cliff().map.clone();
  cliffTex.repeat.set(7, 3); cliffTex.needsUpdate = true;
  const cliff = K.TM(cliffTex, '#e8a466'), plainRock = K.TM(stoneTex('rock'), '#f0c896');
  K.floor(-18, 14, 18, 0, 0, K.TM(slabTex('sand')));
  K.wall(-14, 0, 14, 0, 0, 12, cliff, [0, 10], [[0, 2.2, 3.2]]);
  {
    // six standing statues about 10 m tall between sloping buttresses: king, queen, king either side of the door
    const g = new THREE.Group(), bm = K.M({ map: STONE.cliff().map, color: '#e4a468' });
    for (const x of [-12.2, -8.45, -4.75, -1.3, 1.3, 4.75, 8.45, 12.2]) { const b = K.block(x - 0.45, x + 0.45, 1.3, 0, 11.4, bm, 0.05); b.userData.k = 1; }
    for (const sd of [-1, 1]) [2.9, 6.6, 10.3].forEach((x, i) => statue(g, sd * x, 0, 0.55, 8.6, '#e2a468', i === 1 ? 'queen' : 'king'));
    K.cutG(g); scene.add(g);
  }
  K.glassRock(-16, 16, -0.2, -22, 13);
  K.room(-1.1, 1.1, 0, -2.5, 3.2, {
    left: K.W({ w: 2.5, h: 3.2, seed: 5, paint: 0.7, rows: [[['fig', 'queen', 1, 'flowers'], ['glyphs', 2]]] }),
    right: K.W({ w: 2.5, h: 3.2, seed: 6, paint: 0.7, rows: [[['glyphs', 2], ['fig', 'king', -1, 'offer']]] }),
    floor: rockFloor, ceil: K.TM(stoneTex('rock')),
  });
  // the hall of six Hathor pillars
  const H1 = 4.8;
  K.room(-5.4, 5.4, -2.5, -13, H1, {
    front: K.W(OFFER(11, 0.7, { w: 10.8, h: H1, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'amun', -1], ['glyphs', 2], ['gap'], ['gap'], ['glyphs', 2], ['fig', 'queen', 1, 'sistrum'], ['fig', 'hathor', -1]]] })),
    right: K.W({ w: 10.5, h: H1, seed: 12, paint: 0.75, frieze: 'kheker', rows: [[['fig', 'queen', -1, 'sistrum'], ['glyphs', 2], ['fig', 'hathor', 1], ['gap'], ['fig', 'queen', -1, 'flowers'], ['glyphs', 2], ['fig', 'mut', 1]]] }),
    left: K.W({ w: 10.5, h: H1, seed: 13, paint: 0.75, frieze: 'kheker', rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'horus', -1], ['gap'], ['fig', 'queen', 1, 'flowers'], ['glyphs', 2], ['fig', 'isis', -1]]] }),
    back: K.W({ w: 10.8, h: H1, seed: 14, paint: 0.7, frieze: 'kheker', rows: [[['fig', 'king', 1, 'offer'], ['fig', 'ra', -1], ['gap'], ['gap'], ['gap'], ['gap'], ['fig', 'queen', 1, 'sistrum'], ['fig', 'hathor', -1]]] }),
    doors: { front: [[0, 2.2, 3.2]], back: [[0, 1.6, 2.6], [-3.6, 1.2, 2.4], [3.6, 1.2, 2.4]] }, floor: rockFloor, ceil: K.TM(stoneTex('rock'), '#f0c391'),
  });
  {
    // each pillar's side facing the aisle carries Hathor's face over a sistrum handle; the other sides a figure each
    const hm = K.TM(hathorTex(0.75)), fm = [K.W({ w: 1, h: H1, seed: 21, paint: 0.75, dado: 0.08, rows: [[['fig', 'queen', 1, 'sistrum', 0.95]]] }), K.W({ w: 1, h: H1, seed: 22, paint: 0.75, dado: 0.08, rows: [[['fig', 'hathor', -1, 'ankh', 0.95]]] }), K.W({ w: 1, h: H1, seed: 23, paint: 0.75, dado: 0.08, rows: [[['fig', 'king', 1, 'offer', 0.95]]] })];
    [-5.0, -7.8, -10.6].forEach((z, i) => {
      K.block(-2.9, -1.9, z + 0.5, z - 0.5, H1, [hm, fm[i % 3], plainRock, fm[0], fm[(i + 2) % 3], fm[(i + 1) % 3]]);
      K.block(1.9, 2.9, z + 0.5, z - 0.5, H1, [fm[(i + 1) % 3], hm, plainRock, fm[0], fm[i % 3], fm[(i + 2) % 3]]);
    });
  }
  // the three doorways through to the vestibule, the vestibule with the crowning of Nefertari, the side chapels' doors
  for (const [x, w, h] of [[0, 1.6, 2.6], [-3.6, 1.2, 2.4], [3.6, 1.2, 2.4]]) K.room(x - w / 2, x + w / 2, -13, -13.6, h, { left: plainRock, right: plainRock, ceil: K.TM(stoneTex('rock')), floor: rockFloor });
  K.room(-5.4, 5.4, -13.6, -16.4, 3.6, {
    front: K.W({ w: 10.8, h: 3.6, seed: 31, paint: 0.75, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'amun', -1], ['gap'], ['gap'], ['gap'], ['fig', 'queen', 1, 'flowers'], ['fig', 'mut', -1]]] }),
    back: K.W({ w: 10.8, h: 3.6, seed: 32, paint: 0.85, rows: [[['fig', 'isis', 1, 'ankh'], ['fig', 'queen', 1, 'none'], ['fig', 'hathor', -1, 'ankh'], ['gap'], ['gap'], ['gap'], ['gap'], ['fig', 'king', 1, 'offer'], ['fig', 'horus', -1]]] }),
    left: plainRock, right: plainRock,
    doors: { front: [[0, 1.6, 2.6], [-3.6, 1.2, 2.4], [3.6, 1.2, 2.4]], back: [[0, 1.4, 2.5]] }, floor: rockFloor, ceil: K.TM(stoneTex('rock'), '#f0c391'),
  });
  // the two side rooms open off the vestibule's ends
  for (const sd of [-1, 1]) K.add(new THREE.PlaneGeometry(0.9, 2.1).rotateY(-sd * PI / 2), K.M({ color: '#3a2618' }), sd * 5.38, 1.05, -15);
  // the sanctuary: Hathor as a cow stepping out of the rock, the king standing under her chin
  K.room(-0.7, 0.7, -16.4, -17.2, 2.5, { left: plainRock, right: plainRock, ceil: K.TM(stoneTex('rock')), floor: rockFloor });
  K.room(-1.6, 1.6, -17.2, -20.4, 3.2, {
    left: K.W({ w: 3.2, h: 3.2, seed: 41, paint: 0.75, rows: [[['fig', 'queen', 1, 'incense'], ['fig', 'mut', -1]]] }),
    right: K.W({ w: 3.2, h: 3.2, seed: 42, paint: 0.75, rows: [[['fig', 'hathor', 1], ['fig', 'queen', -1, 'flowers']]] }),
    back: plainRock, front: plainRock, doors: { front: [[0, 1.4, 2.5]] }, floor: rockFloor, ceil: K.TM(stoneTex('rock')),
  });
  {
    // the cow walks out of the rock towards +x (her right), seen side on; a lyre of horns round the sun on her head
    const g = new THREE.Group(), cm = K.M({ color: '#d9ab6c' }), sp = K.M({ color: '#7a5434' }), dk = K.M({ color: '#3a2618' }), Z = -19.75;
    K.add(new THREE.BoxGeometry(2.9, 2.5, 0.05), dk, 0, 1.3, -20.36, g);
    const C = (geo, m, x, y, z = Z, rz = 0) => { const me = K.add(geo, m, x, y, z, g); me.rotation.z = rz; return me; };
    const body = C(new THREE.SphereGeometry(1, 16, 10), cm, -0.22, 1.16); body.scale.set(0.74, 0.33, 0.29);
    C(new THREE.SphereGeometry(1, 12, 8).scale(0.3, 0.3, 0.27), cm, -0.78, 1.2);
    for (const [x, y, r] of [[-0.55, 1.28, 0.11], [-0.05, 1.08, 0.09], [0.12, 1.33, 0.07]]) C(new THREE.CircleGeometry(r, 10), sp, x, y, Z + 0.29);
    for (const [x, z, r] of [[-0.8, Z - 0.13, 0.12], [-0.7, Z + 0.13, -0.1], [0.2, Z - 0.13, -0.16], [0.3, Z + 0.13, 0.18]]) C(new THREE.CylinderGeometry(0.06, 0.075, 0.95, 7), cm, x, 0.47, z, r);
    for (const [x, z] of [[-0.86, Z - 0.13], [-0.76, Z + 0.13], [0.27, Z - 0.13], [0.37, Z + 0.13]]) C(new THREE.CylinderGeometry(0.075, 0.08, 0.08, 7), dk, x, 0.04, z);
    C(new THREE.CylinderGeometry(0.02, 0.025, 0.75, 5), cm, -0.98, 0.95, Z, -0.25);
    C(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 9), cm, 0.42, 1.36, Z, -0.95);
    C(new THREE.CylinderGeometry(0.1, 0.17, 0.52, 9), cm, 0.8, 1.42, Z, -2.5);
    C(new THREE.SphereGeometry(0.11, 8, 6), dk, 0.96, 1.2, Z);
    for (const sd of [-1, 1]) { C(new THREE.SphereGeometry(0.03, 6, 4), dk, 0.72, 1.55, Z + sd * 0.12); C(new THREE.BoxGeometry(0.2, 0.05, 0.08), cm, 0.6, 1.66, Z + sd * 0.17, 0.3); }
    const horns = C(new THREE.TorusGeometry(0.2, 0.035, 6, 14, PI), K.M({ color: '#efe3c4' }), 0.72, 1.92, Z, PI);
    horns.scale.y = 1.25;
    C(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16).rotateX(PI / 2), K.M({ color: '#c4412f' }), 0.72, 1.86, Z + 0.02);
    // a collar of beads and the plumes between the horns
    C(new THREE.TorusGeometry(0.2, 0.04, 5, 10), K.M({ color: '#3d8f6a' }), 0.42, 1.32, Z, 0.55).rotation.y = PI / 2;
    for (const dx of [-0.04, 0.04]) C(new THREE.BoxGeometry(0.05, 0.36, 0.03), K.M({ color: '#4c87c9' }), 0.72 + dx, 2.18, Z);
    // the papyrus she steps out of
    for (let i = 0; i < 11; i++) {
      const x = -1.25 + i * 0.25, h = 1.7 + (i % 3) * 0.2;
      C(new THREE.CylinderGeometry(0.022, 0.03, h, 5), K.M({ color: '#4a9b6c' }), x, h / 2, Z - 0.4);
      C(new THREE.CylinderGeometry(0.15, 0.02, 0.24, 7), K.M({ color: '#5fae7c' }), x, h + 0.1, Z - 0.4);
    }
    statue(g, 1.12, 0, Z + 0.12, 0.92, '#c9935a', 'king');
    K.cutG(g); scene.add(g);
  }
  return {};
}

// =====================================================================================================================
// Philae: the temple of Isis on Agilkia Island
// =====================================================================================================================
function buildPhilae(api) {
  const K = kit(api), { scene } = api;
  K.env({ ground: false });
  // the island's water all round, beyond the paving
  const water = K.add(new THREE.PlaneGeometry(400, 400).rotateX(-PI / 2), K.plain({ color: '#3f8fb0', roughness: 0.3, metalness: 0.1 }), 0, -0.6, -20);
  water.renderOrder = -1;
  const paving = K.TM(slabTex('pale')), pale = K.TM(stoneTex('pale'), '#f4e6c8');
  K.add(K.tile(new THREE.BoxGeometry(64, 1.2, 90).translate(0, -0.62, 0), 12, 16), K.plain({ map: slabTex('pale'), color: '#d6c29a' }), 0, 0, -20);
  K.floor(-14, 16, 14, 0, 0, paving);
  // the first pylon, its gateway with the French soldiers' inscription
  const sideP = pale;
  K.pylon(-22.75, 22.75, 0, -6, 4.4, 8.5, 18, 18, {
    side: sideP,
    front: K.W({ w: 20.5, h: 18, seed: 1, paint: 0.25, frieze: null, dado: 0.06, rows: [[['fig', 'king', 1, 'offer', 1], ['fig', 'isis', -1, 'ankh', 1], ['fig', 'horus', -1, 'was', 1]], [['fig', 'king', 1, 'incense'], ['glyphs', 3], ['fig', 'hathor', -1], ['fig', 'king', 1, 'offer'], ['glyphs', 3], ['fig', 'isis', -1]]] }),
    back: K.W({ w: 20.5, h: 18, seed: 2, paint: 0.25, frieze: null, dado: 0.06, rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 3], ['fig', 'isis', -1], ['gap'], ['fig', 'king', 1, 'incense'], ['fig', 'horus', -1]], [['fig', 'king', 1, 'flowers'], ['glyphs', 2], ['fig', 'hathor', -1], ['gap'], ['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'isis', -1]]] }),
    gate: [K.W({ w: 6, h: 18, seed: 3, paint: 0.25, frieze: null, rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 3]], [['glyphs', 4]], [['fig', 'isis', 1], ['glyphs', 2]]] }),
      K.W({ w: 6, h: 18, seed: 4, paint: 0.25, frieze: null, rows: [[['glyphs', 3], ['fig', 'king', -1, 'offer']], [['glyphs', 4]], [['text']]] })],
    floor: paving,
  });
  // the forecourt: the Birth House on the west (left), a colonnade along the east (right)
  K.floor(-16, -6, 16, -26, 0, paving);
  K.floor(-24, -22, -16, -27, 0, paving);
  K.wall(16, -6, 16, -26, 0, 4, pale, [0, -16]);
  {
    // the Birth House: a porch of Hathor columns, the room with Isis and baby Horus in the papyrus marsh
    const hz = [-9.5, -12.5, -15.5, -18.5, -21.5];
    const sh = K.TM(columnTex(7, 0.4, 'pale'));
    for (const z of hz) {
      K.add(new THREE.CylinderGeometry(0.45, 0.5, 4.6, 16, 1, true), sh, -7.3, 2.3, z);
      K.block(-7.75, -6.85, z + 0.45, z - 0.45, 1.4, [K.TM(hathorTex(0.4)), K.TM(hathorTex(0.4)), pale, pale, K.TM(hathorTex(0.4)), K.TM(hathorTex(0.4))], 0, 4.6);
    }
    K.block(-10.2, -6.5, -8.2, -22.8, 0.7, pale, 0, 6.0);
    K.room(-15.5, -10, -11, -21, 5.5, {
      left: K.W({ w: 10, h: 5.5, seed: 11, paint: 0.45, frieze: 'kheker', rows: [[['fig', 'thoth', 1], ['glyphs', 2], ['marsh'], ['glyphs', 2], ['fig', 'hathor', -1]]] }),
      right: K.W({ w: 10, h: 5.5, seed: 12, paint: 0.45, frieze: 'kheker', rows: [[['fig', 'king', -1, 'offer'], ['glyphs', 2], ['fig', 'isis', 1, 'ankh'], ['gap'], ['marsh']]] }),
      front: K.W({ w: 5.5, h: 5.5, seed: 13, paint: 0.45, rows: [[['fig', 'hathor', 1], ['fig', 'isis', -1]]] }),
      back: K.W({ w: 5.5, h: 5.5, seed: 14, paint: 0.45, rows: [[['fig', 'king', 1, 'flowers'], ['fig', 'horus', -1]]] }),
      doors: { right: [[-17, 1.6, 3]] }, floor: paving, ceil: K.TM(ceilingTex('stars')),
    });
    K.block(-16.2, -10, -8, -11, 6, pale);
    K.block(-16.2, -10, -21, -22, 6, pale);
    // the east colonnade: stained low down where the water stood for months each year
    const ft = columnTex(9, 0.5, 'pale'), cv = ft.image, cx = cv.getContext('2d');
    const gr = cx.createLinearGradient(0, cv.height * 0.45, 0, cv.height); gr.addColorStop(0, 'rgba(70,60,45,0)'); gr.addColorStop(0.12, 'rgba(70,60,45,.45)'); gr.addColorStop(1, 'rgba(60,52,40,.55)');
    cx.fillStyle = gr; cx.fillRect(0, cv.height * 0.45, cv.width, cv.height * 0.55); ft.needsUpdate = true;
    K.columns([-9.5, -12.5, -15.5, -18.5, -21.5, -24.5].map(z => [11.5, z]), 0.5, 7, 'floral', K.TM(ft));
    K.block(11, 16, -8, -26, 0.6, pale, 0, 7.0);
    K.ceil(11, -8, 16, -26, 6.98, K.TM(ceilingTex('stars')));
    K.wall(15.9, -8, 15.9, -26, 0, 7, K.W({ w: 18, h: 7, seed: 15, paint: 0.3, rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'isis', -1], ['gap'], ['fig', 'king', 1, 'incense'], ['glyphs', 2], ['fig', 'horus', -1], ['gap'], ['fig', 'king', 1, 'flowers'], ['fig', 'hathor', -1]]] }), [0, -16]);
  }
  // Hadrian's Gate, west of the second pylon, with the last hieroglyphs
  {
    const jm = K.W({ w: 1.2, h: 5.5, seed: 21, paint: 0.3, dado: 0.08, rows: [[['fig', 'ra', 1, 'was', 0.85]], [['glyphs', 2]]] });
    K.block(-21.45, -20.55, -21.8, -23, 5.5, [jm, pale, pale, pale, pale, pale]);
    K.block(-21.45, -20.55, -25, -26.2, 5.5, [pale, pale, pale, pale, K.W({ w: 1.2, h: 5.5, seed: 22, paint: 0.3, dado: 0.08, rows: [[['fig', 'king', -1, 'offer', 0.85]], [['glyphs', 2]]] }), pale]);
    K.block(-21.6, -20.4, -21.6, -26.4, 1.0, pale, 0, 5.5);
  }
  // the second pylon
  K.pylon(-16, 16, -26, -30.5, 3.2, 6.5, 12, 12, {
    side: sideP,
    front: K.W({ w: 14.4, h: 12, seed: 31, paint: 0.3, frieze: null, dado: 0.06, rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'isis', -1], ['fig', 'horus', -1]], [['fig', 'king', 1, 'incense'], ['glyphs', 2], ['fig', 'hathor', -1], ['glyphs', 2]]] }),
    back: pale, floor: paving,
  });
  // the hypostyle hall: ten columns with painted flower tops, vultures and stars above, crosses cut in the walls
  const H = 9;
  K.room(-8.5, 8.5, -30.5, -41, H, {
    left: K.W({ w: 10.5, h: H, seed: 41, paint: 0.4, frieze: 'stars', crosses: 6, rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'isis', -1], ['fig', 'king', 1, 'incense'], ['fig', 'osiris', -1]], [['fig', 'king', 1, 'flowers'], ['glyphs', 2], ['fig', 'hathor', -1], ['fig', 'king', 1, 'offer'], ['fig', 'horus', -1]]] }),
    right: K.W({ w: 10.5, h: H, seed: 42, paint: 0.4, frieze: 'stars', crosses: 6, rows: [[['fig', 'isis', 1], ['fig', 'king', -1, 'offer'], ['glyphs', 2], ['fig', 'thoth', 1], ['fig', 'king', -1, 'incense']], [['fig', 'horus', 1], ['fig', 'king', -1, 'offer'], ['glyphs', 2], ['fig', 'isis', 1], ['fig', 'king', -1, 'flowers']]] }),
    back: K.W({ w: 17, h: H, seed: 43, paint: 0.4, frieze: 'stars', crosses: 4, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'isis', -1], ['gap'], ['gap'], ['fig', 'king', 1, 'incense'], ['fig', 'horus', -1]], [['glyphs', 3], ['gap'], ['gap'], ['glyphs', 3]]] }),
    front: K.W({ w: 17, h: H, seed: 44, paint: 0.4, frieze: 'stars', crosses: 3, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'hathor', -1], ['gap'], ['gap'], ['fig', 'king', 1, 'offer'], ['fig', 'isis', -1]]] }),
    doors: { front: [[0, 3.2, 6.5]], back: [[0, 2, 4.5]] }, floor: paving,
  });
  K.ceil(-2.2, -30.5, 2.2, -41, H - 0.02, K.TM(ceilingTex('vultures')), 4.4);
  for (const sd of [-1, 1]) K.ceil(sd * 2.2, -30.5, sd * 8.5, -41, H - 0.02, K.TM(ceilingTex('night')), 3);
  K.columns([[-2.6, -32.2], [2.6, -32.2], ...[-35.2, -38.4].flatMap(z => [[-6, z], [-2.6, z], [2.6, z], [6, z]])], 0.55, 7.8, 'floral', K.TM(columnTex(12, 0.55, 'pale')));
  // the inner rooms and the sanctuary with the granite stand for Isis's boat
  K.room(-1, 1, -41, -42, 4.5, { left: pale, right: pale, ceil: pale, floor: paving });
  K.room(-4, 4, -42, -45, 5.5, {
    left: K.W({ w: 3, h: 5.5, seed: 51, paint: 0.4, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'isis', -1]]] }), right: K.W({ w: 3, h: 5.5, seed: 52, paint: 0.4, rows: [[['fig', 'isis', 1], ['fig', 'king', -1, 'incense']]] }),
    front: K.W({ w: 8, h: 5.5, seed: 53, paint: 0.4, rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 2], ['gap'], ['gap'], ['glyphs', 2], ['fig', 'isis', -1]]] }),
    back: K.W({ w: 8, h: 5.5, seed: 54, paint: 0.4, rows: [[['fig', 'king', 1, 'flowers'], ['fig', 'horus', -1], ['gap'], ['gap'], ['fig', 'king', 1, 'offer'], ['fig', 'isis', -1]]] }),
    doors: { front: [[0, 2, 4.5]], back: [[0, 1.8, 3.8]] }, floor: paving, ceil: K.TM(ceilingTex('stars')),
  });
  K.room(-0.9, 0.9, -45, -46, 3.8, { left: pale, right: pale, ceil: pale, floor: paving });
  K.room(-3.4, 3.4, -46, -48.5, 4.8, {
    left: K.W({ w: 2.5, h: 4.8, seed: 61, paint: 0.4, rows: [[['fig', 'king', 1, 'incense'], ['fig', 'osiris', -1]]] }), right: K.W({ w: 2.5, h: 4.8, seed: 62, paint: 0.4, rows: [[['fig', 'isis', 1], ['fig', 'king', -1, 'offer']]] }),
    front: K.W({ w: 6.8, h: 4.8, seed: 63, paint: 0.4, rows: [[['fig', 'king', 1, 'offer'], ['gap'], ['gap'], ['fig', 'isis', -1]]] }), back: K.W({ w: 6.8, h: 4.8, seed: 64, paint: 0.4, rows: [[['fig', 'king', 1, 'offer'], ['gap'], ['gap'], ['fig', 'horus', -1]]] }),
    doors: { front: [[0, 1.8, 3.8]], back: [[0, 1.6, 3.2]] }, floor: paving, ceil: K.TM(ceilingTex('stars')),
  });
  K.room(-0.8, 0.8, -48.5, -49.3, 3.2, { left: pale, right: pale, ceil: pale, floor: paving });
  K.room(-2.2, 2.2, -49.3, -54.5, 4.4, {
    left: K.W({ w: 5.2, h: 4.4, seed: 71, paint: 0.45, rows: [[['fig', 'king', 1, 'offer'], ['boat', 1]]] }), right: K.W({ w: 5.2, h: 4.4, seed: 72, paint: 0.45, rows: [[['boat', -1], ['fig', 'king', -1, 'incense']]] }),
    back: K.W({ w: 4.4, h: 4.4, seed: 73, paint: 0.45, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'isis', -1, 'ankh']]] }), front: pale,
    doors: { front: [[0, 1.6, 3.2]] }, floor: paving, ceil: K.TM(ceilingTex('stars')),
  });
  K.block(-0.48, 0.48, -51.25, -52.75, 1.0, K.M({ map: STONE.granite().map, color: '#c98a78' }));
  K.add(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ color: '#fff2c8' }), 0, 4.0, -54.48);
  return {};
}

// =====================================================================================================================
// Karnak: the great temple of Amun-Ra, at half size (one unit = 2 m), its courts a little shortened
// =====================================================================================================================
function buildKarnak(api) {
  const K = kit(api), { scene } = api;
  K.env({ gx: 10, gz: -55, gw: 320, gd: 360 });
  const paving = K.TM(slabTex('sand')), sand = K.TM(stoneTex('sand'), '#f0d9ae'), worn = K.TM(stoneTex('sand'), '#e2c491');
  // the avenue of rams, facing each other across the way
  K.floor(-6, 18, 6, 0, 0, paving);
  for (const z of [2, 4.8, 7.6, 10.4, 13.2]) for (const sd of [-1, 1]) K.ram(sd * 3.6, z, 2.4, -sd * PI / 2);
  // the first pylon, never finished: no carvings, a ragged top, and the builders' mud-brick ramp still behind it
  K.pylon(-28.25, 28.25, 0, -7.5, 4.5, 10, 14.5, 16, { side: sand, floor: paving });
  {
    const r = rng(3), bm = K.M({ map: stoneTex('sand'), color: '#efd6a8' });
    for (let i = 0; i < 26; i++) { const sd = i < 13 ? -1 : 1, x = sd * (3.5 + r() * 23), h = sd < 0 ? 14.5 : 16; K.add(new THREE.BoxGeometry(1 + r() * 2, 0.5 + r() * 1.2, 1 + r() * 3), bm, x, h - 0.4, -1.5 - r() * 4.5); }
    const bk = K.TM(brickTex(), '#d7b48a');
    for (const [x0, x1, zf, zb, h] of [[10.5, 22, -7.5, -10, 8], [11.5, 21, -10, -12.5, 5.5], [12.5, 20, -12.5, -15, 3], [13.5, 19, -15, -17, 1.2]]) {
      const b = K.block(x0, x1, zf, zb, h, bk, 0.03); K.tile(b.geometry, (x1 - x0) / 3, h / 2.5);
    }
  }
  // the Great Court
  K.floor(-25.5, -7.5, 25.5, -37.5, 0, paving);
  for (const sd of [-1, 1]) K.wall(sd * 25.5, -7.5, sd * 25.5, -37.5, 0, 7, K.W({ w: 30, h: 7, seed: 5 + sd, paint: 0.2, rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'amun', -1], ['gap'], ['fig', 'king', 1, 'incense'], ['glyphs', 2], ['fig', 'mut', -1], ['gap'], ['fig', 'king', 1, 'offer'], ['fig', 'amun', -1]]] }), [0, -20]);
  for (let z = -11; z > -36; z -= 2.7) for (const sd of [-1, 1]) K.ram(sd * 21.5, z, 2.2, -sd * PI / 2);
  // the kiosk of Taharqa: one column of ten still standing
  K.columns([[-3.2, -26]], 0.8, 10.5, 'open', K.TM(columnTex(3, 0.35)));
  {
    const sm = K.M({ map: stoneTex('sand'), color: '#e8cd9c' }), r = rng(9);
    for (const [x, z] of [[-3.2, -14], [-3.2, -18], [-3.2, -22], [-3.2, -30], [3.2, -14], [3.2, -18], [3.2, -22], [3.2, -26], [3.2, -30]]) K.add(new THREE.CylinderGeometry(0.75, 0.8, 0.5 + r() * 1.2, 16).translate(0, 0.25 + r() * 0.3, 0), sm, x, 0, z);
  }
  // the shrine of Seti II (its three chapels' doors face the court) and the temple of Ramesses III across the court
  {
    K.block(-16, -9, -8.5, -14.5, 4, [K.W({ w: 6, h: 4, seed: 11, paint: 0.25, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'amun', -1], ['fig', 'mut', -1]]] }), sand, sand, sand, sand, sand]);
    for (const z of [-9.8, -11.5, -13.2]) K.add(new THREE.PlaneGeometry(1.1, 2.4).rotateY(PI / 2), K.M({ color: '#3a2a1c' }), -8.98, 1.2, z);
    const rm = K.W({ w: 6.4, h: 8.5, seed: 12, paint: 0.25, frieze: null, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'amun', -1]], [['glyphs', 3]]] });
    K.block(13, 15, -16, -22.4, 8.5, [sand, rm, sand, sand, sand, sand], 0.04);
    K.block(13, 15, -24.8, -31, 8.5, [sand, rm, sand, sand, sand, sand], 0.04);
    K.block(13, 15, -22.2, -25, 1.4, sand, 0, 6);
    K.room(15, 25.2, -16.5, -30.5, 6, { front: worn, back: worn, right: worn, floor: paving });
    for (const z of [-19, -22, -25, -28]) K.osiride(24.4, z, 2.6, -PI / 2, 'white', '#d8b27e');
  }
  // the colossus before the second pylon (Ramesses II's, later Pinedjem's), a princess at his feet; another king
  {
    const g = new THREE.Group();
    statue(g, -6.2, 0, -35.6, 5.6, '#d6b48a', 'king');
    statue(g, -6.2, 0, -34.75, 1.3, '#d6b48a', 'queen');
    statue(g, 4.4, 0, -36, 3.8, '#c79e7a', 'king');
    K.add(new THREE.BoxGeometry(2.6, 0.5, 2.6), K.M({ color: '#cdb085' }), -6.2, 0.25, -35.5);
    K.cutG(g); scene.add(g);
  }
  // the second pylon
  K.pylon(-24.5, 24.5, -37.5, -42, 4.4, 9, 14, 12, {
    side: sand,
    front: K.W({ w: 22, h: 14, seed: 21, paint: 0.2, frieze: null, dado: 0.05, rows: [[['fig', 'king', 1, 'offer', 1], ['glyphs', 3], ['fig', 'amun', -1, 'was', 1]], [['fig', 'king', 1, 'incense'], ['glyphs', 2], ['fig', 'mut', -1], ['glyphs', 2]]] }),
    floor: paving,
  });
  // the Great Hypostyle Hall: 12 open-papyrus columns down the middle, 122 bud columns in 7 rows each side
  const HW = 9;
  K.floor(-25.5, -42, 25.5, -68.5, 0, paving);
  // the north wall in Seti I's raised relief, the south wall in Ramesses II's sunk relief
  K.wall(-25.5, -42, -25.5, -68.5, 0, HW, K.W({ w: 26.5, h: HW, seed: 31, paint: 0.5, frieze: 'kheker', rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'amun', -1], ['fig', 'mut', -1], ['gap'], ['boat', 1], ['gap'], ['fig', 'king', 1, 'incense'], ['fig', 'amun', -1]], [['fig', 'king', 1, 'flowers'], ['glyphs', 3], ['fig', 'ra', -1], ['gap'], ['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'thoth', -1], ['fig', 'amun', -1]]] }), [0, -55]);
  K.wall(25.5, -42, 25.5, -68.5, 0, HW, K.W({ w: 26.5, h: HW, seed: 32, paint: 0.45, frieze: 'kheker', rows: [[['fig', 'amun', 1], ['fig', 'mut', 1], ['glyphs', 2], ['fig', 'king', -1, 'offer'], ['gap'], ['boat', -1], ['gap'], ['fig', 'amun', 1], ['fig', 'king', -1, 'incense']], [['fig', 'horus', 1], ['glyphs', 3], ['fig', 'king', -1, 'offer'], ['gap'], ['fig', 'amun', 1], ['glyphs', 2], ['fig', 'king', -1, 'flowers']]] }), [0, -55]);
  {
    const NZ = [-44.2, -48.6, -53, -57.4, -61.8, -66.2], SZ = [], SX = [7.6, 10.2, 12.8, 15.4, 18, 20.6, 23.2];
    for (let j = 0; j < 9; j++) SZ.push(-44 - j * 2.8);
    K.columns(NZ.flatMap(z => [[-3.4, z], [3.4, z]]), 0.9, 10.5, 'open', K.TM(columnTex(4, 0.55)));
    const side = [];
    for (const sd of [-1, 1]) SX.forEach((x, i) => SZ.forEach((z, j) => { if (i === 0 && (j === 0 || j === 8)) return; side.push([sd * x, z]); }));
    K.columns(side, 0.68, 7.5, 'bud', K.TM(columnTex(5, 0.5)));
    // stone beams along the rows, some roof slabs still in place, the clerestory grilles over the middle
    const bm = K.M({ map: stoneTex('sand'), color: '#e6c995' }), r = rng(13);
    for (const sd of [-1, 1]) {
      K.add(new THREE.BoxGeometry(1.4, 0.7, 24.4), bm, sd * 3.4, 10.85, -55.2);
      for (const x of SX) K.add(new THREE.BoxGeometry(1.0, 0.5, 24), bm, sd * x, 7.75, -55.2);
      for (let k = 0; k < 3; k++) {
        const z = -46.5 - k * 8.5;
        K.add(new THREE.BoxGeometry(0.4, 3.2, 3.2), bm, sd * 5.1, 9.6, z);
        for (let b = 0; b < 5; b++) K.add(new THREE.BoxGeometry(0.45, 3.0, 0.16), bm, sd * 5.1, 9.6, z - 1.3 + b * 0.65);
      }
      for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) if (r() < 0.28) K.add(new THREE.BoxGeometry(2.6, 0.35, 2.8), bm, sd * (SX[i] + 1.3), 8.17, SZ[j] - 1.4);
    }
    for (const z of [-46.4, -51, -59.6]) K.add(new THREE.BoxGeometry(7.6, 0.5, 4.2), bm, 0, 11.45, z);
  }
  // the third pylon, the court of Thutmose I's obelisk, the fourth pylon
  K.pylon(-18, 18, -68.5, -71.5, 4, 7, 10, 9, { side: worn, front: K.W({ w: 14, h: 10, seed: 41, paint: 0.2, frieze: null, rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'amun', -1]], [['boat', 1]]] }), floor: paving });
  K.room(-12, 12, -71.5, -77.5, 5, { left: worn, right: worn, floor: paving, doors: { right: [[-76.2, 1.8, 3]] } });
  {
    const g = new THREE.Group(), o1 = obelisk(9.75); o1.position.set(3, 0, -74.5); g.add(o1);
    K.cutG(g); scene.add(g);
    K.block(-4, -2, -73.5, -75.5, 0.6, K.M({ map: STONE.granite().map, color: '#c98a78' }));
  }
  K.pylon(-12, 12, -77.5, -79.5, 3.6, 6, 7, 7.5, { side: worn, floor: paving });
  // the Wadjet hall: Hatshepsut's obelisk, its fallen twin's base, Thutmose I as Osiris along the walls
  K.room(-9, 9, -79.5, -86, 6, { left: worn, right: worn, floor: paving });
  {
    const g = new THREE.Group(), o2 = obelisk(14.8); o2.position.set(-3, 0, -82.7); g.add(o2);
    K.cutG(g); scene.add(g);
    K.block(2, 4, -81.7, -83.7, 0.6, K.M({ map: STONE.granite().map, color: '#c98a78' }));
    for (const z of [-80.6, -82.1, -83.6, -85.1]) for (const sd of [-1, 1]) K.osiride(sd * 8.4, z, 2.6, -sd * PI / 2, 'white', '#d8b27e');
  }
  K.pylon(-9, 9, -86, -88, 3.2, 5, 6, 6, { side: worn, floor: paving });
  // the court of the boat shrine; the shrine of red granite built for Philip Arrhidaeus, open at both ends
  K.room(-9, 9, -88, -99, 5, { left: worn, right: worn, floor: paving });
  {
    const gr = K.TM(stoneTex('granite'), '#e0a898'), boatW = s => K.W({ w: 7, h: 3.8, seed: s, tone: 'granite', paint: 0.6, rows: [[['fig', 'king', s % 2 ? 1 : -1, 'incense'], ['boat', s % 2 ? 1 : -1], ['fig', 'amun', s % 2 ? -1 : 1]]] });
    K.room(-2.2, 2.2, -90, -97, 3.8, { left: boatW(51), right: boatW(52), front: gr, back: gr, doors: { front: [[0, 1.4, 2.6]], back: [[0, 1.4, 2.6]] }, ceil: K.TM(ceilingTex('stars')) });
    // its outside, and the wall between its two rooms
    for (const [ax, az, bx, bz, inn, holes] of [[-2.35, -89.85, 2.35, -89.85, [0, -80], [[0, 1.4, 2.6]]], [-2.35, -97.15, 2.35, -97.15, [0, -110], [[0, 1.4, 2.6]]], [-2.35, -89.85, -2.35, -97.15, [-10, -93], []], [2.35, -89.85, 2.35, -97.15, [10, -93], []]]) K.wall(ax, az, bx, bz, 0, 4.0, gr, inn, holes);
    K.block(-2.4, 2.4, -89.8, -97.2, 0.3, gr, 0, 3.85);
    K.wall(-2.2, -93.6, 2.2, -93.6, 0, 3.8, gr, [0, -92], [[0, 1.2, 2.4]]);
    K.wall(-2.2, -93.7, 2.2, -93.7, 0, 3.8, gr, [0, -95], [[0, 1.2, 2.4]]);
  }
  // the Middle Kingdom court: an open floor with the outline of the oldest temple's walls
  K.floor(-12, -99, 12, -106, 0, paving);
  {
    const lm = K.M({ map: stoneTex('sand'), color: '#dcc196' });
    for (const [x0, z0, x1, z1] of [[-8, -100.5, 8, -100.5], [-8, -104.5, 8, -104.5], [-8, -100.5, -8, -104.5], [8, -100.5, 8, -104.5], [-4, -100.5, -4, -104.5], [4, -100.5, 4, -104.5]]) {
      const w = Math.abs(x1 - x0) + 0.6, d = Math.abs(z1 - z0) + 0.6;
      if (Math.abs(x0) < 0.5 && Math.abs(x1) < 0.5) continue;
      if (z0 === z1) for (const [a, b] of [[x0, -1.2], [1.2, x1]]) K.add(new THREE.BoxGeometry(b - a, 0.35, 0.6), lm, (a + b) / 2, 0.17, z0);
      else K.add(new THREE.BoxGeometry(0.6, 0.35, d), lm, x0, 0.17, (z0 + z1) / 2);
      void w;
    }
  }
  // the Akh-menu, Thutmose III's festival hall, with its tent-pole columns; the "botanical garden" behind it
  K.room(-11, 11, -106, -114, 5, {
    front: K.W({ w: 22, h: 5, seed: 61, paint: 0.4, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'amun', -1], ['glyphs', 2], ['gap'], ['gap'], ['glyphs', 2], ['fig', 'king', 1, 'incense'], ['fig', 'amun', -1]]] }),
    back: K.W({ w: 22, h: 5, seed: 62, paint: 0.4, rows: [[['fig', 'king', 1, 'offer'], ['fig', 'amun', -1], ['gap'], ['gap'], ['fig', 'king', 1, 'offer'], ['glyphs', 3], ['fig', 'ra', -1], ['fig', 'king', 1, 'incense'], ['fig', 'amun', -1]]] }),
    left: K.W({ w: 8, h: 5, seed: 63, paint: 0.4, rows: [[['fig', 'king', 1, 'offer'], ['glyphs', 2], ['fig', 'amun', -1]]] }), right: K.W({ w: 8, h: 5, seed: 64, paint: 0.4, rows: [[['fig', 'amun', 1], ['glyphs', 2], ['fig', 'king', -1, 'offer']]] }),
    doors: { front: [[0, 2.4, 4]], back: [[-8.8, 1.4, 2.8]] }, floor: paving,
  });
  K.columns([-108.6, -111.4].flatMap(z => Array.from({ length: 10 }, (_, i) => [-9.9 + i * 2.2, z])), 0.42, 4.6, 'tent', K.TM(columnTex(6, 0.65)));
  for (const z of [-107.2, -112.8]) K.add(new THREE.BoxGeometry(22, 0.35, 2.8), K.M({ map: stoneTex('sand'), color: '#e6c995' }), 0, 4.82, z);
  K.room(-9.5, -8.1, -114, -114.4, 2.8, { left: worn, right: worn, floor: paving, ceil: worn });
  K.room(-11.4, -6.2, -114.4, -118.2, 3.6, {
    left: K.W({ w: 3.8, h: 3.6, seed: 71, paint: 0.3, rows: [[['plants']], [['plants']]] }), right: K.W({ w: 3.8, h: 3.6, seed: 72, paint: 0.3, rows: [[['plants']], [['plants']]] }),
    back: K.W({ w: 5.2, h: 3.6, seed: 73, paint: 0.3, rows: [[['plants']], [['plants']]] }), front: K.W({ w: 5.2, h: 3.6, seed: 74, paint: 0.3, rows: [[['plants']]] }),
    doors: { front: [[-8.8, 1.4, 2.8]] }, floor: paving, ceil: K.TM(stoneTex('sand'), '#dcc196'),
  });
  K.columns([[-10.2, -115.6], [-7.4, -115.6], [-10.2, -117.2], [-7.4, -117.2]], 0.22, 3.6, 'bud', K.TM(columnTex(8, 0.3)));
  // the Sacred Lake to the south, with the giant scarab at its corner and the fallen obelisk's tip
  K.floor(12, -74, 24, -78.5, 0, paving);
  K.floor(24, -52, 48, -86, 0, paving);
  {
    // the lake: a stone-lined basin (its water drawn just over the paving, inside a raised coping)
    const sm = K.M({ map: stoneTex('sand'), color: '#e0c493' }), LX = 37, LZ = -69, LW = 14, LD = 26;
    for (const [x, z, w, d] of [[LX, LZ + LD / 2, LW + 1.2, 0.6], [LX, LZ - LD / 2, LW + 1.2, 0.6], [LX - LW / 2, LZ, 0.6, LD], [LX + LW / 2, LZ, 0.6, LD]]) K.add(new THREE.BoxGeometry(w, 0.35, d), sm, x, 0.175, z);
    for (const [x, z, w, d] of [[LX, LZ + LD / 2 - 0.6, LW - 0.6, 0.6], [LX, LZ - LD / 2 + 0.6, LW - 0.6, 0.6], [LX - LW / 2 + 0.6, LZ, 0.6, LD - 1.8], [LX + LW / 2 - 0.6, LZ, 0.6, LD - 1.8]]) K.add(new THREE.BoxGeometry(w, 0.12, d), K.M({ color: '#b89a6c' }), x, 0.06, z);
    K.add(new THREE.PlaneGeometry(LW - 1.8, LD - 2.4).rotateX(-PI / 2), K.plain({ color: '#3f7fa0', roughness: 0.25, metalness: 0.1 }), LX, 0.05, LZ);
    // the scarab on its pedestal
    const g = new THREE.Group(), gm = K.M({ map: STONE.granite().map, color: '#b79a8c' });
    K.add(new THREE.BoxGeometry(1.8, 1.4, 1.8), K.M({ map: stoneTex('sand'), color: '#d9bc8c' }), 0, 0.7, 0, g);
    K.add(new THREE.SphereGeometry(1, 16, 10, 0, TAU, 0, PI / 2).scale(0.7, 0.55, 0.85), gm, 0, 1.4, 0, g);
    K.add(new THREE.BoxGeometry(0.6, 0.25, 0.35), gm, 0, 1.52, 0.85, g);
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const l = K.add(new THREE.BoxGeometry(0.42, 0.08, 0.08), gm, sd * 0.75, 1.45, -0.4 + k * 0.45, g); l.rotation.z = sd * 0.5; }
    K.add(new THREE.BoxGeometry(0.04, 0.5, 1.5), K.M({ color: '#8f766a' }), 0, 1.55, 0.05, g);
    g.position.set(28, 0, -56.3); scene.add(g);
    // the top of Hatshepsut's fallen obelisk, lying on its side
    const t = new THREE.Group(), ob = obelisk(6.5); ob.rotation.z = PI / 2; ob.position.set(0, 0.7, 0); t.add(ob);
    t.position.set(21.5, 0, -64); K.cutG(t); scene.add(t);
  }
  return {};
}

// ---------- the plans: ways, places and words ----------
const AS = { door: v(0, 0, -3), pillars: v(0, 0, -15), kadesh: v(5.4, 0, -17.1), store: v(-10.9, 0, -16), boat: v(0, 0, -31.75), sanct: v(0, 0, -42.6), sun: v(0, 0, -38.8) };
const ABU = {
  key: 'tp_abu', color: '#d08a4a', exit: v(0, 0, 12),
  zones: { front: LL('神庙门前', 'Before the temple'), hall: LL('大柱厅', 'The Great Hall'), store: LL('储藏室', 'The storerooms'), second: LL('四柱厅', 'The Four-Pillared Hall'), vest: LL('前室', 'The vestibule'), sanct: LL('圣殿', 'The sanctuary') },
  ways: [
    ['front', [v(0, 0, 12), v(0, 0, 5), v(0, 0, 0)]],
    ['hall', [v(0, 0, 0), AS.door, v(0, 0, -8), AS.pillars, v(0, 0, -17.1), v(0, 0, -21.3), v(0, 0, -26)]],
    ['hall', [v(0, 0, -17.1), AS.kadesh]],
    ['store', [v(0, 0, -21.3), v(-8.35, 0, -21.3), v(-10.9, 0, -21.3), AS.store]],
    ['second', [v(0, 0, -26), v(0, 0, -28), AS.boat, v(0, 0, -35.5)]],
    ['vest', [v(0, 0, -35.5), v(0, 0, -37), AS.sun, v(0, 0, -40.5)]],
    ['sanct', [v(0, 0, -40.5), v(0, 0, -42), AS.sanct]],
  ],
  spots: [
    { id: 'door', at: AS.door, icon: '🚪', name: LL('巨像守护的大门', 'The Doorway of the Giants'), where: LL('神庙入口 · 四尊巨像之间', 'The entrance, between the four giants'),
      text: LL('这座神庙是拉美西斯二世在大约 3200 年前，直接在砂岩山崖里凿出来的。门口坐着四尊约 20 米高的国王巨像，左边第二尊在古代的一次地震里断了，头和身子掉在脚边。后来风沙把神庙埋得只露出巨像的头。1813 年，瑞士探险家布尔克哈特在沙里看到了它；1817 年，贝尔佐尼带人挖开门口，第一次走了进去。',
        "Ramesses II had this temple cut straight into a sandstone cliff about 3,200 years ago. Four seated giants of the king, about 20 metres tall, guard the door. The second from the left broke in an ancient earthquake, and his head and chest lie at his feet. Later, blowing sand buried the temple almost up to the giants' heads. In 1813 the Swiss explorer Burckhardt spotted it in the sand, and in 1817 Belzoni's team dug the doorway clear and walked in."),
      fact: LL('1964 到 1968 年，为了不让阿斯旺高坝蓄起的湖水淹没神庙，人们把整座神庙切成 1000 多块巨石，搬到比原来高约 65 米的地方重新拼好。你头顶上的“山”其实是人造的，里面藏着一个巨大的混凝土穹顶！',
        'From 1964 to 1968, to save it from the lake rising behind the Aswan High Dam, the whole temple was cut into more than 1,000 huge blocks and rebuilt about 65 metres higher up. The "mountain" over your head is man-made, with a giant concrete dome hidden inside!'),
      look: { at: v(0, 12, 2), dist: 44, yaw: PI / 2 + 0.25, pitch: 0.12 } },
    { id: 'pillars', at: AS.pillars, icon: '🗿', name: LL('国王巨像柱', 'The Giant Pillar Statues'), where: LL('大柱厅', 'The Great Hall'),
      text: LL('大柱厅里有 8 根方柱，每根柱子前面都站着一尊约 10 米高的拉美西斯二世像，打扮成冥神奥西里斯的样子：双手交叉在胸前，握着权杖和连枷。左边一排戴着上埃及的白冠，右边一排戴着上下埃及合在一起的红白双冠。',
        'Eight square pillars hold up the Great Hall, and in front of each stands a statue of Ramesses II about 10 metres tall, dressed as Osiris, god of the afterlife: arms crossed on his chest, holding a crook and a flail. The row on the left wears the white crown of Upper Egypt; the row on the right wears the double crown of Upper and Lower Egypt together.'),
      fact: LL('抬头看！中间通道的天花板上，飞着一只只展开翅膀的秃鹫，她是保护国王的女神奈赫贝特。', 'Look up! Down the middle of the ceiling fly vultures with outspread wings: Nekhbet, the goddess who protected the king.'),
      look: { at: v(0, 5, -17), dist: 15, yaw: PI / 2, pitch: 0.12 } },
    { id: 'kadesh', at: AS.kadesh, icon: '🏹', name: LL('卡迭石之战', 'The Battle of Kadesh'), where: LL('大柱厅北墙', "The Great Hall's north wall"),
      text: LL('北墙上刻着一整面墙的大战：大约公元前 1274 年，拉美西斯二世在卡迭石（今天的叙利亚）和赫梯人打仗。找一找奔跑的战车、举着盾牌的士兵，还有埃及军队的营地：马在吃草料，士兵在休息，国王的狮子也趴在里面！',
        "The whole north wall shows a great battle. Around 1274 BC Ramesses II fought the Hittites at Kadesh, in today's Syria. Look for racing chariots and soldiers with shields, and the Egyptian camp, where horses are fed, soldiers rest, and even the king's pet lion lies inside!"),
      fact: LL('这场仗谁也没有真正打赢。大约 16 年后，埃及和赫梯签了一份和平条约，它是世界上已知最早的和平条约之一，复制品今天挂在纽约的联合国总部。', 'Nobody really won the battle. About 16 years later Egypt and the Hittites signed a peace treaty, one of the oldest known peace treaties in the world. A copy of it hangs today at the United Nations headquarters in New York.'),
      look: { at: v(6.7, 3.8, -18.5), dist: 11.5, yaw: PI / 2 + 0.17, pitch: 0.1 } },
    { id: 'store', at: AS.store, icon: '🏺', name: LL('储藏室', 'The Storerooms'), where: LL('大柱厅旁边的小房间', 'A side room off the Great Hall'),
      text: LL('大柱厅旁边有又长又窄的小房间，用来存放献给神的东西：面包、啤酒、油、香料、布匹，还有金银器皿。墙上刻着国王把一盘盘供品献给众神的画面。',
        'Long, narrow rooms open off the Great Hall. They held the gifts for the gods: bread, beer, oils, incense, linen, and gold and silver vessels. On their walls the king offers trays of food to the gods.'),
      fact: LL('古埃及人相信，神和人一样需要吃饭穿衣。祭司每天早上给神像洗脸、换衣服、献上早饭，再关上门让神休息。', 'Ancient Egyptians believed gods needed food and clothes, just like people. Every morning the priests washed the god\'s statue, dressed it, offered it breakfast, then closed the doors to let the god rest.'),
      look: { at: v(-12.0, 1.4, -17.5), dist: 6.5, yaw: -0.15, pitch: 1.0 } },
    { id: 'boat', at: AS.boat, icon: '⛵', name: LL('神的圣船', "The God's Boat"), where: LL('四柱厅', 'The Four-Pillared Hall'),
      text: LL('第二个厅小一些，有 4 根方柱。墙上的拉美西斯二世和王后奈菲尔塔利，正站在一条金色的船前面献上供品。这条“圣船”架在祭司扛的木杆上，节日里神像就坐在船上的小神龛里，被抬出来游行。',
        'The second hall is smaller, with four square pillars. On its walls Ramesses II and Queen Nefertari make offerings before a golden boat. This sacred boat rested on poles carried by priests: at festivals the god\'s statue rode out in the little shrine on board.'),
      fact: LL('埃及人出门靠尼罗河，坐船是最自然的事，所以他们觉得神出门也要坐船，连太阳神每天也是坐船横穿天空的。', 'Egyptians travelled by boat on the Nile, so they imagined the gods travelling by boat too. Even the sun god was said to sail across the sky every day.'),
      look: { at: v(-5.0, 1.8, -32.5), dist: 10, yaw: 0.05, pitch: 0.62 } },
    { id: 'sanct', at: AS.sanct, icon: '🏛️', name: LL('圣殿里的四位神', 'The Four Gods of the Sanctuary'), where: LL('神庙最深处', 'The deepest room'),
      text: LL('最里面的小房间是圣殿。后墙前坐着四尊石像，从左到右是：工匠之神普塔、众神之王阿蒙-拉、拉美西斯二世自己，还有鹰头的太阳神拉-哈拉胡提。国王把自己也放进了神的行列！',
        'The small room at the very back is the sanctuary. Four statues sit against its back wall. From left to right: Ptah, god of craftsmen; Amun-Ra, king of the gods; Ramesses II himself; and the falcon-headed sun god Ra-Horakhty. The king put himself right in among the gods!'),
      fact: LL('石像前面的石台，是节日里停放圣船的地方。', 'The stone block in front of them is where the sacred boat was set down at festivals.'),
      look: { at: v(0, 1.5, -45.4), dist: 6.2, yaw: PI / 2, pitch: 0.12 } },
    { id: 'sun', at: AS.sun, icon: '☀️', name: LL('太阳奇迹', 'The Sun Miracle'), where: LL('前室 · 正对大门', 'The vestibule, in line with the door'),
      text: LL('每年大约 2 月 22 日和 10 月 22 日日出的时候，阳光会穿过大门，沿着长长的大厅一直照进最深处的圣殿，照亮四尊石像中的三尊。只有普塔一直留在黑暗里，因为他和冥界有关。看，阳光照进来了！',
        'Around 22 February and 22 October each year, the rising sun shines through the door, all the way down the long halls into the sanctuary, and lights up three of the four statues. Only Ptah stays in the dark, because he is linked with the underworld. Look, here comes the sunbeam!'),
      fact: LL('神庙搬家以后，这两个日子比原来晚了大约一天。3000 多年前的建筑师能算得这么准，真了不起！', 'Since the temple was moved, these days come about one day later than they used to. The builders more than 3,000 years ago worked it out amazingly well!'),
      look: { at: v(0, 2, -24), dist: 46, yaw: 0.45, pitch: 0.72 } },
  ],
  place: LL('阿布辛拜勒大神庙', 'Great Temple of Abu Simbel'), goal: LL('找出大神庙里的 7 个秘密', 'Find the 7 secrets of the Great Temple'), done: LL('你找到了大神庙里的全部秘密！', 'You found every secret in the Great Temple!'),
  leave: LL('离开神庙', 'Leave the temple'), map: LL('看全景', 'Whole temple'), exitName: LL('出口', 'Way out'), exitSub: LL('回到纳赛尔湖边', 'Back out to Lake Nasser'),
  welcome: LL('欢迎来到阿布辛拜勒大神庙！它是 3200 多年前在山崖里凿出来的。找出里面的 7 个秘密吧，左边的“带我去”会带路。', 'Welcome to the Great Temple of Abu Simbel, cut into a cliff more than 3,200 years ago! Find its 7 secrets: "Take me there" on the left shows the way.'),
  welcomeBack: LL('欢迎回到阿布辛拜勒大神庙！', 'Welcome back to the Great Temple of Abu Simbel!'),
  win: LL('太棒了！你找到了阿布辛拜勒大神庙的全部 7 个秘密！+10 梦想值', 'Wonderful! You found all 7 secrets of the Great Temple of Abu Simbel! +10 Dream Points'),
  start: { dir: v(0, 0, -1), yaw: PI, t: 2 }, view: { yaw: PI / 2 - 0.35, pitch: 0.22, dist: 7 }, swoop: { cy: PI / 2 + 0.4, cp: 0.25 },
  over: v(0, 6, -22), overD: 110, mapFit: 56, mapPitch: 1.25, mapYaw: PI / 2 + 0.35,
  sub: p => (p.z < -0.5 ? LL(`进门 ${Math.round(-p.z)} 米`, `${Math.round(-p.z)} m inside`) : LL('神庙门前', 'In front of the temple')),
  build: buildAbuSimbel,
};

const NF = { facade: v(0, 0, -1.2), hathor: v(0, 0, -7.8), queen: v(3.9, 0, -9.2), crown: v(-2.8, 0, -15), cow: v(0, 0, -18.4) };
const NEF = {
  key: 'tp_nef', color: '#c97a8a', exit: v(0, 0, 10),
  zones: { front: LL('神庙门前', 'Before the temple'), hall: LL('哈索尔柱厅', 'The Hall of Hathor Pillars'), vest: LL('前室', 'The vestibule'), sanct: LL('圣殿', 'The sanctuary') },
  ways: [
    ['front', [v(0, 0, 10), v(0, 0, 4), v(0, 0, 0)]],
    ['hall', [v(0, 0, 0), NF.facade, v(0, 0, -2.5), NF.hathor, v(0, 0, -9.2), v(0, 0, -13)]],
    ['hall', [v(0, 0, -9.2), NF.queen]],
    ['vest', [v(0, 0, -13), v(0, 0, -13.6), v(0, 0, -15), v(0, 0, -16.4)]],
    ['vest', [v(0, 0, -15), NF.crown]],
    ['sanct', [v(0, 0, -16.4), v(0, 0, -17.2), NF.cow]],
  ],
  spots: [
    { id: 'facade', at: NF.facade, icon: '👸', name: LL('为王后建的神庙', 'A Temple for a Queen'), where: LL('入口 · 六尊立像之间', 'The entrance, between six standing statues'),
      text: LL('拉美西斯二世在大神庙旁边，为他最爱的王后奈菲尔塔利和女神哈索尔凿了这座小神庙。门口站着六尊约 10 米高的立像：四尊国王，两尊王后。王后的像和国王一样高，这在古埃及非常少见！',
        "Next to his great temple, Ramesses II cut this smaller one for his favourite queen, Nefertari, and for the goddess Hathor. Six statues about 10 metres tall stand at its front: four of the king and two of the queen. The queen's statues are as tall as the king's, which was very rare in ancient Egypt!"),
      fact: LL('门口的铭文说，这座神庙是为“太阳为她而照耀”的奈菲尔塔利建造的。“奈菲尔塔利”的意思是“美丽的伴侣”。', 'The inscription at the door says the temple was made for Nefertari, "for whose sake the very sun does shine". Her name means "beautiful companion".'),
      look: { at: v(0, 6, 1.5), dist: 27, yaw: PI / 2 + 0.2, pitch: 0.1 } },
    { id: 'hathor', at: NF.hathor, icon: '🐮', name: LL('哈索尔柱', 'The Hathor Pillars'), where: LL('柱厅', 'The pillared hall'),
      text: LL('柱厅里有 6 根方柱。朝向中间通道的那一面，顶上都刻着女神哈索尔的脸：她长着一对牛耳朵，头发两边卷起来。柱子的样子就像一种叫“叉铃”的乐器，而哈索尔正是音乐和快乐的女神。',
        'Six square pillars stand in the hall. On the side facing the middle aisle, each is topped with the face of the goddess Hathor, with cow\'s ears and hair curling up at the ends. The pillar is shaped like a sistrum, a rattle played for Hathor, goddess of music and joy.'),
      fact: LL('叉铃是一种手摇的响器，摇起来叮叮沙沙地响。埃及人相信这声音能让神高兴。', 'A sistrum is a hand rattle that jingles and shimmers when you shake it. Egyptians believed the sound pleased the gods.'),
      look: { at: v(0, 2.6, -9), dist: 9, yaw: PI / 2 - 0.25, pitch: 0.1 } },
    { id: 'queen', at: NF.queen, icon: '🎵', name: LL('王后的画像', "The Queen's Portraits"), where: LL('柱厅北墙', "The hall's north wall"),
      text: LL('墙上的奈菲尔塔利又高又苗条，穿着白色长裙，头戴秃鹫头饰、太阳圆盘和两根高高的羽毛。她手里拿着叉铃，向女神献上音乐和鲜花。',
        'On the walls Nefertari is tall and slim in a long white dress, wearing a vulture headdress with a sun disc and two tall plumes. She holds a sistrum and offers music and flowers to the goddesses.'),
      fact: LL('奈菲尔塔利的陵墓在卢克索的王后谷，墓里的壁画颜色鲜艳得像新画的一样，被称为埃及最美的陵墓之一。', 'Nefertari\'s tomb, in the Valley of the Queens at Luxor, is painted so brightly it looks almost new. It is called one of the most beautiful tombs in Egypt.'),
      look: { at: v(5.35, 2.3, -7.75), dist: 7, yaw: PI, pitch: 0.08 } },
    { id: 'crown', at: NF.crown, icon: '👑', name: LL('两位女神为王后加冕', 'Crowned by Two Goddesses'), where: LL('前室', 'The vestibule'),
      text: LL('这面墙上，女神伊西斯和哈索尔一左一右站在奈菲尔塔利身边，为她戴上王冠。王后被画在女神中间，这是非常大的荣耀。',
        'On this wall the goddesses Isis and Hathor stand on either side of Nefertari and crown her. Showing a queen between the goddesses like this was a very great honour.'),
      fact: LL('在古埃及，哈索尔和伊西斯都可以戴牛角托着太阳圆盘的头冠，所以常常要读旁边写的名字，才能分清谁是谁。', 'In ancient Egypt both Hathor and Isis could wear cow\'s horns around a sun disc, so you often have to read the name written beside them to tell who is who.'),
      look: { at: v(-2.8, 1.6, -15.9), dist: 6.5, yaw: PI / 2 + 0.15, pitch: 0.9 } },
    { id: 'cow', at: NF.cow, icon: '🐄', name: LL('从山里走出来的神牛', 'The Cow from the Mountain'), where: LL('圣殿', 'The sanctuary'),
      text: LL('圣殿后墙的壁龛里，哈索尔化身成一头神牛，从山里的纸莎草丛中走出来，两角之间顶着太阳圆盘，保护着站在她下巴下面的国王。',
        'In the niche at the back of the sanctuary, Hathor appears as a sacred cow stepping out of the papyrus in the mountain, the sun disc between her horns, protecting the king who stands under her chin.'),
      fact: LL('哈索尔常被画成一头母牛，像妈妈一样温柔地照顾国王。埃及人还叫她“西方的女主人”，相信她会迎接离开人世的人。', 'Hathor was often shown as a cow, caring for the king as gently as a mother. Egyptians also called her "Lady of the West", who welcomed people when their lives ended.'),
      look: { at: v(0.1, 1.2, -19.6), dist: 6, yaw: PI / 2 + 0.25, pitch: 0.7 } },
  ],
  place: LL('奈菲尔塔利神庙', 'Temple of Nefertari'), goal: LL('找出小神庙里的 5 个秘密', 'Find the 5 secrets of the small temple'), done: LL('你找到了小神庙里的全部秘密！', 'You found every secret in the small temple!'),
  leave: LL('离开神庙', 'Leave the temple'), map: LL('看全景', 'Whole temple'), exitName: LL('出口', 'Way out'), exitSub: LL('回到纳赛尔湖边', 'Back out to Lake Nasser'),
  welcome: LL('欢迎来到奈菲尔塔利神庙！这是拉美西斯二世为王后和女神哈索尔凿的神庙。找出里面的 5 个秘密吧！', 'Welcome to the Temple of Nefertari, cut by Ramesses II for his queen and the goddess Hathor. Find its 5 secrets!'),
  welcomeBack: LL('欢迎回到奈菲尔塔利神庙！', 'Welcome back to the Temple of Nefertari!'),
  win: LL('太棒了！你找到了奈菲尔塔利神庙的全部 5 个秘密！+10 梦想值', 'Wonderful! You found all 5 secrets of the Temple of Nefertari! +10 Dream Points'),
  start: { dir: v(0, 0, -1), yaw: PI, t: 2 }, view: { yaw: PI / 2 - 0.35, pitch: 0.22, dist: 6.5 }, swoop: { cy: PI / 2 + 0.4, cp: 0.25 },
  over: v(0, 2, -9), overD: 56, mapFit: 32, mapPitch: 1.3, mapYaw: PI / 2 + 0.35,
  sub: p => (p.z < -0.5 ? LL(`进门 ${Math.round(-p.z)} 米`, `${Math.round(-p.z)} m inside`) : LL('神庙门前', 'In front of the temple')),
  build: buildNefertari,
};

const PH = { french: v(0, 0, -3), court: v(0, 0, -20), birth: v(-12.5, 0, -17), flood: v(13.6, 0, -14), last: v(-21, 0, -24), hall: v(0, 0, -36.8), isis: v(0, 0, -50.6) };
const PHI = {
  key: 'tp_philae', color: '#5aa58a', exit: v(0, 0, 14),
  zones: { front: LL('神庙门前', 'Before the temple'), gate: LL('第一塔门', 'The first pylon'), court: LL('前院', 'The forecourt'), birth: LL('诞生殿', 'The Birth House'), colonnade: LL('东柱廊', 'The east colonnade'), hadrian: LL('哈德良门', "Hadrian's Gate"), gate2: LL('第二塔门', 'The second pylon'), hall: LL('柱厅', 'The hypostyle hall'), inner: LL('内室', 'The inner rooms'), sanct: LL('伊西斯圣殿', 'The sanctuary of Isis') },
  ways: [
    ['front', [v(0, 0, 14), v(0, 0, 6), v(0, 0, 0)]],
    ['gate', [v(0, 0, 0), PH.french, v(0, 0, -6)]],
    ['court', [v(0, 0, -6), v(0, 0, -14), v(0, 0, -17), PH.court, v(0, 0, -24), v(0, 0, -26)]],
    ['birth', [v(0, 0, -17), v(-10, 0, -17), PH.birth]],
    ['colonnade', [v(0, 0, -14), PH.flood]],
    ['hadrian', [v(0, 0, -24), v(-16, 0, -24), PH.last]],
    ['gate2', [v(0, 0, -26), v(0, 0, -28.2), v(0, 0, -30.5)]],
    ['hall', [v(0, 0, -30.5), PH.hall, v(0, 0, -41)]],
    ['inner', [v(0, 0, -41), v(0, 0, -42), v(0, 0, -45), v(0, 0, -46), v(0, 0, -48.5), v(0, 0, -49.3)]],
    ['sanct', [v(0, 0, -49.3), PH.isis]],
  ],
  spots: [
    { id: 'french', at: PH.french, icon: '✒️', name: LL('门洞里的法文', 'French in the Gateway'), where: LL('第一塔门的门洞', "The first pylon's gateway"),
      text: LL('看门洞右边的墙上，刻着几行法文！1799 年，拿破仑远征埃及的法国士兵一路来到这里，刻下这段话，记录他们的行军。以前来过的旅行者也常把名字刻在石头上。',
        'Look at the right-hand wall of the gateway: there are lines carved in French! In 1799 soldiers of Napoleon\'s army in Egypt reached Philae and carved this message about their march. Many travellers in the past carved their names into the stone too.'),
      fact: LL('今天我们知道古迹非常珍贵，参观的时候千万不能在上面写字或者刻画！', 'Today we know how precious ancient monuments are. When you visit one, never write or scratch on it!'),
      look: { at: v(2.2, 3.6, -3), dist: 7, yaw: PI - 0.15, pitch: 0.04 } },
    { id: 'court', at: PH.court, icon: '🦅', name: LL('托勒密家族的神庙', 'A Temple of the Ptolemies'), where: LL('前院 · 第二塔门前', 'The forecourt, before the second pylon'),
      text: LL('菲莱的伊西斯神庙大多建于大约 2300 到 2000 年前的托勒密王朝和罗马时期。托勒密家族是讲希腊语的埃及国王，可他们照样按古埃及的样子盖神庙，还在塔门上刻下自己向伊西斯和她的儿子、鹰头神荷鲁斯献礼的样子。',
        'Most of the temple of Isis at Philae was built about 2,300 to 2,000 years ago, under the Ptolemies and then the Romans. The Ptolemies were Greek-speaking kings of Egypt, but they built temples in the old Egyptian way, and had themselves carved on the pylons making offerings to Isis and her son, the falcon god Horus.'),
      fact: LL('著名的埃及女王克娄巴特拉七世，就是托勒密家族的最后一位女王。', 'The famous Cleopatra VII was the last queen of the Ptolemy family.'),
      look: { at: v(0, 5, -26), dist: 15, yaw: PI / 2 + 0.25, pitch: 0.18 } },
    { id: 'birth', at: PH.birth, icon: '👶', name: LL('诞生殿', 'The Birth House'), where: LL('前院西边', 'The west side of the forecourt'),
      text: LL('这座小殿叫“诞生殿”，庆祝伊西斯的儿子荷鲁斯出生。墙上画着伊西斯坐在纸莎草丛里，怀里抱着小荷鲁斯：传说她把孩子藏在沼泽里，躲开坏叔叔塞特。门前的柱子顶上，刻着哈索尔的脸。',
        'This little temple is the Birth House, celebrating the birth of Horus, the son of Isis. On its walls Isis sits among the papyrus with baby Horus on her lap: the story says she hid him in the marshes to keep him safe from his wicked uncle Seth. The columns in front are topped with Hathor\'s face.'),
      fact: LL('故事里，荷鲁斯长大后打败了塞特，成为埃及的国王。所以每一位法老都说自己是“活着的荷鲁斯”。', 'In the story, Horus grew up, defeated Seth and became king of Egypt. That is why every pharaoh called himself the "living Horus".'),
      look: { at: v(-15.4, 2.4, -16), dist: 8, yaw: 0.12, pitch: 0.1 } },
    { id: 'flood', at: PH.flood, icon: '🚣', name: LL('坐船看神庙', 'Visiting by Boat'), where: LL('东边的柱廊', 'The east colonnade'),
      text: LL('看到柱子下半截颜色深一些了吗？1902 年旧阿斯旺坝建成后，菲莱岛每年有好几个月泡在水里，游客要坐小船在柱子之间穿行。后来要建更高的阿斯旺高坝，神庙眼看就要永远沉到水下。',
        'See how the lower parts of the columns are darker? After the old Aswan Dam was built in 1902, Philae spent months of every year under water, and visitors rowed boats between the columns. When the much bigger High Dam was planned, the temple was about to sink for good.'),
      fact: LL('1977 到 1980 年，人们在小岛周围筑起一圈临时堤坝，把水抽干，把神庙拆成大约 4 万块石头，搬到旁边更高的阿吉尔基亚岛上重建，还把新岛修成和原来的岛一样的样子。', 'From 1977 to 1980, engineers built a temporary wall around the island, pumped out the water, took the temple apart into about 40,000 blocks and rebuilt it on nearby Agilkia Island, which was even reshaped to look like the old island.'),
      look: { at: v(11.5, 2.5, -15.5), dist: 11, yaw: PI - 0.3, pitch: 0.1 } },
    { id: 'last', at: PH.last, icon: '📜', name: LL('最后的象形文字', 'The Last Hieroglyphs'), where: LL('哈德良门', "Hadrian's Gate"),
      text: LL('这道门上有一段刻于公元 394 年 8 月 24 日的铭文，是目前知道的最后一段古埃及象形文字。不久以后，就再也没有人能读懂象形文字了。',
        'This gate carries an inscription carved on 24 August AD 394, the last hieroglyphic inscription anyone has found. Soon after, nobody was left who could read hieroglyphs.'),
      fact: LL('1400 多年后的 1822 年，法国学者商博良才破解了象形文字。帮了他大忙的，除了罗塞塔石碑，还有一座从菲莱运走的方尖碑：它的希腊文和象形文字里都有女王“克娄巴特拉”的名字。', 'More than 1,400 years later, in 1822, the French scholar Champollion cracked the code. Besides the Rosetta Stone, a big help was an obelisk taken from Philae, whose Greek and hieroglyphs both name Queen Cleopatra.'),
      look: { at: v(-20.5, 2.4, -22.4), dist: 5.8, yaw: 0, pitch: 0.06 } },
    { id: 'hall', at: PH.hall, icon: '🌸', name: LL('彩色的柱厅', 'The Painted Hall'), where: LL('柱厅', 'The hypostyle hall'),
      text: LL('柱厅里的柱子顶部雕成一束束花和纸莎草，涂着蓝、绿、红、黄的颜色。两千多年过去了，有的颜色还很鲜艳。天花板上画着展开翅膀的秃鹫和星空。',
        'The tops of the hall\'s columns are carved like bunches of flowers and papyrus, painted blue, green, red and yellow, and after more than 2,000 years some of the colour is still bright. The ceiling shows vultures with spread wings and the starry sky.'),
      fact: LL('大约公元 6 世纪，这个柱厅被改成了基督教堂，人们在墙上刻了许多小十字架。你能找到它们吗？', 'In the 6th century AD the hall was turned into a Christian church, and people carved little crosses on its walls. Can you find them?'),
      look: { at: v(0, 6.8, -37), dist: 10, yaw: PI / 2 + 0.45, pitch: -0.2 } },
    { id: 'isis', at: PH.isis, icon: '🪷', name: LL('伊西斯的圣殿', 'The Sanctuary of Isis'), where: LL('神庙最里面', 'The innermost room'),
      text: LL('最里面的小房间里，立着一块花岗岩石座，上面原来放着载着伊西斯神像的圣船。伊西斯是一位很受爱戴的女神，人们相信她会像妈妈一样照顾每一个人。',
        'In the innermost room stands a granite pedestal, where the sacred boat carrying the statue of Isis once rested. Isis was a much-loved goddess: people believed she cared for everyone like a mother.'),
      fact: LL('菲莱是最后几座还在祭拜古埃及众神的神庙之一，一直到公元 6 世纪才关闭。', 'Philae was one of the last temples where the old Egyptian gods were worshipped. It was only closed in the 6th century AD.'),
      look: { at: v(0, 1.5, -52.4), dist: 6.8, yaw: PI / 2 + 0.3, pitch: 0.8 } },
  ],
  place: LL('菲莱神庙', 'Philae Temple'), goal: LL('找出伊西斯神庙里的 7 个秘密', 'Find the 7 secrets of the temple of Isis'), done: LL('你找到了菲莱神庙里的全部秘密！', 'You found every secret of Philae!'),
  leave: LL('离开神庙', 'Leave the temple'), map: LL('看全景', 'Whole temple'), exitName: LL('出口', 'Way out'), exitSub: LL('回到小岛上', 'Back out onto the island'),
  welcome: LL('欢迎来到菲莱的伊西斯神庙！它曾经整座搬过家。找出里面的 7 个秘密吧，左边的“带我去”会带路。', 'Welcome to the temple of Isis at Philae, a temple that once moved house! Find its 7 secrets: "Take me there" on the left shows the way.'),
  welcomeBack: LL('欢迎回到菲莱神庙！', 'Welcome back to Philae!'),
  win: LL('太棒了！你找到了菲莱神庙的全部 7 个秘密！+10 梦想值', 'Wonderful! You found all 7 secrets of Philae! +10 Dream Points'),
  start: { dir: v(0, 0, -1), yaw: PI, t: 2 }, view: { yaw: PI / 2 - 0.35, pitch: 0.24, dist: 7.5 }, swoop: { cy: PI / 2 + 0.4, cp: 0.3 },
  over: v(-2, 2, -24), overD: 100, mapFit: 52, mapPitch: 1.0, mapYaw: PI / 2 + 0.4,
  sub: p => (p.z < -0.5 ? LL(`进门 ${Math.round(-p.z)} 米`, `${Math.round(-p.z)} m inside`) : LL('神庙门前', 'In front of the temple')),
  build: buildPhilae,
};

const KA = { pylon: v(0, 0, -4), kiosk: v(0, 0, -24), colossus: v(-3.6, 0, -34), hall: v(0, 0, -55.2), relief: v(-24, 0, -56.6), obelisk: v(0, 0, -82.7), boat: v(0, 0, -92.2), garden: v(-8.8, 0, -116), lake: v(28, 0, -58.5) };
const KAR = {
  key: 'tp_karnak', color: '#b5833e', exit: v(0, 0, 16), speed: 1.6,
  zones: { avenue: LL('公羊大道', 'The Avenue of Rams'), pylon: LL('第一塔门', 'The first pylon'), court: LL('大庭院', 'The Great Court'), gate2: LL('第二塔门', 'The second pylon'), hall: LL('多柱厅', 'The Great Hypostyle Hall'), gate3: LL('第三塔门', 'The third pylon'), ob: LL('方尖碑庭院', 'The obelisk court'), gate4: LL('第四塔门', 'The fourth pylon'), wadjet: LL('哈特谢普苏特方尖碑', "Hatshepsut's obelisk"), gate5: LL('第五塔门', 'The fifth pylon'), shrine: LL('圣船殿', 'The boat shrine'), mk: LL('中王国庭院', 'The Middle Kingdom court'), akh: LL('节日大厅', 'The Festival Hall'), garden: LL('植物园', 'The Botanical Garden'), lake: LL('圣湖', 'The Sacred Lake') },
  ways: [
    ['avenue', [v(0, 0, 16), v(0, 0, 8), v(0, 0, 0)]],
    ['pylon', [v(0, 0, 0), KA.pylon, v(0, 0, -7.5)]],
    ['court', [v(0, 0, -7.5), v(0, 0, -16), KA.kiosk, v(0, 0, -34), v(0, 0, -37.5)]],
    ['court', [v(0, 0, -34), KA.colossus]],
    ['gate2', [v(0, 0, -37.5), v(0, 0, -42)]],
    ['hall', [v(0, 0, -42), KA.hall, v(0, 0, -68.5)]],
    ['hall', [KA.hall, v(-5.5, 0, -55.2), v(-5.5, 0, -56.6), KA.relief]],
    ['gate3', [v(0, 0, -68.5), v(0, 0, -71.5)]],
    ['ob', [v(0, 0, -71.5), v(0, 0, -76.2), v(0, 0, -77.5)]],
    ['lake', [v(0, 0, -76.2), v(12, 0, -76.2), v(26, 0, -76.2), v(27, 0, -66), KA.lake]],
    ['gate4', [v(0, 0, -77.5), v(0, 0, -79.5)]],
    ['wadjet', [v(0, 0, -79.5), KA.obelisk, v(0, 0, -86)]],
    ['gate5', [v(0, 0, -86), v(0, 0, -88)]],
    ['shrine', [v(0, 0, -88), v(0, 0, -90), KA.boat, v(0, 0, -97), v(0, 0, -99)]],
    ['mk', [v(0, 0, -99), v(0, 0, -106)]],
    ['akh', [v(0, 0, -106), v(0, 0, -110), v(-8.8, 0, -110), v(-8.8, 0, -114)]],
    ['garden', [v(-8.8, 0, -114), KA.garden]],
  ],
  spots: [
    { id: 'pylon', at: KA.pylon, icon: '🧱', name: LL('没完工的大门', 'The Unfinished Gateway'), where: LL('第一塔门', 'The first pylon'),
      text: LL('卡纳克神庙的第一塔门宽约 113 米、厚约 15 米，可它一直没有完工：墙面没刻上画，顶上也参差不齐。塔门后面还留着一大堆泥砖，就是当年工人往上运石头用的斜坡！',
        "Karnak's first pylon is about 113 metres wide and 15 metres thick, yet it was never finished: its faces were never carved, and its top is ragged. Behind it you can still see a heap of mud bricks, part of the ramp the builders used to haul the stones up!"),
      fact: LL('卡纳克不是一次建成的。在大约 2000 年里，先后有约 30 位法老在这里加建，让它成了世界上最大的古代宗教建筑群之一。', 'Karnak was not built all at once. Over about 2,000 years, some 30 pharaohs added to it, making it one of the largest ancient religious sites in the world.'),
      look: { at: v(10, 6, -8), dist: 30, yaw: -PI + 0.5, pitch: 0.22 } },
    { id: 'kiosk', at: KA.kiosk, icon: '🏛️', name: LL('塔哈尔卡的石柱', "Taharqa's Column"), where: LL('大庭院', 'The Great Court'),
      text: LL('大庭院里这根高约 21 米的石柱，原来是塔哈尔卡亭子的 10 根柱子之一，现在只剩它还站着。塔哈尔卡是一位来自南方库施王国（在今天的苏丹）的法老。庭院两边，排着长长的公羊头狮身像。',
        'This column in the Great Court, about 21 metres tall, is the last one standing of the ten that held up the kiosk of Taharqa. Taharqa was a pharaoh from the kingdom of Kush to the south, in today\'s Sudan. Long rows of ram-headed sphinxes line the sides of the court.'),
      fact: LL('公羊是卡纳克的主神阿蒙的圣兽。公羊头狮身像的两只前爪之间，站着一个小小的国王像，表示国王受到阿蒙的保护。', 'The ram was the sacred animal of Amun, Karnak\'s great god. Between the front paws of a ram-headed sphinx stands a little statue of the king, under Amun\'s protection.'),
      look: { at: v(-3.2, 6, -26), dist: 16, yaw: PI / 2 + 0.2, pitch: 0.12 } },
    { id: 'colossus', at: KA.colossus, icon: '🗿', name: LL('巨像和小公主', 'The Giant and the Little Princess'), where: LL('第二塔门前', 'Before the second pylon'),
      text: LL('第二塔门前站着一尊巨大的国王立像。它最早是为拉美西斯二世刻的，后来的法老皮涅杰姆把自己的名字刻了上去。在他的脚前，站着一位小小的公主，还不到他的膝盖高。',
        'A giant statue of a king stands before the second pylon. It was first carved for Ramesses II, and a later king, Pinedjem, put his own name on it. At his feet stands a little princess who does not even reach his knees.'),
      fact: LL('古埃及的法老常常把前人雕像上的名字磨掉，换成自己的名字，这样就省下了雕一尊新像的功夫。', 'Pharaohs often had an older statue\'s name chiselled off and replaced with their own. It saved them carving a brand-new statue!'),
      look: { at: v(-6.2, 4.5, -35.6), dist: 13, yaw: PI / 2 - 0.2, pitch: 0.12 } },
    { id: 'hall', at: KA.hall, icon: '🌳', name: LL('石头森林', 'The Forest of Stone'), where: LL('多柱厅', 'The Great Hypostyle Hall'),
      text: LL('多柱厅大约 102 米宽、53 米深，里面竖着 134 根巨大的石柱。中间两排 12 根最高，约 21 米，顶部像一朵张开的纸莎草花；其余 122 根约 15 米高，顶部像含苞的花蕾。整个大厅就像一片石头做的纸莎草沼泽。',
        'The Great Hypostyle Hall is about 102 metres wide and 53 metres deep, with 134 huge stone columns. The 12 tallest, in the two middle rows, are about 21 metres high, topped like open papyrus flowers; the other 122 are about 15 metres high, with tops like closed buds. The whole hall is like a papyrus marsh made of stone.'),
      fact: LL('中间的大石柱很粗，大约要六七个大人手拉手才能围住一根！大厅原来有屋顶，高处开着石格子窗，让光照进来。', 'The middle columns are so thick that it takes about six or seven grown-ups holding hands to reach around one! The hall once had a roof, with stone-grilled windows high up to let in the light.'),
      look: { at: v(0, 7, -56), dist: 14, yaw: PI / 2 + 0.32, pitch: -0.1 } },
    { id: 'relief', at: KA.relief, icon: '✍️', name: LL('凸浮雕和凹浮雕', 'Raised and Sunk Relief'), where: LL('多柱厅北墙', "The hall's north wall"),
      text: LL('墙上的画是刻出来的。大厅北半边是塞提一世时刻的“凸浮雕”：把人物周围的石头凿低，让人物凸出来；南半边大多是他的儿子拉美西斯二世刻的“凹浮雕”：直接把人物的轮廓往石头里凿。凹浮雕刻得更快，在强烈的阳光下也看得很清楚。',
        'The pictures on the walls are carved. The north half of the hall was done under Seti I in raised relief: the stone around each figure is cut back so the figures stand out. The south half is mostly by his son Ramesses II, in sunk relief: the outlines are cut down into the stone. Sunk relief was quicker to carve and shows up well in strong sunlight.'),
      fact: LL('这些浮雕原来都涂着鲜艳的颜色。抬头看柱顶和横梁，有的地方还留着当年的蓝色、红色和黄色。', 'All these carvings were once brightly painted. Look up at the column tops and beams: in places you can still see the old blue, red and yellow.'),
      look: { at: v(-25.4, 4.5, -56.6), dist: 12, yaw: 0.08, pitch: 0.1, cut: 3.4 } },
    { id: 'obelisk', at: KA.obelisk, icon: '🗼', name: LL('哈特谢普苏特方尖碑', "Hatshepsut's Obelisk"), where: LL('第四、第五塔门之间', 'Between the fourth and fifth pylons'),
      text: LL('这座方尖碑高约 30 米，重量超过 300 吨，是用一整块红色花岗岩，从阿斯旺的采石场运来的。立起它的是女法老哈特谢普苏特。她的铭文说，碑尖原来包着一层闪亮的金银合金。前面庭院里矮一些的那座，是她父亲图特摩斯一世的方尖碑。',
        'This obelisk is about 30 metres tall and weighs more than 300 tonnes: one single piece of red granite brought from the quarries at Aswan. It was raised by Hatshepsut, a woman who ruled as pharaoh. Her inscriptions say its tip was covered in electrum, a shining mix of gold and silver. The shorter obelisk in the court before this one belonged to her father, Thutmose I.'),
      fact: LL('它是埃及现在还站着的最高的古代方尖碑。它的“双胞胎”倒下了，那一座的碑尖如今躺在圣湖边。', 'It is the tallest ancient obelisk still standing in Egypt. Its twin fell, and that one\'s tip now lies beside the Sacred Lake.'),
      look: { at: v(-3, 8, -82.7), dist: 26, yaw: 0.25, pitch: 0.16 } },
    { id: 'boat', at: KA.boat, icon: '⛵', name: LL('圣船殿', 'The Shrine of the Sacred Boat'), where: LL('神庙的中心', 'The heart of the temple'),
      text: LL('这座红色花岗岩小殿里，原来停放着阿蒙神的圣船。它是在亚历山大大帝的同父异母兄弟腓力·阿里达乌斯在位时建的。墙上的浮雕还留着颜色，画着祭司们抬着圣船游行。',
        'This little red-granite shrine once held the sacred boat of Amun. It was built in the reign of Philip Arrhidaeus, the half-brother of Alexander the Great. Its carvings still have some colour, showing priests carrying the boat in procession.'),
      fact: LL('每年的欧佩特节，祭司们抬着阿蒙的圣船，沿着长约 2.7 公里的狮身人面像大道，一直走到卢克索神庙。', 'Every year at the Opet Festival, priests carried Amun\'s boat along an avenue of sphinxes about 2.7 kilometres long, all the way to Luxor Temple.'),
      look: { at: v(-2.2, 1.8, -92.2), dist: 6.5, yaw: 0.1, pitch: 0.15 } },
    { id: 'garden', at: KA.garden, icon: '🌿', name: LL('石头植物园', 'The Botanical Garden'), where: LL('图特摩斯三世的节日大厅', "Thutmose III's Festival Hall"),
      text: LL('图特摩斯三世的节日大厅里，柱子做成帐篷支柱的样子，像一座巨大的石头军帐。大厅后面的小房间，墙上刻满了他远征叙利亚时见到的奇花异草和鸟兽，所以人们叫它“植物园”。',
        'In Thutmose III\'s Festival Hall the columns are shaped like tent poles, as if the hall were a giant stone army tent. In a small room behind it, the walls are covered with the unusual plants, birds and animals he saw on his campaigns in Syria, so people call it the "Botanical Garden".'),
      fact: LL('这些浮雕就像一本 3400 多年前的自然图鉴。有些植物，科学家到今天还在猜它们到底是什么。', 'The carvings are like a nature guidebook from more than 3,400 years ago. Scientists still argue about what some of the plants are!'),
      look: { at: v(-8.8, 1.8, -118.1), dist: 6, yaw: PI / 2, pitch: 0.12 } },
    { id: 'lake', at: KA.lake, icon: '🪲', name: LL('圣湖和大圣甲虫', 'The Sacred Lake and the Giant Scarab'), where: LL('神庙南边', 'South of the temple'),
      text: LL('祭司们每天进神庙前，都要先在圣湖里洗净身体。湖边的石座上有一只巨大的圣甲虫雕像，是阿蒙霍特普三世献给太阳神的。今天的游客喜欢绕着它走几圈，祈求好运。',
        'Priests washed in the Sacred Lake to make themselves pure before entering the temple each day. Beside it, a giant stone scarab beetle on a pedestal was given to the sun god by Amenhotep III. Visitors today like to walk around it for good luck.'),
      fact: LL('圣甲虫就是蜣螂，也叫屎壳郎。它推着粪球走，埃及人觉得这就像太阳神每天推着太阳越过天空。', 'The scarab is a dung beetle. It rolls a ball of dung along, and Egyptians thought of the sun god rolling the sun across the sky each day.'),
      look: { at: v(32, 0.5, -61), dist: 20, yaw: 0.62, pitch: 0.5 } },
  ],
  place: LL('卡纳克神庙', 'Karnak Temple'), goal: LL('找出卡纳克神庙的 9 个秘密', 'Find the 9 secrets of Karnak'), done: LL('你找到了卡纳克神庙的全部秘密！', 'You found every secret of Karnak!'),
  leave: LL('离开神庙', 'Leave the temple'), map: LL('看全景', 'Whole temple'), exitName: LL('出口', 'Way out'), exitSub: LL('回到卢克索', 'Back out to Luxor'),
  welcome: LL('欢迎来到卡纳克神庙！它是古埃及最大的神庙群，建了大约 2000 年。找出里面的 9 个秘密吧，左边的“带我去”会带路。', 'Welcome to Karnak, the biggest temple of ancient Egypt, built over about 2,000 years! Find its 9 secrets: "Take me there" on the left shows the way.'),
  welcomeBack: LL('欢迎回到卡纳克神庙！', 'Welcome back to Karnak!'),
  win: LL('太厉害了！你找到了卡纳克神庙的全部 9 个秘密！+10 梦想值', 'Brilliant! You found all 9 secrets of Karnak! +10 Dream Points'),
  start: { dir: v(0, 0, -1), yaw: PI, t: 2 }, view: { yaw: PI / 2 - 0.35, pitch: 0.26, dist: 8 }, swoop: { cy: PI / 2 + 0.4, cp: 0.4 },
  over: v(6, 0, -49), overD: 110, mapFit: 70, mapPitch: 0.95, mapYaw: PI / 2 + 0.25, maxDist: 60,
  sub: p => (p.z < -0.5 ? LL(`进门 ${Math.round(-p.z * 2)} 米`, `${Math.round(-p.z * 2)} m inside`) : LL('神庙门前', 'In front of the temple')),
  build: buildKarnak,
};

// the task list's tag beside each place: how far in it is, in metres
for (const [P, k] of [[ABU, 1], [NEF, 1], [PHI, 1], [KAR, 2]]) for (const s of P.spots) s.h = `${Math.max(0, Math.round(-s.at.z * k))} m`;

export function createTemples(ctx) {
  return { karnak: createInterior(ctx, KAR), philae: createInterior(ctx, PHI), abusimbel: createInterior(ctx, ABU), nefertari: createInterior(ctx, NEF) };
}
