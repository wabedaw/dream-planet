// What every planet is built on: a sphere of radius R. Points on it are unit vectors (y is north); things stand on it
// facing along the ground. Shared by the planets, the night, the fireworks and the Wonder Door.
import * as THREE from './three.js';

const V3 = THREE.Vector3;
export const R = 33;
export const U = 1 / R;
export const DEG = Math.PI / 180;
// how much more ground there is than on the first, smaller planet (R 25.5): decor counts grow with it
export const AREA = (R / 25.5) ** 2;
export const NORTH = new V3(0, 1, 0);
export const SOUTH = new V3(0, -1, 0);
export const polar = (th, ph) => new V3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
// D units up from the south pole, at azimuth az (degrees)
export const fromSouth = (D, az) => polar(Math.PI - D * U, az * DEG);
export const clamp1 = x => Math.max(-1, Math.min(1, x));
export const ang = (a, b) => Math.acos(clamp1(a.dot(b)));
export const azOf = d => Math.atan2(d.z, d.x);
export const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

export function tangentToward(dir, target) {
  const t = target.clone().addScaledVector(dir, -target.dot(dir));
  if (t.lengthSq() < 1e-10) t.set(0, 0, 1).addScaledVector(dir, -dir.z);
  return t.normalize();
}

const _m = new THREE.Matrix4(), _x = new V3(), _y = new V3(), _z = new V3();
export function orient(obj, dir, facing, h = 0) {
  _y.copy(dir).normalize();
  _z.copy(facing).addScaledVector(_y, -facing.dot(_y)).normalize();
  _x.crossVectors(_y, _z);
  obj.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  obj.position.copy(_y).multiplyScalar(R + h);
}

// a point x units to the side and z units ahead of `c` (facing f), wrapped onto the sphere
export function spot(c, f, x, z) {
  const side = new V3().crossVectors(c, f).normalize();
  const t = side.multiplyScalar(x).addScaledVector(f, z);
  const l = t.length();
  if (l < 1e-9) return { dir: c.clone(), facing: f.clone() };
  const rho = l * U;
  const dir = c.clone().multiplyScalar(Math.cos(rho)).addScaledVector(t.divideScalar(l), Math.sin(rho)).normalize();
  return { dir, facing: f.clone().addScaledVector(dir, -f.dot(dir)).normalize() };
}

export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const randDir = rnd => { const z = rnd() * 2 - 1, p = rnd() * Math.PI * 2, s = Math.sqrt(1 - z * z); return new V3(s * Math.cos(p), z, s * Math.sin(p)); };
