// The Egypt planet: the Nile and its green valley and delta, the deserts and their dunes and oases, two seas and a
// lake, the monuments, the towns, the eight career centres, feluccas, balloons and camel caravans. Built on the same
// sphere as Singapore and handing main.js the same things (see buildWorld's return), plus the river taxi's routes.
import * as THREE from '../three.js';
import { LL } from '../i18n.js';
import { mat, soft, flat } from '../toon.js';
import { JOBS, LANDMARKS, NPCS } from '../data.js';
import { P, box, cyl, sph, live, glowMat, canvasTex, bake, bench } from '../builds.js';
import { labelAtlas, signPost, riverBridge, car } from '../districts.js';
import { noise3, smooth, detailTexture, groundMaterial, waterMaterial, natureMaterial, lumpy, palmTrunk, PALM_TOP, frondGeo, tuftGeo, blobTexture } from '../nature.js';
import { R, U, AREA, NORTH, SOUTH, polar, clamp1, ang, tangentToward, orient, spot, rng, randDir } from '../sphere.js';
import { stripGeo, capGeo, edgeAt } from '../terrain.js';
import * as LY from './layout.js';
import * as AN from './ancient.js';
import * as TW from './town.js';
import * as CT from './centres.js';
import * as PR from './props.js';
export { R, NORTH, polar, tangentToward, orient };
export const START = LY.START, START_LOOK = LY.START_LOOK, WONDER = LY.WONDER;
// the way into the Great Pyramid: the steps up to the robbers' tunnel, in the middle of its north face
export const PYRAMID_DOOR = (() => { const p = LY.PYR[0], f = LY.down(p.dir); return { dir: spot(p.dir, f, 0, p.base / 2 + 1.1).dir, facing: f }; })();
// the ways into the temples (temples.js): just in front of each one's door, facing out the way the temple faces
export const TEMPLE_DOORS = (() => {
  const door = (c, f, x, z) => ({ dir: spot(c, f, x, z).dir, facing: f });
  const kf = tangentToward(LY.KARNAK, LY.pos(LY.sOf(LY.KARNAK), 0)), pf = tangentToward(LY.PHILAE, LY.pos(LY.PHILAE_S, -12)), af = tangentToward(LY.ABU, LY.LAKE);
  return { karnak: door(LY.KARNAK, kf, 0, 5.2), philae: door(LY.PHILAE, pf, -0.86, 2.37), abusimbel: door(LY.ABU, af, -1.4, 2.2), nefertari: door(LY.ABU, af, 3.3, 1.4) };
})();

const V3 = THREE.Vector3;
const LITE = matchMedia('(pointer: coarse)').matches, LEAF_DETAIL = LITE ? 1 : 2;
const sOf = LY.sOf, wOf = LY.wOf, down = LY.down;
const clamp01 = x => Math.max(0, Math.min(1, x));
const circle = (dir, r) => ({ dir, r: r * U, c: Math.cos(r * U) });
const inC = (d, z) => d.dot(z.dir) > z.c;
const westOf = LY.westOf;
const EXTRA = [];   // trees the builders ask for, planted with the rest: [kind, dir, scale, lift]

// ---------- lines over the sphere: the delta branches, the canal, the Red Sea, the paths ----------
const _ab = new V3(), _ad = new V3();
function line(pts, w) {
  const W = Array.isArray(w) ? w : pts.map(() => w);
  const c = pts.reduce((s, p) => s.add(p), new V3()).normalize();
  let rad = 0;
  pts.forEach((p, i) => { rad = Math.max(rad, ang(p, c) + W[i] * U); });
  return { P: pts, W, c, cosB: Math.cos(Math.min(Math.PI, rad + 0.03)) };
}
// how far d is from the line, as a fraction of its half-width there: below 1 is inside it
function lineK(L, d) {
  if (d.dot(L.c) < L.cosB) return 9;
  let best = 9;
  for (let i = 0; i < L.P.length - 1; i++) {
    const a = L.P[i];
    _ab.subVectors(L.P[i + 1], a);
    const t = clamp01(_ad.subVectors(d, a).dot(_ab) / _ab.lengthSq());
    const k = _ad.copy(a).addScaledVector(_ab, t).distanceTo(d) / ((L.W[i] + (L.W[i + 1] - L.W[i]) * t) * U);
    if (k < best) best = k;
  }
  return best;
}
const smoothLine = (pts, n) => new THREE.CatmullRomCurve3(pts).getPoints(n).map(p => p.normalize());
const lerpArr = (arr, u) => { const x = u * (arr.length - 1), i = Math.min(arr.length - 2, Math.floor(x)); return arr[i] + (arr[i + 1] - arr[i]) * (x - i); };
const slerpLine = (a, b, step = 0.35) => { const n = Math.max(2, Math.ceil(ang(a, b) * R / step)); return Array.from({ length: n + 1 }, (_, i) => a.clone().lerp(b, i / n).normalize()); };

// ---------- the water ----------
const SW = ([s, w]) => LY.sw(s, w);
const APEX = LY.pos(LY.APEX_S, 0);
const BR_W = 1.15;   // the delta branches' half-width
const ROS_P = smoothLine(LY.ROSETTA.map(SW), 44);
const DAM_P = smoothLine(LY.DAMIETTA.map(SW), 44);
// the Suez Canal and the Red Sea are one waterway: the canal from Port Said opens out into the Gulf of Suez and runs
// on down the Red Sea. SEA_P is its middle, SEA_WS its half-width all the way along; the canal is the part above J.
const SEA_C = [...LY.SUEZ, ...LY.RED_SEA], SEA_N = 110;
const SEA_P = smoothLine(SEA_C.map(SW), SEA_N);
const SEA_WS = SEA_P.map((_, i) => lerpArr([...LY.SUEZ_W, ...LY.RED_W], i / SEA_N));
// Lake Timsah: round it the middle moves out sideways (away from the west bank) as far as the half-width grows, so the
// west shore stays put and the east shore goes out twice as far. SEA_B: how far into the lake each point is, 0 to 1
const SEA_CI = SEA_P.reduce((b, p, i) => (p.dot(LY.TIMSAH) > SEA_P[b].dot(LY.TIMSAH) ? i : b), 0);
const SEA_B = (() => {
  const S = [0];
  for (let i = 1; i < SEA_P.length; i++) S.push(S[i - 1] + ang(SEA_P[i - 1], SEA_P[i]) * R);
  return S.map(x => { const b = Math.exp(-(((x - S[SEA_CI]) / LY.TIMSAH_R) ** 2)); return b > 0.01 ? b : 0; });
})();
// p moved k units sideways off the waterway, to the east side (lower w)
function seaSide(i, k) {
  const p = SEA_P[i], f = new V3().subVectors(SEA_P[Math.min(i + 1, SEA_N)], SEA_P[Math.max(i - 1, 0)]);
  const lat = new V3().crossVectors(p, f).normalize();
  if (lat.z > 0) lat.negate();
  return p.clone().multiplyScalar(Math.cos(k * U)).addScaledVector(lat, Math.sin(k * U)).normalize();
}
{
  const moved = SEA_P.map((p, i) => (SEA_B[i] ? seaSide(i, LY.TIMSAH_W * SEA_B[i]) : p));
  moved.forEach((p, i) => { SEA_P[i] = p; SEA_WS[i] += LY.TIMSAH_W * SEA_B[i]; });
}
const SEA_J = Math.round((LY.SUEZ.length - 1) / (SEA_C.length - 1) * SEA_N);
const SUEZ_P = SEA_P.slice(0, SEA_J + 1), RED_P = SEA_P.slice(SEA_J);
const ROS = line(ROS_P, BR_W), DAMI = line(DAM_P, BR_W), CANAL = line(SUEZ_P, SEA_WS.slice(0, SEA_J + 1)), RED = line(RED_P, SEA_WS.slice(SEA_J));
// the Nile: from the delta apex to the High Dam, opening out round Philae's island into a wide basin. nileEdges(s)
// gives how far east (negative) and west its banks are from its middle, the basin's oval running smoothly into them
const NILE_S0 = LY.APEX_S - 0.1, NILE_S1 = LY.DAM_S + 1.6;
const smax = (a, b, k) => (k > 0 ? (a + b + Math.sqrt((a - b) ** 2 + k * k)) / 2 : Math.max(a, b));
function nileEdges(s) {
  const x = (s - LY.PHILAE_S) / LY.PHILAE_AS;
  if (Math.abs(x) >= 1) return [-LY.NILE_W, LY.NILE_W];
  const h = LY.PHILAE_AW * Math.sqrt(1 - x * x) * (1 + 0.04 * Math.sin(x * 7 + 1)), k = 1.6 * (1 - x * x);
  return [-smax(LY.NILE_W, h - LY.PHILAE_W, k), smax(LY.NILE_W, LY.PHILAE_W + h, k)];
}
// how near a shore of the Nile d is: 0 out in the water (NILE_W or more from the banks), 1 on a bank, more on land
function nileE(d, s) {
  const x = westOf(d), [lo, hi] = nileEdges(s);
  return 1 - Math.min(hi - x, x - lo, s - NILE_S0, NILE_S1 - s) / LY.NILE_W;
}
const ISLAND = circle(LY.PHILAE, LY.ISLAND_R);
// Lake Nasser: long from north to south, with a wobbly shore
const LK_T1 = down(LY.LAKE), LK_T2 = new V3().crossVectors(LY.LAKE, LK_T1);
const lakeUnits = a => (1 / Math.hypot(Math.cos(a) / LY.LAKE_NS, Math.sin(a) / LY.LAKE_EW)) * (1 + 0.07 * Math.sin(3 * a + 1) + 0.05 * Math.sin(7 * a + 2) + 0.035 * Math.sin(11 * a));
const LAKE_W = { id: 'lake', name: LL('纳赛尔湖', 'Lake Nasser'), dir: LY.LAKE, r: LY.LAKE_NS * 1.2 * U, t1: LK_T1, t2: LK_T2, edge: a => lakeUnits(a) * U };
const COS_LAKE = Math.cos(LY.LAKE_NS * 1.25 * U);
const MED_NAME = LL('地中海', 'Mediterranean Sea');
// how far into the Mediterranean d is (0 at its middle line, 1 at a shore), or -1 if it isn't in it; MED_RHO keeps
// how far d is from the middle line (positive towards Egypt)
let MED_RHO = 0;
function medK(d) {
  const [rho, w] = LY.medOf(d);
  MED_RHO = rho;
  if (w <= LY.MED_W0 || w >= LY.MED_W1) return -1;
  const e = rho >= 0 ? LY.medFront(w) : LY.medBack(w);
  return Math.abs(rho) < e ? Math.abs(rho) / e : -1;
}
const MED_ZONE = s => s > -60 && s < -22;
// Siwa's salt lake and Cleopatra's Spring, Bahariya's spring, and a pool in each little oasis
const SALT = circle(LY.at(LY.SIWA, -4.2, 3.4), 2.3), SPRING = circle(LY.at(LY.SIWA, 2.6, -2.8), 0.75);
const BAH_SPRING = circle(LY.at(LY.BAHARIYA, 1.2, 0.8), 0.6);
const SMALL = LY.OASES_S.map(([s, w, r]) => ({ z: circle(LY.sw(s, w), r), pool: circle(LY.at(LY.sw(s, w), 0.3, 0.2), Math.min(0.75, r * 0.26)) }));
const POOLS = [SALT, SPRING, BAH_SPRING, ...SMALL.map(o => o.pool)];

// what water d is in, if any (WK: how far out from its middle, 0..1)
let WK = 0;
function waterAt(d) {
  const s = sOf(d);
  if (MED_ZONE(s)) { const k = medK(d); if (k >= 0) { WK = k; return 'sea'; } }
  if (s > NILE_S0 && s < NILE_S1) {
    const x = westOf(d), [lo, hi] = nileEdges(s);
    if (x > lo && x < hi && !inC(d, ISLAND)) { WK = clamp01(nileE(d, s)); return 'nile'; }
  }
  if (s > LY.DAM_S && d.dot(LY.LAKE) > COS_LAKE) { const a = ang(d, LY.LAKE), e = edgeAt(LAKE_W, d); if (a < e) { WK = a / e; return 'lake'; } }
  if (s > -45 && s < 8) {
    if (s < LY.APEX_S + 1) {
      let k = lineK(ROS, d); if (k < 1) { WK = k; return 'branch'; }
      k = lineK(DAMI, d); if (k < 1) { WK = k; return 'branch'; }
    }
    const k = lineK(CANAL, d); if (k < 1) { WK = k; return 'canal'; }
  }
  if (s > 0 && s < 96 && wOf(d) < -30) { const k = lineK(RED, d); if (k < 1) { WK = k; return 'red'; } }
  for (const z of POOLS) if (inC(d, z)) { WK = ang(d, z.dir) / z.r; return 'salt'; }
  return null;
}
// how the water at d looks: every sheet is shaded from this one field, so where two waters meet (the delta's apex and
// mouths, both ends of the canal, the dam) both sheets agree and the join doesn't show. e is how near a shore d is,
// taken over all the waters at once (0 in open water, 1 at the shore: where a river opens into the sea there is no
// shore, so no foam either); nile and red are how much of it is river water and Red Sea water, the rest sea water.
const COS_LAKE_LOOK = Math.cos(LY.LAKE_NS * 1.35 * U);
const mixIn = e => 1 - smooth(0.7, 1.6, e);
function waterLook(d) {
  const s = sOf(d);
  let sea = 9, nile = 9, br = 9, cn = 9, rd = 9, lk = 9;
  if (s > -60 && s < -15) {
    const [rho, w] = LY.medOf(d);
    if (w > LY.MED_W0 && w < LY.MED_W1) { const f = rho >= 0 ? LY.medFront(w) : LY.medBack(w); if (f > 0.05) sea = Math.abs(rho) / f; }
    if (s < LY.APEX_S + 2) br = Math.min(lineK(ROS, d), lineK(DAMI, d));
  }
  if (s > NILE_S0 - 3 && s < NILE_S1 + 3) nile = nileE(d, s);
  if (s > -45 && s < 15) cn = lineK(CANAL, d);
  if (s > 0 && s < 100) rd = lineK(RED, d);
  if (s > LY.DAM_S - 3 && d.dot(LY.LAKE) > COS_LAKE_LOOK) lk = ang(d, LY.LAKE) / edgeAt(LAKE_W, d);
  // a branch or the canal keeps its deep middle only a little way into the sea, then fades into the sea's own shallows
  if (sea < 1) { const k = Math.min(sea, (1 - sea) * 3); br = Math.max(br, k); cn = Math.max(cn, k); }
  const e = Math.min(sea, nile, br, cn, rd, lk);
  const wn = Math.max(mixIn(nile), mixIn(br)), wr = mixIn(rd), ws = Math.max(mixIn(sea), mixIn(cn), mixIn(lk)), t = wn + wr + ws;
  return t > 0 ? [clamp01(e), wn / t, wr / t] : [clamp01(e), 0, 0];
}

