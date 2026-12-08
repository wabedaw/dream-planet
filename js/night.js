// Night time: a moon and stars, lamps that light the ground below them, windows lit room by room,
// glowing signs and bridges, and a warm lantern round the explorer. One switch fades between day and night.
import * as THREE from './three.js';
import { GLOW } from './toon.js';
import { NIGHT_MATS, canvasTex } from './builds.js';
import { orient, tangentToward, NORTH } from './sphere.js';

const C = c => new THREE.Color(c);
const DAY0 = { sky: ['#6f8d9a', '#a3b9bf', '#cbd7d5', '#e1e6dd'].map(C), fog: C('#bfcdce'), hs: C('#eef3f2'), hg: C('#5d7050'), hi: 1.55, sun: C('#fff0d8'), si: 2.35, fi: 0.4 };
const NIGHT = { sky: ['#0b1433', '#1b2b5e', '#33447a', '#565c86'].map(C), fog: C('#1f2a4a'), hs: C('#8a9bd0'), hg: C('#2f3a55'), hi: 0.78, sun: C('#b8c8ff'), si: 0.7, fi: 0.16 };
const STOPS = [0, 0.42, 0.78, 1];

// a soft round glow, white in the middle
const glowTex = () => canvasTex(64, 64, (x, w) => {
  const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, w);
});
const moonTex = () => canvasTex(128, 128, (x, w) => {
  const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,250,230,1)'); g.addColorStop(0.36, 'rgba(255,248,224,1)'); g.addColorStop(0.42, 'rgba(220,228,255,.35)'); g.addColorStop(1, 'rgba(200,215,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, w);
  x.fillStyle = 'rgba(200,196,178,.45)';
  for (const [cx, cy, r] of [[54, 52, 7], [74, 60, 5], [62, 76, 6], [50, 70, 3]]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
});

