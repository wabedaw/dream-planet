// Dream Planet — main loop: walking on the planet, camera, HUD and screens.
import * as THREE from './three.js';
import { makeCharacter, LOOKS, DEFAULT_LOOK } from './avatar.js';
import { JOBS, SKILLS, SK, NPCS, ICONS, LANDMARKS } from './data.js';
import { state, load, save, wipe, bestOf, doneCount, skillValues, topSkill } from './state.js';
import { createNight } from './night.js';
import { GLOW } from './toon.js';
import { createFireworks } from './fireworks.js';
import { sfx, initAudio, setSound, setMusic, setMusicScene, audioRunning } from './audio.js';
import { openJob, openTest, starRow, rankName } from './games.js';
import { createInside } from './inside.js';
import { createPortal } from './portal.js';
import { LL, EN, setLang } from './i18n.js';
import { EGYPT, CAME_FROM, setPlanet } from './planet.js';
import { HOME_TXT as TXT } from './planet-text.js';
// the planet being played (Singapore or Egypt): its world, and on Egypt its careers' rooms, people and lessons
const W = await import(EGYPT ? './egypt/world.js' : './world.js');
const { R, buildWorld, polar, orient, tangentToward, NORTH, START, surfaceAt, whereName, heightAt, walkRoute, wet, WONDER } = W;
if (EGYPT) await import('./egypt/index.js');

load();
setSound(state.sound);
setMusic(state.music);
// browsers only let sound start after the player touches the page: start it on the first tap, click or key
const UNLOCK = ['pointerup', 'click', 'touchend', 'keydown'];
function unlockAudio() { initAudio(); if (audioRunning()) UNLOCK.forEach(t => removeEventListener(t, unlockAudio, true)); }
UNLOCK.forEach(t => addEventListener(t, unlockAudio, true));
const $ = s => document.querySelector(s);
const V3 = THREE.Vector3;
const FW_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v5M12 17v5M2 12h5M17 12h5M4.9 4.9l3.5 3.5M15.6 15.6l3.5 3.5M4.9 19.1l3.5-3.5M15.6 8.4l3.5-3.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
// "a" or "an" before a job's English name; Chinese needs neither
const an = s => (/^[AEIOU]/i.test(s) ? 'an ' : 'a ') + s;
const DOOR_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V10a6 6 0 0 1 12 0v11z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle cx="15" cy="14.5" r="1.3" fill="#fff"/><path d="M12 5.6l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 7.7l2-.3z" fill="#ffe27a"/></svg>';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- renderer & scene ----------
const canvas = $('#scene');
// stencil: overlapping water sheets (Egypt's river mouths) draw each pixel once, see egypt/world.js
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });
// phones and tablets: fewer pixels and a smaller shadow map keep the frame rate up
const TOUCH = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = (() => {
  const c = document.createElement('canvas'); c.width = 2; c.height = 512;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#6f8d9a'); gr.addColorStop(0.42, '#a3b9bf'); gr.addColorStop(0.78, '#cbd7d5'); gr.addColorStop(1, '#e1e6dd');
  g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
scene.fog = new THREE.Fog('#bfcdce', 85 * R / 25.5, 210 * R / 25.5);
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 500);
const hemi = new THREE.HemisphereLight('#eef3f2', '#5d7050', 1.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d8', 2.35);
sun.castShadow = true;
sun.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 140;
scene.add(sun, sun.target);
let shadowBox = 0;
function setShadowBox(s) {
  if (s === shadowBox) return;
  shadowBox = s;
  // while walking the light sits 30 above the explorer: 64 deep reaches just below the curved ground round them,
  // so the far side of the planet never goes through the shadow pass
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, far: s > 30 ? 140 * R / 25.5 : 64 });
  sun.shadow.camera.updateProjectionMatrix();
}
const fill = new THREE.DirectionalLight('#cfdfe8', 0.4);
scene.add(fill, fill.target);

const world = buildWorld(scene);
// the Wonder Door beside the start: open it and step out among the other planets
const portal = createPortal({ scene, renderer, sfx, onBack: () => leavePortal(), onTravel: def => travelTo(def), door: WONDER });
// day or night: the switch in the top bar (or N) fades between them
const night = createNight({ scene, camera, hemi, sun, fill, world, R, explorer: () => P });
night.set(!!state.night, true);
// the fireworks console on the bay front beside the hotel towers: one show for every career tried, after dark
const fw = createFireworks({ scene, renderer, R, world, camera, sfx });
night.useFlash(fw.flash);
const labels = [];
const player = makeCharacter(state.look || DEFAULT_LOOK);
player.compact(); // ~60 parts down to ~20 draw calls; redone after every change of look
// people are drawn a little smaller than the buildings and trees round them (rooms use scale 1)
const PLAYER_S = 1.0, NPC_S = 0.96, KR = R / 25.5;
player.root.scale.setScalar(PLAYER_S);
scene.add(player.root);

// ---------- player on the sphere ----------
// start just outside the plaza, looking up at the Supertree grove
const P = { pos: START.clone(), fwd: new V3(), speed: 0, target: null, targetSite: null, stuck: 0, route: [], h: 0 };
P.fwd.copy(tangentToward(P.pos, W.START_LOOK || NORTH));
const camH = P.fwd.clone();
const cam = { zoom: 1, pitch: 0, lastDrag: -9 };
const PLAYER_R = 0.32 / R;
let mode = 'loading', T = 0, landT = -9, creatorYaw = 0;

// the inside of the career buildings: its own scene, sharing the camera, the explorer and the HUD
const inside = createInside({
  camera, player,
  mode: () => mode,
  toast: (m, ms) => toast(m, ms),
  addPoints: n => addPoints(n),
  renderPrompt: () => renderPrompt(),
  footstep: (surf, side) => sfx.step(surf, side),
  runJob: (job, opts, after) => runJob(job, opts, after),
  openTest: (job, items, opts, after) => runTest(job, items, opts, after),
  requestExit: () => leaveBuilding(),
});
// on Egypt, the halls you can walk into, each a scene of its own: the Great Pyramid (by the steps on its north face)
// and four temples (Karnak, Philae, and at Abu Simbel the Great Temple and Nefertari's)
const PYR_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 2.5 20h19z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M10.4 20v-3.6h3.2V20z" fill="#fff"/></svg>';
const TEMPLE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20.5 4.6 5h6.2v15.5zM21 20.5 19.4 5h-6.2v15.5z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M9.6 9h4.8v2H9.6z" fill="#fff"/></svg>';
const HALLS = [];
if (EGYPT) {
  const hctx = {
    camera, player,
    mode: () => mode,
    toast: (m, ms) => toast(m, ms),
    addPoints: n => addPoints(n),
    renderPrompt: () => renderPrompt(),
    footstep: (surf, side) => sfx.step(surf, side),
    requestExit: () => leaveHall(),
  };
  const [{ createTomb }, { createTemples }] = await Promise.all([import('./egypt/tomb.js'), import('./egypt/temples.js')]);
  const T = createTemples(hctx), D = W.TEMPLE_DOORS;
  const temple = (id, color, lh, name, sub) => ({ id, hall: T[id], door: D[id], r: 1.9, color, icon: TEMPLE_ICON, lh, name, sub, tag: LL(`${name}入口`, `${name} entrance`), out: () => D[id].facing });
  HALLS.push(
    { id: 'tomb', hall: createTomb(hctx), door: W.PYRAMID_DOOR, r: 2.2, color: '#c8963e', icon: PYR_ICON, lh: 2.4, name: LL('胡夫金字塔', 'Great Pyramid of Khufu'), sub: LL('走进去，看看里面的通道和墓室', 'Walk in to see its passages and chambers'), tag: LL('大金字塔入口', 'Great Pyramid entrance'), out: () => tangentToward(P.pos, START) },
    temple('karnak', '#b5833e', 5.6, LL('卡纳克神庙', 'Karnak Temple'), LL('走进塔门、多柱厅和圣船殿', 'Walk through its pylons, great hall and boat shrine')),
    temple('philae', '#5aa58a', 3.6, LL('菲莱神庙', 'Philae Temple'), LL('走进伊西斯女神的神庙', 'Walk into the temple of the goddess Isis')),
    temple('abusimbel', '#d08a4a', 6.4, LL('阿布辛拜勒大神庙', 'Great Temple of Abu Simbel'), LL('走进山崖里凿出的神庙', 'Walk into the temple cut into the cliff')),
    temple('nefertari', '#c97a8a', 4.6, LL('奈菲尔塔利神庙', 'Temple of Nefertari'), LL('走进王后和哈索尔的神庙', 'Walk into the temple of the queen and Hathor')),
  );
}
// whichever indoor scene is open (a career building, the pyramid or a temple), or null outdoors
const openHallOf = () => HALLS.find(h => h.hall.active) || null;
const indoor = () => (inside.active ? inside : openHallOf()?.hall || null);

const tmp = new V3(), tmp2 = new V3(), tmp3 = new V3(), right = new V3(), want = new V3();
const _q = new THREE.Quaternion(), _axis = new V3(), _m = new THREE.Matrix4();

function ortho(t, up) {
  t.addScaledVector(up, -t.dot(up));
  if (t.lengthSq() < 1e-8) t.copy(tangentToward(up, NORTH.y > 0.5 ? new V3(1, 0, 0) : NORTH));
  return t.normalize();
}

