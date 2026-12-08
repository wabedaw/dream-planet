// Fireworks over Marina Bay. Each career the explorer finishes earns one show; it is launched from the little
// console on the waterfront beside the hotel towers, after dark. Three barges on the bay send the rockets up.
import * as THREE from './three.js';
import { LL } from './i18n.js';
import { P, box, cyl, sph, glowMat, signMat, bake, canvasTex } from './builds.js';
import { polar, orient, tangentToward } from './sphere.js';

const DEG = Math.PI / 180;
const COLORS = ['#ff4d5e', '#ffcf4d', '#5dff8a', '#5db8ff', '#c77dff', '#ff7ac8', '#ffffff', '#59ffe8', '#ff9a3d'];
const GOLD = '#ffc44d';
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// the shapes a burst can make, as directions in its own frame: x to the side, y up, z towards the viewer
const fib = (n, r) => Array.from({ length: n }, (_, i) => {
  const y = 1 - (i + 0.5) / n * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996 + r() * 0.2;
  return [Math.cos(a) * rr, y, Math.sin(a) * rr];
});
const outline = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2));
const SHAPES = {
  heart: r => outline(80, t => [16 * Math.sin(t) ** 3 / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 + 0.15, (r() - 0.5) * 0.12]),
  star: r => outline(90, t => {
    const k = t / (Math.PI * 2) * 10, i = Math.floor(k), f = k - i;
    const a0 = i * Math.PI / 5 + Math.PI / 2, a1 = (i + 1) * Math.PI / 5 + Math.PI / 2, r0 = i % 2 ? 0.42 : 1, r1 = i % 2 ? 1 : 0.42;
    const x = Math.cos(a0) * r0 * (1 - f) + Math.cos(a1) * r1 * f, y = Math.sin(a0) * r0 * (1 - f) + Math.sin(a1) * r1 * f;
    return [x, y, (r() - 0.5) * 0.1];
  }),
  smiley: r => [
    ...outline(60, t => [Math.cos(t), Math.sin(t), 0]),
    ...[-0.36, 0.36].flatMap(x => outline(8, t => [x + Math.cos(t) * 0.09, 0.3 + Math.sin(t) * 0.09, 0])),
    ...Array.from({ length: 18 }, (_, i) => { const a = (200 + i / 17 * 140) * DEG; return [Math.cos(a) * 0.58, Math.sin(a) * 0.58 + 0.02, 0]; }),
  ],
  ring: r => { const tilt = (r() - 0.5) * 1.2; return outline(64, t => [Math.cos(t), Math.sin(t) * Math.cos(tilt), Math.sin(t) * Math.sin(tilt)]); },
};

