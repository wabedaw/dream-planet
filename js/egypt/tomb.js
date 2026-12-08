// Inside the Great Pyramid of Khufu, laid out from its measured plan in metres: x east, y up from the base, z north,
// with the passages running north–south 7.3 m east of the middle. You come in by the robbers' tunnel, as visitors do
// today, and from there go up the Ascending Passage past the granite plugs, along to the Queen's Chamber, up the Grand
// Gallery and through the antechamber to the King's Chamber; or down the Descending Passage to the unfinished chamber
// deep in the rock, and up it to the original entrance. The pyramid is glass and every passage and room is an open
// box drawn from the inside (BackSide), so whichever way the camera looks, the near walls drop away and you see in.
// Nine places tell what was found there. The explorer walks the passages as a graph: the joystick or the arrow keys
// pick the way that runs that direction on screen, and a tap (or "Take me there") walks to a place.
import * as THREE from '../three.js';
import { soft } from '../toon.js';
import { canvasTex } from '../builds.js';
import { rng } from '../sphere.js';
import { state, save } from '../state.js';
import { sfx } from '../audio.js';
import { LL } from '../i18n.js';

const V3 = THREE.Vector3, PI = Math.PI;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const v = (x, y, z) => new V3(x, y, z);
const angTo = (a, b) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return d; };
const UP = v(0, 1, 0);

// ---------- the plan (metres) ----------
const HB = 115.2, HT = 146.6;            // half the base and the original height
const PX = 7.3;                          // the plane of the passages, east of the middle
const PW = 1.05;                         // the passages' width
const deg = d => d * PI / 180;
// the Descending Passage: from the original entrance, 17 m up the north face, down at about 26.5° into the bedrock
const DS = Math.sin(deg(26.5)), DC = Math.cos(deg(26.5));
const desc = u => v(PX, 17 - u * DS, 101.8 - u * DC);
// the Ascending Passage branches off it 28 m in and climbs at about 26° for 39.3 m
const AS = Math.sin(deg(26.1)), AC = Math.cos(deg(26.1)), J1 = desc(28);
const asc = u => v(PX, J1.y + u * AS, J1.z - u * AC);
const J2 = asc(39.3);
// the Grand Gallery goes on up from its top, 46.7 m to the Great Step
const GS = 20.3 / 46.68, GC = Math.sqrt(1 - GS * GS);
const gal = u => v(PX, J2.y + u * GS, J2.z - u * GC);
const G1 = gal(46.68), GAL_END = (J2.z + 2.1) / GC;
const KC_Y = 43.0, QC_Y = 21.2, SC_Y = -30;
// the robbers' tunnel: in at the middle of the north face 7 m up, 27 m south, then a turn east to the Ascending
// Passage just above the plugs (and a side way into the Descending Passage)
const T0 = v(0, 7, 108.6), T1 = v(0, 7, 82.6), M2 = asc(6.2), D24 = desc(24);

// the walkable ways, each a line of points; zone names the stretch for the "where am I" label
const ZONES = {
  tunnel: LL('盗洞', "Robbers' Tunnel"), desc: LL('下降通道', 'Descending Passage'), asc: LL('上升通道', 'Ascending Passage'),
  hp: LL('水平通道', 'Horizontal Passage'), queen: LL('王后墓室', "Queen's Chamber"), gallery: LL('大走廊', 'Grand Gallery'),
  ante: LL('前厅', 'Antechamber'), king: LL('国王墓室', "King's Chamber"), pit: LL('地下墓室', 'Subterranean Chamber'),
};
const QC1 = v(4.9, QC_Y, 0.2), KC1 = v(2.8, KC_Y, -11.5), SC1 = v(1.6, SC_Y, -5.3);
const ANT = v(PX, KC_Y, -4.9), GS1 = v(PX, KC_Y, -1.7), TA = v(0, 7, 103);
const WAYS = [
  ['tunnel', [T0, TA, v(0, 7, 93), T1, M2]],
  ['tunnel', [T1, D24]],
  ['desc', [D24, desc(12), desc(3), desc(1.2)]],
  ['desc', [D24, J1, desc(45), desc(65), desc(85), desc(105)]],
  ['pit', [desc(105), v(PX, -29.85, -1.1), SC1]],
  ['asc', [M2, asc(14), asc(26), J2]],
  ['hp', [J2, v(PX, J2.y, 25), v(PX, J2.y, 8.2), v(PX, QC_Y, 7.8), v(PX, QC_Y, 2.6)]],
  ['queen', [v(PX, QC_Y, 2.6), QC1]],
  ['gallery', [J2, gal(12), gal(24), gal(36), G1, v(PX, KC_Y, -0.95), GS1]],
  ['ante', [GS1, v(PX, KC_Y, -2.6), ANT, v(PX, KC_Y, -7.2)]],
  ['king', [v(PX, KC_Y, -7.2), v(PX, KC_Y, -9.6), KC1]],
];