// ---------- the eight careers ----------
const LABEL_H = { museum: 5.6, scribe: 5.4, dig: 4.9, solar: 4.5, canal: 5, farm: 4.6, vet: 4.6, reef: 4.8 };
export const SITES = JOBS.map(job => {
  const S = LY.SITE_AT[job.id], dir = S.dir.clone(), facing = tangentToward(dir, S.look), r = 3.3 * U, a = r + 1.0 * U;
  const door = dir.clone().multiplyScalar(Math.cos(a)).addScaledVector(facing, Math.sin(a)).normalize();
  return { job, dir, facing, r, door, labelH: LABEL_H[job.id] || 6 };
});
const PAD = 3.9 * U;

// ---------- the land's shape: dunes, hills and mountains ----------
const COS_SAND = Math.cos((LY.SAND_R + 1) * U), COS_HILLS = Math.cos((LY.HILLS_R + 1) * U), COS_SINAI = Math.cos((LY.SINAI_R + 1) * U);
const DIG = LY.SITE_AT.dig.dir, FARM_AT = LY.SITE_AT.farm.dir;
export function relief(d) {
  let h = 0;
  const as = d.dot(LY.SAND_SEA);
  if (as > COS_SAND) {
    const a = Math.acos(clamp1(as)) * R, k = (1 - smooth(LY.SAND_R * 0.5, LY.SAND_R, a)) * smooth(7, 11.5, ang(d, LY.SIWA) * R) * smooth(5.5, 8.5, ang(d, FARM_AT) * R);
    if (k > 0) {
      // long dunes, their crests all lined up the same way, as the wind lines them up in the Great Sand Sea
      const u = d.x * R, v = d.y * R;
      const r = 0.5 + 0.5 * Math.sin(u * 0.85 + 1.3 * Math.sin(v * 0.16) + 0.7 * Math.sin(v * 0.41 + u * 0.13));
      h += k * (0.2 + 1.7 * r * r * r);
    }
  }
  const ah = d.dot(LY.HILLS);
  if (ah > COS_HILLS) {
    const a = Math.acos(clamp1(ah)) * R, k = (1 - smooth(LY.HILLS_R * 0.3, LY.HILLS_R, a)) * smooth(4.6, 7.5, ang(d, DIG) * R);
    if (k > 0) h += k * (1.1 + 2.2 * noise3(d.x * R * 0.22 + 5, d.y * R * 0.22, d.z * R * 0.22));
  }
  const ai = d.dot(LY.SINAI);
  if (ai > COS_SINAI) {
    const a = Math.acos(clamp1(ai)) * R, k = 1 - smooth(LY.SINAI_R * 0.25, LY.SINAI_R, a);
    if (k > 0) { const n = 1 - Math.abs(2 * noise3(d.x * R * 0.2 - 3, d.y * R * 0.2, d.z * R * 0.2 + 8) - 1); h += k * (0.5 + 3.4 * n * n); }
  }
  return h;
}

// ---------- models laid over the curve of the ground ----------
// a long model built flat would stand clear of the ground at its ends (a 14-unit dam by 0.7): bake it, then bend it
// so its x and z are distances along the ground and y is height above it
const _dq = new THREE.Quaternion(), _dax = new V3(), _dn = new V3();
// split a geometry's triangles until none has a side longer than maxLen across the ground (x, z), so it can bend
function tessellate(geo, maxLen) {
  const g = geo.index ? geo.toNonIndexed() : geo, names = Object.keys(g.attributes), A = names.map(n => g.attributes[n]);
  const pi = names.indexOf('position'), out = names.map(() => []), m2 = maxLen * maxLen;
  const vert = i => A.map(a => Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k]));
  const mid = (u, v) => u.map((arr, ai) => arr.map((x, k) => (x + v[ai][k]) / 2));
  const len2 = (u, v) => (u[pi][0] - v[pi][0]) ** 2 + (u[pi][2] - v[pi][2]) ** 2;
  for (let t = 0; t < g.attributes.position.count; t += 3) {
    const st = [[vert(t), vert(t + 1), vert(t + 2)]];
    while (st.length) {
      const [a, b, c] = st.pop(), e0 = len2(a, b), e1 = len2(b, c), e2 = len2(c, a), m = Math.max(e0, e1, e2);
      if (m <= m2) { for (const v of [a, b, c]) v.forEach((arr, ai) => out[ai].push(...arr)); continue; }
      if (m === e0) { const n = mid(a, b); st.push([a, n, c], [n, b, c]); }
      else if (m === e1) { const n = mid(b, c); st.push([a, b, n], [a, n, c]); }
      else { const n = mid(c, a); st.push([a, b, n], [n, b, c]); }
    }
  }
  const res = new THREE.BufferGeometry();
  names.forEach((n, i) => res.setAttribute(n, new THREE.BufferAttribute(new A[i].array.constructor(out[i]), A[i].itemSize, A[i].normalized)));
  return res;
}
function drape(root) {
  bake(root);
  for (const o of root.children) {
    if (!o.isMesh) continue;
    o.updateMatrix(); o.geometry.applyMatrix4(o.matrix);
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
    const old = o.geometry;
    o.geometry = tessellate(old, 0.6);
    if (old !== o.geometry) old.dispose();
    const p = o.geometry.attributes.position, n = o.geometry.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
      if (r < 1e-6) continue;
      const th = r / R, k = (R + y) * Math.sin(th) / r;
      p.setXYZ(i, x * k, (R + y) * Math.cos(th) - R, z * k);
      if (n) { _dq.setFromAxisAngle(_dax.set(z / r, 0, -x / r), th); _dn.fromBufferAttribute(n, i).applyQuaternion(_dq); n.setXYZ(i, _dn.x, _dn.y, _dn.z); }
    }
    p.needsUpdate = true;
    if (n) n.needsUpdate = true;
    o.geometry.computeBoundingSphere();
  }
  return root;
}

// ---------- bridges and the dam ----------
// c is the middle, a runs across the water, b along it; deck(u) is how high the deck is u units along it; ub is how
// far either side of the middle the deck is a thin span over the water
const BRIDGES = [];
function addBridge(c, b, L, W, H, style, deck, ub = 1.35) {
  b = b.clone().addScaledVector(c, -b.dot(c)).normalize();
  const br = { c, b, a: new V3().crossVectors(c, b).normalize(), L, W, H, style, ub, cosR: Math.cos((L / 2 + 0.5) * U) };
  br.deck = deck || (u => H / 2 * (1 + Math.cos(2 * Math.PI * u / L)));
  BRIDGES.push(br);
  return br;
}
// the Nile's bridges are high enough in the middle for the river taxi to pass under
for (const [k, style] of [['cairo', 'white'], ['minya', 'steel'], ['luxor', 'white']]) {
  const s = LY.CROSSINGS[k];
  addBridge(LY.pos(s, 0), down(LY.pos(s, 0)), 10.4, 2.0, 2.2, style, null, LY.NILE_W + 0.2);
}
for (const [pts, s] of [[ROS_P, LY.CROSSINGS.rosetta], [DAM_P, LY.CROSSINGS.damietta]]) {
  let i = 1;
  pts.forEach((p, k) => { if (k > 0 && k < pts.length - 1 && Math.abs(sOf(p) - s) < Math.abs(sOf(pts[i]) - s)) i = k; });
  addBridge(pts[i], pts[i + 1].clone().sub(pts[i - 1]), 6.8, 1.8, 1.9, 'steel', null, BR_W + 0.2);
}
// the rainbow footbridge from the east bank, Aswan's side, out to Philae's island
const PHILAE_GAP = (() => { const lo = nileEdges(LY.PHILAE_S)[0], isl = LY.PHILAE_W - LY.ISLAND_R; return { mid: (lo + isl) / 2, w: isl - lo }; })();
const PHILAE_BR = addBridge(LY.pos(LY.PHILAE_S, PHILAE_GAP.mid), down(LY.PHILAE), PHILAE_GAP.w + 1.7, 1.3, 0.5, 'color', null, PHILAE_GAP.w / 2 + 0.1);
// the dam's road is DAM_DECK up, coming down a ramp at each end to the desert roads
const DAM_LEN = LY.DAM_LEN, DAM_DECK = 0.3, RAMP = LY.ROAD_RAMP, ROAD_LIFT = 0.03;
const damDeck = u => { const x = Math.abs(u) - DAM_LEN / 2; return x <= 0 ? DAM_DECK : ROAD_LIFT + (DAM_DECK - ROAD_LIFT) * clamp01(1 - x / RAMP); };
const DAM_BR = addBridge(LY.pos(LY.DAM_S, 0), down(LY.pos(LY.DAM_S, 0)), DAM_LEN + 2 * RAMP, 1.7, DAM_DECK, 'dam', damDeck);
const onBridge = (d, m = 0) => BRIDGES.some(br => d.dot(br.c) > br.cosR && Math.abs(R * d.dot(br.a)) <= br.L / 2 + m && Math.abs(R * d.dot(br.b)) <= br.W / 2 + m);
// how high the ground is at d: a bridge deck, the dam, a dune or a hill
export function heightAt(d, inset = 0) {
  let h = 0;
  for (const br of BRIDGES) {
    if (d.dot(br.c) < br.cosR) continue;
    const u = R * d.dot(br.a), v = R * d.dot(br.b);
    if (Math.abs(u) <= br.L / 2 && Math.abs(v) <= br.W / 2 - inset) h = Math.max(h, br.deck(u));
  }
  return Math.max(h, relief(d));
}
// standing in water and not on a bridge: the explorer's guard against wading
export const wet = d => !!waterAt(d) && !onBridge(d, 0.1);
function wades(p, q) {
  const n = Math.ceil(ang(p, q) * R / 0.4), v = new V3();
  for (let i = 1; i < n; i++) { v.copy(p).lerp(q, i / n).normalize(); if (wet(v)) return true; }
  return false;
}
const BR_ENDS = BRIDGES.map(br => [-1, 1].map(s => br.c.clone().multiplyScalar(Math.cos((br.L / 2 + 0.5) * U)).addScaledVector(br.a, s * Math.sin((br.L / 2 + 0.5) * U)).normalize()));
// the way to walk from p to q: straight there if that stays dry; otherwise the shortest way through waypoints (both
// ends of every bridge, the docks, and spots along both banks of the Nile), with every leg on dry land. The Nile runs
// right round the planet, so a long walk can take several bridges or follow the bank a long way.
let WAY = null;
function wayGraph() {
  if (WAY) return WAY;
  const nodes = [];
  for (const [a, b] of BR_ENDS) nodes.push(a, b);
  for (const s of DOCKS) nodes.push(s.arrive);
  for (let s = LY.APEX_S + 1.5; s < LY.DAM_S; s += 7) for (const side of [-1, 1]) {
    const d = LY.pos(s, nileEdges(s)[side > 0 ? 1 : 0] + side * 1.5);
    if (!wet(d)) nodes.push(d);
  }
  const E = nodes.map(() => []);
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const g = ang(nodes[i], nodes[j]);
    if (g < 60 * U && !wades(nodes[i], nodes[j])) { E[i].push([j, g]); E[j].push([i, g]); }
  }
  return (WAY = { nodes, E });
}
export function walkRoute(p, q) {
  if (!wades(p, q)) return [];
  const { nodes, E } = wayGraph(), n = nodes.length;
  // Dijkstra from p; index n stands for q
  const dist = new Array(n + 1).fill(Infinity), prev = new Array(n + 1).fill(-1), done = new Array(n + 1).fill(false);
  const toQ = nodes.map(d => (wades(d, q) ? Infinity : ang(d, q)));
  nodes.forEach((d, i) => { if (!wades(p, d)) dist[i] = ang(p, d); });
  for (;;) {
    let u = -1;
    for (let i = 0; i <= n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || u === n) break;
    done[u] = true;
    for (const [v, g] of E[u]) if (dist[u] + g < dist[v]) { dist[v] = dist[u] + g; prev[v] = u; }
    if (dist[u] + toQ[u] < dist[n]) { dist[n] = dist[u] + toQ[u]; prev[n] = u; }
  }
  const out = [];
  for (let i = prev[n]; i >= 0; i = prev[i]) out.unshift(nodes[i]);
  return out;
}

// ---------- paths, the corniche, towns ----------
const PATH_W = 0.62;
const bridgeEnd = (br, west) => BR_ENDS[BRIDGES.indexOf(br)].reduce((a, b) => (westOf(b) > westOf(a)) === west ? b : a);
const MUSEUM = SITES.find(s => s.job.id === 'museum');
const G = (x, z) => LY.at(LY.GIZA, x, z);
const PATHS = [
  [LY.START, LY.PLAZA_C],
  [LY.PLAZA_C, MUSEUM.door],
  [LY.START, G(0.6, 7.2)],
  // past the queens' pyramids to the Sphinx
  [G(-5, 8.5), G(-11.6, -2.5), G(-6, -12.6)],
  [spot(MUSEUM.dir, MUSEUM.facing, 0, -4.4).dir, bridgeEnd(BRIDGES[0], true)],
  // the desert track round the back of the pyramids, the one the camels take
  [G(4.5, 9.6), G(11, 8), G(19, 4), G(25, -5), G(27.5, -15), G(26.5, -26)],
].map(pts => pts.slice(1).flatMap((b, i) => slerpLine(pts[i], b).slice(i ? 1 : 0)));
const PATH_LINES = PATHS.map(p => line(p, PATH_W));
// the corniche: a seafront promenade along Alexandria's shore
const CORN_W = 0.8;
const CORNICHE = Array.from({ length: 116 }, (_, i) => LY.coast(-0.6 + i * 0.2, 1.25));
const CORN_LINE = line(CORNICHE, CORN_W);
const QB_CLEAR = circle(LY.QAITBAY, 3.6);
// paved towns, and the paved courts of the temples
const TOWNS = [
  { id: 'cairo', z: circle(LY.CAIRO, 6.6), name: LL('开罗', 'Cairo') },
  { id: 'alex', z: circle(LY.ALEX, 5.4), name: LL('亚历山大', 'Alexandria') },
  { id: 'luxor', z: circle(LY.LUXOR, 3.4), name: LL('卢克索', 'Luxor') },
  { id: 'aswan', z: circle(LY.ASWAN, 3.6), name: LL('阿斯旺', 'Aswan') },
];
// stone and sand under the temples: Karnak's middle is 1.76 nearer the river than its centre
const LOTS = [circle(LY.pos(sOf(LY.KARNAK), westOf(LY.KARNAK) + 1.76), 6.6), circle(LY.ABU, 5.6), circle(LY.SUEZ_VIEW, 1.6)];
const PLAZA = circle(LY.PLAZA_C, LY.PLAZA_R), PL_T1 = down(LY.PLAZA_C), PL_T2 = new V3().crossVectors(LY.PLAZA_C, PL_T1);
const GIZA_Z = circle(G(7, -7), 19.5);
// the sand round the plaza and the museum, north of the pyramids, is Giza too
const GIZA_N = circle(G(-1, 16), 13);
const OASES = [circle(LY.SIWA, 7.2), circle(LY.BAHARIYA, 4.4), ...SMALL.map(o => o.z)];
const WHITE_Z = circle(LY.WHITE, 8.5);
// the green fields: a wide strip each side of the Nile, and the delta between and beside its branches
const farmW = s => (s < 109 ? 5.6 : 3.4) + 0.7 * Math.sin(s * 1.12) + 0.4 * Math.sin(s * 2.76 + 1);
const branchW = (pts, s) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const s0 = pts[i][0], s1 = pts[i + 1][0];
    if (s <= s0 && s >= s1) { const k = (s0 - s) / (s0 - s1); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k; }
  }
  return null;
};
function farmAt(d, s) {
  if (s > LY.APEX_S - 0.6 && s < LY.DAM_S - 1) {
    if (Math.abs(westOf(d)) < farmW(s)) return 'valley';
  }
  if (s < LY.APEX_S + 0.6 && s > -40) {
    const w = wOf(d), rw = branchW(LY.ROSETTA, s), dw = branchW(LY.DAMIETTA, s);
    if (rw === null || dw === null) return null;
    if (w < rw + 2.6 && w > dw - 2.6) return 'delta';
  }
  return null;
}