const _prev = new THREE.Vector3(), _w = new THREE.Vector3();
// a townsperson's stroll from a to b: nothing solid in the way and no river to wade
function clearWalk(a, b) {
  for (let i = 1; i <= 10; i++) {
    _w.copy(a).lerp(b, i / 10).normalize();
    if (wet(_w) || world.obstacles.some(o => _w.dot(o.dir) > Math.cos(o.r + 0.35 / R))) return false;
  }
  return true;
}
function moveAlong(dir, dist) {
  _axis.crossVectors(P.pos, dir);
  if (_axis.lengthSq() < 1e-10) return false;
  _prev.copy(P.pos);
  _q.setFromAxisAngle(_axis.normalize(), dist / R);
  P.pos.applyQuaternion(_q).normalize();
  P.fwd.applyQuaternion(_q);
  camH.applyQuaternion(_q);
  let blocked = false;
  for (const o of world.obstacles) {
    const rr = o.r + PLAYER_R, d = P.pos.dot(o.dir);
    if (d > Math.cos(rr)) {
      tmp.copy(P.pos).addScaledVector(o.dir, -d);
      if (tmp.lengthSq() < 1e-10) tmp.copy(P.fwd).negate();
      tmp.normalize();
      P.pos.copy(o.dir).multiplyScalar(Math.cos(rr)).addScaledVector(tmp, Math.sin(rr)).normalize();
      blocked = true;
    }
  }
  // never step off the bank into a river: stay put instead
  if (wet(P.pos) && !wet(_prev)) { P.pos.copy(_prev); blocked = true; }
  ortho(P.fwd, P.pos);
  ortho(camH, P.pos);
  return blocked;
}

function placeOnPlanet(obj, pos, fwd, h = heightAt(pos)) {
  const z = tmp3.copy(fwd);
  const x = tmp2.crossVectors(pos, z);
  obj.quaternion.setFromRotationMatrix(_m.makeBasis(x, pos, z));
  obj.position.copy(pos).multiplyScalar(R + h);
}