// the nine places, in the order a visit takes them
const SPOTS = [
  { id: 'tunnel', at: TA, icon: '⛏️', h: '+7 m', name: LL('盗洞', "The Robbers' Tunnel"), where: LL('今天的入口 · 离地约 7 米', "Today's way in · about 7 m up"),
    text: LL('金字塔真正的入口藏得很好，后来的人找不到。传说大约公元 820 年，哈里发马蒙派工人在北面正中间往里凿，凿了大约 27 米才拐个弯，碰上真正的通道。今天的游客就是从这条“盗洞”走进去的。',
      "The pyramid's real entrance was so well hidden that later people could not find it. The story goes that around AD 820, workers sent by the Caliph al-Ma'mun dug straight into the middle of the north face. After about 27 metres they turned and broke into the real passages. Visitors still walk in through this tunnel today."),
    fact: LL('金字塔大约用了 230 万块石头，原来高约 146.6 米。之后将近 4000 年里，人们造的东西都没有它高。', 'It is made of about 2.3 million stone blocks and was first about 146.6 metres tall. For nearly 4,000 years, nothing people built was taller.'),
    look: { at: v(0, 7.8, 100), dist: 10, yaw: 0.55, pitch: 0.25 } },
  { id: 'plugs', at: M2, icon: '🧱', h: '+7 m', name: LL('花岗岩封石', 'The Granite Plugs'), where: LL('上升通道的底端', 'Bottom of the Ascending Passage'),
    text: LL('往下看！上升通道的下端塞着三块大花岗岩，把路堵得严严实实。金字塔造好以后，工人让它们顺着斜坡滑下来，封住去墓室的路。盗洞的工人敲不动坚硬的花岗岩，只好从旁边比较软的石灰岩里绕了过去。',
      'Look down! Three big granite blocks are jammed in the bottom of the Ascending Passage. When the pyramid was finished, they were slid down the slope to seal the way to the burial chamber. The tunnel diggers could not break the hard granite, so they cut around it through the softer limestone.'),
    fact: LL('上升通道长约 39 米，坡度大约 26 度，和下降通道差不多一样陡。', 'The Ascending Passage is about 39 metres long and climbs at about 26 degrees, almost exactly as steep as the Descending Passage.'),
    look: { at: asc(2.6), dist: 7, yaw: 0.9, pitch: 0.35 } },
  { id: 'queen', at: QC1, icon: '👑', h: '+21 m', name: LL('王后墓室', "The Queen's Chamber"), where: LL('金字塔正中间 · 离地约 21 米', 'In the very middle · about 21 m up'),
    text: LL('它叫“王后墓室”，可是这里从来没有埋过王后，这个名字是后来的人起的。屋顶是尖尖的人字形，最高处约 6.3 米；东墙上有一个约 4.7 米高、一层层往里收的壁龛。',
      "It is called the Queen's Chamber, but no queen was ever buried here: later visitors gave it that name. Its roof is pointed like a tent, about 6.3 metres high at the top, and the east wall has a tall niche, about 4.7 metres high, that narrows in steps."),
    fact: LL('墙上有两条只有约 20 厘米宽的细管道。1993 年，一个小机器人爬进南边那条，在 60 多米深的地方发现了一扇带两个铜钉的小石门！', 'Two narrow shafts, only about 20 centimetres wide, lead out of its walls. In 1993 a little robot crawled more than 60 metres up the southern one and found a small stone door with two copper pins!'),
    look: { at: v(5.2, QC_Y + 2.4, 0), dist: 11, yaw: PI - 0.5, pitch: 0.18 } },
  { id: 'gallery', at: gal(24), icon: '🏛️', h: '+32 m', name: LL('大走廊', 'The Grand Gallery'), where: LL('往上通向国王墓室', 'The way up to the King\'s Chamber'),
    text: LL('大走廊长约 47 米、高约 8.6 米，是金字塔里最壮观的地方。两边的墙一层层往里收，像倒过来的台阶，所以顶上只要用窄窄的石板就能盖住。',
      'The Grand Gallery is about 47 metres long and 8.6 metres high, the grandest space in the pyramid. Its walls step inwards layer by layer, like upside-down stairs, so that narrow stone slabs can roof it.'),
    fact: LL('2017 年，科学家用宇宙射线产生的小粒子“缪子”给金字塔“拍 X 光”，发现大走廊上方还有一个至少 30 米长的空间，叫“大空洞”。到现在还没有人进去过！', 'In 2017, scientists used tiny particles called muons, made by cosmic rays from space, to "X-ray" the pyramid. They found an empty space at least 30 metres long above the Grand Gallery: the Big Void. Nobody has been inside it yet!'),
    look: { at: gal(24).add(v(0, 2.5, 0)), dist: 13, yaw: PI / 2 - 0.12, pitch: 0.42 } },   // looking up the gallery from its foot
  { id: 'relieve', at: GS1, icon: '✍️', h: '+43 m', name: LL('五间减压室', 'Five Relieving Chambers'), where: LL('国王墓室的上方', 'Above the King\'s Chamber'),
    text: LL('抬头看！国王墓室上面叠着五间低矮的小房间，可以分散上面石头的重量。人们在 1763 年和 1837 年找到了它们。墙上留着建造者用红颜料写的记号，有胡夫的名字，也有工人队伍的名字。',
      "Look up! Five low rooms are stacked above the King's Chamber to spread the weight of the stone above it. They were found in 1763 and 1837. The builders left marks in red paint on their walls, including Khufu's name and the names of their work gangs."),
    fact: LL('这些记号告诉我们，金字塔是由一支支有组织的工人队伍建成的。他们还给自己的队伍起名字，比如“胡夫的朋友们”。', 'Marks like these tell us that organised teams of workers built the pyramid. The teams even had names, such as "Friends of Khufu".'),
    look: { at: v(2.6, 54.5, -11.5), dist: 30, yaw: 0.35, pitch: 0.1 } },
  { id: 'ante', at: ANT, icon: '🔒', h: '+43 m', name: LL('前厅', 'The Antechamber'), where: LL('国王墓室门前', "Just before the King's Chamber"),
    text: LL('进国王墓室前，要先弯腰钻过一间小小的前厅。两边墙上有竖着的槽，原来可以放下三块厚厚的石板，像闸门一样把门口封住，挡住盗墓贼。',
      "Before the King's Chamber you duck through a small antechamber. Grooves run up its walls where three thick stone slabs could drop like gates, sealing the doorway against robbers."),
    fact: LL('前厅两头的低矮通道只有约 1.1 米高，大人要弯腰，可是你刚好能站直走过去！', 'The low passages at each end are only about 1.1 metres high. Grown-ups have to bend down, but you can walk straight through!'),
    look: { at: v(PX, KC_Y + 1.6, -4.9), dist: 8, yaw: 0.6, pitch: 0.25 } },
  { id: 'king', at: KC1, icon: '⚱️', h: '+43 m', name: LL('国王墓室', "The King's Chamber"), where: LL('离地约 43 米', 'About 43 m up'),
    text: LL('国王墓室长约 10.5 米、宽约 5.2 米、高约 5.8 米，墙壁全部用红色花岗岩砌成。这些花岗岩是从八百多公里外的阿斯旺，顺着尼罗河用船运来的！西头放着一口没有盖子的花岗岩石棺，胡夫的木乃伊很早以前就不见了。',
      "The King's Chamber is about 10.5 metres long, 5.2 metres wide and 5.8 metres high, and it is lined with red granite. The granite came by boat down the Nile from Aswan, more than 800 kilometres away! A lidless granite coffin stands at the west end. Khufu's mummy disappeared long, long ago."),
    fact: LL('屋顶是 9 根巨大的花岗岩横梁，有的重达 80 吨，比 10 头大象还重！两条细管道从墙上一直通到金字塔外面。', 'The ceiling is nine huge granite beams. Some weigh up to 80 tonnes, more than ten elephants! Two narrow shafts run from its walls all the way to the outside of the pyramid.'),
    look: { at: v(2.6, KC_Y + 2.2, -11.5), dist: 14, yaw: 0.45, pitch: 0.28 } },
  { id: 'entrance', at: desc(3), icon: '🚪', h: '+17 m', name: LL('原来的入口', 'The Original Entrance'), where: LL('北面 · 离地约 17 米', 'North face · about 17 m up'),
    text: LL('这里才是金字塔真正的入口，在北面离地约 17 米的地方，比正中间偏东一点。门的上方有两对斜靠在一起的巨石，像屋顶一样，帮忙承受上面的重量。',
      'This is the pyramid\'s real entrance, on the north face about 17 metres up and a little east of the middle. Above it, two pairs of huge stones lean together like a roof to carry the weight above.'),
    fact: LL('2023 年，科学家把一根细细的摄像头伸进石缝，看到这些巨石后面藏着一条约 9 米长的密封走廊！', 'In 2023, scientists pushed a thin camera through a gap and saw a sealed corridor about 9 metres long hidden behind these stones!'),
    look: { at: v(PX, 19.2, 96.5), dist: 14, yaw: 0.7, pitch: 0.2 } },
  { id: 'pit', at: SC1, icon: '🕳️', h: '−30 m', name: LL('地下墓室', 'The Subterranean Chamber'), where: LL('地面以下将近 30 米', 'Nearly 30 m underground'),
    text: LL('顺着下降通道一直往下走大约 105 米，就到了金字塔下面的岩石深处。这间墓室是直接在基岩里凿出来的，长约 14 米、宽约 8 米，可是一直没有完工：地面坑坑洼洼，还有一个深坑和一条走不通的小通道。也许建造者中途改了主意。',
      'Follow the Descending Passage down about 105 metres and you are deep in the rock under the pyramid. This room was cut straight into the bedrock. It is about 14 metres long and 8 metres wide, but it was never finished: the floor is lumpy, and there is a deep pit and a little passage that goes nowhere. Maybe the builders changed their plans.'),
    fact: LL('下降通道只有约 1 米宽、1.2 米高，坡度大约 26 度，一路斜着往下，就像一条超长的滑梯。', 'The Descending Passage is only about 1 metre wide and 1.2 metres high, and it slopes down at about 26 degrees all the way, like a giant slide.'),
    look: { at: v(0.8, SC_Y + 1.6, -5.3), dist: 15, yaw: 0.5, pitch: 0.3 } },
];
const EXIT_NAME = LL('出口', 'Way out');

