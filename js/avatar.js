// Chibi explorer built from primitives. Faces +Z, feet at y = 0, head top near y = 1.9.
// Every part is a soft rounded form; details (collar, badge, cuffs, laces, straps, bangs)
// carry the "made by hand" feel at the small size it is usually seen.
import * as THREE from './three.js';
import { LL } from './i18n.js';
import { mesh, soft, vcOK, vcKey, vcMat, vcFill, vcAttrs } from './toon.js';

export const LOOKS = {
  skin: ['#ffe3cf', '#f6c7a1', '#dda274', '#a96a40', '#6d4128'],
  hair: [['short', LL('短发', 'Short')], ['long', LL('长发', 'Long')], ['bun', LL('丸子头', 'Bun')], ['spiky', LL('刺刺头', 'Spiky')], ['none', LL('光头', 'Bald')], ['twin', LL('双马尾', 'Pigtails')]],
  hairColor: ['#2f2523', '#6e4027', '#c8743a', '#f2c84b', '#ea7aa0', '#5d6fe3'],
  outfit: ['#e8694f', '#2a9d8f', '#4a86e8', '#f2b632', '#9b6fe0', '#5aac5f'],
  pants: ['#34405e', '#4e3d31', '#2f5d57', '#6b7079', '#e9e2cf'],
  bag: ['#f29f3d', '#5468d4', '#4fb393', '#e5678c', '#efefe8'],
  extra: [['none', LL('不戴', 'None')], ['glasses', LL('圆眼镜', 'Glasses')], ['cap', LL('鸭舌帽', 'Cap')], ['helmet', LL('安全帽', 'Hard Hat')], ['phones', LL('耳机', 'Headphones')], ['clip', LL('小花发卡', 'Flower Clip')], ['space', LL('太空头盔', 'Space Helmet')]],
};
export const DEFAULT_LOOK = { skin: 1, hair: 0, hairColor: 1, outfit: 0, pants: 0, bag: 0, extra: 0 };

const pick = (arr, v) => (typeof v === 'string' ? v : (arr[v] ?? arr[0]));
const keyOf = (arr, v) => (typeof v === 'string' ? v : (arr[v] ?? arr[0])[0]);
const WHITE = new THREE.Color('#ffffff');
const dark = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const light = (c, k) => '#' + new THREE.Color(c).lerp(WHITE, k).getHexString();

