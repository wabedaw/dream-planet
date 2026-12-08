// The Singapore planet: layout, ground, landmarks, roads and buses, decor and collectibles.
import * as THREE from './three.js';
import { LL } from './i18n.js';
import { mat, mesh, flat, soft } from './toon.js';
import { JOBS, LANDMARKS, NPCS } from './data.js';
import {
  P, box, cyl, sph, live, glowMat, canvasTex, bake, airliner, airport, hospital, hawker, astar, newater, raffles,
  supertree, supertreeGarden, bench, lamp, mbs, merlion, esplanade, flyer, jewel, hill, hillHeight, pagoda, treetop, macaque,
  busStop, bus, bumboat, officeTower, footbridge,
} from './builds.js';
import {
  labelAtlas, signPost, hdbBlock, fitnessCorner, playground, condoTower, poolDeck, clubhouse, guardhouse, fence,
  terraceHouse, semiDetached, bungalow, ngeeAnnCity, mall, shophouse, lanternString, stall, toothTemple,
  streetLight, crossingSignal, litterBin, hydrant, linkway, roadSign, traffic, riverBridge,
} from './districts.js';
import { otterFamily } from './otters.js';
import { noise3, smooth, detailTexture, groundMaterial, waterMaterial, natureMaterial, lumpy, palmTrunk, PALM_TOP, frondGeo, tuftGeo, blobTexture } from './nature.js';

export const R = 33;
const U = 1 / R;
// how much more ground there is than on the first, smaller planet (R 25.5): decor counts grow with it
const AREA = (R / 25.5) ** 2;
const V3 = THREE.Vector3;
const DEG = Math.PI / 180;
export const NORTH = new V3(0, 1, 0);
const SOUTH = new V3(0, -1, 0);
export const polar = (th, ph) => new V3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
const fromSouth = (D, az) => polar(Math.PI - D * U, az * DEG);
export const BUILD_THETA = 1.0, RING = 0.74, SOUTH_SPOKE = 210 * DEG, ROAD_TH = 1.36;
export const PLAZA = 5.5 * U;
// the ring road: two lanes each way (ROAD_W either side of its centre line), then a pavement WALK_W wide on each side
const PAD = 3.9 * U, PATH_W = 0.76 * U, ROAD_W = 1.25 * U, WALK_W = 0.9 * U;
// Changi at the north pole: Jewel in the middle of the plaza, the terminal (aviation centre) beside it on the
// ph = 0 side, and the runway beyond the terminal as a straight strip across that meridian
const TERM_X = 10.4, RUN_X = 16.2, RUN_HALF = 7.2, RUN_W = 1.2 * U;
const RUN_C = polar(RUN_X * U, 0), RUN_F = new V3(0, 0, 1), RUN_S = new V3().crossVectors(RUN_C, RUN_F).normalize();
export const START = polar(7.4 * U, Math.PI);
// the ring path swings out round the far side of the runway, well clear of it, and back onto its circle before the
// spokes on either side
const RING_OUT = Math.max(RING, 22.2 * U), RING_A0 = 34 * DEG, RING_A1 = 52 * DEG;
const ringTh = ph => {
  const a = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph)));
  if (a >= RING_A1) return RING;
  if (a <= RING_A0) return RING_OUT;
  const k = (RING_A1 - a) / (RING_A1 - RING_A0);
  return RING + (RING_OUT - RING) * k * k * (3 - 2 * k);
};
// distance across the ring path (its slope through the bend counted, so the paving and the planting line up)
const ringDist = (th, ph) => {
  const r = ringTh(ph), dr = (ringTh(ph + 0.01) - ringTh(ph - 0.01)) / (0.02 * Math.sin(th));
  return Math.abs(th - r) / Math.sqrt(1 + dr * dr);
};
const clamp1 = x => Math.max(-1, Math.min(1, x));
const ang = (a, b) => Math.acos(clamp1(a.dot(b)));
const azOf = d => Math.atan2(d.z, d.x);
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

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
function spot(c, f, x, z) {
  const side = new V3().crossVectors(c, f).normalize();
  const t = side.multiplyScalar(x).addScaledVector(f, z);
  const l = t.length();
  if (l < 1e-9) return { dir: c.clone(), facing: f.clone() };
  const rho = l * U;
  const dir = c.clone().multiplyScalar(Math.cos(rho)).addScaledVector(t.divideScalar(l), Math.sin(rho)).normalize();
  return { dir, facing: f.clone().addScaledVector(dir, -f.dot(dir)).normalize() };
}

// the Wonder Door: on the grass right of the path, a little ahead of where every explorer starts, turned to greet them
export const WONDER = (() => {
  const f = tangentToward(START, NORTH), dir = spot(START, f, -2.8, 1.6).dir;
  return { dir, facing: tangentToward(dir, spot(START, f, 0, -4).dir) };
})();

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const randDir = rnd => { const z = rnd() * 2 - 1, p = rnd() * Math.PI * 2, s = Math.sqrt(1 - z * z); return new V3(s * Math.cos(p), z, s * Math.sin(p)); };

// ---------- layout ----------
// the six careers with a training centre of their own, round the ring road (the rest live inside landmarks)
export const SITES = JOBS.filter(job => !job.at).map((job, i) => {
  const ph = i * Math.PI / 3;
  const th = job.id === 'rocket' ? TERM_X * U : BUILD_THETA;
  const dir = polar(th, ph);
  const facing = tangentToward(dir, NORTH);
  const r = 3.3 * U;
  const a = r + 1.0 * U;
  const door = dir.clone().multiplyScalar(Math.cos(a)).addScaledVector(facing, Math.sin(a)).normalize();
  return { job, ph, th, dir, facing, r, door, labelH: job.id === 'money' ? 10.2 : job.id === 'coder' ? 8.6 : job.id === 'chef' ? 7.6 : 7.4 };
});

function water(id, name, dir, r, k1, k2, p) {
  const t1 = Math.abs(dir.y) > 0.99 ? new V3(1, 0, 0) : tangentToward(dir, NORTH);
  const t2 = new V3().crossVectors(dir, t1);
  return { id, name, dir, r: r * U, t1, t2, edge: a => r * U * (1 + k1 * Math.sin(3 * a + p) + k2 * Math.sin(5 * a + 2 * p)) };
}
const edgeAt = (W, d) => W.edge(Math.atan2(d.dot(W.t2), d.dot(W.t1)));
const BAY = water('bay', LL('滨海湾', 'Marina Bay'), SOUTH.clone(), 7.4, 0.05, 0.03, 0.7);
const MAC = water('mac', LL('麦里芝水库', 'MacRitchie Reservoir'), polar(1.84, 262 * DEG), 4.6, 0.12, 0.06, 1.9);
const JUR = water('jur', LL('裕廊湖', 'Jurong Lake'), polar(1.95, 165 * DEG), 3.4, 0.1, 0.05, 0.3);
const LAKES = [MAC, JUR];

// the Singapore River winds out of the bay and joins a river that loops all the way round the planet's downtown cap,
// between the bay-side city and the gardens, estates and lakes beyond
const RIVER_W = 0.95 * U;
const bumpA = (az, c, w) => { const d = ((az - c + 540) % 360) - 180; return Math.exp(-((d / w) ** 2)); };
const LOOP_D = az => 17.4 + 0.22 * Math.sin(5 * az * DEG + 1) + 0.9 * bumpA(az, 215, 28) + 0.6 * bumpA(az, 72, 20) - 0.35 * bumpA(az, 32, 14);
const LOOP = Array.from({ length: 360 }, (_, i) => fromSouth(LOOP_D(i), i));
const RIVER = new THREE.CatmullRomCurve3([[5.8, 250], [8.2, 250], [10.5, 252], [12.6, 248], [14.6, 244], [LOOP_D(246) + 0.1, 246]].map(([D, a]) => fromSouth(D, a)))
  .getSpacedPoints(48).map(p => p.normalize());