// what the ground is at d, first match wins; GK carries a 0..1 detail
let GK = 0, WATER = null;
export function ground(d) {
  const wk = waterAt(d);
  WATER = wk;
  if (wk) { GK = WK; return wk; }
  const s = sOf(d);
  if (inC(d, PLAZA)) { GK = ang(d, PLAZA.dir) / PLAZA.r; return 'plaza'; }
  for (const st of SITES) { const a = ang(d, st.dir); if (a < PAD) { GK = a / PAD; return 'pad'; } }
  if (s > LY.PHILAE_S - 6 && s < LY.PHILAE_S + 6 && inC(d, ISLAND)) { GK = ang(d, ISLAND.dir) / ISLAND.r; return 'island'; }
  for (const L of PATH_LINES) if (lineK(L, d) < 1) return 'path';
  if ((s > 110 || s < -50) && onRoad(d, 1.08)) return 'road';
  if (MED_ZONE(s) && lineK(CORN_LINE, d) < 1 && !inC(d, QB_CLEAR)) return 'prom';
  for (const t of TOWNS) if (inC(d, t.z)) return 'town';
  for (const l of LOTS) if (inC(d, l)) return 'lot';
  // the shores
  if (MED_ZONE(s)) {
    const [rho, mw] = LY.medOf(d);
    if (mw > LY.MED_W0 && mw < LY.MED_W1) { const x = Math.abs(rho) - (rho >= 0 ? LY.medFront(mw) : LY.medBack(mw)); if (x < 1.4) { GK = x / 1.4; return 'beach'; } }
  }
  if (s > NILE_S0 && s < NILE_S1 + 0.6) { const w = westOf(d), [lo, hi] = nileEdges(s), x = Math.max(lo - w, w - hi); if (x < 0.6) { GK = x / 0.6; return 'bank'; } }
  if (s > -45 && s < 8) {
    if (s < LY.APEX_S + 1.5) for (const L of [ROS, DAMI]) { const k = lineK(L, d); if (k < 1 + 0.55 / BR_W) { GK = (k - 1) * BR_W / 0.55; return 'bank'; } }
    const k = lineK(CANAL, d); if (k < 1.6) { GK = (k - 1) / 0.6; return 'beach'; }
  }
  if (s > 0 && s < 96 && wOf(d) < -28) { const k = lineK(RED, d); if (k < 1.9) { GK = (k - 1) / 0.9; return 'beach'; } }
  if (s > LY.DAM_S && d.dot(LY.LAKE) > COS_LAKE) { const a = ang(d, LY.LAKE), e = edgeAt(LAKE_W, d); if (a < e + 1.2 * U) { GK = (a - e) / (1.2 * U); return 'beach'; } }
  for (const o of OASES) if (inC(d, o)) { GK = ang(d, o.dir) / o.r; return 'oasis'; }
  if (farmAt(d, s)) return 'farm';
  if (inC(d, GIZA_Z)) return 'plateau';
  if (inC(d, WHITE_Z)) return 'chalk';
  const h = relief(d);
  if (h > 0.05) {
    if (d.dot(LY.SAND_SEA) > COS_SAND) { GK = h; return 'dune'; }
    GK = h;
    return h > 0.45 ? 'rock' : 'sand';
  }
  return 'sand';
}

// ---------- colours ----------
const C3 = c => new THREE.Color(c);
const SAND = ['#e2c28a', '#d8b073', '#ebd3a1', '#cfa368'].map(C3);
const FARM = ['#6aa23d', '#7fb045', '#5a8f36', '#94b84e', '#a9bd57', '#cdbb5b', '#4f8a3a', '#86a94a'].map(C3);
const DUNE = ['#e3a85e', '#f0c47e', '#d8954f'].map(C3);
const ROCK = ['#b4885f', '#9c7350', '#c49a6c'].map(C3), GRANITE = ['#a96a4c', '#8a5640', '#bd7d5b'].map(C3);
const OASIS = ['#5f9a3c', '#77aa45', '#4d8634'].map(C3);
const hash = d => { const s = Math.sin(d.x * 127.1 + d.y * 311.7 + d.z * 74.7) * 43758.5453; return s - Math.floor(s); };
const cellHash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const nz = (d, f, o = 0) => noise3(d.x * R * f + o, d.y * R * f, d.z * R * f - o);
let GW = 0;
function sandTint(d, out) {
  const n = nz(d, 0.09) * 0.7 + nz(d, 0.35, 11) * 0.3;
  out.copy(SAND[0]).lerp(SAND[1], smooth(0.25, 0.55, n)).lerp(SAND[2], smooth(0.6, 0.85, nz(d, 0.2, 4)) * 0.6);
  return out.lerp(SAND[3], smooth(0.7, 0.95, n) * 0.5);
}
function terrainColor(d, out) {
  const k = ground(d), g = GK, h = hash(d);
  GW = 0;
  switch (k) {
    case 'sea': case 'lake': return out.set('#2f7f96').lerp(C3('#7cc0b4'), smooth(0.85, 1, g));
    case 'red': return out.set('#1f8aa4').lerp(C3('#86d6c8'), smooth(0.7, 1, g));
    case 'nile': case 'branch': case 'canal': return out.set('#3f7178').lerp(C3('#7a8a64'), smooth(0.7, 1, g));
    case 'salt': return out.set('#7fc6c0').lerp(C3('#e9eee8'), smooth(0.6, 1, g));
    case 'plaza': {
      const r = g * LY.PLAZA_R;
      if (r > 3.78) return out.set('#c7ad80');
      if (r > 3.05 && r < 3.3) return out.set('#d9a441');
      if (r < 1.25 && r > 1.05) return out.set('#d9a441');
      const a = Math.atan2(d.dot(PL_T2), d.dot(PL_T1));
      return out.set(Math.floor(r / 0.62) % 2 ? '#ead8b0' : '#e0cb9f').multiplyScalar(r > 1.3 && Math.floor(a * 16 / Math.PI) % 2 ? 0.97 : 1);
    }
    case 'pad': return out.set(g > 0.84 && g < 0.93 ? '#d9a441' : h < 0.5 ? '#e8d8b3' : '#e2d1aa');
    case 'island': return out.set('#d6be8c').lerp(C3('#a99070'), smooth(0.8, 1, g));
    case 'path': return out.set('#dcc596');
    case 'road': return out.set('#c6b18b');
    case 'prom': return out.set('#e9dfc9');
    case 'town': return out.set(h < 0.5 ? '#d9c8a4' : '#cfbd98');
    case 'lot': return out.set(h < 0.5 ? '#e4cf9e' : '#dcc592');
    case 'beach': return out.set('#c9b07e').lerp(C3('#efdfb5'), smooth(0, 0.5, g));
    case 'bank': GW = 0.35; return out.set('#7d6a47').lerp(C3('#8e8a4c'), smooth(0.3, 1, g));
    case 'oasis': { GW = 0.9; const n = nz(d, 0.3); return out.copy(OASIS[0]).lerp(OASIS[1], smooth(0.3, 0.7, n)).lerp(sandTint(d, new THREE.Color()), smooth(0.75, 1, g)); }
    case 'farm': {
      GW = 0.8;
      const s = sOf(d);
      let a, b;
      if (s > LY.APEX_S - 0.6) { a = Math.floor(westOf(d) / 1.7); b = Math.floor(s / 1.5); }
      else { a = Math.floor(wOf(d) / 1.6); b = Math.floor(s / 1.4); }
      out.copy(FARM[Math.floor(cellHash(a, b) * FARM.length)]);
      return out.multiplyScalar(0.94 + nz(d, 0.5) * 0.12);
    }
    case 'plateau': { sandTint(d, out); return out.lerp(C3('#cdb08a'), 0.35 + 0.25 * nz(d, 0.6, 3)); }
    case 'chalk': { sandTint(d, out); const n = nz(d, 0.3, 7); return out.lerp(C3('#f4efe4'), smooth(0.3, 0.6, n) * 0.95); }
    case 'dune': { const t = clamp01(g / 1.9); return out.copy(DUNE[2]).lerp(DUNE[0], smooth(0, 0.45, t)).lerp(DUNE[1], smooth(0.45, 1, t)).multiplyScalar(0.97 + nz(d, 0.8) * 0.06); }
    case 'rock': { const P3 = d.dot(LY.SINAI) > COS_SINAI ? GRANITE : ROCK; const n = nz(d, 0.45, 2); return out.copy(P3[0]).lerp(P3[1], smooth(0.4, 0.8, n)).lerp(P3[2], smooth(1.4, 2.6, g) * 0.6); }
  }
  return sandTint(d, out);
}
// what the explorer's feet touch, for footstep sounds
const STEP = { plaza: 'stone', pad: 'stone', path: 'path', road: 'stone', prom: 'stone', town: 'stone', lot: 'stone', island: 'stone', rock: 'stone', farm: 'grass', oasis: 'grass', bank: 'path' };
export const surfaceAt = d => STEP[ground(d)] || 'sand';

const WHERE_SPOTS = [];   // filled by buildWorld: { dir, c, name }
export function whereName(d) {
  if (ang(d, LY.PLAZA_C) < (LY.PLAZA_R + 2) * U) return LL('方尖碑广场', 'Obelisk Plaza');
  for (const s of SITES) if (d.dot(s.dir) > Math.cos(s.r + 3.2 * U)) return s.job.place;
  for (const w of WHERE_SPOTS) if (d.dot(w.dir) > w.c) return w.name;
  const k = ground(d), s = sOf(d), w = wOf(d);
  if (k === 'sea' || (k === 'beach' && MED_ZONE(s) && medK(d) < 0 && Math.abs(MED_RHO) < 12)) return MED_NAME;
  if (k === 'red' || (k === 'beach' && w < -28 && s > 0)) return LL('红海', 'Red Sea');
  if (k === 'lake' || (k === 'beach' && s > LY.DAM_S)) return LL('纳赛尔湖', 'Lake Nasser');
  if (k === 'canal' && ang(d, LY.TIMSAH) < (LY.TIMSAH_R + 1.2) * U) return LL('提姆萨赫湖', 'Lake Timsah');
  if (k === 'canal' || k === 'beach') return LL('苏伊士运河', 'Suez Canal');
  if (k === 'nile' || k === 'branch' || k === 'bank') return LL('尼罗河', 'River Nile');
  for (const t of TOWNS) if (inC(d, t.z)) return t.name;
  if (k === 'road') return LL('沙漠公路', 'Desert Road');
  if (k === 'farm') return s < LY.APEX_S ? LL('尼罗河三角洲', 'Nile Delta') : LL('尼罗河谷', 'Nile Valley');
  if (k === 'prom') return TOWNS[1].name;   // the corniche is Alexandria's seafront
  if (k === 'plateau' || inC(d, GIZA_Z) || inC(d, GIZA_N)) return LL('吉萨高原', 'Giza Plateau');
  if (inC(d, OASES[1])) return LL('拜哈里耶绿洲', 'Bahariya Oasis');
  if (k === 'oasis') return LL('沙漠绿洲', 'Desert Oasis');
  if (k === 'dune') return LL('大沙海', 'Great Sand Sea');
  if (d.dot(LY.SINAI) > COS_SINAI) return LL('西奈山区', 'Sinai Mountains');
  if (d.dot(LY.HILLS) > COS_HILLS) return LL('底比斯山', 'Theban Hills');
  return westOf(d) > 0 ? LL('西部沙漠', 'Western Desert') : LL('东部沙漠', 'Eastern Desert');
}