// ---------- input ----------
const keys = new Set();
const joy = { x: 0, y: 0 };
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if (e.code === 'Escape') { if (portal.active) { leavePortal(); return; } if (mode === 'ride') { if (document.querySelector('.overlay:not(.hidden)')) closeOverlays(); else endRide(); return; } if (mode === 'play' && indoor() && indoor().closeTalk()) return; closeOverlays(); return; }
  if (mode === 'ride') { if (['Space', 'Enter', 'KeyE', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); ride.fast = true; } return; }
  if (mode !== 'play') return;
  keys.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyE' || e.code === 'Enter') interact();
  if (e.code === 'KeyP') openPassport();
  if (e.code === 'KeyN') toggleNight();
  if (e.code === 'KeyM') { toggleSound('music'); toast(state.music ? LL('背景音乐：开', 'Music: on') : LL('背景音乐：关', 'Music: off'), 1400); }
});
addEventListener('keyup', e => { keys.delete(e.code); if (ride && ['Space', 'Enter', 'KeyE', 'ArrowUp', 'KeyW'].includes(e.code)) ride.fast = false; });
addEventListener('blur', () => keys.clear());

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let pd = null;
canvas.addEventListener('pointerdown', e => {
  if (mode !== 'play' && mode !== 'create' && mode !== 'ride') return;
  if (mode === 'ride') ride.fast = true;
  pd = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, id: e.pointerId, drag: false };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!pd || e.pointerId !== pd.id) return;
  if (!pd.drag && Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > 7) pd.drag = true;
  const dx = e.clientX - pd.lx, dy = e.clientY - pd.ly;
  pd.lx = e.clientX; pd.ly = e.clientY;
  if (!pd.drag) return;
  if (mode === 'create') { creatorYaw += dx * 0.012; return; }
  if (indoor()) { indoor().drag(dx, dy); return; }
  _q.setFromAxisAngle(P.pos, -dx * 0.0065);
  camH.applyQuaternion(_q);
  ortho(camH, P.pos);
  cam.pitch = Math.max(-8, Math.min(6, cam.pitch + dy * 0.025));
  cam.lastDrag = T;
});
const endPointer = e => {
  if (!pd || e.pointerId !== pd.id) return;
  if (!pd.drag && mode === 'play') (indoor() ? indoor().pick : pick)(e.clientX, e.clientY);
  if (ride) ride.fast = false;
  pd = null;
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', () => { pd = null; if (ride) ride.fast = false; });
canvas.addEventListener('wheel', e => {
  if (mode !== 'play' && mode !== 'ride') return;
  e.preventDefault();
  if (indoor()) { indoor().zoom(e.deltaY); return; }
  cam.zoom = Math.max(0.5, Math.min(1.45, cam.zoom * (1 + e.deltaY * 0.001)));
}, { passive: false });

function pick(cx, cy) {
  ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(world.pickables, true)[0];
  if (!hit) return;
  let o = hit.object;
  while (o && !o.userData.site) o = o.parent;
  if (o) return goTo(world.sites.find(s => s.job.id === o.userData.site.job.id));
  setTarget(hit.point.clone().normalize(), null);
}

function setTarget(dir, site) {
  P.target = dir; P.targetSite = site; P.stuck = 0;
  // across a river the way goes over a bridge
  P.route = walkRoute(P.pos, dir);
  orient(world.marker, dir, tangentToward(dir, NORTH.dot(dir) > 0.99 ? new V3(1, 0, 0) : NORTH));
  world.marker.visible = true;
  sfx.click();
}
function goTo(site) {
  if (mode !== 'play') return;
  setTarget(site.door, site);
  toast(LL(`正在前往「${site.job.place}」……`, `Heading to ${site.job.place}…`));
}

// joystick (touch screens)
const jEl = $('#joystick'), knob = $('#joystick .knob');
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
function jmove(e) {
  const r = jEl.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const m = Math.hypot(dx, dy), max = r.width * 0.36;
  if (m > max) { dx *= max / m; dy *= max / m; }
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
  joy.x = dx / max; joy.y = -dy / max;
}
jEl.addEventListener('pointerdown', e => { jEl.setPointerCapture(e.pointerId); jEl.dataset.on = '1'; jmove(e); });
jEl.addEventListener('pointermove', e => { if (jEl.dataset.on) jmove(e); });
const jend = () => { delete jEl.dataset.on; joy.x = joy.y = 0; knob.style.transform = ''; };
jEl.addEventListener('pointerup', jend);
jEl.addEventListener('pointercancel', jend);

// ---------- NPCs ----------
const npcs = NPCS.map((n, i) => {
  const c = makeCharacter(n.look);
  c.compact();
  c.root.scale.setScalar(NPC_S);
  scene.add(c.root);
  const home = polar(n.at[0], n.at[1]);
  const npc = { ...n, c, home, pos: home.clone(), fwd: tangentToward(home, NORTH.dot(home) > 0.99 ? new V3(1, 0, 0) : NORTH), goal: null, wait: 1 + i, line: 0, near: false, speed: 0, voice: [0, -4, 5, 9, 2][i % 5] };
  npc.label = addLabel('bubble', '', out => out.copy(npc.pos).multiplyScalar(R + 2.6));
  npc.label.hidden = true;
  npc.tag = addLabel('name', esc(n.name), out => out.copy(npc.pos).multiplyScalar(R + 2.2));
  return npc;
});

function updateNPCs(dt) {
  for (const n of npcs) {
    const dist = Math.acos(Math.min(1, P.pos.dot(n.pos))) * R;
    const near = mode === 'play' && dist < 3.2;
    if (near && !n.near) {
      n.label.el.innerHTML = `<b>${esc(n.name)}</b>${esc(n.lines[n.line % n.lines.length])}`;
      n.line++;
      sfx.talk(n.voice);
      if (!state.met.includes(n.id)) {
        state.met.push(n.id);
        sfx.friend();
        addPoints(5);
        toast(LL(`认识了新朋友：${n.name}！+5 梦想值`, `New friend: ${n.name}! +5 Dream Points`));
      }
    }
    n.near = near;
    n.label.hidden = !near;
    n.tag.hidden = near;
    let moving = false;
    if (near) {
      n.fwd.lerp(tmp.copy(P.pos).addScaledVector(n.pos, -P.pos.dot(n.pos)).normalize(), 1 - Math.exp(-6 * dt));
      ortho(n.fwd, n.pos);
    } else if (n.goal) {
      const d = n.pos.dot(n.goal);
      if (d > Math.cos(0.3 / R)) { n.goal = null; n.wait = 2 + Math.random() * 3; }
      else {
        want.copy(n.goal).addScaledVector(n.pos, -d).normalize();
        n.fwd.lerp(want, 1 - Math.exp(-5 * dt)); ortho(n.fwd, n.pos);
        _axis.crossVectors(n.pos, n.fwd).normalize();
        _q.setFromAxisAngle(_axis, 1.4 * dt / R);
        n.pos.applyQuaternion(_q).normalize();
        ortho(n.fwd, n.pos);
        moving = true;
      }
    } else if ((n.wait -= dt) <= 0) {
      for (let k = 0; k < 8 && !n.goal; k++) {
        const a = Math.random() * Math.PI * 2, r = 0.04 + Math.random() * 0.08;
        const t1 = tangentToward(n.home, NORTH.dot(n.home) > 0.99 ? new V3(1, 0, 0) : NORTH);
        const t2 = new V3().crossVectors(n.home, t1);
        const g = n.home.clone().multiplyScalar(Math.cos(r)).addScaledVector(t1.multiplyScalar(Math.cos(a)).add(t2.multiplyScalar(Math.sin(a))), Math.sin(r)).normalize();
        if (!world.obstacles.some(o => g.dot(o.dir) > Math.cos(o.r + 0.6 / R)) && clearWalk(n.pos, g)) n.goal = g;
      }
      n.wait = 1;
    }
    n.speed += ((moving ? 1.4 : 0) - n.speed) * (1 - Math.exp(-8 * dt));
    n.c.animate(dt, n.speed, T, { wave: near });
    placeOnPlanet(n.c.root, n.pos, n.fwd);
  }
}

// ---------- labels projected from 3D ----------
function addLabel(cls, html, getPos, maxD = 64) {
  const el = document.createElement('div');
  el.className = 'lbl ' + cls;
  el.innerHTML = html;
  $('#labels').appendChild(el);
  const L = { el, getPos, hidden: false, maxD };
  labels.push(L);
  return L;
}
function occluded(p) {
  const c = camera.position;
  tmp2.subVectors(p, c);
  const t = Math.max(0, Math.min(1, -c.dot(tmp2) / tmp2.lengthSq()));
  return t > 0.02 && t < 0.98 && tmp3.copy(c).addScaledVector(tmp2, t).length() < R * 0.985;
}
function updateLabels() {
  // (and while the fireworks are on, so nothing floats in front of them)
  const show = mode === 'play' && !indoor() && !showView;
  // labels fade out as they reach the top bar instead of sliding under its buttons
  const topB = show ? $('.topbar').getBoundingClientRect().bottom : 0;
  for (const L of labels) {
    if (!show || L.hidden) { L.el.style.display = 'none'; continue; }
    const p = L.getPos(tmp);
    const d = camera.position.distanceTo(p);
    if (d > L.maxD || occluded(p)) { L.el.style.display = 'none'; continue; }
    tmp.project(camera);
    if (tmp.z > 1) { L.el.style.display = 'none'; continue; }
    const sx = (tmp.x * 0.5 + 0.5) * innerWidth, sy = (-tmp.y * 0.5 + 0.5) * innerHeight;
    const a = Math.min(1, (L.maxD - d) / 12, (sy - 46 - topB) / 26);
    if (a <= 0) { L.el.style.display = 'none'; continue; }
    L.el.style.display = '';
    L.el.style.opacity = a.toFixed(2);
    L.el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -100%)`;
  }
}

const siteLabels = world.sites.map(s => {
  const L = addLabel('tag', '', out => out.copy(s.dir).multiplyScalar(R + s.labelH));
  L.site = s;
  return L;
});
const treeLabel = addLabel('tag tree', '', out => out.copy(world.grove).multiplyScalar(R + world.treeTop + 1.2), 80);
const lmLabels = world.landmarks.flatMap(l => l.spots.map(d => {
  const L = addLabel('tag lm', '', out => out.copy(d).multiplyScalar(R + l.h), 70);
  L.lm = l;
  return L;
}));
function refreshLmLabels() {
  lmLabels.forEach(L => {
    const got = state.lm.includes(L.lm.id);
    L.el.classList.toggle('got', got);
    L.el.innerHTML = `<i style="--jc:${L.lm.color}">${ICONS.pin}</i><span><small>${got ? LL('已打卡 ✓', 'Checked in ✓') : LL('地标', 'Landmark')}</small><b>${L.lm.name}</b></span>`;
  });
}
addLabel('tag bus', `<i style="--jc:#d8455a">${FW_ICON}</i><span><small>${TXT.fwWhere}</small><b>${LL('烟花台', 'Fireworks Stand')}</b></span>`, out => out.copy(fw.spot).multiplyScalar(R + 2.9), 34);
for (const h of HALLS) addLabel('tag bus', `<i style="--jc:${h.color}">${h.icon}</i><span><small>${LL('可以进去参观', 'Open to visitors')}</small><b>${h.tag}</b></span>`, out => out.copy(h.door.dir).multiplyScalar(R + h.lh), 30);
addLabel('tag bus', `<i style="--jc:#4b4fc4">${DOOR_ICON}</i><span><small>${LL('去别的星球', 'To other planets')}</small><b>${LL('任意门', 'Wonder Door')}</b></span>`, out => out.copy(portal.door.dir).multiplyScalar(R + 4.4), 40);
world.busStops.forEach(s => addLabel('tag bus', `<i style="--jc:#4fa63a">${ICONS.bus}</i><span><small>${TXT.stopSmall(s)}</small><b>${s.name}</b></span>`, out => out.copy(s.dir).multiplyScalar(R + 3.4), 34));

// ---------- per-frame updates ----------
let nearSite = null, nearStop = null, nearFw = false, nearDoor = false, nearHall = null;
function updatePlayer(dt) {
  let ix = joy.x, iz = joy.y;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iz += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) iz -= 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
  right.crossVectors(camH, P.pos).normalize();
  let mag = Math.min(1, Math.hypot(ix, iz));
  if (mag > 0.08) {
    if (P.target) { P.target = null; P.targetSite = null; world.marker.visible = false; }
    want.set(0, 0, 0).addScaledVector(camH, iz).addScaledVector(right, ix).normalize();
  } else if (P.target) {
    while (P.route.length && P.pos.dot(P.route[0]) > Math.cos(0.6 / R)) P.route.shift();
    const goal = P.route.length ? P.route[0] : P.target, d = P.pos.dot(goal);
    if (!P.route.length && d > Math.cos(0.45 / R)) { arrive(); mag = 0; }
    else {
      want.copy(goal).addScaledVector(P.pos, -d).normalize();
      if (P.stuck > 0) { want.addScaledVector(tmp.crossVectors(P.pos, want), 1.2).normalize(); P.stuck -= dt; }
      mag = 1;
    }
  } else mag = 0;
  P.speed += (mag * 7.2 - P.speed) * (1 - Math.exp(-10 * dt));
  if (mag > 0.08) { P.fwd.lerp(want, 1 - Math.exp(-14 * dt)); ortho(P.fwd, P.pos); }
  if (P.speed > 0.05) {
    const blocked = moveAlong(mag > 0.08 ? want : P.fwd, P.speed * dt);
    if (blocked && P.target && P.stuck <= 0) P.stuck = 0.6;
    const auto = P.target && mag > 0.08;
    if (T - cam.lastDrag > 1.5 && mag > 0.08 && (auto || (iz >= -0.1 && camH.dot(P.fwd) > -0.3))) {
      if (camH.dot(P.fwd) < -0.9) camH.addScaledVector(right, 0.2);
      camH.lerp(P.fwd, 1 - Math.exp(-(auto ? 2.4 : 1.3) * dt));
      ortho(camH, P.pos);
    }
  }
  // collectibles
  for (const s of world.stars) {
    if (s.alive && P.pos.dot(s.dir) > Math.cos(1.25 / R)) {
      s.alive = false; s.g.visible = false; s.respawn = T + 120;
      sfx.coin();
      addPoints(2, s.g.position.clone().addScaledVector(s.dir, 1));
    }
  }
  // proximity to houses
  let ns = null;
  for (const s of world.sites) if (P.pos.dot(s.dir) > Math.cos(s.r + 1.9 / R)) ns = s;
  let nb = null;
  if (!ns) for (const s of world.busStops) if (P.pos.dot(s.dir) > Math.cos(2.6 / R)) nb = s;
  const nf = !ns && !nb && P.pos.dot(fw.spot) > Math.cos(2.0 / R);
  const nd = !ns && !nb && !nf && P.pos.dot(portal.door.dir) > Math.cos(2.4 / R);
  const nt = ns || nb || nf || nd ? null : HALLS.find(h => P.pos.dot(h.door.dir) > Math.cos(h.r / R)) || null;
  if (ns !== nearSite || nb !== nearStop || nf !== nearFw || nd !== nearDoor || nt !== nearHall) { nearSite = ns; nearStop = nb; nearFw = nf; nearDoor = nd; nearHall = nt; renderPrompt(); }
  updateWhere(dt);
  // landmark check-ins
  for (const l of world.landmarks) {
    if (state.lm.includes(l.id)) continue;
    const at = l.spots.find(d => P.pos.dot(d) > Math.cos(l.r + 3.2 / R));
    if (!at) continue;
    state.lm.push(l.id);
    if (P.target && !P.targetSite && P.target.dot(at) > Math.cos(l.r + 5 / R)) { P.target = null; world.marker.visible = false; }
    sfx.discover();
    addPoints(5);
    refreshLmLabels();
    toast(LL(`地标打卡：${l.name}！${l.fact} +5 梦想值`, `Landmark check-in: ${l.name}! ${l.fact} +5 Dream Points`), 5600);
  }
}

function arrive() {
  const s = P.targetSite;
  P.target = null; P.targetSite = null; world.marker.visible = false;
  if (s) {
    P.fwd.copy(tmp.copy(s.dir).addScaledVector(P.pos, -P.pos.dot(s.dir)).normalize());
    camH.copy(P.fwd);
    nearSite = s; renderPrompt();
    openSite(s);
  }
}

function interact() {
  const ir = indoor();
  if (ir) ir.interact();
  else if (nearSite) openSite(nearSite);
  else if (nearHall) openHall(nearHall);
  else if (nearStop) openBus(nearStop);
  else if (nearFw) fireworks();
  else if (nearDoor) openPortal();
}
// the fireworks console: a show needs a career tried that has not had its show yet, and it has to be night
function fireworks() {
  const left = doneCount() - (state.fireworks || 0);
  if (fw.active) { toast(LL('烟花正在表演，快抬头看！🎆', 'The show is on. Look up! 🎆'), 1800); return; }
  if (left <= 0) {
    sfx.bad();
    toast(doneCount() === 0 ? LL('每完成一个职业体验，就能在这里放一场烟花！先去体验一个职业吧。', 'Every career you finish earns one fireworks show here! Go and try a career first.') : LL(`${doneCount()} 场烟花都放完啦！再完成一个新的职业体验，就能再放一场。`, 'You have used up all your fireworks shows! Finish another career to earn one more.'), 3600);
    return;
  }
  if (!state.night) {
    sfx.bad();
    toast(LL('烟花要等天黑了才能放哦！点右上角的月亮 🌙 按钮（或按 N）切换到夜晚。', 'Fireworks only work after dark! Tap the moon 🌙 button at the top right (or press N) to make it night.'), 3800);
    const b = $('#btnNight'); b.classList.remove('hint'); void b.offsetWidth; b.classList.add('hint');
    return;
  }
  state.fireworks = (state.fireworks || 0) + 1; save();
  P.target = null; P.targetSite = null; P.route = []; world.marker.visible = false;
  P.fwd.copy(fw.toBay); camH.copy(P.fwd);
  sfx.good();
  toast(TXT.fwStart(state.fireworks), 3000);
  fw.start(state.fireworks, () => {
    const more = doneCount() - state.fireworks;
    toast(more > 0 ? LL(`烟花表演结束啦！你还可以再放 ${more} 场。`, `That's the end of the show! You can put on ${more} more.`) : LL('烟花表演结束啦！完成新的职业体验，就能再来放烟花。', "That's the end of the show! Finish a new career to earn another one."), 3400);
    renderPrompt();
  });
  renderPrompt();
}

