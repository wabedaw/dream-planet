// Shared soft-matte materials so the whole planet reads as one hand-made model.
import * as THREE from './three.js';

// a soft, slightly chalky surface: no hard toon bands, gentle light falloff
export const soft = (opts = {}) => new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, ...opts });

const cache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!cache.has(key)) { const m = soft({ color, ...opts }); m.userData.vc = true; cache.set(key, m); }
  return cache.get(key);
}

// ---------- colour on the vertices ----------
// Shared plain colours (mat() above and the people's colours) carry userData.vc. When still meshes are merged, every such
// colour becomes vertex data (colour, plus roughness, metalness and glow in aPbr) on one shared material, so a whole room
// of furniture, or one joint of a person, draws in one call instead of one per colour.
// Only plain, opaque, untextured colours qualify; anything animated is made with soft() and is never flagged.
export function vcOK(m) {
  return !!(m.userData.vc && m.isMeshStandardMaterial && !m.map && !m.emissiveMap && !m.alphaMap && !m.normalMap && !m.bumpMap
    && !m.roughnessMap && !m.metalnessMap && !m.aoMap && !m.lightMap && !m.envMap && !m.transparent && m.opacity === 1
    && !m.vertexColors && !m.wireframe && !m.alphaTest && m.depthWrite && m.depthTest && m.visible
    && m.blending === THREE.NormalBlending && m.emissiveIntensity <= 2 && (m.emissive.getHex() === 0 || m.emissive.equals(m.color)));
}
export const vcKey = m => 'vc' + m.side + (m.flatShading ? 'f' : '');
const vcMats = new Map();
// how strongly the merged meshes' lamps and signs glow: 1 by day, turned up after dark
export const GLOW = { value: 1 };
export function vcMat(m) {
  const k = vcKey(m);
  if (!vcMats.has(k)) {
    const v = soft({ color: '#ffffff', roughness: 1, metalness: 1, emissive: '#ffffff', vertexColors: true, side: m.side, flatShading: m.flatShading });
    v.onBeforeCompile = s => {
      s.uniforms.uGlow = GLOW;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPbr;\nvarying vec3 vPbr;')
        .replace('#include <color_vertex>', '#include <color_vertex>\nvPbr = aPbr.xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPbr;\nuniform float uGlow;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPbr.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vPbr.y;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * vPbr.z * 2.0 * uGlow;');
    };
    v.customProgramCacheKey = () => 'vc-pbr-1';
    vcMats.set(k, v);
  }
  return vcMats.get(k);
}
// write material m's look into the colour (Uint16, linear) and aPbr (Uint8) arrays for `count` vertices from vertex `start`
export function vcFill(col, pbr, start, count, m) {
  const r = Math.round(m.color.r * 65535), g = Math.round(m.color.g * 65535), b = Math.round(m.color.b * 65535);
  const ro = Math.round(m.roughness * 255), me = Math.round(m.metalness * 255);
  const em = m.emissive.getHex() === 0 ? 0 : Math.round(Math.min(1, m.emissiveIntensity / 2) * 255);
  for (let i = start, e = start + count; i < e; i++) {
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
    pbr[i * 4] = ro; pbr[i * 4 + 1] = me; pbr[i * 4 + 2] = em; pbr[i * 4 + 3] = 0;
  }
}
export function vcAttrs(geo, n) {
  const col = new Uint16Array(n * 3), pbr = new Uint8Array(n * 4);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
  geo.setAttribute('aPbr', new THREE.BufferAttribute(pbr, 4, true));
  return { col, pbr };
}

export function mesh(geo, c, opts) {
  const m = new THREE.Mesh(geo, c && c.isMaterial ? c : mat(c, opts));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function flat(g) {
  const n = g.index ? g.toNonIndexed() : g;
  n.computeVertexNormals();
  return n;
}