const riverD = p => (Math.PI - ang(p, NORTH)) * R;
const _ab = new V3(), _ad = new V3();
// both rivers as short segments, binned by azimuth so a lookup only looks at the few nearby
const RIV_SEGS = [...RIVER.slice(1).map((p, i) => [RIVER[i], p]), ...LOOP.map((p, i) => [p, LOOP[(i + 1) % LOOP.length]])];
const N_SEG = RIVER.length - 1, BIN = 5 * DEG, BINS = Array.from({ length: 72 }, () => new Set());
const binOf = d => Math.floor(((Math.atan2(d.z, d.x) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / BIN) % 72;
RIV_SEGS.forEach((sg, k) => { for (const p of sg) for (const o of [-1, 0, 1]) BINS[(binOf(p) + o + 72) % 72].add(k); });
const BIN_LIST = BINS.map(b => [...b]);
function segDist(k, d) {
  const [a, b] = RIV_SEGS[k];
  _ab.subVectors(b, a);
  const t = Math.max(0, Math.min(1, _ad.subVectors(d, a).dot(_ab) / _ab.lengthSq()));
  return _ad.copy(a).addScaledVector(_ab, t).distanceTo(d);
}
function riverDist(d) {
  if (d.y > -0.6) return 9;
  let m = 9;
  if (riverD(d) < 12.5) { for (let k = 0; k < N_SEG; k++) m = Math.min(m, segDist(k, d)); return m; }
  for (const k of BIN_LIST[binOf(d)]) m = Math.min(m, segDist(k, d));
  return m;
}
// the river as a chart: s units along it from the bay, x units across (+x the east bank, away from Boat Quay)
const RIV_S = [0];
for (let i = 1; i < RIVER.length; i++) RIV_S.push(RIV_S[i - 1] + ang(RIVER[i - 1], RIVER[i]) * R);
function riverChart(s, x) {
  let i = 0;
  while (i < RIVER.length - 2 && RIV_S[i + 1] < s) i++;
  const k = Math.max(0, Math.min(1, (s - RIV_S[i]) / (RIV_S[i + 1] - RIV_S[i])));
  const c = RIVER[i].clone().lerp(RIVER[i + 1], k).normalize();
  const along = RIVER[i + 1].clone().sub(RIVER[i]);
  along.addScaledVector(c, -along.dot(c)).normalize();
  const dir = spot(c, along, x, 0).dir, side = new V3().crossVectors(dir, along).normalize();
  return { dir, along: new V3().crossVectors(side, dir).normalize(), side };
}
// the otters' lawn is on the east bank opposite this point of the river
const OTTER_S = RIV_S[24];
const BRIDGE_I = RIVER.reduce((bi, p, i) => Math.abs(riverD(p) - 8.3) < Math.abs(riverD(RIVER[bi]) - 8.3) ? i : bi, 0);

// bridges over the rivers. c is the middle, a runs across the river, b along it; the deck rises in a smooth hump H high
// over its length L, so boats pass underneath and the explorer walks up and over it
const BRIDGES = [];
function addBridge(pts, i, style, L = 7.2, W = 1.9, H = 1.1) {
  const n = pts.length, c = pts[i], b = pts[(i + 1) % n].clone().sub(pts[(i - 1 + n) % n]);
  b.addScaledVector(c, -b.dot(c)).normalize();
  BRIDGES.push({ c, b, a: new V3().crossVectors(c, b).normalize(), L, W, H, style, cosR: Math.cos((L / 2 + 0.5) * U) });
}
addBridge(RIVER, BRIDGE_I, 'white', 6.4, 2.4, 1.0);
[[30, 'helix'], [90, 'color'], [150, 'white'], [210, 'steel'], [272, 'steel'], [335, 'color']].forEach(([az, st]) => addBridge(LOOP, az, st));
const deckH = (br, u) => br.H / 2 * (1 + Math.cos(2 * Math.PI * u / br.L));
// how high the ground is at d: the deck of a bridge, or the planet's surface
export function heightAt(d, inset = 0) {
  let h = 0;
  for (const br of BRIDGES) {
    if (d.dot(br.c) < br.cosR) continue;
    const u = R * d.dot(br.a), v = R * d.dot(br.b);
    if (Math.abs(u) <= br.L / 2 && Math.abs(v) <= br.W / 2 - inset) h = Math.max(h, deckH(br, u));
  }
  return h;
}
// standing in a river and not on a bridge: the explorer's last guard against wading
export const wet = d => riverDist(d) < RIVER_W - 0.05 * U && !onBridge(d, 0.1);
const onBridge = (d, m = 0) => BRIDGES.some(br => d.dot(br.c) > br.cosR && Math.abs(R * d.dot(br.a)) <= br.L / 2 + m && Math.abs(R * d.dot(br.b)) <= br.W / 2 + m);
// a walk from p to q that would have to wade through a river
function wades(p, q) {
  const n = Math.ceil(ang(p, q) * R / 0.4), v = new V3();
  for (let i = 1; i < n; i++) {
    v.copy(p).lerp(q, i / n).normalize();
    if (riverDist(v) < RIVER_W + 0.15 * U && !onBridge(v, -0.2)) return true;
  }
  return false;
}
// the way to walk from p to q: straight there, or over one or two bridges
const bridgeEnds = br => [-1, 1].map(s => br.c.clone().multiplyScalar(Math.cos((br.L / 2 + 0.5) * U)).addScaledVector(br.a, s * Math.sin((br.L / 2 + 0.5) * U)).normalize());
const BR_ENDS = BRIDGES.map(bridgeEnds);
export function walkRoute(p, q) {
  if (!wades(p, q)) return [];
  const d = (x, y) => ang(x, y);
  let best = null, cost = Infinity;
  for (const [e0, e1] of BR_ENDS) for (const [x, y] of [[e0, e1], [e1, e0]]) {
    const c = d(p, x) + d(x, y) + d(y, q);
    if (c < cost && !wades(p, x) && !wades(y, q)) { cost = c; best = [x, y]; }
  }
  if (best) return best;
  for (const [a0, a1] of BR_ENDS) for (const [x, y] of [[a0, a1], [a1, a0]]) {
    if (d(p, x) + d(x, y) > cost || wades(p, x)) continue;
    for (const [b0, b1] of BR_ENDS) for (const [z, w] of [[b0, b1], [b1, b0]]) {
      if (z === x || z === y) continue;
      const c = d(p, x) + d(x, y) + d(y, z) + d(z, w) + d(w, q);
      if (c < cost && !wades(y, z) && !wades(w, q)) { cost = c; best = [x, y, z, w]; }
    }
  }
  return best || [];
}

// landmarks
const MBS_DIR = fromSouth(10.9, 30), MBS_F = tangentToward(MBS_DIR, SOUTH);
const LM = {
  mbs: MBS_DIR, merlion: fromSouth(7.95, 225), esplanade: fromSouth(11.0, 170), flyer: fromSouth(10.8, 122),
  jewel: NORTH.clone(), grove: fromSouth(23.6, 30), mac: MAC.dir, bukit: polar(1.6, 290 * DEG), treetop: polar(1.84 - 7.8 * U, 262 * DEG),
  pagoda: spot(JUR.dir, tangentToward(JUR.dir, NORTH), 1.4, 5.3).dir,
  quay: RIVER[Math.round(RIVER.length * 0.62)],
};
// the districts south of the ring road, placed `u` units beyond its south kerb
const EDGE = ROAD_TH + ROAD_W;
const atU = (u, az) => polar(EDGE + u * U, az * DEG);
const facingN = d => tangentToward(d, NORTH);
const ESTATES = [atU(10, 80), polar(2.2, 318 * DEG), polar(2.25, 100 * DEG)];
const CONDO = atU(8.4, 14), LANDED = atU(8.4, 46);
const ORCH = { u: 7.8, a0: 306, a1: 358 }, ORCH_TH = EDGE + ORCH.u * U;
const CHINA = { u: 4.9, a0: 112, a1: 154 }, CHINA_TH = EDGE + CHINA.u * U;
const CBD = [[12.6, 284, 6.4], [14.2, 298, 8.6], [12.4, 314, 5.6], [14.6, 328, 7.4]].map(([D, a, h]) => ({ dir: fromSouth(D, a), h }));

export const BUS_STOPS = [
  [30, LL('滨海湾花园', 'Gardens by the Bay'), '95129', LL('公寓区 · 有地住宅区 · 擎天树', 'Condo · Landed Estate · Supertrees')],
  [90, LL('组屋区', 'HDB Estate'), '54031', LL('组屋区 · 中心医院', 'HDB Estate · Central Hospital')],
  [150, LL('牛车水', 'Chinatown'), '05013', LL('牛车水 · 小贩中心', 'Chinatown · Hawker Centre')],
  [218, LL('滨海湾', 'Marina Bay'), '02151', LL('鱼尾狮 · 滨海湾金沙', 'Merlion · Marina Bay Sands')],
  [270, LL('麦里芝', 'MacRitchie'), '52079', LL('麦里芝水库 · 新生水厂', 'MacRitchie Reservoir · NEWater Plant')],
  [330, LL('乌节路', 'Orchard Road'), '42011', LL('乌节路 · 义安城', 'Orchard Road · Ngee Ann City')],
].map(([az, name, code, near]) => {
  const dir = polar(ROAD_TH - ROAD_W - 1.05 * U, az * DEG);
  const facing = tangentToward(dir, SOUTH);
  return { az: wrapA(az * DEG), name, code, near, dir, facing, arrive: spot(dir, facing, -1.9, 0.2).dir };
});

// where people cross the ring road: just behind each stop, out of the way of the waiting bus (it drives toward smaller az)
const CROSSINGS = BUS_STOPS.map(s => s.az + 4 / (R * Math.sin(ROAD_TH)));
// rain trees along the ring road, this many round each side
const RT_N = Math.round(Math.PI * 2 * R * Math.sin(ROAD_TH) / 3.9 / 4) * 4;
const circle = (dir, r) => ({ dir, r: r * U, c: Math.cos(r * U) });
const LOTS = [
  circle(LM.flyer, 4.8), circle(LM.esplanade, 4.4), circle(LM.pagoda, 1.9),
  ...[-3.4, 0, 3.4].map(x => circle(spot(MBS_DIR, MBS_F, x, 0.6).dir, 3.6)),
  ...CBD.map(t => circle(t.dir, 1.9)),
];
const FORESTS = [circle(MAC.dir, 11.4), circle(LM.bukit, 7.5), circle(LM.treetop, 5)];
const inLot = d => LOTS.some(l => d.dot(l.dir) > l.c);
// the districts' ground, first match wins: 'lot' is paving, 'lawn' is kept lawn (walkable, but no wild trees or tufts)
const REGIONS = [];
function rectR(c, f, x, z, hx, hz, kind) {
  const p = spot(c, f, x, z), side = new V3().crossVectors(p.dir, p.facing).normalize();
  REGIONS.push({ kind, dir: p.dir, s: side, f: p.facing, hx: Math.sin(hx * U), hz: Math.sin(hz * U), c: Math.cos(Math.hypot(hx, hz) * U * 1.02) });
}
const discR = (dir, r, kind) => REGIONS.push({ kind, dir, c: Math.cos(r * U) });
const bandR = (u0, u1, a0, a1, kind) => REGIONS.push({ kind, th0: EDGE + u0 * U, th1: EDGE + u1 * U, a0: a0 * DEG, a1: a1 * DEG });
function regionAt(d, th) {
  for (const r of REGIONS) {
    if (r.th0 !== undefined) {
      if (th < r.th0 || th > r.th1) continue;
      let a = azOf(d);
      if (a < 0) a += Math.PI * 2;
      if (a > r.a0 && a < r.a1) return r.kind;
    } else if (d.dot(r.dir) > r.c && (!r.s || (Math.abs(d.dot(r.s)) < r.hx && Math.abs(d.dot(r.f)) < r.hz))) return r.kind;
  }
  return null;
}
// HDB estates: a paved court in the middle, lawn round the blocks
ESTATES.forEach(d => discR(d, 4.9, 'lot'));
discR(riverChart(OTTER_S, 2.6).dir, 2.4, 'lawn');
{
  const f = facingN(CONDO);
  rectR(CONDO, f, -0.8, 0.8, 2.75, 1.75, 'lot');
  rectR(CONDO, f, 1.4, 4.4, 2.0, 1.3, 'lot');
  rectR(CONDO, f, 1.7, 7.1, 0.95, 1.9, 'lot');
  rectR(CONDO, f, -3.3, -3.4, 2.3, 1.35, 'lot');
  rectR(CONDO, f, 2.6, -3.4, 2.3, 1.35, 'lot');
  rectR(CONDO, f, 4.4, 1.4, 1.35, 2.3, 'lot');
  rectR(CONDO, f, 0, 0, 6.3, 5.8, 'lawn');
  const g = facingN(LANDED);
  rectR(LANDED, g, 0, 1.7, 1.05, 7.1, 'lot');
  rectR(LANDED, g, 0, 0, 6.8, 6.3, 'lawn');
}
ESTATES.forEach(d => discR(d, 7.9, 'lawn'));
bandR(2.3, 13.6, ORCH.a0, ORCH.a1, 'lot');
for (const az of [ORCH.a0 + 1.4, ORCH.a1 - 1.4]) rectR(atU(3.5, az), facingN(atU(3.5, az)), 0, 0, 0.95, 3.6, 'lot');
bandR(0.4, 9.3, CHINA.a0, CHINA.a1, 'lot');

function spokeDist(d, th, ph, t0, t1) {
  if (th < t0 || th > t1) return 9;
  if (d.x * Math.cos(ph) + d.z * Math.sin(ph) < 0) return 9;
  return Math.asin(Math.abs(d.x * Math.sin(ph) - d.z * Math.cos(ph)));
}
function pathDist(d, th) {
  let m = ringDist(th, azOf(d));
  for (const s of SITES) m = Math.min(m, spokeDist(d, th, s.ph, PLAZA - 0.01, s.th - PAD + 0.02));
  return Math.min(m, spokeDist(d, th, SOUTH_SPOKE, RING, Math.PI - 8 * U));
}

// what the ground is at d; GK carries a 0..1 detail (depth, distance from an edge)
let GK = 0;
export function ground(d) {
  const th = ang(d, NORTH);
  if (th < PLAZA) { GK = th / PLAZA; return 'plaza'; }
  const ga = ang(d, LM.grove);
  if (ga < PLAZA) { GK = ga / PLAZA; return 'plaza'; }
  if (d.y < -0.6) {
    const rd = riverDist(d);
    if (rd < RIVER_W) { GK = rd / RIVER_W; return 'river'; }
    if (onBridge(d, 0.35)) return 'bank';
    const D = Math.PI - th, e = edgeAt(BAY, d);
    if (D < e) { GK = D / e; return 'water'; }
    if (rd < RIVER_W + 0.4 * U) return 'bank';
    if (D < e + 1.7 * U) { GK = (D - e) / (1.7 * U); return 'promenade'; }
  }
  for (const W of LAKES) {
    const a = ang(d, W.dir);
    if (a > W.r * 1.4 + U) continue;
    const e = edgeAt(W, d);
    if (a < e) { GK = a / e; return 'water'; }
    if (a < e + 0.9 * U) { GK = (a - e) / (0.9 * U); return 'sand'; }
  }
  if (Math.abs(th - ROAD_TH) < ROAD_W + WALK_W) return 'road';
  if (d.dot(RUN_C) > 0.9 && Math.abs(d.dot(RUN_S)) < Math.sin(RUN_W + 0.5 * U) && Math.abs(d.dot(RUN_F)) < Math.sin((RUN_HALF + 1.2) * U)) return 'runway';
  for (const s of SITES) { const a = ang(d, s.dir); if (a < PAD) { GK = a / PAD; return 'pad'; } }
  const rk = regionAt(d, th);
  if (rk) return rk;
  if (inLot(d)) return 'lot';
  if (pathDist(d, th) < PATH_W) return 'path';
  for (const z of FORESTS) if (d.dot(z.dir) > z.c) return 'forest';
  return 'grass';
}

const C = {
  path: ['#c98a6d', '#c28066'], plaza: ['#e4ddcb', '#dad2bd'], ring: '#e2bd4f', kerb: '#bdb299', pad: '#ddd5c1',
  prom: ['#e8e1cf', '#ddd5c0'], promEdge: '#b9b09a', lot: ['#d3cdbf', '#cbc5b7'], road: '#565c62', apron: '#9ca39b',
  bank: '#b9b2a2', sand: '#dcc99c', wetSand: '#b9a77c', shallow: '#4f93a3', water: '#2f6f86', deep: '#245a70',
};
// lawn and rainforest colours, blended by smooth noise so the grass has sunny and shady patches
const GR = ['#5a9a3b', '#6aab44', '#84bf51', '#a9bf5c'].map(c => new THREE.Color(c));
const FR = ['#386b2d', '#477d35', '#5f7a3d'].map(c => new THREE.Color(c));
const UW = ['#1f5266', '#2f6f7c', '#8f8c68'].map(c => new THREE.Color(c));
function grassTint(d, out, forest) {
  const x = d.x * R, y = d.y * R, z = d.z * R;
  const n1 = noise3(x * 0.12, y * 0.12, z * 0.12), n2 = noise3(x * 0.4 + 17, y * 0.4, z * 0.4 - 9);
  const n = n1 * 0.72 + n2 * 0.28;
  if (forest) {
    out.copy(FR[0]).lerp(FR[1], smooth(0.3, 0.7, n));
    return out.lerp(FR[2], smooth(0.66, 0.9, n2) * 0.6);
  }
  out.copy(GR[0]).lerp(GR[1], smooth(0.22, 0.48, n)).lerp(GR[2], smooth(0.52, 0.82, n));
  return out.lerp(GR[3], smooth(0.68, 0.92, n2) * 0.55);
}
const hash = d => { const s = Math.sin(d.x * 127.1 + d.y * 311.7 + d.z * 74.7) * 43758.5453; return s - Math.floor(s); };
// GW: how grassy the spot is (0..1), for the ground shader's blade detail
let GW = 0;
function terrainColor(d, out) {
  const k = ground(d), h = hash(d), g = GK;
  GW = 0;
  switch (k) {
    case 'plaza': {
      const r = g * PLAZA * R;
      if (r > 5.1) return out.set(C.kerb);
      if (r > 4.5 && r < 4.85) return out.set(C.ring);
      return out.set(Math.floor(r / 0.7) % 2 ? C.plaza[0] : C.plaza[1]);
    }
    case 'water': return out.copy(UW[0]).lerp(UW[1], smooth(0.3, 0.8, g)).lerp(UW[2], smooth(0.8, 1, g));
    case 'river': return out.copy(UW[0]).lerp(UW[1], smooth(0.2, 0.9, g));
    case 'bank': return out.set(C.bank);
    case 'promenade': return out.set(g > 0.86 ? C.promEdge : C.prom[h < 0.5 ? 0 : 1]);
    case 'sand': GW = 0.15; return out.set(C.wetSand).lerp(new THREE.Color(C.sand), smooth(0, 0.45, g));
    case 'runway': return out.set(C.apron);
    case 'pad': return out.set(g > 0.84 && g < 0.94 ? C.ring : C.pad);
    case 'lot': return out.set(C.lot[h < 0.5 ? 0 : 1]);
  }
  // grass, forest, and the lawn under the path and road strips
  GW = 1;
  grassTint(d, out, k === 'forest');
  return k === 'path' || k === 'road' ? out.multiplyScalar(0.92) : out;
}

// what the explorer's feet touch, for footstep sounds
const STEP = { plaza: 'stone', pad: 'stone', promenade: 'stone', lot: 'stone', road: 'stone', runway: 'stone', bank: 'stone', river: 'stone', water: 'stone', sand: 'sand', path: 'path' };
export const surfaceAt = d => STEP[ground(d)] || 'grass';

const WHERE_SPOTS = [];   // filled by buildWorld: { dir, c, name }
export function whereName(d) {
  const th = ang(d, NORTH);
  if (th < PLAZA + 2 * U) return LL('星耀樟宜', 'Jewel Changi');
  if (ang(d, LM.grove) < PLAZA + 2 * U) return LL('擎天树 · 滨海湾花园', 'Supertrees · Gardens by the Bay');
  for (const s of SITES) if (d.dot(s.dir) > Math.cos(s.r + 3.2 * U)) return s.job.place;
  for (const w of WHERE_SPOTS) if (d.dot(w.dir) > w.c) return w.name;
  if (riverDist(d) < RIVER_W + 2.5 * U) return LL('新加坡河', 'Singapore River');
  for (const W of [BAY, ...LAKES]) if (ang(d, W.dir) < edgeAt(W, d) + 2.6 * U) return W.name;
  const k = ground(d);
  if (k === 'road') return LL('环岛公路', 'Ring Road');
  if (k === 'path') return LL('公园连道', 'Park Connector');
  if (k === 'runway') return LL('樟宜机场跑道', 'Changi Airport Runway');
  if (k === 'forest') return LL('热带雨林', 'Rainforest');
  return th < 1.3 ? LL('花园城市', 'Garden City') : th < 2.4 ? LL('城市绿地', 'City Green') : LL('市中心', 'City Centre');
}

// ---------- ground-hugging strips (road, runway, river, zebra crossing) ----------
function stripGeo(centers, halfW, lift, { across = 4, vScale = 1, closed = false } = {}) {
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
function capGeo(W, scale, lift, rings = 9, seg = 72) {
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
function mergeStrips(geos) {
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
// Chinatown's street: grey granite setts with a band of red brick down the middle
let streetT = null;
function streetTex() {
  if (streetT) return streetT;
  return streetT = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#c9c2b4'; x.fillRect(0, 0, w, h);
    const r = rng(77), G = ['#bdb5a6', '#cfc8ba', '#b5ad9e', '#d6cfc2'];
    for (let row = 0; row < 8; row++) for (let col = -1; col < 9; col++) {
      x.fillStyle = G[Math.floor(r() * G.length)];
      x.fillRect(col * 16 + (row % 2) * 8 + 1, row * 16 + 1, 14, 14);
    }
    const B = ['#b9694c', '#c0755a', '#ad5f45'];
    for (let row = 0; row < 8; row++) for (let col = 0; col < 3; col++) { x.fillStyle = B[Math.floor(r() * 3)]; x.fillRect(42 + col * 15 + (row % 2) * 7, row * 16 + 1, 13, 14); }
    x.fillStyle = '#a49c8c'; x.fillRect(0, 0, 5, h); x.fillRect(w - 5, 0, 5, h);
  }, true);
}
const stripMat = (map, f = -1) => soft({ map, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f });

// ---------- instanced decor (trees, palms, rocks) ----------
// phones and tablets get lighter leaf balls and fewer grass tufts
const LITE = matchMedia('(pointer: coarse)').matches, LEAF_DETAIL = LITE ? 1 : 2;
const TG = {
  trunk: cyl(0.09, 0.15, 1.3, 7), trunkTall: cyl(0.1, 0.17, 1.9, 8), branch: cyl(0.045, 0.08, 1.0, 6),
  ball0: lumpy(0.62, 1, 0.16, LEAF_DETAIL), ball1: lumpy(0.62, 2, 0.16, LEAF_DETAIL), ball2: lumpy(0.62, 3, 0.16, LEAF_DETAIL), bush: lumpy(0.36, 4, 0.2), bloom: lumpy(0.13, 5, 0.25, 1),
  palmTrunk: palmTrunk(), frond: frondGeo(), nut: new THREE.SphereGeometry(0.08, 6, 5),
  paddle: new THREE.SphereGeometry(1, 10, 8), rock: flat(new THREE.DodecahedronGeometry(0.42, 0)),
  blob: new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
};
// how each part is shaded: bottom/top brightness, leaf texture, two-sided
const TLOOK = {
  trunk: { lo: 0.62, hi: 1.05 }, trunkTall: { lo: 0.62, hi: 1.05 }, branch: { lo: 0.8, hi: 1.05 }, palmTrunk: { lo: 0.7, hi: 1.08 },
  ball: { lo: 0.58, hi: 1.16, leaf: 0.55 }, bush: { lo: 0.6, hi: 1.14, leaf: 0.5 }, bloom: { lo: 0.8, hi: 1.12, leaf: 0.4 },
  frond: { lo: 0.72, hi: 1.12, double: true }, paddle: { lo: 0.75, hi: 1.1, double: true }, nut: {}, rock: { lo: 0.82, hi: 1.06, amp: 0 },
};
const GREENS = ['#3f7a2d', '#4a8535', '#58903a', '#3a7033', '#4f923a'], DEEP = ['#2c5e27', '#356b2d', '#2a5826', '#3a7230'];
const BARK = '#6b4d38', RAINBARK = '#5d5048', PALMBARK = '#9a8565';
const FLAME = ['#e2552f', '#ee7b3a', '#d9472a', '#f08a45'], BLOOM = ['#d9418c', '#e86aa8', '#c93f9a', '#f29bc1'];
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new V3(), _p = new V3();
const part = (geo, color, x, y, z, s = 1, r = null, order = 'XYZ') => ({
  geo, color, m: new THREE.Matrix4().compose(_p.set(x, y, z), r ? _q.setFromEuler(_e.set(r[0], r[1], r[2], order)) : _q.identity(), typeof s === 'number' ? _s.setScalar(s) : _s.set(...s)),
});
const SHADOW = { rain: 1.75, flame: 1.6, round: 1.25, tall: 0.95, palm: 0.85, travel: 1.0, bush: 0.7, rock: 0.55 };
function treeParts(kind, rnd, deep, blob = true) {
  const pal = deep ? DEEP : GREENS, leaf = pal[Math.floor(rnd() * pal.length)], top = shade(leaf, 1.22);
  const ball = () => 'ball' + Math.floor(rnd() * 3), yaw = () => [0, rnd() * 6.28, 0];
  const out = [];
  if (kind === 'rain' || kind === 'flame') {
    // a wide umbrella of leaves on three spreading limbs (rain tree / flame of the forest)
    const fl = kind === 'flame';
    const c = fl ? [FLAME[0], FLAME[1], FLAME[2], leaf, FLAME[0], FLAME[1], leaf] : [leaf, shade(leaf, 0.92), leaf, shade(leaf, 1.08)];
    out.push(part('trunkTall', fl ? BARK : RAINBARK, 0, 0.75, 0, [1.25, 0.8, 1.25]));
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + rnd() * 0.6, t = 0.85 + rnd() * 0.25, L = 0.95;
      out.push(part('branch', fl ? BARK : RAINBARK, Math.sin(t) * Math.cos(a) * L / 2, 1.3 + Math.cos(t) * L / 2, Math.sin(t) * Math.sin(a) * L / 2, 1, [0, -a, -t], 'YXZ'));
    }
    out.push(part(ball(), c[0], 0, 2.3, 0, [1.5, 0.55, 1.5], yaw()));
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + rnd() * 0.4, rr = 1.0 + rnd() * 0.2;
      out.push(part(ball(), c[(i + 1) % c.length], Math.cos(a) * rr, 2.06 + rnd() * 0.16, Math.sin(a) * rr, [0.8, 0.46, 0.8], yaw()));
    }
    for (let i = 0; i < 3; i++) { const a = i * 2.09 + rnd(); out.push(part(ball(), fl ? FLAME[3] : top, Math.cos(a) * 0.48, 2.58, Math.sin(a) * 0.48, [0.62, 0.36, 0.62], yaw())); }
  } else if (kind === 'palm') {
    out.push(part('palmTrunk', PALMBARK, 0, 0, 0));
    const [tx, ty] = PALM_TOP, n = 8;
    out.push(part('nut', '#5e7a30', tx, ty + 0.02, 0, 1.7));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + rnd() * 0.35, pitch = -0.25 + rnd() * 0.5;
      out.push(part('frond', i % 2 ? '#4f9038' : '#62a243', tx, ty, 0, 0.9 + rnd() * 0.25, [pitch, a, 0], 'YXZ'));
    }
    for (let i = 0; i < 3; i++) out.push(part('nut', '#7a5a2a', tx + Math.cos(i * 2.1) * 0.13, ty - 0.12, Math.sin(i * 2.1) * 0.13));
  } else if (kind === 'travel') {
    // traveller's palm: a flat fan of paddle leaves
    out.push(part('trunk', PALMBARK, 0, 0.55, 0, [0.9, 0.85, 0.9]));
    for (let i = 0; i < 9; i++) {
      const al = (i / 8 * 2 - 1) * 1.15, sx = Math.sin(al), cy = Math.cos(al), b = 1.1;
      out.push(part('branch', '#7f9a4a', sx * 0.45, b + cy * 0.45, 0, [0.5, 0.9, 0.5], [0, 0, -al]));
      out.push(part('paddle', i % 2 ? '#4c8a3a' : '#5a9a42', sx * 1.25, b + cy * 1.25, 0, [0.2, 0.55, 0.035], [0, 0, -al]));
    }
  } else if (kind === 'tall') {
    out.push(part('trunk', BARK, 0, 0.5, 0, [1, 0.8, 1]));
    out.push(part(ball(), leaf, 0, 1.4, 0, [1.0, 0.95, 1.0], yaw()));
    out.push(part(ball(), shade(leaf, 1.08), 0, 2.0, 0, [0.82, 0.78, 0.82], yaw()));
    out.push(part(ball(), top, 0, 2.5, 0, [0.55, 0.6, 0.55], yaw()));
  } else if (kind === 'bush') {
    out.push(part('bush', leaf, 0, 0.25, 0, 1, yaw()), part('bush', leaf, 0.35, 0.2, 0.1, 0.75, yaw()), part('bush', shade(leaf, 1.1), -0.3, 0.2, -0.1, 0.7, yaw()));
    if (rnd() < 0.5) {
      // bougainvillea in flower
      const fc = BLOOM[Math.floor(rnd() * BLOOM.length)];
      for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, rr = 0.15 + rnd() * 0.3; out.push(part('bloom', i % 2 ? fc : shade(fc, 1.12), Math.cos(a) * rr, 0.42 + rnd() * 0.12, Math.sin(a) * rr, 1, yaw())); }
    }
  } else if (kind === 'rock') {
    const s = 0.7 + rnd() * 0.8;
    out.push(part('rock', '#aaa597', 0, 0.12, 0, [s, s * 0.7, s], [0, rnd() * 3, 0]));
  } else {
    out.push(part('trunk', BARK, 0, 0.65, 0));
    out.push(part(ball(), leaf, 0, 1.75, 0, [1.25, 1.05, 1.25], yaw()));
    out.push(part(ball(), shade(leaf, 0.94), 0.5, 1.5, 0.25, 0.72, yaw()), part(ball(), leaf, -0.42, 1.55, -0.3, 0.68, yaw()));
    out.push(part(ball(), top, 0.05, 2.28, -0.1, 0.6, yaw()));
  }
  if (blob) out.push(part('blob', null, 0, 0.035, 0, SHADOW[kind] || 1));
  return out;
}
// trees stand a little taller than they used to, next to the explorer
const TREE_K = 1.2;
const TREE_R = { rain: 0.5, flame: 0.5, palm: 0.3, travel: 0.4, tall: 0.38, bush: 0.5, rock: 0.45, round: 0.42 };

