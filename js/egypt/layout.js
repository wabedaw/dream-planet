// Where things are on the Egypt planet. The Nile runs right round the planet through both poles: the Great Pyramid
// stands at the North Pole and the Valley of the Kings at the South Pole, both on the river's west bank, with Middle
// Egypt's green valley on the near side between them. Past Giza the river splits into its delta and runs out into the
// Mediterranean; past the Valley of the Kings it climbs on through Aswan to the High Dam and Lake Nasser. The Red Sea
// and Sinai lie east of the river, the Western Desert and its oases west of it, and on the far side, between the lake
// and the sea, there is open desert.
//
// Positions are (s, w): s units along the river's circle from the North Pole (down the near side to the South Pole at
// s = HALF and on up the far side; north of Giza s is negative) and w units west of that circle (east is negative).
// The river flows towards smaller s, so downstream is north. pos(s, west) is `west` units west of the Nile's middle;
// at(c, west, north) is a point some units west and downstream (north) of c. Facing north, west is on your left.
import * as THREE from '../three.js';
import { R, spot, tangentToward } from '../sphere.js';

const V3 = THREE.Vector3;
export const HALF = Math.PI * R, LOOP = 2 * HALF;
export const sw = (s, w = 0) => { const a = s / R, b = w / R, c = Math.cos(b); return new V3(Math.sin(a) * c, Math.cos(a) * c, Math.sin(b)); };
// s wraps round in the open desert between Lake Nasser and the Mediterranean
const S_CUT = -60;
export const sOf = d => { const s = Math.atan2(d.x, d.y) * R; return s < S_CUT ? s + LOOP : s; };
export const wOf = d => Math.asin(Math.max(-1, Math.min(1, d.z))) * R;
// downstream (north) along the ground at d
export const down = d => { const v = new V3(-d.y, d.x, 0); return v.lengthSq() > 1e-12 ? v.normalize() : new V3(1, 0, 0); };
export const northOf = down;
export const at = (c, west, north) => spot(c, down(c), west, north).dir;
export const thph = d => [Math.acos(Math.max(-1, Math.min(1, d.y))), Math.atan2(d.z, d.x)];
const bump = (x, c, r) => Math.exp(-(((x - c) / r) ** 2));
const plateau = (x, c, r) => Math.exp(-(((x - c) / r) ** 4));   // a bump with a flat top
const clamp01 = x => Math.max(0, Math.min(1, x));

// ---------- the Nile ----------
// its middle wanders a little; it is 18 units east of the Great Pyramid and 13 east of the Valley of the Kings
export const NILE_C = s => -15 - 3 * Math.cos(Math.PI * s / HALF) + 1.3 * Math.sin(0.12 * s) + 0.5 * (Math.sin(0.29 * s + 1.1) - Math.sin(1.1));
export const pos = (s, west = 0) => sw(s, NILE_C(s) + west);
export const westOf = d => wOf(d) - NILE_C(sOf(d));
export const NILE_W = 2.4;       // the river's half-width
export const APEX_S = -22;       // where it splits into the delta's two branches
export const DAM_S = 129.5;      // the Aswan High Dam
// below the dam the river opens out into a wide basin, the reservoir where Philae stands on its island (the temple was
// moved there, block by block, to keep it out of the water); the basin is an oval PHILAE_AS units long and PHILAE_AW
// wide each side of its middle, which is PHILAE_W units west of the river's
export const PHILAE_S = 122, PHILAE_W = -0.6, ISLAND_R = 4.6, PHILAE_AS = 5.8, PHILAE_AW = 7.4;
export const PHILAE = pos(PHILAE_S, PHILAE_W);
// Lake Nasser behind the dam, long from north to south
export const LAKE = pos(137.5, 0.3), LAKE_NS = 7.5, LAKE_EW = 4;
// Abu Simbel's two temples, cut into the cliff on the lake's west shore and looking out over it
export const ABU = at(LAKE, LAKE_EW + 4.8, 1);
// the delta: the river's two branches, from the apex out into the sea, as [s, w]
export const ROSETTA = [[APEX_S, NILE_C(APEX_S)], [-26, -15.6], [-30, -12.2], [-33.5, -8.8], [-36.5, -6.8], [-39, -6]];
export const DAMIETTA = [[APEX_S, NILE_C(APEX_S)], [-26, -20.8], [-29.5, -23.6], [-33, -25.8], [-37.5, -27]];

