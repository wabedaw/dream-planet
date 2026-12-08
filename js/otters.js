// A family of smooth-coated otters on the Singapore River: two parents and four pups swim up and down the river in a line,
// the parents dive and come up with a fish, then everyone climbs out onto the grass of the east bank to eat, chase,
// roll and keep watch, before sliding back into the water. The six otters share five instanced meshes (body, head,
// tail, legs, fish), so the whole family draws in five calls however many of them are on screen.
import * as THREE from './three.js';
import { mat } from './toon.js';
import { P, box, cyl, sph, bake } from './builds.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4;
const FUR = '#6b4630', DARK = '#55372a', PALE = '#cfb99c', BELLY = '#8a684c', NOSE = '#211813', PAW = '#3d291e';

// ---------- the model: every part in the otter's own frame (y up, +z forward, feet at y = 0) ----------
function part(build) {
  const g = new THREE.Group();
  build(g);
  bake(g);
  const m = g.children.find(c => c.isMesh);
  return { geo: m.geometry, mat: m.material };
}
const BODY = () => part(g => {
  P(g, sph(1, 18, 12), FUR, 0, 0.13, 0, { s: [0.12, 0.105, 0.3] });
  P(g, sph(1, 14, 10), DARK, 0, 0.168, -0.03, { s: [0.085, 0.06, 0.24] });
  P(g, sph(1, 14, 10), BELLY, 0, 0.095, 0.04, { s: [0.095, 0.058, 0.22] });
  P(g, sph(1, 14, 10), FUR, 0, 0.165, 0.22, { s: [0.085, 0.085, 0.13] });
  P(g, sph(1, 12, 8), PALE, 0, 0.13, 0.26, { s: [0.06, 0.05, 0.09] });
});
const NECK = [0, 0.18, 0.26];
const HEAD = () => part(g => {
  P(g, sph(1, 16, 12), FUR, 0, 0.2, 0.34, { s: [0.085, 0.074, 0.09] });
  P(g, sph(1, 12, 8), PALE, 0, 0.176, 0.405, { s: [0.056, 0.042, 0.05] });
  P(g, sph(1, 10, 8), PALE, 0, 0.156, 0.35, { s: [0.06, 0.035, 0.06] });
  P(g, sph(0.022, 8, 6), NOSE, 0, 0.198, 0.452, { s: [1.3, 0.8, 0.8] });
  for (const s of [-1, 1]) {
    P(g, sph(0.014, 8, 6), NOSE, s * 0.042, 0.228, 0.398);
    P(g, sph(0.02, 8, 6), DARK, s * 0.062, 0.255, 0.31, { s: [1, 0.7, 0.6] });
    for (const k of [-1, 1]) P(g, box(0.075, 0.004, 0.004), '#ece6da', s * 0.075, 0.186 + k * 0.008, 0.424, { ry: s * 0.25, rz: k * 0.15, noShadow: true });
  }
});
const TAIL_AT = [0, 0.115, -0.25];
const TAIL = () => part(g => {
  P(g, new THREE.ConeGeometry(0.068, 0.44, 10, 1), FUR, 0, 0.115, -0.47, { rx: -Math.PI / 2, s: [1, 1, 0.75] });
});
// a leg hangs from its hip at the origin
const LEG = () => part(g => {
  P(g, cyl(0.036, 0.03, 0.1, 8), FUR, 0, -0.045, 0);
  P(g, sph(1, 10, 6), PAW, 0, -0.1, 0.018, { s: [0.04, 0.022, 0.055] });
});
const LEGS = [[-0.075, 0.1, 0.16, 0], [0.075, 0.1, 0.16, Math.PI], [-0.08, 0.1, -0.15, Math.PI], [0.08, 0.1, -0.15, 0]];
// a little silver fish lying across the mouth
const MOUTH = [0, 0.168, 0.468];
const FISH = () => part(g => {
  const silver = mat('#bac7cd', { roughness: 0.35, metalness: 0.4 });
  P(g, sph(1, 12, 8), silver, 0, 0, 0, { s: [0.085, 0.032, 0.022] });
  P(g, new THREE.ConeGeometry(0.03, 0.05, 6), silver, -0.1, 0, 0, { rz: -Math.PI / 2, s: [1, 1, 0.35] });
  for (const s of [-1, 1]) P(g, sph(0.008, 6, 4), '#1d2226', 0.058, 0.008, s * 0.017);
});