// ---------- textures ----------
function speckle(x, w, h, r, n, col, s = 2) { x.fillStyle = col; for (let i = 0; i < n; i++) x.fillRect(r() * w, r() * h, s * (0.5 + r()), s * (0.5 + r())); }
const T_LIME = () => canvasTex(256, 256, (x, w, h) => {
  const r = rng(11);
  x.fillStyle = '#ead7ad'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const y0 = i * h / 4;
    let u = -r() * 90;
    while (u < w) {
      const L = 70 + r() * 90;
      x.fillStyle = `rgba(${150 + r() * 60 | 0},${120 + r() * 40 | 0},${70 + r() * 30 | 0},${0.06 + r() * 0.1})`; x.fillRect(u, y0, L, h / 4);
      x.fillStyle = 'rgba(120,92,56,0.55)'; x.fillRect(u, y0, 3, h / 4);
      u += L;
    }
    x.fillStyle = 'rgba(120,92,56,0.55)'; x.fillRect(0, y0, w, 3);
  }
  speckle(x, w, h, r, 900, 'rgba(110,80,40,0.12)');
}, true);
const T_GRAN = () => canvasTex(256, 256, (x, w, h) => {
  const r = rng(23);
  x.fillStyle = '#c27a68'; x.fillRect(0, 0, w, h);
  speckle(x, w, h, r, 1600, 'rgba(60,30,28,0.5)', 3);
  speckle(x, w, h, r, 900, 'rgba(250,220,210,0.45)', 3);
  speckle(x, w, h, r, 500, 'rgba(150,70,60,0.6)', 5);
  x.fillStyle = 'rgba(70,35,30,0.45)'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); x.fillRect(w / 2, h / 2, 3, h / 2);
}, true);
const T_ROCK = () => canvasTex(256, 256, (x, w, h) => {
  const r = rng(37);
  x.fillStyle = '#b39572'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${90 + r() * 70 | 0},${70 + r() * 50 | 0},${45 + r() * 30 | 0},0.18)`; x.beginPath(); x.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, PI * 2); x.fill(); }
  for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(70,50,30,0.25)'; x.lineWidth = 1.5; x.beginPath(); const a = r() * w, b = r() * h; x.moveTo(a, b); x.lineTo(a + 14 + r() * 20, b + (r() - 0.5) * 8); x.stroke(); }
  speckle(x, w, h, r, 700, 'rgba(60,40,20,0.2)');
}, true);
// red builders' marks on a granite wall: lines, a cartouche with signs in it, gang marks
const T_MARKS = () => canvasTex(512, 128, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  x.strokeStyle = 'rgba(178,52,34,0.85)'; x.fillStyle = 'rgba(178,52,34,0.85)'; x.lineWidth = 5; x.lineCap = 'round';
  x.beginPath(); x.ellipse(130, 64, 34, 52, 0, 0, PI * 2); x.stroke();
  x.beginPath(); x.moveTo(98, 116); x.lineTo(162, 116); x.stroke();
  x.beginPath(); x.arc(130, 34, 9, 0, PI * 2); x.fill();
  x.beginPath(); x.moveTo(114, 62); for (let i = 0; i < 4; i++) x.lineTo(118 + i * 8, i % 2 ? 56 : 68); x.stroke();
  x.beginPath(); x.moveTo(120, 88); x.lineTo(140, 88); x.moveTo(130, 80); x.lineTo(130, 96); x.stroke();
  for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(230 + i * 16, 30); x.lineTo(230 + i * 16, 100); x.stroke(); }
  x.beginPath(); x.moveTo(340, 40); x.lineTo(380, 40); x.lineTo(360, 90); x.closePath(); x.stroke();
  x.beginPath(); x.moveTo(410, 60); x.quadraticCurveTo(440, 20, 470, 60); x.quadraticCurveTo(440, 100, 410, 60); x.stroke();
});
const sky = () => canvasTex(2, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1c2440'); g.addColorStop(0.45, '#4a3d58'); g.addColorStop(0.62, '#b9825a'); g.addColorStop(0.7, '#6a4a34'); g.addColorStop(1, '#22160f');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
// texture coordinates from the geometry's own size, one repeat every s metres, so a long passage doesn't stretch it
function worldUV(geo, s = 2.6) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
    if (ax >= ay && ax >= az) uv.setXY(i, Z / s, Y / s); else if (ay >= az) uv.setXY(i, X / s, Z / s); else uv.setXY(i, X / s, Y / s);
  }
  uv.needsUpdate = true;
  return geo;
}
// turn obj so its z runs from a to b and its x stays level (walls stand upright, floors follow the slope)
const _m4 = new THREE.Matrix4();
function orientAlong(obj, a, b) {
  const d = new V3().subVectors(b, a).normalize(), x = new V3().crossVectors(UP, d);
  if (x.lengthSq() < 1e-8) x.set(1, 0, 0);
  x.normalize();
  obj.quaternion.setFromRotationMatrix(_m4.makeBasis(x, new V3().crossVectors(d, x), d));
}

export function createTomb(ctx) {
  const { camera, player } = ctx;
  const scene = new THREE.Scene();
  scene.background = sky();
  scene.add(new THREE.HemisphereLight('#fff1d8', '#5a4634', 1.35));
  const key = new THREE.DirectionalLight('#ffe4bd', 1.0);
  key.position.set(70, 140, 50);
  scene.add(key);
  const torch = new THREE.PointLight('#ffd08f', 26, 18, 1.5);
  scene.add(torch);

  const TEX = { lime: T_LIME(), gran: T_GRAN(), rock: T_ROCK() };
  const TINT = { lime: '#fff4dc', gran: '#ffd2c6', rock: '#f2dcc0' };
  const inner = kind => soft({ map: TEX[kind], color: TINT[kind], side: THREE.BackSide });
  const solid = (kind, color) => soft({ map: TEX[kind], color: color || TINT[kind] });
  const HIDE = new THREE.MeshBasicMaterial({ visible: false, side: THREE.BackSide });
  const walkOn = [], fades = [];
  const fade = (mesh, mats) => { fades.push({ mesh, mats, op: 1, box: new THREE.Box3() }); };

  // a passage: an open box from a to b (the middle of its floor), w wide and h high, drawn from the inside
  function tube(a, b, w, h, kind, { cap0 = false, cap1 = false, walk = true } = {}) {
    const L = a.distanceTo(b), m = inner(kind), mesh = new THREE.Mesh(worldUV(new THREE.BoxGeometry(w, h, L)), [m, m, m, m, cap1 ? m : HIDE, cap0 ? m : HIDE]);
    orientAlong(mesh, a, b);
    mesh.position.copy(a).add(b).multiplyScalar(0.5).addScaledVector(v(0, 1, 0).applyQuaternion(mesh.quaternion), h / 2);
    scene.add(mesh);
    if (walk) walkOn.push(mesh);
    fade(mesh, [m]);
    return mesh;
  }
  // a room: an open box from the inside
  function room(x0, x1, y0, y1, z0, z1, kind, walk = true) {
    const m = inner(kind), mesh = new THREE.Mesh(worldUV(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)), m);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    scene.add(mesh);
    if (walk) walkOn.push(mesh);
    fade(mesh, [m]);
    return mesh;
  }
  // a solid block (plugs, the Great Step, the coffin...)
  function block(w, h, d, mat, x, y, z, ry = 0) {
    const mesh = new THREE.Mesh(worldUV(new THREE.BoxGeometry(w, h, d), 1.4), mat);
    mesh.position.set(x, y, z); mesh.rotation.y = ry;
    scene.add(mesh);
    return mesh;
  }
  // a thin dark line through the masonry: the shafts
  function shaft(pts, w = 0.3, color = '#4a3626') {
    const mat = soft({ color });
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], mesh = new THREE.Mesh(new THREE.BoxGeometry(w, w, a.distanceTo(b)), mat);
      orientAlong(mesh, a, b); mesh.position.copy(a).add(b).multiplyScalar(0.5);
      scene.add(mesh);
    }
  }

  // ----- the robbers' tunnel, rough and wide -----
  tube(v(0, 7, 110.4), T1, 1.6, 1.95, 'rock', { cap1: true });
  tube(T1, M2, 1.45, 1.8, 'rock');
  tube(T1, D24, 1.2, 1.6, 'rock');
  // ----- the Descending Passage: dressed limestone through the masonry, then cut rock -----
  tube(desc(0), desc(38), PW, 1.2, 'lime');
  tube(desc(38), desc(105), PW, 1.2, 'rock');
  tube(desc(105), v(PX, -29.85, -1.1), 0.95, 1.0, 'rock');
  // the iron grille across the original entrance
  {
    const gm = soft({ color: '#3b3530' }), c = desc(1.0);
    for (let i = -2; i <= 2; i++) block(0.05, 1.45, 0.05, gm, c.x + i * 0.22, c.y + 0.7, c.z);
    for (const y of [0.15, 0.75, 1.35]) block(1.05, 0.05, 0.05, gm, c.x, c.y + y, c.z);
  }
  // the two pairs of leaning stones over the entrance, and the corridor found behind them in 2023
  {
    const cm = solid('lime', '#f6e7c5');
    for (let p = 0; p < 2; p++) for (const sd of [-1, 1]) {
      const s = block(2.5, 0.75, 1.1, cm, PX + sd * 0.82, 19.2 + p * 0.55, 99.3 - p * 1.25);
      s.rotation.z = -sd * 0.72;
    }
  }
  // the Subterranean Chamber, cut into the bedrock and never finished, with its pit and a passage to nowhere
  room(PX - 13.6, PX + 0.5, SC_Y, SC_Y + 4.1, -9.5, -1.1, 'rock');
  tube(v(1.8, SC_Y + 0.4, -9.5), v(1.8, SC_Y + 0.4, -25.5), 0.75, 0.75, 'rock', { cap1: true, walk: false });
  {
    const lm = solid('rock', '#c6a882'), r = rng(5);
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + r() * 0.9, 0), lm);
      g.position.set(-5.5 + r() * 5, SC_Y + 0.2 + r() * 0.5, -8.6 + r() * 6.6); g.scale.y = 0.45 + r() * 0.6; g.rotation.set(r() * 3, r() * 3, r() * 3);
      scene.add(g);
    }
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), soft({ color: '#1c130c' }));
    pit.rotation.x = -PI / 2; pit.position.set(-1.4, SC_Y + 0.02, -6.6); scene.add(pit);
  }
  // ----- the Ascending Passage, with the three granite plugs still in its foot -----
  tube(J1, J2, PW, 1.2, 'lime');
  {
    const pm = solid('gran'), runs = [[0.15, 1.72], [1.8, 3.47], [3.55, 4.55]];
    for (const [u0, u1] of runs) {
      const a = asc(u0), b = asc(u1), mesh = new THREE.Mesh(worldUV(new THREE.BoxGeometry(PW - 0.04, 1.16, a.distanceTo(b)), 1.4), pm);
      orientAlong(mesh, a, b); mesh.position.copy(a).add(b).multiplyScalar(0.5).addScaledVector(v(0, 1, 0).applyQuaternion(mesh.quaternion), 0.6);
      scene.add(mesh);
    }
  }
  // ----- the Horizontal Passage to the Queen's Chamber, with its step down near the end -----
  tube(J2, v(PX, J2.y, 8.2), PW, 1.17, 'lime');
  tube(v(PX, QC_Y, 8.2), v(PX, QC_Y, 2.6), PW, 1.73, 'lime');
  // the Queen's Chamber: a pointed roof running east–west, a stepped niche in its east wall
  {
    const sh = new THREE.Shape([[-2.6, 0], [2.6, 0], [2.6, 4.7], [0, 6.3], [-2.6, 4.7]].map(([a, b]) => new THREE.Vector2(a, b)));
    const m = inner('lime'), geo = worldUV(new THREE.ExtrudeGeometry(sh, { depth: 5.8, bevelEnabled: false }));
    const q = new THREE.Mesh(geo, [m, m]);
    q.rotation.y = PI / 2; q.position.set(PX + 0.5 - 5.8, QC_Y, 0);
    scene.add(q); walkOn.push(q); fade(q, [m]);
    const nm = soft({ color: '#9c7f55', side: THREE.FrontSide });
    for (let k = 0; k < 5; k++) {
      const w = 1.57 - k * 0.27, y0 = k ? 1.6 + (k - 1) * 0.78 : 0, hh = k ? 0.78 : 1.6;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), nm);
      p.rotation.y = -PI / 2; p.position.set(PX + 0.49, QC_Y + y0 + hh / 2, -0.6);
      scene.add(p);
    }
  }
  // ----- the Grand Gallery: a tall corbelled slot, its walls stepping in seven times, ramps along both sides -----
  {
    const half = 1.03, rampH = 0.6, wallH = 2.29, top = 8.6, steps = 7, dx = (half - 0.52) / steps;
    const right = [[0.525, 0], [0.525, rampH], [half, rampH], [half, wallH]];
    for (let k = 1; k <= steps; k++) { const y = wallH + (top - wallH) * k / steps; right.push([half - (k - 1) * dx, y], [half - k * dx, y]); }
    const pts = [...right, ...right.slice().reverse().map(([a, b]) => [-a, b])];
    const m = inner('lime'), geo = worldUV(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: GAL_END, bevelEnabled: false }));
    const g = new THREE.Mesh(geo, [HIDE, m]);
    orientAlong(g, J2, gal(1)); g.position.copy(J2);
    scene.add(g); walkOn.push(g); fade(g, [m]);
    // the Great Step at its top
    block(2.06, KC_Y - G1.y + 0.25, 1.5, solid('lime'), PX, (KC_Y + G1.y - 0.25) / 2, -1.33);
  }
  // ----- the antechamber with its portcullis grooves and the granite leaf, then the King's Chamber -----
  tube(v(PX, KC_Y, -2.1), v(PX, KC_Y, -3.4), PW, 1.1, 'gran');
  room(PX - 0.55, PX + 1.1, KC_Y, KC_Y + 3.8, -6.35, -3.4, 'gran');
  tube(v(PX, KC_Y, -6.35), v(PX, KC_Y, -8.9), PW, 1.1, 'gran');
  {
    // the grooves are painted on the inside of the walls, one-sided, so the near ones drop away with their wall
    const gm = soft({ color: '#6e3e36' }), gg = new THREE.PlaneGeometry(0.5, 3.4);
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) {
      const q = new THREE.Mesh(gg, gm);
      q.position.set(sd < 0 ? PX - 0.535 : PX + 1.085, KC_Y + 1.9, -4.35 - i * 0.62); q.rotation.y = -sd * PI / 2;
      scene.add(q);
    }
    block(1.65, 0.8, 0.4, solid('gran'), PX + 0.275, KC_Y + 1.55, -3.75);
  }
  room(PX - 9.97, PX + 0.5, KC_Y, KC_Y + 5.8, -14.13, -8.9, 'gran');
  {
    // the lidless granite coffin at the west end
    const cm = solid('gran', '#9a5a50'), cx = -1.3, cz = -11.5;
    block(0.98, 0.15, 2.28, cm, cx, KC_Y + 0.075, cz);
    for (const sd of [-1, 1]) { block(0.15, 1.05, 2.28, cm, cx + sd * 0.415, KC_Y + 0.525, cz); block(0.98, 1.05, 0.15, cm, cx, KC_Y + 0.525, cz + sd * 1.065); }
  }
  // ----- the five relieving chambers stacked above it, granite beams between, a pointed limestone roof on top -----
  {
    const levels = [[50.2, 0.9], [53.0, 0.75], [55.7, 0.7], [58.3, 0.9], [61.0, 1.05]];
    for (const [y0, hh] of levels) room(PX - 9.97, PX + 0.5, y0, y0 + hh, -14.13, -8.9, 'gran', false);
    const beams = new THREE.InstancedMesh(new THREE.BoxGeometry(1.05, 1.0, 5.6), solid('gran', '#c98b7d'), 9 * 6), mm = new THREE.Matrix4();
    let n = 0;
    for (const y of [KC_Y + 6.3, ...levels.map(([y0, hh]) => y0 + hh + 0.6)].slice(0, 6)) for (let i = 0; i < 9; i++) beams.setMatrixAt(n++, mm.makeTranslation(PX - 9.4 + i * 1.17, y, -11.5));
    scene.add(beams);
    for (const sd of [-1, 1]) { const s = block(12.6, 1.4, 4.2, solid('lime'), PX - 4.7, 64.6, -11.5 + sd * 1.45); s.rotation.x = sd * 0.62; }
    // the builders' red marks on the west walls of the top two
    const mk = new THREE.MeshBasicMaterial({ map: T_MARKS(), transparent: true, depthWrite: false });
    for (const [y0, hh] of levels.slice(3)) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), mk); p.rotation.y = PI / 2; p.position.set(PX - 9.95, y0 + hh / 2, -11.5); scene.add(p); }
    // Davison's crawlway from the top of the Grand Gallery
    shaft([v(PX, KC_Y + 7.6, -1.9), v(PX, 50.2, -8.9)], 0.7, '#5a4330');
  }
  // ----- shafts: the King's Chamber's run out to the faces, the Queen's end at little doors -----
  shaft([v(1.5, KC_Y + 0.9, -8.9), v(1.5, 82, 50.7)]);
  shaft([v(1.5, KC_Y + 0.9, -14.13), v(1.5, 81.2, -51.4)]);
  shaft([v(4.9, QC_Y + 0.7, 2.6), v(4.9, 59.6, 49.2)], 0.22);
  shaft([v(4.9, QC_Y + 0.7, -2.6), v(4.9, 60.0, -48.9)], 0.22);
  {
    const d = block(0.3, 0.3, 0.06, soft({ color: '#e9dbb8' }), 4.9, 60.0, -48.9);
    d.rotation.x = -0.69;
    for (const sd of [-1, 1]) block(0.04, 0.04, 0.04, soft({ color: '#c07a3a', metalness: 0.4, roughness: 0.4 }), 4.9 + sd * 0.07, 60.02, -48.87);
  }
  // the Well Shaft, winding down from the foot of the Grand Gallery to the Descending Passage
  shaft([v(PX - 1.2, J2.y, 40.4), v(PX - 1.4, 12, 41.2), v(PX - 1.7, 5.7, 42), v(PX - 1.3, -6, 34), v(PX - 0.6, -18, 26), desc(88.7)], 0.75, '#6b5038');
  // ----- the Big Void found in 2017 and the corridor found in 2023: glowing, out of reach -----
  const voids = [];
  {
    const vm = new THREE.MeshBasicMaterial({ color: '#8fd6ff', transparent: true, opacity: 0.16, depthWrite: false });
    const lm = new THREE.LineBasicMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.75 });
    const mk = (a, b, w, h) => {
      const geo = new THREE.BoxGeometry(w, h, a.distanceTo(b)), m = new THREE.Mesh(geo, vm), e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lm);
      for (const o of [m, e]) { orientAlong(o, a, b); o.position.copy(a).add(b).multiplyScalar(0.5); scene.add(o); }
      voids.push(m);
    };
    mk(gal(8).add(v(0, 18, 0)), gal(40).add(v(0, 18, 0)), 2.2, 6);
    mk(v(PX, 20.8, 97.2), v(PX, 20.8, 88.2), 2.1, 2.1);
  }
  // ----- wooden floors with cleats up the slopes, and lamps along the way -----
  {
    const wood = soft({ color: '#8a5f3a' }), runs = [[M2, J2, 0.8], [J2, G1, 0.9]];
    const cle = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.05, 0.07), wood, 200), mm = new THREE.Matrix4(), q = new THREE.Object3D();
    let n = 0;
    for (const [a, b, w] of runs) {
      const L = a.distanceTo(b), plank = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, L), wood);
      orientAlong(plank, a, b); plank.position.copy(a).add(b).multiplyScalar(0.5).addScaledVector(v(0, 1, 0).applyQuaternion(plank.quaternion), 0.02); scene.add(plank);
      for (let u = 0.4; u < L && n < 200; u += 0.6) {
        orientAlong(q, a, b); q.position.copy(a).lerp(b, u / L).addScaledVector(v(0, 1, 0).applyQuaternion(q.quaternion), 0.06); q.updateMatrix();
        cle.setMatrixAt(n++, mm.copy(q.matrix));
      }
    }
    cle.count = n; scene.add(cle);
    const lamps = [];
    for (const [, pts] of WAYS) for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = a.distanceTo(b);
      for (let u = 3; u < L; u += 9) lamps.push(a.clone().lerp(b, u / L).add(v(-0.45, 0.95, 0)));
    }
    const lm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd98a' }), lamps.length);
    lamps.forEach((p, i) => lm.setMatrixAt(i, mm.makeTranslation(p.x, p.y, p.z)));
    scene.add(lm);
  }
  // ----- the glass pyramid round it all, the ground and the bedrock -----
  {
    const geo = new THREE.BufferGeometry(), A = [0, HT, 0], C = [[HB, 0, HB], [-HB, 0, HB], [-HB, 0, -HB], [HB, 0, -HB]], pos = [];
    for (let i = 0; i < 4; i++) pos.push(...A, ...C[i], ...C[(i + 1) % 4]);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#f4dcaa', transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })));
    const lp = [];
    for (let i = 0; i < 4; i++) lp.push(...A, ...C[i], ...C[i], ...C[(i + 1) % 4]);
    for (let y = 10; y < HT; y += 10) { const s = HB * (1 - y / HT); const R4 = [[s, s], [-s, s], [-s, -s], [s, -s]]; for (let i = 0; i < 4; i++) lp.push(R4[i][0], y, R4[i][1], R4[(i + 1) % 4][0], y, R4[(i + 1) % 4][1]); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#f3dcae', transparent: true, opacity: 0.32 })));
    const sand = new THREE.Shape([[-330, -330], [330, -330], [330, 330], [-330, 330]].map(([a, b]) => new THREE.Vector2(a, b)));
    sand.holes.push(new THREE.Path([[-HB, -HB], [-HB, HB], [HB, HB], [HB, -HB]].map(([a, b]) => new THREE.Vector2(a, b))));
    const gr = new THREE.Mesh(new THREE.ShapeGeometry(sand), new THREE.MeshBasicMaterial({ color: '#d9b77c', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
    gr.rotation.x = -PI / 2; scene.add(gr);
    const rock = new THREE.Mesh(new THREE.BoxGeometry(660, 46, 660), new THREE.MeshBasicMaterial({ color: '#6d4c32', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
    rock.position.y = -23.05; scene.add(rock);
  }

  scene.updateMatrixWorld(true);
  for (const it of fades) it.box.setFromObject(it.mesh);

  // ---------- the walking graph: the ways cut into pieces of at most 6 m ----------
  const nodes = [], zoneOf = [], adj = [];
  const nodeAt = p => { let i = nodes.findIndex(q => q.distanceTo(p) < 0.05); if (i < 0) { i = nodes.length; nodes.push(p.clone()); adj.push([]); zoneOf.push(null); } return i; };
  const link = (i, j, zone) => { const L = nodes[i].distanceTo(nodes[j]); adj[i].push([j, L, zone]); adj[j].push([i, L, zone]); if (!zoneOf[i]) zoneOf[i] = zone; if (!zoneOf[j]) zoneOf[j] = zone; };
  for (const [zone, pts] of WAYS) for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], b = pts[k + 1], n = Math.max(1, Math.ceil(a.distanceTo(b) / 6));
    let prev = nodeAt(a);
    for (let s = 1; s <= n; s++) { const c = nodeAt(a.clone().lerp(b, s / n)); link(prev, c, zone); prev = c; }
  }
  const EXIT = nodeAt(T0);
  for (const s of SPOTS) s.node = nodeAt(s.at);
  const edgeZone = (i, j) => (adj[i].find(e => e[0] === j) || [])[2];

  // ---------- the explorer ----------
  const me = { a: EXIT, b: adj[EXIT][0][0], t: 0, goal: null, speed: 0, yaw: PI, pos: new V3(), path: null, after: null, dir: v(0, 0, -1) };
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: '#e3ef7d' }));
  beacon.visible = false; scene.add(beacon);
  // a glowing gem over each place: gold until it has been read
  const gems = SPOTS.map(s => { const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: '#f2b632' })); g.position.copy(s.at).add(v(0, 1.55, 0)); scene.add(g); return g; });
  const seen = () => (state.tomb = Array.isArray(state.tomb) ? state.tomb : []);
  let PS = 1;   // the explorer's scale, set so they stand about 1 m tall (they fit the passages; grown-ups would stoop)

  const posOf = (out = me.pos) => out.copy(nodes[me.a]).lerp(nodes[me.b], me.t);
  const edgeLen = () => nodes[me.a].distanceTo(nodes[me.b]);
  // the camera's right and up, for steering by the screen
  const camR = new V3(), camU = new V3();
  function screenDir(d) {
    const sx = d.dot(camR), sy = d.dot(camU), l = Math.hypot(sx, sy);
    return l < 0.2 ? null : [sx / l, sy / l];
  }
  function score(d, ix, iy) { const s = screenDir(d); return s ? s[0] * ix + s[1] * iy : -2; }
  const _d = new V3();
  // at node `at` heading on: the next node by the path, or the way that best matches the stick
  function nextFrom(at, ix, iy) {
    if (me.path) { while (me.path.length && me.path[0] === at) me.path.shift(); return me.path.length ? me.path[0] : null; }
    let best = null, bs = 0.35;
    for (const [j] of adj[at]) {
      _d.subVectors(nodes[j], nodes[at]).normalize();
      const s = score(_d, ix, iy) + 0.2 * Math.max(0, _d.dot(me.dir));
      if (s > bs) { bs = s; best = j; }
    }
    return best;
  }
  function travel(dist, ix, iy) {
    for (let guard = 0; dist > 1e-6 && guard < 20; guard++) {
      const L = edgeLen(), fwd = me.goal === me.b, left = fwd ? (1 - me.t) * L : me.t * L;
      if (dist < left) { me.t += (fwd ? 1 : -1) * dist / L; return true; }
      dist -= left; me.t = fwd ? 1 : 0;
      const at = me.goal, nx = nextFrom(at, ix, iy);
      if (nx == null) { me.goal = null; return false; }
      me.a = at; me.b = nx; me.t = 0; me.goal = nx;
      me.dir.subVectors(nodes[nx], nodes[at]).normalize();
    }
    return true;
  }
  // shortest way from where the explorer is to node `to`
  function route(to) {
    const N = nodes.length, dist = new Array(N).fill(Infinity), prev = new Array(N).fill(-1), done = new Array(N).fill(false);
    const L = edgeLen();
    dist[me.a] = me.t * L; dist[me.b] = Math.min(dist[me.b], (1 - me.t) * L);
    for (;;) {
      let u = -1;
      for (let i = 0; i < N; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || u === to) break;
      done[u] = true;
      for (const [w, l] of adj[u]) if (dist[u] + l < dist[w]) { dist[w] = dist[u] + l; prev[w] = u; }
    }
    if (dist[to] === Infinity) return null;
    const out = [];
    for (let u = to; u >= 0; u = prev[u]) out.unshift(u);
    return out;
  }
  function walkTo(node, after = null) {
    const p = route(node);
    if (!p) return;
    me.path = p.slice(); me.after = after;
    // start along the edge we stand on, towards the path's first node
    me.goal = p[0] === me.a ? me.a : me.b;
    me.dir.subVectors(nodes[me.goal], nodes[me.goal === me.a ? me.b : me.a]).normalize();
    beacon.visible = true; beacon.position.copy(nodes[node]).add(v(0, 1.2, 0));
    if (node === me.a && me.t < 0.02) arrive();
  }
  function arrive() {
    me.path = null; beacon.visible = false;
    const f = me.after; me.after = null;
    if (f) f();
  }

  // ---------- labels over the places ----------
  const labelBox = $('#labels'), labels = [];
  function addLabel(p, cls, html) { const el = document.createElement('div'); el.className = 'lbl in ' + cls; el.style.display = 'none'; el.innerHTML = html; labelBox.appendChild(el); labels.push({ p, el }); return el; }
  function makeLabels() {
    for (const l of labels) l.el.remove();
    labels.length = 0;
    const got = seen();
    for (const s of SPOTS) s.label = addLabel(s.at.clone().add(v(0, 1.85, 0)), 'in-board', `<i class="${got.includes(s.id) ? 'ok' : 'new'}">${got.includes(s.id) ? '✓' : '★'}</i><b>${s.name}</b>`);
    addLabel(nodes[EXIT].clone().add(v(0, 1.8, 0)), 'in-who', `<b>${EXIT_NAME}</b>`);
    addLabel(gal(24).add(v(0, 24, 0)), 'in-post', `<b>${LL('大空洞？', 'The Big Void?')}</b><small>${LL('2017 年发现', 'found in 2017')}</small>`).dataset.far = 1;
    addLabel(v(PX, 23.2, 92.7), 'in-post', `<b>${LL('密封走廊', 'Hidden corridor')}</b><small>${LL('2023 年看到', 'seen in 2023')}</small>`).dataset.far = 1;
    addLabel(v(-60, 1.5, 90), 'in-post', `<b>${LL('地面', 'Ground level')}</b>`).dataset.far = 1;
  }
  const _v = new V3();
  function updateLabels() {
    const show = active && ctx.mode() === 'play' && !card, far = view.cd > 45;
    for (const l of labels) {
      const d = l.p.distanceTo(me.pos);
      if (!show || (!far && d > (l.el.dataset.far ? 60 : 26))) { l.el.style.display = 'none'; continue; }
      _v.copy(l.p).project(camera);
      if (_v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05) { l.el.style.display = 'none'; continue; }
      l.el.style.display = '';
      l.el.style.transform = `translate(${((_v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-_v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  // ---------- the task card: the nine places ----------
  const nextSpot = () => SPOTS.find(s => !seen().includes(s.id)) || null;
  function renderTask() {
    const got = seen(), cur = SPOTS.indexOf(nextSpot());
    $('#itPlace').textContent = LL('胡夫金字塔', 'Great Pyramid of Khufu');
    $('#itCount').textContent = `${SPOTS.filter(s => got.includes(s.id)).length} / ${SPOTS.length}`;
    $('#itTitle').textContent = cur < 0 ? LL('你找到了金字塔里的全部秘密！', 'You found every secret in the pyramid!') : LL('找出金字塔里的 9 个秘密', 'Find the 9 secrets inside the pyramid');
    $('#itSteps').innerHTML = SPOTS.map((s, i) => { const d = got.includes(s.id); return `<li class="${d ? 'done' : ''}${i === cur ? ' cur' : ''}"><i>${d ? '✓' : i + 1}</i><span>${s.name}</span><em>${s.h}</em></li>`; }).join('');
    $('#itGo').textContent = cur < 0 ? LL('带我出去', 'Take me out') : LL('带我去', 'Take me there');
    $('#itExit').textContent = LL('离开金字塔', 'Leave the pyramid');
    $('#itMap').textContent = view.map ? LL('回到探险家', 'Back to me') : LL('看全景', 'Whole pyramid');
    gems.forEach((g, i) => g.material.color.set(got.includes(SPOTS[i].id) ? '#5fbf7f' : '#f2b632'));
  }

  // ---------- reading a place ----------
  let card = null;
  const panel = $('#talk');
  function openCard(s) {
    card = s;
    me.path = null; beacon.visible = false;
    const got = seen(), first = !got.includes(s.id);
    if (first) {
      got.push(s.id); save();
      ctx.addPoints(3);
      sfx.discover();
      s.label.innerHTML = `<i class="ok">✓</i><b>${s.name}</b>`;
    } else sfx.click();
    const nx = nextSpot();
    panel.innerHTML = `<div class="tk-head"><span class="tk-face"><span class="tk-icon" style="--jc:#c8963e">${s.icon}</span></span><span class="tk-who"><small>${s.where}</small><b>${esc(s.name)}</b></span><button class="x" id="tkX" aria-label="${LL('关闭', 'Close')}">×</button></div>`
      + `<div class="tk-say"><p>${esc(s.text)}${first ? ' <i class="plus">+3</i>' : ''}</p><p class="tk-fact">${esc(s.fact)}</p></div>`
      + `<div class="tk-opts">${nx ? `<button class="tk-go" id="tkNext">${LL('下一个秘密：', 'Next secret: ')}${esc(nx.name)} ↗</button>` : `<button class="tk-go" id="tkNext">${LL('带我出去 ↗', 'Take me out ↗')}</button>`}</div>`;
    panel.classList.remove('hidden');
    document.body.classList.add('talking');
    $('#tkX').addEventListener('click', () => { sfx.click(); closeTalk(); });
    $('#tkNext').addEventListener('click', () => { sfx.click(); closeTalk(); goNext(); });
    renderTask(); ctx.renderPrompt();
    if (first && !nextSpot()) setTimeout(() => { sfx.win(); ctx.addPoints(10); ctx.toast(LL('太厉害了！你找到了大金字塔里的全部 9 个秘密，成为金字塔小探险家！+10 梦想值', 'Brilliant! You found all 9 secrets of the Great Pyramid: you are a real pyramid explorer! +10 Dream Points'), 6000); }, 900);
  }
  function closeTalk() {
    if (!card) return false;
    card = null;
    panel.classList.add('hidden'); panel.innerHTML = '';
    document.body.classList.remove('talking');
    ctx.renderPrompt();
    return true;
  }
  function goNext() {
    const s = nextSpot();
    if (s) walkTo(s.node, () => openCard(s));
    else walkTo(EXIT, () => { near = 'exit'; ctx.renderPrompt(); });
  }

  // ---------- what is near: a place to read, or the way out ----------
  let near = null;
  function updateNear() {
    let n = null;
    if (me.pos.distanceTo(nodes[EXIT]) < 1.6) n = 'exit';
    else for (const s of SPOTS) if (me.pos.distanceTo(s.at) < 1.7) n = s;
    if (n !== near) { near = n; ctx.renderPrompt(); }
  }
  function renderPrompt() {
    const el = $('#prompt');
    if (!near || card || ctx.mode() !== 'play') { el.classList.add('hidden'); return; }
    el.style.setProperty('--jc', '#c8963e');
    if (near === 'exit') {
      $('#promptText').innerHTML = `<i>🚶</i><span><b>${EXIT_NAME}</b><small>${LL('回到吉萨高原', 'Back out to the Giza Plateau')}</small></span>`;
      $('#promptBtn').innerHTML = LL('出去', 'Go out') + ' <kbd>E</kbd>';
    } else {
      const got = seen().includes(near.id);
      $('#promptText').innerHTML = `<i>${near.icon}</i><span><b>${esc(near.name)}</b><small>${got ? LL('再读一次', 'Read it again') : LL('这里有一个秘密', 'There is a secret here')}</small></span>`;
      $('#promptBtn').innerHTML = LL('读一读', 'Read') + ' <kbd>E</kbd>';
    }
    el.classList.remove('hidden');
  }
  function interact() {
    if (card) { closeTalk(); return; }
    if (near === 'exit') { sfx.click(); ctx.requestExit(); } else if (near) openCard(near);
  }

  // ---------- camera: follows the explorer from the side, or pulls right back to show the whole pyramid ----------
  const view = { yaw: 0.32, pitch: 0.22, dist: 6.5, map: false, cy: 0.32, cp: 0.22, cd: 6.5, tgt: new V3(), snap: true };
  const OVER = v(0, 40, 6), OVER_D = 300, HEAD = v(0, 0.75, 0);
  const _goal = new V3(), _cam = new V3(), ray = new THREE.Ray();
  // a tall phone screen sees less from side to side: stand a little further back
  const narrow = () => (camera.aspect < 0.8 ? Math.min(1.5, 0.8 / camera.aspect) : 1);
  function updateCamera(dt) {
    const f = card && card.look, k = view.snap ? 1 : 1 - Math.exp(-3.2 * dt);
    let yaw = view.yaw, pitch = view.pitch, dist = view.dist;
    if (view.map) { _goal.copy(OVER); dist = Math.max(OVER_D, 128 / (Math.tan(camera.fov * PI / 360) * camera.aspect)); pitch = 0.08; } else if (f) {
      _goal.copy(f.at); dist = f.dist * narrow(); yaw = f.yaw; pitch = f.pitch;
      // on a tall phone the card covers the lower half: aim a little low so the place shows above it
      if (camera.aspect < 0.8) _goal.y -= dist * Math.tan(camera.fov * PI / 360) * 0.22;
    } else { _goal.copy(me.pos).add(HEAD); dist *= narrow(); }
    view.tgt.lerp(_goal, k);
    view.cy += angTo(view.cy, yaw) * k; view.cp += (pitch - view.cp) * k;
    view.cd = Math.exp(Math.log(view.cd) + (Math.log(dist) - Math.log(view.cd)) * k);
    view.snap = false;
    const cp = Math.cos(view.cp);
    camera.position.set(view.tgt.x + view.cd * cp * Math.cos(view.cy), view.tgt.y + view.cd * Math.sin(view.cp), view.tgt.z + view.cd * cp * Math.sin(view.cy));
    camera.lookAt(view.tgt);
    camera.updateMatrixWorld();
    camR.setFromMatrixColumn(camera.matrixWorld, 0); camU.setFromMatrixColumn(camera.matrixWorld, 1);
    // anything standing between the camera and the explorer fades away
    _cam.copy(me.pos).add(HEAD);
    const dTo = camera.position.distanceTo(_cam);
    ray.origin.copy(camera.position); ray.direction.subVectors(_cam, camera.position).normalize();
    for (const it of fades) {
      const hit = !view.map && !it.box.containsPoint(_cam) && ray.intersectBox(it.box, _goal) && camera.position.distanceTo(_goal) < dTo - 0.4;
      const want = hit ? 0.16 : 1;
      if (Math.abs(it.op - want) < 0.01) continue;
      it.op += (want - it.op) * (1 - Math.exp(-8 * dt));
      if (Math.abs(it.op - want) < 0.01) it.op = want;
      for (const m of it.mats) { const tr = it.op < 0.99; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } m.opacity = it.op; }
    }
  }

  // ---------- each frame ----------
  let active = false, T = 0, whereT = 0;
  const stepSurf = 'stone';
  function update(dt, t, input) {
    T = t;
    if (!active) return;
    const ix = input ? input.x : 0, iy = input ? input.z : 0, mag = Math.min(1, Math.hypot(ix, iy));
    if (mag > 0.15 && card) closeTalk();
    let want = 0;
    if (mag > 0.15) {
      if (me.path) { me.path = null; me.after = null; beacon.visible = false; }
      if (view.map) { view.map = false; view.dist = Math.min(view.dist, 9); renderTask(); }
      const ux = ix / mag, uy = iy / mag, at = me.t <= 1e-3 ? me.a : me.t >= 1 - 1e-3 ? me.b : -1;
      if (at >= 0) {
        // standing on a node: any way out of it that runs the way the stick points
        let best = null, bs = 0.3;
        for (const [j] of adj[at]) { _d.subVectors(nodes[j], nodes[at]).normalize(); const sc = score(_d, ux, uy) + 0.2 * Math.max(0, _d.dot(me.dir)); if (sc > bs) { bs = sc; best = j; } }
        if (best != null) { me.a = at; me.b = best; me.t = 0; me.goal = best; me.dir.subVectors(nodes[best], nodes[at]).normalize(); want = 3.4 * mag; } else me.goal = null;
      } else {
        // between nodes: on along the passage, or back
        _d.subVectors(nodes[me.b], nodes[me.a]).normalize();
        const sF = score(_d, ux, uy), sB = score(_d.negate(), ux, uy);
        if (Math.max(sF, sB) > 0.3) { me.goal = sF >= sB ? me.b : me.a; me.dir.subVectors(nodes[me.goal], nodes[me.goal === me.b ? me.a : me.b]).normalize(); want = 3.4 * mag; }
        else me.goal = null;
      }
    } else if (me.path && input) {
      want = 4.4;
      if (me.goal == null) me.goal = me.b;
    } else me.goal = me.path ? me.goal : null;
    me.speed += (want - me.speed) * (1 - Math.exp(-10 * dt));
    if (me.goal != null && me.speed > 0.02) {
      const moving = travel(me.speed * dt, mag > 0.15 ? ix / mag : 0, mag > 0.15 ? iy / mag : 0);
      if (me.path && (!moving || !me.path.length) && me.goal == null) arrive();
      else if (me.path && !me.path.length && me.goal != null && (me.t <= 0 || me.t >= 1)) arrive();
      if (!moving && !me.path) me.speed = 0;
    }
    posOf();
    if (me.goal != null && me.speed > 0.05) me.yaw += angTo(me.yaw, Math.atan2(me.dir.x, me.dir.z)) * (1 - Math.exp(-12 * dt));
    player.root.position.copy(me.pos);
    player.root.rotation.set(0, me.yaw, 0);
    player.animate(dt, me.speed * 1.25, T, { onStep: me.speed > 0.5 ? side => ctx.footstep(stepSurf, side) : null });
    torch.position.copy(me.pos).add(v(0, 1.6, 0));
    if (beacon.visible) { beacon.rotation.y = T * 2; beacon.position.y += Math.sin(T * 4) * 0.004; }
    gems.forEach((g, i) => { g.rotation.y = T * 1.6 + i; g.position.y = SPOTS[i].at.y + 1.55 + Math.sin(T * 2.4 + i) * 0.08; });
    if (ctx.mode() === 'play') updateNear();
    updateCamera(dt);
    updateLabels();
    if ((whereT -= dt) <= 0) {
      whereT = 0.3;
      const z = edgeZone(me.a, me.b) || zoneOf[me.a], name = ZONES[z] || ZONES.tunnel;
      if ($('#whereText').textContent !== name) $('#whereText').textContent = name;
      const y = Math.round(me.pos.y), hs = y >= 0 ? LL(`离地 ${y} 米`, `${y} m up`) : LL(`地下 ${-y} 米`, `${-y} m underground`);
      const sm = $('#where small'); if (sm && sm.textContent !== hs) sm.textContent = hs;
    }
  }

  // ---------- taps, drags, zoom ----------
  const rc = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(cx, cy) {
    if (card) { closeTalk(); return; }
    // a place's gem or label close to the tap
    let best = null, bd = 56;
    for (const s of SPOTS) {
      _v.copy(s.at).add(v(0, 1.6, 0)).project(camera);
      if (_v.z > 1) continue;
      const d = Math.hypot((_v.x * 0.5 + 0.5) * innerWidth - cx, (-_v.y * 0.5 + 0.5) * innerHeight - cy);
      if (d < bd) { bd = d; best = s; }
    }
    if (best) { sfx.click(); if (view.map) { view.map = false; renderTask(); } walkTo(best.node, () => openCard(best)); return; }
    if (view.map) return;
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
    rc.setFromCamera(ndc, camera);
    const hit = rc.intersectObjects(walkOn, false)[0];
    if (!hit) return;
    let bn = -1, bl = 5;
    nodes.forEach((p, i) => { const l = p.distanceTo(hit.point); if (l < bl) { bl = l; bn = i; } });
    if (bn >= 0) walkTo(bn, () => { near = null; updateNear(); });
  }
  function drag(dx, dy) {
    view.yaw += dx * 0.006;
    view.pitch = clamp(view.pitch + dy * 0.004, -0.2, 1.2);
    if (card) closeTalk();
  }
  function zoom(dy) {
    if (view.map) { if (dy < 0) { view.map = false; view.dist = 30; renderTask(); } return; }
    view.dist = clamp(view.dist * (1 + dy * 0.001), 3, 46);
    if (view.dist >= 46 && dy > 0) { view.map = true; renderTask(); }
  }
  function toggleMap() { view.map = !view.map; if (!view.map) view.dist = Math.min(view.dist, 9); if (card) closeTalk(); renderTask(); }

  // ---------- coming in and going out ----------
  let far0 = 500;
  function enter() {
    makeLabels();
    far0 = camera.far; camera.far = 2000; camera.fov = 50; camera.updateProjectionMatrix();
    // the explorer's size: about 1 m tall, the height of a child, so the 1.2 m passages are just right
    player.root.scale.setScalar(1);
    player.root.rotation.set(0, 0, 0); player.root.position.set(0, 0, 0);
    player.root.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(player.root), hgt = bb.max.y - bb.min.y;
    PS = hgt > 0.2 ? 1.0 / hgt : 0.8;
    player.root.scale.setScalar(PS);
    scene.add(player.root);
    Object.assign(me, { a: EXIT, b: adj[EXIT][0][0], t: 0, goal: null, speed: 0, yaw: PI, path: null, after: null });
    me.t = 2 / edgeLen();
    me.dir.set(0, 0, -1);
    posOf();
    beacon.visible = false; near = null; card = null;
    // the visit opens on the whole pyramid, then swoops in to the explorer at the tunnel
    Object.assign(view, { yaw: 0.32, pitch: 0.22, dist: 6.5, map: false, cy: 0.5, cp: 0.12, cd: OVER_D, snap: false });
    view.tgt.copy(OVER);
    active = true;
    document.body.classList.add('inside', 'tomb');
    renderTask();
    updateCamera(0);
    const first = !seen().length;
    setTimeout(() => ctx.toast(first
      ? LL('欢迎来到大金字塔里面！它是 4500 多年前为胡夫法老建造的。找出藏在里面的 9 个秘密吧！左边的“带我去”会带路。', 'Welcome inside the Great Pyramid! It was built for King Khufu more than 4,500 years ago. Find the 9 secrets hidden inside: "Take me there" on the left shows the way.')
      : LL('欢迎回到大金字塔里面！', 'Welcome back inside the Great Pyramid!'), 5200), 600);
  }
  function leave() {
    closeTalk();
    active = false;
    camera.far = far0; camera.updateProjectionMatrix();
    for (const l of labels) l.el.remove();
    labels.length = 0;
    document.body.classList.remove('inside', 'tomb');
    $('#prompt').classList.add('hidden');
    $('#itExit').textContent = LL('离开大楼', 'Leave building');
    const sm = $('#where small'); if (sm) sm.textContent = LL('继续探索', 'Keep exploring');
  }

  $('#itGo').addEventListener('click', () => { if (active && ctx.mode() === 'play') { sfx.click(); if (view.map) { view.map = false; renderTask(); } goNext(); } });
  $('#itExit').addEventListener('click', () => { if (active && ctx.mode() === 'play') { sfx.click(); ctx.requestExit(); } });
  $('#itMap').addEventListener('click', () => { if (active && ctx.mode() === 'play') { sfx.click(); toggleMap(); } });

  return {
    scene, enter, leave, update, interact, pick, drag, zoom, closeTalk, renderPrompt,
    get active() { return active; },
    // test hooks
    __me: me, __view: view, __nodes: nodes, __spots: SPOTS,
    __go: id => { const s = SPOTS.find(q => q.id === id) || null, n = s ? s.node : EXIT, e = adj[n][0]; Object.assign(me, { a: n, b: e[0], t: 0, goal: null, path: null, speed: 0 }); posOf(); view.snap = true; near = null; },
    __walk: id => { const s = SPOTS.find(q => q.id === id); walkTo(s.node, () => openCard(s)); },
  };
}