// ---------- the Mediterranean ----------
// a long sea lying across the river's circle beyond the delta, along the great circle s = S_MED from w = MED_W0 to
// MED_W1. medFront(w) is how far its southern shore, the coast of Egypt, is from that line (the delta pushes out into
// the sea, and Qaitbay stands on a broad headland); medBack(w) is its far shore. Both in units.
export const S_MED = -44, MED_W0 = -39, MED_W1 = 38, QB_W = 14;
const medEnd = w => Math.sqrt(clamp01((w - MED_W0) / 6) * clamp01((MED_W1 - w) / 6));
export const medFront = w => medEnd(w) * (8.4 + 0.5 * Math.sin(w * 0.31 + 0.5) + 0.35 * Math.sin(w * 0.77 + 1) - 1.6 * bump(w, -16, 9) - 3.4 * plateau(w, QB_W + 0.5, 6));
export const medBack = w => medEnd(w) * (6 + 0.6 * Math.sin(w * 0.23 + 2) + 0.4 * Math.sin(w * 0.6));
// the sea's line, and the way from it towards the land (towards larger s)
const MED_C = new V3(Math.sin(S_MED / R), Math.cos(S_MED / R), 0), MED_N = new V3(Math.cos(S_MED / R), -Math.sin(S_MED / R), 0);
// how far d is from the sea's line (positive on the land side) and where along it, both in units
export const medOf = d => [Math.asin(Math.max(-1, Math.min(1, d.dot(MED_N)))) * R, Math.atan2(d.z, d.dot(MED_C)) * R];
// the point `rho` units from the line, at w along it
export const medPt = (w, rho) => { const b = w / R, r = rho / R; return new V3(MED_C.x * Math.cos(b), MED_C.y * Math.cos(b), Math.sin(b)).multiplyScalar(Math.cos(r)).addScaledVector(MED_N, Math.sin(r)); };
// a point on the coast at w, `inland` units in from the shore (negative: out to sea)
export const coast = (w, inland = 0) => medPt(w, medFront(w) + inland);
export const BEACH_W = [19, 32];             // the beaches west of Alexandria

// ---------- Alexandria ----------
export const LIB = coast(5, 4.7);            // the Bibliotheca Alexandrina, looking out to sea
export const QAITBAY = coast(QB_W, 5.2);     // the fort on its headland, sea on three sides, its gate to the town
export const ALEX = coast(12, 9.4);          // the town, behind the library and the fort

// ---------- the Suez Canal, the Red Sea and Sinai, east of the river ----------
// the canal, from the sea at Port Said down to the top of the Red Sea, as [s, w]
export const SUEZ = [[-37, -34.6], [-31, -35.6], [-24, -37.4], [-16, -38.8], [-8, -40.4], [0, -42], [5.5, -43]];
export const SUEZ_VIEW = sw(-7, -38.4);     // a lookout on the canal's west bank
// Lake Timsah at Ismailia, halfway along the canal: the canal opens out eastwards into it by TIMSAH_W on each side, over
// about TIMSAH_R either way along it; the Suez dock is on its west shore, out of the ships' way
export const TIMSAH = sw(-11, -39.7), TIMSAH_W = 1.5, TIMSAH_R = 3.4;
// the canal's half-width at each of those points: it opens out at the bottom into the Gulf of Suez
export const SUEZ_W = [1.2, 1.2, 1.15, 1.1, 1.1, 1.1, 1.4];
// the Red Sea, carrying straight on from the canal, as [s, w] along its middle, with its half-width at each point
export const RED_SEA = [[12, -43.4], [20, -42.5], [32, -40.4], [46, -38.8], [60, -37.4], [74, -36.3], [88, -35.6]];
export const RED_W = [2.0, 2.8, 3.4, 3.5, 3.3, 2.7, 1.4];
export const REEF = sw(30, -39.3), RESORT = sw(31.5, -35.4);
export const SINAI = sw(-14, -50), SINAI_R = 5.5;

// ---------- Giza, round the North Pole ----------
// the Great Pyramid stands on the pole; the plateau is laid out round it (x west, z north), the other two pyramids
// in a line running away to the south-west, as at the real site
export const GIZA = sw(0, 0);
export const PYR = [
  { id: 'khufu', x: 0, z: 0, base: 12, h: 7.6 },
  { id: 'khafre', x: 14, z: -10.5, base: 11.2, h: 7.3 },
  { id: 'menkaure', x: 20.5, z: -21.5, base: 5.6, h: 3.7 },
].map(p => ({ ...p, dir: at(GIZA, p.x, p.z) }));
// three little queens' pyramids beside the Great Pyramid
export const QUEENS = [-3.4, 0, 3.4].map(z => at(GIZA, -8.7, z));
export const SPHINX = at(GIZA, -2.5, -15);
// Obelisk Plaza, north of the pyramids: eight obelisks, one for each career, light up as you graduate
export const PLAZA_C = at(GIZA, 2, 19.5), PLAZA_R = 4;
// every explorer starts between the plaza and the Great Pyramid, looking at it
export const START = at(GIZA, 1, 10.8);
export const START_LOOK = GIZA;
// the Wonder Door: on the sand to the right of the start, a little ahead, turned to greet the explorer
export const WONDER = (() => {
  const f = tangentToward(START, GIZA), dir = spot(START, f, -2.8, 1.6).dir;
  return { dir, facing: tangentToward(dir, spot(START, f, 0, -4).dir) };
})();
// the fireworks: the stand west of the plaza, rockets from three pads round the Great Pyramid, bursting over it
export const SHOW = { spot: at(GIZA, 9.5, 12.5), mid: at(GIZA, 0, 2), pads: [at(GIZA, -3.6, 8.6), at(GIZA, 8.8, -1.5), at(GIZA, -1.2, -8.8)] };

