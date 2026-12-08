// Ground-hugging shapes shared by the planets: strips that follow a line over the sphere (roads, rivers, paths) and
// flat sheets that fill a wobbly outline (lakes, bays, seas).
import * as THREE from './three.js';
import { R, U, NORTH, tangentToward } from './sphere.js';

const V3 = THREE.Vector3;

// a round-ish body of water centred on dir, r units across, its shore wobbling by k1 and k2
export function water(id, name, dir, r, k1, k2, p) {
  const t1 = Math.abs(dir.y) > 0.99 ? new V3(1, 0, 0) : tangentToward(dir, NORTH);
  const t2 = new V3().crossVectors(dir, t1);
  return { id, name, dir, r: r * U, t1, t2, edge: a => r * U * (1 + k1 * Math.sin(3 * a + p) + k2 * Math.sin(5 * a + 2 * p)) };
}
export const edgeAt = (W, d) => W.edge(Math.atan2(d.dot(W.t2), d.dot(W.t1)));

// ---------- ground-hugging strips (road, runway, river, zebra crossing) ----------
export function stripGeo(centers, halfW, lift, { across = 4, vScale = 1, closed = false } = {}) {
  const pts = closed ? [...centers, centers[0]] : centers;
  const pos = [], uv = [], idx = [], edge = [];
  let len = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const c = pts[i];
    const nx = closed ? pts[(i + 1) % (n - 1)] : pts[Math.min(i + 1, n - 1)];
    const pv = closed ? pts[(i - 1 + n - 1) % (n - 1)] : pts[Math.max(i - 1, 0)];
    const fwd = new V3().subVectors(nx, pv);
    fwd.addScaledVector(c, -fwd.dot(c)).normalize();
    const lat = new V3().crossVectors(c, fwd).normalize();
    if (i > 0) len += pts[i].distanceTo(pts[i - 1]) * R;
    for (let j = 0; j <= across; j++) {
      const a = (j / across * 2 - 1) * halfW;
      const d = c.clone().multiplyScalar(Math.cos(a)).addScaledVector(lat, Math.sin(a));
      pos.push(...d.multiplyScalar(R + lift).toArray());
      uv.push(j / across, len * vScale);
      edge.push(Math.abs(j / across * 2 - 1));
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < across; j++) {
    const a = i * (across + 1) + j, b = a + 1, c = a + across + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// a flat water sheet that follows a lake's wobbly outline
export function capGeo(W, scale, lift, rings = 9, seg = 72) {
  const pos = [...W.dir.clone().multiplyScalar(R + lift).toArray()], idx = [], edge = [0];
  for (let k = 1; k <= rings; k++) for (let j = 0; j < seg; j++) {
    edge.push(k / rings);
    const a = j / seg * Math.PI * 2, rho = W.edge(a) * scale * k / rings;
    const t = W.t1.clone().multiplyScalar(Math.cos(a)).addScaledVector(W.t2, Math.sin(a));
    pos.push(...W.dir.clone().multiplyScalar(Math.cos(rho)).addScaledVector(t, Math.sin(rho)).multiplyScalar(R + lift).toArray());
  }
  for (let j = 0; j < seg; j++) idx.push(0, 1 + j, 1 + (j + 1) % seg);
  for (let k = 1; k < rings; k++) for (let j = 0; j < seg; j++) {
    const a = 1 + (k - 1) * seg + j, b = 1 + (k - 1) * seg + (j + 1) % seg;
    idx.push(a, a + seg, b, b, a + seg, b + seg);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function mergeStrips(geos) {
  const pos = [], uv = [], idx = [];
  let o = 0;
  for (const g of geos) {
    pos.push(...g.attributes.position.array);
    uv.push(...g.attributes.uv.array);
    for (const i of g.index.array) idx.push(i + o);
    o += g.attributes.position.count;
    g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx);
  m.computeVertexNormals();
  return m;
}