export function createNight({ scene, camera, hemi, sun, fill, world, R, explorer }) {
  // a planet may bring its own daytime sky (Egypt's is bluer and drier): world.look = { sky: [4 colours], fog, ground }
  const L = world.look, DAY = L ? { ...DAY0, sky: L.sky.map(C), fog: C(L.fog), hg: C(L.ground) } : DAY0;
  // the sky: one gradient redrawn while it fades
  const cv = document.createElement('canvas'); cv.width = 2; cv.height = 512;
  const cx = cv.getContext('2d'), sky = new THREE.CanvasTexture(cv); sky.colorSpace = THREE.SRGBColorSpace;
  scene.background = sky;
  const _c = new THREE.Color();
  function paintSky(k) {
    const gr = cx.createLinearGradient(0, 0, 0, 512);
    STOPS.forEach((s, i) => gr.addColorStop(s, '#' + _c.copy(DAY.sky[i]).lerp(NIGHT.sky[i], k).getHexString()));
    cx.fillStyle = gr; cx.fillRect(0, 0, 2, 512); sky.needsUpdate = true;
  }

  // stars far round the planet, and the moon where the light comes from
  const N = 1400, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const y = Math.random() * 2 - 1, r = Math.sqrt(1 - y * y), a = Math.random() * Math.PI * 2, d = 300;
    sp.set([Math.cos(a) * r * d, y * d, Math.sin(a) * r * d], i * 3);
    _c.set(['#ffffff', '#fff2cf', '#cfe0ff', '#ffffff'][i % 4]).multiplyScalar(0.6 + Math.random() * 0.4);
    sc.set([_c.r, _c.g, _c.b], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const starMat = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const starPts = new THREE.Points(sg, starMat); starPts.renderOrder = -2; starPts.frustumCulled = false;
  scene.add(starPts);
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), transparent: true, opacity: 0, depthWrite: false, fog: false }));
  moon.scale.setScalar(34); moon.renderOrder = -1; scene.add(moon);

  // every lamp: a halo round its head and a pool of light on the ground (or the bridge deck) below
  const gt = glowTex();
  const big = world.lamps.filter(l => !l.small), small = world.lamps.filter(l => l.small);
  const halo = (list, size, color) => {
    const p = new Float32Array(list.length * 3);
    list.forEach((l, i) => p.set(l.dir.clone().multiplyScalar(R + l.h).toArray(), i * 3));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ map: gt, size, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
    m.userData.pts = pts;
    return m;
  };
  const haloBig = halo(big, 2.2, '#ffd890'), haloSmall = halo(small, 0.75, '#ffe7b0');
  const poolMat = new THREE.MeshBasicMaterial({ map: gt, color: '#ffcf7e', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const pools = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), poolMat, world.lamps.length);
  const dm = new THREE.Object3D();
  world.lamps.forEach((l, i) => {
    const floor = l.small ? l.h - 0.72 + 0.03 : 0.035;
    orient(dm, l.dir, tangentToward(l.dir, Math.abs(l.dir.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : NORTH), floor);
    dm.scale.setScalar(l.small ? 0.7 : l.h > 3 ? 2.3 : 1.7); dm.updateMatrix();
    pools.setMatrixAt(i, dm.matrix);
  });
  pools.frustumCulled = false; pools.renderOrder = 1; scene.add(pools);

  // a warm lantern glow round the explorer, so the way ahead is never pitch dark. It is the only point light in the
  // world: during the fireworks it jumps to each burst instead, so the water and the towers flash with its colour
  const lantern = new THREE.PointLight('#ffd49a', 0, 9, 1.4);
  scene.add(lantern);
  let flash = null;

  // signs, screens and lights made of their own glowing material shine brighter after dark
  let glows = null;
  const windowMats = new Set(NIGHT_MATS.map(n => n.m));
  function findGlows() {
    glows = new Map();
    scene.traverse(o => {
      for (const m of [].concat(o.material || [])) {
        if (!m.emissive || m.emissiveMap || windowMats.has(m) || m.vertexColors || glows.has(m)) continue;
        if (m.emissive.getHex() !== 0 && m.emissiveIntensity > 0) glows.set(m, m.emissiveIntensity);
      }
    });
  }

  let k = -1, target = 0;
  function apply(v) {
    k = v;
    paintSky(v);
    scene.fog.color.copy(DAY.fog).lerp(NIGHT.fog, v);
    hemi.color.copy(DAY.hs).lerp(NIGHT.hs, v); hemi.groundColor.copy(DAY.hg).lerp(NIGHT.hg, v); hemi.intensity = DAY.hi + (NIGHT.hi - DAY.hi) * v;
    sun.color.copy(DAY.sun).lerp(NIGHT.sun, v); sun.intensity = DAY.si + (NIGHT.si - DAY.si) * v;
    fill.intensity = DAY.fi + (NIGHT.fi - DAY.fi) * v;
    starMat.opacity = v * v; moon.material.opacity = v; moon.visible = v > 0.01; starPts.visible = v > 0.01;
    haloBig.opacity = haloSmall.opacity = v * 0.95; poolMat.opacity = v * 0.5;
    haloBig.userData.pts.visible = haloSmall.userData.pts.visible = v > 0.01;
    pools.visible = v > 0.01;
    lantern.intensity = v * 5;
    GLOW.value = 1 + v * 1.8;
    for (const n of NIGHT_MATS) {
      if (n.dayMap) { const lit = v > 0.5; n.m.emissiveMap = lit ? n.t : n.dayMap; n.m.emissiveIntensity = lit ? n.k * (v * 2 - 1) : n.day * (1 - v * 2); }
      else n.m.emissiveIntensity = n.k * v;
    }
    if (!glows) findGlows();
    for (const [m, base] of glows) m.emissiveIntensity = base * (m.userData.nightDim ? 1 - v * 0.85 : 1 + v * 1.5);
  }

  const _d = new THREE.Vector3();
  return {
    useFlash(f) { flash = f; },
    set(on, now = false) { target = on ? 1 : 0; if (now) apply(target); },
    get on() { return target === 1; },
    // how dark it is right now, 0 (day) to 1 (night)
    get k() { return k; },
    update(dt) {
      if (k !== target) apply(Math.abs(target - k) < dt / 1.4 ? target : k + Math.sign(target - k) * dt / 1.4);
      if (k <= 0) return;
      _d.copy(sun.position).sub(sun.target.position).normalize();
      moon.position.copy(camera.position).addScaledVector(_d, 290);
      if (flash && flash.intensity > 2) {
        lantern.position.copy(flash.position); lantern.color.copy(flash.color);
        lantern.intensity = flash.intensity * k; lantern.distance = 34; lantern.decay = 1.3;
        return;
      }
      const e = explorer();
      lantern.position.copy(e.pos).multiplyScalar(R + e.h + 1.7);
      lantern.color.set('#ffd49a'); lantern.intensity = k * 5; lantern.distance = 9; lantern.decay = 1.4;
    },
  };
}