export function createFireworks({ scene, renderer, R, world, camera, sfx }) {
  const U = 1 / R;
  const fromSouth = (D, az) => polar(Math.PI - D * U, az * DEG);
  // where things are: the console on the waterfront beside the hotel, three barges out on the bay in front of it
  // (another planet may put them elsewhere: world.show gives the console's spot, the middle of the show and the barges)
  const S = world.show || { spot: fromSouth(7.85, 62), mid: fromSouth(3.3, 35), barges: [[3.7, 18], [3.2, 35], [3.7, 52]].map(([D, a]) => fromSouth(D, a)), sign: LL('烟花台', 'Fireworks Stand') };
  const spot = S.spot, bayMid = S.mid, barges = S.barges;
  const up = bayMid.clone();
  const toBay = tangentToward(spot, bayMid);
  const center = bayMid.clone().multiplyScalar(R + 5.0);

  // ----- the console: a little podium with a big red button and a lit sign -----
  const con = new THREE.Group();
  P(con, box(0.9, 0.8, 0.55), '#2d3b4a', 0, 0.4, 0);
  P(con, box(0.96, 0.08, 0.62), '#c9a24a', 0, 0.82, 0);
  P(con, cyl(0.16, 0.18, 0.08, 18), '#3a3a3a', 0, 0.9, 0.04);
  const button = P(con, sph(0.13, 16, 10), glowMat('#ff3b3b', 0.6), 0, 0.95, 0.04, { s: [1, 0.55, 1], noShadow: true });
  P(con, box(0.05, 1.1, 0.05), '#2d3b4a', -0.38, 1.35, -0.2);
  P(con, box(0.05, 1.1, 0.05), '#2d3b4a', 0.38, 1.35, -0.2);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), signMat(S.sign, { bg: '#1f2a52', fg: '#ffd76a', aspect: 2.6, glow: 0.55, double: true }));
  sg.position.set(0, 1.95, -0.2); sg.rotation.y = Math.PI; con.add(sg);   // read from the promenade, behind the console
  orient(con, spot, toBay, 0);
  scene.add(con);
  bake(con);
  void button;
  world.obstacles.push({ dir: spot.clone(), r: 0.5 * U });
  // ----- the barges -----
  const bg = new THREE.Group();
  for (const b of barges) {
    const g = new THREE.Group();
    P(g, box(1.5, 0.28, 1.0), '#33404a', 0, 0.06, 0);
    P(g, box(1.3, 0.06, 0.8), '#5a6670', 0, 0.23, 0);
    for (const x of [-0.4, 0, 0.4]) for (const z of [-0.2, 0.2]) P(g, cyl(0.07, 0.07, 0.36, 8), '#8a3a2a', x, 0.42, z, { rz: x * 0.3 });
    orient(g, b, tangentToward(b, spot), 0);
    bg.add(g);
  }
  scene.add(bg);
  bake(bg);

  // ----- sparks: one pool of glowing points -----
  const MAX = 9000;
  const pos = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3);
  const alpha = new Float32Array(MAX), size = new Float32Array(MAX), life = new Float32Array(MAX), max = new Float32Array(MAX);
  const drag = new Float32Array(MAX), grav = new Float32Array(MAX), twinkle = new Uint8Array(MAX);
  let n = 0;
  const geo = new THREE.BufferGeometry();
  const aPos = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), aCol = new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage);
  const aAlpha = new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage), aSize = new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', aPos); geo.setAttribute('color', aCol); geo.setAttribute('aAlpha', aAlpha); geo.setAttribute('aSize', aSize);
  geo.setDrawRange(0, 0);
  const dot = canvasTex(64, 64, (x, w) => {
    const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,.8)'); g.addColorStop(0.5, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
  });
  const uH = { value: 400 };
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: dot }, uH },
    vertexShader: `attribute float aSize; attribute float aAlpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float uH;
      void main() { vC = color; vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * projectionMatrix[1][1] * uH / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; varying vec3 vC; varying float vA;
      void main() { float a = texture2D(map, gl_PointCoord).a; gl_FragColor = vec4(mix(vC, vec3(1.0), a * a * 0.45) * 1.25, a * vA); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; pts.renderOrder = 3;
  scene.add(pts);
  // each burst flashes the water and the towers with its colour (the night's one point light does the lighting)
  const flash = { position: new THREE.Vector3(), color: new THREE.Color(), intensity: 0 };

  const _c = new THREE.Color();
  function spark(p, v, color, o = {}) {
    if (n >= MAX) return;
    const i = n++;
    pos.set([p.x, p.y, p.z], i * 3); vel.set([v.x, v.y, v.z], i * 3);
    _c.set(color); col.set([_c.r, _c.g, _c.b], i * 3);
    max[i] = life[i] = o.life ?? 1.6 + Math.random() * 0.5;
    size[i] = (o.size ?? 0.34) * 1.2; drag[i] = o.drag ?? 1.35; grav[i] = o.grav ?? 1; twinkle[i] = o.twinkle ? 1 : 0; alpha[i] = 1;
  }
  function kill(i) {
    const j = --n;
    if (i === j) return;
    for (const a of [pos, vel, col]) { a[i * 3] = a[j * 3]; a[i * 3 + 1] = a[j * 3 + 1]; a[i * 3 + 2] = a[j * 3 + 2]; }
    for (const a of [alpha, size, life, max, drag, grav, twinkle]) a[i] = a[j];
  }

  // rockets and the comets some bursts throw out are few, so they live as plain objects and leave sparks behind
  const rockets = [], comets = [];
  const G = 4.6, _v = new THREE.Vector3(), _p = new THREE.Vector3(), _side = new THREE.Vector3(), _fwd = new THREE.Vector3();
  function frameAt(p) {
    const u = p.clone().normalize();
    _fwd.copy(camera.position).sub(p).addScaledVector(u, -camera.position.clone().sub(p).dot(u)).normalize();
    _side.crossVectors(u, _fwd).normalize();
    return u;
  }
  const pan = p => Math.max(-0.8, Math.min(0.8, _v.copy(p).sub(camera.position).dot(_p.set(1, 0, 0).applyQuaternion(camera.quaternion)) / 12));

  function burst(p, s) {
    const u = frameAt(p), r = s.r, c1 = s.c1, c2 = s.c2, sp = s.big ? 4.9 : 3.9;
    const out = (d, k, color, o) => spark(p, _v.copy(_side).multiplyScalar(d[0] * k).addScaledVector(u, d[1] * k).addScaledVector(_fwd, d[2] * k), color, o);
    switch (s.pat) {
      case 'heart': case 'star': case 'smiley':
        for (const d of SHAPES[s.pat](r)) out(d, sp * 0.9, s.pat === 'heart' ? '#ff5a8a' : s.pat === 'star' ? '#ffd84d' : '#ffe14d', { grav: 0.18, drag: 1.5, life: 1.9, size: 0.36 });
        break;
      case 'ring':
        for (const d of SHAPES.ring(r)) out(d, sp, c1, { grav: 0.5, life: 1.7 });
        for (const d of fib(30, r)) out(d, sp * 0.35, c2, { life: 1.2, size: 0.28 });
        break;
      case 'willow':
        for (const d of fib(s.big ? 170 : 120, r)) out(d, sp * 0.95, GOLD, { grav: 1.6, drag: 1.05, life: 2.8 + r() * 0.6, size: 0.3, twinkle: true });
        break;
      case 'double':
        for (const d of fib(110, r)) out(d, sp, c1);
        for (const d of fib(50, r)) out(d, sp * 0.45, c2, { size: 0.3 });
        break;
      case 'glitter':
        for (const d of fib(130, r)) out(d, sp, c1, { twinkle: true, life: 2.1, size: 0.3 });
        break;
      case 'crossette': case 'palm':
        for (let k = 0; k < (s.pat === 'palm' ? 8 : 10); k++) {
          const a = k / (s.pat === 'palm' ? 8 : 10) * Math.PI * 2, e = s.pat === 'palm' ? 0.35 + r() * 0.5 : (r() - 0.5) * 1.2;
          const d = new THREE.Vector3().copy(_side).multiplyScalar(Math.cos(a) * Math.cos(e)).addScaledVector(_fwd, Math.sin(a) * Math.cos(e)).addScaledVector(u, Math.sin(e));
          comets.push({ p: p.clone(), v: d.multiplyScalar(sp * (s.pat === 'palm' ? 1.05 : 0.9)), t: 0, end: s.pat === 'palm' ? 1.5 : 0.65, color: s.pat === 'palm' ? GOLD : c1, split: s.pat === 'crossette' ? c2 : null });
        }
        break;
      default:
        for (const d of fib(s.big ? 190 : 140, r)) out(d, sp * (0.92 + r() * 0.12), r() < 0.85 ? c1 : c2);
    }
    // the flash, and a little ring of white sparks at the heart of every burst
    for (const d of fib(14, r)) out(d, 1.2, '#ffffff', { life: 0.35, size: 0.5 });
    flash.position.copy(p); flash.color.set(s.pat === 'heart' ? '#ff5a8a' : s.pat === 'willow' || s.pat === 'palm' ? GOLD : c1); flash.intensity = s.big ? 260 : 170;
    sfx.boom(pan(p), s.big ? 1.25 : 1);
  }

  let show = null, active = false, onEnd = null;
  function script(k) {
    const r = rng(k * 7919 + 17), list = [];
    const pats = ['peony', 'ring', 'heart', 'willow', 'double', 'star', 'crossette', 'glitter', 'smiley', 'palm', 'peony', 'ring', 'double', 'heart'];
    for (let i = pats.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pats[i], pats[j]] = [pats[j], pats[i]]; }
    const pick = () => COLORS[Math.floor(r() * COLORS.length)];
    let t = 0.5;
    pats.forEach((pat, i) => { list.push({ t, b: i % 3, pat, c1: pick(), c2: pick(), h: 6.0 + r() * 2.4, r }); t += 1.35 + r() * 0.7; });
    // the finale: a quick volley, then three golden willows together
    t += 0.6;
    for (let i = 0; i < 15; i++) { list.push({ t, b: i % 3, pat: i % 5 === 4 ? 'glitter' : i % 3 ? 'peony' : 'double', c1: pick(), c2: pick(), h: 5.6 + r() * 3, r }); t += 0.3; }
    t += 0.9;
    for (let b = 0; b < 3; b++) list.push({ t, b, pat: 'willow', c1: GOLD, c2: GOLD, h: 7.6 + (b === 1 ? 0.8 : 0), big: true, r });
    return list;
  }
  function launch(s) {
    const b = barges[s.b], u = b.clone();
    const p = b.clone().multiplyScalar(R + 0.5);
    const v = u.clone().multiplyScalar(Math.sqrt(2 * G * s.h)).addScaledVector(tangentToward(b, bayMid), b.angleTo(bayMid) > 1e-4 ? 0.5 : 0);
    rockets.push({ p, v, s, u });
    sfx.whistle(pan(p));
  }

  return {
    spot, center, toBay, flash,
    get active() { return active; },
    start(k, done) {
      show = { list: script(k), i: 0, t: 0 }; active = true; onEnd = done;
    },
    update(dt) {
      uH.value = renderer.domElement.height / 2;
      if (!active) return;
      if (show) {
        show.t += dt;
        while (show.i < show.list.length && show.list[show.i].t <= show.t) launch(show.list[show.i++]);
        if (show.i >= show.list.length) show = null;
      }
      for (let k = rockets.length - 1; k >= 0; k--) {
        const o = rockets[k];
        o.v.addScaledVector(o.u, -G * dt); o.p.addScaledVector(o.v, dt);
        spark(o.p, _v.copy(o.v).multiplyScalar(-0.1).addScaledVector(o.u, -0.3), '#ffdca0', { life: 0.45, size: 0.22, grav: 0.4, drag: 2 });
        if (o.v.dot(o.u) <= 0.4) { burst(o.p, o.s); rockets.splice(k, 1); }
      }
      for (let k = comets.length - 1; k >= 0; k--) {
        const o = comets[k];
        o.t += dt; o.v.multiplyScalar(Math.exp(-1.1 * dt)).addScaledVector(up, -G * 0.35 * dt); o.p.addScaledVector(o.v, dt);
        spark(o.p, _v.set(0, 0, 0), o.color, { life: 0.7, size: 0.3, grav: 0.6, drag: 2, twinkle: !o.split });
        if (o.t >= o.end) {
          if (o.split) for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + 0.4; spark(o.p, _v.copy(_side).multiplyScalar(Math.cos(a) * 2.6).addScaledVector(up, Math.sin(a) * 2.6), o.split, { life: 0.9, size: 0.3 }); }
          comets.splice(k, 1);
        }
      }
      const g = G * 0.42 * dt;
      for (let i = 0; i < n; i++) {
        life[i] -= dt;
        if (life[i] <= 0) { kill(i); i--; continue; }
        const dr = Math.exp(-drag[i] * dt), gi = g * grav[i], i3 = i * 3;
        vel[i3] = vel[i3] * dr - up.x * gi; vel[i3 + 1] = vel[i3 + 1] * dr - up.y * gi; vel[i3 + 2] = vel[i3 + 2] * dr - up.z * gi;
        pos[i3] += vel[i3] * dt; pos[i3 + 1] += vel[i3 + 1] * dt; pos[i3 + 2] += vel[i3 + 2] * dt;
        const f = life[i] / max[i];
        alpha[i] = Math.min(1, f * 1.8) * (twinkle[i] && Math.random() < 0.45 ? 0.2 : 1);
      }
      flash.intensity *= Math.exp(-6 * dt);
      geo.setDrawRange(0, n);
      for (const a of [aPos, aCol, aAlpha, aSize]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
      if (!show && !rockets.length && !comets.length && n === 0) { active = false; flash.intensity = 0; if (onEnd) onEnd(); }
    },
  };
}