// ---------- camera ----------
const camPos = new V3(40, 30, 40), camLook = new V3(), camUp = new V3(0, 1, 0);
const view = { x: 0, y: 0 };
let titleA = 0.9, snapCam = false;
// where the creator panel leaves room for the explorer: beside it (desktop, phones held sideways)
// or above it (phones held upright), as fractions of the screen
function creatorFrame(wide) {
  const w = innerWidth, h = innerHeight, t = $('.cr-turn').getBoundingClientRect(), p = $('.cr-panel').getBoundingClientRect();
  if (!p.height) return wide ? { side: true, vx: 0.2 } : { side: false, top: 0.1, bot: 0.44 };
  if (p.left > w * 0.3) return { side: true, vx: 0.5 - p.left / 2 / w };
  const top = (t.bottom + 10) / h, bot = (p.top - 8) / h;
  return bot - top > 0.16 ? { side: false, top, bot } : { side: false, top: 0.1, bot: 0.44 };
}
let showView = false;
function updateCamera(dt) {
  // a wider lens while watching the fireworks, so the bay and the bursts above it both fit
  const fov = showView && mode === 'play' ? 62 : 48;
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-3 * dt)); camera.updateProjectionMatrix(); }
  const wide = innerWidth > 820;
  let k = 6, vx = 0, vy = 0;
  const dPos = tmp, dLook = tmp2, dUp = tmp3;
  if (mode === 'title' || mode === 'loading') {
    titleA += dt * 0.07;
    const e = 0.42, r = (wide ? 82 : 85 / Math.sqrt(Math.min(1, camera.aspect))) * KR;
    dPos.set(Math.sin(titleA) * Math.cos(e), Math.sin(e), Math.cos(titleA) * Math.cos(e)).multiplyScalar(r);
    dLook.set(0, 0, 0); dUp.set(0, 1, 0);
    k = 2.2;
    // centre the planet in the space right of the title card, or below it on upright phones
    const cr = $('.title-card').getBoundingClientRect(), side = cr.width ? cr.right < innerWidth * 0.75 : wide;
    vx = side ? (cr.width ? 0.5 - (cr.right + innerWidth) / 2 / innerWidth : -0.24) : 0;
    vy = side ? 0 : -0.2;
  } else if (mode === 'create') {
    let dist = 5.4, lift = 1.75, look = 1.2;
    const fr = creatorFrame(wide);
    if (fr.side) vx = fr.vx;
    else {
      // on upright phones the explorer has to fit in the gap between the turn bar and the bottom sheet
      const span = fr.bot - fr.top;
      dist = THREE.MathUtils.clamp(2.8 / (span * 0.9) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))), 6, 14);
      lift = 1.95; look = 1.32;
      vy = 0.5 - (fr.top + fr.bot) / 2;
    }
    dPos.copy(P.pos).multiplyScalar(R + lift).addScaledVector(P.fwd, dist);
    dLook.copy(P.pos).multiplyScalar(R + look);
    dUp.copy(P.pos);
    k = 3;
  } else {
    const z = cam.zoom * (camera.aspect < 1 ? 1.22 : 1);
    P.h += ((ride ? ride.h : heightAt(P.pos)) - P.h) * Math.min(1, dt * 8);
    // pull the camera in if a tall building would be in the way
    for (let s = 1; s >= 0.3; s -= 0.1) {
      dPos.copy(P.pos).multiplyScalar(R + P.h + (15.5 * z + cam.pitch) * (0.6 + 0.4 * s)).addScaledVector(camH, -12 * z * s);
      const alt = dPos.length() - R;
      const dir = dLook.copy(dPos).normalize();
      const hit = world.blockers.some(o => alt < o.h && dir.dot(o.dir) > Math.cos(o.r + 0.9 / R));
      if (!hit) break;
    }
    dLook.copy(P.pos).multiplyScalar(R + P.h + 0.4).addScaledVector(camH, 3.2);
    // at the fireworks console during a show: stand back and look up over the bay
    showView = fw.active && P.pos.dot(fw.spot) > Math.cos(4 / R);
    if (showView) {
      dPos.copy(P.pos).multiplyScalar(R + P.h + 3.2).addScaledVector(camH, -9);
      dLook.copy(fw.center);
    }
    dUp.copy(P.pos);
    k = T - landT < 2 ? 1.8 : 7;
  }
  const a = snapCam ? 1 : 1 - Math.exp(-k * dt);
  snapCam = false;
  // interpolate around the planet (direction + radius) so the camera never cuts through it
  const r0 = camPos.length(), r1 = dPos.length();
  const d0 = camPos.clone().divideScalar(r0), d1 = dPos.clone().divideScalar(r1);
  if (d0.dot(d1) < -0.95) d1.addScaledVector(new V3(0, 1, 0), 0.4).normalize();
  camPos.copy(d0.lerp(d1, a).normalize().multiplyScalar(r0 + (r1 - r0) * a));
  camLook.lerp(dLook, Math.min(1, a * 1.4));
  camUp.lerp(dUp, a).normalize();
  camera.position.copy(camPos);
  camera.up.copy(camUp);
  camera.lookAt(camLook);
  const play = mode !== 'title' && mode !== 'loading';
  scene.fog.near += ((play ? 28 : 85 * KR) - scene.fog.near) * a;
  scene.fog.far += ((play ? 82 : 210 * KR) - scene.fog.far) * a;
  const va = 1 - Math.exp(-4 * dt);
  view.x += (vx - view.x) * va; view.y += (vy - view.y) * va;
  const w = innerWidth, h = innerHeight;
  if (Math.abs(view.x) + Math.abs(view.y) > 0.002) camera.setViewOffset(w, h, view.x * w, view.y * h, w, h);
  else if (camera.view && camera.view.enabled) camera.clearViewOffset();
}

// fade the Supertree when it stands between the camera and the explorer
let treeA = 1;
function updateTreeFade(dt) {
  let target = 1;
  if (mode !== 'title' && mode !== 'loading' && mode !== 'create') {
    // the big Supertree (in the grove behind Marina Bay Sands) turns see-through when it stands in the way
    const a = camera.position, b = tmp.copy(P.pos).multiplyScalar(R + 1.2), G = world.grove;
    for (let i = 0; i <= 10; i++) {
      const p = tmp2.copy(a).lerp(b, i / 10), up = p.dot(G);
      if (up > R - 0.5 && up < R + 10 && p.addScaledVector(G, -up).length() < 3.6) { target = 0.18; break; }
    }
    // the camera hovers right over the canopy when the explorer walks away from the grove
    if (a.distanceTo(tmp2.copy(G).multiplyScalar(R + 6.5)) < 16 * cam.zoom * (camera.aspect < 1 ? 1.22 : 1)) target = Math.min(target, 0.22);
  }
  treeA += (target - treeA) * (1 - Math.exp(-8 * dt));
  for (const m of world.treeMats) { m.opacity = treeA; m.depthWrite = treeA > 0.97; }
}

function updateSun() {
  if (mode === 'title' || mode === 'loading') {
    camera.updateMatrixWorld();
    const cr = tmp.setFromMatrixColumn(camera.matrixWorld, 0);
    sun.position.copy(camera.position).addScaledVector(cr, 30).add(new V3(0, 30, 0));
    sun.target.position.set(0, 0, 0);
    setShadowBox(38 * KR);
  } else {
    const pw = tmp2.copy(P.pos).multiplyScalar(R);
    right.crossVectors(camH, P.pos).normalize();
    sun.target.position.copy(pw);
    // light the explorer from the camera's side: behind them while walking, in front of them in the creator
    sun.position.copy(pw).addScaledVector(P.pos, 30).addScaledVector(right, 14).addScaledVector(mode === 'create' ? P.fwd : camH, mode === 'create' ? 16 : -9);
    setShadowBox(24);
  }
  fill.position.copy(camera.position);
}

