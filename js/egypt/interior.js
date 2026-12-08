// The walk-through interiors of Egypt's monuments (the Great Pyramid, and the temples at Karnak, Philae and Abu Simbel):
// a scene of their own, built the first time it is entered. The explorer walks the ways as a graph: the joystick or
// the arrow keys pick the way that runs that direction on screen, and a tap (or "Take me there") walks to a place. Each
// place has a card that tells what is there; reading them all is the visit's goal. A plan (see tomb.js and temples.js)
// gives the ways, the places, the words and a build() that fills the scene.
//
// plan: { key (state key for the places read), color, place, goal, done, leave, map, exitName, exitSub, welcome,
//   welcomeBack, win, zones, ways: [[zone, [V3...]]], spots: [{ id, at, icon, h, name, where, text, fact,
//   look: { at, dist, yaw, pitch, cut (how much wider a hole to cut through what stands in front, default 1) } }],
//   exit (V3), start: { dir, yaw, t }, over (V3), overD, mapFit, view: { yaw, pitch, dist }, swoop: { cy, cp },
//   maxDist, sub(pos), speed, build(api) -> { labels: [[V3, cls, html, far]], card(spot|null), update(dt, t) } }
// api: { scene, walkOn, fade(mesh, mats), cut } where cut holds the uniforms of the see-through cutaway (cutaway()).
import * as THREE from '../three.js';
import { state, save } from '../state.js';
import { sfx } from '../audio.js';
import { LL } from '../i18n.js';

const V3 = THREE.Vector3, PI = Math.PI;
const $ = s => document.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const v = (x, y, z) => new V3(x, y, z);
const angTo = (a, b) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return d; };

// ---------- the see-through cutaway ----------
// Columns, statues and walls between the camera and the explorer are cut away in a cone along the line of sight, so
// a forest of columns never hides who you are steering. cutaway(material, cut) adds it to a material.
export function makeCut() { return { eye: { value: new V3() }, me: { value: new V3() }, on: { value: 0 }, r: { value: 1 }, end: { value: 0.93 } }; }
export function cutaway(m, cut) {
  m.onBeforeCompile = s => {
    s.uniforms.uEye = cut.eye; s.uniforms.uMe = cut.me; s.uniforms.uCutOn = cut.on; s.uniforms.uCutR = cut.r; s.uniforms.uCutEnd = cut.end;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCutW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  vec4 cutP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  cutP = instanceMatrix * cutP;
  #endif
  vCutW = (modelMatrix * cutP).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCutW;\nuniform vec3 uEye;\nuniform vec3 uMe;\nuniform float uCutOn;\nuniform float uCutR;\nuniform float uCutEnd;')
      .replace('void main() {', `void main() {
  if (uCutOn > 0.5) {
    vec3 cd = uMe - uEye; float cl = dot(cd, cd);
    float ct = clamp(dot(vCutW - uEye, cd) / max(cl, 1e-4), 0.0, 1.0);
    float cr = mix(0.5, 1.35, ct) * uCutR;
    if (ct < uCutEnd && length(vCutW - (uEye + cd * ct)) < cr) discard;
  }`);
  };
  m.customProgramCacheKey = () => 'cutaway-2';
  m.userData.cut = true;
  return m;
}

