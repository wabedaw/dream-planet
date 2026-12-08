// The Wonder Door (任意门): a door standing on the grass beside the path where every explorer starts. Open it and you
// step out into space, where the planets the door can reach float in a ring: Singapore and Egypt, which you can travel
// between, and five more that are still being built ("coming soon"). Drag, tap a planet or use the arrow keys to turn the ring.
import * as THREE from './three.js';
import { P, box, cyl, sph, rod, glowMat, signMat, bake, canvasTex, live } from './builds.js';
import { mat } from './toon.js';
import { orient } from './sphere.js';
import { PLANET, READY } from './planet.js';
import { LL } from './i18n.js';

const V3 = THREE.Vector3;
const TAU = Math.PI * 2, DEG = Math.PI / 180;

// ---------- small shapes ----------
// an arch-topped outline, w wide, straight sides h high, a half circle on top; its origin is the middle of the bottom edge
function archShape(w, h) {
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h); s.absarc(0, h, r, 0, Math.PI, false); s.lineTo(-r, 0);
  return s;
}
function starShape(r1, r2, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}
const dotTex = () => canvasTex(32, 32, (x, w) => {
  const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, w);
});
// the swirl you see through the open door
const swirlTex = () => canvasTex(256, 256, (x, w) => {
  const c = w / 2;
  const g = x.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, '#fffbe8'); g.addColorStop(0.16, '#ffd9f3'); g.addColorStop(0.42, '#9a83ff'); g.addColorStop(0.75, '#3a3a9c'); g.addColorStop(1, '#1a1d5c');
  x.fillStyle = g; x.fillRect(0, 0, w, w);
  x.lineCap = 'round';
  for (let arm = 0; arm < 6; arm++) {
    x.beginPath();
    for (let t = 0; t <= 1.001; t += 0.02) {
      const a = arm / 6 * TAU + t * 4.6, r = 6 + t * c * 1.1;
      const px = c + Math.cos(a) * r, py = c + Math.sin(a) * r;
      t ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.strokeStyle = arm % 2 ? 'rgba(255,255,255,.32)' : 'rgba(255,214,250,.28)'; x.lineWidth = 9; x.stroke();
  }
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(r() * w, r() * w, 0.6 + r() * 1.8, 0, TAU); x.fill(); }
});