// ---------- HUD ----------
function toast(msg, ms = 3000) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 400);
}
function addPoints(n, worldPos) {
  state.points += n;
  save();
  refreshPoints();
  if (worldPos) {
    const p = worldPos.clone().project(camera);
    const el = document.createElement('div');
    el.className = 'float';
    el.textContent = '+' + n;
    el.style.left = (p.x * 0.5 + 0.5) * innerWidth + 'px';
    el.style.top = (-p.y * 0.5 + 0.5) * innerHeight + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }
}
function refreshPoints() {
  renderExplore();
  $('#pts').textContent = state.points;
  $('#pts').parentElement.classList.remove('bump'); void $('#pts').offsetWidth;
  $('#pts').parentElement.classList.add('bump');
}
function refreshHUD() {
  refreshPoints();
  const n = doneCount();
  $('#qcount').textContent = `${n} / ${JOBS.length}`;
  $('#qdots').innerHTML = JOBS.map(j => `<i class="${bestOf(j.id) ? 'on' : ''}" style="--jc:${j.color}"></i>`).join('');
  const next = JOBS.find(j => !bestOf(j.id));
  $('#questTitle').textContent = next ? LL(`下一站：${next.place}`, `Next stop: ${next.place}`) : TXT.allLit;
  $('#questText').textContent = next ? LL(`去参加${next.job}培训，拿到结业证书，${TXT.lightNo(n + 1)}。`, `Train as ${an(next.job)}, earn your graduation certificate and ${TXT.lightNo(n + 1)}.`) : LL('回去把结业成绩练到「优秀」，或者去打卡地标、找找星星币吧。', 'Go back and aim for “Excellent”, or check in at landmarks and hunt for star coins.');
  $('#questGo').classList.toggle('hidden', !next);
  $('#questGo').onclick = () => { sfx.click(); if (next) goTo(world.sites.find(s => s.job.id === next.id)); };
  $('#travel').innerHTML = world.sites.map(s => {
    const b = bestOf(s.job.id);
    return `<button class="go ${b ? 'done' : ''}" data-id="${s.job.id}" style="--jc:${s.job.color}"><i>${ICONS[s.job.id]}</i><span><b>${s.job.place}</b><small>${b ? starRow(b) : s.job.job}</small></span><em aria-hidden="true">↗</em></button>`;
  }).join('');
  siteLabels.forEach(L => {
    const j = L.site.job, b = bestOf(j.id);
    L.el.innerHTML = `<i style="--jc:${j.color}">${ICONS[j.id]}</i><span><small>${b ? starRow(b) : LL('职业中心', 'Career centre')}</small><b>${j.place}</b></span>`;
  });
  treeLabel.el.innerHTML = `<i style="--jc:#9b59b6">${ICONS.tree}</i><span><small>${TXT.treeSmall}</small><b>${TXT.treeName} · ${n}/${JOBS.length}</b></span>`;
  refreshLmLabels();
  world.setLanterns(id => bestOf(id) > 0);
}
$('#travel').addEventListener('click', e => {
  const b = e.target.closest('.go');
  if (b) { sfx.click(); goTo(world.sites.find(s => s.job.id === b.dataset.id)); }
});

// the cream card under the quest: one small side-goal at a time
const XI = {
  friend: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="16" r="8" fill="#fff"/><path d="M9 41c1-9 7-14 15-14s14 5 15 14z" fill="#fff"/></svg>',
  star: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5l5.8 12 13.2 1.9-9.6 9.2 2.3 13L24 34.8 12.3 41.1l2.3-13L5 18.9l13.2-1.9z" fill="#fff"/></svg>',
};
// a spot just outside a landmark, on the side facing the explorer
// landmarks checked in on this planet (a save can hold names from an older map)
const lmGot = () => world.landmarks.filter(l => state.lm.includes(l.id)).length;
function approach(l) {
  const d = l.spots.reduce((b, s) => s.dot(P.pos) > b.dot(P.pos) ? s : b);
  const t = tangentToward(d, P.pos.dot(d) > 0.9999 ? NORTH : P.pos), a = l.r + 2.2 / R;
  return d.clone().multiplyScalar(Math.cos(a)).addScaledVector(t, Math.sin(a)).normalize();
}
let exploreGo = null;
function renderExplore() {
  let x;
  const nm = npcs.find(n => !state.met.includes(n.id));
  const lms = world.landmarks.filter(l => !state.lm.includes(l.id));
  if (lms.length) {
    const near = l => Math.max(...l.spots.map(d => d.dot(P.pos)));
    const l = lms.sort((a, b) => near(b) - near(a))[0];
    x = { i: ICONS.pin, c: l.color, t: LL(`地标打卡 ${lmGot()}/${world.landmarks.length}`, `Landmarks ${lmGot()}/${world.landmarks.length}`), s: LL(`离你最近：${l.name}`, `Nearest: ${l.name}`), go: () => { setTarget(approach(l), null); toast(LL(`出发去${l.name}……`, `Off to ${l.name}…`)); } };
  } else if (nm) x = { i: XI.friend, c: '#2a8c84', t: LL(`认识新朋友 ${state.met.length}/${NPCS.length}`, `New friends ${state.met.length}/${NPCS.length}`), s: LL(`下一位：${nm.name}`, `Next: ${nm.name}`), go: () => { setTarget(nm.pos.clone(), null); toast(LL(`去找${nm.name}聊聊天……`, `Going to say hi to ${nm.name}…`)); } };
  else {
    const left = world.stars.filter(s => s.alive);
    x = { i: XI.star, c: '#d99a1e', t: LL('收集星星币', 'Collect star coins'), s: left.length ? LL(`草地上还有 ${left.length} 颗金色星星`, `${left.length} gold star${left.length === 1 ? '' : 's'} left on the grass`) : LL('星星正在重新长出来', 'New stars are growing back'), go: () => { const s = left.sort((a, b) => b.dir.dot(P.pos) - a.dir.dot(P.pos))[0]; if (s) setTarget(s.dir.clone(), null); } };
  }
  $('#exIcon').innerHTML = x.i; $('#exIcon').style.setProperty('--jc', x.c);
  $('#exTitle').textContent = x.t; $('#exText').textContent = x.s;
  exploreGo = x.go;
}
$('#explore').addEventListener('click', () => { if (mode === 'play' && exploreGo) exploreGo(); });

// the little "you are here" chip above the dock
let whereT = 0;
function updateWhere(dt) {
  if ((whereT -= dt) > 0) return;
  whereT = 0.4;
  const name = whereName(P.pos);
  if ($('#whereText').textContent !== name) $('#whereText').textContent = name;
}

function renderPrompt() {
  if (indoor()) return indoor().renderPrompt();
  const el = $('#prompt');
  if ((!nearSite && !nearStop && !nearFw && !nearDoor && !nearHall) || mode !== 'play' || (nearFw && fw.active)) { el.classList.add('hidden'); return; }
  if (nearSite) {
    const j = nearSite.job;
    el.style.setProperty('--jc', j.color);
    $('#promptText').innerHTML = `<i>${ICONS[j.id]}</i><span><b>${j.place}</b><small>${LL(`体验 ${j.job}`, `Try: ${j.job}`)}</small></span>`;
    $('#promptBtn').innerHTML = LL('进去看看', 'Go inside') + ' <kbd>E</kbd>';
  } else if (nearFw) {
    const left = Math.max(0, doneCount() - (state.fireworks || 0));
    el.style.setProperty('--jc', '#d8455a');
    $('#promptText').innerHTML = `<i>${FW_ICON}</i><span><b>${TXT.fwName}</b><small>${fw.active ? LL('烟花表演中……', 'Show in progress…') : left ? LL(`还可以放 ${left} 场烟花${state.night ? '' : ' · 要在晚上放'}`, `${left} show${left === 1 ? '' : 's'} to launch${state.night ? '' : ' · after dark'}`) : LL('每完成一个职业，就能放一场烟花', 'Each career you finish earns one show')}</small></span>`;
    $('#promptBtn').innerHTML = LL('放烟花', 'Launch') + ' <kbd>E</kbd>';
  } else if (nearHall) {
    el.style.setProperty('--jc', nearHall.color);
    $('#promptText').innerHTML = `<i>${nearHall.icon}</i><span><b>${nearHall.name}</b><small>${nearHall.sub}</small></span>`;
    $('#promptBtn').innerHTML = LL('进去看看', 'Go inside') + ' <kbd>E</kbd>';
  } else if (nearDoor) {
    el.style.setProperty('--jc', '#4b4fc4');
    $('#promptText').innerHTML = `<i>${DOOR_ICON}</i><span><b>${LL('任意门', 'Wonder Door')}</b><small>${LL('打开它，去别的星球看看', 'Open it to visit other planets')}</small></span>`;
    $('#promptBtn').innerHTML = LL('打开', 'Open') + ' <kbd>E</kbd>';
  } else {
    el.style.setProperty('--jc', '#4fa63a');
    $('#promptText').innerHTML = `<i>${ICONS.bus}</i><span><b>${TXT.stopName(nearStop)}</b><small>${TXT.stopSub(nearStop)}</small></span>`;
    $('#promptBtn').innerHTML = TXT.ride + ' <kbd>E</kbd>';
  }
  el.classList.remove('hidden');
}
$('#promptBtn').addEventListener('click', () => { sfx.click(); interact(); });