export function buildWorld(scene) {
  const anims = [], obstacles = [], pickables = [], blockers = [], cullables = [], landmarks = [];
  const EXTRA = [], sideRoads = [], otterLawn = [], bridgeClear = [];   // trees the districts ask for (planted with the rest), streets off the ring road
  // where every lamp's light hangs: the night switch hangs a glow there and lights the ground below
  const lamps = [];
  const lampAt = (d, f, z, h) => lamps.push({ dir: spot(d, f, 0, z).dir, h });
  const rnd = rng(20261206);
  const block = (dir, r) => obstacles.push({ dir, r: r * U });
  const blocked = (d, m = 0) => obstacles.some(o => d.dot(o.dir) > Math.cos(o.r + m * U));
  // a group that hides itself once it is round the back of the planet
  // `near`: small things (grass, flowers) only drawn within that angle of the camera, not all the way to the horizon
  const cullable = (obj, dir, h, rad, near = 0) => cullables.push({ obj, dir, g: Math.acos(R / (R + h)) + rad * U, near });
  function cluster(dir, h, rad) { const g = new THREE.Group(); scene.add(g); cullable(g, dir, h, rad); return g; }
  function put(root, obj, c, f, x = 0, z = 0, yaw = 0, h = 0) {
    const s = spot(c, f, x, z);
    orient(obj, s.dir, yaw ? s.facing.clone().applyAxisAngle(s.dir, yaw) : s.facing, h);
    root.add(obj);
    return s.dir;
  }

  // ----- planet -----
  // colours are sampled at each corner so lawns, forest and shores blend softly;
  // patterned paving (plaza, pads, promenade) keeps one colour per triangle so its rings stay sharp
  const geo = new THREE.IcosahedronGeometry(R, Math.round((LITE ? 58 : 64) * R / 25.5));
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3), grassy = new Float32Array(pos.count);
  const col = new THREE.Color(), a = new V3(), b = new V3(), c = new V3();
  const PER_FACE = new Set(['plaza', 'pad', 'promenade']), corner = new Map();
  const Q = v => ((Math.round(v.x * 400) + 20000) * 40000 + Math.round(v.y * 400) + 20000) * 40000 + Math.round(v.z * 400) + 20000;
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    const cen = a.clone().add(b).add(c).normalize();
    if (PER_FACE.has(ground(cen))) {
      terrainColor(cen, col);
      for (let k = 0; k < 3; k++) { col.toArray(colors, (i + k) * 3); grassy[i + k] = 0; }
      continue;
    }
    for (let k = 0; k < 3; k++) {
      const v = [a, b, c][k], key = Q(v);
      let e = corner.get(key);
      if (!e) { terrainColor(v.clone().normalize(), col); e = [col.r, col.g, col.b, GW]; corner.set(key, e); }
      colors[(i + k) * 3] = e[0]; colors[(i + k) * 3 + 1] = e[1]; colors[(i + k) * 3 + 2] = e[2]; grassy[i + k] = e[3];
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aGrass', new THREE.BufferAttribute(grassy, 1));
  const detailTex = detailTexture();
  const planet = new THREE.Mesh(geo, groundMaterial(detailTex));
  planet.receiveShadow = true;
  scene.add(planet);
  pickables.push(planet);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 48, 32), new THREE.MeshBasicMaterial({ color: '#e9f0ec', transparent: true, opacity: 0.16, side: THREE.BackSide, depthWrite: false })));

  // ----- water sheets -----
  const time = { value: 0 };
  anims.push(t => { time.value = t; });
  const waterMat = waterMaterial(time);
  for (const W of [BAY, ...LAKES]) { const m = new THREE.Mesh(capGeo(W, 0.99, 0.05), waterMat); m.receiveShadow = true; scene.add(m); }
  for (const m of [new THREE.Mesh(stripGeo(RIVER, RIVER_W * 0.97, 0.042, { across: 6 }), waterMat), new THREE.Mesh(stripGeo(LOOP, RIVER_W * 0.97, 0.05, { across: 6, closed: true }), waterMat)]) {
    m.receiveShadow = true; scene.add(m);
  }

  // ----- the ring road, runway and zebra crossing -----
  const ringPts = Array.from({ length: 256 }, (_, i) => polar(ROAD_TH, i / 256 * Math.PI * 2));
  const ringLen = Math.PI * 2 * R * Math.sin(ROAD_TH), period = ringLen / Math.round(ringLen / 4);
  const grain = (x, w, h, n, lo, hi) => {
    const r = rng(n);
    for (let i = 0; i < n; i++) { const v = r() < 0.5 ? '0,0,0' : '255,255,255'; x.fillStyle = `rgba(${v},${lo + r() * (hi - lo)})`; x.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5); }
  };
  // asphalt with kerbs, white edge lines and a dashed centre line (traffic keeps left)
  const roadTex = canvasTex(128, 256, (x, w, h) => {
    x.fillStyle = '#50565c'; x.fillRect(0, 0, w, h);
    grain(x, w, h, 2600, 0.04, 0.16);
    x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(26, 0, 14, h); x.fillRect(w - 40, 0, 14, h); x.fillRect(w / 2 - 34, 0, 14, h); x.fillRect(w / 2 + 20, 0, 14, h);
    x.fillStyle = '#d9d4c8'; x.fillRect(0, 0, 7, h); x.fillRect(w - 7, 0, 7, h);
    x.fillStyle = '#9ea2a6'; x.fillRect(7, 0, 2, h); x.fillRect(w - 9, 0, 2, h);
    for (let y = 0; y < h; y += 16) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, y, 7, 1); x.fillRect(w - 7, y, 7, 1); }
    x.fillStyle = '#f2efe6'; x.fillRect(13, 0, 3, h); x.fillRect(w - 16, 0, 3, h);
    x.fillRect(w / 2 - 2, 0, 4, h * 0.55);
  }, true);
  // the ring road itself: two lanes each way, a double white line down the middle
  const ringTex = canvasTex(128, 256, (x, w, h) => {
    x.fillStyle = '#50565c'; x.fillRect(0, 0, w, h);
    grain(x, w, h, 2600, 0.04, 0.16);
    x.fillStyle = 'rgba(0,0,0,.08)';
    for (const c of [0.13, 0.36, 0.64, 0.87]) x.fillRect(w * c - 4, 0, 8, h);
    x.fillStyle = '#9ea2a6'; x.fillRect(0, 0, 4, h); x.fillRect(w - 4, 0, 4, h);
    x.fillStyle = '#f2efe6';
    x.fillRect(7, 0, 3, h); x.fillRect(w - 10, 0, 3, h);
    x.fillRect(w / 2 - 5, 0, 3, h); x.fillRect(w / 2 + 2, 0, 3, h);
    for (const c of [0.25, 0.75]) x.fillRect(w * c - 1.5, 0, 3, h * 0.5);
  }, true);
  const road = new THREE.Mesh(stripGeo(ringPts, ROAD_W, 0.03, { across: 4, vScale: 1 / period, closed: true }), stripMat(ringTex));
  road.receiveShadow = true; scene.add(road);
  // pavements on both sides: pale concrete slabs edged with kerb stones
  const walkTex = canvasTex(64, 128, (x, w, h) => {
    x.fillStyle = '#d5d0c6'; x.fillRect(0, 0, w, h);
    grain(x, w, h, 500, 0.03, 0.1);
    x.fillStyle = 'rgba(0,0,0,.13)';
    for (let y = 0; y < h; y += 32) x.fillRect(0, y, w, 1.5);
    x.fillRect(w / 2 - 0.6, 0, 1.2, h);
    x.fillStyle = '#b3ac9e'; x.fillRect(0, 0, 6, h); x.fillRect(w - 6, 0, 6, h);
    x.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < h; y += 16) { x.fillRect(0, y, 6, 1); x.fillRect(w - 6, y, 6, 1); }
  }, true);
  for (const sd of [-1, 1]) {
    const pts = Array.from({ length: 256 }, (_, i) => polar(ROAD_TH + sd * (ROAD_W + WALK_W / 2), i / 256 * Math.PI * 2));
    const m = new THREE.Mesh(stripGeo(pts, WALK_W / 2, 0.04, { across: 2, vScale: 1 / 2.2, closed: true }), stripMat(walkTex, -0.8));
    m.receiveShadow = true; scene.add(m);
  }
  // a zebra crossing just behind each bus stop, with zigzag lines on its approaches
  const xingTex = canvasTex(128, 512, (x, w, h) => {
    x.fillStyle = '#f4f2ea';
    for (let i = 0; i < 9; i++) x.fillRect(6 + i * 13.3, h * 0.42, 7.5, h * 0.16);
    x.strokeStyle = '#f4f2ea'; x.lineWidth = 3;
    for (const [v0, v1] of [[0.05, 0.37], [0.63, 0.95]]) for (const u of [11, w / 2, w - 11]) {
      x.beginPath();
      for (let k = 0; k <= 10; k++) { const y = h * (v0 + (v1 - v0) * k / 10), xx = u + (k % 2 ? 4 : -4); if (k) x.lineTo(xx, y); else x.moveTo(xx, y); }
      x.stroke();
    }
  });
  const xingGeo = mergeStrips(CROSSINGS.map(az => stripGeo(Array.from({ length: 13 }, (_, i) => polar(ROAD_TH, az + (i / 12 * 2 - 1) * 3 / (R * Math.sin(ROAD_TH)))), ROAD_W * 0.98, 0.045, { across: 4, vScale: 1 / 6 })));
  const xing = new THREE.Mesh(xingGeo, soft({ map: xingTex, alphaTest: 0.5, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  xing.receiveShadow = true; scene.add(xing);
  const runPts = Array.from({ length: 25 }, (_, i) => spot(RUN_C, RUN_F, 0, -RUN_HALF + RUN_HALF * 2 * i / 24).dir);
  const runLen = RUN_HALF * 2;
  const runTex = canvasTex(128, 1024, (x, w, h) => {
    x.fillStyle = '#62686e'; x.fillRect(0, 0, w, h);
    grain(x, w, h, 6000, 0.03, 0.12);
    x.fillStyle = 'rgba(30,30,30,.12)'; for (let y = 90; y < h - 90; y += 3) x.fillRect(w / 2 - 14 + Math.sin(y * 0.05) * 4, y, 28, 2);
    x.fillStyle = '#f4f2ea';
    x.fillRect(6, 0, 4, h); x.fillRect(w - 10, 0, 4, h);
    for (let y = 120; y < h - 120; y += 56) x.fillRect(w / 2 - 2, y, 4, 30);
    for (const y0 of [12, h - 52]) for (let k = 0; k < 8; k++) x.fillRect(16 + k * 13, y0, 8, 40);
    x.font = `900 44px sans-serif`; x.textAlign = 'center';
    x.save(); x.translate(w / 2, 100); x.fillText('02', 0, 0); x.restore();
    x.save(); x.translate(w / 2, h - 80); x.rotate(Math.PI); x.fillText('20', 0, 0); x.restore();
  });
  const runway = new THREE.Mesh(stripGeo(runPts, RUN_W, 0.03, { across: 4, vScale: 1 / runLen }), stripMat(runTex));
  runway.receiveShadow = true; scene.add(runway);
  const zebraTex = canvasTex(32, 128, (x, w, h) => {
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#5a6067' : '#f4f2ea'; x.fillRect(0, i * h / 8, w, h / 8); }
  });
  const zebPts = Array.from({ length: 6 }, (_, i) => polar(ROAD_TH - ROAD_W * 0.9 + i / 5 * ROAD_W * 1.8, SOUTH_SPOKE));
  const zebra = new THREE.Mesh(stripGeo(zebPts, PATH_W, 0.05, { across: 2, vScale: 1 / (ROAD_W * 1.8 * R) }), stripMat(zebraTex, -2));
  zebra.receiveShadow = true; scene.add(zebra);

  // park connectors: brick-red paving with stone edging, laid as strips so their edges stay crisp
  const pathTex = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#e0b69c'; x.fillRect(0, 0, w, h);
    const r = rng(31), B = ['#c7845f', '#bd7a57', '#cc8d69', '#b77455', '#c3805c', '#d29470'];
    for (let row = 0; row < 8; row++) for (let col = -1; col < 5; col++) {
      x.fillStyle = B[Math.floor(r() * B.length)];
      x.fillRect(col * 27 + (row % 2) * 13 + 11, row * 16 + 1, 25, 14);
    }
    grain(x, w, h, 900, 0.04, 0.14);
    x.fillStyle = '#dcd6c8'; x.fillRect(0, 0, 10, h); x.fillRect(w - 10, 0, 10, h);
    x.fillStyle = '#a9a191'; x.fillRect(10, 0, 2, h); x.fillRect(w - 12, 0, 2, h);
    for (let y = 0; y < h; y += 32) { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(0, y, 10, 1); x.fillRect(w - 10, y, 10, 1); }
  }, true);
  const pathMats = [stripMat(pathTex, -0.5), stripMat(pathTex, -0.7)];
  const PATH_LEN = 2 * PATH_W * R;
  function pathStrip(line, closed, mi) {
    const ok = line.map(p => ground(p) === 'path');
    if (closed && ok.every(Boolean)) {
      scene.add(Object.assign(new THREE.Mesh(stripGeo(line, PATH_W, 0.025, { across: 2, vScale: 1 / PATH_LEN, closed: true }), pathMats[mi]), { receiveShadow: true }));
      return;
    }
    // one strip per stretch of path, nudged 2 samples past each end so it tucks under the paving it meets
    for (let i = 0; i < line.length;) {
      if (!ok[i]) { i++; continue; }
      let j = i;
      while (j + 1 < line.length && ok[j + 1]) j++;
      const run = line.slice(Math.max(0, i - 2), Math.min(line.length, j + 3));
      if (run.length > 2) scene.add(Object.assign(new THREE.Mesh(stripGeo(run, PATH_W, 0.025, { across: 2, vScale: 1 / PATH_LEN }), pathMats[mi]), { receiveShadow: true }));
      i = j + 1;
    }
  }
  const STEP_RAD = 0.22 * U;
  const ringN = Math.ceil(Math.PI * 2 * Math.sin(RING_OUT) / STEP_RAD);
  pathStrip(Array.from({ length: ringN }, (_, i) => { const ph = i / ringN * Math.PI * 2; return polar(ringTh(ph), ph); }), true, 0);
  const spokeLine = (ph, t0, t1) => { const n = Math.ceil((t1 - t0) / STEP_RAD); return Array.from({ length: n + 1 }, (_, i) => polar(t0 + (t1 - t0) * i / n, ph)); };
  for (const s of SITES) pathStrip(spokeLine(s.ph, PLAZA - 0.01, s.th - PAD + 0.02), false, 1);
  pathStrip(spokeLine(SOUTH_SPOKE, RING, Math.PI - 8 * U), false, 1);

  // ----- career centres -----
  const BUILDERS = { rocket: airport, doctor: hospital, chef: hawker, coder: astar, eco: newater, money: raffles };
  const sites = SITES.map(s => {
    const g = BUILDERS[s.job.id](s.job.color, anims);
    orient(g, s.dir, s.facing);
    g.userData.site = s;
    scene.add(g);
    bake(g);
    pickables.push(g);
    block(s.dir, 3.3);
    blockers.push({ dir: s.dir, r: s.r, h: s.job.id === 'money' ? 10 : s.job.id === 'coder' ? 8 : 7 });
    cullable(g, s.dir, s.job.id === 'money' || s.job.id === 'coder' ? 9 : s.job.id === 'rocket' ? 7.2 : 6, 3.4);
    return { ...s, group: g };
  });

  // ----- Supertree plaza (north pole) -----
  const tm = c => soft({ color: c, transparent: true });
  const lights = ['#fff1c4', '#8ff0ff', '#ff9fd2'].map(cc => glowMat(cc, 0.8, { transparent: true }));
  const ST_LEAF = ['#3f7a32', '#4f8f3a', '#2f6a2c', '#6aa845'], ST_BLOOM = ['#e2559a', '#f2c53d', '#d8433a', '#a25bc4', '#f08a2c'];
  const ST_FRAME = '#7a4a78', ST_BASE = '#9b9a92', ST_SOIL = '#5b4a36';
  const bigM = {
    frame: soft({ color: ST_FRAME, roughness: 0.55, metalness: 0.25, transparent: true }), garden: soft({ map: supertreeGarden(), transparent: true }),
    base: tm(ST_BASE), soil: tm(ST_SOIL),
    leaves: ST_LEAF.map(tm), flowers: ST_BLOOM.map(tm), lights,
  };
  const tree = supertree(bigM, { lite: LITE });
  const GF = tangentToward(LM.grove, LM.mbs);
  orient(tree, LM.grove, GF);
  scene.add(tree);
  block(LM.grove.clone(), 1.5);
  cullable(tree, LM.grove, 11, 2.5);
  const glowTex = canvasTex(64, 64, (x) => {
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  });
  const lanterns = JOBS.map((job, i) => {
    const an = (i + 0.5) * Math.PI * 2 / JOBS.length;
    const pivot = live(new THREE.Group()); pivot.position.set(Math.cos(an) * 2.75, 9.1, Math.sin(an) * 2.75); tree.add(pivot);
    P(pivot, cyl(0.015, 0.015, 0.6, 4), '#6b4a2e', 0, -0.3, 0);
    P(pivot, cyl(0.12, 0.16, 0.08, 10), '#e6b84a', 0, -0.6, 0);
    const m = soft({ color: job.color, emissive: job.color, emissiveIntensity: 0, transparent: true });
    P(pivot, sph(0.3, 14, 10), m, 0, -0.9, 0, { s: [1, 1.2, 1] });
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: job.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(2.0); glow.position.y = -0.9; glow.visible = false; pivot.add(glow);
    return { job, pivot, m, glow, lit: false };
  });
  bake(tree);
  const treeMats = [...bigM.leaves, ...bigM.flowers, bigM.frame, bigM.garden, bigM.base, bigM.soil, ...lights, ...lanterns.map(l => l.m)];
  anims.push(t => lights.forEach((m, i) => { m.emissiveIntensity = 0.55 + 0.45 * Math.sin(t * 2.2 + i * 2.1); }));
  const plaza = new THREE.Group(); scene.add(plaza);
  // the rest of the grove: smaller Supertrees of different heights
  const miniM = { frame: soft({ color: ST_FRAME, roughness: 0.55, metalness: 0.25 }), garden: soft({ map: supertreeGarden() }), base: ST_BASE, soil: ST_SOIL, leaves: ST_LEAF, flowers: ST_BLOOM, lights: ['#fff1c4', '#8ff0ff', '#ff9fd2'].map(cc => glowMat(cc, 0.7)) };
  [[30, 0.6], [150, 0.5], [270, 0.66]].forEach(([az, sc], k) => {
    const d = spot(LM.grove, GF, 4.6 * Math.cos(az * DEG), 4.6 * Math.sin(az * DEG)).dir, mt = supertree(miniM, { lite: true });
    mt.scale.setScalar(sc); mt.rotation.y = k * 0.9;
    const wrap = new THREE.Group(); wrap.add(mt);
    orient(wrap, d, tangentToward(d, LM.grove)); plaza.add(wrap);
    block(d, 1.5 * sc);
  });
  for (const az of [15, 135, 255]) {
    const d = spot(LM.grove, GF, 3.4 * Math.cos(az * DEG), 3.4 * Math.sin(az * DEG)).dir, bn = bench();
    orient(bn, d, tangentToward(d, LM.grove)); plaza.add(bn);
    block(d, 0.55);
  }
  for (let i = 0; i < 6; i++) {
    const ph = Math.PI / 6 + i * Math.PI / 3 + 0.1, d = polar(ringTh(ph) + 0.05, ph), l = lamp();
    orient(l, d, tangentToward(d, NORTH)); plaza.add(l); lampAt(d, tangentToward(d, NORTH), 0.55, 2.42);
    block(d, 0.22);
  }
  bake(plaza);


  // ----- landmarks -----
  const LMD = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));
  function landmark(id, spots, r, h) { landmarks.push({ ...LMD[id], spots, r: r * U, h }); }
  landmark('gardens', [LM.grove], 5.5, 5.4);
  function single(id, build, dir, facing, h, rad, label = h + 1.6) {
    const g = cluster(dir, h, rad);
    const obj = build(anims);
    orient(obj, dir, facing);
    g.add(obj);
    bake(g);
    landmark(id, [dir], rad, label);
    return g;
  }
  const toBay = d => tangentToward(d, SOUTH);
  const mbsG = single('mbs', mbs, MBS_DIR, MBS_F, 9.2, 6.5, 10.8);
  for (const x of [-3.45, 0, 3.45]) block(spot(MBS_DIR, MBS_F, x, 0.05).dir, 1.55);
  for (const x of [-5.4, -2.7, 0, 2.7, 5.4]) block(spot(MBS_DIR, MBS_F, x, 2.05).dir, 1.35);
  blockers.push({ dir: MBS_DIR, r: 6 * U, h: 9.5 });
  single('merlion', merlion, LM.merlion, toBay(LM.merlion), 3, 1.4, 4.2);
  block(LM.merlion, 1.05);
  const esF = toBay(LM.esplanade);
  const espG = single('esplanade', A => esplanade(A, { lite: LITE }), LM.esplanade, esF, 3.0, 4.4, 3.6);
  // the two domes, the podium between them (leaving the gallery door free), and the outdoor stage on the water
  [[-2.5, -0.1, 1.45], [-1.3, -0.1, 1.45], [1.65, -0.35, 1.3], [2.55, -0.35, 1.3], [0.25, -0.6, 0.7], [0.05, 0.6, 0.45],
    [-0.1, 1.75, 0.55], [0.55, 1.65, 0.6], [1.2, 1.75, 0.55], [2.85, 2.55, 0.66]].forEach(([x, z, r]) => block(spot(LM.esplanade, esF, x, z).dir, r));
  const flF = tangentToward(LM.flyer, polar(Math.PI - 10.8 * U, 140 * DEG));
  single('flyer', flyer, LM.flyer, flF, 9.6, 4.2, 10.2);
  for (const x of [-1.4, 1.4]) block(spot(LM.flyer, flF, x, 0).dir, 1.2);
  blockers.push({ dir: LM.flyer, r: 4 * U, h: 9.6 });
  // two careers live inside landmarks: the hotel lobby on the city side of the towers, the gallery door on the promenade
  const LM_DOORS = {
    mbs: { group: mbsG, dir: MBS_DIR, facing: MBS_F.clone().negate(), x: 0, z: 2.6, labelH: 4.4 },
    esplanade: { group: espG, dir: LM.esplanade, facing: esF, x: 0.55, z: 2.6, labelH: 3.9 },
  };
  const lmSites = JOBS.filter(job => job.at).map(job => {
    const L = LM_DOORS[job.at], door = spot(L.dir, L.facing, L.x, L.z).dir;
    const s = { job, dir: door, facing: L.facing, r: 0.6 * U, door, labelH: L.labelH };
    L.group.userData.site = s;
    pickables.push(L.group);
    return s;
  });
  single('jewel', A => jewel(A, { lite: LITE }), LM.jewel, new V3(1, 0, 0), 2.7, 3.9, 4.1);
  block(LM.jewel, 3.55);
  block(WONDER.dir, 0.95);
  single('bukit', () => hill(groundMaterial(detailTex, { attr: false, color: '#5a9a41' })), LM.bukit, tangentToward(LM.bukit, NORTH), 2.6, 3.8, 4.4);
  block(LM.bukit, 3.6);
  single('pagoda', () => pagoda(), LM.pagoda, tangentToward(LM.pagoda, JUR.dir), 4.3, 1.2, 5.6);
  block(LM.pagoda, 1.0);
  // MacRitchie: treetop walk above the forest, monkeys by the water
  const ttF = tangentToward(LM.treetop, NORTH);
  const tt = cluster(LM.treetop, 4, 4.2);
  const ttObj = treetop(); orient(ttObj, LM.treetop, ttF); tt.add(ttObj);
  for (const x of [-3.6, 3.6]) block(spot(LM.treetop, ttF, x, 0).dir, 0.6);
  const macF = tangentToward(MAC.dir, NORTH);
  [[-2.2, 6.0, 0.4], [2.6, 5.8, -0.6], [5.6, -1.2, 2.0]].forEach(([x, z, yaw]) => put(tt, macaque(), MAC.dir, macF, x, z, yaw));
  bake(tt);
  landmark('mac', [MAC.dir, LM.treetop], 4.6, 3.4);
  // place a district builder's group: its solid circles become obstacles, its tall parts camera blockers
  function place(root, obj, c, f, x = 0, z = 0, yaw = 0) {
    const s = spot(c, f, x, z), fy = yaw ? s.facing.clone().applyAxisAngle(s.dir, yaw) : s.facing;
    orient(obj, s.dir, fy);
    root.add(obj);
    for (const [sx, sz, r] of obj.userData.solid || []) block(spot(s.dir, fy, sx, sz).dir, r);
    for (const [sx, sz, r, h] of obj.userData.tall || []) blockers.push({ dir: spot(s.dir, fy, sx, sz).dir, r: r * U, h });
    return s;
  }
  const addTree = (kind, c, f, x, z, s = 1) => EXTRA.push([kind, spot(c, f, x, z).dir, s]);
  const line = (c, f, x0, z0, x1, z1, n) => Array.from({ length: n + 1 }, (_, i) => spot(c, f, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n).dir);
  const eastOf = d => new V3(-d.z, 0, d.x).normalize();

  // HDB estates: six 16-storey blocks round a court with a fitness corner and a playground, open to the road
  ESTATES.forEach((cdir, ei) => {
    const f = facingN(cdir), g = cluster(cdir, 8.7, 8);
    const nums = Array.from({ length: 6 }, (_, k) => 100 * (ei + 1) + 2 * k + 1);
    const L = labelAtlas([...nums.map(n => ({ text: `Blk ${n}`, aspect: 2.6 })), { text: LL('健身角', 'Fitness Corner'), bg: '#2f7d5b', fg: '#ffffff', aspect: 2.6 }]);
    for (let k = 0; k < 6; k++) {
      const a = (30 + k * 60) * DEG;
      place(g, hdbBlock(ei * 2 + k, L.mesh(k, 0.95, 0.36)), cdir, f, 6.0 * Math.sin(a), 6.0 * Math.cos(a), a);
      if (k < 5) addTree(k % 2 ? 'round' : 'rain', cdir, f, 7.5 * Math.sin(a + 30 * DEG), 7.5 * Math.cos(a + 30 * DEG), 0.9);
    }
    place(g, fitnessCorner(L.mesh(6, 0.9, 0.34)), cdir, f, 0, 0.9);
    place(g, playground(), cdir, f, 0, -3.2);
    for (const s of [-1, 1]) block(place(g, bench(), cdir, f, s * 3.3, 0.9, -s * Math.PI / 2).dir, 0.55);
    bake(g);
  });
  landmark('hdb', ESTATES, 7.4, 9.2);

  // the condominium: three towers round a pool, a clubhouse, a fence with a guardhouse at the gate
  {
    const f = facingN(CONDO), g = cluster(CONDO, 9.8, 8.5);
    const L = labelAtlas([{ text: LL('门卫室', 'Guardhouse'), aspect: 2.4 }, { text: LL('会所', 'Clubhouse'), bg: '#3f9e9a', fg: '#ffffff', aspect: 2.4 }]);
    [[-3.3, -3.4, 0], [2.6, -3.4, 0], [4.4, 1.4, -Math.PI / 2]].forEach(([x, z, yaw]) => place(g, condoTower(), CONDO, f, x, z, yaw));
    place(g, poolDeck(), CONDO, f, -0.8, 0.8);
    place(g, clubhouse(L.mesh(1, 0.7, 0.26)), CONDO, f, -4.2, 1.2, Math.PI / 2);
    place(g, guardhouse(L.mesh(0, 0.72, 0.26)), CONDO, f, 3.8, 5.0);
    for (const [a, b, at, side] of [[-6, -0.2, 5.5, 0], [4.4, 6, 5.5, 0], [-6, 6, -5.5, 0], [-5.5, 5.5, -6, 1], [-5.5, 5.5, 6, 1]]) {
      const n = Math.max(1, Math.round((b - a) / 2)), len = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const m = a + (i + 0.5) * len;
        if (side) place(g, fence(len), CONDO, f, at, m, Math.PI / 2); else place(g, fence(len), CONDO, f, m, at);
      }
    }
    [[-3.6, -1.3], [2.4, -1.4], [-2.4, 3.6], [-1.0, 3.7]].forEach(([x, z]) => addTree('palm', CONDO, f, x, z, 1.05));
    [[-5.0, 4.4, 'round'], [5.2, 4.0, 'round'], [-0.4, -5.0, 'round'], [5.3, -1.5, 'bush'], [-5.3, -5.0, 'bush'], [5.3, -5.0, 'bush'], [-5.3, 3.2, 'travel']]
      .forEach(([x, z, k]) => addTree(k, CONDO, f, x, z, 0.9));
    sideRoads.push({ pts: line(CONDO, f, 1.7, 8.45, 1.7, 3.4, 12), w: 0.72 });
    bake(g);
    landmark('condo', [CONDO], 6.4, 10.6);
  }

  // the landed estate: a lane of terraces, a semi-detached pair and a bungalow
  {
    const f = facingN(LANDED), g = cluster(LANDED, 3.8, 8.5);
    const L = labelAtlas([{ text: LL('花园路', 'Garden Lane'), bg: '#1f5f43', fg: '#ffffff', aspect: 2.6 }]);
    for (let i = 0; i < 4; i++) place(g, terraceHouse(i), LANDED, f, -4.2, 2.55 - i * 1.7, Math.PI / 2);
    place(g, semiDetached(1), LANDED, f, 4.3, 2.6, -Math.PI / 2);
    place(g, bungalow(2), LANDED, f, 4.4, -2.4, -Math.PI / 2);
    place(g, signPost(L.mesh(0, 1.0, 0.38)), LANDED, f, 1.4, 6.5);
    [[-6.1, 3.0, 'round'], [-6.1, 0.2, 'palm'], [-6.1, -2.7, 'tall'], [6.3, 3.4, 'round'], [6.4, -2.4, 'palm'], [0, -5.7, 'rain'],
      [-2.7, 6.0, 'flame'], [3.0, 5.8, 'round'], [-5.6, -5.4, 'bush'], [5.6, -5.4, 'bush']].forEach(([x, z, k]) => addTree(k, LANDED, f, x, z, 0.9));
    sideRoads.push({ pts: line(LANDED, f, 0, 8.45, 0, -5.0, 30), w: 0.75 });
    bake(g);
    landmark('landed', [LANDED], 6.4, 4.4);
  }

  // Orchard Road: a boulevard of rain trees and malls, Ngee Ann City's granite towers on the south side
  {
    const mid = atU(ORCH.u, 332), g = cluster(mid, 11, 17.5);
    const L = labelAtlas([{ text: LL('义安城', 'Ngee Ann City'), bg: '#4a1f1b', fg: '#f2d38a', aspect: 4.7 }, { text: LL('购物中心', 'Mall'), fg: '#e8743b', aspect: 5 },
      { text: LL('时尚广场', 'Fashion Plaza'), fg: '#7c6cc4', aspect: 5 }, { text: LL('百货公司', 'Dept Store'), fg: '#2f8f8a', aspect: 5 }, { text: LL('乌节坊', 'Orchard Lane'), fg: '#d16a7c', aspect: 5 },
      { text: LL('乌节路', 'Orchard Rd'), bg: '#1f5f43', fg: '#ffffff', aspect: 2.6 }]);
    const toS = d => tangentToward(d, SOUTH);
    const ngee = atU(14.5, 332);
    place(g, ngeeAnnCity(L.mesh(0, 1.7, 0.36)), ngee, facingN(ngee));
    [[12.0, 314, 1, 1], [12.0, 350, 2, 1], [3.7, 320, 3, 0], [3.7, 344, 4, 0]].forEach(([u, az, k, south]) => {
      const d = atU(u, az);
      place(g, mall(k, L.mesh(k, 1.7, 0.34)), d, south ? facingN(d) : toS(d));
    });
    const step = 3.3 / (R * Math.sin(ORCH_TH)) / DEG;
    for (let az = ORCH.a0 + 3; az < ORCH.a1 - 2.5; az += step) {
      if (Math.abs(az - 332) > 2) EXTRA.push(['rain', atU(6.1, az), 0.8]);
      if (az < 324.5 || az > 339.5) EXTRA.push(['rain', atU(9.5, az), 0.8]);
    }
    for (let az = ORCH.a0 + 3 + step / 2; az < ORCH.a1 - 2.5; az += step * 2) for (const [u, north] of [[6.7, true], [8.9, false]]) {
      if (!north && az > 324 && az < 340) continue;
      const d = atU(u, az), l = lamp();
      orient(l, d, north ? toS(d) : facingN(d)); g.add(l); lampAt(d, north ? toS(d) : facingN(d), 0.55, 2.42);
      block(d, 0.22);
    }
    const sd = atU(5.6, 310.5);
    place(g, signPost(L.mesh(5, 1.0, 0.38)), sd, facingN(sd));
    bake(g);
    const zeb = new THREE.Mesh(stripGeo(Array.from({ length: 6 }, (_, i) => polar(ORCH_TH + (i / 5 * 2 - 1) * 0.86 * U, 332 * DEG)), 0.9 * U, 0.05, { across: 2, vScale: 1 / (1.72) }), stripMat(zebraTex, -2));
    zeb.receiveShadow = true; g.add(zeb);
    const n = Math.ceil((ORCH.a1 - ORCH.a0) / 0.5);
    sideRoads.push({ pts: Array.from({ length: n + 1 }, (_, i) => polar(ORCH_TH, (ORCH.a0 + (ORCH.a1 - ORCH.a0) * i / n) * DEG)), w: 0.86 });
    for (const az of [ORCH.a0 + 1.4, ORCH.a1 - 1.4]) {
      const d0 = polar(EDGE, az * DEG), d1 = polar(ORCH_TH - 0.86 * U, az * DEG);
      sideRoads.push({ pts: Array.from({ length: 13 }, (_, i) => d0.clone().lerp(d1, i / 12).normalize()), w: 0.75 });
    }
    landmark('orchard', [mid], 9.0, 6.6);
  }

  // Chinatown: a street of pastel shophouses facing each other under strings of lanterns, the red temple at its head
  {
    const mid = polar(CHINA_TH, 134 * DEG), g = cluster(mid, 5.6, 12.5);
    const L = labelAtlas([{ text: LL('佛牙寺', 'Tooth Temple'), bg: '#3a1a14', fg: '#f2c94c', aspect: 3 }, { text: LL('宝塔街', 'Pagoda St'), bg: '#1f5f43', fg: '#ffffff', aspect: 2.6 }]);
    const T = polar(CHINA_TH, 118.5 * DEG);
    place(g, toothTemple(L.mesh(0, 0.9, 0.3)), T, eastOf(T));
    for (let i = 0; i < 9; i++) {
      const az = (126 + i * 2.6) * DEG;
      if (i !== 4) { const d = polar(EDGE + 2.1 * U, az); place(g, shophouse(i), d, tangentToward(d, SOUTH)); }
      const d2 = polar(EDGE + 7.7 * U, az);
      place(g, shophouse(i + 3), d2, facingN(d2));
    }
    [128.6, 133.8, 141.6, 146.8].forEach((az, k) => { const d = polar(CHINA_TH, az * DEG); place(g, lanternString(3.4, k), d, eastOf(d)); });
    [[131.2, 0], [139.0, 1], [144.2, 2]].forEach(([az, k]) => { const d = polar(CHINA_TH, az * DEG); place(g, stall(k), d, facingN(d)); });
    const sd = polar(EDGE + 3.5 * U, 150.6 * DEG);
    place(g, signPost(L.mesh(1, 1.0, 0.38)), sd, eastOf(sd));
    bake(g);
    const n = 64;
    const street = new THREE.Mesh(stripGeo(Array.from({ length: n + 1 }, (_, i) => polar(CHINA_TH, (122.5 + 29 * i / n) * DEG)), 1.68 * U, 0.025, { across: 2, vScale: 1 / 3.36 }), stripMat(streetTex(), -0.6));
    street.receiveShadow = true; g.add(street);
    landmark('china', [polar(CHINA_TH, 135 * DEG)], 7.6, 6.2);
  }
  // the streets off the ring road, all in one mesh with the ring road's asphalt
  const side = new THREE.Mesh(mergeStrips(sideRoads.map(r => stripGeo(r.pts, r.w * U, 0.032, { across: 4, vScale: 1 / period }))), stripMat(roadTex, -1.4));
  side.receiveShadow = true; scene.add(side);

  // bridges over the rivers, each with a clear patch at both ends where no tree grows
  BRIDGES.forEach((br, k) => {
    const g = cluster(br.c, 2.6, br.L / 2 + 1);
    place(g, riverBridge(br.L, br.W, br.H, br.style), br.c, br.a);
    bake(g);
    // little lights on the rail posts, so the bridges show their shape after dark
    for (const z of [-0.36, -0.12, 0.12, 0.36].map(t => t * br.L)) for (const x of [-1, 1]) lamps.push({ dir: spot(br.c, br.a, x * (br.W / 2 - 0.05), z).dir, h: deckH(br, z) + 0.72, small: true });
    for (const e of BR_ENDS[k]) bridgeClear.push(circle(e, 1.4));
    for (const u of [-2.6, -1.6, 1.6, 2.6]) bridgeClear.push(circle(br.c.clone().multiplyScalar(Math.cos(u * U)).addScaledVector(br.a, Math.sin(u * U)).normalize(), 2.0));
  });
  // Singapore River: Boat Quay shophouses, a bumboat
  const rv = cluster(LM.quay, 3, 7);
  [0.5, 0.6, 0.7].forEach((t, k) => {
    const i = Math.round(RIVER.length * t), d = RIVER[i], along = tangentToward(d, RIVER[i + 1]);
    const side = new V3().crossVectors(d, along).normalize();
    const hd = spot(d, along, -2.0, 0).dir;
    const sh = shophouse(k + 2); orient(sh, hd, tangentToward(hd, d)); rv.add(sh);
    block(hd, 0.85);
    void side;
  });
  bake(rv);
  landmark('river', [LM.quay], 2.4, 3.2);
  const boat = live(bumboat()); scene.add(boat);
  const boatPath = RIVER.slice(Math.round(RIVER.length * 0.35), RIVER.length - 3);
  anims.push(t => {
    const n = boatPath.length - 1, u = (Math.sin(t * 0.08) * 0.5 + 0.5) * n, i = Math.min(n - 1, Math.floor(u)), k = u - i;
    const d = boatPath[i].clone().lerp(boatPath[i + 1], k).normalize();
    const dirn = Math.cos(t * 0.08) >= 0 ? boatPath[i + 1] : boatPath[i];
    orient(boat, d, tangentToward(d, dirn), 0.08 + Math.sin(t * 2) * 0.03);
  });
  // a second boat cruises all the way round the loop, under every bridge
  const boat2 = live(bumboat()); scene.add(boat2);
  const LOOP_S = [0];
  for (let i = 1; i <= LOOP.length; i++) LOOP_S.push(LOOP_S[i - 1] + ang(LOOP[i - 1], LOOP[i % LOOP.length]) * R);
  const loopLen = LOOP_S[LOOP.length];
  anims.push(t => {
    const s = (t * 1.15) % loopLen;
    let i = Math.floor(s / loopLen * LOOP.length);
    while (LOOP_S[i + 1] < s) i++;
    while (i > 0 && LOOP_S[i] > s) i--;
    const k = (s - LOOP_S[i]) / (LOOP_S[i + 1] - LOOP_S[i]), nx = LOOP[(i + 1) % LOOP.length];
    const d = LOOP[i].clone().lerp(nx, k).normalize();
    orient(boat2, d, tangentToward(d, LOOP[(i + 2) % LOOP.length]), 0.08 + Math.sin(t * 2 + 1) * 0.03);
  });
  // a family of otters: they swim and fish in the river, then eat and play on the grass of the east bank
  {
    const s0 = OTTER_S, chart = riverChart, fam = otterFamily(chart, s0, R);
    scene.add(fam.group);
    cullable(fam.group, chart(s0, 1.2).dir, 1, 6, 0.9);
    anims.push((t, dt, pp) => fam.update(t, dt, pp, boat.position));
    otterLawn.push(circle(chart(s0, 2.6).dir, 2.2));
  }
  // downtown towers beside the bay
  const cbd = cluster(fromSouth(13.4, 306), 8.6, 7);
  CBD.forEach((t, k) => {
    const tw = officeTower(t.h, k); orient(tw, t.dir, toBay(t.dir)); cbd.add(tw);
    block(t.dir, 1.0);
    blockers.push({ dir: t.dir, r: 1.2 * U, h: t.h });
  });
  bake(cbd);
  // promenade lamps and palms around the bay
  const prom = cluster(SOUTH, 3, 10);
  for (let i = 0; i < 12; i++) {
    const az = i * 30 + 15, D = 7.4 * (1 + 0.08) + 1.15;
    const d = fromSouth(D, az);
    if (riverDist(d) < 2.4 * U || d.distanceTo(LM.merlion) < 2.2 * U || d.distanceTo(LM.esplanade) < 3 * U || ang(d, polar(Math.PI - D * U, SOUTH_SPOKE)) < 1.4 * U) continue;
    const l = lamp(); orient(l, d, toBay(d)); prom.add(l); lampAt(d, toBay(d), 0.55, 2.42);
    block(d, 0.22);
  }
  bake(prom);

  // ----- bus stops and the ring-road bus -----
  const stops = cluster(SOUTH, 3, 999);
  cullables.pop();
  for (const s of BUS_STOPS) {
    const g = busStop(s.code); orient(g, s.dir, s.facing); stops.add(g);
    block(spot(s.dir, s.facing, 0, -0.35).dir, 0.75);
  }
  bake(stops);

  // ----- along the ring road: street lights, signals at the crossings, bins, hydrants, linkways and direction signs -----
  const uAz = 1 / (R * Math.sin(ROAD_TH)), FURN_CLEAR = [];
  {
    const near = (az, list, units) => list.some(a => Math.abs(wrapA(az - a)) < units * uAz);
    const at = (off, az) => polar(ROAD_TH + off * U, az);
    const KERB = ROAD_W / U, STOP_AZ = BUS_STOPS.map(s => s.az);
    const JUNCT = sideRoads.flatMap(r => [r.pts[0], r.pts[r.pts.length - 1]]).filter(p => Math.abs(Math.acos(p.y) - EDGE) < 1.2 * U).map(p => Math.atan2(p.z, p.x));
    const SECT = Array.from({ length: 6 }, (_, k) => cluster(polar(ROAD_TH, (k + 0.5) / 6 * Math.PI * 2), 3.6, 17.5));
    const sector = az => SECT[Math.floor(((az % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 3)) % 6];
    const across = (d, off) => tangentToward(d, off < 0 ? SOUTH : NORTH);
    // street lights between the rain trees, their arms reaching over the road
    for (let i = 0; i < RT_N; i++) for (const sd of [-1, 1]) {
      if (i % 3 !== (sd < 0 ? 0 : 2)) continue;
      const az = (i + (sd < 0 ? 0.5 : 0)) / RT_N * Math.PI * 2, off = sd * (KERB + 0.25), d = at(off, az);
      if (near(az, STOP_AZ, 3) || near(az, CROSSINGS, 3) || (sd > 0 && near(az, JUNCT, 2.2)) || blocked(d)) continue;
      place(sector(az), streetLight(), d, across(d, off)); lampAt(d, across(d, off), 1.18, 3.37);
    }
    // each crossing: a signal on either kerb, a hydrant on the far side
    for (const az of CROSSINGS) {
      for (const sd of [-1, 1]) {
        const off = sd * (KERB + 0.3), d = at(off, az - sd * 0.9 * uAz);
        place(sector(az), crossingSignal(), d, across(d, off));
      }
      const h = at(KERB + 0.55, az + 2.4 * uAz);
      if (!blocked(h)) place(sector(az), hydrant(), h, across(h, 1));
    }
    // each stop: a bin beside the shelter, a covered linkway leading away from it, a sign telling drivers it is coming
    const RS = labelAtlas(BUS_STOPS.map(s => ({ text: LL('前方：', 'Next: ') + s.name, bg: '#1f6f4a', fg: '#ffffff', border: '#ffffff', aspect: 3.4 })));
    BUS_STOPS.forEach((s, k) => {
      const root = sector(s.az);
      place(root, litterBin(), s.dir, s.facing, 1.7, 0.15);
      // as long as nothing is in the way, up to 4.4 units
      const len = [4.4, 3.2, 2.0].find(L => {
        for (let z = 1.5; z <= 0.7 + L + 0.3; z += 0.5) {
          const p = spot(s.dir, s.facing, 0, -z).dir;
          if (blocked(p, 0.35) || !['grass', 'forest', 'lot', 'lawn', 'path'].includes(ground(p))) return false;
        }
        return true;
      });
      if (len) {
        const c = spot(s.dir, s.facing, 0, -(0.7 + len / 2));
        place(root, linkway(len), c.dir, s.facing);
        for (let z = 0.7; z <= 0.7 + len + 0.01; z += 1) FURN_CLEAR.push(circle(spot(s.dir, s.facing, 0, -z).dir, 1.3));
      }
      const sd = at(-(KERB + 2.0), s.az + 9 * uAz);
      if (!blocked(sd, 0.4)) place(root, roadSign(RS.mesh(k, 1.9, 0.56)), sd, eastOf(sd));
    });
    SECT.forEach(g => bake(g));
  }
  const busG = live(bake(bus())); scene.add(busG);
  const BUS_TH = ROAD_TH - 0.93 * U, sinB = Math.sin(BUS_TH), busObs = [{ dir: new V3(), r: 0.75 * U }, { dir: new V3(), r: 0.75 * U }];
  obstacles.push(...busObs);
  const busS = { az: 40 * DEG, wait: 0 };
  const _rel = new V3(), _lat = new V3();
  anims.push((t, dt, pp) => {
    const dir = polar(BUS_TH, busS.az), fwd = new V3(Math.sin(busS.az), 0, -Math.cos(busS.az));
    let hold = false;
    if (pp) {
      _rel.copy(pp).sub(dir).multiplyScalar(R);
      const ahead = _rel.dot(fwd), side = Math.abs(_rel.dot(_lat.crossVectors(dir, fwd)));
      hold = ahead > 0 && ahead < 4.4 && side < 1.4;
    }
    if (busS.wait > 0) busS.wait -= dt;
    else if (!hold) {
      const prev = busS.az;
      busS.az = wrapA(busS.az - 4.2 * dt / (R * sinB));
      for (const s of BUS_STOPS) {
        const d0 = wrapA(prev - s.az), d1 = wrapA(busS.az - s.az);
        if (d0 > 0 && d1 <= 0 && d0 < 0.5) busS.wait = 3.2;
      }
    }
    orient(busG, dir, fwd);
    busObs[0].dir.copy(polar(BUS_TH, busS.az - 1.2 * U / sinB));
    busObs[1].dir.copy(polar(BUS_TH, busS.az + 1.2 * U / sinB));
  });
  // cars and taxis share the road with the bus, two lanes each way, keeping left; they wait for anyone crossing in front
  const LANES = [[-0.32, -1], [0.32, 1], [0.93, 1]];
  const cars = [[0, 20, 5.2], [0, 140, 5.2], [0, 260, 5.2], [1, 80, 5.0], [2, 200, 4.6], [1, 320, 5.0]].map(([ln, a, v], k) => {
    const g = live(bake(traffic(k))); scene.add(g);
    const ob = { dir: new V3(), r: 0.85 * U }; obstacles.push(ob);
    return { g, ob, ln, v, az: a * DEG, th: ROAD_TH + LANES[ln][0] * U, sg: LANES[ln][1], fwd: new V3() };
  });
  anims.push((t, dt, pp) => {
    for (const c of cars) {
      const sinT = Math.sin(c.th), dir = polar(c.th, c.az);
      c.fwd.set(-Math.sin(c.az) * c.sg, 0, Math.cos(c.az) * c.sg);
      let hold = false;
      if (pp) {
        _rel.copy(pp).sub(dir).multiplyScalar(R);
        const ahead = _rel.dot(c.fwd), side = Math.abs(_rel.dot(_lat.crossVectors(dir, c.fwd)));
        hold = ahead > 0 && ahead < 3.6 && side < 1.1;
      }
      if (!hold) for (const o of cars) {
        if (o === c || o.ln !== c.ln) continue;
        const gap = wrapA((o.az - c.az) * c.sg) * R * sinT;
        if (gap > 0 && gap < 3) { hold = true; break; }
      }
      if (!hold) c.az = wrapA(c.az + c.sg * c.v * dt / (R * sinT));
      orient(c.g, dir, c.fwd);
      c.ob.dir.copy(dir);
    }
  });

  // ----- a plane takes off from the runway every half minute -----
  const planeRoot = live(new THREE.Group()), plane = airliner('#2f6fb3');
  planeRoot.add(plane); scene.add(planeRoot);
  anims.push(t => {
    const cyc = t % 30;
    let dist = 0.8, h = 0, pitch = 0;
    if (cyc >= 3 && cyc < 10) { const k = cyc - 3; dist = 0.8 + 0.18 * k * k; }
    else if (cyc >= 10) { const k = cyc - 10; dist = 9.6 + 2.52 * k + 0.15 * k * k; h = 0.4 * k * k; pitch = Math.min(0.24, k * 0.16); }
    planeRoot.visible = h < 16;
    const at = spot(RUN_C, RUN_F, 0, -RUN_HALF + dist);
    orient(planeRoot, at.dir, at.facing, 0.58 + h);
    plane.rotation.x = -pitch;
  });

  // ----- water you can't walk into -----
  function shoreBlocks(W, n, rr) {
    const lo = W.r * (1 - 0.2);
    block(W.dir, lo * R - rr * 0.3);
    for (let i = 0; i < n; i++) {
      const an = i / n * Math.PI * 2, e = W.edge(an);
      const t = W.t1.clone().multiplyScalar(Math.cos(an)).addScaledVector(W.t2, Math.sin(an));
      const rho = e - rr * U;
      block(W.dir.clone().multiplyScalar(Math.cos(rho)).addScaledVector(t, Math.sin(rho)).normalize(), rr);
    }
  }
  shoreBlocks(BAY, 36, 0.95); shoreBlocks(MAC, 24, 0.8); shoreBlocks(JUR, 20, 0.7);
  // nobody wades: circles down the middle of both rivers wall them off, except where a bridge crosses
  const gap = p => BRIDGES.some(br => p.dot(br.c) > br.cosR && Math.abs(R * p.dot(br.b)) < br.W / 2 + RIVER_W * R && Math.abs(R * p.dot(br.a)) < 2);
  RIVER.forEach((p, i) => { if (i % 2 === 0 && (Math.PI - ang(p, NORTH)) > edgeAt(BAY, p) - 0.4 * U && !gap(p)) block(p, RIVER_W * R); });
  LOOP.forEach((p, i) => { if (i % 2 === 0 && !gap(p)) block(p, RIVER_W * R); });
  // the open water left beside each bridge is filled with small circles, so nobody slips past the rails into the river
  for (const br of BRIDGES) for (const s of [-1, 1]) for (const k of [0, 1, 2]) for (let u = -1.15; u <= 1.16; u += 0.46) {
    const v = s * (br.W / 2 + 0.3 + 0.45 * k);
    const d = br.c.clone().addScaledVector(br.a, u * U).addScaledVector(br.b, v * U).normalize();
    if (riverDist(d) < RIVER_W + 0.2 * U) block(d, 0.3);
  }

  // ----- trees, palms and rocks (instanced) -----
  const CLEAR = [
    ...NPCS.map(n => circle(polar(n.at[0], n.at[1]), 1.8)), ...BUS_STOPS.map(s => circle(s.dir, 2.8)), ...BUS_STOPS.map(s => circle(s.arrive, 2.6)),
    ...[2, 6, 10, 14].map(z => circle(spot(RUN_C, RUN_F, 0, RUN_HALF + z).dir, 2.8)), circle(START, 2), circle(WONDER.dir, 2.4), ...SITES.map(s => circle(s.door, 1.6)),
    ...FURN_CLEAR, ...otterLawn, ...bridgeClear,
  ];
  const growable = k => k === 'grass' || k === 'forest';
  function canGrow(d, m) {
    if (!growable(ground(d)) || CLEAR.some(cz => d.dot(cz.dir) > cz.c) || blocked(d, m)) return false;
    const t1 = tangentToward(d, Math.abs(d.y) > 0.99 ? new V3(1, 0, 0) : NORTH), t2 = new V3().crossVectors(d, t1);
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const q = d.clone().addScaledVector(t1, x * 0.9 * U).addScaledVector(t2, z * 0.9 * U).normalize();
      if (!growable(ground(q))) return false;
    }
    return true;
  }
  const SECTORS = Array.from({ length: 16 }, (_, i) => {
    const y = 1 - (i + 0.5) / 16 * 2, r = Math.sqrt(1 - y * y), p = i * 2.399963;
    return new V3(r * Math.cos(p), y, r * Math.sin(p));
  });
  const _sp = new V3();
  const sectorOf = pos => { let b = 0, bd = -2; const l = pos.length(); SECTORS.forEach((c, i) => { const d = c.dot(pos) / l; if (d > bd) { bd = d; b = i; } }); return b; };
  const buckets = {}, dm = new THREE.Object3D(), placed = [];
  // everything already standing that a crown of leaves could poke into: buildings, bridges, lamps (not what moves)
  let walls = null;
  const _c = new V3(), _r = new V3(), _ray = new THREE.Raycaster(), _pm = new THREE.Matrix4(), _t1 = new V3(), _t2 = new V3();
  function wallsNear(c, r) {
    if (!walls) {
      walls = []; scene.updateMatrixWorld(true);
      scene.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o === planet || o.material.transparent) return;
        for (let a = o; a; a = a.parent) if (a.userData.live) return;
        const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        const wc = g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), wr = g.boundingSphere.radius * _r.setFromMatrixScale(o.matrixWorld).x;
        if (wr < 25 && wc.length() > R - 3) walls.push({ o, c: wc, r: wr });
      });
    }
    return walls.filter(w => w.c.distanceTo(c) < w.r + r).map(w => w.o);
  }
  // would any part of this tree poke into something already standing? rays run sideways out of each part's middle
  function crowded(parts) {
    for (const p of parts) {
      if (p.geo === 'blob') continue;
      const g = TG[p.geo]; if (!g.boundingSphere) g.computeBoundingSphere();
      _pm.multiplyMatrices(dm.matrix, p.m);
      const r = g.boundingSphere.radius * Math.max(_r.setFromMatrixScale(_pm).x, _r.z) * 0.8;
      _c.copy(g.boundingSphere.center).applyMatrix4(_pm);
      // leaves low enough to brush the roof of the bus as it goes round the ring road
      const lift = _c.length() - R - g.boundingSphere.radius * _r.setFromMatrixScale(_pm).y * 0.8;
      if (lift < 2.5 && Math.abs(Math.acos(_c.y / _c.length()) - (ROAD_TH - 0.93 * U)) * R < r + 0.75) return true;
      const near = wallsNear(_c, r); if (!near.length) continue;
      const up = _r.copy(_c).normalize();
      _t1.set(0, 1, 0).cross(up); if (_t1.lengthSq() < 1e-6) _t1.set(1, 0, 0); _t1.normalize(); _t2.crossVectors(up, _t1);
      _ray.far = r;
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2;
        _ray.set(_c, new V3().copy(_t1).multiplyScalar(Math.cos(a)).addScaledVector(_t2, Math.sin(a)));
        if (_ray.intersectObjects(near, false).length) return true;
      }
    }
    return false;
  }
  function plant(kind, d, s, lift = 0, deep = false, solid = true) {
    s *= TREE_K;
    orient(dm, d, tangentToward(d, randDir(rnd)), lift);
    dm.scale.setScalar(s); dm.updateMatrix();
    const parts = treeParts(kind, rnd, deep, solid);
    if (crowded(parts)) return false;
    for (const p of parts) (buckets[p.geo] ||= []).push(new THREE.Matrix4().multiplyMatrices(dm.matrix, p.m), p.color);
    placed.push(d);
    if (solid) block(d, TREE_R[kind] * s);
    return true;
  }
  const spaced = (d, a) => !placed.some(p => p.dot(d) > Math.cos(a));
  // trees on Bukit Timah hill
  const bkF = tangentToward(LM.bukit, NORTH);
  for (let i = 0; i < 11; i++) {
    const rho = 1.0 + (i % 3) * 0.85, an = i * 2.3;
    plant(i % 3 ? 'round' : 'tall', spot(LM.bukit, bkF, Math.cos(an) * rho, Math.sin(an) * rho).dir, 0.8 + rnd() * 0.3, hillHeight(rho) - 0.15, true, false);
  }
  // the trees the districts asked for
  for (const [kind, d, sc] of EXTRA) plant(kind, d, sc);
  // rain trees line the ring road
  for (let i = 0; i < RT_N; i++) for (const side of [-1, 1]) {
    const d = polar(ROAD_TH + side * (ROAD_W + WALK_W + 0.6 * U), (i + (side > 0 ? 0.5 : 0)) / RT_N * Math.PI * 2);
    if (canGrow(d, 0.5) && spaced(d, 2.2 * U)) plant(i % 4 === 0 ? 'flame' : 'rain', d, 1.0 + rnd() * 0.2);
  }
  // rainforest round the reservoir and the hill
  for (let tries = 0, cap = placed.length + Math.round(120 * AREA); tries < 900 * AREA && placed.length < cap; tries++) {
    const z = FORESTS[tries % 3], d = spot(z.dir, tangentToward(z.dir, NORTH), (rnd() * 2 - 1) * z.r * R, (rnd() * 2 - 1) * z.r * R).dir;
    if (!canGrow(d, 0.3) || !spaced(d, 1.6 * U)) continue;
    const r = rnd();
    plant(r < 0.4 ? 'tall' : r < 0.75 ? 'round' : r < 0.9 ? 'rain' : 'bush', d, 0.9 + rnd() * 0.5, 0, true);
  }
  // everywhere else: palms near the bay, a garden-city mix elsewhere
  for (let tries = 0, cap = placed.length + Math.round(180 * AREA); tries < 2500 * AREA && placed.length < cap; tries++) {
    const d = randDir(rnd);
    if (!canGrow(d, 0.4) || !spaced(d, 2.1 * U)) continue;
    const th = ang(d, NORTH), r = rnd();
    const kind = th > 2.4 ? (r < 0.5 ? 'palm' : r < 0.62 ? 'travel' : r < 0.82 ? 'rain' : 'bush')
      : r < 0.26 ? 'round' : r < 0.46 ? 'rain' : r < 0.57 ? 'tall' : r < 0.66 ? 'palm' : r < 0.71 ? 'travel' : r < 0.79 ? 'flame' : r < 0.91 ? 'bush' : 'rock';
    plant(kind, d, 0.85 + rnd() * 0.45);
  }
  const blobMat = new THREE.MeshBasicMaterial({ color: '#1c2a14', map: blobTexture(), transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -0.3, polygonOffsetUnits: -0.3 });
  for (const [k, list] of Object.entries(buckets)) {
    const n = list.length / 2, geo = TG[k];
    let m = blobMat;
    if (k !== 'blob') {
      const look = TLOOK[k.replace(/\d$/, '')] || {};
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      m = natureMaterial(time, detailTex, R, { lo: look.lo ?? 1, hi: look.hi ?? 1, leaf: look.leaf || 0, amp: look.amp ?? 0.007, y0: bb.min.y, span: Math.max(0.01, bb.max.y - bb.min.y), side: look.double ? THREE.DoubleSide : THREE.FrontSide });
    }
    // one batch per region of the planet, so the far side and the shadow pass skip what they cannot see
    const parts = SECTORS.map(() => []);
    for (let i = 0; i < n; i++) parts[sectorOf(_sp.setFromMatrixPosition(list[i * 2]))].push(i);
    parts.forEach((ids, si) => {
      if (!ids.length) return;
      const im = new THREE.InstancedMesh(geo, m, ids.length);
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

  // grass tufts all over the lawns, in patches; split into chunks so the far side of the planet is skipped
  const NT = Math.round((LITE ? 7500 : 16000) * AREA), NC = Math.round(42 * AREA), trnd = rng(4242);
  const chunks = Array.from({ length: NC }, (_, i) => {
    const y = 1 - (i + 0.5) / NC * 2, r = Math.sqrt(1 - y * y), p = i * 2.399963;
    return { dir: new V3(r * Math.cos(p), y, r * Math.sin(p)), list: [], cols: [], far: 0 };
  });
  for (let tries = 0, n = 0; tries < NT * 4 && n < NT; tries++) {
    const d = randDir(trnd), k = ground(d);
    if (k !== 'grass' && k !== 'forest') continue;
    const patch = noise3(d.x * R * 0.35 + 3, d.y * R * 0.35, d.z * R * 0.35);
    if (trnd() > 0.15 + patch * patch * 1.4 || blocked(d, 0.1)) continue;
    orient(dm, d, tangentToward(d, randDir(trnd)), -0.02);
    dm.scale.setScalar((0.8 + trnd() * 0.7) * (k === 'forest' ? 1.2 : 1)); dm.updateMatrix();
    let best = chunks[0], bd = -2;
    for (const c of chunks) { const dd = c.dir.dot(d); if (dd > bd) { bd = dd; best = c; } }
    best.list.push(dm.matrix.clone());
    terrainColor(d, col).multiplyScalar(0.96 + trnd() * 0.14);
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

  // flowers
  const FLOWER = ['#f2efe6', '#e6c84f', '#d98fb0', '#9f8ad6', '#e58a6a', '#b48fe0'];
  const fMats = SECTORS.map(() => []), fGeo = sph(0.1, 6, 4), fMat = soft({ color: '#ffffff' });
  let fi = 0;
  for (let tries = 0; tries < 6000 * AREA && fi < 700 * AREA; tries++) {
    const d = randDir(rnd);
    if (ground(d) !== 'grass' || blocked(d, 0.1)) continue;
    orient(dm, d, tangentToward(d, randDir(rnd)), 0.08); dm.scale.setScalar(1); dm.updateMatrix();
    fMats[sectorOf(d)].push([dm.matrix.clone(), FLOWER[fi % FLOWER.length], d.clone()]);
    fi++;
  }
  fMats.forEach((list, si) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(fGeo, fMat, list.length);
    let far = 0;
    list.forEach(([m, c, d], j) => { im.setMatrixAt(j, m); im.setColorAt(j, col.set(c)); far = Math.max(far, ang(d, SECTORS[si])); });
    im.computeBoundingSphere(); im.boundingSphere.radius += 0.3;
    scene.add(im);
    cullable(im, SECTORS[si], 0.3, far * R + 0.3, 0.8);
  });

  // ----- collectible stars -----
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.16 : 0.38, an = i / 10 * Math.PI * 2 + Math.PI / 2;
    i ? starShape.lineTo(Math.cos(an) * r, Math.sin(an) * r) : starShape.moveTo(Math.cos(an) * r, Math.sin(an) * r);
  }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
  starGeo.center();
  const starMat = soft({ color: '#f5c542', emissive: '#8a5a00', emissiveIntensity: 0.45, roughness: 0.45, metalness: 0.25 });
  const stars = [];
  const WALK = new Set(['grass', 'forest', 'path', 'lot', 'lawn', 'promenade', 'sand']);
  for (let tries = 0; tries < 5000 * AREA && stars.length < Math.round(40 * AREA); tries++) {
    const d = randDir(rnd);
    if (ang(d, NORTH) < PLAZA + 1.5 * U || !WALK.has(ground(d)) || blocked(d, 0.8) || stars.some(s => s.dir.dot(d) > Math.cos(5.4 * U))) continue;
    const g = new THREE.Group();
    const inner = new THREE.Mesh(starGeo, starMat);
    inner.castShadow = true; inner.position.y = 1.0;
    g.add(inner);
    orient(g, d, tangentToward(d, randDir(rnd)));
    scene.add(g);
    stars.push({ dir: d, g, inner, alive: true, respawn: 0, k: stars.length * 1.7 });
  }

  // ----- clouds -----
  const cloudLayer = new THREE.Group();
  const cloudMat = mat('#f1f4f1', { emissive: '#dfe6e6', emissiveIntensity: 0.45, transparent: true, opacity: 0.72, depthWrite: false });
  cloudMat.userData.nightDim = true;   // clouds fade into the dark at night instead of glowing
  const cloudGeo = new THREE.IcosahedronGeometry(1.3, 2);
  for (let i = 0; i < Math.round(11 * AREA); i++) {
    const cl = new THREE.Group();
    const n = 3 + Math.floor(rnd() * 3);
    for (let j = 0; j < n; j++) {
      const s = new THREE.Mesh(cloudGeo, cloudMat);
      s.position.set((j - n / 2) * 1.4 + rnd() * 0.5, rnd() * 0.6, rnd() * 1.0);
      const k = 0.7 + rnd() * 0.6;
      s.scale.set(k, k * 0.7, k);
      cl.add(s);
    }
    const d = randDir(rnd);
    orient(cl, d, tangentToward(d, randDir(rnd)), 24 + rnd() * 6);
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
  for (const l of landmarks) for (const d of l.spots) WHERE_SPOTS.push({ dir: d, c: Math.cos(l.r + 2.5 * U), name: l.name });
  for (const s of BUS_STOPS) WHERE_SPOTS.push({ dir: s.dir, c: Math.cos(2.6 * U), name: LL(`${s.name}巴士站`, `${s.name} Bus Stop`) });

  function update(t, dt, pp) {
    for (const f of anims) f(t, dt, pp);
    for (const s of stars) {
      if (!s.alive && t > s.respawn) { s.alive = true; s.g.visible = true; }
      if (s.alive) { s.inner.rotation.y += dt * 2.2; s.inner.position.y = 1.0 + Math.sin(t * 2.4 + s.k) * 0.12; }
    }
    cloudLayer.rotation.y += dt * 0.01;
    lanterns.forEach((l, i) => {
      l.pivot.rotation.z = Math.sin(t * 1.5 + i) * 0.08;
      if (l.lit) { l.glow.material.opacity = 0.7 + Math.sin(t * 2 + i) * 0.25; l.m.emissiveIntensity = 0.75 + Math.sin(t * 2 + i) * 0.2; }
    });
    if (marker.visible) ring.scale.setScalar(1 + Math.sin(t * 6) * 0.12);
  }
  // hide whole districts that are round the back of the planet
  const _cd = new V3();
  function cull(camPos) {
    const dc = camPos.length(), beta = Math.acos(Math.min(1, R / dc));
    _cd.copy(camPos).divideScalar(dc);
    for (const k of cullables) k.obj.visible = k.dir.dot(_cd) > Math.cos(Math.min(Math.PI, (k.near ? Math.min(beta, k.near) : beta) + k.g));
  }
  function setLanterns(isLit) {
    lanterns.forEach(l => { l.lit = isLit(l.job.id); l.glow.visible = l.lit; l.m.emissiveIntensity = l.lit ? 0.8 : 0; });
  }

  return { lamps, planet, sites: [...sites, ...lmSites], obstacles, pickables, stars, marker, update, cull, setLanterns, treeMats, grove: LM.grove, landmarks, blockers, busStops: BUS_STOPS, treeTop: 10.4 };
}