// ---------- felucca docks and the river taxi's waterways ----------
// march from a point on land in direction f until the water starts: the last dry spot is the shore
function shore(c, f, max = 30) {
  let last = c;
  for (let s = 0.2; s < max; s += 0.2) { const p = spot(c, f, 0, s).dir; if (waterAt(p)) return last; last = p; }
  return last;
}
function riverDock(s, side) {
  const c = LY.pos(s, side * (LY.NILE_W + 0.08)), dn = tangentToward(c, LY.pos(s - 1.5, side * LY.NILE_W)), toWater = tangentToward(c, LY.pos(s, 0));
  // the jetty runs downstream along the bank, turned a little out over the water
  return { dir: c, facing: toWater.clone().multiplyScalar(0.45).addScaledVector(dn, 0.89).normalize(), toWater, river: true, taxiX: 0.8 };
}
function seaDock(from, toward) {
  const f = tangentToward(from, toward), dir = shore(from, f);
  return { dir, facing: tangentToward(dir, toward), toWater: tangentToward(dir, toward) };
}
const RD = id => riverDock(...LY.RIVER_DOCKS[id]);
// the Suez dock on Lake Timsah's west shore, where the lake is widest: its jetty runs along the shore, clear of the ships
function lakeDock() {
  const i = SEA_CI, mid = SEA_P[i];
  const from = seaSide(i, -(SEA_WS[i] + 1.5)), c0 = shore(from, tangentToward(from, mid));
  const toWater = tangentToward(c0, mid), c = spot(c0, toWater, 0, 0.08).dir, dn = new V3().crossVectors(c, toWater).normalize();
  if (dn.dot(new V3().subVectors(SEA_P[i + 1], SEA_P[i])) < 0) dn.negate();
  return { dir: c, facing: toWater.clone().multiplyScalar(0.5).addScaledVector(dn, 0.866).normalize(), toWater, river: true };
}
const DOCK_DEFS = [
  ['giza', LL('吉萨', 'Giza'), LL('金字塔 · 狮身人面像 · 大埃及博物馆', 'the Pyramids · the Sphinx · Grand Egyptian Museum'), () => RD('giza')],
  ['cairo', LL('开罗', 'Cairo'), LL('开罗塔 · 汗·哈利利市场 · 开罗城堡', 'Cairo Tower · Khan el-Khalili · Cairo Citadel'), () => RD('cairo')],
  ['alex', LL('亚历山大', 'Alexandria'), LL('亚历山大图书馆 · 盖贝依城堡', 'Bibliotheca Alexandrina · Citadel of Qaitbay'), () => seaDock(LY.coast(-1.6, 3.5), LY.coast(-1.6, -10))],
  ['suez', LL('苏伊士运河', 'Suez Canal'), LL('提姆萨赫湖 · 运河引航站 · 运河瞭望台', 'Lake Timsah · Suez Canal Pilot Station · the canal lookout'), lakeDock],
  ['minya', LL('明亚', 'Minya'), LL('尼罗河动物医院 · 河边的村庄', 'Nile Animal Hospital · riverside villages'), () => RD('minya')],
  ['luxor', LL('卢克索', 'Luxor'), LL('卡纳克神庙 · 卢克索城', 'Karnak Temple · Luxor town'), () => RD('luxor')],
  ['valley', LL('帝王谷', 'Valley of the Kings'), LL('帝王谷 · 门农巨像 · 热气球', 'Valley of the Kings · Colossi of Memnon · the balloons'), () => RD('valley')],
  ['aswan', LL('阿斯旺', 'Aswan'), LL('努比亚村 · 菲莱神庙 · 阿斯旺高坝', 'Nubian Village · Philae Temple · Aswan High Dam'), () => RD('aswan')],
  ['abusimbel', LL('阿布辛拜勒', 'Abu Simbel'), LL('阿布辛拜勒神庙 · 纳赛尔湖', 'Abu Simbel · Lake Nasser'), () => seaDock(LY.at(LY.LAKE, 8.5, -5), LY.at(LY.LAKE, 0, -5))],
  ['redsea', LL('红海', 'Red Sea'), LL('红海珊瑚礁 · 海滩', 'Red Sea Reef · the beach'), () => seaDock(LY.sw(44, -33), LY.sw(44, -46))],
];
// which side of the jetty is open water: the taxi waits there, the moored felucca at the jetty's end on the other side
const waterSide = k => Math.sign(new V3().crossVectors(k.dir, k.facing).dot(k.toWater)) || 1;
export const DOCKS = DOCK_DEFS.map(([id, name, near, make]) => {
  const k = make(), arrive = spot(k.dir, k.toWater, 0, -2.0).dir, sx = waterSide(k);
  return {
    id, name, code: '', near, dir: k.dir, facing: k.facing, toWater: k.toWater, river: !!k.river, arrive, face: tangentToward(arrive, spot(k.dir, k.toWater, 0, -6).dir),
    water: spot(k.dir, k.facing, sx * (k.taxiX || 1.5), 2.1).dir, moor: spot(k.dir, k.facing, -sx * 0.95, k.river ? 2.6 : 2.4).dir,
  };
});
// the waterways the river taxi sails: the Nile from Aswan to the delta, the Rosetta branch out to the sea, along the
// coast to Alexandria, and east along the coast, through the Suez Canal and down the Red Sea. They meet at the apex
// and at the Rosetta mouth.
const offshore = w => LY.medPt(w, LY.medFront(w) - 2.4);
const resample = (pts, step = 0.6) => {
  const c = new THREE.CatmullRomCurve3(pts.map(p => p.clone()), false, 'centripetal');
  return c.getSpacedPoints(Math.max(4, Math.round(c.getLength() * R / step))).map(p => p.normalize());
};
const MOUTH_W = LY.ROSETTA.at(-1)[1];
const WAYS = [
  { ends: ['aswan', 'apex'], pts: resample(Array.from({ length: 80 }, (_, i) => LY.pos(114.5 + (LY.APEX_S + 0.2 - 114.5) * i / 79, 0))) },
  { ends: ['apex', 'mouth'], pts: resample(ROS_P) },
  { ends: ['mouth', 'alex'], pts: resample([ROS_P.at(-1), ...Array.from({ length: 6 }, (_, i) => offshore(MOUTH_W + 1 + i * 0.9))]) },
  { ends: ['mouth', 'red'], pts: resample([ROS_P.at(-1), ...Array.from({ length: 16 }, (_, i) => offshore(MOUTH_W - 1.5 - i * 1.7)), ...SUEZ_P.slice(2), ...RED_P.slice(1).filter(p => sOf(p) < 50)]) },
];
for (const D of DOCKS) {
  let best = null, bd = 7 * U;
  WAYS.forEach((W, k) => W.pts.forEach((p, i) => { const a = ang(p, D.water); if (a < bd) { bd = a; best = { k, i }; } }));
  D.way = best;
}
// the way from dock A to dock B by water, as points every ~0.4 units, or null if the taxi can't get there
export function boatRoute(A, B) {
  const a = A.way, b = B.way;
  if (!a || !b) return null;
  const prev = new Map([[a.k, -1]]), q = [a.k];
  while (q.length) { const k = q.shift(); WAYS.forEach((W, j) => { if (!prev.has(j) && W.ends.some(e => WAYS[k].ends.includes(e))) { prev.set(j, k); q.push(j); } }); }
  if (!prev.has(b.k)) return null;
  const chain = [];
  for (let k = b.k; k !== -1; k = prev.get(k)) chain.unshift(k);
  const pts = [A.water, spot(A.water, tangentToward(A.water, WAYS[a.k].pts[a.i]), 0, 0.8).dir];
  let i = a.i;
  chain.forEach((k, c) => {
    const W = WAYS[k], last = W.pts.length - 1;
    let j = b.i, node = null;
    if (c < chain.length - 1) { node = W.ends.find(e => WAYS[chain[c + 1]].ends.includes(e)); j = W.ends[0] === node ? 0 : last; }
    const st = j >= i ? 1 : -1;
    for (let m = i; m !== j + st; m += st) pts.push(W.pts[m]);
    if (node) { const N = WAYS[chain[c + 1]]; i = N.ends[0] === node ? 0 : N.pts.length - 1; }
  });
  pts.push(spot(B.water, tangentToward(B.water, WAYS[b.k].pts[b.i]), 0, 0.8).dir, B.water);
  return resample(pts, 0.4);
}

// ---------- the camel caravans' desert tracks ----------
// round the back of the Giza pyramids; across the Western Desert from Bahariya past the White Desert to a little oasis;
// from the Nile's east bank to the Red Sea coast; west of Lake Nasser, from the ring road out to a little oasis
const CARAVANS = [
  { n: 3, pts: [[11, 8], [19, 4], [25, -5], [27.5, -15], [26.5, -26], [21, -30]].map(([x, z]) => G(x, z)) },
  { n: 5, pts: [[40, 30.5], [47, 31.5], [57, 34.5], [66, 31.5], [71, 22], [71, 15.5]].map(SW) },
  { n: 4, pts: [[54, -21.5], [55, -26], [56, -30], [56.5, -33]].map(SW) },
  { n: 4, pts: [[142.5, 21.2], [140.6, 26.5], [139.2, 32.5], [137, 38.5], [134.4, 43.5]].map(([s, w]) => LY.pos(s, w)) },
].map(c => ({ ...c, way: c.pts.slice(1).flatMap((b, i) => slerpLine(c.pts[i], b, 0.25).slice(i ? 1 : 0)) }));
const ROUTE_LINES = CARAVANS.map(c => line(c.way, 1.1));

// ---------- the desert roads round the High Dam ----------
// each road's middle, a point every 0.4 units: the ring road starts on the solar road, the Abu Simbel road on the ring
const ROAD_W = 0.9;   // half-width, as on the dam
const toDir = p => (p.isVector3 ? p : LY.pos(p[0], p[1]));
const roadPts = pts => resample(pts.map(toDir), 0.4);
const nearest = (pts, d) => pts.reduce((a, p) => (p.dot(d) > a.dot(d) ? p : a));
const ROAD_P = {};
ROAD_P.solar = roadPts(LY.ROADS.solar);
ROAD_P.ring = roadPts([nearest(ROAD_P.solar, toDir(LY.ROADS.ring[0])), ...LY.ROADS.ring.slice(1)]);
ROAD_P.link = roadPts(LY.ROADS.link);
ROAD_P.aswan = roadPts(LY.ROADS.aswan);
ROAD_P.abu = roadPts([nearest(ROAD_P.ring, toDir(LY.ROADS.abu[0])), ...LY.ROADS.abu.slice(1)]);
const ROAD_LINES = Object.values(ROAD_P).map(p => line(p, ROAD_W));
// how near the middle of a road d is, as a fraction of the road's half-width (below 1 is on it)
const roadK = d => ROAD_LINES.reduce((k, L) => Math.min(k, lineK(L, d)), 9);
const onRoad = (d, m = 1) => roadK(d) < m;
// where roads meet, and the turning circles at their ends
const ROAD_JN = [ROAD_P.ring[0], ROAD_P.link.at(-1), ROAD_P.abu[0]];
const ROAD_END = [ROAD_P.solar.at(-1), ROAD_P.aswan.at(-1), ROAD_P.abu.at(-1)];

// ---------- instanced decor (palms, acacias, scrub, rocks) ----------
const TG = {
  trunk: cyl(0.09, 0.15, 1.3, 7), branch: cyl(0.045, 0.08, 1.0, 6),
  ball0: lumpy(0.62, 1, 0.16, LEAF_DETAIL), ball1: lumpy(0.62, 2, 0.16, LEAF_DETAIL), bush: lumpy(0.36, 4, 0.2),
  palmTrunk: palmTrunk(), frond: frondGeo(), nut: new THREE.SphereGeometry(0.08, 6, 5),
  rock: flat(new THREE.DodecahedronGeometry(0.42, 0)), blob: new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
};
const TLOOK = {
  trunk: { lo: 0.62, hi: 1.05 }, branch: { lo: 0.8, hi: 1.05 }, palmTrunk: { lo: 0.7, hi: 1.08 },
  ball: { lo: 0.58, hi: 1.16, leaf: 0.55 }, bush: { lo: 0.6, hi: 1.14, leaf: 0.5 },
  frond: { lo: 0.72, hi: 1.12, double: true }, nut: {}, rock: { lo: 0.82, hi: 1.06, amp: 0 },
};
const PALMS = ['#5f8f3a', '#6d9c40', '#557f35', '#7aa548'], DATES = ['#c0702a', '#a8521f', '#d38a2e'];
const ACACIA = ['#6f8a3c', '#7d9446', '#62803a'], TAMARISK = ['#7f9157', '#8a9b62', '#71844f'];
const shadeHex = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new V3(), _p = new V3();
const part = (geo, color, x, y, z, s = 1, r = null, order = 'XYZ') => ({
  geo, color, m: new THREE.Matrix4().compose(_p.set(x, y, z), r ? _q.setFromEuler(_e.set(r[0], r[1], r[2], order)) : _q.identity(), typeof s === 'number' ? _s.setScalar(s) : _s.set(...s)),
});
const SHADOW = { palm: 0.85, acacia: 1.6, bush: 0.7, rock: 0.55, fig: 1.3 };
function treeParts(kind, rnd, color) {
  const out = [], yaw = () => [0, rnd() * 6.28, 0];
  if (kind === 'palm') {
    // a date palm: a tall ringed trunk, a crown of fronds and hanging bunches of dates
    out.push(part('palmTrunk', '#9a8565', 0, 0, 0));
    const [tx, ty] = PALM_TOP, n = 9, c = PALMS[Math.floor(rnd() * PALMS.length)];
    out.push(part('nut', '#5e7a30', tx, ty + 0.02, 0, 1.7));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + rnd() * 0.35, pitch = -0.3 + rnd() * 0.55;
      out.push(part('frond', i % 2 ? c : shadeHex(c, 1.12), tx, ty, 0, 0.92 + rnd() * 0.25, [pitch, a, 0], 'YXZ'));
    }
    const dc = DATES[Math.floor(rnd() * DATES.length)];
    for (let i = 0; i < 4; i++) out.push(part('nut', dc, tx + Math.cos(i * 1.6) * 0.16, ty - 0.18 - (i % 2) * 0.08, Math.sin(i * 1.6) * 0.16, [1.4, 2.2, 1.4]));
  } else if (kind === 'acacia') {
    // an umbrella thorn: a thin forked trunk and a flat, wide crown
    const c = ACACIA[Math.floor(rnd() * ACACIA.length)];
    out.push(part('trunk', '#6b5440', 0, 0.62, 0, [0.8, 1, 0.8], [0.12, 0, 0.05]));
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd() * 0.5; out.push(part('branch', '#6b5440', Math.cos(a) * 0.3, 1.45, Math.sin(a) * 0.3, [0.8, 0.9, 0.8], [0, -a, -0.75], 'YXZ')); }
    out.push(part('ball0', c, 0, 1.95, 0, [1.55, 0.3, 1.55], yaw()));
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + rnd(); out.push(part('ball1', i % 2 ? c : shadeHex(c, 1.1), Math.cos(a) * 0.75, 1.9 + rnd() * 0.1, Math.sin(a) * 0.75, [0.85, 0.25, 0.85], yaw())); }
  } else if (kind === 'fig') {
    // a sycamore fig, the shady village tree
    const c = '#4f8636';
    out.push(part('trunk', '#7a6048', 0, 0.65, 0, [1.2, 1, 1.2]));
    out.push(part('ball0', c, 0, 1.75, 0, [1.3, 1.0, 1.3], yaw()));
    out.push(part('ball1', shadeHex(c, 0.92), 0.5, 1.5, 0.25, 0.75, yaw()), part('ball0', shadeHex(c, 1.1), -0.4, 1.55, -0.3, 0.7, yaw()));
  } else if (kind === 'bush') {
    const c = TAMARISK[Math.floor(rnd() * TAMARISK.length)];
    out.push(part('bush', c, 0, 0.22, 0, 1, yaw()), part('bush', shadeHex(c, 1.1), 0.3, 0.18, 0.1, 0.7, yaw()), part('bush', c, -0.28, 0.18, -0.12, 0.65, yaw()));
  } else if (kind === 'rock') {
    const s = 0.7 + rnd() * 0.9;
    out.push(part('rock', color || '#b9976c', 0, 0.12, 0, [s, s * 0.62, s], [0, rnd() * 3, 0]));
  }
  if (kind !== 'rock') out.push(part('blob', null, 0, 0.035, 0, SHADOW[kind] || 1));
  return out;
}
const TREE_K = 1.2;
const TREE_R = { palm: 0.3, acacia: 0.3, fig: 0.42, bush: 0.45, rock: 0.45 };