// ---------- the family's day, on a chart of the river: s units along it (from the lawn), x units across (+x the lawn side) ----------
const N = 6, T = 56, VS = 0.6, GAP_T = 1.25, WALK_IN = 2.4, WALK_OUT = 1.8;
const SIZE = [1.2, 1.3, 0.75, 0.72, 0.7, 0.76];
const START = k => 5 + GAP_T * k;
// up the river, round, down past the lawn, round again and back to the lawn
const UP = 4.5, DOWN = 3.5;
const ROUTE = new THREE.CatmullRomCurve3([
  [0.45, 0.3], [1.4, -0.05], [2.4, 0.3], [3.4, -0.25], [UP - 0.4, 0.2], [UP, 0.45], [UP + 0.4, 0.05], [UP, -0.4], [UP - 0.6, -0.35],
  [UP - 1.8, 0.25], [1.6, -0.3], [0.4, 0.25], [-0.8, -0.3], [-2.0, 0.25], [-DOWN + 0.5, -0.05], [-DOWN, 0.4], [-DOWN - 0.35, 0.0], [-DOWN, -0.4],
  [-DOWN + 0.7, -0.3], [-1.8, 0.3], [-0.6, 0.0], [0.15, 0.5], [0.3, 0.85],
].map(([s, x]) => new V3(s, x, 0)));
const L = ROUTE.getLength();
const E_IN = [0.5, 1.25], W0 = [0.45, 0.3], E_OUT = [0.2, 1.3], EXIT = [0.3, 0.85];
// where each of them dives along the route (units from the start); the parents come up with a fish
const DIVES = [[[7.6, 9.2]], [[9.8, 11.6]], ...[0, 1, 2, 3].map(() => [[3.0, 3.45], [13.6, 14.05]])];
const CATCH = [9.2, 11.6];
const EAT = [9.5, 8.5];
const sm = x => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };

function play(k, t, tl) {
  switch (k) {
    case 0: return { s: -0.5, x: 2.0, mode: tl < EAT[0] ? 'eat' : 'rest', psi: -Math.PI / 2 + (tl < EAT[0] ? 0 : 0.5 * Math.sin(t * 0.45)), fish: 1 - sm((tl - 1) / (EAT[0] - 1.5)) };
    case 1: return { s: 0.8, x: 2.3, mode: tl < EAT[1] ? 'eat' : 'sit', psi: -Math.PI / 2 + 0.35 + (tl < EAT[1] ? 0 : 0.9 * Math.sin(t * 0.55)), fish: 1 - sm((tl - 1) / (EAT[1] - 1.5)) };
    case 2: case 3: {
      const a = t * 2.3 + (k === 3 ? Math.PI : 0), r = 0.5 + 0.1 * Math.sin(t * 0.9);
      return { s: 0.25 + r * Math.cos(a), x: 3.1 + r * Math.sin(a), mode: 'run' };
    }
    case 4: return { s: -1.2 + 0.15 * Math.sin(t * 0.7), x: 2.9, mode: 'roll', psi: Math.PI * 0.15 };
    default: {
      const u = (Math.sin(t * 1.3) + 1) / 2;
      return { s: -0.25 + 0.4 * u, x: 2.55 + 0.3 * u, mode: 'hop' };
    }
  }
}
function along(pts, u) {
  const segs = [];
  let tot = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(l); tot += l; }
  let d = Math.min(1, Math.max(0, u)) * tot, i = 0;
  while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
  const f = segs[i] ? d / segs[i] : 0;
  return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
}
const _rp = new V3();
// where otter k is at time t, and what it is doing
function where(k, t) {
  const tc = ((t % T) + T) % T, st = START(k), en = st + L / VS, land = en + WALK_OUT, dep = st - WALK_IN;
  if (tc < dep) return play(k, t, tc + T - land);
  if (tc < st) {
    const a = play(k, t - (tc - dep), dep + T - land);
    const [s, x] = along([[a.s, a.x], E_IN, W0], (tc - dep) / WALK_IN);
    return { s, x, mode: 'run' };
  }
  if (tc < en) {
    const r = (tc - st) * VS;
    ROUTE.getPointAt(Math.min(1, r / L), _rp);
    const dive = DIVES[k].some(([a, b]) => r > a && r < b);
    return { s: _rp.x, x: _rp.y, mode: dive ? 'dive' : 'swim', fish: k < 2 && r >= CATCH[k] ? 1 : 0 };
  }
  if (tc < land) {
    const b = play(k, t + (land - tc), 0);
    const [s, x] = along([EXIT, E_OUT, [b.s, b.x]], (tc - en) / WALK_OUT);
    return { s, x, mode: 'run', fish: k < 2 ? 1 : 0 };
  }
  return play(k, t, tc - land);
}