// ---------- Cairo, across the river from Giza ----------
export const CAIRO = pos(1.5, -9.8);
export const CITADEL = pos(8, -11.5), CAIRO_TOWER = pos(-2.5, -4.7), BAZAAR = pos(-4.5, -12.5);

// ---------- Luxor and the Valley of the Kings, round the South Pole ----------
export const DIG_AT = sw(HALF, 0);
export const KARNAK = pos(86, -11), LUXOR = pos(99, -7.4), MEMNON = pos(95.5, 6.8), BALLOONS = pos(98.5, 9);
// the Theban hills round the Valley of the Kings, open towards the river
export const HILLS = sw(100.5, 7.5), HILLS_R = 9;
// Aswan: the town on the east bank, the Nubian village on the west bank, Philae and the dam upriver
export const ASWAN = pos(115, -7.6), NUBIAN = pos(115.5, 6.8);
// the desert roads round the High Dam, as [s, units west of the river's middle]. The dam's road comes down a ramp at
// each end (ROAD_RAMP units long, past the dam's DAM_LEN); on the west it bends north to the Benban Solar Park's door,
// and the ring road leaves it at RING_FROM to run south behind Abu Simbel, round the far end of Lake Nasser and back
// up the east shore to the dam, carrying on north as Aswan's road into town. A short road leads to Abu Simbel's dock.
export const DAM_LEN = 14, ROAD_RAMP = 2.2;
export const ROADS = {
  solar: [[DAM_S, 9.2], [DAM_S, 10.4], [128.7, 12.4], [127, 14.2], [124.8, 15.1], [122.8, 14.1], [121.3, 13.2]],
  ring: [[127.8, 13.6], [129.4, 15.6], [131.8, 17.3], [135.3, 18], [139.5, 18], [143.4, 17.4], [146.5, 15.7], [148.8, 12.7], [150.1, 8.6], [150.6, 4], [150.6, -1], [150.1, -5.3], [148.5, -8.5], [145.9, -10.3], [142, -10.9], [137.5, -11], [133.4, -10.8], [130.8, -10.6], [DAM_S, -10.6]],
  link: [[DAM_S, -9.2], [DAM_S, -10.6]],
  aswan: [[DAM_S, -10.6], [127.6, -10.6], [124.6, -10.8], [121.6, -10.9], [119.4, -10.3], [118.2, -9.4]],
  abu: [[146.3, 15.9], [145.3, 13.6], [144.3, 11.7]],
};

// ---------- the Western Desert ----------
export const SIWA = sw(16, 38.5), BAHARIYA = sw(36, 26), WHITE = sw(58, 23);
// the Great Sand Sea, round the planet's westernmost point
export const SAND_SEA = new V3(0, 0, 1), SAND_R = 14;
// little oases out in the desert: [s, w, radius]
export const OASES_S = [[70, 12, 3], [86, 23, 2.7], [42, 34.5, 2.6], [48, -29.5, 2.4], [-55.9, 5.7, 2.8], [131, 34, 2.8]];

// ---------- the eight careers ----------
export const SITE_AT = {
  museum: { dir: at(GIZA, -9.5, 14.5), look: PLAZA_C },          // Grand Egyptian Museum, between the plateau and the river
  scribe: { dir: LIB, look: coast(5, -10) },                       // Bibliotheca Alexandrina, facing the sea
  dig: { dir: DIG_AT, look: pos(HALF, 0) },                        // Valley of the Kings, on the South Pole, facing the river
  solar: { dir: pos(120.5, 19), look: pos(120.5, 0) },             // Benban Solar Park, in the desert west of Aswan
  canal: { dir: sw(-19.5, -32.6), look: CAIRO },                   // the pilot station on the canal's west bank, its door towards Cairo
  farm: { dir: at(SIWA, 6, 3.5), look: at(SIWA, 0, 9.5) },         // the farm on Siwa's north-west edge, among the palms
  vet: { dir: pos(47, 10.5), look: pos(47, 0) },                   // the animal hospital beside the fields on the west bank, in Middle Egypt
  reef: { dir: sw(68, -28.4), look: pos(68, 0) },                  // the marine station near the Red Sea shore, its door to the land
};

// bridges over the river and the delta's branches, as s along the river (or along the branch)
export const CROSSINGS = { cairo: -5.5, minya: 57, luxor: 101.5, rosetta: -30, damietta: -29.5 };
// the felucca docks along the river: [s, side] (side 1 is the west bank)
export const RIVER_DOCKS = { giza: [-10.5, 1], cairo: [3.5, -1], minya: [44.5, 1], luxor: [92.5, -1], valley: [105, 1], aswan: [112.5, -1] };

// where the people you can chat to stand
export const NPC_AT = {
  camel: at(GIZA, 10.5, 4), captain: pos(91.5, -4.2), pilot: pos(100, 6.5), spice: pos(-1.2, -13), farmer: at(SIWA, -3.4, -1.8),
};

export { V3 };