// local materials: slightly lifted so faces never go muddy in shadow
const cache = new Map();
function M(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!cache.has(key)) { const m = soft({ color, roughness: 0.78, emissive: color, emissiveIntensity: 0.06, ...o }); m.userData.vc = true; cache.set(key, m); }
  return cache.get(key);
}
const SKIN = c => M(c, { roughness: 0.62, emissiveIntensity: 0.13 });
const GLOSS = c => M(c, { roughness: 0.28, emissiveIntensity: 0 });
const SHINE = M('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.9 });
const GLASS = soft({ color: '#dff3ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false });

const cap = (r, l, rs = 10) => new THREE.CapsuleGeometry(r, l, 3, rs);
const sph = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const torus = (r, t, arc = Math.PI * 2, rs = 18) => new THREE.TorusGeometry(r, t, 6, rs, arc);
const G = {
  pantsLeg: cap(0.12, 0.2),
  cuff: torus(0.112, 0.03),
  sock: new THREE.CylinderGeometry(0.072, 0.08, 0.12, 10, 1, true),
  sole: cap(0.1, 0.16),
  shoe: sph(0.12),
  hips: new THREE.CylinderGeometry(0.245, 0.27, 0.2, 18),
  torso: new THREE.LatheGeometry([[0, 0], [0.27, 0], [0.29, 0.04], [0.285, 0.13], [0.27, 0.25], [0.245, 0.35], [0.2, 0.43], [0.12, 0.485], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 20),
  hem: torus(0.287, 0.036),
  collar: torus(0.125, 0.042),
  disc: new THREE.CylinderGeometry(1, 1, 0.02, 14),
  strap: cap(0.03, 0.3, 6),
  sleeve: cap(0.096, 0.12),
  sleeveCuff: torus(0.092, 0.026),
  forearm: cap(0.068, 0.13),
  hand: sph(0.084),
  thumb: sph(0.034, 8, 6),
  neck: new THREE.CylinderGeometry(0.09, 0.1, 0.14, 10, 1, true),
  head: sph(0.4, 26, 18),
  ear: sph(0.08, 10, 7),
  eye: sph(0.062, 12, 9),
  shine1: sph(0.021, 6, 5),
  shine2: sph(0.011, 5, 4),
  brow: cap(0.016, 0.075, 5),
  nose: sph(0.028, 8, 6),
  smile: torus(0.05, 0.015, Math.PI, 10),
  mouth: sph(0.05, 10, 7),
  cheek: sph(0.06, 10, 6),
  hairCap: new THREE.SphereGeometry(0.428, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
  nape: sph(0.39, 20, 12),
  bang: sph(0.11, 10, 7),
  tuft: sph(0.08, 8, 6),
  fall: cap(0.3, 0.3, 16),
  lock: cap(0.07, 0.26),
  bun: sph(0.15, 14, 10),
  tie: torus(0.085, 0.026),
  spike: new THREE.ConeGeometry(0.085, 0.26, 8),
  tail: cap(0.09, 0.26),
  tailEnd: sph(0.11, 12, 8),
  ring: torus(0.078, 0.014),
  bridge: cap(0.012, 0.06, 5),
  arm: cap(0.01, 0.3, 4),
  hat: new THREE.SphereGeometry(0.438, 26, 9, 0, Math.PI * 2, 0, Math.PI / 2),
  brim: new THREE.CylinderGeometry(0.25, 0.25, 0.03, 20),
  knob: sph(0.04, 8, 6),
  helmet: new THREE.SphereGeometry(0.47, 26, 9, 0, Math.PI * 2, 0, Math.PI / 2),
  helmetBrim: new THREE.CylinderGeometry(0.58, 0.58, 0.035, 26),
  // a wrapped cloth turban (folds round a dome) and a wide sun hat with a band, for hot places
  wrap: torus(0.41, 0.085, Math.PI * 2, 22),
  sunCrown: new THREE.CylinderGeometry(0.34, 0.42, 0.26, 20),
  sunBrim: new THREE.CylinderGeometry(0.74, 0.74, 0.025, 30),
  ridge: torus(0.47, 0.04, Math.PI, 14),
  band: torus(0.45, 0.03, Math.PI, 14),
  cup: new THREE.CylinderGeometry(0.12, 0.12, 0.1, 14),
  cushion: torus(0.085, 0.032),
  petal: sph(0.042, 8, 6),
  bubble: sph(0.62, 28, 18),
  neckRing: torus(0.3, 0.06, Math.PI * 2, 22),
  // work clothes: open coats and vests are lathes with a gap left at the front
  coat: new THREE.LatheGeometry([[0.33, -0.4], [0.325, -0.22], [0.305, 0], [0.305, 0.13], [0.29, 0.25], [0.265, 0.35], [0.215, 0.43], [0.13, 0.495]].map(([x, y]) => new THREE.Vector2(x, y)), 20, 0.42, Math.PI * 2 - 0.84),
  jacket: new THREE.LatheGeometry([[0.3, -0.04], [0.305, 0.13], [0.29, 0.25], [0.265, 0.35], [0.215, 0.43], [0.13, 0.495]].map(([x, y]) => new THREE.Vector2(x, y)), 20, 0.36, Math.PI * 2 - 0.72),
  vest: new THREE.LatheGeometry([[0.3, 0.0], [0.3, 0.13], [0.29, 0.25], [0.268, 0.35], [0.22, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)), 20, 0.3, Math.PI * 2 - 0.6),
  stripe: new THREE.TorusGeometry(0.302, 0.018, 5, 20, Math.PI * 2 - 0.6),
  lapel: new THREE.BoxGeometry(0.05, 0.24, 0.02),
  tie: new THREE.BoxGeometry(0.06, 0.26, 0.02),
  knot: sph(0.035, 8, 6),
  apron: new THREE.BoxGeometry(0.4, 0.56, 0.02),
  toque: new THREE.CylinderGeometry(0.33, 0.3, 0.36, 18),
  puff: sph(0.36, 18, 10),
  crown: new THREE.CylinderGeometry(0.46, 0.41, 0.17, 22),
  visor: new THREE.CylinderGeometry(0.24, 0.24, 0.025, 16, 1, false, -Math.PI / 2, Math.PI),
  beret: sph(0.42, 20, 9),
  scarfTop: new THREE.SphereGeometry(0.452, 24, 11, 0, Math.PI * 2, 0, Math.PI * 0.4),
  scarfSide: new THREE.SphereGeometry(0.45, 24, 11, Math.PI / 2 + 0.78, Math.PI * 2 - 1.56, Math.PI * 0.34, Math.PI * 0.42),
  drape: new THREE.CylinderGeometry(0.2, 0.36, 0.3, 20, 1, true),
  mic: cap(0.012, 0.2, 5),
  suitcase: new THREE.BoxGeometry(0.44, 0.62, 0.26),
  wheel: new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8),
  // animal mentors keep the explorer's body and get a furry head
  muzzle: sph(0.16, 14, 9),
  roundEar: sph(0.13, 12, 8),
  longEar: cap(0.075, 0.36, 10),
  pointEar: new THREE.ConeGeometry(0.13, 0.26, 4),
  patch: sph(0.085, 10, 7),
  antler: cap(0.022, 0.26, 5),
  spot: sph(0.025, 6, 4),
  bag: (() => {
    const s = new THREE.Shape(), w = 0.2, h = 0.25, r = 0.08;
    s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r);
    s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, -0.06);
    return g;
  })(),
};
const Y = new THREE.Vector3(0, 1, 0);

// merge a group's still mesh children that share a material into one mesh (keeps groups, so joints still move);
// cuts a walking figure from ~60 draw calls to ~20; plain colours share one vertex-coloured material, so each joint is ~2 calls
const _n3 = new THREE.Matrix3();
function mergeLocal(list, vc) {
  let nv = 0, ni = 0;
  const gs = list.map(m => {
    m.updateMatrix();
    const g = m.geometry.clone();
    g.applyMatrix4(m.matrix);
    if (m.matrix.determinant() < 0 && g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; } }
    nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count;
    return g;
  });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
  const out = new THREE.BufferGeometry(), paint = vc ? vcAttrs(out, nv) : null;
  let v = 0, k = 0;
  for (const [j, g] of gs.entries()) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, v * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, v * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, v * 2);
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[k++] = a[i] + v; }
    else for (let i = 0; i < c; i++) idx[k++] = v + i;
    if (paint) vcFill(paint.col, paint.pbr, v, c, list[j].material);
    v += c; g.dispose();
  }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(nv > 65535 ? idx : new Uint16Array(idx), 1));
  out.computeBoundingSphere();
  return out;
}
function compactGroup(g, keep) {
  const sets = new Map();
  for (const c of [...g.children]) {
    if (c.isMesh && !keep.has(c) && !c.children.length && !Array.isArray(c.material) && c.visible) {
      const key = (vcOK(c.material) ? vcKey(c.material) : c.material.uuid) + (c.castShadow ? '1' : '0');
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(c);
    } else if (!c.isMesh) compactGroup(c, keep);
  }
  for (const list of sets.values()) {
    const vc = vcOK(list[0].material);
    if (list.length < 2) continue;
    const m = new THREE.Mesh(mergeLocal(list, vc), vc ? vcMat(list[0].material) : list[0].material);
    m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow;
    for (const c of list) g.remove(c);
    g.add(m);
  }
}