export function createInterior(ctx, plan) {
  const { camera, player } = ctx;
  const P = plan, SPOTS = P.spots, ZONES = P.zones;
  const scene = new THREE.Scene();
  const torch = new THREE.PointLight('#ffd08f', P.torch == null ? 26 : P.torch, 18, 1.5);
  scene.add(torch);
  const walkOn = [], fades = [], cut = makeCut();
  const fade = (mesh, mats) => { fades.push({ mesh, mats, op: 1, box: new THREE.Box3() }); };
  let built = null;
  function build() {
    built = P.build({ scene, walkOn, fade, cut }) || {};
    scene.updateMatrixWorld(true);
    for (const it of fades) it.box.setFromObject(it.mesh);
    for (const s of SPOTS) { const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: '#f2b632' })); g.position.copy(s.at).add(v(0, 1.55, 0)); scene.add(g); gems.push(g); }
    beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: '#e3ef7d' }));
    beacon.visible = false; scene.add(beacon);
  }

  // ---------- the walking graph: the ways cut into pieces of at most 6 m ----------
  const nodes = [], zoneOf = [], adj = [];
  const nodeAt = p => { let i = nodes.findIndex(q => q.distanceTo(p) < 0.05); if (i < 0) { i = nodes.length; nodes.push(p.clone()); adj.push([]); zoneOf.push(null); } return i; };
  const link = (i, j, zone) => { const L = nodes[i].distanceTo(nodes[j]); adj[i].push([j, L, zone]); adj[j].push([i, L, zone]); if (!zoneOf[i]) zoneOf[i] = zone; if (!zoneOf[j]) zoneOf[j] = zone; };
  for (const [zone, pts] of P.ways) for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], b = pts[k + 1], n = Math.max(1, Math.ceil(a.distanceTo(b) / 6));
    let prev = nodeAt(a);
    for (let s = 1; s <= n; s++) { const c = nodeAt(a.clone().lerp(b, s / n)); link(prev, c, zone); prev = c; }
  }
  const EXIT = nodeAt(P.exit);
  for (const s of SPOTS) s.node = nodeAt(s.at);
  const edgeZone = (i, j) => (adj[i].find(e => e[0] === j) || [])[2];
  const first = () => { const d = P.start.dir; let b = adj[EXIT][0][0], bs = -2; for (const [j] of adj[EXIT]) { const s = _d.subVectors(nodes[j], nodes[EXIT]).normalize().dot(d); if (s > bs) { bs = s; b = j; } } return b; };

  // ---------- the explorer ----------
  const _d = new V3();
  const me = { a: EXIT, b: 0, t: 0, goal: null, speed: 0, yaw: P.start.yaw, pos: new V3(), path: null, after: null, dir: P.start.dir.clone() };
  me.b = first();
  let beacon = null;
  const gems = [];
  const seen = () => (state[P.key] = Array.isArray(state[P.key]) ? state[P.key] : []);
  const SPEED = P.speed || 1;

  const posOf = (out = me.pos) => out.copy(nodes[me.a]).lerp(nodes[me.b], me.t);
  const edgeLen = () => nodes[me.a].distanceTo(nodes[me.b]);
  // the camera's right and up, for steering by the screen
  const camR = new V3(), camU = new V3();
  function screenDir(d) {
    const sx = d.dot(camR), sy = d.dot(camU), l = Math.hypot(sx, sy);
    return l < 0.2 ? null : [sx / l, sy / l];
  }
  function score(d, ix, iy) { const s = screenDir(d); return s ? s[0] * ix + s[1] * iy : -2; }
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
    addLabel(nodes[EXIT].clone().add(v(0, 1.8, 0)), 'in-who', `<b>${P.exitName}</b>`);
    for (const [p, cls, html, far] of built.labels || []) { const el = addLabel(p, cls, html); if (far) el.dataset.far = 1; }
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

  // ---------- the task card: the places ----------
  const nextSpot = () => SPOTS.find(s => !seen().includes(s.id)) || null;
  function renderTask() {
    const got = seen(), cur = SPOTS.indexOf(nextSpot());
    $('#itPlace').textContent = P.place;
    $('#itCount').textContent = `${SPOTS.filter(s => got.includes(s.id)).length} / ${SPOTS.length}`;
    $('#itTitle').textContent = cur < 0 ? P.done : P.goal;
    $('#itSteps').innerHTML = SPOTS.map((s, i) => { const d = got.includes(s.id); return `<li class="${d ? 'done' : ''}${i === cur ? ' cur' : ''}"><i>${d ? '✓' : i + 1}</i><span>${s.name}</span><em>${s.h}</em></li>`; }).join('');
    $('#itGo').textContent = cur < 0 ? LL('带我出去', 'Take me out') : LL('带我去', 'Take me there');
    $('#itExit').textContent = P.leave;
    $('#itMap').textContent = view.map ? LL('回到探险家', 'Back to me') : P.map;
    gems.forEach((g, i) => g.material.color.set(got.includes(SPOTS[i].id) ? '#5fbf7f' : '#f2b632'));
  }

  // ---------- reading a place ----------
  let card = null;
  const panel = $('#talk');
  function openCard(s) {
    card = s;
    me.path = null; beacon.visible = false;
    const got = seen(), isNew = !got.includes(s.id);
    if (isNew) {
      got.push(s.id); save();
      ctx.addPoints(3);
      sfx.discover();
      s.label.innerHTML = `<i class="ok">✓</i><b>${s.name}</b>`;
    } else sfx.click();
    const nx = nextSpot();
    panel.innerHTML = `<div class="tk-head"><span class="tk-face"><span class="tk-icon" style="--jc:${P.color}">${s.icon}</span></span><span class="tk-who"><small>${s.where}</small><b>${esc(s.name)}</b></span><button class="x" id="tkX" aria-label="${LL('关闭', 'Close')}">×</button></div>`
      + `<div class="tk-say"><p>${esc(s.text)}${isNew ? ' <i class="plus">+3</i>' : ''}</p><p class="tk-fact">${esc(s.fact)}</p></div>`
      + `<div class="tk-opts">${nx ? `<button class="tk-go" id="tkNext">${LL('下一个秘密：', 'Next secret: ')}${esc(nx.name)} ↗</button>` : `<button class="tk-go" id="tkNext">${LL('带我出去 ↗', 'Take me out ↗')}</button>`}</div>`;
    panel.classList.remove('hidden');
    document.body.classList.add('talking');
    $('#tkX').addEventListener('click', () => { sfx.click(); closeTalk(); });
    $('#tkNext').addEventListener('click', () => { sfx.click(); closeTalk(); goNext(); });
    renderTask(); ctx.renderPrompt();
    if (built.card) built.card(s);
    if (isNew && !nextSpot()) setTimeout(() => { sfx.win(); ctx.addPoints(10); ctx.toast(P.win, 6000); }, 900);
  }
  function closeTalk() {
    if (!card) return false;
    card = null;
    panel.classList.add('hidden'); panel.innerHTML = '';
    document.body.classList.remove('talking');
    if (built.card) built.card(null);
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
    el.style.setProperty('--jc', P.color);
    if (near === 'exit') {
      $('#promptText').innerHTML = `<i>🚶</i><span><b>${P.exitName}</b><small>${P.exitSub}</small></span>`;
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

  // ---------- camera: follows the explorer from the side, or pulls right back to show the whole place ----------
  const V0 = P.view || { yaw: 0.32, pitch: 0.22, dist: 6.5 }, MAXD = P.maxDist || 46;
  const view = { yaw: V0.yaw, pitch: V0.pitch, dist: V0.dist, map: false, cy: V0.yaw, cp: V0.pitch, cd: V0.dist, tgt: new V3(), snap: true };
  const OVER = P.over, OVER_D = P.overD, HEAD = v(0, 0.75, 0);
  const _goal = new V3(), _cam = new V3(), ray = new THREE.Ray();
  // a tall phone screen sees less from side to side: stand a little further back
  const narrow = () => (camera.aspect < 0.8 ? Math.min(1.5, 0.8 / camera.aspect) : 1);
  function updateCamera(dt) {
    const f = card && card.look, k = view.snap ? 1 : 1 - Math.exp(-3.2 * dt);
    let yaw = view.yaw, pitch = view.pitch, dist = view.dist;
    if (view.map) { _goal.copy(OVER); dist = Math.max(OVER_D, P.mapFit / (Math.tan(camera.fov * PI / 360) * camera.aspect)); pitch = P.mapPitch == null ? 0.08 : P.mapPitch; yaw = P.mapYaw == null ? yaw : P.mapYaw; } else if (f) {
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
    // anything standing between the camera and the explorer fades away (or, for the cutaway materials, is cut away
    // round the line of sight; a card's view looks at the place itself, so it cuts round that instead)
    _cam.copy(me.pos).add(HEAD);
    cut.eye.value.copy(camera.position);
    cut.me.value.copy(f ? view.tgt : _cam);
    cut.on.value = view.map || view.cd > 60 ? 0 : 1;
    // a card can cut a wider hole, to see a wall through a forest of columns; it stops short of the wall it looks at
    cut.r.value = f && f.cut ? f.cut : 1;
    cut.end.value = f ? clamp(1 - 1.2 / view.cd, 0.3, 0.93) : 0.93;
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
        if (best != null) { me.a = at; me.b = best; me.t = 0; me.goal = best; me.dir.subVectors(nodes[best], nodes[at]).normalize(); want = 3.4 * mag * SPEED; } else me.goal = null;
      } else {
        // between nodes: on along the passage, or back
        _d.subVectors(nodes[me.b], nodes[me.a]).normalize();
        const sF = score(_d, ux, uy), sB = score(_d.negate(), ux, uy);
        if (Math.max(sF, sB) > 0.3) { me.goal = sF >= sB ? me.b : me.a; me.dir.subVectors(nodes[me.goal], nodes[me.goal === me.b ? me.a : me.b]).normalize(); want = 3.4 * mag * SPEED; }
        else me.goal = null;
      }
    } else if (me.path && input) {
      want = 4.4 * SPEED;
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
    // the legs keep a walking pace even when a big temple lets the explorer stride along faster
    player.animate(dt, Math.min(5.5, me.speed * 1.25 / Math.sqrt(SPEED)), T, { onStep: me.speed > 0.5 ? side => ctx.footstep(stepSurf, side) : null });
    torch.position.copy(me.pos).add(v(0, 1.6, 0));
    if (beacon.visible) { beacon.rotation.y = T * 2; beacon.position.y += Math.sin(T * 4) * 0.004; }
    gems.forEach((g, i) => { g.rotation.y = T * 1.6 + i; g.position.y = SPOTS[i].at.y + 1.55 + Math.sin(T * 2.4 + i) * 0.08; });
    if (ctx.mode() === 'play') updateNear();
    updateCamera(dt);
    updateLabels();
    if (built.update) built.update(dt, T);
    if ((whereT -= dt) <= 0) {
      whereT = 0.3;
      const z = edgeZone(me.a, me.b) || zoneOf[me.a], name = ZONES[z] || Object.values(ZONES)[0];
      if ($('#whereText').textContent !== name) $('#whereText').textContent = name;
      const hs = P.sub(me.pos), sm = $('#where small'); if (sm && sm.textContent !== hs) sm.textContent = hs;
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
    view.dist = clamp(view.dist * (1 + dy * 0.001), 3, MAXD);
    if (view.dist >= MAXD && dy > 0) { view.map = true; renderTask(); }
  }
  function toggleMap() { view.map = !view.map; if (!view.map) view.dist = Math.min(view.dist, 9); if (card) closeTalk(); renderTask(); }

  // ---------- coming in and going out ----------
  let far0 = 500;
  function enter() {
    if (!built) build();
    makeLabels();
    far0 = camera.far; camera.far = 2000; camera.fov = 50; camera.updateProjectionMatrix();
    camera.up.set(0, 1, 0);   // outdoors it leans with the planet's curve
    // the explorer's size: about 1 m tall, the height of a child
    player.root.scale.setScalar(1);
    player.root.rotation.set(0, 0, 0); player.root.position.set(0, 0, 0);
    player.root.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(player.root), hgt = bb.max.y - bb.min.y;
    player.root.scale.setScalar(hgt > 0.2 ? 1.0 / hgt : 0.8);
    scene.add(player.root);
    Object.assign(me, { a: EXIT, b: first(), t: 0, goal: null, speed: 0, yaw: P.start.yaw, path: null, after: null });
    me.t = Math.min(0.9, P.start.t / edgeLen());
    me.dir.copy(P.start.dir);
    posOf();
    beacon.visible = false; near = null; card = null;
    // the visit opens on the whole place, then swoops in to the explorer at the door
    Object.assign(view, { yaw: V0.yaw, pitch: V0.pitch, dist: V0.dist, map: false, cy: P.swoop.cy, cp: P.swoop.cp, cd: OVER_D, snap: false });
    view.tgt.copy(OVER);
    active = true;
    document.body.classList.add('inside', 'tomb');
    renderTask();
    updateCamera(0);
    const isFirst = !seen().length;
    setTimeout(() => ctx.toast(isFirst ? P.welcome : P.welcomeBack, 5200), 600);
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
    __me: me, __view: view, __nodes: nodes, __spots: SPOTS, __built: () => built,
    __go: id => { const s = SPOTS.find(q => q.id === id) || null, n = s ? s.node : EXIT, e = adj[n][0]; Object.assign(me, { a: n, b: e[0], t: 0, goal: null, path: null, speed: 0 }); posOf(); view.snap = true; near = null; },
    __walk: id => { const s = SPOTS.find(q => q.id === id); walkTo(s.node, () => openCard(s)); },
  };
}