// how the body, head, tail and legs sit in each kind of moment
const POSE = {
  swim: { h: -0.1, lift: 0, pitch: -0.06, headP: -0.2, tailP: 0.05, front: 0.5, back: 1.25, amp: 0.45, wig: 0.3 },
  dive: { h: -0.62, lift: 0, pitch: 0.8, headP: 0.1, tailP: 0.6, front: 1.0, back: 1.3, amp: 0.3, wig: 0.15 },
  run: { h: 0, lift: 0, pitch: -0.03, headP: -0.05, tailP: 0.15, front: 0, back: 0, amp: 0.7, wig: 0.12 },
  hop: { h: 0, lift: 0, pitch: 0, headP: -0.1, tailP: 0.25, front: -0.3, back: 0.3, amp: 0.5, wig: 0.1 },
  eat: { h: 0, lift: -0.035, pitch: 0.06, headP: 0.5, tailP: 0, front: -1.15, back: 1.0, amp: 0, wig: 0.05 },
  rest: { h: 0, lift: -0.035, pitch: 0.02, headP: -0.15, tailP: 0, front: -0.9, back: 1.0, amp: 0, wig: 0.05 },
  sit: { h: 0, lift: 0, pitch: -1.2, headP: 1.0, tailP: 1.15, front: 0.8, back: 1.15, amp: 0, wig: 0.08 },
  roll: { h: 0, lift: 0.03, pitch: 0, headP: 0, tailP: 0, front: -0.6, back: 0.8, amp: 0.5, wig: 0.2 },
};
const KEYS = ['h', 'lift', 'pitch', 'headP', 'tailP', 'front', 'back', 'amp', 'wig'];
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// chart(s, x) → { dir, along, side } on the planet; s0 is the lawn's place along the river
export function otterFamily(chart, s0, R) {
  const group = new THREE.Group();
  const mk = (p, n) => {
    const m = new THREE.InstancedMesh(p.geo, p.mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const body = mk(BODY(), N), head = mk(HEAD(), N), tail = mk(TAIL(), N), legs = mk(LEG(), N * 4), fish = mk(FISH(), N);
  fish.castShadow = false;
  const st = Array.from({ length: N }, () => ({ psi: 0, ph: Math.random() * 6, roll: 0, fish: 0, ...POSE.run }));
  const mRoot = new M4(), mBody = new M4(), mHead = new M4(), mT = new M4(), mA = new M4(), mB = new M4(), ZERO = new M4().makeScale(0, 0, 0);
  const e = new THREE.Euler(), bx = new V3(), fwd = new V3(), sc = new V3(), toP = new V3();
  const pivot = (out, base, p, rx, ry, rz) => {
    out.multiplyMatrices(base, mA.makeTranslation(p[0], p[1], p[2]));
    out.multiply(mB.makeRotationFromEuler(e.set(rx, ry, rz, 'YXZ')));
    return out.multiply(mA.makeTranslation(-p[0], -p[1], -p[2]));
  };

  function update(t, dt, pp, boatPos) {
    if (!group.visible) return;
    const kk = 1 - Math.exp(-dt * 8), kh = 1 - Math.exp(-dt * 4), kp = 1 - Math.exp(-dt * 7);
    for (let k = 0; k < N; k++) {
      const o = st[k], a = where(k, t), b = where(k, t + 0.1);
      const ds = b.s - a.s, dx = b.x - a.x, speed = Math.hypot(ds, dx) / 0.1;
      const fr = chart(s0 + a.s, a.x);
      let mode = a.mode;
      const wet = Math.abs(a.x) < 0.95;
      if (wet && boatPos && fr.dir.angleTo(boatPos) * R < 1.4) mode = 'dive';
      if (!wet && (mode === 'swim' || mode === 'dive')) mode = 'run';
      // which way to face: where it is going, or where the moment says (the watchful parent looks at the explorer)
      let psi = a.psi ?? (speed > 0.05 ? Math.atan2(dx, ds) : o.psi);
      if (k === 1 && mode === 'sit' && pp && pp.angleTo(fr.dir) * R < 4.5) {
        toP.copy(pp).normalize().addScaledVector(fr.dir, -pp.dot(fr.dir) / pp.length());
        psi = Math.atan2(toP.dot(fr.side), toP.dot(fr.along));
      }
      o.psi = lerpA(o.psi, psi, kp);
      const tg = POSE[mode];
      for (const key of KEYS) o[key] += (tg[key] - o[key]) * (key === 'h' ? kh : kk);
      o.fish += ((a.fish || 0) - o.fish) * kk;
      o.ph += dt * (mode === 'swim' || mode === 'dive' ? 6 : mode === 'roll' ? 9 : 5 + speed * 9);
      if (mode === 'roll') { const c = (t * 0.33 + k * 0.1) % 1; o.roll = c < 0.55 ? sm(c / 0.55) * Math.PI * 4 : 0; }
      else o.roll = lerpA(o.roll, 0, kk);
      const hop = mode === 'hop' ? Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.12 : 0;
      const lope = mode === 'run' ? Math.sin(o.ph * 2) * 0.06 * Math.min(1, speed) : 0;
      const bob = mode === 'swim' ? Math.sin(t * 3 + k) * 0.012 : 0;

      // the root: on the planet, facing its way, sized as parent or pup
      fwd.copy(fr.along).multiplyScalar(Math.cos(o.psi)).addScaledVector(fr.side, Math.sin(o.psi));
      fwd.addScaledVector(fr.dir, -fwd.dot(fr.dir)).normalize();
      bx.crossVectors(fr.dir, fwd);
      mRoot.makeBasis(bx, fr.dir, fwd).scale(sc.setScalar(SIZE[k])).setPosition(fr.dir.x * R, fr.dir.y * R, fr.dir.z * R);
      mT.multiplyMatrices(mRoot, mA.makeTranslation(0, o.h + o.lift + hop + bob, 0));
      pivot(mBody, mT, [0, 0.1, -0.18], o.pitch + lope + (mode === 'hop' ? -Math.cos(t * Math.PI * 1.6) * 0.25 : 0), 0, 0);
      pivot(mBody, mBody, [0, 0.13, 0], 0, 0, o.roll);
      body.setMatrixAt(k, mBody);
      const chew = mode === 'eat' ? Math.sin(t * 13 + k) * 0.1 : 0;
      const look = mode === 'rest' || mode === 'sit' ? 0 : Math.sin(t * 0.8 + k * 2) * 0.25;
      pivot(mHead, mBody, NECK, o.headP + chew, look, 0);
      head.setMatrixAt(k, mHead);
      pivot(mT, mBody, TAIL_AT, o.tailP, Math.sin(t * 5 + k) * o.wig, 0);
      tail.setMatrixAt(k, mT);
      LEGS.forEach(([x, y, z, off], i) => {
        const front = i < 2, sw = (front ? o.front : o.back) + o.amp * Math.sin(o.ph + off);
        mT.multiplyMatrices(mBody, mA.makeTranslation(x, y, z)).multiply(mB.makeRotationX(sw));
        legs.setMatrixAt(k * 4 + i, mT);
      });
      if (o.fish < 0.03) fish.setMatrixAt(k, ZERO);
      else {
        mT.multiplyMatrices(mHead, mA.makeTranslation(MOUTH[0], MOUTH[1], MOUTH[2]));
        mT.multiply(mB.makeRotationY(Math.sin(t * 9 + k) * 0.25)).multiply(mA.makeScale(o.fish, o.fish, o.fish));
        fish.setMatrixAt(k, mT);
      }
    }
    for (const m of [body, head, tail, legs, fish]) m.instanceMatrix.needsUpdate = true;
  }
  return { group, update };
}