// walking into a career building: a quick fade, then the indoor scene takes over
let doorBusy = false, curSite = null;
function openSite(s) {
  if (mode !== 'play' || doorBusy) return;
  doorBusy = true; mode = 'menu';
  keys.clear(); joy.x = joy.y = 0; P.speed = 0;
  P.target = null; P.targetSite = null; world.marker.visible = false;
  renderPrompt();
  sfx.door();
  $('#fade').classList.add('on');
  setTimeout(() => {
    curSite = s;
    for (const L of labels) L.el.style.display = 'none';
    inside.enter(s.job);
    mode = 'play'; doorBusy = false;
    renderPrompt();
    $('#fade').classList.remove('on');
  }, 420);
}
function leaveBuilding() {
  if (!inside.active || doorBusy) return;
  doorBusy = true; mode = 'menu';
  keys.clear(); joy.x = joy.y = 0;
  sfx.close();
  $('#fade').classList.add('on');
  setTimeout(() => {
    inside.leave();
    player.root.scale.setScalar(PLAYER_S);
    scene.add(player.root);
    const s = curSite;
    if (s) {
      // back on the doorstep, facing away from the building
      P.pos.copy(s.door);
      const away = tmp.copy(s.door).sub(s.dir);
      away.addScaledVector(P.pos, -P.pos.dot(away));
      P.fwd.copy(away.lengthSq() > 1e-10 ? away.normalize() : tangentToward(P.pos, NORTH));
      camH.copy(P.fwd); snapCam = true;
    }
    P.speed = 0; P.target = null; P.targetSite = null;
    mode = 'play'; doorBusy = false;
    refreshHUD(); renderPrompt();
    $('#fade').classList.remove('on');
  }, 420);
}
// the halls (the Great Pyramid, the temples): in by the door, out the same way
function openHall(h) {
  if (mode !== 'play' || doorBusy || !h) return;
  doorBusy = true; mode = 'menu';
  keys.clear(); joy.x = joy.y = 0; P.speed = 0;
  P.target = null; P.targetSite = null; P.route = []; world.marker.visible = false;
  renderPrompt();
  sfx.door();
  $('#fade').classList.add('on');
  setTimeout(() => {
    for (const L of labels) L.el.style.display = 'none';
    h.hall.enter();
    mode = 'play'; doorBusy = false;
    renderPrompt();
    $('#fade').classList.remove('on');
  }, 420);
}
function leaveHall() {
  const h = openHallOf();
  if (!h || doorBusy) return;
  doorBusy = true; mode = 'menu';
  keys.clear(); joy.x = joy.y = 0;
  sfx.close();
  $('#fade').classList.add('on');
  setTimeout(() => {
    h.hall.leave();
    player.root.scale.setScalar(PLAYER_S);
    scene.add(player.root);
    // back outside the door, looking out the way it faces
    P.pos.copy(h.door.dir);
    P.fwd.copy(h.out());
    camH.copy(P.fwd); snapCam = true;
    P.speed = 0; P.target = null; P.targetSite = null;
    mode = 'play'; doorBusy = false;
    refreshHUD(); renderPrompt();
    $('#fade').classList.remove('on');
  }, 420);
}
// the lessons (work posts) and the career test open over the building
function runJob(job, opts, after) {
  mode = 'modal';
  keys.clear(); joy.x = joy.y = 0;
  renderPrompt();
  let lit = null;
  openJob(job, {
    ...opts, inside: true,
    onClose: res => {
      mode = 'play';
      refreshHUD(); renderPrompt();
      sfx.close();
      // a newly lit lantern is announced on the way back to work (the finale has its own fanfare)
      if (doneCount() === JOBS.length && !state.found.finale) { state.found.finale = true; save(); showFinale(); }
      else if (lit) { const j = lit; setTimeout(() => { sfx.lantern(); toast(TXT.lit(j.job), 4600); }, 350); }
      if (after) after(res);
    },
    onResult: (j, stars, prev) => { refreshHUD(); if (prev === 0) lit = j; },
  });
}
function runTest(job, items, opts, after) {
  mode = 'modal';
  keys.clear(); joy.x = joy.y = 0;
  renderPrompt();
  openTest(job, items, { ...opts, onClose: res => { mode = 'play'; refreshHUD(); renderPrompt(); sfx.close(); if (after) after(res); } });
}
function moveInput() {
  let ix = joy.x, iz = joy.y;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iz += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) iz -= 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
  return { x: ix, z: iz };
}

// ---------- buses: tap your card, pick a stop, ride round the island ----------
// (on Egypt the stops are felucca docks, and where the water joins them the river taxi sails you there for real)
let busFrom = null, ride = null;
function openBus(stop) {
  if (mode !== 'play') return;
  sfx.pop();
  busFrom = stop;
  $('#busFrom').textContent = TXT.rideFrom(stop);
  $('#busList').innerHTML = world.busStops.map((s, i) => s === stop ? '' : `<button class="go" data-i="${i}" style="--jc:#4fa63a"><i>${ICONS.bus}</i><span><b>${s.name}</b><small>${s.near}</small></span><em aria-hidden="true">↗</em></button>`).join('');
  openOverlay('#busMenu');
}
$('#busList').addEventListener('click', e => { const b = e.target.closest('.go'); if (b) rideBus(world.busStops[+b.dataset.i]); });
function rideBus(s) {
  closeOverlays();
  mode = 'menu'; keys.clear(); joy.x = joy.y = 0; P.speed = 0;
  P.target = null; P.targetSite = null; world.marker.visible = false;
  const path = busFrom && world.boatRoute ? world.boatRoute(busFrom, s) : null;
  sfx.coin();
  toast(TXT.boarding(s), 1600);
  $('#fade').classList.add('on');
  setTimeout(() => (path ? startRide(path, s) : landAt(s)), 950);
}
function landAt(s) {
  P.pos.copy(s.arrive);
  if (s.face) P.fwd.copy(s.face); else P.fwd.copy(tangentToward(P.pos, NORTH)).negate();
  camH.copy(P.fwd);
  P.h = heightAt(P.pos);
  snapCam = true;
  nearStop = null; nearSite = null;
  mode = 'play';
  $('#fade').classList.remove('on');
  sfx.coin();
  toast(TXT.arrived(s), 3200);
}
// the ride: the taxi follows the route at a gentle speed (faster while you hold a key or press on the screen), easing
// out of the dock and into the next one; the explorer stands in it the whole way
const rideAt = (r, u, out) => {
  let i = r.i;
  while (i < r.S.length - 2 && r.S[i + 1] < u) i++;
  while (i > 0 && r.S[i] > u) i--;
  r.i = i;
  const k = Math.min(1, Math.max(0, (u - r.S[i]) / Math.max(1e-6, r.S[i + 1] - r.S[i])));
  return out.copy(r.path[i]).lerp(r.path[i + 1], k).normalize();
};
function startRide(path, s) {
  const S = [0];
  for (let i = 1; i < path.length; i++) S.push(S[i - 1] + Math.acos(Math.min(1, path[i - 1].dot(path[i]))) * R);
  ride = { path, S, len: S.at(-1), i: 0, u: 0, v: 0, h: 0.09, fast: false, stop: s, boat: world.rideBoat };
  // most rides take 10 to 25 seconds, however far they go
  ride.cruise = Math.max(5.5, ride.len / 22);
  P.pos.copy(path[0]);
  P.fwd.copy(tangentToward(P.pos, path[Math.min(3, path.length - 1)]));
  camH.copy(P.fwd);
  P.h = ride.h; P.speed = 0;
  snapCam = true;
  nearStop = null; nearSite = null;
  ride.boat.visible = true;
  mode = 'ride';
  document.body.classList.add('riding');
  renderPrompt();
  $('#fade').classList.remove('on');
  toast(LL('开船啦！按住屏幕或空格键，船会开得更快；按 Esc 直接到岸', 'Off we go! Hold the screen or Space to sail faster; Esc to skip to the dock'), 3600);
}
function updateRide(dt) {
  const r = ride, left = r.len - r.u;
  const top = r.cruise * (r.fast ? 3 : 1), goal = Math.min(top, 0.8 + r.u * 1.1, 0.5 + left * 0.9);
  r.v += (goal - r.v) * (1 - Math.exp(-2.5 * dt));
  r.u = Math.min(r.len, r.u + Math.max(0.3, r.v) * dt);
  rideAt(r, r.u, P.pos);
  rideAt(r, Math.min(r.len, r.u + 1.2), tmp);
  if (left > 0.3) { want.copy(tmp).addScaledVector(P.pos, -tmp.dot(P.pos)).normalize(); P.fwd.lerp(want, 1 - Math.exp(-6 * dt)); }
  ortho(P.fwd, P.pos);
  // the camera swings round behind the boat unless you have just turned it yourself
  if (T - cam.lastDrag > 1.5) { camH.lerp(P.fwd, 1 - Math.exp(-1.6 * dt)); }
  ortho(camH, P.pos);
  const bob = Math.sin(T * 2.1) * 0.025;
  r.h = 0.1 + bob;
  placeOnPlanet(r.boat, P.pos, P.fwd, 0.03 + bob);
  updateWhere(dt);
  if (r.u >= r.len - 0.02) endRide();
}
function endRide() {
  if (!ride || ride.ending) return;
  ride.ending = true;
  mode = 'menu';
  $('#fade').classList.add('on');
  setTimeout(() => { ride.boat.visible = false; const s = ride.stop; ride = null; document.body.classList.remove('riding'); landAt(s); }, 650);
}