// ---------- the door on the planet ----------
const OPEN_W = 1.06, OPEN_H = 2.1, BASE_H = 0.16;
function buildDoor() {
  const g = new THREE.Group();
  const CREAM = '#f7f0df', GOLD = '#e2b54e', STONE = '#d6cebd';
  // a round stone base with a step at the front
  P(g, cyl(1.1, 1.2, BASE_H, 32), STONE, 0, BASE_H / 2, 0);
  P(g, cyl(0.98, 1.0, 0.03, 32), '#e9e2d2', 0, BASE_H + 0.015, 0);
  P(g, box(1.4, 0.08, 0.42), STONE, 0, 0.04, 1.22);
  // the frame: two pillars and a half-round arch, cream with gold bands, and a thin gold line round the opening
  for (const s of [-1, 1]) {
    const x = s * (OPEN_W / 2 + 0.1);
    P(g, box(0.2, OPEN_H, 0.3), CREAM, x, BASE_H + OPEN_H / 2, 0);
    P(g, box(0.27, 0.12, 0.37), GOLD, x, BASE_H + 0.06, 0);
    P(g, box(0.25, 0.08, 0.35), GOLD, x, BASE_H + OPEN_H - 0.04, 0);
    P(g, box(0.025, OPEN_H, 0.03), GOLD, s * (OPEN_W / 2 + 0.005), BASE_H + OPEN_H / 2, 0.15);
  }
  P(g, new THREE.TorusGeometry(OPEN_W / 2 + 0.1, 0.1, 10, 30, Math.PI), CREAM, 0, BASE_H + OPEN_H, 0, { s: [1, 1, 1.5] });
  P(g, new THREE.TorusGeometry(OPEN_W / 2 + 0.005, 0.016, 6, 30, Math.PI), GOLD, 0, BASE_H + OPEN_H, 0.15);
  // a little signpost beside it
  P(g, cyl(0.035, 0.04, 0.95, 8), '#8a6a4a', 1.12, 0.48, 0.72);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.32), signMat(LL('任意门', 'Wonder Door'), { bg: '#2c3184', fg: '#ffe27a', aspect: 0.9 / 0.32, glow: 0.4 }));
  sg.position.set(1.12, 1.04, 0.76); sg.rotation.y = -0.3; g.add(sg);

  // the door itself swings on a hinge on its left edge: deep blue with a raised panel, gold stars and a round knob
  const hinge = live(new THREE.Group());
  hinge.position.set(-OPEN_W / 2, BASE_H, 0.02);
  g.add(hinge);
  const leaf = new THREE.ExtrudeGeometry(archShape(OPEN_W - 0.02, OPEN_H), { depth: 0.08, bevelEnabled: false, curveSegments: 20 });
  leaf.translate(OPEN_W / 2, 0, -0.04);
  P(hinge, leaf, '#33388f');
  const inset = new THREE.ExtrudeGeometry(archShape(OPEN_W - 0.3, OPEN_H - 0.45), { depth: 0.03, bevelEnabled: false, curveSegments: 16 });
  inset.translate(OPEN_W / 2, 0.22, 0.04);
  P(hinge, inset, '#4148b0');
  const STAR = glowMat('#ffd45c', 0.55);
  const star = new THREE.ExtrudeGeometry(starShape(0.075, 0.032), { depth: 0.02, bevelEnabled: false });
  for (const [x, y, s] of [[0.32, 2.05, 1], [0.7, 2.38, 0.75], [0.52, 1.62, 0.6], [0.78, 1.86, 0.7], [0.3, 2.5, 0.55], [0.5, 2.62, 0.5]]) P(hinge, star, STAR, x, y, 0.07, { s });
  for (const z of [0.09, -0.09]) P(hinge, sph(0.055, 12, 8), GOLD, OPEN_W - 0.17, 1.02, z);

  // the swirl behind the door, only there while it is open; its texture is mapped square so the swirl stays round
  const swirlGeo = new THREE.ShapeGeometry(archShape(OPEN_W, OPEN_H), 24);
  const top = OPEN_H + OPEN_W / 2, pos = swirlGeo.attributes.position, uv = swirlGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / top + 0.5, pos.getY(i) / top);
  const swirlT = swirlTex();
  swirlT.center.set(0.5, 0.5);
  const swirl = live(new THREE.Mesh(swirlGeo, new THREE.MeshBasicMaterial({ map: swirlT, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })));
  swirl.position.set(0, BASE_H, -0.03); swirl.visible = false;
  g.add(swirl);

  // a glowing star on top that turns slowly
  const crownGeo = new THREE.ExtrudeGeometry(starShape(0.22, 0.1), { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }).center();
  const crown = live(new THREE.Mesh(crownGeo, glowMat('#ffd84f', 0.85)));
  crown.position.set(0, BASE_H + top + 0.42, 0);
  g.add(crown);

  // sparkles drifting up round the door
  const N = 34, sp = new Float32Array(N * 3), seeds = [];
  for (let i = 0; i < N; i++) {
    const a = Math.random() * TAU, r = 0.75 + Math.random() * 0.6;
    seeds.push({ a, r, v: 0.25 + Math.random() * 0.35 });
    sp.set([Math.cos(a) * r, Math.random() * 3.4, Math.sin(a) * r], i * 3);
  }
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparks = live(new THREE.Points(sgeo, new THREE.PointsMaterial({ map: dotTex(), color: '#ffe9a0', size: 0.17, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  sparks.frustumCulled = false;
  g.add(sparks);

  bake(g);
  return { g, hinge, swirl, swirlT, crown, sparks, seeds };
}

// ---------- the planets in space ----------
const PR = 1.5;
const _n = new V3(), _f = new V3(), _w = new V3(), _m4 = new THREE.Matrix4();
// stand obj on the planet's surface at a latitude and longitude (degrees; longitude 0 faces +z), turned by yaw
function onSurf(g, obj, lat, lon, lift = 0, yaw = 0) {
  const la = lat * DEG, lo = lon * DEG;
  _n.set(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
  _f.set(0, 1, 0).addScaledVector(_n, -_n.y);
  if (_f.lengthSq() < 1e-6) _f.set(0, 0, 1);
  _f.normalize();
  _w.crossVectors(_n, _f);
  const fz = _f.clone().multiplyScalar(Math.cos(yaw)).addScaledVector(_w, Math.sin(yaw));
  obj.quaternion.setFromRotationMatrix(_m4.makeBasis(new V3().crossVectors(_n, fz), _n, fz));
  obj.position.copy(_n).multiplyScalar(PR + lift);
  g.add(obj);
  return obj;
}
const grp = build => { const g = new THREE.Group(); build(g); return g; };
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const tree = (leaf = '#4f9b3f', k = 1) => grp(g => {
  P(g, cyl(0.014 * k, 0.02 * k, 0.09 * k, 6), '#7a5a3a', 0, 0.045 * k, 0);
  P(g, sph(0.07 * k, 10, 8), leaf, 0, 0.12 * k, 0);
});
function trees(g, n, seed, leaf, avoid = () => false, k = 1) {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) {
    const lat = -55 + r() * 110, lon = r() * 360;
    if (avoid(lat, lon)) { i--; continue; }
    onSurf(g, tree(leaf, k * (0.8 + r() * 0.5)), lat, lon, -0.01);
  }
}
const near = (a, b, d) => (la, lo) => Math.abs(la - a) < d && Math.abs(((lo - b + 540) % 360) - 180) < d * 1.4;
const any = (...fs) => (la, lo) => fs.some(f => f(la, lo));
const band = (g, color, tilt, r = PR + 0.004, tube = 0.05) => P(g, new THREE.TorusGeometry(r, tube, 6, 72), color, 0, 0, 0, { rx: Math.PI / 2 + tilt });

const BUILD = {
  // Singapore: the river round the middle, the three hotel towers with the ship on top, the wheel, the purple tree towers
  sg(g) {
    P(g, sph(PR, 48, 32), '#78c257');
    band(g, '#4aa6d6', 0.45);
    onSurf(g, grp(h => {
      for (const x of [-0.13, 0, 0.13]) P(h, box(0.085, 0.5, 0.12), '#e8eef2', x, 0.25, 0);
      P(h, box(0.46, 0.04, 0.12), '#d4dde2', 0.02, 0.52, 0);
    }), 14, -8);
    onSurf(g, grp(h => {
      P(h, new THREE.TorusGeometry(0.2, 0.014, 6, 28), '#f4f6f8', 0, 0.26, 0);
      for (const s of [-1, 1]) rod(h, new V3(s * 0.08, 0, 0), new V3(0, 0.26, 0), 0.012, '#c9d2d8');
    }), 30, 40);
    onSurf(g, grp(h => {
      for (const [x, z, k] of [[0, 0, 1], [0.13, 0.06, 0.8], [-0.12, 0.05, 0.7]]) {
        P(h, new THREE.ConeGeometry(0.075 * k, 0.32 * k, 8), '#9b5bb3', x, 0.16 * k, z, { rx: Math.PI });
        P(h, cyl(0.09 * k, 0.07 * k, 0.03, 10), '#5fae4a', x, 0.33 * k, z);
      }
    }), -8, 60);
    onSurf(g, grp(h => { for (const [x, c, hh] of [[-0.12, '#f2c87a', 0.2], [0, '#9cc7e0', 0.26], [0.12, '#f4a38a', 0.18]]) P(h, box(0.1, hh, 0.07), c, x, hh / 2, 0); }), 40, 120);
    onSurf(g, grp(h => { P(h, sph(0.12, 14, 10), '#cfeae8', 0, 0.02, 0, { s: [1, 0.55, 1] }); P(h, cyl(0.02, 0.02, 0.1, 8), '#9bd0e8', 0, 0.12, 0); }), -30, 200);
    trees(g, 26, 3, '#3f8f3a', any(near(14, -8, 16), near(30, 40, 14), near(-8, 60, 14), near(40, 120, 14), near(-30, 200, 12)));
  },
  // Egypt: sand, the Nile with green banks, three pyramids, the Sphinx and palms
  eg(g) {
    P(g, sph(PR, 48, 32), '#e6c27a');
    band(g, '#9cc25a', -0.35, PR - 0.07, 0.13);
    band(g, '#3f9fd6', -0.35, PR - 0.005, 0.075);
    for (const [lat, lon, r, h] of [[18, -14, 0.33, 0.44], [10, 6, 0.27, 0.36], [24, 16, 0.19, 0.26]]) {
      onSurf(g, grp(q => P(q, new THREE.ConeGeometry(r, h, 4), '#ddae58', 0, h / 2, 0, { ry: Math.PI / 4 })), lat, lon, -0.02);
    }
    onSurf(g, grp(q => {
      const C = '#cf9f55';
      P(q, box(0.09, 0.08, 0.24), C, 0, 0.04, -0.02);
      P(q, box(0.08, 0.09, 0.08), C, 0, 0.12, 0.11);
      P(q, box(0.1, 0.05, 0.03), '#3e6fa8', 0, 0.14, 0.09);
      for (const s of [-1, 1]) P(q, box(0.03, 0.025, 0.1), C, s * 0.03, 0.012, 0.14);
    }), -2, 34, -0.01, -0.5);
    const r = rnd(9);
    for (let i = 0; i < 9; i++) {
      const lat = -40 + r() * 40, lon = -60 + r() * 140;
      onSurf(g, grp(q => {
        P(q, cyl(0.011, 0.016, 0.24, 6), '#8a6a3e', 0, 0.12, 0, { rz: 0.08 });
        for (let k = 0; k < 5; k++) P(q, box(0.15, 0.012, 0.04), '#4f9f3a', Math.cos(k / 5 * TAU) * 0.06, 0.23, Math.sin(k / 5 * TAU) * 0.06, { ry: -k / 5 * TAU, rz: -0.35 });
      }), lat, lon, -0.01);
    }
  },
  // China: the Great Wall winding over the hills, a red pagoda, a panda in the bamboo
  cn(g) {
    P(g, sph(PR, 48, 32), '#86c468');
    for (let lon = -100; lon <= 100; lon += 5) {
      const lat = 24 + 9 * Math.sin(lon * 3 * DEG), slope = 27 * Math.cos(lon * 3 * DEG);
      const yaw = Math.atan2(-Math.cos(lat * DEG), slope);   // along the wall: east = cos(lat) per degree, north = slope
      onSurf(g, grp(q => P(q, box(0.05, 0.065, 0.13), '#b9a888', 0, 0.03, 0)), lat, lon, -0.01, yaw);
      if (lon % 25 === 0) onSurf(g, grp(q => { P(q, box(0.09, 0.12, 0.09), '#a89676', 0, 0.06, 0); P(q, box(0.1, 0.02, 0.1), '#8c7a5c', 0, 0.13, 0); }), lat, lon, -0.01, yaw);
    }
    onSurf(g, grp(q => {
      for (let i = 0; i < 5; i++) {
        const y = i * 0.1, k = 1 - i * 0.13;
        P(q, cyl(0.075 * k, 0.08 * k, 0.07, 8), '#c8453c', 0, y + 0.035, 0);
        P(q, new THREE.ConeGeometry(0.15 * k, 0.05, 8), '#2f5a4a', 0, y + 0.085, 0);
      }
      P(q, new THREE.ConeGeometry(0.018, 0.09, 6), '#e2b54e', 0, 0.54, 0);
    }), 4, 40, -0.01);
    onSurf(g, grp(q => {
      const W = '#f8f8f4', B = '#25262b';
      P(q, sph(0.085, 14, 10), W, 0, 0.08, 0, { s: [1, 0.95, 1.1] });
      P(q, sph(0.062, 14, 10), W, 0, 0.18, 0.05);
      for (const s of [-1, 1]) {
        P(q, sph(0.022, 8, 6), B, s * 0.045, 0.235, 0.04);
        P(q, sph(0.017, 8, 6), B, s * 0.024, 0.19, 0.1, { s: [1, 1.3, 0.6] });
        P(q, sph(0.032, 8, 6), B, s * 0.075, 0.1, 0.06);
        P(q, sph(0.034, 8, 6), B, s * 0.05, 0.03, -0.03);
      }
      P(q, sph(0.012, 6, 4), B, 0, 0.175, 0.112);
    }), -6, -22, -0.01, 0.4);
    const r = rnd(5);
    for (let i = 0; i < 14; i++) {
      const lat = -22 + r() * 22, lon = -60 + r() * 30;
      onSurf(g, grp(q => { const h = 0.22 + r() * 0.16; P(q, cyl(0.01, 0.011, h, 6), '#6fb84a', 0, h / 2, 0); P(q, box(0.06, 0.006, 0.02), '#5aa83c', 0.03, h * 0.8, 0, { rz: 0.4 }); }), lat, lon, -0.01);
    }
    trees(g, 18, 11, '#4a9a3c', any(near(24, 0, 12), near(4, 40, 12), near(-10, -40, 22)));
  },
  // the USA: the Statue of Liberty holding up her torch, a cluster of skyscrapers, a red canyon
  us(g) {
    P(g, sph(PR, 48, 32), '#84bd5c');
    onSurf(g, grp(q => {
      const G = '#6fb8a2';
      P(q, box(0.17, 0.12, 0.17), '#c9c0ae', 0, 0.06, 0);
      P(q, box(0.12, 0.1, 0.12), '#bdb4a2', 0, 0.17, 0);
      P(q, new THREE.ConeGeometry(0.07, 0.32, 10), G, 0, 0.38, 0);
      P(q, sph(0.042, 10, 8), G, 0, 0.56, 0);
      for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.32; P(q, new THREE.ConeGeometry(0.008, 0.05, 4), G, Math.sin(a) * 0.04, 0.6 + Math.cos(a) * 0.02, 0.01, { rz: -a }); }
      rod(q, new V3(0.04, 0.48, 0), new V3(0.075, 0.66, 0), 0.014, G);
      P(q, cyl(0.016, 0.01, 0.04, 8), '#d8b04a', 0.078, 0.68, 0);
      P(q, sph(0.026, 10, 8), glowMat('#ffc94d', 0.9), 0.078, 0.715, 0, { s: [1, 1.4, 1] });
      P(q, box(0.05, 0.07, 0.015), G, -0.055, 0.42, 0.035, { rz: 0.2 });
    }), 12, -16, -0.01);
    onSurf(g, grp(q => {
      for (const [x, z, h, c] of [[0, 0, 0.55, '#7f9bb9'], [0.11, 0.04, 0.4, '#a9bdd2'], [-0.1, 0.05, 0.36, '#6c87a6'], [0.05, -0.1, 0.46, '#93aac4'], [-0.08, -0.08, 0.3, '#b9c9da']]) P(q, box(0.085, h, 0.085), c, x, h / 2, z);
      P(q, cyl(0.004, 0.006, 0.12, 4), '#d8dee6', 0, 0.61, 0);
    }), 26, 30, -0.01);
    const r = rnd(4);
    for (let i = 0; i < 7; i++) {
      const lat = -30 + r() * 22, lon = 60 + r() * 50, k = 0.7 + r() * 0.6;
      onSurf(g, grp(q => {
        P(q, cyl(0.12 * k, 0.15 * k, 0.07 * k, 7), '#b85230', 0, 0.035 * k, 0);
        P(q, cyl(0.1 * k, 0.12 * k, 0.07 * k, 7), '#d8723f', 0, 0.105 * k, 0);
        P(q, cyl(0.08 * k, 0.1 * k, 0.05 * k, 7), '#e8935a', 0, 0.165 * k, 0);
      }), lat, lon, -0.02);
    }
    trees(g, 20, 21, '#3f8f3a', any(near(12, -16, 12), near(26, 30, 12), near(-20, 85, 30)));
  },
  // France: the Eiffel Tower, the Arc de Triomphe and rows of lavender
  fr(g) {
    P(g, sph(PR, 48, 32), '#8ac66a');
    onSurf(g, grp(q => {
      const B = '#8a6b4e', c = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
      for (const [x, z] of c) rod(q, new V3(x * 0.13, 0, z * 0.13), new V3(x * 0.04, 0.3, z * 0.04), 0.012, B);
      for (const [x, z] of c) rod(q, new V3(x * 0.04, 0.3, z * 0.04), new V3(0, 0.66, 0), 0.008, B);
      P(q, box(0.19, 0.022, 0.19), B, 0, 0.12, 0);
      P(q, box(0.1, 0.02, 0.1), B, 0, 0.3, 0);
      P(q, box(0.05, 0.016, 0.05), B, 0, 0.5, 0);
      P(q, cyl(0.004, 0.006, 0.09, 4), B, 0, 0.7, 0);
    }), 16, 0, -0.01);
    onSurf(g, grp(q => {
      const C = '#e6dcc2';
      for (const s of [-1, 1]) P(q, box(0.06, 0.16, 0.08), C, s * 0.065, 0.08, 0);
      P(q, box(0.2, 0.07, 0.085), C, 0, 0.195, 0);
    }), -10, 38, -0.01, 0.3);
    onSurf(g, grp(q => {
      for (let i = 0; i < 7; i++) P(q, box(0.42, 0.035, 0.035), i % 2 ? '#a184da' : '#8e6fcc', 0, 0.015, -0.18 + i * 0.06);
    }), 36, -44, -0.01, 0.2);
    trees(g, 22, 8, '#4a9a3c', any(near(16, 0, 12), near(-10, 38, 10), near(36, -44, 14)));
  },
  // Japan: snowy Mount Fuji, a red torii gate, cherry trees in blossom
  jp(g) {
    P(g, sph(PR, 48, 32), '#86c468');
    onSurf(g, grp(q => {
      P(q, new THREE.ConeGeometry(0.5, 0.5, 28), '#6d84b0', 0, 0.25, 0);
      P(q, new THREE.ConeGeometry(0.215, 0.2, 28), '#ffffff', 0, 0.401, 0);
    }), 18, 6, -0.04);
    onSurf(g, grp(q => {
      const Rd = '#d8402f';
      for (const s of [-1, 1]) P(q, cyl(0.016, 0.019, 0.24, 8), Rd, s * 0.09, 0.12, 0);
      P(q, box(0.31, 0.022, 0.04), '#2e2a2a', 0, 0.255, 0);
      P(q, box(0.27, 0.024, 0.035), Rd, 0, 0.232, 0);
      P(q, box(0.22, 0.018, 0.026), Rd, 0, 0.18, 0);
    }), -8, -36, -0.01, 0.5);
    const r = rnd(13);
    for (let i = 0; i < 16; i++) {
      let lat, lon;
      do { lat = -50 + r() * 100; lon = r() * 360; } while (near(18, 6, 18)(lat, lon) || near(-8, -36, 8)(lat, lon));
      onSurf(g, grp(q => {
        P(q, cyl(0.012, 0.018, 0.1, 6), '#7a5040', 0, 0.05, 0);
        P(q, sph(0.07, 10, 8), i % 3 ? '#f6a9c4' : '#f9c6d8', 0, 0.13, 0);
        P(q, sph(0.045, 8, 6), '#f8bcd2', 0.045, 0.1, 0.02);
      }), lat, lon, -0.01);
    }
  },
  // Australia: red outback with green coasts, Uluru, the Opera House's white shells, a kangaroo
  au(g) {
    P(g, sph(PR, 48, 32), '#d9925a');
    const r = rnd(17);
    for (let i = 0; i < 9; i++) onSurf(g, grp(q => P(q, sph(0.42 + r() * 0.2, 14, 8), '#86bd5e', 0, 0, 0, { s: [1, 0.06, 1] })), -10 + r() * 70, 20 + r() * 140, -0.01);
    onSurf(g, grp(q => P(q, sph(0.2, 18, 12), '#c4552f', 0, 0.03, 0, { s: [1.5, 0.48, 0.85] })), 2, -6, -0.02);
    onSurf(g, grp(q => {
      P(q, box(0.4, 0.04, 0.22), '#d6c6a6', 0, 0.02, 0);
      const shell = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI, 0, Math.PI / 2);
      const W = mat('#f6f3ea', { side: THREE.DoubleSide });
      for (const [x, k] of [[-0.12, 0.14], [0, 0.12], [0.11, 0.09]]) P(q, shell, W, x, 0.04, 0, { s: [k * 0.7, k * 1.5, k], ry: Math.PI / 2, rz: -0.25 });
    }), 30, 46, -0.01, 0.6);
    onSurf(g, grp(q => {
      const K = '#b97a4a';
      P(q, sph(0.06, 12, 8), K, 0, 0.1, 0, { s: [0.85, 1.15, 1.1], rx: -0.35 });
      P(q, sph(0.035, 10, 8), K, 0, 0.19, 0.05);
      for (const s of [-1, 1]) {
        P(q, new THREE.ConeGeometry(0.012, 0.05, 6), K, s * 0.015, 0.23, 0.04);
        P(q, box(0.025, 0.015, 0.09), K, s * 0.035, 0.008, 0.02);
      }
      rod(q, new V3(0, 0.07, -0.05), new V3(0, 0.01, -0.2), 0.018, K);
    }), -14, -38, -0.01, 0.8);
    trees(g, 10, 31, '#5f9a4a', any(near(2, -6, 14), near(30, 46, 12), near(-14, -38, 10)), 1.1);
  },
};

const PLANETS = [
  { id: 'sg', glow: '#8fe3ff', name: LL('梦想星球 · 新加坡', 'Dream Planet · Singapore'), short: LL('新加坡', 'Singapore'),
    sights: [LL('鱼尾狮', 'Merlion'), LL('滨海湾', 'Marina Bay'), LL('8 个职业', '8 careers')],
    text: LL('花园城市里有 8 个职业中心：机场、医院、小贩中心……都等着你去体验。', 'A garden city with 8 career centres: an airport, a hospital, a hawker centre and more.') },
  { id: 'eg', glow: '#ffd98a', name: LL('梦想星球 · 埃及', 'Dream Planet · Egypt'), short: LL('埃及', 'Egypt'),
    sights: [LL('金字塔', 'Pyramids'), LL('尼罗河', 'River Nile'), LL('8 个职业', '8 careers')],
    text: LL('在帝王谷当考古学家，在红海研究珊瑚，带大船穿过苏伊士运河，在绿洲种椰枣，还能看懂象形文字！', 'Dig in the Valley of the Kings, study Red Sea corals, guide big ships through the Suez Canal, grow dates in an oasis and read hieroglyphs!') },
  { id: 'cn', glow: '#ffb0a0', name: LL('中国星球', 'China Planet'), short: LL('中国', 'China'),
    sights: [LL('长城', 'Great Wall'), LL('大熊猫', 'Giant pandas'), LL('宝塔', 'Pagodas')],
    text: LL('登上长城看风景，到竹林里拜访大熊猫。', 'Walk along the Great Wall and visit pandas in the bamboo forest.') },
  { id: 'us', glow: '#a8d4ff', name: LL('美国星球', 'USA Planet'), short: LL('美国', 'USA'),
    sights: [LL('自由女神像', 'Statue of Liberty'), LL('摩天大楼', 'Skyscrapers'), LL('大峡谷', 'Grand Canyon')],
    text: LL('看看高举火炬的自由女神像，走进红色的大峡谷。', 'Meet the Statue of Liberty and hike into the red Grand Canyon.') },
  { id: 'fr', glow: '#d2b8ff', name: LL('法国星球', 'France Planet'), short: LL('法国', 'France'),
    sights: [LL('埃菲尔铁塔', 'Eiffel Tower'), LL('凯旋门', 'Arc de Triomphe'), LL('薰衣草田', 'Lavender fields')],
    text: LL('爬上埃菲尔铁塔，闻一闻紫色的薰衣草田。', 'Climb the Eiffel Tower and smell the purple lavender fields.') },
  { id: 'jp', glow: '#ffc4dc', name: LL('日本星球', 'Japan Planet'), short: LL('日本', 'Japan'),
    sights: [LL('富士山', 'Mount Fuji'), LL('鸟居', 'Torii gates'), LL('樱花', 'Cherry blossoms')],
    text: LL('远看白雪盖顶的富士山，在樱花树下野餐。', 'Gaze at snowy Mount Fuji and picnic under the cherry blossoms.') },
  { id: 'au', glow: '#ffc08a', name: LL('澳大利亚星球', 'Australia Planet'), short: LL('澳大利亚', 'Australia'),
    sights: [LL('悉尼歌剧院', 'Sydney Opera House'), LL('乌鲁鲁巨石', 'Uluru'), LL('袋鼠', 'Kangaroos')],
    text: LL('看看像贝壳一样的歌剧院，在红色巨石旁边看日落。', 'See the shell-shaped Opera House and watch the sunset at Uluru.') },
];
const NP = PLANETS.length;
// the planet you are on, and the ones the door can already take you to
for (const p of PLANETS) { p.home = p.id === PLANET; p.ready = READY.includes(p.id); }
const HOME = PLANETS.findIndex(p => p.home);

function buildSpace() {
  const scene = new THREE.Scene();
  scene.background = canvasTex(2, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0b1036'); g.addColorStop(0.55, '#1b1d56'); g.addColorStop(1, '#2c1e52');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  scene.fog = new THREE.Fog('#171b4c', 12, 30);
  scene.add(new THREE.HemisphereLight('#dfe6ff', '#3a2f6a', 1.7));
  const sun = new THREE.DirectionalLight('#fff1dc', 2.4); sun.position.set(-4, 6, 8); scene.add(sun);
  // stars all round, and three faint clouds of colour far behind
  const N = 1300, p = new Float32Array(N * 3), c = new Float32Array(N * 3), col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const y = Math.random() * 2 - 1, rr = Math.sqrt(1 - y * y), a = Math.random() * TAU, d = 150;
    p.set([Math.cos(a) * rr * d, y * d, Math.sin(a) * rr * d], i * 3);
    col.set(['#ffffff', '#fff2cf', '#cfe0ff', '#ffd6f0'][i % 4]).multiplyScalar(0.5 + Math.random() * 0.5);
    c.set([col.r, col.g, col.b], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(p, 3)); sg.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false }));
  stars.frustumCulled = false;
  scene.add(stars);
  const dot = dotTex();
  for (const [x, y, z, cc, s] of [[-60, 30, -120, '#6a4cff', 150], [70, -10, -130, '#ff5fa8', 120], [10, 55, -140, '#2fd0ff', 110]]) {
    const n = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: cc, opacity: 0.16, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    n.position.set(x, y, z); n.scale.setScalar(s); scene.add(n);
  }
  // the planets: each one sits in a holder (its place on the ring), tilted a little towards the camera, spinning slowly
  const planets = PLANETS.map((def, i) => {
    const holder = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group();
    tilt.rotation.x = 0.32;
    holder.add(tilt); tilt.add(spin);
    BUILD[def.id](spin);
    bake(spin);
    spin.rotation.y = -0.4;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: def.glow, opacity: 0.45, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(PR * 3.3); halo.renderOrder = -1;
    holder.add(halo);
    holder.userData.i = i;
    scene.add(holder);
    return { def, holder, spin, halo };
  });
  return { scene, planets };
}

