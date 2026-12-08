// Nature looks for the planet: grassy ground, rippling water, swaying trees and grass tufts.
import * as THREE from './three.js';
import { soft } from './toon.js';

const V3 = THREE.Vector3;

// ---------- noise ----------
function hash3(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const fade = t => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
// smooth 3D value noise in 0..1
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const GLSL_NOISE = `
float nzHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(nzHash(i), nzHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(nzHash(i + vec3(0.0, 1.0, 0.0)), nzHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(nzHash(i + vec3(0.0, 0.0, 1.0)), nzHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(nzHash(i + vec3(0.0, 1.0, 1.0)), nzHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
// sample the detail texture from three sides, weighted by the surface direction
vec4 triplanar(sampler2D t, vec3 p, vec3 n) {
  vec3 w = abs(n); w = w * w; w = w * w; w /= (w.x + w.y + w.z);
  return texture(t, p.yz) * w.x + texture(t, p.xz) * w.y + texture(t, p.xy) * w.z;
}`;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- detail texture: R = grass blades, G = stone grain, B = leaves ----------
export function detailTexture() {
  const S = 256, rnd = rng(9);
  const layer = draw => {
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const x = cv.getContext('2d');
    draw(x);
    return x.getImageData(0, 0, S, S).data;
  };
  // draw a shape at every wrapped copy that touches the tile, so it repeats without seams
  const wrap = (px, py, m, f) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const X = px + ox, Y = py + oy; if (X > -m && X < S + m && Y > -m && Y < S + m) f(X, Y); } };
  const grass = layer(x => {
    x.fillStyle = 'rgb(118,118,118)'; x.fillRect(0, 0, S, S);
    x.lineCap = 'round';
    for (let i = 0; i < 3400; i++) {
      const px = rnd() * S, py = rnd() * S, len = 3 + rnd() * 8, a = -Math.PI / 2 + (rnd() - 0.5) * 1.6, v = 40 + rnd() * 215 | 0;
      x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 0.8 + rnd() * 1.4;
      wrap(px, py, 12, (X, Y) => { x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * len * 0.5 + (rnd() - 0.5) * 3, Y + Math.sin(a) * len * 0.5, X + Math.cos(a) * len, Y + Math.sin(a) * len); x.stroke(); });
    }
  });
  const stone = layer(x => {
    x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) {
      const px = rnd() * S, py = rnd() * S, r = 0.6 + rnd() * 1.6, v = 70 + rnd() * 130 | 0;
      x.fillStyle = `rgb(${v},${v},${v})`;
      wrap(px, py, 3, (X, Y) => x.fillRect(X, Y, r, r));
    }
  });
  const leaves = layer(x => {
    x.fillStyle = 'rgb(70,70,70)'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 1500; i++) {
      const px = rnd() * S, py = rnd() * S, r = 3 + rnd() * 5, a = rnd() * Math.PI, v = 110 + rnd() * 140 | 0;
      x.fillStyle = `rgb(${v},${v},${v})`;
      wrap(px, py, 10, (X, Y) => { x.beginPath(); x.ellipse(X, Y, r, r * 0.5, a, 0, Math.PI * 2); x.fill(); });
    }
  });
  const data = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) { data[i * 4] = grass[i * 4]; data[i * 4 + 1] = stone[i * 4]; data[i * 4 + 2] = leaves[i * 4]; data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// ---------- ground: vertex colours + blade/grain detail ----------
// attr: true for the planet (per-vertex grass weight), false for a single grassy mesh such as a hill
export function groundMaterial(tex, { attr = true, color } = {}) {
  const m = soft({ vertexColors: attr, roughness: 0.95, ...(color ? { color } : {}) });
  m.onBeforeCompile = sh => {
    sh.uniforms.uDetail = { value: tex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vOP;\nvarying float vGrass;\n${attr ? 'attribute float aGrass;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvOP = (modelMatrix * vec4(position, 1.0)).xyz;\nvGrass = ${attr ? 'aGrass' : '1.0'};`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uDetail;\nvarying vec3 vOP;\nvarying float vGrass;\n${GLSL_NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 n = normalize(vOP);
        vec4 near = triplanar(uDetail, vOP * 0.55, n);
        vec4 far = triplanar(uDetail, vOP * 0.17, n);
        float blades = mix(near.r, far.r, 0.35);
        float grain = near.g;
        diffuseColor.rgb *= mix(0.95 + grain * 0.1, 0.74 + blades * 0.52, vGrass);
      }`);
  };
  m.customProgramCacheKey = () => 'ground-' + attr;
  return m;
}

// ---------- water: ripples, depth colour, shoreline foam, sky sheen ----------
// pal: two more sets of [deep, mid, shallow] colours, { nile, red }, that a sheet mixes in vertex by vertex through
// its aPal attribute (how much of each), so one sheet can shade from one kind of water into another
export function waterMaterial(time, pal = null) {
  const m = soft({ color: '#ffffff', roughness: 0.12, metalness: 0.02, transparent: true, depthWrite: false });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, {
      uTime: time,
      uDeep: { value: new THREE.Color('#1b5d78') }, uMid: { value: new THREE.Color('#2a8ba3') },
      uShal: { value: new THREE.Color('#5fc0bb') }, uFoam: { value: new THREE.Color('#f2fbf7') }, uSky: { value: new THREE.Color('#c8e4ec') },
    });
    const C = (a = '#000') => ({ value: new THREE.Color(a) });
    if (pal) Object.assign(sh.uniforms, { uDeep2: C(pal.nile[0]), uMid2: C(pal.nile[1]), uShal2: C(pal.nile[2]), uDeep3: C(pal.red[0]), uMid3: C(pal.red[1]), uShal3: C(pal.red[2]) });
    const P = pal ? '#define WATER_PAL\n' : '';
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `${P}#include <common>\nattribute float aEdge;\nvarying float vEdge;\nvarying vec3 vWP;\n#ifdef WATER_PAL\nattribute vec2 aPal;\nvarying vec2 vPal;\n#endif`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = aEdge;\nvWP = (modelMatrix * vec4(position, 1.0)).xyz;\n#ifdef WATER_PAL\nvPal = aPal;\n#endif');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `${P}#include <common>\nuniform float uTime;\nuniform vec3 uDeep, uMid, uShal, uFoam, uSky;\nvarying float vEdge;\nvarying vec3 vWP;\n#ifdef WATER_PAL\nuniform vec3 uDeep2, uMid2, uShal2, uDeep3, uMid3, uShal3;\nvarying vec2 vPal;\n#endif\n${GLSL_NOISE}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float t = uTime;
        vec3 wn = normalize(vWP);
        vec3 g = vec3(0.0);
        vec3 d1 = vec3(0.8, 0.1, 0.59), d2 = vec3(-0.5, 0.36, 0.79), d3 = vec3(0.3, -0.9, 0.31), d4 = vec3(-0.69, -0.21, -0.69);
        g += d1 * cos(dot(vWP, d1) * 2.2 + t * 1.5);
        g += d2 * cos(dot(vWP, d2) * 3.1 - t * 1.8) * 0.7;
        g += d3 * cos(dot(vWP, d3) * 4.7 + t * 2.3) * 0.45;
        g += d4 * cos(dot(vWP, d4) * 7.3 - t * 2.9) * 0.3;
        g += (vec3(vnoise(vWP * 2.6 + t * 0.35), vnoise(vWP * 2.6 + 7.1 - t * 0.3), vnoise(vWP * 2.6 + 3.3 + t * 0.25)) - 0.5) * 1.2;
        g -= wn * dot(g, wn);
        normal = normalize(normal - (viewMatrix * vec4(g, 0.0)).xyz * 0.13);
        float e = vEdge;
        float nz = vnoise(vWP * 1.7 + vec3(t * 0.3, t * 0.12, -t * 0.22));
        vec3 cDeep = uDeep, cMid = uMid, cShal = uShal;
        #ifdef WATER_PAL
        float pS = clamp(1.0 - vPal.x - vPal.y, 0.0, 1.0);
        cDeep = uDeep * pS + uDeep2 * vPal.x + uDeep3 * vPal.y;
        cMid = uMid * pS + uMid2 * vPal.x + uMid3 * vPal.y;
        cShal = uShal * pS + uShal2 * vPal.x + uShal3 * vPal.y;
        #endif
        vec3 wc = mix(cDeep, cMid, smoothstep(0.1, 0.72, e));
        wc = mix(wc, cShal, smoothstep(0.74, 0.97, e));
        float foam = smoothstep(0.915, 0.985, e + (nz - 0.5) * 0.08 + 0.014 * sin(t * 1.4 + nz * 6.0));
        diffuseColor.rgb = mix(wc, uFoam, foam * 0.9);
        diffuseColor.a = max(mix(0.9, 0.7, smoothstep(0.78, 1.0, e)), foam * 0.95);
      }`)
      .replace('#include <opaque_fragment>', `{
        float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
        outgoingLight = mix(outgoingLight, uSky, fr * 0.4);
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (pal ? 'water-pal' : 'water');
  return m;
}

// ---------- trees and grass: a top-lit gradient, leaf texture and a gentle sway ----------
// lo/hi: shade at the bottom/top of the geometry; amp/pow: sway = amp * height^pow; leaf: leaf texture strength
export function natureMaterial(time, tex, R, { lo = 1, hi = 1, y0 = -1, span = 2, amp = 0.007, pow = 2, leaf = 0, side = THREE.FrontSide, roughness = 0.9 } = {}) {
  const m = soft({ color: '#ffffff', roughness, side });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, {
      uTime: time, uDetail: { value: tex }, uR: { value: R },
      uLo: { value: lo }, uHi: { value: hi }, uY0: { value: y0 }, uSpan: { value: span }, uAmp: { value: amp }, uPow: { value: pow }, uLeaf: { value: leaf },
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime, uR, uY0, uSpan, uAmp, uPow;\nvarying float vShade;\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = clamp((position.y - uY0) / uSpan, 0.0, 1.0);')
      .replace('#include <project_vertex>', `
      vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelMatrix * mvPosition;
      {
        float rr = length(mvPosition.xyz);
        vec3 up = mvPosition.xyz / rr;
        float hh = max(rr - uR, 0.0);
        float ph = uTime * 1.5 + dot(mvPosition.xyz, vec3(0.17, 0.13, 0.21));
        vec3 sw = vec3(sin(ph), 0.6 * sin(ph * 0.7 + 1.3), cos(ph * 1.1)) * (0.75 + 0.25 * sin(uTime * 0.37 + ph * 0.2));
        sw -= up * dot(sw, up);
        mvPosition.xyz += sw * uAmp * pow(hh, uPow);
      }
      vWP = mvPosition.xyz;
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uDetail;\nuniform float uLo, uHi, uLeaf;\nvarying float vShade;\nvarying vec3 vWP;\n${GLSL_NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= mix(uLo, uHi, vShade);
      if (uLeaf > 0.0) {
        float lf = triplanar(uDetail, vWP * 0.95, normalize(vWP)).b;
        diffuseColor.rgb *= mix(1.0, 0.7 + lf * 0.62, uLeaf);
      }`);
  };
  m.customProgramCacheKey = () => 'nature';
  return m;
}

// ---------- geometry ----------
// weld duplicate corners so normals come out smooth
function weld(g) {
  const p = g.attributes.position, map = new Map(), verts = [], idx = [];
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    let j = map.get(k);
    if (j === undefined) { j = verts.length / 3; map.set(k, j); verts.push(p.getX(i), p.getY(i), p.getZ(i)); }
    idx.push(j);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  out.setIndex(idx);
  return out;
}
// a soft, lumpy ball of leaves
export function lumpy(r, seed, amt = 0.16, detail = 2) {
  const g = weld(new THREE.IcosahedronGeometry(1, detail));
  const p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = noise3(v.x * 1.7 + seed * 5.3, v.y * 1.7 + seed, v.z * 1.7) * 0.65 + noise3(v.x * 4.1 + seed, v.y * 4.1, v.z * 4.1 - seed) * 0.35;
    const k = r * (1 + amt * (n * 2 - 1));
    p.setXYZ(i, v.x * k, v.y * k * (v.y < 0 ? 0.82 : 1), v.z * k);
  }
  g.computeVertexNormals();
  g.computeBoundingBox();
  return g;
}
// a ringed palm trunk that curves a little (top at x = 0.055 * h²)
export const PALM_H = 2.6, PALM_TOP = [0.055 * PALM_H * PALM_H, PALM_H];
export function palmTrunk() {
  const pts = [], N = 16;
  for (let i = 0; i <= N; i++) { const s = i / N; pts.push(new THREE.Vector2(0.12 - 0.045 * s + (i % 2 ? 0.014 : 0) + (i === 0 ? 0.04 : 0), s * PALM_H)); }
  const g = new THREE.LatheGeometry(pts, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + 0.055 * y * y); }
  g.computeVertexNormals();
  return g;
}
// an arching palm frond along +z, folded down its spine, with a saw-tooth edge for the leaflets
export function frondGeo() {
  const pos = [], idx = [], N = 10, L = 1.3;
  for (let i = 0; i <= N; i++) {
    const s = i / N, z = s * L, y = 0.3 * Math.sin(Math.PI * s * 0.85) - 0.55 * s * s;
    const w = 0.24 * Math.sin(Math.PI * Math.min(1, s * 1.06)) * (i % 2 ? 1 : 0.62) + 0.012;
    pos.push(-w, y - w * 0.4, z, 0, y, z, w, y - w * 0.4, z);
  }
  for (let i = 0; i < N; i++) { const a = i * 3; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// a tuft of curved grass blades (normals point up so it is lit like the lawn)
export function tuftGeo(seed = 3) {
  const rnd = rng(seed), pos = [], nor = [], idx = [];
  const B = 8;
  for (let i = 0; i < B; i++) {
    const a = i / B * Math.PI * 2 + rnd() * 0.7, r = 0.02 + rnd() * 0.1;
    const h = 0.26 + rnd() * 0.24, w = 0.032 + rnd() * 0.018, lean = 0.08 + rnd() * 0.16;
    const ca = Math.cos(a), sa = Math.sin(a), cx = ca * r, cz = sa * r, tx = -sa, tz = ca;
    const o = pos.length / 3;
    pos.push(cx - tx * w, 0, cz - tz * w, cx + tx * w, 0, cz + tz * w);
    const mx = cx + ca * lean * 0.35, mz = cz + sa * lean * 0.35;
    pos.push(mx - tx * w * 0.7, h * 0.55, mz - tz * w * 0.7, mx + tx * w * 0.7, h * 0.55, mz + tz * w * 0.7);
    pos.push(cx + ca * lean, h, cz + sa * lean);
    for (let k = 0; k < 5; k++) nor.push(0, 1, 0);
    idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
// a soft round shadow to sit under trees
export function blobTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}