// ---------- the Wonder Door: it swings open, a flash, and the explorer is out among the planets ----------
let portalBusy = false;
function openPortal() {
  if (mode !== 'play' || portalBusy) return;
  portalBusy = true; mode = 'menu';
  keys.clear(); joy.x = joy.y = 0; P.speed = 0;
  P.target = null; P.targetSite = null; P.route = []; world.marker.visible = false;
  P.fwd.copy(tangentToward(P.pos, portal.door.dir));
  renderPrompt();
  portal.openDoor();
  sfx.portal();
  setTimeout(() => {
    $('#fade').classList.add('on');
    setTimeout(() => {
      for (const lb of labels) lb.el.style.display = 'none';
      $('#hud').classList.add('hidden');
      portal.enter();
      musicScene = 'menu'; setMusicScene('menu');
      $('#fade').classList.remove('on');
      portalBusy = false;
    }, 420);
  }, 800);
}
function leavePortal() {
  if (!portal.active || portalBusy) return;
  portalBusy = true;
  sfx.close();
  $('#fade').classList.add('on');
  setTimeout(() => {
    portal.leave();
    $('#hud').classList.remove('hidden');
    // back on the grass in front of the door, turned round to watch it close (the camera behind the player sees both)
    const d = portal.door;
    P.pos.copy(d.dir).addScaledVector(d.facing, 2.3 / R).normalize();
    P.fwd.copy(tangentToward(P.pos, d.dir));
    camH.copy(P.fwd); snapCam = true;
    P.speed = 0;
    portal.closeDoor();
    mode = 'play'; portalBusy = false;
    renderPrompt();
    $('#fade').classList.remove('on');
  }, 420);
}

// a planet the door can take you to: the page reloads there, and the explorer steps out of that planet's door
function travelTo(def) {
  if (portalBusy) return;
  portalBusy = true;
  save();
  $('#ptGo') && ($('#ptGo').disabled = true);
  toast(LL(`穿过任意门，出发去${def.short}……`, `Through the Wonder Door to ${def.short}…`), 2000);
  $('#fade').classList.add('on');
  setTimeout(() => setPlanet(def.id), 650);
}

// ---------- overlays ----------
function openOverlay(id) { mode = mode === 'play' ? 'menu' : mode; keys.clear(); $(id).classList.remove('hidden'); renderPrompt(); }
function closeOverlays() {
  let closed = false;
  document.querySelectorAll('.overlay:not(.hidden)').forEach(o => { o.classList.add('hidden'); closed = true; });
  if (closed && mode === 'menu') mode = 'play';
  renderPrompt();
}
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { sfx.click(); closeOverlays(); }));
document.querySelectorAll('.overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o) closeOverlays(); }));

function radar(v) {
  const cx = 130, cy = 120, r = 82, n = SKILLS.length;
  const pt = (i, k) => { const a = -Math.PI / 2 + i * Math.PI * 2 / n; return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]; };
  const ring = k => SKILLS.map((_, i) => pt(i, k).join(',')).join(' ');
  const poly = SKILLS.map((s, i) => pt(i, Math.max(0.04, v[s.id] / 100)).join(',')).join(' ');
  return `<svg viewBox="0 0 260 240" class="radar" role="img" aria-label="${LL('本领雷达图', 'Skills radar chart')}">
    ${[0.25, 0.5, 0.75, 1].map(k => `<polygon points="${ring(k)}" class="rg"/>`).join('')}
    ${SKILLS.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, 1)[0]}" y2="${pt(i, 1)[1]}" class="rg"/>`).join('')}
    <polygon points="${poly}" class="rv"/>
    ${SKILLS.map((s, i) => { const [x, y] = pt(i, 1.2); return `<text x="${x}" y="${y + 4}" text-anchor="middle">${s.name}</text>`; }).join('')}
  </svg>`;
}
const wishes = () => JOBS.filter(j => (state.like || {})[j.id] === 3);
function openPassport() {
  const v = skillValues(), top = topSkill();
  $('#ppBody').innerHTML = `
    <div class="pp-left">
      <p class="kicker">${LL('探险家', 'Explorer')}</p>
      <h2>${esc(state.name)}</h2>
      <p class="pp-title">${top ? LL(`称号：<b>${top.title}</b>（${top.name}最闪亮）`, `Title: <b>${top.title}</b> (best at ${top.name})`) : LL('称号：新来的探险家', 'Title: New Explorer')}</p>
      ${wishes().length ? `<p class="pp-wish">${LL('心愿职业：', 'Dream jobs: ')}<b>${wishes().map(j => j.job).join(LL('、', ', '))}</b></p>` : ''}
      <div class="pp-stats"><span><b>${state.points}</b>${LL('梦想值', 'Dream Points')}</span><span><b>${doneCount()}/${JOBS.length}</b>${LL('职业体验', 'Careers')}</span><span><b>${lmGot()}/${world.landmarks.length}</b>${LL('地标', 'Landmarks')}</span><span><b>${state.met.length}/${NPCS.length}</b>${LL('新朋友', 'Friends')}</span></div>
      ${radar(v)}
      <ul class="sk">${SKILLS.map(s => `<li><span>${s.name}</span><i><b style="width:${v[s.id]}%;background:${s.color}"></b></i><em>${v[s.id]}</em></li>`).join('')}</ul>
    </div>
    <div class="pp-right">
      <h3>${LL('职业印章', 'Career stamps')}</h3>
      <div class="stamps">${JOBS.map(j => { const b = bestOf(j.id); const rk = rankName(j.id), wish = (state.like || {})[j.id] === 3; return `<button class="stamp ${b ? 'got' : ''}" data-id="${j.id}" style="--jc:${j.color}">${wish ? `<em class="wish" title="${LL('心愿职业', 'Dream job')}">♥</em>` : ''}<i>${ICONS[j.id]}</i><b>${j.job}</b>${b ? starRow(b) : `<small>${rk ? LL(`已胜任：${rk}`, `Qualified: ${rk}`) : LL('还没盖章', 'No stamp yet')}</small>`}${b ? `<small>${rk ? `${rk} · ` : ''}${j.type[0]}</small>` : ''}</button>`; }).join('')}</div>
      <h3>${LL('地标打卡', 'Landmark check-ins')}</h3>
      <div class="lm-chips">${world.landmarks.map(l => { const got = state.lm.includes(l.id); return `<span class="${got ? 'got' : ''}" style="--jc:${l.color}">${got ? '✓ ' + l.name : LL('？？？', '???')}</span>`; }).join('')}</div>
      <p class="note">${LL('点一个印章，就能直接走过去。每种职业都需要不同的本领——多试几种，结业时选一选“会是我未来的工作吗”，心愿职业会标上 ♥。', 'Tap a stamp to walk straight there. Every job needs different skills, so try lots of them! When you graduate, say whether it could be your future job, and your dream jobs get a ♥.')}</p>
    </div>`;
  $('#ppBody').querySelectorAll('.stamp').forEach(b => b.addEventListener('click', () => { closeOverlays(); goTo(world.sites.find(s => s.job.id === b.dataset.id)); }));
  openOverlay('#passport');
}
$('#btnPassport').addEventListener('click', () => { sfx.page(); openPassport(); });
$('#btnHelp').addEventListener('click', () => { sfx.pop(); openOverlay('#help'); });
// English / 中文: the page reloads in the other language; progress is saved first
for (const b of [$('#btnLang'), $('#btnLang2')]) b?.addEventListener('click', () => { sfx.click(); save(); setTimeout(() => setLang(EN ? 'zh' : 'en'), 220); });

// sound: a small menu with separate switches for music and effects
function toggleSound(which, v) {
  state[which] = v ?? !state[which]; save();
  setSound(state.sound); setMusic(state.music); initAudio();
  if (which === 'sound' || state.sound) sfx.click();
  refreshSound();
}
function refreshSound() {
  const any = state.sound || state.music;
  for (const b of [$('#btnSound'), $('#btnQuickSound')]) {
    b.classList.toggle('off', !any);
    b.setAttribute('aria-label', any ? LL('声音设置', 'Sound settings') : LL('声音已关闭', 'Sound is off'));
  }
  $('#btnQuickSound').setAttribute('aria-label', any ? LL('关闭声音', 'Turn sound off') : LL('打开声音', 'Turn sound on'));
  $('#tgMusic').setAttribute('aria-checked', String(!!state.music));
  $('#tgSfx').setAttribute('aria-checked', String(!!state.sound));
}
const sndMenu = $('#soundMenu');
$('#btnSound').addEventListener('click', e => {
  e.stopPropagation();
  const open = sndMenu.classList.toggle('hidden') === false;
  $('#btnSound').setAttribute('aria-expanded', String(open));
  sfx.click();
});
$('#tgMusic').addEventListener('click', e => { e.stopPropagation(); toggleSound('music'); });
$('#tgSfx').addEventListener('click', e => { e.stopPropagation(); toggleSound('sound'); });
addEventListener('pointerdown', e => { if (!sndMenu.classList.contains('hidden') && !e.target.closest('.snd')) { sndMenu.classList.add('hidden'); $('#btnSound').setAttribute('aria-expanded', 'false'); } });
function toggleNight() {
  state.night = !state.night; save();
  night.set(state.night);
  sfx.pop();
  showNightBtn();
  toast(state.night ? LL('晚上好！路灯、窗户和小桥都亮起来啦 🌙', 'Good evening! The street lamps, windows and bridges are all lit up 🌙') : LL('早上好！太阳出来啦 ☀️', 'Good morning! The sun is up ☀️'), 2200);
}
function showNightBtn() {
  const b = $('#btnNight');
  b.classList.toggle('on', !!state.night);
  b.setAttribute('aria-label', state.night ? LL('切换到白天', 'Switch to day') : LL('切换到夜晚', 'Switch to night'));
  b.title = state.night ? LL('切换到白天（N）', 'Switch to day (N)') : LL('切换到夜晚（N）', 'Switch to night (N)');
}
$('#btnNight').addEventListener('click', toggleNight);
showNightBtn();
$('#btnQuickSound').addEventListener('click', () => { const on = !(state.sound || state.music); toggleSound('music', on); toggleSound('sound', on); });
refreshSound();
$('#btnLook').addEventListener('click', () => { if (indoor() || ride) return; sfx.click(); startCreator(); });
let resetArmed = 0;
$('#btnReset').addEventListener('click', e => {
  if (Date.now() - resetArmed < 4000) { wipe(); location.reload(); return; }
  resetArmed = Date.now();
  e.currentTarget.textContent = LL('确定吗？再点一次就清空', 'Sure? Tap again to erase');
  setTimeout(() => { $('#btnReset').textContent = LL('清空进度，重新开始', 'Erase progress and start over'); }, 4000);
});

function showFinale() {
  const top = topSkill();
  $('#finaleText').textContent = LL(`你体验了全部 ${JOBS.length} 种职业！${top ? `你最闪亮的本领是「${top.name}」，送你一个称号：${top.title}。` : ''}每种工作都需要不同的本领，没有哪一种是“唯一正确”的答案——继续探索吧！`, `You have tried all ${JOBS.length} careers! ${top ? `Your brightest skill is ${top.name}, so here is a title for you: ${top.title}. ` : ''}Every job needs different skills, and there is no single “right” answer. Keep exploring!`);
  const conf = $('#confetti');
  conf.innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="--x:${Math.random() * 100}%;--d:${(Math.random() * 1.5).toFixed(2)}s;--c:${['#e3ef7d', '#f2b632', '#2a8c84', '#e8694f', '#f2abc2'][i % 5]};--r:${Math.random() * 360}deg"></i>`).join('');
  sfx.finale();
  openOverlay('#finale');
}