// ---------- the overlay over space: title, the chosen planet's card, arrows, a tag under every planet ----------
const ARROW = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function buildUI() {
  const el = document.createElement('section');
  el.id = 'portal';
  el.className = 'hidden';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', LL('任意门：星际地图', 'Wonder Door: star map'));
  el.innerHTML = `
    <div class="pt-stage" id="ptStage"></div>
    <div class="pt-tags" id="ptTags" aria-hidden="true"></div>
    <header class="pt-top">
      <p class="pt-kicker">${LL('任意门', 'Wonder Door')}</p>
      <h2>${LL('想去哪个星球？', 'Where shall we go?')}</h2>
      <p class="pt-hint">${LL('拖动画面、点一点星球，或者按 ← → 键', 'Drag, tap a planet, or press ← →')}</p>
    </header>
    <button class="pt-x" id="ptClose" aria-label="${LL('关上任意门，回到梦想星球', 'Close the Wonder Door and go back')}">×</button>
    <button class="pt-arrow left" id="ptPrev" aria-label="${LL('上一个星球', 'Previous planet')}">${ARROW(0)}</button>
    <button class="pt-arrow right" id="ptNext" aria-label="${LL('下一个星球', 'Next planet')}">${ARROW(1)}</button>
    <div class="pt-card" id="ptCard" aria-live="polite"></div>`;
  document.body.appendChild(el);
  const tags = PLANETS.map((def, i) => {
    const t = document.createElement('button');
    t.className = 'pt-tag' + (def.home ? ' home' : def.ready ? ' ready' : '');
    t.innerHTML = `<b>${def.short}</b><small>${def.home ? LL('你在这里', 'You are here') : def.ready ? LL('可以去啦', 'Open') : LL('敬请期待', 'Coming soon')}</small>`;
    t.dataset.i = i;
    el.querySelector('#ptTags').appendChild(t);
    return t;
  });
  return { el, tags };
}