export function buildWorld(scene) {
  const anims = [], obstacles = [], pickables = [], blockers = [], cullables = [], landmarks = [];
  const lamps = [], CLEAR = [];
  const rnd = rng(20261208);
  const block = (dir, r) => obstacles.push({ dir, r: r * U });
  const blocked = (d, m = 0) => obstacles.some(o => d.dot(o.dir) > Math.cos(o.r + m * U));
  const cullable = (obj, dir, h, rad, near = 0) => cullables.push({ obj, dir, g: Math.acos(R / (R + h)) + rad * U, near });
  function cluster(dir, h, rad) { const g = new THREE.Group(); scene.add(g); cullable(g, dir, h, rad); return g; }
  // stand a model at dir facing `facing`: its solid circles become obstacles, its tall parts camera blockers,
  // its animation runs every frame and its lamp lights up at night
  function add(root, obj, dir, facing, h = 0) {
    if (obj.userData.live) bake(obj);   // a moving thing still draws its plain colours in one go
    orient(obj, dir, facing, h);
    root.add(obj);
    const ud = obj.userData, s = obj.scale.x;
    for (const [x, z, r] of ud.solid || []) block(spot(dir, facing, x * s, z * s).dir, r * s);
    for (const [x, z, r, hh] of ud.tall || []) blockers.push({ dir: spot(dir, facing, x * s, z * s).dir, r: r * s * U, h: hh * s + h });
    if (ud.anim) anims.push(ud.anim);
    for (const [x, y, z] of ud.light ? [ud.light] : ud.lights || []) lamps.push({ dir: spot(dir, facing, x * s, z * s).dir, h: y * s + h });
    return obj;
  }
  const facingTo = (d, t) => tangentToward(d, t);
  const north = d => down(d);   // things are turned to face downstream, which works at the poles too
  const LMD = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));
  const landmark = (id, spots, r, h) => landmarks.push({ ...LMD[id], spots, r: r * U, h });

  // ----- planet: colours sampled at the corners, the ground raised into dunes and hills -----
  const geo = new THREE.IcosahedronGeometry(R, Math.round((LITE ? 58 : 64) * R / 25.5));
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3), grassy = new Float32Array(pos.count);
  const col = new THREE.Color(), v = new V3(), corner = new Map();
  const Q = p => ((Math.round(p.x * 400) + 20000) * 40000 + Math.round(p.y * 400) + 20000) * 40000 + Math.round(p.z * 400) + 20000;
  const _t1 = new V3(), _t2 = new V3(), _n = new V3(), E = 0.3;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const key = Q(v);
    let e = corner.get(key);
    if (!e) {
      const d = v.clone().normalize(), h = relief(d);
      terrainColor(d, col);
      e = [col.r, col.g, col.b, GW, h, d.x, d.y, d.z];
      if (h > 0.001) {
        _t1.copy(tangentToward(d, Math.abs(d.y) > 0.99 ? new V3(1, 0, 0) : NORTH)); _t2.crossVectors(d, _t1);
        const hx = (relief(spot(d, _t1, 0, E).dir) - relief(spot(d, _t1, 0, -E).dir)) / (2 * E);
        const hz = (relief(spot(d, _t2, 0, E).dir) - relief(spot(d, _t2, 0, -E).dir)) / (2 * E);
        _n.copy(d).addScaledVector(_t1, -hx).addScaledVector(_t2, -hz).normalize();
        e[5] = _n.x; e[6] = _n.y; e[7] = _n.z;
      }
      corner.set(key, e);
    }
    colors[i * 3] = e[0]; colors[i * 3 + 1] = e[1]; colors[i * 3 + 2] = e[2]; grassy[i] = e[3];
    if (e[4] > 0.001) { v.normalize().multiplyScalar(R + e[4]); pos.setXYZ(i, v.x, v.y, v.z); nor.setXYZ(i, e[5], e[6], e[7]); }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aGrass', new THREE.BufferAttribute(grassy, 1));
  geo.computeBoundingSphere();
  const detailTex = detailTexture();
  const planet = new THREE.Mesh(geo, groundMaterial(detailTex));
  planet.receiveShadow = true;
  scene.add(planet);
  pickables.push(planet);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 48, 32), new THREE.MeshBasicMaterial({ color: '#f3ead8', transparent: true, opacity: 0.16, side: THREE.BackSide, depthWrite: false })));

  // ----- water sheets -----
  // every sheet takes its shore foam and its colours from waterLook, so where sheets meet or overlap they match
  const time = { value: 0 };
  anims.push(t => { time.value = t; });
  const tinted = cols => { const m = waterMaterial(time), ob = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { ob(sh, r); for (const k in cols) sh.uniforms[k].value.set(cols[k]); }; return m; };
  const wMat = waterMaterial(time, { nile: ['#2b5f6e', '#3b8290', '#79b5a2'], red: ['#0b5f8c', '#159fbf', '#6fe0d2'] });
  // where two sheets overlap (a branch running into the sea, the canal into the Mediterranean) the first one drawn
  // marks the stencil and the next skips those pixels: both show the same colours, so one layer is enough, and two
  // see-through layers would make a darker band
  Object.assign(wMat, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  const redMat = tinted({ uDeep: '#0b5f8c', uMid: '#159fbf', uShal: '#6fe0d2' });
  const v3 = new V3();
  const sheet = (g, m = wMat) => {
    if (m === wMat) {
      const p = g.attributes.position, ed = g.attributes.aEdge.array, pal = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { const [e, n, r] = waterLook(v3.fromBufferAttribute(p, i).normalize()); ed[i] = e; pal[i * 2] = n; pal[i * 2 + 1] = r; }
      g.setAttribute('aPal', new THREE.BufferAttribute(pal, 2));
    }
    // a sheet laid out the other way round faces into the planet and would be culled: turn its triangles over
    const ix = g.index.array, k = Math.floor(ix.length / 6) * 3, a = new V3().fromBufferAttribute(g.attributes.position, ix[k]);
    const nb = new V3().fromBufferAttribute(g.attributes.position, ix[k + 1]), nc = new V3().fromBufferAttribute(g.attributes.position, ix[k + 2]);
    if (nc.sub(nb).cross(a.clone().sub(nb)).dot(a) < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
    const me = new THREE.Mesh(g, m); me.receiveShadow = true; scene.add(me); return me;
  };
  // a sheet of rows x cols points; at(i, j) gives the point
  function grid(rows, cols, at, lift) {
    const p = [], ed = [], idx = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { p.push(...at(i, j).multiplyScalar(R + lift).toArray()); ed.push(0); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d2 = c + 1; idx.push(a, c, b, b, c, d2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aEdge', new THREE.Float32BufferAttribute(ed, 1));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // the Mediterranean: rows across the sea from its far shore to the coast, every quarter unit along it
  const MED_ROWS = Math.round((LY.MED_W1 - LY.MED_W0) / 0.25);
  sheet(grid(MED_ROWS, 28, (i, j) => {
    const w = LY.MED_W0 + (LY.MED_W1 - LY.MED_W0) * i / MED_ROWS, f = LY.medFront(w) * 0.995, b = LY.medBack(w) * 0.995, t = j / 14 - 1;
    return LY.medPt(w, t > 0 ? t * f : t * b);
  }, 0.05));
  sheet(capGeo(LAKE_W, 1, 0.05, 9, 120));
  for (const z of POOLS) sheet(capGeo({ dir: z.dir, t1: north(z.dir), t2: new V3().crossVectors(z.dir, north(z.dir)), edge: a => z.r * (1 + 0.06 * Math.sin(3 * a)) }, 1, 0.04, 4, 40), redMat);
  // a strip whose width follows hw(i) (radians), for the canal and the Red Sea
  function ribbon(pts, hw, lift, across = 6) {
    const p = [], ed = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const c = pts[i], nx = pts[Math.min(i + 1, pts.length - 1)], pv = pts[Math.max(i - 1, 0)];
      const f = new V3().subVectors(nx, pv); f.addScaledVector(c, -f.dot(c)).normalize();
      const lat = new V3().crossVectors(c, f).normalize(), w = hw(i);
      for (let j = 0; j <= across; j++) {
        const a = (j / across * 2 - 1) * w;
        p.push(...c.clone().multiplyScalar(Math.cos(a)).addScaledVector(lat, Math.sin(a)).multiplyScalar(R + lift).toArray());
        ed.push(0);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < across; j++) { const a = i * (across + 1) + j, b = a + 1, c = a + across + 1, d2 = c + 1; idx.push(a, c, b, b, c, d2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aEdge', new THREE.Float32BufferAttribute(ed, 1));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // the Nile, laid out along the river so its edges follow the banks exactly, round Philae's basin too
  const NILE_N = 460;
  sheet(grid(NILE_N, 12, (i, j) => {
    const s = NILE_S0 + (NILE_S1 - NILE_S0 - 0.05) * i / NILE_N, [lo, hi] = nileEdges(s), t = j / 12;
    return LY.sw(s, LY.NILE_C(s) + lo + (hi - lo) * (0.0075 + 0.985 * t));
  }, 0.042));
  for (const pts of [ROS_P, DAM_P]) sheet(stripGeo(pts.slice(1, -1), BR_W * U * 0.97, 0.044, { across: 6 }));
  // the canal and the Red Sea in one sheet, from inside the Mediterranean to the Red Sea's far end, which tapers off
  const canalFrom = Math.max(0, SEA_P.findIndex(p => medK(p) < 0) - 2);
  const seaPts = [...SEA_P.slice(canalFrom), spot(SEA_P.at(-1), tangentToward(SEA_P.at(-1), SEA_P.at(-2)), 0, -1.2).dir];
  const seaW = [...SEA_WS.slice(canalFrom), SEA_WS.at(-1) * 0.4];
  sheet(ribbon(seaPts, i => seaW[i] * U * 0.985, 0.05, 8));

  // ----- bridges, the dam and the footbridge to Philae -----
  const brG = new THREE.Group(); scene.add(brG);
  for (const br of BRIDGES) {
    if (br.style === 'dam') continue;
    const g = cluster(br.c, 2.6, br.L / 2 + 1);
    add(g, drape(riverBridge(br.L, br.W, br.H, br.style, br.ub)), br.c, br.a);
    bake(g);
    for (const z of [-0.36, -0.12, 0.12, 0.36].map(t => t * br.L)) for (const x of [-1, 1]) lamps.push({ dir: spot(br.c, br.a, x * (br.W / 2 - 0.05), z).dir, h: br.deck(z) + 0.72, small: true });
  }
  for (const ends of BR_ENDS) for (const e of ends) CLEAR.push(circle(e, 1.6));

  // ----- career centres -----
  const BUILDERS = { museum: TW.gem, scribe: TW.bibliotheca, dig: TW.digHouse, solar: TW.solarHub, canal: CT.pilotStation, farm: CT.oasisFarm, vet: CT.animalHospital, reef: CT.marineStation };
  const sites = SITES.map(s => {
    const g = BUILDERS[s.job.id](s.job.color, anims);
    orient(g, s.dir, s.facing);
    g.userData.site = s;
    scene.add(g);
    bake(g);
    pickables.push(g);
    block(s.dir, 3.3);
    blockers.push({ dir: s.dir, r: s.r, h: s.labelH - 0.8 });
    cullable(g, s.dir, s.labelH, 3.6);
    CLEAR.push(circle(s.door, 1.8));
    return { ...s, group: g };
  });
  // the solar park's fields of panels, facing the sun in the south
  {
    const S = SITES.find(s => s.job.id === 'solar'), g = cluster(spot(S.dir, S.facing, 0, -8).dir, 2, 16);
    for (const [x, z] of [[-8.6, -0.6], [0, -9.5], [-8.6, -9.5], [8.6, -9.5], [0, -17.6], [-8.6, -17.6], [8.6, -17.6]]) {
      const d = spot(S.dir, S.facing, x, z).dir;
      add(g, TW.solarField(6, 4), d, tangentToward(d, SOUTH));
    }
    bake(g);
  }

  // ----- Obelisk Plaza: eight obelisks, one per career; each one's gold tip lights up when you graduate -----
  const PF = facingTo(LY.PLAZA_C, LY.GIZA);
  const plaza = cluster(LY.PLAZA_C, 6, 5);
  const glowTex = canvasTex(64, 64, x => {
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  });
  const OB_H = 5;
  const lanterns = JOBS.map((job, i) => {
    const an = Math.PI / 8 + i * Math.PI / 4, d = spot(LY.PLAZA_C, PF, Math.cos(an) * 2.6, Math.sin(an) * 2.6).dir;
    const ob = live(AN.obelisk(OB_H));
    add(plaza, ob, d, facingTo(d, LY.PLAZA_C));
    const tip = ob.userData.tip;
    const m = tip ? tip.material : soft({ color: '#e9c46a' });
    const base = m.color.clone();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: job.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(2.2); glow.visible = false;
    glow.position.copy(d).multiplyScalar(R + OB_H + 0.25);
    scene.add(glow);
    return { job, m, base, glow, lit: false };
  });
  // a lotus fountain in the middle, benches, and lamps round the edge
  {
    const f = new THREE.Group();
    P(f, cyl(1.0, 1.08, 0.32, 28), '#d9c49a', 0, 0.16, 0);
    P(f, cyl(0.86, 0.86, 0.06, 28), '#3b9bb0', 0, 0.3, 0, { noShadow: true });
    P(f, cyl(0.12, 0.18, 0.7, 10), '#e7d6ae', 0, 0.55, 0);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P(f, sph(0.2, 8, 6), k % 2 ? '#f2a7c0' : '#f7f2ea', Math.cos(a) * 0.2, 0.95, Math.sin(a) * 0.2, { s: [0.7, 0.45, 1.3], ry: -a }); }
    P(f, sph(0.13, 10, 8), '#f2c94c', 0, 1.0, 0);
    const jet = live(new THREE.Group()); f.add(jet);
    const water = P(jet, cyl(0.035, 0.08, 0.9, 8), glowMat('#bfe9f2', 0.25, { transparent: true, opacity: 0.7 }), 0, 1.45, 0, { noShadow: true });
    anims.push(t => { water.scale.y = 0.85 + Math.sin(t * 5) * 0.15; });
    f.userData.solid = [[0, 0, 1.15]];
    add(plaza, f, LY.PLAZA_C, PF);
    for (const az of [0, 90, 180, 270]) {
      const a = az * Math.PI / 180, d = spot(LY.PLAZA_C, PF, Math.cos(a) * 3.45, Math.sin(a) * 3.45).dir, bn = bench();
      orient(bn, d, facingTo(d, LY.PLAZA_C)); plaza.add(bn); block(d, 0.5);
    }
    for (let k = 0; k < 6; k++) {
      const a = (k + 0.5) / 6 * Math.PI * 2, d = spot(LY.PLAZA_C, PF, Math.cos(a) * 4.35, Math.sin(a) * 4.35).dir;
      add(plaza, TW.lampEg(), d, facingTo(d, LY.PLAZA_C));
    }
  }
  bake(plaza);

  // ----- Giza: the pyramids and the Sphinx -----
  {
    const g = cluster(LY.at(LY.GIZA, 8, -8), 8, 30);
    for (const p of LY.PYR) add(g, AN.pyramid(p.base, p.h, p.id), p.dir, north(p.dir));
    // three little queens' pyramids beside the Great Pyramid
    for (const d of LY.QUEENS) add(g, AN.pyramid(2.1, 1.4), d, north(d));
    add(g, AN.sphinx(), LY.SPHINX, facingTo(LY.SPHINX, LY.pos(sOf(LY.SPHINX), 0)));
    bake(g);
    landmark('pyramids', LY.PYR.map(p => p.dir), 7.2, 9.6);
    landmark('sphinx', [LY.SPHINX], 2.6, 3.4);
    CLEAR.push(circle(LY.START, 2.4), circle(LY.WONDER.dir, 2.4), circle(LY.SHOW.spot, 1.8), ...LY.SHOW.pads.map(d => circle(d, 1.6)));
  }

  // ----- Cairo: the Citadel, the Cairo Tower, Khan el-Khalili and the city -----
  {
    const g = cluster(LY.CAIRO, 8, 12);
    add(g, AN.citadel(), LY.CITADEL, facingTo(LY.CITADEL, LY.CAIRO));
    add(g, TW.cairoTower(), LY.CAIRO_TOWER, north(LY.CAIRO_TOWER));
    add(g, TW.bazaar(), LY.BAZAAR, north(LY.BAZAAR));
    bake(g);
    landmark('citadel', [LY.CITADEL], 3.6, 8.2);
    landmark('tower', [LY.CAIRO_TOWER], 1.2, 9.9);
    landmark('bazaar', [LY.BAZAAR], 4.6, 4.2);
  }

  // ----- Alexandria: the fort on its headland and the seafront -----
  {
    const g = cluster(LY.QAITBAY, 4, 5);
    add(g, AN.qaitbay(), LY.QAITBAY, tangentToward(LY.QAITBAY, LY.coast(LY.QB_W, 9)));
    bake(g);
    landmark('qaitbay', [LY.QAITBAY], 3.2, 4.8);
  }

  // ----- Luxor -----
  {
    const g = cluster(LY.KARNAK, 5.4, 9);
    add(g, AN.karnak(), LY.KARNAK, facingTo(LY.KARNAK, LY.pos(sOf(LY.KARNAK), 0)));
    bake(g);
    landmark('karnak', [LY.KARNAK], 6.2, 6.4);
    const m = cluster(LY.MEMNON, 3.5, 3);
    add(m, AN.memnon(), LY.MEMNON, facingTo(LY.MEMNON, LY.pos(sOf(LY.MEMNON), 0)));
    bake(m);
    landmark('memnon', [LY.MEMNON], 2.4, 4.4);
  }

  // ----- Aswan: Philae on its island, the High Dam and its lotus tower, the Nubian village -----
  {
    const g = cluster(LY.PHILAE, 4, 7);
    // the island itself: a rocky, sandy disc standing just out of the water in the middle of the basin
    const isl = new THREE.Group();
    P(isl, cyl(LY.ISLAND_R, LY.ISLAND_R + 0.25, 0.16, 48), '#b49a72', 0, 0.0, 0, { noShadow: true });
    P(isl, cyl(LY.ISLAND_R - 0.15, LY.ISLAND_R, 0.06, 48), '#d6be8c', 0, 0.1, 0, { noShadow: true });
    orient(isl, LY.PHILAE, north(LY.PHILAE), 0.0); g.add(isl);
    // the temple faces the footbridge from Aswan's bank, with open ground all round it and palms behind
    const ph = AN.philae(); ph.scale.setScalar(0.86);
    const PF = facingTo(LY.PHILAE, LY.pos(LY.PHILAE_S, -12));
    add(g, ph, LY.PHILAE, PF, 0.1);
    for (const [x, z, k] of [[-2.4, -3.2, 0.8], [0.6, -3.7, 0.9], [2.9, -2.9, 0.75]]) EXTRA.push(['palm', spot(LY.PHILAE, PF, x, z).dir, k, 0.1]);
    bake(g);
    landmark('philae', [LY.PHILAE], 4.4, 3.8);
    const dg = cluster(DAM_BR.c, 3, 11);
    add(dg, drape(TW.highDam(DAM_LEN, RAMP, ROAD_LIFT)), DAM_BR.c, DAM_BR.b);
    // the lotus monument stands by the road at the dam's west end
    const lotus = LY.pos(LY.DAM_S - 3.5, 9.8);
    add(dg, TW.lotusMonument(), lotus, facingTo(lotus, DAM_BR.c));
    bake(dg);
    landmark('dam', [DAM_BR.c], 4.5, 3.2);
    const ng = cluster(LY.NUBIAN, 3, 6);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, rr = 1.2 + (i % 4) * 1.15, d = spot(LY.NUBIAN, north(LY.NUBIAN), Math.cos(a) * rr * 1.25, Math.sin(a) * rr).dir;
      if (blocked(d, 0.9) || waterAt(d) || onRoad(d, 2)) continue;
      add(ng, TW.nubianHouse(i), d, facingTo(d, LY.pos(sOf(d), 0)));
    }
    bake(ng);
    landmark('nubian', [LY.NUBIAN], 4.2, 3.6);
  }

  // ----- the desert roads: the dam's asphalt carried on round the lake, junctions, turning circles, lamps, cars -----
  {
    const g = cluster(LY.LAKE, 1, 17);
    const rm = TW.roadMat();
    // a road's surface: the dam's road picture laid along its middle line, kerbs and all
    function roadGeo(pts, lift) {
      const pos = [], uv = [], idx = [];
      let len = 0;
      pts.forEach((c, i) => {
        const nx = pts[Math.min(i + 1, pts.length - 1)], pv = pts[Math.max(i - 1, 0)];
        const f = new V3().subVectors(nx, pv); f.addScaledVector(c, -f.dot(c)).normalize();
        const lat = new V3().crossVectors(c, f).normalize();
        if (i) len += ang(pts[i - 1], c) * R;
        for (let j = 0; j <= 2; j++) {
          const a = (j - 1) * ROAD_W * U;
          pos.push(...c.clone().multiplyScalar(Math.cos(a)).addScaledVector(lat, Math.sin(a)).multiplyScalar(R + lift).toArray());
          uv.push(len / 2, j / 2);
        }
      });
      for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 1, c = a + 3, d = c + 1; idx.push(a, c, b, b, c, d); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      return geo;
    }
    const lay = (geo, m) => { const me = new THREE.Mesh(geo, m); me.receiveShadow = true; g.add(me); return me; };
    for (const pts of Object.values(ROAD_P)) lay(roadGeo(pts, ROAD_LIFT), rm);
    // where roads meet, plain asphalt hides the kerbs crossing; each road's end has a turning circle
    const tar = soft({ color: '#58595c', roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const kerb = soft({ color: '#d3cab7', roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const disc = (d, r, lift) => capGeo({ dir: d, t1: north(d), t2: new V3().crossVectors(d, north(d)), edge: () => r * U }, 1, lift, 2, 36);
    for (const d of ROAD_JN) lay(disc(d, 0.62, ROAD_LIFT + 0.006), tar);
    for (const d of ROAD_END) { lay(disc(d, 1.45, ROAD_LIFT + 0.003), kerb); lay(disc(d, 1.12, ROAD_LIFT + 0.006), tar); CLEAR.push(circle(d, 1.6)); }
    // lamp posts every few units, on alternate sides, their arms out over the road; none at the junctions or ends
    const near = (d, list, r) => list.some(p => ang(p, d) < r * U);
    let side = 1;
    for (const pts of Object.values(ROAD_P)) for (let i = 6; i < pts.length - 6; i += 17) {
      const d = pts[i], f = tangentToward(d, pts[i + 1]), ld = spot(d, f, side * (ROAD_W + 0.3), 0).dir;
      side = -side;
      if (near(d, [...ROAD_JN, ...ROAD_END], 2.6) || waterAt(ld) || blocked(ld, 0.4) || onRoad(ld, 1.1)) continue;
      add(g, TW.roadLamp(), ld, tangentToward(ld, d));
    }
    bake(g);
    // cars driving round the ring: over the dam, up the solar road to the ring, round the lake and back to the dam
    // (keeping to the right, as in Egypt)
    const jw = ROAD_P.solar.reduce((b, p, i, a) => (p.dot(ROAD_P.ring[0]) > a[b].dot(ROAD_P.ring[0]) ? i : b), 0);
    const dam = Array.from({ length: 47 }, (_, i) => LY.pos(LY.DAM_S, -(DAM_LEN / 2 + RAMP) + (DAM_LEN + 2 * RAMP) * i / 46));
    const loop = [...ROAD_P.link.slice().reverse(), ...dam.slice(1, -1), ...ROAD_P.solar.slice(0, jw + 1), ...ROAD_P.ring.slice(1)];
    const S = [0];
    for (let i = 1; i < loop.length; i++) S.push(S[i - 1] + ang(loop[i - 1], loop[i]) * R);
    const LEN = S.at(-1);
    const along = (u, out) => {
      u = ((u % LEN) + LEN) % LEN;
      let lo = 0, hi = S.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= u) lo = m; else hi = m; }
      const k = (u - S[lo]) / Math.max(1e-6, S[hi] - S[lo]);
      return out.copy(loop[lo]).lerp(loop[hi], k).normalize();
    };
    const _c = new V3(), _n = new V3();
    [['#f4f2ea', 1, 0], ['#3f6fa8', 1, 0.5], ['#d9a441', -1, 0.2]].forEach(([colour, way, off]) => {
      const c = bake(car(colour)); c.scale.setScalar(0.82); scene.add(c);
      cullables.push({ obj: c, dir: LY.LAKE, g: Math.acos(R / (R + 2)) + 17 * U, near: 0 });
      anims.push(t => {
        const u = (t * 1.5 + off * LEN) * way;
        along(u, _c); along(u + way * 0.6, _n);
        const f = tangentToward(_c, _n), p = spot(_c, f, -0.42, 0).dir;
        orient(c, p, f, Math.max(heightAt(p), ROAD_LIFT) + 0.005);
      });
    });
  }

  // ----- Abu Simbel on the shore of Lake Nasser -----
  {
    const d = LY.ABU, g = cluster(d, 6, 8);
    add(g, AN.abuSimbel(), d, facingTo(d, LY.LAKE));
    bake(g);
    landmark('abusimbel', [d], 5.6, 6.6);
  }

  // ----- the Western Desert: the White Desert, Siwa, Bahariya -----
  {
    const g = cluster(LY.WHITE, 3, 10);
    for (let i = 0; i < 22; i++) {
      const a = i * 2.39996, rr = 1.6 + Math.sqrt(i) * 1.5, d = spot(LY.WHITE, north(LY.WHITE), Math.cos(a) * rr, Math.sin(a) * rr).dir;
      if (blocked(d, 0.6)) continue;
      add(g, AN.whiteRock(i), d, tangentToward(d, randDir(rnd)));
    }
    const td = LY.at(LY.WHITE, -6.2, 4.2);
    add(g, PR.tent(), td, facingTo(td, LY.WHITE));
    const cd = spot(td, facingTo(td, LY.WHITE), 2.4, 1.2).dir;
    add(g, PR.camel(1), cd, facingTo(cd, LY.WHITE));
    bake(g);
    landmark('white', [LY.WHITE], 6, 3.6);
    const s = cluster(LY.SIWA, 4, 9);
    add(s, AN.shali(), LY.SIWA, north(LY.SIWA));
    // Cleopatra's Spring: a round stone pool
    const sp = new THREE.Group();
    P(sp, new THREE.TorusGeometry(SPRING.r * R + 0.12, 0.14, 6, 24).rotateX(Math.PI / 2), '#d8c29a', 0, 0.08, 0);
    add(s, sp, SPRING.dir, north(SPRING.dir));
    bake(s);
    landmark('siwa', [LY.SIWA], 3.4, 4.6);
  }

  // ----- the Red Sea reef and beach, the Suez Canal lookout -----
  {
    const g = cluster(LY.REEF, 2, 7);
    const rf = north(LY.REEF);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996, rr = 0.6 + Math.sqrt(i) * 0.75, d = spot(LY.REEF, rf, Math.cos(a) * rr, Math.sin(a) * rr).dir;
      if (waterAt(d) !== 'red') continue;
      add(g, PR.coral(i), d, tangentToward(d, randDir(rnd)), -0.12);
    }
    const dh = live(PR.dhow()), dd = spot(LY.REEF, rf, 0, -3.2).dir;
    add(g, dh, dd, rf, 0.02);
    anims.push(t => { dh.position.copy(dd).multiplyScalar(R + 0.02 + Math.sin(t * 1.6) * 0.03); });
    for (let i = 0; i < 6; i++) {
      const d = spot(LY.RESORT, rf, (i - 2.5) * 1.9, (i % 2) * 0.9).dir;
      if (waterAt(d) || blocked(d, 0.5)) continue;
      add(g, PR.umbrella(i), d, facingTo(d, LY.REEF));
    }
    bake(g);
    landmark('reef', [LY.REEF], 3.0, 2.6);
    const sz = cluster(LY.SUEZ_VIEW, 2, 3);
    const lk = new THREE.Group();
    P(lk, box(2.2, 0.16, 1.6), '#cdb08a', 0, 0.08, 0);
    for (const x of [-1, 1]) P(lk, box(0.06, 0.6, 1.6), '#5a6a72', x * 1.05, 0.45, 0);
    P(lk, box(2.2, 0.06, 0.06), '#5a6a72', 0, 0.74, 0.8);
    P(lk, cyl(0.03, 0.03, 2.4, 6), '#5a6a72', -0.9, 1.2, -0.6);
    P(lk, box(0.7, 0.42, 0.02), '#d9473c', -0.55, 2.15, -0.6);
    add(sz, lk, LY.SUEZ_VIEW, facingTo(LY.SUEZ_VIEW, SUEZ_P[Math.round(SUEZ_P.length / 4)]));
    bake(sz);
    landmark('suez', [LY.SUEZ_VIEW], 1.6, 3.0);
  }

  // ----- towns: Cairo's blocks and mosques, Alexandria, Luxor, Aswan -----
  const EXTRA_CLEAR = d => CLEAR.some(z => inC(d, z));
  function town(c, r, step, build, { mosques = 0, lamp = 0 } = {}) {
    const g = cluster(c, 5, r + 2), f = north(c);
    let k = 0, m = 0;
    for (let x = -r; x <= r; x += step) for (let z = -r; z <= r; z += step) {
      if (x * x + z * z > r * r) continue;
      const jx = (rnd() - 0.5) * 0.4, jz = (rnd() - 0.5) * 0.4, d = spot(c, f, x + jx, z + jz).dir;
      if (waterAt(d) || blocked(d, 1.4) || EXTRA_CLEAR(d) || ['bank', 'beach', 'prom', 'path', 'pad', 'plaza'].includes(ground(d))) continue;
      const yaw = Math.floor(rnd() * 4) * Math.PI / 2;
      const obj = m < mosques && k % 5 === 2 ? (m++, TW.mosque(m)) : build(k);
      add(g, obj, d, f.clone().applyAxisAngle(d, yaw));
      k++;
      if (lamp && k % lamp === 0) { const ld = spot(d, f, step / 2, 0).dir; if (!blocked(ld, 0.4) && !waterAt(ld)) add(g, TW.lampEg(), ld, f); }
    }
    bake(g);
    return g;
  }
  town(LY.CAIRO, 6.6, 3.2, k => TW.cairoBlock(k), { mosques: 3, lamp: 4 });
  town(LY.ALEX, 5.2, 3.1, k => TW.cairoBlock(k + 2), { mosques: 1, lamp: 4 });
  town(LY.LUXOR, 3.2, 2.9, k => TW.cairoBlock(k + 4));
  town(LY.ASWAN, 3.4, 2.9, k => TW.cairoBlock(k + 1), { mosques: 1 });

  // ----- the corniche: lamps along Alexandria's seafront, fishing boats in the bay -----
  {
    const g = cluster(LY.coast(11, 2), 3, 14);
    for (let w = -0.6, last = null; w < 22.4; w += 0.2) {
      const d = LY.coast(w, 0.35), sea = tangentToward(d, LY.coast(w, -6));
      if (last && ang(last, d) < 3.6 * U) continue;
      if (inC(d, QB_CLEAR) || waterAt(d) || blocked(d, 0.5)) continue;
      add(g, TW.lampEg(), d, sea);
      last = d;
    }
    bake(g);
    for (const [w, k] of [[1.6, 0], [4.2, 1], [7.4, 2], [19.5, 0]]) {
      const d = LY.coast(w, -1.5), b = live(PR.fishBoat(k)), f = tangentToward(d, LY.coast(w, -10)).applyAxisAngle(d, k);
      add(scene, b, d, f, 0.02);
      anims.push(t => { b.position.copy(d).multiplyScalar(R + 0.03 + Math.sin(t * 1.8 + w) * 0.035); });
    }
    // umbrellas on the beaches further west
    const bg = cluster(LY.coast((LY.BEACH_W[0] + LY.BEACH_W[1]) / 2, 1), 2, 9);
    for (let w = LY.BEACH_W[0]; w < LY.BEACH_W[1]; w += 1.3) {
      const d = LY.coast(w, 0.8);
      if (!waterAt(d) && !blocked(d, 0.5)) add(bg, PR.umbrella(Math.round(w * 3)), d, tangentToward(d, LY.coast(w, -6)));
    }
    bake(bg);
  }

  // ----- villages along the Nile: mud-brick houses, dovecotes, shadoofs at the water -----
  {
    const g = new THREE.Group(); scene.add(g);
    // [s, side (1: west), and for the delta the branch it stands beside]
    const VIL = [[16, -1], [26, 1], [33, -1], [36.5, 1], [50, -1], [63, 1], [69, -1], [77, 1], [79, -1], [-27, 1, LY.ROSETTA], [-33, -1, LY.DAMIETTA]];
    VIL.forEach(([s, side, br], vi) => {
      const vg = new THREE.Group(); g.add(vg);
      const c = br ? LY.sw(s, branchW(br, s) + side * 2.2) : LY.pos(s, side * (farmW(s) + 1.3));
      const f = north(c);
      for (let k = 0; k < 4; k++) {
        const d = spot(c, f, (k % 2) * 2.7 * side, Math.floor(k / 2) * 2.7 - 1.35).dir;
        if (waterAt(d) || blocked(d, 1.0)) continue;
        add(vg, TW.mudHouse(vi + k), d, f.clone().applyAxisAngle(d, Math.floor(rnd() * 4) * Math.PI / 2));
      }
      EXTRA.push(['fig', spot(c, f, -1.6 * side, 2.2).dir, 1], ['palm', spot(c, f, 3.3 * side, -2.6).dir, 1]);
      if (!br) {
        const w = LY.pos(s + 0.6, side * (LY.NILE_W + 0.35));
        if (!blocked(w, 0.6)) add(vg, vi % 3 === 1 ? PR.waterWheel() : PR.shadoof(), w, facingTo(w, LY.pos(s + 0.6, 0)));
      }
      const lg = spot(c, f, 1.2 * side, -3).dir;
      if (vi % 2 === 0 && !waterAt(lg) && !blocked(lg, 0.7)) add(vg, PR.palmLog(), lg, f);
      cullable(vg, c, 3, 4);
    });
    bake(g);
  }

  // ----- landmarks' and towns' trees, Siwa's and Bahariya's palm groves -----
  const groves = [[LY.SIWA, 6.6, 70], [LY.BAHARIYA, 4.0, 28], [LY.RESORT, 3.4, 8], [LY.NUBIAN, 4.6, 10], [LY.coast(24, 4.5), 4.5, 10], ...SMALL.map(o => [o.z.dir, o.z.r * R * 0.92, Math.round(o.z.r * R * 5)])];

  // ----- felucca docks, each with a boat tied up -----
  const atlas = labelAtlas(DOCKS.map(s => ({ text: LL(`${s.name}码头`, `${s.name} Dock`), aspect: 2.6, bg: '#f7efdc', fg: '#7a4a1e', border: '#c8742c', size: 40 })));
  DOCKS.forEach((s, i) => {
    const g = cluster(s.dir, 3, 4);
    add(g, PR.dock(atlas.mesh(i, 1.0, 0.38)), s.dir, s.facing);
    const bd = s.moor, b = live(PR.felucca(i % 2 ? '#f6f2e6' : '#fbe7c6', ['#3f6fa8', '#c8742c', '#2a8c84', '#b8403a'][i % 4]));
    add(g, b, bd, s.facing, 0.03);
    anims.push(t => { b.position.copy(bd).multiplyScalar(R + 0.03 + Math.sin(t * 1.7 + i) * 0.03); });
    const ld = spot(s.dir, s.toWater, 1.6, -1.2).dir;
    if (!blocked(ld, 0.4) && !waterAt(ld)) add(g, TW.lampEg(), ld, s.toWater);
    bake(g);
    CLEAR.push(circle(s.dir, 2.6), circle(s.arrive, 2.4));
  });

  // ----- people and animals: the camel guide's camels, the Sinai tent -----
  {
    const g = cluster(LY.NPC_AT.camel, 2, 4);
    for (const [x, z, k] of [[1.3, 1.2, 1], [2.4, -0.6, 0]]) { const d = spot(LY.NPC_AT.camel, north(LY.NPC_AT.camel), x, z).dir; add(g, PR.camel(k), d, tangentToward(d, LY.GIZA)); }
    bake(g);
    const sg = cluster(LY.SINAI, 4, 4), td = LY.at(LY.SINAI, 4.5, 5.5);
    add(sg, PR.tent(), td, facingTo(td, LY.SINAI), relief(td));
    const cd = spot(td, facingTo(td, LY.SINAI), -2.2, 0.8).dir;
    add(sg, PR.camel(0), cd, facingTo(cd, td), relief(cd));
    bake(sg);
    for (const n of NPCS) CLEAR.push(circle(polar(n.at[0], n.at[1]), 1.8));
  }

  // ----- moving things: feluccas and a cruise boat on the Nile, a ship in the canal, balloons over Luxor, camel caravans -----
  // a boat sailing to and fro between s0 and s1, `lane` units west of the river's middle
  const boatOn = (obj, s0, s1, lane, phase, lift = 0.04) => {
    bake(obj); scene.add(obj);
    if (obj.userData.anim) anims.push(obj.userData.anim);
    const speed = 0.26 / (s1 - s0);
    anims.push(t => {
      const u = Math.sin(t * speed + phase) * 0.5 + 0.5, s = s0 + (s1 - s0) * u, up = Math.cos(t * speed + phase) > 0;
      const d = LY.pos(s, lane), ahead = LY.pos(s + (up ? 0.3 : -0.3), lane);
      orient(obj, d, tangentToward(d, ahead), lift + Math.sin(t * 2 + phase) * 0.03);
    });
  };
  // kept clear of the bridges and of the feluccas moored at the docks on their side of the river
  [[-3, 40, 1.35, 0], [6, 54, -1.35, 2], [60, 99.4, 1.35, 4]].forEach(([a, b, lane, ph], i) => boatOn(live(PR.felucca(i % 2 ? '#fbe7c6' : '#f6f2e6', ['#2a8c84', '#b8403a', '#3f6fa8'][i])), a, b, lane, ph));
  boatOn(live(PR.cruiser()), 60, 90, -1.45, 1.3, 0.02);
  {
    const ship = bake(live(PR.ship())); ship.scale.setScalar(0.6); scene.add(ship);
    if (ship.userData.anim) anims.push(ship.userData.anim);
    // it sails the whole canal, from the open sea off Port Said out into the wide Red Sea, eases to a stop there, is
    // turned round, and sails back. Through Lake Timsah it keeps to the east side, clear of the Suez dock's boats
    const path = resample([LY.sw(-38.5, -34.4), ...SEA_P.map((p, i) => (SEA_B[i] ? seaSide(i, 1.15 * SEA_B[i]) : p)).filter(p => sOf(p) < 47)], 0.5);
    const S = [0];
    for (let i = 1; i < path.length; i++) S.push(S[i - 1] + ang(path[i - 1], path[i]) * R);
    const LEN = S.at(-1), RUN = LEN / 0.55, TURN = 12, CYC = 2 * (RUN + TURN);
    const at = (u, out) => {
      let lo = 0, hi = S.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= u) lo = m; else hi = m; }
      return out.copy(path[lo]).lerp(path[hi], (u - S[lo]) / Math.max(1e-6, S[hi] - S[lo])).normalize();
    };
    const _d = new V3(), _a = new V3(), _b = new V3();
    anims.push(t => {
      let k = (t + 60) % CYC;
      const back = k >= RUN + TURN;
      if (back) k -= RUN + TURN;
      // gathering speed out of the turn and slowing into the next, the same average speed all the way
      const x = Math.min(1, k / RUN), u0 = LEN * (x - Math.sin(2 * Math.PI * x) / (2 * Math.PI)), u = back ? LEN - u0 : u0;
      at(Math.min(LEN, u), _d);
      at(Math.max(0, Math.min(LEN, u - 0.3)), _a); at(Math.min(LEN, Math.max(0, u + 0.3)), _b);
      const f = tangentToward(_a, _b);
      if (back) f.negate();
      if (k > RUN) f.applyAxisAngle(_d, Math.PI * smooth(0, 1, (k - RUN) / TURN));
      orient(ship, _d, f, 0.02);
    });
  }
  {
    const bal = [0, 1, 2, 3].map(k => { const b = bake(live(PR.balloon(k))); scene.add(b); if (b.userData.anim) anims.push(b.userData.anim); return b; });
    const bf = north(LY.BALLOONS);
    anims.push(t => bal.forEach((b, k) => {
      const a = t * 0.025 + k * 1.57, rr = 2.2 + k * 1.1, d = spot(LY.BALLOONS, bf, Math.cos(a) * rr, Math.sin(a) * rr).dir;
      orient(b, d, bf, 5.5 + k * 1.3 + Math.sin(t * 0.3 + k * 2) * 0.8);
    }));
  }
  // camel caravans plodding to and fro along their desert tracks
  CARAVANS.forEach(({ way, n }, ci) => {
    const S = [0]; for (let i = 1; i < way.length; i++) S.push(S[i - 1] + ang(way[i - 1], way[i]) * R);
    const len = S.at(-1), at = s => { let i = 1; while (i < way.length - 1 && S[i] < s) i++; const k = (s - S[i - 1]) / (S[i] - S[i - 1]); return [way[i - 1].clone().lerp(way[i], k).normalize(), way[i]]; };
    const train = Array.from({ length: n }, (_, k) => { const c = bake(live(PR.camel(k === 0 ? 1 : k % 2))); scene.add(c); return c; });
    const gap = 2.3, T = len * 2 / 0.55, off = ci * 37;
    anims.push(t => {
      const u = ((t + off) % T) / T, back = u > 0.5, s0 = (back ? 2 - u * 2 : u * 2) * len;
      train.forEach((c, k) => {
        const s = Math.max(0, Math.min(len, s0 + (back ? gap : -gap) * k)), [d, nx] = at(s);
        const f = tangentToward(d, nx); if (back) f.negate();
        orient(c, d, f, relief(d));
        if (c.userData.walk) c.userData.walk(t + k * 0.4);
      });
    });
    const mid = way[way.length >> 1], reach = Math.max(...way.map(p => ang(p, mid))) * R;
    for (const c of train) cullables.push({ obj: c, dir: mid, g: Math.acos(R / (R + 3)) + (reach + 1) * U, near: 0 });
  });
  {
    // a donkey cart trotting up and down the farm track on Luxor's west bank
    const a = LY.pos(86, 3.3), b = LY.pos(93.4, 3.3), len = ang(a, b) * R;
    const cart = bake(live(PR.donkeyCart())); scene.add(cart);
    anims.push(t => {
      const T = len * 2 / 0.7, u = (t % T) / T, back = u > 0.5, k = back ? 2 - u * 2 : u * 2;
      const d = a.clone().lerp(b, k).normalize(), f = tangentToward(d, back ? a : b);
      orient(cart, d, f, 0);
      if (cart.userData.walk) cart.userData.walk(t);
    });
    cullables.push({ obj: cart, dir: LY.MEMNON, g: Math.acos(R / (R + 3)) + 10 * U, near: 0 });
  }
  // the river taxi the explorer rides from dock to dock (main.js moves it)
  const rideBoat = bake(live(PR.rideBoat()));
  rideBoat.visible = false;
  scene.add(rideBoat);

  // ----- trees, palms and rocks (instanced) -----
  const EXTRA_T = [];
  for (const [kind, d, s, lift] of EXTRA) EXTRA_T.push([kind, d, s, lift || 0]);
  const buckets = {}, dm = new THREE.Object3D(), placed = [];
  const SECTORS = Array.from({ length: 16 }, (_, i) => { const y = 1 - (i + 0.5) / 16 * 2, r = Math.sqrt(1 - y * y), p = i * 2.399963; return new V3(r * Math.cos(p), y, r * Math.sin(p)); });
  const _sp = new V3();
  const sectorOf = p => { let b = 0, bd = -2; const l = p.length(); SECTORS.forEach((c, i) => { const d = c.dot(p) / l; if (d > bd) { bd = d; b = i; } }); return b; };
  function plant(kind, d, s, lift = 0, color = null, solid = true) {
    s *= TREE_K;
    orient(dm, d, tangentToward(d, randDir(rnd)), lift + relief(d) - 0.02);
    dm.scale.setScalar(s); dm.updateMatrix();
    for (const p of treeParts(kind, rnd, color)) (buckets[p.geo] ||= []).push(new THREE.Matrix4().multiplyMatrices(dm.matrix, p.m), p.color);
    placed.push(d);
    if (solid) block(d, TREE_R[kind] * s);
  }
  const spaced = (d, a) => !placed.some(p => p.dot(d) > Math.cos(a));
  const free = (d, m) => !waterAt(d) && !blocked(d, m) && !EXTRA_CLEAR(d) && !onRoad(d, 1.7);
  for (const [kind, d, s, lift] of EXTRA_T) if (free(d, 0.3)) plant(kind, d, s, lift);
  // groves round the oases and villages
  for (const [c, r, n] of groves) {
    for (let tries = 0, got = 0; tries < n * 8 && got < n; tries++) {
      const d = spot(c, north(c), (rnd() * 2 - 1) * r, (rnd() * 2 - 1) * r).dir;
      if (ang(d, c) > r * U || !free(d, 0.35) || !spaced(d, 1.25 * U)) continue;
      const k = ground(d);
      if (k === 'pad' || k === 'plaza' || k === 'path' || k === 'town' || k === 'lot') continue;
      plant('palm', d, 0.85 + rnd() * 0.35); got++;
    }
  }
  // palms along the Nile's banks and its delta branches, among the fields
  for (let tries = 0, cap = placed.length + Math.round(440 * AREA); tries < 6500 * AREA && placed.length < cap; tries++) {
    const s = LY.APEX_S - 16 + rnd() * (LY.DAM_S - LY.APEX_S + 15);
    const d = s > LY.APEX_S ? LY.pos(s, (rnd() < 0.5 ? -1 : 1) * (LY.NILE_W + 0.6 + rnd() * rnd() * 6.5)) : LY.sw(s, -31 + rnd() * 30);
    const k = ground(d);
    if ((k !== 'farm' && k !== 'bank') || !free(d, 0.35) || !spaced(d, 1.5 * U)) continue;
    // Philae's basin is kept open: only a few palms on its banks
    if (Math.abs(s - LY.PHILAE_S) < LY.PHILAE_AS + 1 && rnd() < 0.75) continue;
    if (k === 'farm' && s > LY.APEX_S && rnd() < 0.35) continue;
    plant(rnd() < 0.88 ? 'palm' : 'fig', d, 0.8 + rnd() * 0.4);
  }
  // the desert: scattered acacias, scrub and rocks; rocks on the hills and mountains
  for (let tries = 0, n = 0; tries < 6000 * AREA && n < Math.round(260 * AREA); tries++) {
    const d = randDir(rnd), k = ground(d);
    if (!['sand', 'rock', 'plateau', 'dune', 'chalk'].includes(k) || !free(d, 0.4) || !spaced(d, 2.2 * U) || ROUTE_LINES.some(L => lineK(L, d) < 1)) continue;
    const r = rnd(), granite = d.dot(LY.SINAI) > COS_SINAI;
    if (k === 'rock') plant('rock', d, 1.1 + rnd() * 0.9, 0, granite ? '#9b5e45' : '#a98258');
    else if (k === 'dune') { if (r < 0.15) plant('bush', d, 0.7); else continue; }
    else if (k === 'chalk') plant('rock', d, 0.6 + rnd() * 0.5, 0, '#efe8da');
    else if (k === 'plateau') plant('rock', d, 0.6 + rnd() * 0.6, 0, '#c9a878');
    else plant(r < 0.12 ? 'acacia' : r < 0.42 ? 'bush' : 'rock', d, 0.7 + rnd() * 0.5, 0, '#c4a173');
    n++;
  }
  const blobMat = new THREE.MeshBasicMaterial({ color: '#3a2a14', map: blobTexture(), transparent: true, opacity: 0.26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -0.3, polygonOffsetUnits: -0.3 });
  for (const [k, list] of Object.entries(buckets)) {
    const n = list.length / 2, g = TG[k];
    let m = blobMat;
    if (k !== 'blob') {
      const look = TLOOK[k.replace(/\d$/, '')] || {};
      g.computeBoundingBox();
      const bb = g.boundingBox;
      m = natureMaterial(time, detailTex, R, { lo: look.lo ?? 1, hi: look.hi ?? 1, leaf: look.leaf || 0, amp: look.amp ?? 0.007, y0: bb.min.y, span: Math.max(0.01, bb.max.y - bb.min.y), side: look.double ? THREE.DoubleSide : THREE.FrontSide });
    }
    const parts = SECTORS.map(() => []);
    for (let i = 0; i < n; i++) parts[sectorOf(_sp.setFromMatrixPosition(list[i * 2]))].push(i);
    parts.forEach((ids, si) => {
      if (!ids.length) return;
      const im = new THREE.InstancedMesh(g, m, ids.length);
      let far = 0;
      ids.forEach((i, j) => {
        im.setMatrixAt(j, list[i * 2]);
        if (k !== 'blob') im.setColorAt(j, col.set(list[i * 2 + 1]));
        far = Math.max(far, ang(_sp.setFromMatrixPosition(list[i * 2]).normalize(), SECTORS[si]));
      });
      im.castShadow = k !== 'blob'; im.receiveShadow = k !== 'blob';
      im.computeBoundingSphere(); im.boundingSphere.radius += 1.5;
      scene.add(im);
      cullable(im, SECTORS[si], 4.5, far * R + 1.5);
    });
  }

  // crops in the fields, grass in the oases, reeds on the banks; split into chunks so the far side is skipped
  {
    const NT = Math.round((LITE ? 5600 : 12500) * AREA), NC = Math.round(42 * AREA), trnd = rng(4242);
    const chunks = Array.from({ length: NC }, (_, i) => { const y = 1 - (i + 0.5) / NC * 2, r = Math.sqrt(1 - y * y), p = i * 2.399963; return { dir: new V3(r * Math.cos(p), y, r * Math.sin(p)), list: [], cols: [], far: 0 }; });
    for (let tries = 0, n = 0; tries < NT * 5 && n < NT; tries++) {
      const s = LY.APEX_S - 16 + trnd() * (LY.DAM_S - LY.APEX_S + 15);
      let d;
      const r0 = trnd();
      if (r0 < 0.12) d = spot(OASES[0].dir, north(OASES[0].dir), (trnd() * 2 - 1) * 7, (trnd() * 2 - 1) * 7).dir;
      else if (r0 < 0.17) { const o = SMALL[Math.floor(trnd() * SMALL.length)].z, rr = o.r * R; d = spot(o.dir, north(o.dir), (trnd() * 2 - 1) * rr, (trnd() * 2 - 1) * rr).dir; }
      else if (s > LY.APEX_S) d = LY.pos(s, (trnd() * 2 - 1) * 9.2);
      else d = LY.sw(s, -31 + trnd() * 30);
      const k = ground(d);
      if (k !== 'farm' && k !== 'oasis' && k !== 'bank') continue;
      if (blocked(d, 0.1)) continue;
      orient(dm, d, tangentToward(d, randDir(trnd)), -0.02);
      dm.scale.setScalar((0.8 + trnd() * 0.7) * (k === 'bank' ? 1.5 : 1)); dm.updateMatrix();
      let best = chunks[0], bd = -2;
      for (const c of chunks) { const dd = c.dir.dot(d); if (dd > bd) { bd = dd; best = c; } }
      best.list.push(dm.matrix.clone());
      terrainColor(d, col).multiplyScalar(0.96 + trnd() * 0.14);
      if (k === 'bank') col.set('#5f8a3a');
      best.cols.push(col.clone());
      best.far = Math.max(best.far, Math.acos(Math.min(1, bd)));
      n++;
    }
    const tGeo = tuftGeo(), tMat = natureMaterial(time, detailTex, R, { lo: 0.62, hi: 1.45, y0: 0, span: 0.5, amp: 0.16, pow: 1, side: THREE.DoubleSide, roughness: 1 });
    for (const c of chunks) {
      if (!c.list.length) continue;
      const im = new THREE.InstancedMesh(tGeo, tMat, c.list.length);
      c.list.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, c.cols[i]); });
      im.receiveShadow = true;
      im.computeBoundingSphere(); im.boundingSphere.radius += 0.6;
      scene.add(im);
      cullable(im, c.dir, 0.6, c.far * R + 0.5, 0.8);
    }
  }

  // ----- collectible stars: most near the river and the towns, some out in the desert -----
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.16 : 0.38, an = i / 10 * Math.PI * 2 + Math.PI / 2;
    i ? starShape.lineTo(Math.cos(an) * r, Math.sin(an) * r) : starShape.moveTo(Math.cos(an) * r, Math.sin(an) * r);
  }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
  starGeo.center();
  const starMat = soft({ color: '#f5c542', emissive: '#8a5a00', emissiveIntensity: 0.45, roughness: 0.45, metalness: 0.25 });
  const stars = [];
  for (let tries = 0; tries < 6000 * AREA && stars.length < Math.round(40 * AREA); tries++) {
    const d = randDir(rnd);
    if (Math.abs(westOf(d)) > 28 && rnd() > 0.3) continue;
    if (ang(d, LY.PLAZA_C) < (LY.PLAZA_R + 1.5) * U || waterAt(d) || blocked(d, 0.8) || stars.some(s => s.dir.dot(d) > Math.cos(5.4 * U))) continue;
    const g = new THREE.Group();
    const inner = new THREE.Mesh(starGeo, starMat);
    inner.castShadow = true; inner.position.y = 1.0;
    g.add(inner);
    orient(g, d, tangentToward(d, randDir(rnd)), heightAt(d));
    scene.add(g);
    stars.push({ dir: d, g, inner, alive: true, respawn: 0, k: stars.length * 1.7 });
  }

  // ----- a few thin clouds: Egypt's sky is mostly clear -----
  const cloudLayer = new THREE.Group();
  const cloudMat = mat('#f6f4ee', { emissive: '#e6e2d8', emissiveIntensity: 0.45, transparent: true, opacity: 0.6, depthWrite: false });
  cloudMat.userData.nightDim = true;
  const cloudGeo = new THREE.IcosahedronGeometry(1.3, 2);
  for (let i = 0; i < Math.round(6 * AREA); i++) {
    const cl = new THREE.Group(), n = 3 + Math.floor(rnd() * 3);
    for (let j = 0; j < n; j++) {
      const s = new THREE.Mesh(cloudGeo, cloudMat);
      s.position.set((j - n / 2) * 1.5 + rnd() * 0.5, rnd() * 0.3, rnd() * 0.8);
      const k = 0.7 + rnd() * 0.6;
      s.scale.set(k * 1.3, k * 0.45, k);
      cl.add(s);
    }
    const d = randDir(rnd);
    orient(cl, d, tangentToward(d, randDir(rnd)), 25 + rnd() * 6);
    cloudLayer.add(cl);
  }
  bake(cloudLayer);
  cloudLayer.traverse(o => { o.castShadow = false; });
  scene.add(cloudLayer);

  // walk-to marker
  const marker = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 8, 28), glowMat('#e8b931', 0.6));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.08;
  marker.add(ring); marker.visible = false;
  scene.add(marker);

  // names for the "you are here" chip
  WHERE_SPOTS.length = 0;
  // a dock's name wins over a big landmark next to it
  for (const s of DOCKS) WHERE_SPOTS.push({ dir: s.dir, c: Math.cos(2.6 * U), name: LL(`${s.name}码头`, `${s.name} Dock`) });
  for (const l of landmarks) for (const d of l.spots) WHERE_SPOTS.push({ dir: d, c: Math.cos(l.r + 2.5 * U), name: l.name });

  function update(t, dt, pp) {
    for (const f of anims) f(t, dt, pp);
    for (const s of stars) {
      if (!s.alive && t > s.respawn) { s.alive = true; s.g.visible = true; }
      if (s.alive) { s.inner.rotation.y += dt * 2.2; s.inner.position.y = 1.0 + Math.sin(t * 2.4 + s.k) * 0.12; }
    }
    cloudLayer.rotation.y += dt * 0.008;
    lanterns.forEach((l, i) => {
      if (l.lit) { l.glow.material.opacity = 0.65 + Math.sin(t * 2 + i) * 0.25; l.m.emissiveIntensity = 0.8 + Math.sin(t * 2 + i) * 0.2; }
    });
    if (marker.visible) ring.scale.setScalar(1 + Math.sin(t * 6) * 0.12);
  }
  const _cd = new V3();
  function cull(camPos) {
    const dc = camPos.length(), beta = Math.acos(Math.min(1, R / dc));
    _cd.copy(camPos).divideScalar(dc);
    for (const k of cullables) k.obj.visible = k.dir.dot(_cd) > Math.cos(Math.min(Math.PI, (k.near ? Math.min(beta, k.near) : beta) + k.g));
  }
  function setLanterns(isLit) {
    lanterns.forEach(l => {
      l.lit = isLit(l.job.id);
      l.glow.visible = l.lit;
      l.m.emissive = l.m.emissive || new THREE.Color();
      l.m.emissive.set(l.lit ? l.job.color : '#000000');
      l.m.emissiveIntensity = l.lit ? 0.8 : 0;
      l.m.color.copy(l.lit ? new THREE.Color('#ffe08a') : l.base);
    });
  }

  return {
    lamps, planet, sites, obstacles, pickables, stars, marker, update, cull, setLanterns, treeMats: [], grove: LY.PLAZA_C, landmarks, blockers,
    busStops: DOCKS, treeTop: OB_H + 0.3, boatRoute, rideBoat,
    look: { sky: ['#4f8fc9', '#8fbfe3', '#d4e3e6', '#efe3c8'], fog: '#e3d8c0', ground: '#a08660' },
    show: { spot: LY.SHOW.spot, mid: LY.SHOW.mid, barges: LY.SHOW.pads, sign: LL('烟花台', 'Fireworks Stand') },
  };
}