// ---------- creator ----------
const look = { ...DEFAULT_LOOK, ...(state.look || {}) };
const ROWS = [['skin', LL('肤色', 'Skin'), 'sw'], ['hair', LL('发型', 'Hair'), 'pill'], ['hairColor', LL('发色', 'Hair colour'), 'sw'], ['outfit', LL('上衣', 'Top'), 'sw'], ['pants', LL('裤子', 'Trousers'), 'sw'], ['bag', LL('背包和鞋子', 'Bag and shoes'), 'sw'], ['extra', LL('小配件', 'Extras'), 'pill']];
function renderCreator() {
  $('#crOpts').innerHTML = ROWS.map(([k, label, type]) => `
    <fieldset><legend>${label}</legend><div class="opts">${LOOKS[k].map((v, i) => type === 'sw'
      ? `<button class="sw ${look[k] === i ? 'on' : ''}" data-k="${k}" data-i="${i}" style="--c:${v}" aria-label="${label} ${i + 1}" aria-pressed="${look[k] === i}"></button>`
      : `<button class="pill ${look[k] === i ? 'on' : ''}" data-k="${k}" data-i="${i}" aria-pressed="${look[k] === i}">${v[1]}</button>`).join('')}</div></fieldset>`).join('');
}
$('#crOpts').addEventListener('click', e => {
  const b = e.target.closest('button[data-k]');
  if (!b) return;
  look[b.dataset.k] = +b.dataset.i;
  player.setLook(look); player.compact(); sfx.pop(); renderCreator();
});
$('#crRandom').addEventListener('click', () => {
  for (const [k] of ROWS) look[k] = Math.floor(Math.random() * LOOKS[k].length);
  player.setLook(look); player.compact(); sfx.dice(); renderCreator();
});
$('#crLeft').addEventListener('click', () => { creatorYaw -= Math.PI / 4; sfx.click(); });
$('#crRight').addEventListener('click', () => { creatorYaw += Math.PI / 4; sfx.click(); });
$('#crGo').addEventListener('click', () => {
  sfx.good();
  state.look = { ...look };
  state.name = ($('#crName').value || '').trim().slice(0, 12) || LL('小探险家', 'Explorer');
  save();
  startPlay();
});
function startCreator() {
  closeOverlays();
  mode = 'create'; creatorYaw = 0;
  $('#title').classList.add('hidden');
  $('#hud').classList.add('hidden');
  $('#crName').value = state.name;
  renderCreator();
  renderPrompt();
  $('#creator').classList.remove('hidden');
}

// ---------- title & start ----------
// the page's fixed words that belong to the planet (Singapore's are written into index.html)
if (EGYPT) {
  $('#titleKick').textContent = TXT.kicker; $('#titleLead').textContent = TXT.lead; $('#brandSub').textContent = TXT.brand;
  $('#helpPlanet').innerHTML = TXT.help; $('#busH').textContent = TXT.rideH; $('#busMenu .note').textContent = TXT.rideNote;
  $('#qKick').textContent = TXT.lights; $('#finH').textContent = TXT.allLit;
  $('#howE').innerHTML = TXT.howE; $('#howGo').innerHTML = TXT.howGo; $('#howDoor').innerHTML = TXT.howDoor;
  $('#scene').setAttribute('aria-label', TXT.aria);
}
// the title page's numbers, counted from the planet's own lists
[[JOBS.length, '个职业中心', 'career centres'], [JOBS.length * 4, '节职业课', 'career lessons'], [LANDMARKS.length, '个地标', 'landmarks']] // i18n-ok: each pair goes through LL() below
  .forEach(([n, zh, en], i) => { const li = document.querySelectorAll('#title .facts li')[i]; if (li) li.innerHTML = LL(`<b>${n}</b>${zh}`, `<b>${n}</b>${en}`); });
function startPlay() {
  $('#title').classList.add('hidden');
  $('#creator').classList.add('hidden');
  $('#hud').classList.remove('hidden');
  mode = 'play'; landT = T;
  camH.copy(P.fwd);
  refreshHUD(); renderPrompt();
  toast(TXT.welcome(state.name));
  if (!state.found.help) { state.found.help = true; save(); setTimeout(() => openOverlay('#help'), 1500); }
}
$('#btnStart').addEventListener('click', () => { initAudio(); sfx.click(); state.look ? startPlay() : startCreator(); });
$('#btnRedo').addEventListener('click', () => { initAudio(); sfx.click(); startCreator(); });
if (state.look) {
  $('#btnStart').textContent = LL('继续冒险', 'Continue');
  $('#btnRedo').classList.remove('hidden');
  $('#titleNote').textContent = LL(`欢迎回来，${state.name}！${TXT.litCount(doneCount(), JOBS.length)}。`, `Welcome back, ${state.name}! ${TXT.litCount(doneCount(), JOBS.length)}.`);
}

// ---------- loop ----------
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
refreshHUD();

const footstep = side => sfx.step(surfaceAt(P.pos), side);
let musicScene = 'title';
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  T += dt;
  // lamps and screens glow brighter outdoors at night, never inside the buildings
  GLOW.value = indoor() || portal.active ? 1 : 1 + Math.max(0, night.k) * 1.8;
  if (portal.active) {
    portal.update(dt);
    renderer.render(portal.scene, portal.camera);
    requestAnimationFrame(frame);
    return;
  }
  const ir = indoor();
  if (ir) {
    ir.update(dt, T, mode === 'play' ? moveInput() : null);
    const ms = mode === 'play' ? 'inside' : mode === 'modal' ? 'game' : 'menu';
    if (ms !== musicScene) { musicScene = ms; setMusicScene(ms); }
    renderer.render(ir.scene, camera);
    requestAnimationFrame(frame);
    return;
  }
  if (mode === 'play') updatePlayer(dt);
  else if (mode === 'ride') updateRide(dt);
  else P.speed += (0 - P.speed) * (1 - Math.exp(-10 * dt));
  updateNPCs(dt);
  world.update(T, dt, mode === 'play' || mode === 'ride' ? P.pos : null);
  player.animate(dt, P.speed, T, { wave: mode === 'create', onStep: mode === 'play' ? footstep : null });
  const ms = mode === 'play' || mode === 'ride' ? 'explore' : mode === 'modal' ? 'game' : mode === 'menu' ? (ride ? 'explore' : 'menu') : 'title';
  if (ms !== musicScene) { musicScene = ms; setMusicScene(ms); }
  if (mode === 'create') {
    const x = tmp.crossVectors(P.pos, P.fwd);
    placeOnPlanet(player.root, P.pos, want.copy(P.fwd).multiplyScalar(Math.cos(creatorYaw)).addScaledVector(x, Math.sin(creatorYaw)));
  } else placeOnPlanet(player.root, P.pos, P.fwd, ride ? ride.h : heightAt(P.pos));
  updateCamera(dt);
  world.cull(camera.position);
  updateTreeFade(dt);
  updateSun();
  night.update(dt);
  fw.update(dt);
  portal.update(dt);
  updateLabels();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
if (location.hash === '#debug') window.__dp = { W, renderer, world, P, state, inside, scene, camera, cam, fw, night, snap: () => { camH.copy(P.fwd); snapCam = true; }, enter: id => openSite(world.sites.find(s => s.job.id === id)), portal, openPortal, openBus, rideBus, get ride() { return ride; }, get mode() { return mode; }, halls: Object.fromEntries(HALLS.map(h => [h.id, h.hall])), get tomb() { return HALLS[0]?.hall; }, openHall: id => openHall(HALLS.find(h => h.id === id)), leaveHall };
mode = 'title';
$('#loading').classList.add('hidden');
if (CAME_FROM && state.look) {
  // just came through the Wonder Door from another planet: step straight out of this planet's door as it closes
  const d = portal.door;
  P.pos.copy(d.dir).addScaledVector(d.facing, 2.3 / R).normalize();
  P.fwd.copy(tangentToward(P.pos, d.dir)).negate();
  portal.openDoor();
  setTimeout(() => portal.closeDoor(), 900);
  startPlay();
} else $('#title').classList.remove('hidden');
requestAnimationFrame(frame);