export function createPortal({ scene: world, renderer, sfx, onBack, onTravel, door: DOOR }) {
  const door = buildDoor();
  orient(door.g, DOOR.dir, DOOR.facing, 0);
  world.add(door.g);

  const space = buildSpace();
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 400);
  const ui = buildUI();
  const $ = s => ui.el.querySelector(s);

  let active = false, openK = 0, opening = 0, sel = 0, at = 0, bump = 0, T = 0, msgT = 0;
  const wrap = i => ((i % NP) + NP) % NP;

  function card() {
    const def = PLANETS[wrap(sel)];
    $('#ptCard').innerHTML = `
      <span class="pt-badge ${def.home ? 'home' : def.ready ? 'ready' : 'soon'}">${def.home ? LL('你在这里', 'You are here') : def.ready ? LL('✨ 可以出发啦', '✨ Ready to visit') : LL('🚧 建造中 · 敬请期待', '🚧 Being built · Coming soon')}</span>
      <h3>${def.name}</h3>
      <ul class="pt-sights">${def.sights.map(s => `<li>${s}</li>`).join('')}</ul>
      <p class="pt-text">${def.text}</p>
      <p class="pt-msg" id="ptMsg"></p>
      <button class="btn ${def.home || def.ready ? 'lime' : 'pt-soon'} big" id="ptGo">${def.home ? LL(`回到${def.short}`, `Back to ${def.short}`) : def.ready ? LL(`出发去${def.short}`, `Take me to ${def.short}`) : LL('敬请期待', 'Coming soon')}</button>
      <div class="pt-dots">${PLANETS.map((p, i) => `<i class="${i === wrap(sel) ? 'on' : ''}"></i>`).join('')}</div>`;
    $('#ptGo').addEventListener('click', go);
    ui.tags.forEach((t, i) => t.classList.toggle('sel', i === wrap(sel)));
    ui.el.style.setProperty('--ptc', $('#ptCard').offsetHeight + 'px');
  }
  function choose(i) {
    if (i === sel) return;
    sel = i; sfx.click(); card();
  }
  // the chosen planet's button: home takes you back, a ready planet takes you there; the others are still being built
  function go() {
    const def = PLANETS[wrap(sel)];
    if (def.home) { onBack(); return; }
    if (def.ready) { sfx.good(); onTravel(def); return; }
    sfx.pop();
    bump = 1;
    const m = $('#ptMsg');
    m.textContent = LL(`${def.short}星球还在建造中，敬请期待！先去新加坡和埃及多体验几个职业吧。`, `${def.name} is still being built. Coming soon! Meanwhile, try more careers in Singapore and Egypt.`);
    m.classList.remove('on'); void m.offsetWidth; m.classList.add('on');
    msgT = 4;
  }

  // ----- input in space: drag the ring, tap a planet, arrows and keys -----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let pd = null;
  const stage = $('#ptStage');
  stage.addEventListener('pointerdown', e => { pd = { x: e.clientX, x0: e.clientX, y0: e.clientY, at0: at, drag: false, id: e.pointerId }; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e => {
    if (!pd || e.pointerId !== pd.id) return;
    if (!pd.drag && Math.hypot(e.clientX - pd.x0, e.clientY - pd.y0) > 8) pd.drag = true;
    if (pd.drag) at = pd.at0 - (e.clientX - pd.x0) / Math.max(160, innerWidth * 0.24);
  });
  stage.addEventListener('pointerup', e => {
    if (!pd || e.pointerId !== pd.id) return;
    if (pd.drag) { const i = Math.round(at); if (i !== sel) { sel = i; sfx.click(); card(); } }
    else {
      ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(space.planets.map(p => p.spin), true)[0];
      if (hit) {
        let o = hit.object; while (o && o.userData.i === undefined) o = o.parent;
        if (o) { const i = o.userData.i, d = wrap(i - wrap(sel)); choose(sel + (d > NP / 2 ? d - NP : d)); }
      }
    }
    pd = null;
  });
  stage.addEventListener('pointercancel', () => { pd = null; });
  ui.tags.forEach((t, i) => t.addEventListener('click', () => { const d = wrap(i - wrap(sel)); choose(sel + (d > NP / 2 ? d - NP : d)); }));
  $('#ptPrev').addEventListener('click', () => choose(sel - 1));
  $('#ptNext').addEventListener('click', () => choose(sel + 1));
  $('#ptClose').addEventListener('click', () => { sfx.click(); onBack(); });
  addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); choose(sel - 1); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); choose(sel + 1); }
    else if ((e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') && !e.target.closest?.('button')) { e.preventDefault(); go(); }
  });

  function layout() {
    const a = innerWidth / innerHeight;
    camera.aspect = a;
    camera.fov = a < 0.8 ? 50 : 42;
    camera.updateProjectionMatrix();
    // far enough back that the two side planets fit across the screen; on a tall phone screen they may run off the edges
    const d = a < 0.8 ? 12.5 : Math.max(8.8, 6.4 / (Math.tan(21 * Math.PI / 180) * a) - 2.2);
    camera.position.set(0, 1.25, d);
    camera.lookAt(0, a < 0.8 ? -1.6 : -0.85, 0);
  }

  const RING = 5.8, _p = new V3();
  function updateSpace(dt) {
    if (!pd) at += (sel - at) * (1 - Math.exp(-7 * dt));
    bump = Math.max(0, bump - dt * 2.5);
    for (const p of space.planets) {
      const i = p.holder.userData.i;
      let rel = i - at; rel -= Math.round(rel / NP) * NP;
      const ang = rel * TAU / NP, front = Math.max(0, Math.cos(ang));
      const s = (0.6 + 0.4 * front * front) * (i === wrap(sel) ? 1 + Math.sin(bump * Math.PI) * 0.06 : 1);
      p.holder.position.set(Math.sin(ang) * RING, Math.sin(T * 0.8 + i) * 0.08, (Math.cos(ang) - 1) * RING);
      p.holder.scale.setScalar(s);
      p.spin.rotation.y += dt * (i === wrap(sel) ? 0.32 : 0.18);
      // its tag under it, fading towards the back of the ring; the chosen planet has its card instead
      const t = ui.tags[i];
      _p.copy(p.holder.position); _p.y -= PR * s + 0.3;
      _p.project(camera);
      const alpha = i === wrap(sel) ? 0 : Math.max(0, Math.min(1, (Math.cos(ang) - 0.1) / 0.4));
      if (alpha <= 0.02 || _p.z > 1 || Math.abs(_p.x) > 0.92) { t.style.display = 'none'; continue; }
      t.style.display = '';
      t.style.opacity = alpha.toFixed(2);
      t.style.transform = `translate(${((_p.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-_p.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, 0)`;
    }
    if (msgT > 0 && (msgT -= dt) <= 0) $('#ptMsg')?.classList.remove('on');
  }

  const sp = door.sparks.geometry.attributes.position;
  function updateDoor(dt) {
    door.crown.rotation.y += dt * 1.2;
    door.crown.position.y = BASE_H + OPEN_H + OPEN_W / 2 + 0.42 + Math.sin(T * 2) * 0.05;
    for (let i = 0; i < door.seeds.length; i++) {
      const s = door.seeds[i];
      let y = sp.getY(i) + dt * s.v * (1 + openK * 2);
      if (y > 3.4) y = 0.2;
      s.a += dt * 0.4;
      sp.setXYZ(i, Math.cos(s.a) * s.r, y, Math.sin(s.a) * s.r);
    }
    sp.needsUpdate = true;
    if (opening) {
      openK = Math.max(0, Math.min(1, openK + opening * dt / 0.7));
      if (openK === 0 || openK === 1) opening = 0;
    }
    const e = openK * openK * (3 - 2 * openK);
    door.hinge.rotation.y = -e * 1.75;
    door.swirl.visible = openK > 0.01;
    door.swirl.material.opacity = Math.min(1, openK * 1.6);
    door.swirlT.rotation -= dt * (0.8 + openK * 1.6);
  }

  addEventListener('resize', () => { if (active) layout(); });

  return {
    door: DOOR,
    scene: space.scene,
    camera,
    get active() { return active; },
    openDoor() { opening = 1; },
    closeDoor() { opening = -1; },
    // step through into space, with the home planet in front
    enter() {
      active = true;
      sel = HOME; at = HOME;
      layout(); card();
      ui.el.classList.remove('hidden');
      $('#ptGo').focus({ preventScroll: true });
    },
    leave() {
      active = false;
      ui.el.classList.add('hidden');
    },
    update(dt) {
      T += dt;
      updateDoor(dt);
      if (active) updateSpace(dt);
    },
  };
}