export function makeCharacter(look = DEFAULT_LOOK) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  let rig = {};

  function add(parent, geo, material, x = 0, y = 0, z = 0, o = {}) {
    const m = mesh(geo, material);
    m.position.set(x, y, z);
    if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
    if (o.noShadow) m.castShadow = false;
    parent.add(m);
    return m;
  }

  function build(l) {
    for (const c of [...body.children]) body.remove(c);
    rig = { tails: [] };
    const A = l.animal;
    const skinC = A ? A.fur : pick(LOOKS.skin, l.skin);
    const outfit = pick(LOOKS.outfit, l.outfit);
    const hairC = pick(LOOKS.hairColor, l.hairColor);
    const pantsC = pick(LOOKS.pants, l.pants ?? 0);
    const bagC = pick(LOOKS.bag, l.bag ?? 0);
    const skin = SKIN(skinC), cloth = M(outfit, { roughness: 0.85 }), clothD = M(dark(outfit, 0.72));
    const hair = M(hairC, { roughness: 0.55, emissiveIntensity: 0.08 });
    const pants = M(pantsC, { roughness: 0.9 }), bag = M(bagC), bagD = M(dark(bagC, 0.75));
    const trim = l.trim ? M(l.trim, { emissiveIntensity: 0.35 }) : null;

    // legs: trousers, rolled cuffs, socks and little sneakers
    for (const s of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(0.125 * s, 0.575, 0);
      add(hip, G.pantsLeg, pants, 0, -0.15, 0);
      add(hip, G.cuff, M(dark(pantsC, 0.8)), 0, -0.33, 0, { rx: Math.PI / 2 });
      add(hip, G.sock, M('#f6f4ee'), 0, -0.42, 0);
      add(hip, G.sole, M('#fbfaf6', { roughness: 0.6 }), 0, -0.52, 0.045, { rx: Math.PI / 2, s: [1.2, 1, 0.56] });
      add(hip, G.shoe, bag, 0, -0.465, 0.06, { s: [0.98, 0.72, 1.42] });
      add(hip, new THREE.BoxGeometry(0.1, 0.018, 0.05), M('#ffffff'), 0, -0.39, 0.13, { rx: -0.5 });
      body.add(hip);
      rig[s < 0 ? 'legL' : 'legR'] = hip;
    }

    // shirt: a flared tunic with hem band, collar and a round badge
    const chest = new THREE.Group();
    chest.position.y = 0.56;
    body.add(chest);
    rig.chest = chest;
    add(body, G.hips, pants, 0, 0.6, 0, { s: [1, 1, 0.82] });
    add(chest, G.torso, cloth, 0, 0, 0, { s: [1, 1, 0.82] });
    add(chest, G.hem, clothD, 0, 0.03, 0, { rx: Math.PI / 2, s: [1, 0.82, 1] });
    add(chest, G.collar, M(light(outfit, 0.75)), 0, 0.48, 0.01, { rx: Math.PI / 2 - 0.15, s: [1, 0.9, 1] });
    add(chest, G.disc, M('#fbfaf3'), -0.1, 0.3, 0.222, { rx: Math.PI / 2 - 0.25, s: [0.07, 1, 0.07] });
    add(chest, G.disc, M(bagC, { emissiveIntensity: 0.2 }), -0.1, 0.3, 0.231, { rx: Math.PI / 2 - 0.25, s: [0.04, 1, 0.04] });
    if (trim) for (const y of [0.14, 0.22]) add(chest, G.hem, trim, 0, y, 0, { rx: Math.PI / 2, s: [0.965, 0.8, 0.5] });

    // backpack with front pocket, flap, zip pull and shoulder straps (grown-ups at work leave it at home)
    if (l.pack !== false) {
    const pack = new THREE.Group();
    pack.position.set(0, 0.9, -0.27);
    body.add(pack);
    rig.bag = pack;
    add(pack, G.bag, bag, 0, 0, -0.04);
    add(pack, G.bag, bagD, 0, -0.07, -0.13, { s: [0.72, 0.5, 0.6] });
    add(pack, G.bag, bagD, 0, 0.17, -0.04, { s: [1.04, 0.3, 1.12] });
    add(pack, G.knob, M('#fbfaf3'), 0, -0.04, -0.2, { s: [0.7, 1.2, 0.6] });
    for (const s of [-1, 1]) add(body, G.strap, bagD, 0.15 * s, 0.86, 0.205, { rx: 0.18, rz: 0.08 * s });
    }

    // work clothes over the shirt
    const longSleeve = l.coat || l.jacket;
    const sleeveM = longSleeve ? M(longSleeve, { roughness: 0.8 }) : cloth;
    if (l.coat) add(chest, G.coat, M(l.coat, { roughness: 0.8, side: THREE.DoubleSide }), 0, 0, 0, { s: [1, 1, 0.86] });
    if (l.jacket) {
      add(chest, G.jacket, M(l.jacket, { roughness: 0.75, side: THREE.DoubleSide }), 0, 0, 0, { s: [1, 1, 0.86] });
      for (const s of [-1, 1]) add(chest, G.lapel, M(dark(l.jacket, 0.82)), 0.075 * s, 0.355, 0.214, { rz: 0.42 * s, rx: -0.35 });
    }
    if (l.tie) {
      add(chest, G.tie, M(l.tie), 0, 0.3, 0.226, { rx: -0.22 });
      add(chest, G.knot, M(dark(l.tie, 0.85)), 0, 0.432, 0.19);
    }
    if (l.vest) {
      add(chest, G.vest, M(l.vest, { emissiveIntensity: 0.25, side: THREE.DoubleSide }), 0, 0, 0, { s: [1.015, 1, 0.86] });
      for (const y of [0.11, 0.25]) add(chest, G.stripe, M('#e9eef0', { roughness: 0.3, emissiveIntensity: 0.5 }), 0, y, 0, { rx: Math.PI / 2, rz: Math.PI / 2 + 0.3, s: [1.02, 0.87, 1] });
    }
    if (l.apron) {
      add(chest, G.apron, M(l.apron), 0, 0.02, 0.245, { rx: -0.06, s: [1, 1.18, 1] });
      add(chest, G.hem, M(dark(l.apron, 0.88)), 0, 0.12, 0, { rx: Math.PI / 2, s: [0.99, 0.84, 0.45] });
    }

    // arms: short sleeves, cuffs, forearms, mitten hands with thumbs
    for (const s of [-1, 1]) {
      const sh = new THREE.Group();
      sh.position.set(0.305 * s, 0.98, 0);
      sh.rotation.z = 0.14 * s;
      add(sh, G.sleeve, sleeveM, 0, -0.08, 0);
      add(sh, G.sleeveCuff, longSleeve ? sleeveM : clothD, 0, -0.17, 0, { rx: Math.PI / 2 });
      if (trim) add(sh, G.sleeveCuff, trim, 0, -0.11, 0, { rx: Math.PI / 2, s: [1.03, 1.03, 0.6] });
      add(sh, G.forearm, longSleeve ? sleeveM : skin, 0, -0.27, 0);
      if (longSleeve) add(sh, G.sleeveCuff, M(dark(longSleeve, 0.85)), 0, -0.35, 0, { rx: Math.PI / 2, s: 0.78 });
      add(sh, G.hand, skin, 0, -0.41, 0.005, { s: [1, 1.08, 0.88] });
      add(sh, G.thumb, skin, -0.045 * s, -0.385, 0.05);
      body.add(sh);
      rig[s < 0 ? 'armL' : 'armR'] = sh;
    }

    // head
    add(body, G.neck, skin, 0, 1.07, 0);
    const head = new THREE.Group();
    head.position.y = 1.5;
    body.add(head);
    rig.head = head;
    add(head, G.head, skin, 0, 0, 0, { s: [1.02, 0.95, 0.97] });
    for (const s of [-1, 1]) {
      if (!A) add(head, G.ear, skin, 0.392 * s, -0.03, -0.01, { s: [0.55, 1, 0.8] });
      const eye = new THREE.Group();
      eye.position.set(0.138 * s, -0.005, 0.348);
      eye.rotation.y = 0.33 * s;
      head.add(eye);
      add(eye, G.eye, GLOSS('#241c2c'), 0, 0, 0, { s: [0.85, 1.18, 0.45] });
      add(eye, G.shine1, SHINE, 0.016, 0.028, 0.024, { noShadow: true });
      add(eye, G.shine2, SHINE, -0.014, -0.026, 0.026, { noShadow: true });
      (rig.eyes ||= []).push(eye);
      add(head, G.brow, M(dark(hairC, 0.85)), 0.14 * s, 0.105, 0.352, { rz: Math.PI / 2 + 0.12 * s, ry: 0.33 * s, noShadow: true });
      add(head, G.cheek, M('#f5a2a6', { emissiveIntensity: 0.2 }), 0.235 * s, -0.095, 0.305, { s: [1, 0.62, 0.3], ry: 0.6 * s, noShadow: true });
    }
    if (!A) add(head, G.nose, M(dark(skinC, 0.9), { emissiveIntensity: 0.12 }), 0, -0.055, 0.382, { s: [1.1, 0.85, 0.8], noShadow: true });
    const mz = A ? 0.425 : 0.37;
    rig.smile = add(head, G.smile, M('#7a3b3b'), 0, A ? -0.165 : -0.112, mz, { rz: Math.PI, rx: 0.3, noShadow: true });
    rig.open = add(head, G.mouth, M('#8b3a3f'), 0, A ? -0.18 : -0.13, mz - 0.01, { s: [0.95, 0.62, 0.35], noShadow: true });
    rig.open.visible = false;
    if (A) animalHead(head, A);

    // hair
    const hs = keyOf(LOOKS.hair, l.hair);
    const ex = keyOf(LOOKS.extra, l.extra);
    const hw = l.head;
    const covered = ex === 'cap' || ex === 'helmet' || (hw && hw !== 'none');
    if (hs !== 'none' && !A && hw !== 'tudung') {
      add(head, G.hairCap, hair, 0, 0.03, -0.012, { rx: -0.6 });
      add(head, G.nape, hair, 0, -0.05, -0.1, { s: [1.04, 0.78, 0.82] });
      // bangs: five soft scallops along the hairline
      [[-0.22, 0.2, 0.95], [-0.11, 0.235, 1.05], [0, 0.225, 1], [0.11, 0.24, 1.05], [0.22, 0.2, 0.95]].forEach(([x, y, k], i) => {
        const z = Math.sqrt(Math.max(0, 0.33 ** 2 - x * x)) * 0.97;
        add(head, G.bang, hair, x, y, z, { ry: Math.atan2(x, z), rz: (i - 2) * -0.12, s: [k, 0.72, 0.55] });
      });
      for (const s of [-1, 1]) add(head, G.tuft, hair, 0.36 * s, 0.03, 0.1, { s: [0.55, 1.25, 0.8] });
      if (hs === 'long') {
        add(head, G.fall, hair, 0, -0.32, -0.19, { s: [1.18, 1, 0.55] });
        for (const s of [-1, 1]) add(head, G.lock, hair, 0.33 * s, -0.22, 0.07, { rz: -0.08 * s });
      }
      if (hs === 'bun' && !covered) {
        add(head, G.bun, hair, 0, 0.36, -0.2);
        add(head, G.tie, bag, 0, 0.29, -0.15, { rx: -0.85 });
      }
      if (hs === 'spiky' && !covered) {
        const n = new THREE.Vector3();
        [[0, 1, -0.1], [0.45, 0.85, -0.2], [-0.45, 0.85, -0.2], [0.22, 0.8, -0.6], [-0.22, 0.8, -0.6], [0, 0.6, -0.8], [0.62, 0.6, -0.45], [-0.62, 0.6, -0.45], [0.26, 0.85, 0.42], [-0.22, 0.85, 0.42], [0.02, 0.78, 0.58]].forEach((d, i) => {
          n.set(...d).normalize();
          const c = add(head, G.spike, hair, n.x * 0.38, n.y * 0.38, n.z * 0.38, { s: i > 7 ? 0.85 : 1 });
          c.quaternion.setFromUnitVectors(Y, n);
        });
      }
      if (hs === 'twin') {
        for (const s of [-1, 1]) {
          add(head, G.tie, bag, 0.37 * s, 0.1, -0.1, { ry: Math.PI / 2, s: 0.75 });
          const tail = new THREE.Group();
          tail.position.set(0.4 * s, 0.1, -0.12);
          tail.userData.base = 0.35 * s;
          head.add(tail);
          add(tail, G.tail, hair, 0, -0.18, 0);
          add(tail, G.tailEnd, hair, 0, -0.33, 0, { s: [0.9, 1.1, 0.9] });
          rig.tails.push(tail);
        }
      }
    }

    // accessories
    if (ex === 'glasses') {
      const frame = M('#2b2f3a', { roughness: 0.4 });
      for (const s of [-1, 1]) {
        add(head, G.ring, frame, 0.14 * s, -0.005, 0.378, { ry: 0.3 * s, noShadow: true });
        add(head, G.arm, frame, 0.3 * s, 0.01, 0.22, { rx: Math.PI / 2, rz: 0.55 * s, ry: 0.3 * s, noShadow: true });
      }
      add(head, G.bridge, frame, 0, 0.012, 0.39, { rz: Math.PI / 2, noShadow: true });
    } else if (ex === 'headset') {
      add(head, G.band, M('#3b3f55'), 0, 0.03, 0);
      add(head, G.cup, M('#2c3040'), -0.43, 0, 0, { rz: Math.PI / 2 });
      add(head, G.cushion, M('#4a4f63'), 0.4, 0, 0, { ry: Math.PI / 2, s: 0.7 });
      add(head, G.mic, M('#2c3040'), -0.32, -0.15, 0.24, { rx: Math.PI / 2, ry: -0.75, rz: 0.2 });
      add(head, G.knob, M('#2c3040'), -0.24, -0.17, 0.33);
    } else if (ex === 'cap') {
      const cc = l.hat ? M(l.hat) : bag;
      add(head, G.hat, cc, 0, 0.045, -0.01, { rx: -0.12 });
      add(head, G.brim, cc, 0, 0.12, 0.33, { rx: 0.2, s: [1, 1, 1.12] });
      add(head, G.knob, l.hat ? M(dark(l.hat, 0.75)) : bagD, 0, 0.48, -0.06);
      add(head, G.disc, M('#fbfaf3'), 0, 0.29, 0.335, { rx: Math.PI / 2 - 0.75, s: [0.075, 1, 0.075] });
    } else if (ex === 'helmet') {
      const hc = M(l.hat || '#f5c242', { roughness: 0.45 });
      add(head, G.helmet, hc, 0, 0.04, 0);
      add(head, G.helmetBrim, hc, 0, 0.05, 0.02);
      add(head, G.ridge, M(dark(l.hat || '#f5c242', 0.85)), 0, 0.05, 0, { ry: Math.PI / 2 });
      add(head, G.disc, M('#fbfaf3'), 0, 0.27, 0.39, { rx: Math.PI / 2 - 0.6, s: [0.07, 1, 0.07] });
    } else if (ex === 'phones') {
      add(head, G.band, M('#3b3f55'), 0, 0.03, 0);
      for (const s of [-1, 1]) {
        add(head, G.cup, bag, 0.43 * s, 0, 0, { rz: Math.PI / 2 });
        add(head, G.cushion, M('#e9e6dc'), 0.38 * s, 0, 0, { ry: Math.PI / 2 });
      }
    } else if (ex === 'clip') {
      const flower = new THREE.Group();
      flower.position.set(0.25, 0.24, 0.24);
      flower.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0.25, 0.24, 0.24).normalize());
      head.add(flower);
      for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; add(flower, G.petal, M('#f28cb1'), Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0, { s: [1, 1, 0.5] }); }
      add(flower, G.knob, M('#f7d046', { emissiveIntensity: 0.2 }), 0, 0, 0.015, { s: 0.75 });
    } else if (ex === 'space') {
      add(head, G.bubble, GLASS, 0, 0.03, 0, { noShadow: true }).renderOrder = 2;
      add(body, G.neckRing, M('#e7ebef', { roughness: 0.4 }), 0, 1.07, 0, { rx: Math.PI / 2, s: [1, 0.9, 0.7] });
      add(head, new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), M('#c9ced6'), 0.2, 0.62, -0.05, { rz: -0.3 });
      add(head, G.knob, M(bagC, { emissiveIntensity: 0.5 }), 0.235, 0.73, -0.05);
    }
    if (hw) headwear(head, hw, l.hat);
    if (l.hold && l.hold !== 'none') holdTool(l.hold);
    if (l.case) {
      const c = new THREE.Group();
      c.position.set(0.62, 0, 0.05);
      root.add(c);
      rig.case = c;
      add(c, G.suitcase, M(l.case, { roughness: 0.5 }), 0, 0.41, 0);
      add(c, new THREE.BoxGeometry(0.46, 0.04, 0.27), M(dark(l.case, 0.78)), 0, 0.41, 0);
      for (const x of [-0.1, 0.1]) add(c, new THREE.BoxGeometry(0.025, 0.24, 0.025), M('#5b5f6b'), x, 0.83, 0);
      add(c, new THREE.BoxGeometry(0.26, 0.035, 0.04), M('#3b3f4a'), 0, 0.95, 0);
      for (const x of [-0.16, 0.16]) for (const z of [-0.09, 0.09]) add(c, G.wheel, M('#2b2f3a'), x, 0.05, z, { rz: Math.PI / 2 });
    }
    if (l.body) body.scale.set(...l.body);
  }

  // a furry head for the animal mentors: ears, muzzle and markings to match the course portraits
  function animalHead(head, { kind, fur }) {
    const furM = M(fur, { roughness: 0.8, emissiveIntensity: 0.1 }), inner = M('#f3b2a6', { emissiveIntensity: 0.2 });
    const snout = { bear: '#e7b48c', panda: '#ffffff', deer: '#f6e3cc', fox: '#fff3e6', dog: light(fur, 0.55), cat: light(fur, 0.6), bunny: light(fur, 0.5), camel: '#ecd3ac', turtle: light(fur, 0.35) }[kind] || light(fur, 0.5);
    // a camel's long, soft muzzle; a turtle's short, flat beak
    add(head, G.muzzle, M(snout, { emissiveIntensity: 0.12 }), 0, -0.14, 0.3, { s: kind === 'camel' ? [1.4, 0.95, 1.15] : kind === 'turtle' ? [1.3, 0.62, 0.7] : [1.2, 0.82, 0.78], noShadow: true });
    add(head, G.nose, M('#3b2f3f', { roughness: 0.3 }), 0, -0.085, 0.425, { s: [1.7, 1.2, 1.1], noShadow: true });
    const dk = M('#2f2a33');
    for (const s of [-1, 1]) {
      if (kind === 'bear' || kind === 'panda') {
        add(head, G.roundEar, kind === 'panda' ? dk : furM, 0.29 * s, 0.29, -0.03, { s: [1, 1, 0.62] });
        if (kind === 'bear') add(head, G.roundEar, M('#e7b48c'), 0.29 * s, 0.29, 0.02, { s: [0.55, 0.55, 0.3] });
      } else if (kind === 'bunny') {
        add(head, G.longEar, furM, 0.13 * s, 0.6, -0.04, { rz: -0.14 * s, s: [1, 1, 0.62] });
        add(head, G.longEar, inner, 0.13 * s, 0.6, 0.0, { rz: -0.14 * s, s: [0.5, 0.85, 0.3] });
      } else if (kind === 'cat' || kind === 'fox') {
        const k = kind === 'fox' ? 1.2 : 1;
        add(head, G.pointEar, furM, 0.22 * s, 0.37, -0.02, { rz: -0.38 * s, ry: Math.PI / 4, s: [k, k, k * 0.7] });
        add(head, G.pointEar, kind === 'fox' ? M('#fff3e6') : inner, 0.22 * s, 0.36, 0.03, { rz: -0.38 * s, ry: Math.PI / 4, s: [k * 0.55, k * 0.6, k * 0.3] });
      } else if (kind === 'camel') {
        add(head, G.roundEar, furM, 0.37 * s, 0.24, -0.06, { rz: -0.75 * s, s: [0.75, 0.42, 0.45] });
      } else if (kind === 'dog') {
        add(head, G.longEar, M('#8a5a3c'), 0.39 * s, -0.04, 0, { rz: 0.28 * s, s: [1.15, 0.78, 0.6] });
      } else if (kind === 'deer') {
        add(head, G.roundEar, furM, 0.43 * s, 0.13, -0.02, { rz: -0.55 * s, s: [1.35, 0.55, 0.6] });
        const ant = M('#9a6a40');
        add(head, G.antler, ant, 0.15 * s, 0.53, -0.03, { rz: -0.32 * s });
        add(head, G.antler, ant, 0.25 * s, 0.6, -0.03, { rz: -1.05 * s, s: 0.7 });
        add(head, G.antler, ant, 0.2 * s, 0.71, -0.03, { rz: -0.1 * s, s: 0.55 });
      }
      if (kind === 'panda') {
        add(head, G.patch, dk, 0.14 * s, -0.01, 0.31, { s: [1, 1.35, 0.5], rz: 0.45 * s, ry: 0.33 * s, noShadow: true });
      }
    }
    if (kind === 'panda') for (const e of rig.eyes) {
      e.children[0].material = M('#ffffff', { roughness: 0.3 });
      add(e, G.eye, GLOSS('#241c2c'), 0, -0.004, 0.022, { s: [0.5, 0.62, 0.3], noShadow: true });
    }
    if (kind === 'deer') for (const [x, y, z] of [[-0.08, 0.3, 0.24], [0.05, 0.33, 0.22], [0.13, 0.27, 0.27], [-0.16, 0.23, 0.3]]) add(head, G.spot, M('#fff3e3'), x, y, z, { noShadow: true });
    // a turtle has no ears, but big scales on the top of its head
    if (kind === 'turtle') for (const [x, y, z, k] of [[0, 0.4, 0.13, 1.5], [-0.17, 0.34, 0.2, 1.1], [0.17, 0.34, 0.2, 1.1], [0, 0.3, 0.3, 0.9]]) add(head, G.spot, M(light(fur, -0.25)), x, y, z, { s: [k, k * 0.6, k], noShadow: true });
  }

  function headwear(head, kind, hat = '#2c3e66') {
    const hm = M(hat, { roughness: 0.6 });
    if (kind === 'chef') {
      const w = M('#ffffff', { roughness: 0.7, emissiveIntensity: 0.15 });
      add(head, G.toque, w, 0, 0.42, -0.01);
      add(head, G.puff, w, 0, 0.62, -0.01, { s: [1, 0.55, 1] });
    } else if (kind === 'peak') {
      add(head, G.crown, hm, 0, 0.32, -0.02, { rx: -0.08 });
      add(head, G.hem, M(dark(hat, 0.6)), 0, 0.245, -0.01, { rx: Math.PI / 2 - 0.08, s: [1.43, 1.43, 1.2] });
      add(head, G.visor, M('#1e2128', { roughness: 0.3 }), 0, 0.24, 0.31, { rx: 0.28 });
      add(head, G.disc, M('#e8c25a', { roughness: 0.3, emissiveIntensity: 0.3 }), 0, 0.33, 0.44, { rx: Math.PI / 2 - 0.1, s: [0.06, 1, 0.06] });
    } else if (kind === 'beret') {
      add(head, G.beret, hm, 0.04, 0.3, -0.02, { s: [1.05, 0.36, 1.05], rz: -0.18 });
      add(head, G.knob, hm, 0.08, 0.46, -0.02);
    } else if (kind === 'tudung') {
      const sm = M(hat, { roughness: 0.85, side: THREE.DoubleSide });
      add(head, G.scarfTop, sm, 0, 0.02, -0.01, { rx: -0.25 });
      add(head, G.scarfSide, sm, 0, 0.02, -0.01, { s: [1, 1.04, 1.01] });
      add(body, G.drape, sm, 0, 1.06, -0.01, { s: [1, 1, 0.86] });
    } else if (kind === 'helmet') {
      add(head, G.helmet, hm, 0, 0.04, 0);
      add(head, G.helmetBrim, hm, 0, 0.05, 0.02);
      add(head, G.ridge, M(dark(hat, 0.85)), 0, 0.05, 0, { ry: Math.PI / 2 });
    } else if (kind === 'cap') {
      add(head, G.hat, hm, 0, 0.045, -0.01, { rx: -0.12 });
      add(head, G.brim, hm, 0, 0.12, 0.33, { rx: 0.2, s: [1, 1, 1.12] });
      add(head, G.knob, M(dark(hat, 0.75)), 0, 0.48, -0.06);
    } else if (kind === 'turban') {
      const cm = M(hat, { roughness: 0.9 });
      add(head, G.hat, cm, 0, 0.06, -0.01, { s: [1, 0.92, 1] });
      add(head, G.wrap, cm, 0, 0.2, -0.01, { rx: Math.PI / 2 - 0.1, s: [1.02, 1.02, 1.3] });
      add(head, G.wrap, M(dark(hat, 0.9)), 0, 0.3, -0.03, { rx: Math.PI / 2 + 0.25, s: [0.86, 0.86, 1.2] });
    } else if (kind === 'sunhat') {
      add(head, G.sunCrown, hm, 0, 0.42, -0.01);
      add(head, G.sunBrim, hm, 0, 0.3, -0.01);
      add(head, G.wrap, M(dark(hat, 0.55)), 0, 0.33, -0.01, { rx: Math.PI / 2, s: [0.98, 0.98, 0.7] });
    }
  }

  // a work tool held in the left hand (the right one waves hello)
  function holdTool(kind) {
    const hands = kind === 'wands' ? [rig.armL, rig.armR] : [rig.armL];
    for (const arm of hands) {
      const h = new THREE.Group();
      h.position.set(0, -0.44, 0.04);
      arm.add(h);
      const b = (w, hh, d, c, x = 0, y = 0, z = 0, o) => add(h, new THREE.BoxGeometry(w, hh, d), c && c.isMaterial ? c : M(c), x, y, z, o);
      const c = (r1, r2, hh, col, x = 0, y = 0, z = 0, o) => add(h, new THREE.CylinderGeometry(r1, r2, hh, 14), col && col.isMaterial ? col : M(col), x, y, z, o);
      if (kind === 'clipboard') { b(0.24, 0.32, 0.02, '#9a6b3f', 0, 0.06, 0.12, { rx: -0.55 }); b(0.2, 0.25, 0.01, '#fbfaf3', 0, 0.05, 0.133, { rx: -0.55 }); b(0.08, 0.03, 0.03, '#c9ced6', 0, 0.2, 0.05, { rx: -0.55 }); }
      else if (kind === 'tablet') { b(0.27, 0.19, 0.018, '#2b2f3a', 0, 0.05, 0.13, { rx: -0.7 }); b(0.23, 0.15, 0.004, M('#8fd3f5', { emissive: '#8fd3f5', emissiveIntensity: 0.6 }), 0, 0.056, 0.14, { rx: -0.7 }); }
      else if (kind === 'wands') { c(0.03, 0.03, 0.12, '#2b2f3a', 0, 0, 0.03, { rx: Math.PI / 2 }); c(0.032, 0.026, 0.34, M('#ff8a3d', { emissive: '#ff7a2d', emissiveIntensity: 0.9 }), 0, 0, 0.25, { rx: Math.PI / 2 }); }
      else if (kind === 'tray') { b(0.42, 0.025, 0.3, '#7d5a3c', 0, 0.03, 0.17); for (const x of [-0.1, 0.1]) c(0.045, 0.036, 0.08, '#ffffff', x, 0.085, 0.17); }
      else if (kind === 'wrench') { b(0.035, 0.24, 0.02, '#9aa3ad', 0, 0.05, 0.08, { rx: -0.4 }); add(h, new THREE.TorusGeometry(0.04, 0.014, 6, 12), M('#9aa3ad'), 0, 0.18, 0.02, { rx: -0.4 }); }
      else if (kind === 'flask') { add(h, new THREE.ConeGeometry(0.075, 0.13, 16), M('#bfe9f2', { roughness: 0.15, transparent: true, opacity: 0.75 }), 0, 0.06, 0.08); c(0.025, 0.025, 0.08, '#d9f2f7', 0, 0.16, 0.08); c(0.055, 0.07, 0.05, M('#2ab0a8', { emissive: '#2ab0a8', emissiveIntensity: 0.3 }), 0, 0.02, 0.08); }
      else if (kind === 'scanner') { c(0.024, 0.024, 0.16, '#2b2f3a', 0, 0.02, 0.06, { rx: -0.6 }); b(0.11, 0.2, 0.03, '#3b3f4a', 0, 0.12, 0.2, { rx: -1.1 }); }
      else if (kind === 'brush') { c(0.018, 0.018, 0.34, '#c08a5a', 0, 0.1, 0.08, { rx: -0.35 }); b(0.14, 0.05, 0.06, '#e9d8a6', 0, 0.27, 0.15, { rx: -0.35 }); }
      else if (kind === 'walkie') { b(0.07, 0.13, 0.035, '#2b2f3a', 0, 0.05, 0.08); c(0.008, 0.008, 0.1, '#2b2f3a', 0.02, 0.16, 0.08); }
      else if (kind === 'cup') { c(0.05, 0.04, 0.08, '#ffffff', 0, 0.08, 0.1); c(0.075, 0.075, 0.012, '#ffffff', 0, 0.035, 0.1); }
      else if (kind === 'book') b(0.2, 0.26, 0.045, '#3f6fb5', 0, 0.05, 0.11, { rx: -0.5 });
      else if (kind === 'ladle') { c(0.015, 0.015, 0.4, '#b9c0c8', 0, 0.12, 0.1, { rx: -0.5 }); add(h, new THREE.SphereGeometry(0.07, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M('#b9c0c8', { side: THREE.DoubleSide }), 0, 0.3, 0.22); }
      else if (kind === 'camera') { b(0.17, 0.11, 0.07, '#2b2f3a', 0, 0.06, 0.12); c(0.035, 0.035, 0.06, '#1e2128', 0, 0.06, 0.18, { rx: Math.PI / 2 }); }
    }
  }

  let phase = 0, blinkIn = 1.5 + Math.random() * 3, blinkT = 0, lookIn = 2, lookTo = 0;
  function animate(dt, speed, t, opts = {}) {
    const k = Math.min(1, speed / 4.5);
    // a foot lands each time the swing passes its widest point (phase = π/2 + nπ)
    const stride = Math.floor((phase - Math.PI / 2) / Math.PI);
    if (k > 0.02) phase += dt * (7 + speed * 1.4);
    const landed = Math.floor((phase - Math.PI / 2) / Math.PI);
    if (opts.onStep && k > 0.35 && landed !== stride) opts.onStep(landed & 1);
    const sw = Math.sin(phase) * 0.72 * k;
    rig.legL.rotation.x = sw;
    rig.legR.rotation.x = -sw;
    rig.armL.rotation.x = -sw * 0.9;
    rig.armR.rotation.x = sw * 0.9;
    body.position.y = Math.abs(Math.cos(phase)) * 0.06 * k;
    body.rotation.y = Math.sin(phase) * 0.07 * k;
    rig.chest.scale.y = 1 + Math.sin(t * 2.4) * 0.014 * (1 - k);
    if (rig.bag) rig.bag.rotation.x = -Math.abs(Math.sin(phase)) * 0.1 * k;
    // idle: glance around now and then, blink every few seconds
    if ((lookIn -= dt) < 0) { lookIn = 2 + Math.random() * 3; lookTo = k > 0.1 ? 0 : (Math.random() - 0.5) * 0.7; }
    rig.head.rotation.y += ((k > 0.1 ? 0 : lookTo) - rig.head.rotation.y) * (1 - Math.exp(-4 * dt));
    rig.head.rotation.z = Math.sin(t * 1.3) * 0.05 * (1 - k);
    rig.head.rotation.x = -Math.abs(Math.sin(phase)) * 0.04 * k;
    if ((blinkIn -= dt) < 0) { blinkIn = 2.2 + Math.random() * 3.5; blinkT = 0.14; }
    blinkT = Math.max(0, blinkT - dt);
    for (const e of rig.eyes) e.scale.y = blinkT > 0 ? 0.12 : 1;
    for (const tl of rig.tails) tl.rotation.z = tl.userData.base + Math.sin(phase * 2) * 0.12 * k + Math.sin(t * 2) * 0.04;
    rig.smile.visible = !opts.wave;
    rig.open.visible = !!opts.wave;
    if (opts.wave) {
      rig.armR.rotation.x = 0;
      rig.armR.rotation.z = 2.55 + Math.sin(t * 9) * 0.32;
    } else {
      rig.armR.rotation.z = 0.14;
    }
  }

  // a still seated pose (for passengers and diners): thighs forward on the cushion, shins hanging from the knee,
  // hands in the lap (o.arms tilts the arms further forward, e.g. onto a table)
  function sit(o = {}) {
    for (const hip of [rig.legL, rig.legR]) {
      hip.rotation.x = -Math.PI / 2;
      const knee = new THREE.Group();
      knee.position.y = -0.3; knee.rotation.x = Math.PI / 2;
      for (const c of [...hip.children]) if (c.position.y < -0.3) { c.position.y += 0.3; knee.add(c); }
      hip.add(knee);
    }
    rig.armL.rotation.x = rig.armR.rotation.x = o.arms ?? -0.85;
    rig.armR.rotation.z = 0.14;
    body.rotation.x = -0.05;
    rig.head.rotation.set(o.nod || 0, o.turn || 0, o.tilt || 0);
    if (o.sleep) for (const e of rig.eyes) e.scale.y = 0.12;
    rig.smile.visible = true; rig.open.visible = false;
  }

  // a still lying pose (for patients): on the back in a slightly raised bed, head toward -z, hands resting on the tummy
  function lie(o = {}) {
    body.rotation.x = -Math.PI / 2 + 0.2;
    rig.armL.rotation.x = rig.armR.rotation.x = -0.35;
    rig.armR.rotation.z = 0.14;
    rig.head.rotation.set(o.nod || 0, o.turn || 0, o.tilt || 0);
    if (o.sleep) for (const e of rig.eyes) e.scale.y = 0.12;
    rig.smile.visible = true; rig.open.visible = false;
  }

  // a still standing pose (for people waiting in a queue; o.arms reaches forward, e.g. to wash up at a sink)
  function stand(o = {}) {
    if (o.arms != null) rig.armL.rotation.x = rig.armR.rotation.x = o.arms;
    rig.armR.rotation.z = 0.14;
    rig.head.rotation.set(o.nod || 0, o.turn || 0, o.tilt || 0);
    rig.smile.visible = true; rig.open.visible = false;
  }

  // call once the pose and held tool are set (sit() regroups the legs, so it must come first)
  function compact() { compactGroup(body, new Set([rig.smile, rig.open])); }

  build(look);
  return { root, setLook: build, animate, sit, lie, stand, compact };
}
