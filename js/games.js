// Career training centres. Each job is a short course modelled on real vocational training:
// three lessons (what professionals really do → hands-on practice), then a graduation certificate.
import { JOBS, SK, ICONS } from './data.js';
import { state, save, bestOf } from './state.js';
import { sfx } from './audio.js';

const $ = (s, r = document) => r.querySelector(s);
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>';
export const starRow = (n, cls = '') => `<span class="stars ${cls}" aria-label="${n} 颗星">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;
const score = (m, a = 0, b = 2) => (m <= a ? 3 : m <= b ? 2 : 1);
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
// On short screens, bring feedback that landed below the fold into view.
const peek = el => (el.closest('.g-hint') || el).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
// long explanations stay up a little longer before moving on
const readTime = html => Math.min(3600, 1300 + html.replace(/<[^>]+>/g, '').length * 45);

// ===================== shared drills =====================

// Put shuffled steps back in order (hand washing, field sampling …).
function orderDrill(root, done, { head, sub, steps, keyed = false, intro, outro, fine = 2 }) {
  let next = 0, mistakes = 0, timer = 0;
  const cards = shuffle(steps.map((s, i) => [s, i]));
  root.innerHTML = `
    <div class="g-head"><b>${head}</b><span>${sub}</span></div>
    <div class="seq ${keyed ? 'keyed' : ''}">
      <ol class="seq-slots">${steps.map((s, i) => `<li class="${i === 0 ? 'now' : ''}"><i>${keyed ? s.key : i + 1}</i><span>${keyed ? '' : '……'}</span></li>`).join('')}</ol>
      <div class="seq-cards">${cards.map(([s, i]) => `<button class="seq-card" data-i="${i}">${s.text}</button>`).join('')}</div>
    </div>
    <p class="g-hint" id="sHint">${intro}</p>`;
  const slots = root.querySelectorAll('.seq-slots li'), hint = $('#sHint', root);
  root.querySelectorAll('.seq-card').forEach(b => b.addEventListener('click', () => {
    if (next >= steps.length) return;
    const i = +b.dataset.i;
    if (i === next) {
      sfx.pop();
      b.disabled = true; b.classList.add('used');
      b.style.setProperty('--o', i); b.dataset.n = keyed ? steps[i].key : i + 1;
      const li = slots[next];
      li.classList.remove('now'); li.classList.add('done');
      li.querySelector('span').textContent = steps[i].text;
      next++;
      if (next < steps.length) { slots[next].classList.add('now'); hint.textContent = steps[i].tip || `对了！接着找第 ${next + 1} 步。`; }
      else { sfx.good(); hint.innerHTML = `<b class="okc">全部正确！</b>${outro}`; timer = setTimeout(() => done(score(mistakes, 0, fine)), readTime(outro)); }
    } else {
      mistakes++; sfx.bad(); shake(b);
      hint.textContent = steps[next].clue;
    }
  }));
  return () => clearTimeout(timer);
}

// One card at a time: pick a verdict, then learn why.
function judgeDrill(root, done, { head, sub, items, opts, card, answer, why, prompt, fine = 1, cls = '' }) {
  let i = 0, mistakes = 0, lock = false, timer = 0;
  root.innerHTML = `
    <div class="g-head"><b id="jHead"></b><span>${sub}</span></div>
    <div class="judge ${cls}">
      <div class="jcard" id="jCard"></div>
      <div class="jopts" style="--n:${opts.length}">${opts.map((o, k) => `<button class="jopt" data-id="${o.id}" ${o.color ? `style="--oc:${o.color}"` : ''}><small>${k + 1}</small><b>${o.name}</b>${o.sub ? `<span>${o.sub}</span>` : ''}</button>`).join('')}</div>
      <p class="g-hint" id="jHint"></p>
    </div>`;
  const hint = $('#jHint', root), cardEl = $('#jCard', root);
  function show() {
    lock = false;
    $('#jHead', root).textContent = head(i, items.length);
    cardEl.className = 'jcard';
    cardEl.innerHTML = card(items[i]);
    hint.textContent = prompt(items[i]);
    root.querySelectorAll('.jopt').forEach(b => { b.disabled = false; b.classList.remove('right', 'wrong'); });
  }
  function nextItem() { clearTimeout(timer); i++; if (i < items.length) show(); else done(score(mistakes, 0, fine), mistakes); }
  function choose(id) {
    if (lock) return;
    lock = true;
    const it = items[i], want = answer(it), w = why(it);
    root.querySelectorAll('.jopt').forEach(b => { b.disabled = true; if (b.dataset.id === want) b.classList.add('right'); else if (b.dataset.id === id) b.classList.add('wrong'); });
    if (id === want) {
      sfx.good(); cardEl.classList.add('ok');
      hint.innerHTML = `<b class="okc">正确！</b>${w}`;
      timer = setTimeout(nextItem, readTime(w));
    } else {
      mistakes++; sfx.bad(); shake(cardEl); cardEl.classList.add('no');
      hint.innerHTML = `<b class="noc">应该选“${opts.find(o => o.id === want).name}”。</b>${w} <button class="btn small" id="jNext">知道了，下一个</button>`;
      peek($('#jNext', root));
      $('#jNext', root).addEventListener('click', () => { sfx.click(); nextItem(); });
    }
  }
  root.querySelectorAll('.jopt').forEach(b => b.addEventListener('click', () => choose(b.dataset.id)));
  const onKey = e => {
    const k = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (k >= 0 && k < opts.length) choose(opts[k].id);
    else if (e.code === 'Enter' && $('#jNext', root)) { e.preventDefault(); $('#jNext', root).click(); }
  };
  addEventListener('keydown', onKey);
  show();
  return () => { clearTimeout(timer); removeEventListener('keydown', onKey); };
}

// Cartoon animal patients and clients.
export function face(kind, fur, happy) {
  const st = 'stroke="#3b2f3f" stroke-width="3"';
  const ears = {
    bunny: `<ellipse cx="42" cy="24" rx="10" ry="27" fill="${fur}" ${st}/><ellipse cx="78" cy="24" rx="10" ry="27" fill="${fur}" ${st}/><ellipse cx="42" cy="26" rx="4" ry="17" fill="#ffb3c4"/><ellipse cx="78" cy="26" rx="4" ry="17" fill="#ffb3c4"/>`,
    bear: `<circle cx="28" cy="42" r="15" fill="${fur}" ${st}/><circle cx="92" cy="42" r="15" fill="${fur}" ${st}/><circle cx="28" cy="42" r="7" fill="#e7b48c"/><circle cx="92" cy="42" r="7" fill="#e7b48c"/>`,
    cat: `<path d="M26 54L32 14 58 38z" fill="${fur}" ${st} stroke-linejoin="round"/><path d="M94 54L88 14 62 38z" fill="${fur}" ${st} stroke-linejoin="round"/>`,
    dog: `<ellipse cx="24" cy="66" rx="12" ry="24" fill="#8a5a3c" ${st} transform="rotate(18 24 66)"/><ellipse cx="96" cy="66" rx="12" ry="24" fill="#8a5a3c" ${st} transform="rotate(-18 96 66)"/>`,
    panda: `<circle cx="30" cy="40" r="14" fill="#2f2a33" ${st}/><circle cx="90" cy="40" r="14" fill="#2f2a33" ${st}/>`,
    deer: `<path d="M46 38Q42 22 36 10M40 24Q32 22 27 14M74 38Q78 22 84 10M80 24Q88 22 93 14" fill="none" stroke="#9a6a40" stroke-width="5" stroke-linecap="round"/><ellipse cx="22" cy="56" rx="17" ry="8" fill="${fur}" ${st} transform="rotate(-24 22 56)"/><ellipse cx="98" cy="56" rx="17" ry="8" fill="${fur}" ${st} transform="rotate(24 98 56)"/><ellipse cx="23" cy="56" rx="9" ry="3.4" fill="#f3c9a8" transform="rotate(-24 23 56)"/><ellipse cx="97" cy="56" rx="9" ry="3.4" fill="#f3c9a8" transform="rotate(24 97 56)"/>`,
    fox: `<path d="M24 58L28 12 60 40z" fill="${fur}" ${st} stroke-linejoin="round"/><path d="M96 58L92 12 60 40z" fill="${fur}" ${st} stroke-linejoin="round"/><path d="M32 46L33 24 48 38z" fill="#fff3e6"/><path d="M88 46L87 24 72 38z" fill="#fff3e6"/>`,
  }[kind];
  const mouth = happy ? '<path d="M50 88q10 9 20 0" fill="none" stroke="#3b2f3f" stroke-width="3" stroke-linecap="round"/>' : '<path d="M50 92q10-8 20 0" fill="none" stroke="#3b2f3f" stroke-width="3" stroke-linecap="round"/>';
  const muzzle = kind === 'fox' ? '<path d="M34 80q26 30 52 0q-8 20-26 22q-18-2-26-22z" fill="#fff3e6"/>' : '';
  const marks = {
    panda: '<ellipse cx="44" cy="67" rx="10" ry="13" fill="#2f2a33" transform="rotate(28 44 67)"/><ellipse cx="76" cy="67" rx="10" ry="13" fill="#2f2a33" transform="rotate(-28 76 67)"/>',
    deer: '<ellipse cx="60" cy="88" rx="19" ry="13" fill="#f6e3cc"/><circle cx="50" cy="45" r="3" fill="#fff3e3"/><circle cx="62" cy="41" r="2.6" fill="#fff3e3"/><circle cx="71" cy="47" r="2.2" fill="#fff3e3"/>',
  }[kind] || '';
  const eyes = kind === 'panda'
    ? '<circle cx="45" cy="66" r="4.6" fill="#fff"/><circle cx="75" cy="66" r="4.6" fill="#fff"/><circle cx="45.6" cy="66.4" r="2.6" fill="#3b2f3f"/><circle cx="74.4" cy="66.4" r="2.6" fill="#3b2f3f"/>'
    : '<circle cx="45" cy="66" r="5" fill="#3b2f3f"/><circle cx="75" cy="66" r="5" fill="#3b2f3f"/><circle cx="47" cy="64" r="1.6" fill="#fff"/><circle cx="77" cy="64" r="1.6" fill="#fff"/>';
  return `<svg viewBox="0 0 120 124" class="face" aria-hidden="true">${ears}<circle cx="60" cy="72" r="42" fill="${fur}" ${st}/>${muzzle}${marks}${eyes}<ellipse cx="60" cy="79" rx="5" ry="3.5" fill="#3b2f3f"/><ellipse cx="37" cy="82" rx="7" ry="4" fill="#ff9fae" opacity=".85"/><ellipse cx="83" cy="82" rx="7" ry="4" fill="#ff9fae" opacity=".85"/>${mouth}${happy ? '' : '<path d="M95 52q4 8 0 12q-4-4 0-12z" fill="#7fd0f5"/>'}</svg>`;
}

// Manager lessons, part 1: share out a fixed pool (people, money, ingredients) across a plan.
// Each row has an exact need (`want`) or a floor (`min`); a pool `total`, when given, must be used up.
function planDrill(root, done, { res, unit, rounds, outro }) {
  let r = 0, mistakes = 0, timer = 0, vals = [];
  function render() {
    const R = rounds[r];
    vals = R.rows.map(() => 0);
    root.innerHTML = `
      <div class="g-head"><b>第 ${r + 1} / ${rounds.length} 份计划 · ${R.title}</b><span>${R.sub}</span></div>
      <div class="plan-board">
        ${R.total ? `<div class="pool"><span>已安排 <b id="pUsed">0</b> / ${R.total} ${unit}${res}</span><i><b id="pBar"></b></i></div>` : ''}
        <ul class="plan-rows">${R.rows.map((w, k) => `
          <li data-k="${k}"><div class="pr-t"><b>${w.name}</b><span>${w.need}</span></div>
            <div class="stepper"><button class="st-btn" data-d="-1" aria-label="${w.name}减少">−</button><output id="pv${k}">0</output><button class="st-btn" data-d="1" aria-label="${w.name}增加">+</button></div>
            <em class="pr-ok" aria-hidden="true"></em></li>`).join('')}</ul>
        <div class="row"><button class="btn" id="pCheck">检查方案</button><button class="btn ghost" id="pReset">清零</button></div>
      </div>
      <p class="g-hint" id="pHint">${R.tip}</p>`;
    root.querySelectorAll('.plan-rows li').forEach(li => {
      const k = +li.dataset.k;
      li.querySelectorAll('.st-btn').forEach(b => b.addEventListener('click', () => {
        const v = Math.max(0, Math.min(R.max, vals[k] + +b.dataset.d * R.step));
        if (v === vals[k]) return;
        vals[k] = v; sfx.click(); draw();
      }));
    });
    $('#pCheck', root).addEventListener('click', check);
    $('#pReset', root).addEventListener('click', () => { sfx.click(); vals = vals.map(() => 0); draw(); });
    draw();
  }
  function draw() {
    const R = rounds[r];
    vals.forEach((v, k) => { $(`#pv${k}`, root).textContent = v; root.querySelector(`.plan-rows li[data-k="${k}"]`).classList.remove('ok', 'bad'); });
    if (R.total) {
      const used = vals.reduce((a, b) => a + b, 0);
      $('#pUsed', root).textContent = used;
      const bar = $('#pBar', root);
      bar.style.width = Math.min(100, used / R.total * 100) + '%';
      bar.parentElement.classList.toggle('over', used > R.total);
    }
  }
  function check() {
    const R = rounds[r];
    let problem = '';
    R.rows.forEach((w, k) => {
      const v = vals[k], ok = w.min !== undefined ? v >= w.min : v === w.want;
      const li = root.querySelector(`.plan-rows li[data-k="${k}"]`);
      li.classList.toggle('ok', ok); li.classList.toggle('bad', !ok);
      if (!ok && !problem) problem = w.min !== undefined ? `${w.name}：${w.need}，现在只有 ${v} ${unit}。` : `${w.name}：${w.need}，${v < w.want ? '还不够' : '安排多了'}。再算一算？`;
    });
    if (!problem && R.total) {
      const used = vals.reduce((a, b) => a + b, 0);
      if (used < R.total) problem = `还有 ${R.total - used} ${unit}${res}没有安排。${R.left || ''}`;
      else if (used > R.total) problem = `一共只有 ${R.total} ${unit}${res}，多安排了 ${used - R.total} ${unit}。`;
    }
    const hint = $('#pHint', root);
    if (problem) {
      mistakes++; sfx.bad(); shake($('#pCheck', root));
      hint.textContent = problem; peek(hint);
      return;
    }
    sfx.good();
    root.querySelectorAll('.st-btn, #pCheck, #pReset').forEach(b => { b.disabled = true; });
    const last = r === rounds.length - 1, msg = last ? outro : R.done;
    hint.innerHTML = `<b class="okc">方案通过！</b>${msg}`; peek(hint);
    timer = setTimeout(() => { r++; if (r < rounds.length) render(); else done(score(mistakes, 0, 2)); }, readTime(msg));
  }
  render();
  return () => clearTimeout(timer);
}

// Manager lessons, part 2: choose what fits in limited time. Musts are found from the reasons on each card.
function pickDrill(root, done, { unit, rounds, outro }) {
  let r = 0, mistakes = 0, timer = 0, on = new Set();
  function render() {
    const R = rounds[r];
    on = new Set();
    root.innerHTML = `
      <div class="g-head"><b>第 ${r + 1} / ${rounds.length} 份计划 · ${R.title}</b><span>${R.sub}</span></div>
      <div class="pool"><span>已安排 <b id="kUsed">0</b> / ${R.cap} ${unit}</span><i><b id="kBar"></b></i></div>
      <div class="picks">${R.cards.map((c, k) => `<button class="pick" data-k="${k}" aria-pressed="false"><span class="pk-t"><b>${c.name}</b><small>${c.why}</small></span><em>${c.cost} ${unit}</em></button>`).join('')}</div>
      <div class="row"><button class="btn" id="kCheck">确定计划</button></div>
      <p class="g-hint" id="kHint">${R.tip}</p>`;
    root.querySelectorAll('.pick').forEach(b => b.addEventListener('click', () => {
      const k = +b.dataset.k;
      if (on.has(k)) on.delete(k); else on.add(k);
      sfx.click(); draw();
    }));
    $('#kCheck', root).addEventListener('click', check);
    draw();
  }
  const used = () => [...on].reduce((a, k) => a + rounds[r].cards[k].cost, 0);
  function draw() {
    const R = rounds[r], u = used();
    root.querySelectorAll('.pick').forEach(b => { const s = on.has(+b.dataset.k); b.classList.toggle('on', s); b.setAttribute('aria-pressed', s); b.classList.remove('miss'); });
    $('#kUsed', root).textContent = u;
    const bar = $('#kBar', root);
    bar.style.width = Math.min(100, u / R.cap * 100) + '%';
    bar.parentElement.classList.toggle('over', u > R.cap);
  }
  function check() {
    const R = rounds[r], u = used(), hint = $('#kHint', root);
    const miss = R.cards.map((c, k) => [c, k]).filter(([c, k]) => c.must && !on.has(k));
    let problem = '';
    if (miss.length) {
      problem = `「${miss[0][0].name}」不能少：${miss[0][0].must}`;
      miss.forEach(([, k]) => root.querySelector(`.pick[data-k="${k}"]`).classList.add('miss'));
    } else if (u > R.cap) problem = `超出了 ${u - R.cap} ${unit}，做不完的。去掉一项不那么急的吧。`;
    else if (R.cap - u > R.slack) problem = `还空着 ${R.cap - u} ${unit}。时间很宝贵，再加一项能做完的吧。`;
    if (problem) { mistakes++; sfx.bad(); shake($('#kCheck', root)); hint.textContent = problem; peek(hint); return; }
    sfx.good();
    root.querySelectorAll('.pick, #kCheck').forEach(b => { b.disabled = true; });
    const last = r === rounds.length - 1, msg = last ? outro : R.done;
    hint.innerHTML = `<b class="okc">计划通过！</b>${msg}`; peek(hint);
    timer = setTimeout(() => { r++; if (r < rounds.length) render(); else done(score(mistakes, 0, 2)); }, readTime(msg));
  }
  render();
  return () => clearTimeout(timer);
}

const avRoster = (root, done) => planDrill(root, done, {
  res: '', unit: '人',
  rounds: [
    { title: '今晚的维修任务', sub: '按任务需要分配人手，13 位机务都要上岗', total: 13, step: 1, max: 16,
      tip: '先算出每个小组要几个人，再用 + − 按钮分配。',
      rows: [{ name: '航前检查组', need: '3 架飞机，每架要 2 人', want: 6 }, { name: '发动机组', need: '1 台发动机做内窥检查，要 4 人', want: 4 }, { name: '轮胎刹车组', need: '换 3 个机轮，每个 1 人', want: 3 }],
      done: '6 + 4 + 3 = 13，人手刚刚好。' },
    { title: '假期航班高峰', sub: '航班变多了，16 位机务重新排班', total: 16, step: 1, max: 16,
      tip: '待命小组是“至少 2 人”：先排好其他小组，剩下的人都去待命。',
      left: '剩下的人可以去待命小组。',
      rows: [{ name: '航前检查组', need: '2 架飞机，每架 2 人', want: 4 }, { name: '发动机组', need: '2 台发动机，每台 3 人', want: 6 }, { name: '轮胎刹车组', need: '复查 4 个机轮，每个 1 人', want: 4 }, { name: '待命小组', need: '随时处理突发故障，至少 2 人', min: 2 }] },
  ],
  outro: '人人有岗位、航班不延误——这就是机库主管每天开工前的功课。',
});

const drRoster = (root, done) => planDrill(root, done, {
  res: '医生', unit: '位',
  rounds: [
    { title: '周一上午', sub: '7 位医生，按病人数排班', total: 7, step: 1, max: 10,
      tip: '病人数 ÷ 每位医生能照顾的人数 = 需要几位医生。',
      rows: [{ name: '门诊', need: '预计 60 位小病人，每位医生一上午看 20 位', want: 3 }, { name: '病房', need: '住着 16 位小病人，每位医生管 8 位', want: 2 }, { name: '急诊', need: '按规定随时要有 2 位医生值班', want: 2 }],
      done: '60 ÷ 20 = 3，16 ÷ 8 = 2，再加急诊 2 位，正好 7 位。' },
    { title: '流感高峰', sub: '病人变多了，10 位医生全部上岗', total: 10, step: 1, max: 10,
      tip: '病人多了，门诊和病房都要重新算。急诊“至少 2 位”。',
      left: '剩下的医生可以去急诊。',
      rows: [{ name: '门诊', need: '预计 100 位小病人，每位医生看 20 位', want: 5 }, { name: '病房', need: '住着 24 位小病人，每位医生管 8 位', want: 3 }, { name: '急诊', need: '至少 2 位医生值班', min: 2 }] },
  ],
  outro: '排得合理，小病人就不用久等。科室主任既要会看病，也要会安排团队。',
});

const chPrep = (root, done) => planDrill(root, done, {
  res: '', unit: '份',
  rounds: [
    { title: '午市备料', sub: '预计卖出 20 份海南鸡饭', step: 10, max: 90,
      tip: '备料数量 = 份数 × 每份用量。每按一次 + 加 10。',
      rows: [{ name: '鸡油饭', need: '每份 1 碗', want: 20 }, { name: '白斩鸡', need: '每份 4 片', want: 80 }, { name: '黄瓜片', need: '每份 3 片', want: 60 }, { name: '辣椒酱', need: '每份 1 小碟', want: 20 }],
      done: '20 × 4 = 80，20 × 3 = 60。不断货，也不浪费。' },
    { title: '晚市备料', sub: '预计 15 份鸡饭 + 10 碗叻沙', step: 5, max: 60,
      tip: '两道菜都用到的食材，要把用量加在一起。每按一次 + 加 5。',
      rows: [{ name: '鸡油饭', need: '鸡饭每份 1 碗', want: 15 }, { name: '粗米粉', need: '叻沙每碗 1 份', want: 10 }, { name: '黄瓜片', need: '鸡饭每份 2 片', want: 30 }, { name: '辣椒酱', need: '鸡饭、叻沙每份都要 1 小碟', want: 25 }] },
  ],
  outro: '准确的备料单，让档口开档时不慌不忙，食材也一点不浪费。',
});

const mnEvent = (root, done) => planDrill(root, done, {
  res: '经费', unit: '新元',
  rounds: [
    { title: '社区防诈骗宣传活动', sub: '活动经费 1000 新元，要全部分完', total: 1000, step: 50, max: 1000,
      tip: '先排固定开销，再满足“至少”的项目，剩下的钱自己决定放在哪里。每按一次 + 加 50 新元。',
      left: '剩下的钱可以多买礼品，或者多留备用金。',
      rows: [{ name: '民众俱乐部场地', need: '固定 200 新元', want: 200 }, { name: '宣传册', need: '印 300 份，每份 1 新元', want: 300 }, { name: '小礼品', need: '至少 200 新元', min: 200 }, { name: '备用金', need: '至少 100 新元，以防万一', min: 100 }],
      done: '固定的算准了，“至少”的也满足了，钱一分不差。' },
    { title: '亲子理财课', sub: '活动经费 800 新元，要全部分完', total: 800, step: 50, max: 800,
      tip: '学习单和奖品都要用乘法算。每按一次 + 加 50 新元。',
      left: '剩下的钱可以放进备用金。',
      rows: [{ name: '讲师交通费', need: '固定 100 新元', want: 100 }, { name: '学习单', need: '印 60 份，每份 5 新元', want: 300 }, { name: '存钱罐奖品', need: '20 个，每个 10 新元', want: 200 }, { name: '备用金', need: '至少 100 新元', min: 100 }] },
  ],
  outro: '先固定、再最低、留备用、对总数——管理一个团队的钱，靠的是清楚的预算。',
});

const cdSprint = (root, done) => pickDrill(root, done, {
  unit: '天',
  rounds: [
    { title: '下一个版本', sub: '团队有 10 个工作日，挑选要做的任务', cap: 10, slack: 1,
      tip: '看每张卡片上的说明：哪些是必须做的？先选上它们，再用剩下的时间挑别的。',
      cards: [
        { name: '修复：点登录就闪退', why: '很多用户都在反馈', cost: 2, must: '影响很多用户的严重 bug，要最先修。' },
        { name: '上线前安全检查', why: '公司规定每次上线都要做', cost: 2, must: '规定必须做的检查，一次也不能跳过。' },
        { name: '机器人新动作：跳舞', why: '已经答应用户这个版本上线', cost: 3, must: '答应用户的事要做到。' },
        { name: '夜间模式', why: '有用户提了建议', cost: 2 },
        { name: '新皮肤商店', why: '想做，但很费时间', cost: 4 },
        { name: '按钮音效', why: '一个小改进', cost: 1 },
      ],
      done: '必须做的 7 天全排上了，剩下的时间也没浪费。' },
    { title: '紧急修复版本', sub: '只有 6 个工作日，先救急', cap: 6, slack: 1,
      tip: '紧急版本只解决要紧的问题。哪个 bug 会让用户吃亏？',
      cards: [
        { name: '修复：付款页面算错钱', why: '会让用户多付钱', cost: 3, must: '让用户多付钱的 bug 最要紧，必须马上修。' },
        { name: '回归测试', why: '改完要把重要功能全测一遍', cost: 2, must: '改了代码就要重新测试，确认没弄坏别的功能。' },
        { name: '新功能：好友排行榜', why: '大家想要，但不着急', cost: 3 },
        { name: '修复：图片偶尔加载慢', why: '影响不大', cost: 2 },
        { name: '更新使用说明', why: '一个小改进', cost: 1 },
      ] },
  ],
  outro: '先保证软件好好用，再做锦上添花的功能——这就是技术经理的取舍。',
});

const ecPlan = (root, done) => pickDrill(root, done, {
  unit: '小时',
  rounds: [
    { title: '本周采样', sub: '采样车这周能用 8 小时', cap: 8, slack: 1,
      tip: '先找出必须测的点位：有人反映问题的、按规定必测的。剩下的时间再安排例行点位。',
      cards: [
        { name: '工业区排水渠', why: '居民反映：水沟有怪味', cost: 3, must: '有人反映的地方可能正在污染，要尽快测清楚。' },
        { name: '蓄水池取水口', why: '大家喝的水，规定每周必测', cost: 2, must: '大家喝的水，按规定每周都要测。' },
        { name: '公园池塘', why: '例行监测', cost: 1 },
        { name: '社区排水渠', why: '例行监测', cost: 2 },
        { name: '远处的蓄水池', why: '例行监测，路很远', cost: 4 },
      ],
      done: '反映问题的排水渠和取水口都排上了，剩下的时间也用上了。' },
    { title: '暴雨过后', sub: '采样车只剩 6 小时', cap: 6, slack: 1,
      tip: '热带暴雨会把垃圾和泥沙冲进水道。哪些地方最需要马上去看看？',
      cards: [
        { name: '大排水渠出口', why: '暴雨后容易冲进垃圾和泥沙', cost: 2, must: '暴雨后最容易出问题，要尽快测。' },
        { name: '蓄水池取水口', why: '大家喝的水，规定每周必测', cost: 2, must: '大家喝的水，按规定每周都要测。' },
        { name: '学校旁的水道', why: '老师反映水变浑了', cost: 1, must: '有人反映问题，就要去查清楚。' },
        { name: '公园池塘', why: '例行监测', cost: 1 },
        { name: '远处的蓄水池', why: '例行监测，路很远', cost: 3 },
      ] },
  ],
  outro: '时间有限，先测最要紧的地方——监测站站长要学会分清轻重缓急。',
});

// ===================== 1. Aviation engineer =====================
// A side-on airliner (our own drawing, no airline livery), nose to the right.
const PLANE = `<svg viewBox="0 0 160 60" aria-hidden="true"><path d="M15 23L7 4h12l19 19z" fill="#1d9a9a"/><path d="M8 31c0-6 6-9 14-9h112c12 0 20 4 24 9-4 5-12 9-24 9H22c-8 0-14-3-14-9z" fill="#f6f8fa" stroke="#8a97a6" stroke-width="1.5"/><rect x="22" y="32" width="118" height="3" fill="#1d9a9a"/>${Array.from({ length: 12 }, (_, k) => `<circle cx="${40 + k * 7.5}" cy="28" r="1.9" fill="#3d5a73"/>`).join('')}<path d="M139 25h9l5 5h-14z" fill="#2f4f6f"/><path d="M68 34L52 54h12l30-20z" fill="#c9d3dd" stroke="#8a97a6"/><rect x="66" y="40" width="24" height="9" rx="4.5" fill="#8a97a6"/><path d="M50 40v5M136 40v5" stroke="#555" stroke-width="2"/><circle cx="50" cy="47" r="3.6" fill="#333"/><circle cx="136" cy="47" r="3" fill="#333"/></svg>`;
const plScene = () => `<div class="rk-scene pl-scene" id="rkScene"><div class="pl-plane">${PLANE}</div><div class="rk-pad pl-run"></div></div>`;

function avWalk(root, done) {
  return orderDrill(root, done, {
    head: '航前检查 · 绕机一圈', sub: '按工卡上的顺序，排出正确的步骤',
    intro: '按顺序点击步骤卡片，从第 1 步开始。',
    outro: '工卡上的每一步都做完、签了字，这架飞机才算检查好了。',
    steps: [
      { text: '领取工卡，核对飞机注册号', tip: '先确认“我检查的是哪一架飞机”，可别查错了！', clue: '第 1 步：开工前，先拿到任务单，认准飞机。' },
      { text: '清点工具箱，每件工具都登记', tip: '工具一件一件登记，收工时才能对得上数。', clue: '第 2 步：干活之前，先把带去的工具数清楚。' },
      { text: '从机头开始，绕飞机走一圈逐项检查', tip: '机头、机翼、起落架、发动机、机尾……一处都不漏。', clue: '第 3 步：现在去飞机旁边检查。' },
      { text: '把发现的问题写进记录本', tip: '发现问题要写下来，不能只靠脑子记。', clue: '第 4 步：检查时发现的问题要怎么办？' },
      { text: '再次清点工具，一件不少', tip: '少一件工具都不行：它可能掉进了发动机里！', clue: '第 5 步：离开飞机之前，再确认一次工具。' },
      { text: '签字，交给放行工程师', clue: '最后一步：签上名字，把工卡交出去。' },
    ],
  });
}

function avQA(root, done) {
  const gauge = it => {
    const p = v => ((v - it.min) / (it.max - it.min) * 100).toFixed(1);
    return `<div class="gauge"><span class="g-zone" style="left:${p(it.lo)}%;width:${p(it.hi) - p(it.lo)}%"></span><i class="g-mark" style="left:${p(it.val)}%"><b>${it.val}</b></i><em style="left:${p(it.lo)}%">${it.lo}</em><em style="left:${p(it.hi)}%">${it.hi}</em></div>`;
  };
  const ITEMS = shuffle([
    { part: '主起落架轮胎', check: '胎压', std: '13～15 巴', val: 11, lo: 13, hi: 15, min: 8, max: 18, ok: false, why: '11 比标准的 13 还低：胎压不足，起飞降落时轮胎会过热，甚至爆胎。要先充气到标准范围，再复查一次。' },
    { part: '发动机', check: '滑油量', std: '12～18 升', val: 15, lo: 12, hi: 18, min: 6, max: 24, ok: true, why: '15 升在标准范围里，发动机润滑正常。' },
    { part: '刹车', check: '磨损指示销', std: '指示销要露出来', res: '指示销已经和刹车外壳齐平，看不到了', ok: false, why: '指示销齐平，说明刹车片快磨完了。要换上新刹车，才能放行。' },
    { part: '机翼前缘', check: '外观检查', std: '表面光滑，没有凹坑和裂纹', res: '发现一个鸟撞留下的小凹坑', ok: false, why: '鸟撞可能伤到机翼结构。要按手册量一量凹坑大小，工程师评估、修好以后才能飞。' },
    { part: '客舱应急灯', check: '功能测试', std: '按下测试键，全部点亮', res: '全部点亮', ok: true, why: '紧急时，应急灯会给乘客指路。全部正常才合格。' },
    { part: '货舱门', check: '关闭检查', std: '关好，锁扣全部到位', res: '已关好，锁扣全部到位', ok: true, why: '舱门锁好，飞行中才安全。' },
  ]);
  return judgeDrill(root, done, {
    head: (i, n) => `检查单 · 第 ${i + 1} / ${n} 项`,
    sub: '把检查结果和维修手册比一比',
    items: ITEMS,
    opts: [{ id: 'pass', name: '合格', sub: '可以放行', color: '#2f9e5b' }, { id: 'fail', name: '不合格', sub: '先修好再飞', color: '#d9473c' }],
    card: it => `<div class="qa"><p class="qa-k">${it.part}</p><h4>${it.check}</h4><dl><dt>标准</dt><dd>${it.std}</dd><dt>${it.val != null ? '实测' : '检查结果'}</dt><dd class="v">${it.val != null ? it.val : it.res}</dd></dl>${it.val != null ? gauge(it) : ''}</div>`,
    answer: it => (it.ok ? 'pass' : 'fail'),
    why: it => it.why,
    prompt: it => (it.val != null ? '实测数据在绿色的标准范围里吗？' : '检查结果符合手册标准吗？'),
  });
}

function avDispatch(root, done) {
  const SYS = [
    ['燃油', '燃油已经按飞行计划加好，油单签了字。', '加的油比飞行计划少了 2 吨。', '油不够，就飞不到目的地。必须先补足燃油！'],
    ['货舱', '行李和货物都已绑好，重量分布正常。', '有一个货盘没有绑紧。', '起飞和颠簸时货物会滑动，影响飞机平衡。必须重新绑好！'],
    ['客舱', '乘客已经坐好，安全演示做完了。', '有一件行李堵住了紧急出口。', '紧急出口必须一直畅通，要先把行李放好。'],
    ['维修记录', '所有维修项目都已完成，签字齐全。', '记录本上还有一个故障没有处理完。', '有没处理完的故障，就不能放行。要先修好，或者按手册处理。'],
    ['天气', '天气晴，风不大，适合起飞。', '跑道上空出现了雷暴。', '雷暴会带来强风和闪电，要等它过去再起飞。'],
  ];
  const bad = new Set(shuffle([0, 1, 2, 3, 4]).slice(0, 2));
  const items = SYS.map((s, k) => ({ sys: s[0], msg: bad.has(k) ? s[2] : s[1], go: !bad.has(k), why: bad.has(k) ? s[3] : `${s[0]}没有问题。` }));
  let stop = () => {}, poll = 0, fails = 0, raf = 0, phase = 'poll', pos = 0, dir = 1, zoneL = 40, zoneW = 20, speed = 75, last = 0;
  const timers = [];
  stop = judgeDrill(root, (st, m) => { poll = m; stop(); hold(); }, {
    head: (i, n) => `放行检查 · 第 ${i + 1} / ${n} 项`,
    sub: '放行前逐项确认：准备好了吗？',
    items,
    opts: [{ id: 'go', name: 'GO', sub: '可以起飞', color: '#2f9e5b' }, { id: 'nogo', name: 'NO-GO', sub: '暂停，先解决', color: '#d9473c' }],
    card: it => `<div class="radio"><p class="qa-k">${it.sys} · 报告</p><h4>“${it.msg}”</h4></div>`,
    answer: it => (it.go ? 'go' : 'nogo'),
    why: it => it.why,
    prompt: it => `放行工程师：“${it.sys}，准备好了吗？”`,
  });
  function hold() {
    const probs = items.filter(it => !it.go);
    root.innerHTML = `
      <div class="g-head"><b>暂停放行 · 先解决问题</b><span>只要有一项 NO-GO，就要先停下来</span></div>
      <ul class="fixlist">${probs.map(p => `<li><b>${p.sys}</b><span>${p.msg}</span><em>处理中…</em></li>`).join('')}</ul>
      <p class="g-hint" id="fxHint">放行工程师：“暂停放行！先把问题处理好。”</p>`;
    const lis = root.querySelectorAll('.fixlist li');
    probs.forEach((p, k) => timers.push(setTimeout(() => { lis[k].classList.add('fixed'); lis[k].querySelector('em').textContent = '已解决 ✓'; sfx.pop(); }, 1000 + k * 900)));
    timers.push(setTimeout(() => { $('#fxHint', root).textContent = '再次确认：全部 GO！签字放行，飞机滑向跑道。'; sfx.good(); }, 1000 + probs.length * 900));
    timers.push(setTimeout(takeoff, 2400 + probs.length * 900));
  }
  function takeoff() {
    phase = 'launch';
    root.innerHTML = `
      <div class="g-head"><b>跑道 · 起飞</b><span>塔台：“可以起飞。”</span></div>
      <div class="rk">${plScene()}
        <div class="rk-side">
          <div class="meter" id="rkMeter"><div class="zone" id="rkZone"></div><div class="needle" id="rkNeedle"></div></div>
          <button class="btn lime big" id="rkFire">起飞！</button>
          <p class="g-hint" id="rkHint">飞机加速滑跑。指针走进绿色区域时，按下“起飞！”（或空格键），帮机长抓准时机。</p>
        </div>
      </div>`;
    newZone();
    last = performance.now();
    raf = requestAnimationFrame(tick);
    $('#rkFire', root).addEventListener('pointerdown', e => { e.preventDefault(); fire(); });
  }
  function newZone() { zoneL = 12 + Math.random() * (88 - 12 - zoneW); const z = $('#rkZone', root); z.style.left = zoneL + '%'; z.style.width = zoneW + '%'; }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    pos += dir * speed * dt;
    if (pos > 100) { pos = 100; dir = -1; }
    if (pos < 0) { pos = 0; dir = 1; }
    $('#rkNeedle', root).style.left = pos + '%';
    raf = requestAnimationFrame(tick);
  }
  function fire() {
    if (phase !== 'launch') return;
    const hint = $('#rkHint', root);
    if (pos >= zoneL - 1 && pos <= zoneL + zoneW + 1) {
      phase = 'done'; cancelAnimationFrame(raf); sfx.launch();
      $('#rkScene', root).classList.add('launch');
      hint.innerHTML = '<b class="okc">起飞！</b>“飞机爬升正常！”——一路平安！';
      timers.push(setTimeout(() => done(score(poll + fails, 0, 2)), 2600));
    } else {
      fails++; sfx.bad(); shake($('#rkMeter', root));
      if (fails >= 2) { zoneW = 32; speed = 55; hint.textContent = '没关系！绿色区域调宽了一点，再试一次。'; }
      else hint.textContent = '差一点点！盯住绿色区域再按。';
      newZone();
    }
  }
  const onKey = e => { if (e.code === 'Space' && phase === 'launch') { e.preventDefault(); if (!e.repeat) fire(); } };
  addEventListener('keydown', onKey);
  return () => { stop(); timers.forEach(clearTimeout); cancelAnimationFrame(raf); removeEventListener('keydown', onKey); };
}

// ===================== 2. Paediatrician =====================
function drWash(root, done) {
  return orderDrill(root, done, {
    head: '手卫生 · 七步洗手法', sub: '口诀：内、外、夹、弓、大、立、腕', keyed: true,
    intro: '按口诀的顺序，找出每一步对应的动作卡片。',
    outro: '每一步都要认真揉搓，整个洗手过程至少 40 秒，细菌就被冲走啦！',
    steps: [
      { key: '内', text: '掌心相对，手指并拢，相互揉搓', clue: '第 1 步“内”：先洗手掌心，两个手心面对面。' },
      { key: '外', text: '手心对着手背，沿指缝揉搓，两手交换', clue: '第 2 步“外”：洗手背，一只手的手心盖在另一只手的手背上。' },
      { key: '夹', text: '掌心相对，十指交叉，沿指缝揉搓', clue: '第 3 步“夹”：手指交叉夹在一起，洗指缝。' },
      { key: '弓', text: '弯曲手指关节，在另一只手的掌心转动揉搓', clue: '第 4 步“弓”：把手指弯成一张小弓。' },
      { key: '大', text: '一只手握住另一只手的大拇指，转动揉搓', clue: '第 5 步“大”：洗大拇指。' },
      { key: '立', text: '五个指尖并拢立起来，在另一只手的掌心揉搓', clue: '第 6 步“立”：指尖立起来洗。' },
      { key: '腕', text: '握住手腕转动揉搓，两手交换', clue: '第 7 步“腕”：最后洗手腕。' },
    ],
  });
}

const TX = t => 70 + (t - 35) * 60;
function thermoSVG() {
  let ticks = '';
  for (let k = 0; k <= 70; k++) {
    const x = TX(35 + k / 10), major = k % 10 === 0, half = k % 5 === 0;
    ticks += `<line x1="${x}" x2="${x}" y1="58" y2="${major ? 76 : half ? 70 : 65}"${major ? ' class="mj"' : ''}/>`;
    if (major) ticks += `<text x="${x}" y="96">${35 + k / 10}</text>`;
  }
  return `<svg viewBox="0 0 530 104" class="thermo" role="img" aria-label="体温计"><rect x="40" y="26" width="480" height="28" rx="14" class="glass"/><circle cx="40" cy="40" r="21" class="glass"/><circle cx="40" cy="40" r="13" class="merc"/><rect x="40" y="36" width="${TX(35) - 40}" height="8" rx="4" class="merc" id="merc"/><line x1="${TX(37)}" x2="${TX(37)}" y1="29" y2="51" class="r37"/><g class="ticks">${ticks}</g><text x="508" y="18" class="unit">°C</text></svg>`;
}

function drTemp(root, done) {
  const PTS = shuffle([
    { who: '小狗', kind: 'dog', fur: '#f3d3a6', t: 36.6, say: '我是来做健康检查的。' },
    { who: '小兔', kind: 'bunny', fur: '#f9eef3', t: 38.4, say: '我头有点晕，身上烫烫的。' },
    { who: '小猫', kind: 'cat', fur: '#f6b26b', t: 37.5, say: '我觉得有一点点热。' },
    { who: '小熊', kind: 'bear', fur: '#c9905f', t: 39.6, say: '我好难受，还一直在发抖……' },
  ]);
  const LV = { ok: ['正常', '36.0～37.2°C', '体温正常，身体棒棒的！'], fever: ['发热', '37.3～39.0°C', '发热了：多喝温水、好好休息，体温太高时按医生的嘱咐用药。'], high: ['高热', '39.1°C 及以上', '高热要马上处理：报告医生，及时退烧，还要查清发烧的原因。'] };
  const lvOf = t => (t < 37.3 ? 'ok' : t < 39.1 ? 'fever' : 'high');
  let pi = 0, mistakes = 0, raf = 0;
  function render() {
    const p = PTS[pi], d = Math.random() < 0.5 ? 1 : -1;
    const alts = shuffle([p.t, p.t + d, p.t - d * 0.5]).map(v => v.toFixed(1));
    root.innerHTML = `
      <div class="g-head"><b>第 ${pi + 1} / ${PTS.length} 位 · 测体温</b><span>先读出度数，再判断情况</span></div>
      <div class="clinic vitals">
        <div class="patient">${face(p.kind, p.fur, lvOf(p.t) === 'ok')}<div class="say"><b>${p.who}</b>${p.say}</div></div>
        <div class="choices">
          <div class="thermo-box">${thermoSVG()}</div>
          <p class="ref"><b>腋下体温参考</b>${Object.values(LV).map(l => `<span>${l[1]} ${l[0]}</span>`).join('')}</p>
          <p class="q" id="vQ">体温计上显示的是多少度？</p>
          <div class="v-opts" id="vOpts">${alts.map(v => `<button class="choice" data-v="${v}" disabled>${v} °C</button>`).join('')}</div>
          <p class="g-hint" id="vHint">体温计夹在腋下，等待 5 分钟……</p>
        </div>
      </div>`;
    const merc = $('#merc', root), x0 = TX(35), x1 = TX(p.t), t0 = performance.now();
    const anim = now => {
      const k = Math.min(1, (now - t0) / 1500), e = 1 - (1 - k) ** 3;
      merc.setAttribute('width', (x0 + (x1 - x0) * e - 40).toFixed(1));
      if (k < 1) raf = requestAnimationFrame(anim);
      else { $('#vHint', root).textContent = '5 分钟到！横着拿起体温计，看红色液柱停在哪里。每一大格 1 度，每一小格 0.1 度。'; root.querySelectorAll('#vOpts .choice').forEach(b => { b.disabled = false; }); }
    };
    raf = requestAnimationFrame(anim);
    root.querySelectorAll('#vOpts .choice').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.v === p.t.toFixed(1)) { sfx.good(); judge(p); }
      else { mistakes++; sfx.bad(); b.disabled = true; b.classList.add('wrong'); $('#vHint', root).textContent = '再看仔细：液柱的末端在哪两个长刻度之间？中间那条稍长的刻度是 .5。'; }
    }));
  }
  function judge(p) {
    const want = lvOf(p.t);
    $('#vQ', root).innerHTML = `体温 <b class="big-num">${p.t.toFixed(1)} °C</b>：${p.who}的体温属于哪一种？`;
    $('#vOpts', root).innerHTML = Object.entries(LV).map(([k, l]) => `<button class="choice" data-k="${k}"><b>${l[0]}</b> <small>${l[1]}</small></button>`).join('');
    $('#vHint', root).textContent = '对照上面的参考值来判断。';
    root.querySelectorAll('#vOpts .choice').forEach(b => b.addEventListener('click', () => {
      const ok = b.dataset.k === want;
      if (ok) sfx.good(); else { mistakes++; sfx.bad(); }
      root.querySelectorAll('#vOpts .choice').forEach(x => { x.disabled = true; if (x.dataset.k === want) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('#vHint', root).innerHTML = `${ok ? '<b class="okc">判断正确！</b>' : `<b class="noc">应该是“${LV[want][0]}”。</b>`}${LV[want][2]} <button class="btn small" id="vNext">${pi < PTS.length - 1 ? '下一位' : '完成测量'}</button>`;
      peek($('#vNext', root));
      $('#vNext', root).addEventListener('click', () => { sfx.click(); pi++; pi < PTS.length ? render() : done(score(mistakes, 0, 2)); });
    }));
  }
  render();
  return () => cancelAnimationFrame(raf);
}

function drClinic(root, done) {
  const CASES = [
    {
      who: '小兔', kind: 'bunny', fur: '#f9eef3', say: '医生，我的额头好烫，浑身没力气……',
      tools: [['体温计', 1], ['反射锤', 0, '反射锤用来检查膝跳反射，量体温可用不上它。'], ['视力表', 0, '视力表是检查眼睛的，小兔的问题不在眼睛哦。']],
      found: '体温计显示 38.6°C —— 小兔发烧了。',
      treat: [['多喝水、好好休息，按医生开的药退烧', 1], ['马上去操场跑三圈，出出汗', 0, '发烧时身体很累，剧烈运动会更难受。'], ['吃两大盒冰淇淋降降温', 0, '冰淇淋治不了发烧，还可能让肚子不舒服。']],
      thanks: '谢谢医生！我回家就好好休息。',
    },
    {
      who: '小熊', kind: 'bear', fur: '#c9905f', say: '咳咳……我咳嗽好几天了，喉咙也有点痛。',
      tools: [['听诊器', 1], ['创可贴', 0, '创可贴是盖小伤口的，咳嗽用不上。'], ['体重秤', 0, '体重秤只能量体重，听不出咳嗽的原因。']],
      found: '用听诊器听一听：呼吸音有点粗，像是感冒引起的咳嗽。',
      treat: [['多喝温水、戴好口罩，按时吃医生开的药', 1], ['吃一大锅辣辣的火锅', 0, '辣的食物会刺激喉咙，咳得更厉害。'], ['把门窗关得严严实实，一直闷在屋里', 0, '房间要常通风，空气新鲜才好得快。']],
      thanks: '我会戴好口罩，不把感冒传给朋友！',
    },
    {
      who: '小猫', kind: 'cat', fur: '#f6b26b', say: '我在操场上摔了一跤，膝盖擦破皮了，好疼！',
      tools: [['生理盐水和棉签', 1], ['听诊器', 0, '听诊器听心跳和呼吸，处理伤口要用别的工具。'], ['体温计', 0, '小猫没有发烧，先处理伤口更要紧。']],
      found: '伤口不深，但沾了一些沙土，需要先清洗干净。',
      treat: [['清洗消毒后，盖上干净的纱布或创可贴', 1], ['用手指把沙子抠出来就好', 0, '手上有细菌，伤口可能会感染。'], ['抹点泥巴止止血', 0, '泥土很脏，会让伤口发炎！']],
      thanks: '一点都不疼了，谢谢医生！',
    },
  ];
  let ci = 0, mistakes = 0;
  function render(stage) {
    const c = CASES[ci];
    const opts = stage === 'tool' ? c.tools : c.treat;
    root.innerHTML = `
      <div class="g-head"><b>第 ${ci + 1} / 3 位小病人</b><span>${stage === 'tool' ? '问诊之后，选一个合适的检查工具' : '根据检查结果，给出最好的建议'}</span></div>
      <div class="clinic">
        <div class="patient">${face(c.kind, c.fur, false)}<div class="say"><b>${c.who}</b>${c.say}</div></div>
        <div class="choices">
          ${stage === 'treat' ? `<p class="found">${c.found}</p>` : ''}
          <p class="q">${stage === 'tool' ? '你要用哪个工具检查？' : `给${c.who}什么建议？`}</p>
          ${shuffle(opts.map((o, i) => [o, i])).map(([o, i]) => `<button class="choice" data-i="${i}">${o[0]}</button>`).join('')}
          <p class="g-hint" id="dHint">仔细听听${c.who}说了什么。</p>
        </div>
      </div>`;
    root.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
      const o = opts[+b.dataset.i];
      if (o[1]) {
        sfx.good();
        if (stage === 'tool') return render('treat');
        root.querySelector('.patient').innerHTML = `${face(c.kind, c.fur, true)}<div class="say"><b>${c.who}</b>${c.thanks}</div>`;
        root.querySelector('.choices').innerHTML = `<p class="found ok">诊断正确！</p><button class="btn" id="dNext">${ci < 2 ? '下一位病人' : '完成接诊'}</button>`;
        peek($('#dNext', root));
        $('#dNext', root).addEventListener('click', () => { ci++; ci < CASES.length ? render('tool') : done(score(mistakes)); });
      } else {
        mistakes++; sfx.bad(); b.disabled = true; b.classList.add('wrong');
        $('#dHint', root).textContent = o[2];
      }
    }));
  }
  render('tool');
}

// ===================== 3. Hawker =====================
function chSafe(root, done) {
  const BOARDS = [
    { id: 'red', name: '红色砧板', sub: '生肉', color: '#d9473c' },
    { id: 'blue', name: '蓝色砧板', sub: '生海鲜', color: '#2f7fd8' },
    { id: 'green', name: '绿色砧板', sub: '蔬菜水果', color: '#3c9a5c' },
    { id: 'yellow', name: '黄色砧板', sub: '熟食', color: '#e2a01b' },
  ];
  const FOOD = {
    red: [['生鸡（做鸡饭用）', '生鸡肉上可能带着细菌，要在红色砧板上处理。'], ['生猪肉片', '生猪肉属于生肉，用红色砧板。'], ['生牛肉片', '生牛肉属于生肉，用红色砧板，切完要把砧板洗干净。']],
    blue: [['鲜虾（煮叻沙用）', '生虾是海鲜，用蓝色砧板。'], ['鲜鱼片', '生的鱼属于海鲜，用蓝色砧板。'], ['血蚶', '血蚶是贝类海鲜，用蓝色砧板。']],
    green: [['黄瓜', '黄瓜洗干净后，在绿色砧板上切。鸡饭旁边的黄瓜片就是这样切出来的。'], ['豆芽', '豆芽是蔬菜，用绿色砧板。'], ['空心菜', '空心菜是蔬菜，用绿色砧板。']],
    yellow: [['白斩鸡', '鸡已经煮熟，切好就直接吃，绝不能和生肉用同一块砧板！', '已经煮熟'], ['叉烧', '叉烧是熟食，用黄色砧板。', '已经烤熟'], ['鱼饼', '鱼饼已经煮熟，属于熟食，用黄色砧板，防止沾上生肉的细菌。', '已经煮熟']],
  };
  const items = shuffle(Object.entries(FOOD).flatMap(([b, list]) => shuffle(list).slice(0, 2).map(f => ({ name: f[0], why: f[1], tag: f[2] || '', board: b }))));
  return judgeDrill(root, done, {
    head: (i, n) => `第 ${i + 1} / ${n} 样食材`,
    sub: '数字键 1–4 也可以选砧板',
    items, opts: BOARDS, cls: 'boards', fine: 2,
    card: it => `<p class="qa-k">${it.tag || '要切的食材'}</p><b class="food">${it.name}</b>`,
    answer: it => it.board,
    why: it => it.why,
    prompt: () => '这样食材应该放在哪块砧板上切？',
  });
}

function chKnife(root, done) {
  const ROUNDS = [
    { name: '黄瓜', cls: 'cuke', gap: 48, n: 6, speed: 78 },
    { name: '鱼饼', cls: 'fcake', gap: 42, n: 7, speed: 96 },
  ];
  const TOTAL = ROUNDS.reduce((a, r) => a + r.n, 0);
  let ri = 0, raf = 0, x = 0, last = 0, kx = 0, len = 0, R = null, hit = [], running = false, good = 0, slips = 0, roundGood = 0;
  const timers = [];
  root.innerHTML = `
    <div class="g-head"><b id="kTitle"></b><span>刀对准虚线时按“切！”（或空格键）</span></div>
    <div class="knife">
      <div class="board" id="kBoard"><div class="veg" id="kVeg"></div><div class="blade" id="kBlade"><i></i></div><span class="kpop" id="kPop"></span></div>
      <div class="row"><button class="btn lime big" id="kCut">切！</button><span class="kstat" id="kStat"></span></div>
      <p class="g-hint" id="kHint">左手弯成“猫爪”按住食材，右手稳稳下刀。</p>
    </div>`;
  const board = $('#kBoard', root), veg = $('#kVeg', root), blade = $('#kBlade', root), pop = $('#kPop', root), hint = $('#kHint', root);
  const stat = () => { $('#kStat', root).textContent = `均匀 ${good} 片 · 切歪 ${slips} 刀`; };
  function startRound() {
    R = ROUNDS[ri];
    $('#kTitle', root).textContent = `第 ${ri + 1} / ${ROUNDS.length} 根 · 切${R.name}片`;
    len = R.gap * (R.n + 1);
    hit = new Array(R.n).fill(false); roundGood = 0;
    veg.className = 'veg ' + R.cls;
    veg.style.width = len + 'px';
    veg.innerHTML = hit.map((_, k) => `<i class="mk" style="left:${(k + 1) * R.gap}px"></i>`).join('');
    kx = Math.round(board.clientWidth * 0.55);
    blade.style.left = kx + 'px';
    pop.style.left = (kx + 22) + 'px';
    x = kx + 36;
    veg.style.transform = `translateX(${x}px)`;
    hint.textContent = '准备……';
    timers.push(setTimeout(() => { running = true; hint.textContent = `切${R.name}片：厚薄要一样！`; last = performance.now(); raf = requestAnimationFrame(tick); }, 900));
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    x -= R.speed * dt;
    veg.style.transform = `translateX(${x}px)`;
    hit.forEach((h, k) => {
      if (!h && x + (k + 1) * R.gap < kx - 16) { hit[k] = 'miss'; veg.children[k].classList.add('miss'); hint.textContent = '漏切了一刀！跟上节奏。'; }
    });
    if (x + len < kx - 12) return endRound();
    raf = requestAnimationFrame(tick);
  }
  function popText(t, cls) { pop.textContent = t; pop.className = 'kpop show ' + cls; void pop.offsetWidth; }
  function cut() {
    if (!running) return;
    blade.classList.remove('chop'); void blade.offsetWidth; blade.classList.add('chop');
    const rel = kx - x;
    if (rel < 4 || rel > len - 4) { sfx.click(); return; }
    let k = -1, best = 1e9;
    hit.forEach((h, j) => { if (!h) { const d = Math.abs((j + 1) * R.gap - rel); if (d < best) { best = d; k = j; } } });
    let q = 'bad';
    if (k >= 0 && best <= 20) {
      hit[k] = true;
      if (best <= 11) { q = best <= 5 ? 'perfect' : 'good'; good++; roundGood++; }
      veg.children[k].classList.add('cutdone');
    }
    if (q === 'bad') { slips++; sfx.bad(); popText('切歪了', 'bad'); hint.textContent = '这一刀离虚线太远，切出来的片厚薄不一。'; }
    else if (q === 'perfect') { sfx.pop(); popText('完美！', 'perfect'); }
    else { sfx.click(); popText('不错', 'good'); }
    veg.insertAdjacentHTML('beforeend', `<b class="ct ${q}" style="left:${rel.toFixed(1)}px"></b>`);
    stat();
  }
  function endRound() {
    running = false; cancelAnimationFrame(raf);
    sfx.good();
    hint.innerHTML = `<b class="okc">${R.name}切好了！</b>均匀的有 ${roundGood} / ${R.n} 片。`;
    timers.push(setTimeout(() => {
      ri++;
      if (ri < ROUNDS.length) startRound();
      else { const r = (good - slips) / TOTAL; done(r >= 0.85 ? 3 : r >= 0.55 ? 2 : 1); }
    }, 1800));
  }
  $('#kCut', root).addEventListener('pointerdown', e => { e.preventDefault(); cut(); });
  board.addEventListener('pointerdown', e => { e.preventDefault(); cut(); });
  const onKey = e => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) cut(); } };
  addEventListener('keydown', onKey);
  stat();
  // wait one frame so the board has its real width
  timers.push(setTimeout(startRound, 60));
  return () => { timers.forEach(clearTimeout); cancelAnimationFrame(raf); removeEventListener('keydown', onKey); };
}

function chOrder(root, done) {
  const ING = { toast: '吐司', kaya: '咖椰酱', butter: '牛油片', rice: '鸡油饭', cuke: '黄瓜片', chicken: '白斩鸡', noodle: '粗米粉', soup: '叻沙汤', tofu: '豆卜', fcake: '鱼饼片', prawn: '鲜虾', chili: '辣椒酱' };
  const ORDERS = [
    { name: '咖椰吐司', layers: ['toast', 'kaya', 'butter', 'toast'] },
    { name: '海南鸡饭 · 加鸡', layers: ['rice', 'cuke', 'chicken', 'chicken', 'chili'] },
    { name: '叻沙', layers: ['noodle', 'soup', 'tofu', 'fcake', 'prawn', 'chili'] },
  ];
  const LIMIT = 30;
  let oi = 0, step = 0, mistakes = 0, late = 0, left = LIMIT, timer = 0, busy = false, wait = 0;
  root.innerHTML = `
    <div class="g-head"><b id="cTitle"></b><span>单子从下往上看，按顺序装盘</span></div>
    <div class="kitchen">
      <div class="ticket" id="cTicket"></div>
      <div class="plate-col"><div class="timer"><i id="cTime"></i></div><div class="plate" id="cPlate"><div class="stack" id="cStack"></div><div class="dish"></div></div></div>
      <div class="ings">${Object.entries(ING).map(([k, v]) => `<button class="ing-btn" data-k="${k}"><span class="ly ly-${k}"></span>${v}</button>`).join('')}</div>
    </div>
    <p class="g-hint" id="cHint">点击食材，把它装进盘子里。</p>`;
  const hint = $('#cHint', root), stackEl = $('#cStack', root), ticket = $('#cTicket', root), bar = $('#cTime', root);
  function drawTicket() {
    const o = ORDERS[oi];
    $('#cTitle', root).textContent = `第 ${oi + 1} / 3 单 · ${o.name}`;
    ticket.innerHTML = `<h4>点单</h4><ol>${o.layers.map((k, i) => `<li class="${i < step ? 'done' : i === step ? 'now' : ''}"><span>${i + 1}</span>${ING[k]}</li>`).join('')}</ol><small>1 在最下面</small>`;
  }
  function startOrder() {
    step = 0; left = LIMIT; busy = false;
    stackEl.innerHTML = '';
    drawTicket();
    clearInterval(timer);
    timer = setInterval(() => {
      left -= 0.1;
      bar.style.width = Math.max(0, left / LIMIT * 100) + '%';
      bar.classList.toggle('low', left < 8);
      if (left <= 0) { clearInterval(timer); late++; sfx.bad(); hint.textContent = '超时啦，客人有点着急。没关系，赶快做下一单！'; next(); }
    }, 100);
  }
  function next() {
    busy = true;
    wait = setTimeout(() => { oi++; if (oi < ORDERS.length) startOrder(); else { clearInterval(timer); done(late ? 1 : score(mistakes, 0, 3)); } }, 1200);
  }
  root.querySelectorAll('.ing-btn').forEach(b => b.addEventListener('click', () => {
    if (busy) return;
    const want = ORDERS[oi].layers[step];
    if (b.dataset.k === want) {
      sfx.pop();
      stackEl.insertAdjacentHTML('beforeend', `<span class="ly ly-${want} drop"></span>`);
      step++;
      drawTicket();
      if (step === ORDERS[oi].layers.length) {
        clearInterval(timer); sfx.good();
        hint.textContent = left > 15 ? '又快又准，出餐！客人笑开了花。' : '出餐！味道好极了。';
        next();
      } else hint.textContent = `很好！下一层：${ING[ORDERS[oi].layers[step]]}。`;
    } else {
      mistakes++; sfx.bad(); shake($('#cPlate', root));
      hint.textContent = `不对哦，单子上第 ${step + 1} 层是“${ING[want]}”。`;
    }
  }));
  startOrder();
  return () => { clearInterval(timer); clearTimeout(wait); };
}

// ===================== 4. Programmer =====================
const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const CMD = { F: '前进', L: '左转', R: '右转' };
const CMD_BTNS = '<div class="cmds"><button class="cmd" data-c="F">↑ 前进</button><button class="cmd" data-c="L">↺ 左转</button><button class="cmd" data-c="R">↻ 右转</button></div>';
const blocked = (L, x, y) => (L.rocks || []).some(r => r[0] === x && r[1] === y) || (L.water || []).some(r => r[0] === x && r[1] === y);

function gridHTML(L) {
  let cells = '';
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    const rock = (L.rocks || []).some(r => r[0] === x && r[1] === y);
    const water = (L.water || []).some(r => r[0] === x && r[1] === y);
    const goal = L.goal[0] === x && L.goal[1] === y;
    cells += `<div class="cell${rock ? ' rock' : ''}${water ? ' water' : ''}${goal ? ' goal' : ''}"></div>`;
  }
  return `<div class="grid"><div class="cells">${cells}</div><div class="bot" id="bot"><i></i></div></div>`;
}

// Moves the robot through a flat list of F/L/R and reports how it ended.
function robot(root, L) {
  let bot = null, timer = 0;
  const el = () => $('#bot', root);
  const draw = () => { const e = el(); e.style.setProperty('--x', bot.x); e.style.setProperty('--y', bot.y); e.style.setProperty('--d', bot.d); };
  const place = () => { bot = { x: L.start[0], y: L.start[1], d: L.start[2] }; el().classList.remove('crash'); draw(); };
  function run(seq, onStep, onEnd) {
    let i = 0;
    const step = () => {
      if (i >= seq.length) { sfx.bad(); return onEnd('short', i - 1); }
      const c = seq[i];
      onStep(i);
      if (c === 'L') bot.d = (bot.d + 3) % 4;
      else if (c === 'R') bot.d = (bot.d + 1) % 4;
      else {
        const nx = bot.x + D4[bot.d][0], ny = bot.y + D4[bot.d][1];
        if (nx < 0 || ny < 0 || nx > 5 || ny > 5 || blocked(L, nx, ny)) {
          sfx.bad(); el().classList.add('crash');
          return onEnd(nx < 0 || ny < 0 || nx > 5 || ny > 5 ? 'wall' : (L.water || []).some(r => r[0] === nx && r[1] === ny) ? 'water' : 'rock', i);
        }
        bot.x = nx; bot.y = ny;
      }
      draw(); sfx.blip(i);
      if (bot.x === L.goal[0] && bot.y === L.goal[1]) { sfx.good(); return onEnd('goal', i); }
      i++;
      timer = setTimeout(step, 400);
    };
    timer = setTimeout(step, 200);
  }
  return { place, run, stop: () => clearTimeout(timer) };
}
const crashMsg = (res, n) => ({ rock: `第 ${n} 条指令让机器人撞上了石头！`, wall: `第 ${n} 条指令让机器人走出了场地。`, water: `第 ${n} 条指令让机器人掉进了池塘！`, short: '指令都执行完了，机器人还没拿到电池。' }[res]);

function cdWrite(root, done) {
  const LEVELS = [
    { start: [0, 4, 1], goal: [3, 1], rocks: [], max: 10, tip: '机器人要先往前走，再转个弯。' },
    { start: [0, 5, 0], goal: [4, 0], rocks: [[0, 1], [1, 1], [2, 3], [3, 3], [4, 3]], max: 14, tip: '路上有石头，想好在哪里转弯。' },
  ];
  let li = 0, prog = [], fails = 0, running = false, R = null, wait = 0;
  function render() {
    const L = LEVELS[li];
    root.innerHTML = `
      <div class="g-head"><b>第 ${li + 1} / ${LEVELS.length} 关</b><span>${L.tip}</span></div>
      <div class="code">${gridHTML(L)}
        <div class="code-side">${CMD_BTNS}
          <div class="prog" id="prog"></div>
          <div class="row"><button class="btn" id="run">运行程序</button><button class="btn ghost" id="undo">撤销</button><button class="btn ghost" id="clear">清空</button></div>
          <p class="g-hint" id="cHint">点击指令把它加进程序（键盘方向键也可以），然后点“运行程序”。</p>
        </div>
      </div>`;
    R = robot(root, L); R.place(); drawProg();
    root.querySelectorAll('.cmd').forEach(b => b.addEventListener('click', () => add(b.dataset.c)));
    $('#run', root).addEventListener('click', run);
    $('#undo', root).addEventListener('click', () => { if (!running) { prog.pop(); drawProg(); } });
    $('#clear', root).addEventListener('click', () => { if (!running) { prog = []; drawProg(); } });
  }
  function drawProg(active = -1) {
    const max = LEVELS[li].max;
    $('#prog', root).innerHTML = prog.length ? prog.map((c, i) => `<span class="${i === active ? 'on' : ''}">${CMD[c]}</span>`).join('') + `<em>${prog.length} / ${max}</em>` : `<em>程序是空的（最多 ${max} 条指令）</em>`;
  }
  function add(c) {
    if (running) return;
    if (prog.length >= LEVELS[li].max) { $('#cHint', root).textContent = '指令太多啦，试试更短的路线。'; return; }
    prog.push(c); sfx.click(); drawProg();
  }
  function run() {
    if (running || !prog.length) return;
    running = true;
    R.run(prog, i => drawProg(i), (res, i) => {
      if (res === 'goal') {
        $('#cHint', root).innerHTML = '<b class="okc">拿到电池啦！</b>程序运行成功。';
        wait = setTimeout(() => { li++; prog = []; running = false; li < LEVELS.length ? render() : done(score(fails)); }, 1200);
        return;
      }
      fails++;
      $('#cHint', root).textContent = crashMsg(res, i + 1) + '检查一下指令吧！';
      peek($('#cHint', root));
      wait = setTimeout(() => { R.place(); drawProg(); running = false; }, 900);
    });
  }
  const onKey = e => {
    const k = { ArrowUp: 'F', ArrowLeft: 'L', ArrowRight: 'R' }[e.code];
    if (k) { e.preventDefault(); add(k); }
    else if (e.code === 'Backspace' && !running) { e.preventDefault(); prog.pop(); drawProg(); }
    else if (e.code === 'Enter') { e.preventDefault(); run(); }
  };
  addEventListener('keydown', onKey);
  render();
  return () => { clearTimeout(wait); if (R) R.stop(); removeEventListener('keydown', onKey); };
}

function cdDebug(root, done) {
  const LEVELS = [
    { start: [0, 5, 0], goal: [3, 2], rocks: [[1, 4], [4, 4], [2, 0]], code: 'FFFLFFF' },
    { start: [0, 0, 1], goal: [4, 4], rocks: [[2, 1], [1, 3], [3, 2], [5, 3]], code: 'FFFFRFFRF' },
    { start: [0, 4, 1], goal: [5, 1], rocks: [[3, 4], [1, 2], [3, 2], [4, 3], [0, 1]], code: 'FFRFFFRFFF' },
  ];
  const NEXT = { F: 'L', L: 'R', R: 'F' };
  let li = 0, prog = [], fails = 0, running = false, R = null, wait = 0;
  function render() {
    const L = LEVELS[li];
    prog = L.code.split('');
    root.innerHTML = `
      <div class="g-head"><b>第 ${li + 1} / ${LEVELS.length} 个 bug</b><span>这段程序里有 1 条指令写错了</span></div>
      <div class="code">${gridHTML(L)}
        <div class="code-side">
          <p class="dbg-note">点一下指令就能修改它：前进 → 左转 → 右转</p>
          <div class="prog dbg" id="prog"></div>
          <div class="row"><button class="btn" id="run">运行测试</button><button class="btn ghost" id="reset">还原代码</button></div>
          <p class="g-hint" id="cHint">先点“运行测试”，看看机器人在哪一步出了问题。</p>
        </div>
      </div>`;
    R = robot(root, L); R.place(); drawProg();
    $('#run', root).addEventListener('click', run);
    $('#reset', root).addEventListener('click', () => { if (running) return; sfx.click(); prog = L.code.split(''); R.place(); drawProg(); });
  }
  function drawProg(active = -1, bad = -1) {
    const orig = LEVELS[li].code;
    const el = $('#prog', root);
    el.innerHTML = prog.map((c, i) => `<button class="pc${c !== orig[i] ? ' edit' : ''}${i === active ? ' on' : ''}${i === bad ? ' bad' : ''}" data-i="${i}"><small>${i + 1}</small>${CMD[c]}</button>`).join('');
    el.querySelectorAll('.pc').forEach(b => b.addEventListener('click', () => {
      if (running) return;
      const i = +b.dataset.i;
      prog[i] = NEXT[prog[i]]; sfx.click();
      R.place(); drawProg();
    }));
  }
  function run() {
    if (running) return;
    running = true;
    const wasEdited = prog.join('') !== LEVELS[li].code;
    R.place();
    R.run(prog, i => drawProg(i), (res, i) => {
      if (res === 'goal') {
        $('#cHint', root).innerHTML = '<b class="okc">测试通过！</b>bug 修好了，机器人顺利拿到电池。';
        wait = setTimeout(() => { li++; running = false; li < LEVELS.length ? render() : done(score(fails, 0, 2)); }, 1400);
        return;
      }
      if (wasEdited) fails++;
      drawProg(-1, res === 'short' ? -1 : i);
      $('#cHint', root).textContent = res === 'short'
        ? '指令都执行完了，机器人还没走到电池那里。看看是哪一步走偏了？'
        : `${crashMsg(res, i + 1)}bug 可能就在这条指令，也可能在它前面——往前倒推看看！`;
      peek($('#cHint', root));
      wait = setTimeout(() => { R.place(); running = false; }, 900);
    });
  }
  render();
  return () => { clearTimeout(wait); if (R) R.stop(); };
}

function cdLoop(root, done) {
  const LEVELS = [
    { start: [0, 5, 1], goal: [3, 2], rocks: [[2, 5], [3, 4], [4, 3], [5, 2], [0, 2], [1, 1]], tip: '像爬楼梯一样：每一级台阶的动作都一样！' },
    { start: [1, 1, 1], goal: [1, 4], rocks: [[0, 3]], water: [[2, 2], [3, 2], [2, 3], [3, 3]], tip: '绕着池塘走：每一条边的动作都一样！' },
  ];
  const MAX = 4;
  let li = 0, body = [], times = 2, fails = 0, running = false, R = null, wait = 0;
  function render() {
    const L = LEVELS[li];
    body = []; times = 2;
    root.innerHTML = `
      <div class="g-head"><b>第 ${li + 1} / ${LEVELS.length} 关</b><span>${L.tip}</span></div>
      <div class="code">${gridHTML(L)}
        <div class="code-side">${CMD_BTNS}
          <div class="loop">
            <div class="loop-head">重复 <span class="cnt">${[2, 3, 4].map(n => `<button class="cn" data-n="${n}">${n}</button>`).join('')}</span> 次</div>
            <div class="prog loop-body" id="prog"></div>
          </div>
          <p class="expand" id="expand"></p>
          <div class="row"><button class="btn" id="run">运行程序</button><button class="btn ghost" id="undo">撤销</button><button class="btn ghost" id="clear">清空</button></div>
          <p class="g-hint" id="cHint">循环里最多放 ${MAX} 条指令。找到重复的规律，再选重复几次。</p>
        </div>
      </div>`;
    R = robot(root, L); R.place(); drawProg();
    root.querySelectorAll('.cmd').forEach(b => b.addEventListener('click', () => add(b.dataset.c)));
    root.querySelectorAll('.cn').forEach(b => b.addEventListener('click', () => { if (running) return; times = +b.dataset.n; sfx.click(); drawProg(); }));
    $('#run', root).addEventListener('click', run);
    $('#undo', root).addEventListener('click', () => { if (!running) { body.pop(); drawProg(); } });
    $('#clear', root).addEventListener('click', () => { if (!running) { body = []; drawProg(); } });
  }
  function drawProg(active = -1) {
    $('#prog', root).innerHTML = body.length ? body.map((c, i) => `<span class="${i === active ? 'on' : ''}">${CMD[c]}</span>`).join('') + `<em>${body.length} / ${MAX}</em>` : `<em>把指令放进循环里（最多 ${MAX} 条）</em>`;
    root.querySelectorAll('.cn').forEach(b => b.classList.toggle('on', +b.dataset.n === times));
    $('#expand', root).innerHTML = body.length ? `展开后相当于 <b>${body.length * times}</b> 条指令` : '';
  }
  function add(c) {
    if (running) return;
    if (body.length >= MAX) { $('#cHint', root).textContent = `循环里最多放 ${MAX} 条指令哦。`; return; }
    body.push(c); sfx.click(); drawProg();
  }
  function run() {
    if (running || !body.length) return;
    running = true;
    const seq = Array.from({ length: times }, () => body).flat();
    R.run(seq, i => { drawProg(i % body.length); $('#expand', root).innerHTML = `正在执行：第 <b>${Math.floor(i / body.length) + 1}</b> / ${times} 次循环`; }, (res, i) => {
      if (res === 'goal') {
        $('#cHint', root).innerHTML = `<b class="okc">成功！</b>循环里只有 ${body.length} 条指令——不用循环的话，要写 ${body.length * times} 条呢。`;
        wait = setTimeout(() => { li++; running = false; li < LEVELS.length ? render() : done(score(fails)); }, 1900);
        return;
      }
      fails++;
      $('#cHint', root).textContent = `${crashMsg(res, i + 1).replace(/^第 \d+ 条指令/, `第 ${Math.floor(i / body.length) + 1} 次循环里的第 ${i % body.length + 1} 条指令`)}改一改再试试。`;
      peek($('#cHint', root));
      wait = setTimeout(() => { R.place(); drawProg(); running = false; }, 900);
    });
  }
  const onKey = e => {
    const k = { ArrowUp: 'F', ArrowLeft: 'L', ArrowRight: 'R' }[e.code];
    if (k) { e.preventDefault(); add(k); }
    else if (e.code === 'Backspace' && !running) { e.preventDefault(); body.pop(); drawProg(); }
    else if (e.code === 'Enter') { e.preventDefault(); run(); }
  };
  addEventListener('keydown', onKey);
  render();
  return () => { clearTimeout(wait); if (R) R.stop(); removeEventListener('keydown', onKey); };
}

// ===================== 5. Water engineer =====================
function ecSample(root, done) {
  return orderDrill(root, done, {
    head: '蓄水池采样 · 采集水样', sub: '按采样规范排出正确的顺序',
    intro: '按顺序点击步骤卡片，从第 1 步开始。',
    outro: '采样规范做到了，样品才能真实地反映蓄水池的水质。',
    steps: [
      { text: '穿好救生衣，戴上手套', tip: '在水边工作安全第一，手套还能防止手上的东西污染样品。', clue: '第 1 步：上船之前，先保护好自己。' },
      { text: '用池水把采样瓶冲洗 3 遍', tip: '这叫“润洗”：把瓶子里原来的杂质冲掉。', clue: '第 2 步：正式取水之前，瓶子要先……' },
      { text: '把瓶子伸到水面下取水，避开漂浮的落叶', tip: '避开水面的漂浮物，取到的水更有代表性。', clue: '第 3 步：开始正式取水。' },
      { text: '装满水样，不留气泡，拧紧瓶盖', tip: '气泡里的空气会改变水里的成分。', clue: '第 4 步：水取好了，要怎样封好瓶子？' },
      { text: '贴标签：写上地点、时间和编号', tip: '没有标签的样品，回到实验室就分不清了！', clue: '第 5 步：给样品做一张“身份证”。' },
      { text: '放进冷藏箱，尽快送回实验室', clue: '最后一步：把样品安全地带回去。' },
    ],
  });
}

function ecPH(root, done) {
  const PH = ['#e1262b', '#ea4a2b', '#f37a29', '#f8a12a', '#f2c82e', '#c9d33a', '#8cc540', '#3fae4a', '#25a38f', '#2f86c6', '#3d5fb4', '#5b4aa6', '#7a3f9e', '#5a2d7f'];
  const SAMPLES = shuffle([
    { where: '麦里芝水库', ph: 7, why: 'pH 7 是中性，在 6～9 之间，水质达标。' },
    { where: '工业区排水渠', ph: 4, why: 'pH 4 太酸了，鱼虾会受到伤害。要找到排污的源头，让工厂整改！' },
    { where: '公园池塘', ph: 8, why: 'pH 8 稍微偏碱，但还在 6～9 之间，达标。' },
    { where: '工厂排水口', ph: 11, why: 'pH 11 碱性太强，超过了标准。要追查是谁在排放污水。' },
  ]);
  let si = 0, mistakes = 0;
  const timers = [];
  function render() {
    const s = SAMPLES[si];
    root.innerHTML = `
      <div class="g-head"><b>第 ${si + 1} / ${SAMPLES.length} 份水样 · ${s.where}</b><span>pH 试纸检测</span></div>
      <div class="ph">
        <div class="ph-bench"><div class="bottle"><i></i><span>${s.where}</span></div><div class="strip" id="strip"><i id="pad"></i></div></div>
        <div class="ph-main">
          <p class="q" id="pQ">试纸变成了什么颜色？在比色卡上点出最接近的一格。</p>
          <div class="chart" id="chart">${PH.map((c, k) => `<button class="sw" data-v="${k + 1}" style="--c:${c}" disabled><b>${k + 1}</b></button>`).join('')}</div>
          <p class="chart-k"><span>← 酸性</span><span>中性 7</span><span>碱性 →</span></p>
          <div class="v-opts two hidden" id="pJudge"><button class="choice" data-ok="1"><b>达标</b> <small>pH 在 6～9 之间</small></button><button class="choice" data-ok="0"><b>超标</b> <small>pH 不在 6～9 之间</small></button></div>
          <p class="g-hint" id="pHint">把试纸在水样里浸一下……</p>
        </div>
      </div>`;
    const strip = $('#strip', root);
    timers.push(setTimeout(() => strip.classList.add('dip'), 100));
    timers.push(setTimeout(() => { $('#pad', root).style.background = PH[s.ph - 1]; }, 900));
    timers.push(setTimeout(() => {
      strip.classList.remove('dip');
      $('#pQ', root).innerHTML = `试纸变成了这个颜色 <i class="pad-chip" style="--c:${PH[s.ph - 1]}"></i> 在比色卡上点出最接近的一格。`;
      $('#pHint', root).textContent = '试纸变色了！拿它和比色卡一格一格地对比。';
      root.querySelectorAll('.sw').forEach(b => { b.disabled = false; });
    }, 1700));
    root.querySelectorAll('.sw').forEach(b => b.addEventListener('click', () => {
      const v = +b.dataset.v;
      if (v === s.ph) {
        sfx.good();
        root.querySelectorAll('.sw').forEach(x => { x.disabled = true; });
        b.classList.add('pick');
        $('#pQ', root).innerHTML = `读数：<b class="big-num">pH ${s.ph}</b>。本课的标准是 pH 6～9，这份水样……`;
        $('#pJudge', root).classList.remove('hidden');
        $('#pHint', root).textContent = '这份水样达标吗？';
      } else {
        if (Math.abs(v - s.ph) > 1) mistakes++;
        sfx.bad(); shake(b);
        $('#pHint', root).textContent = Math.abs(v - s.ph) === 1 ? '很接近了！再仔细比一比颜色。' : '颜色差得有点远，再对比一下试纸。';
      }
    }));
    root.querySelectorAll('#pJudge .choice').forEach(b => b.addEventListener('click', () => {
      const pass = s.ph >= 6 && s.ph <= 9, ok = (b.dataset.ok === '1') === pass;
      if (ok) sfx.good(); else { mistakes++; sfx.bad(); }
      root.querySelectorAll('#pJudge .choice').forEach(x => { x.disabled = true; if ((x.dataset.ok === '1') === pass) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('#pHint', root).innerHTML = `${ok ? '<b class="okc">判断正确！</b>' : `<b class="noc">应该是“${pass ? '达标' : '超标'}”。</b>`}${s.why} <button class="btn small" id="pNext">${si < SAMPLES.length - 1 ? '下一份水样' : '完成检测'}</button>`;
      peek($('#pNext', root));
      $('#pNext', root).addEventListener('click', () => { sfx.click(); si++; si < SAMPLES.length ? render() : done(score(mistakes, 0, 2)); });
    }));
  }
  render();
  return () => timers.forEach(clearTimeout);
}

function ecSort(root, done) {
  const TAPS = [
    { id: 'loc', name: '本地集水', color: '#2f9e5b' },
    { id: 'imp', name: '进口水', color: '#8a6cc9' },
    { id: 'new', name: '新生水', color: '#2f7fd8' },
    { id: 'des', name: '淡化海水', color: '#1d9a9a' },
  ];
  const ITEMS = [
    ['下雨时，雨水顺着水沟流进蓄水池', 'loc', '这是本地集水：把雨水收集起来，储存在蓄水池里。'],
    ['麦里芝水库里的水', 'loc', '麦里芝水库是新加坡最早的蓄水池之一，收集的是本地的雨水。'],
    ['滨海堤坝把河口围成了淡水湖', 'loc', '滨海蓄水池建在市中心，收集城市里的雨水。'],
    ['组屋屋顶的雨水流进排水沟', 'loc', '屋顶、马路上的雨水，最后都会流进蓄水池，这也是本地集水。'],
    ['从柔佛河买来的水', 'imp', '这是进口水：新加坡按照协议，从马来西亚柔佛州买水。'],
    ['通过长堤上的大水管送来的水', 'imp', '进口水通过跨过长堤的水管，送到新加坡。'],
    ['用过的水经过超滤、反渗透和紫外线消毒', 'new', '这是新生水：把用过的水层层净化，干净到可以再用。'],
    ['芯片工厂用的超纯净水', 'new', '新生水非常纯净，很多芯片工厂都用它。'],
    ['把用过的水变干净，再用一次', 'new', '这就是新生水的想法：水可以循环使用。'],
    ['把海水里的盐分去掉', 'des', '这是淡化海水：用特殊的膜把海水里的盐挡住。'],
    ['就算很久不下雨，也能稳定供水', 'des', '新加坡四面环海，不下雨的时候，淡化海水也能照常供水。'],
  ];
  const byTap = id => shuffle(ITEMS.filter(i => i[1] === id));
  const deck = shuffle([...byTap('loc').slice(0, 3), ...byTap('imp').slice(0, 2), ...byTap('new').slice(0, 3), ...byTap('des').slice(0, 2)]);
  let i = 0, right = 0, lock = false, timer = 0;
  root.innerHTML = `
    <div class="g-head"><b id="eCount"></b><span>数字键 1–4 也可以选水源</span></div>
    <div class="eco taps">
      <div class="item-card" id="eItem"></div>
      <div class="bins">${TAPS.map((b, k) => `<button class="bin" data-id="${b.id}" style="--bc:${b.color}"><span class="lid"></span><span class="can"><small>${k + 1}</small>${b.name}</span></button>`).join('')}</div>
      <p class="g-hint" id="eHint">参观的同学问：这说的是哪一种水源？</p>
    </div>`;
  const show = () => { $('#eCount', root).textContent = `第 ${i + 1} / ${deck.length} 个问题 · 答对 ${right} 个`; $('#eItem', root).innerHTML = `<span class="tag">参观者的问题</span><b>${deck[i][0]}</b>`; $('#eItem', root).classList.remove('fly'); };
  function choose(id) {
    if (lock) return;
    lock = true;
    const it = deck[i], ok = it[1] === id;
    const tapName = TAPS.find(b => b.id === it[1]).name;
    if (ok) { right++; sfx.good(); $('#eItem', root).classList.add('fly'); }
    else { sfx.bad(); shake($('#eItem', root)); }
    $('#eHint', root).innerHTML = `${ok ? '<b class="okc">答对了！</b>' : `<b class="noc">这是“${tapName}”。</b>`}${it[2]}`;
    timer = setTimeout(() => { i++; lock = false; if (i < deck.length) show(); else done(right >= 9 ? 3 : right >= 6 ? 2 : 1); }, ok ? 1500 : 2600);
  }
  root.querySelectorAll('.bin').forEach(b => b.addEventListener('click', () => choose(b.dataset.id)));
  const onKey = e => { const k = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (k >= 0) choose(TAPS[k].id); };
  addEventListener('keydown', onKey);
  show();
  return () => { clearTimeout(timer); removeEventListener('keydown', onKey); };
}

// ===================== 6. Financial planner =====================
function mnNeeds(root, done) {
  const LIST = {
    need: [['在学校食堂吃午饭', '3 新元', '吃饭是生活必需，属于“需要”。'], ['上学穿的校服', '25 新元', '学校要求穿校服，是必要的开销。'], ['作业本和铅笔', '4 新元', '学习用品是上学必需的。'], ['下雨天用的雨伞', '8 新元', '新加坡常下大雨，上学要带伞，这是“需要”。'], ['坐巴士上学的车费', '1 新元', '每天要去学校，交通费是“需要”。']],
    want: [['第 6 个毛绒玩具', '15 新元', '已经有 5 个了，再买一个是“想要”。'], ['游戏里的新皮肤', '8 新元', '有了更开心，但不买也不影响生活。'], ['一杯珍珠奶茶', '4 新元', '奶茶好喝，但不是必需品。'], ['限量版球鞋', '199 新元', '普通运动鞋就能满足需要，限量版是“想要”。'], ['最新款的手机壳', '12 新元', '旧的还能用，换新款是“想要”。']],
  };
  const items = shuffle(Object.entries(LIST).flatMap(([k, l]) => shuffle(l).slice(0, 4).map(x => ({ name: x[0], price: x[1], why: x[2], k }))));
  return judgeDrill(root, done, {
    head: (i, n) => `小狐狸的开销清单 · 第 ${i + 1} / ${n} 项`,
    sub: '先保证“需要”，再考虑“想要”',
    items,
    opts: [{ id: 'need', name: '需要', sub: '生活必需', color: '#2a8c84' }, { id: 'want', name: '想要', sub: '可以等一等', color: '#d39a12' }],
    card: it => `<div class="bill">${face('fox', '#f08a4b', true)}<div><p class="qa-k">开销 · ${it.price}</p><b class="food">${it.name}</b></div></div>`,
    answer: it => it.k,
    why: it => it.why,
    prompt: it => `“${it.name}”是需要，还是想要？`,
  });
}

function mnScam(root, done) {
  const MSGS = shuffle([
    { from: '陌生号码', text: '恭喜你抽中一等奖平板电脑！先转 10 新元手续费，马上就能领奖。', scam: true, why: '真正的中奖不会让你先交钱。“先交钱”是骗子最常用的套路！' },
    { from: '陌生号码', text: '我是你的班主任，班费账户换了，快把钱转到这个新账号，别告诉爸妈。', scam: true, why: '冒充熟人、要钱、还要求保密——三个危险信号！一定要当面问清楚。' },
    { from: '“游戏客服”', text: '免费送你限定皮肤！请把账号、密码和手机验证码发给我。', scam: true, why: '密码和验证码就像家门钥匙，谁要都不能给！' },
    { from: '“快递公司”', text: '你的包裹寄不出去，请点击链接补交 2 新元运费，并填写银行卡号和密码。', scam: true, why: '来路不明的链接不要点，银行卡号和密码绝对不能填。' },
    { from: '“政府官员”', text: '你的银行户口涉嫌犯罪，马上把钱转到“安全户口”，不然就要被抓。', scam: true, why: '真正的警察和政府部门，绝不会在电话里叫你转账。越吓唬你，越可能是骗子！' },
    { from: '妈妈', text: '放学我在校门口接你，然后一起去巴刹买菜。', scam: false, why: '家人的日常消息，没有要钱，也没有要密码。' },
    { from: '社区图书馆', text: '你借的两本书下周三到期，记得按时归还哦。', scam: false, why: '只是提醒你还书，不要钱也不要个人信息。' },
    { from: '银行 App 通知', text: '你的储蓄户口收到利息 0.05 新元。', scam: false, why: '只是告诉你一件事，不需要你点链接、转账或者提供密码。' },
  ]);
  return judgeDrill(root, done, {
    head: (i, n) => `风险提示 · 第 ${i + 1} / ${n} 条消息`,
    sub: '不轻信、不透露、不转账',
    items: MSGS,
    opts: [{ id: 'safe', name: '安全', sub: '正常的消息', color: '#2f9e5b' }, { id: 'scam', name: '诈骗！', sub: '不理睬，告诉大人', color: '#d9473c' }],
    card: m => `<div class="phone"><p class="ph-from">${m.from}</p><div class="bubble">${m.text}</div></div>`,
    answer: m => (m.scam ? 'scam' : 'safe'),
    why: m => m.why,
    prompt: () => '这条消息安全吗？',
  });
}

function mnBudget(root, done) {
  const CLIENTS = [
    { who: '小狗', kind: 'dog', fur: '#f3d3a6', A: 25, W: 4, goal: 60, item: '一套画笔', need: 8, needWhat: '坐巴士', share: 2, shareWhat: '流浪猫救助站' },
    { who: '小兔', kind: 'bunny', fur: '#f9eef3', A: 30, W: 5, goal: 100, item: '一个新篮球', need: 6, needWhat: '买课间点心', share: 0, shareWhat: '' },
    { who: '小熊', kind: 'bear', fur: '#c9905f', A: 40, W: 6, goal: 180, item: '一台天文望远镜', need: 8, needWhat: '买文具', share: 2, shareWhat: '社区图书角' },
  ];
  let ci = 0, mistakes = 0, sv = 0, sh = 0, busy = false, timer = 0;
  function render() {
    const c = CLIENTS[ci];
    sv = Math.round(c.A * 0.3); sh = 0; busy = false;
    root.innerHTML = `
      <div class="g-head"><b>第 ${ci + 1} / 3 位客户</b><span>拖动滑块，分配每周的零花钱</span></div>
      <div class="bank">
        <div class="patient">${face(c.kind, c.fur, true)}<div class="say"><b>${c.who}</b>我每周有 <b>${c.A} 新元</b>零花钱。想在 <b>${c.W} 周</b>后买${c.item}（<b>${c.goal} 新元</b>）。每周${c.needWhat}要花 <b>${c.need} 新元</b>${c.share ? `，还想每周捐 <b>${c.share} 新元</b>给${c.shareWhat}` : ''}。</div></div>
        <div class="plan">
          <label>储蓄罐（每周）<output id="oS"></output><input type="range" id="rS" min="0" max="${c.A}" step="1" value="${sv}"></label>
          <label>爱心罐（每周）<output id="oH"></output><input type="range" id="rH" min="0" max="${c.A}" step="1" value="${sh}"></label>
          <div class="jars">
            <div class="jar s"><div class="fill" id="jS"></div><div class="goal-line" style="--g:${Math.round(c.goal / (c.A * c.W) * 100)}%"></div><b id="tS">0 新元</b><small>储蓄</small></div>
            <div class="jar p"><div class="fill" id="jP"></div><b id="tP">0 新元</b><small>零用</small></div>
            <div class="jar h"><div class="fill" id="jH"></div><b id="tH">0 新元</b><small>爱心</small></div>
          </div>
          <p class="weekly" id="weekly"></p>
          <button class="btn" id="mGo">按这个计划模拟 ${c.W} 周</button>
          <p class="g-hint" id="mHint">提示：先算一算，${c.W} 周存够 ${c.goal} 新元，每周至少要存多少？</p>
        </div>
      </div>`;
    const rS = $('#rS', root), rH = $('#rH', root);
    const sync = src => {
      sv = +rS.value; sh = +rH.value;
      if (sv + sh > c.A) { if (src === 'S') sh = c.A - sv; else sv = c.A - sh; rS.value = sv; rH.value = sh; }
      $('#oS', root).textContent = sv + ' 新元'; $('#oH', root).textContent = sh + ' 新元';
      $('#weekly', root).innerHTML = `每周：储蓄 <b>${sv}</b> · 零用 <b>${c.A - sv - sh}</b> · 爱心 <b>${sh}</b>（共 ${c.A} 新元）`;
    };
    rS.addEventListener('input', () => sync('S'));
    rH.addEventListener('input', () => sync('H'));
    sync('S');
    $('#mGo', root).addEventListener('click', simulate);
  }
  function simulate() {
    if (busy) return;
    busy = true;
    const c = CLIENTS[ci], sp = c.A - sv - sh, total = c.A * c.W;
    let w = 0;
    const tickW = () => {
      w++;
      $('#jS', root).style.height = (sv * w / total * 100) + '%'; $('#tS', root).textContent = sv * w + ' 新元';
      $('#jP', root).style.height = (sp * w / total * 100) + '%'; $('#tP', root).textContent = sp * w + ' 新元';
      $('#jH', root).style.height = (sh * w / total * 100) + '%'; $('#tH', root).textContent = sh * w + ' 新元';
      $('#mHint', root).textContent = `第 ${w} 周……`;
      sfx.coin();
      if (w < c.W) { timer = setTimeout(tickW, 420); return; }
      const problems = [];
      if (sv * c.W < c.goal) problems.push(`存的钱不够：${c.W} 周只存了 ${sv * c.W} 新元，离 ${c.goal} 新元还差 ${c.goal - sv * c.W} 新元。`);
      if (sp < c.need) problems.push(`零用钱不够：每周${c.needWhat}要 ${c.need} 新元，现在只留了 ${sp} 新元。`);
      if (sh < c.share) problems.push(`别忘了${c.who}的心愿：每周想给${c.shareWhat}捐 ${c.share} 新元。`);
      if (!problems.length) {
        sfx.good();
        $('#mHint', root).innerHTML = `<b class="okc">计划成功！</b>${c.W} 周后存下 ${sv * c.W} 新元，可以买${c.item}啦。`;
        $('#mGo', root).outerHTML = `<button class="btn" id="mNext">${ci < 2 ? '下一位客户' : '完成规划'}</button>`;
        peek($('#mNext', root));
        $('#mNext', root).addEventListener('click', () => { ci++; ci < CLIENTS.length ? render() : done(score(mistakes)); });
      } else {
        mistakes++; sfx.bad();
        $('#mHint', root).innerHTML = `<b class="noc">计划要调整：</b>${problems.join(' ')}`;
        busy = false;
      }
    };
    ['jS', 'jP', 'jH'].forEach(id => { $('#' + id, root).style.height = '0%'; });
    timer = setTimeout(tickW, 250);
  }
  render();
  return () => clearTimeout(timer);
}

// ===================== course plans =====================
// learn: how professionals really do it · task: what you'll practise · recap: what to remember
// ===================== 7. Hotel manager =====================
const SVGNS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
// spots on an SVG picture: tap the ones that are wrong, the right ones only cost a mistake
function spotDrill(root, done, { head, sub, svg, bad, fine, intro, outro, count }) {
  const found = new Set();
  let mistakes = 0, timer = 0;
  root.innerHTML = `
    <div class="g-head"><b>${head}</b><span>${sub}</span></div>
    <div class="spotpic">${svg}</div>
    <p class="spot-n">已找到 <b id="spN">0</b> / ${count} 个问题</p>
    <p class="g-hint" id="spHint">${intro}</p>`;
  const hint = $('#spHint', root);
  function hit(h) {
    const k = h.dataset.k;
    if (found.has(k) || found.size === count) return;
    if (bad[k]) {
      found.add(k); sfx.good(); h.classList.add('found');
      const b = h.getBBox(), r = Math.max(16, Math.min(30, Math.max(b.width, b.height) / 2 + 2)), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      const mk = svgEl('g', { class: 'mk' });
      mk.append(svgEl('circle', { cx, cy, r }), Object.assign(svgEl('text', { x: cx, y: cy + 7 }), { textContent: '✓' }));
      h.append(mk);
      $('#spN', root).textContent = found.size;
      const all = found.size === count;
      hint.innerHTML = `<b class="okc">找到了！</b>${bad[k]}${all ? `<br><b class="okc">${count} 个问题全部找到！</b>${outro}` : ''}`;
      peek(hint);
      if (all) timer = setTimeout(() => done(score(mistakes, 0, 2)), readTime(bad[k] + outro));
    } else {
      mistakes++; sfx.bad(); shake(hint);
      hint.textContent = `${fine[k]}再找找别的地方。`;
    }
  }
  root.querySelectorAll('.hs').forEach(h => {
    h.addEventListener('click', () => hit(h));
    h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(h); } });
  });
  return () => clearTimeout(timer);
}
function htRoom(root, done) {
  const hs = (k, label, body) => `<g class="hs" data-k="${k}" tabindex="0" role="button" aria-label="${label}">${body}</g>`;
  const svg = `<svg viewBox="0 0 480 300" role="img" aria-label="一间还没整理好的客房">
    <rect width="480" height="214" fill="#efe5d3"/><rect y="214" width="480" height="86" fill="#aebdcc"/><path d="M0 214h480" stroke="#d6c9b1" stroke-width="5"/>
    ${hs('clock', '墙上的钟', '<circle cx="46" cy="58" r="20" fill="#fff" stroke="#6b5a48" stroke-width="4"/><path d="M46 58V44M46 58l9 6" stroke="#3b2f3f" stroke-width="3" stroke-linecap="round"/>')}
    ${hs('art', '墙上的画', '<rect x="122" y="30" width="96" height="60" fill="#fff7e6" stroke="#b08a4a" stroke-width="5"/><path d="M128 84l24-26 16 16 12-10 32 20z" fill="#7cb54a"/><circle cx="196" cy="48" r="7" fill="#f2c53d"/>')}
    ${hs('curtain', '窗户和窗帘', '<rect x="300" y="36" width="120" height="102" fill="#bfe6f5" stroke="#fff" stroke-width="6"/><path d="M360 36v102M300 86h120" stroke="#fff" stroke-width="4"/><path d="M286 28h150" stroke="#8a6a4a" stroke-width="5" stroke-linecap="round"/><path d="M290 30h26v118h-26z" fill="#d96a6a"/><path d="M398 64l34-34v118h-30z" fill="#d96a6a"/><path d="M398 64l34-34" stroke="#b84f4f" stroke-width="2"/>')}
    ${hs('bed', '床', '<rect x="66" y="110" width="200" height="56" rx="12" fill="#8a6a4a"/><rect x="58" y="150" width="216" height="58" rx="6" fill="#fdfbf6"/><rect x="62" y="206" width="10" height="12" fill="#6b5a48"/><rect x="260" y="206" width="10" height="12" fill="#6b5a48"/><rect x="88" y="132" width="62" height="26" rx="10" fill="#fff" stroke="#cfd6de" stroke-width="2" transform="rotate(-20 119 145)"/><path d="M58 172l18-10 16 12 20-14 18 12 22-12 16 14 22-10 18 12 22-12 18 10v34H58z" fill="#6f8fc9"/><path d="M84 182l20 8M140 178l14 12M196 184l18 6M230 176l10 14" stroke="#53709f" stroke-width="3" stroke-linecap="round"/>')}
    ${hs('table', '床头柜', '<rect x="280" y="152" width="78" height="62" rx="4" fill="#9a7a56"/><path d="M284 178h70" stroke="#7d6043" stroke-width="2"/><rect x="318" y="128" width="16" height="24" rx="3" fill="#fff" stroke="#9aa6b2" stroke-width="2"/><path d="M320 142h12" stroke="#a8743c" stroke-width="4"/><path d="M336 152q4-16 14-14q4 6-4 8q8 0 6 6z" fill="#f2d24a" stroke="#c9a62c" stroke-width="1.5"/><path d="M340 140q-6 4-6 12" stroke="#c9a62c" stroke-width="2" fill="none"/>')}
    ${hs('lamp', '台灯', '<path d="M284 118h32l-7-24h-18z" fill="#f7e3a3" stroke="#d9b24a" stroke-width="2"/><path d="M300 118v30" stroke="#8a7558" stroke-width="4"/><rect x="290" y="146" width="20" height="6" rx="3" fill="#8a7558"/>')}
    ${hs('chair', '椅子', '<rect x="374" y="156" width="38" height="40" rx="6" fill="#5b8c7a"/><rect x="370" y="192" width="46" height="12" rx="4" fill="#4c7a69"/><path d="M376 204v16M410 204v16" stroke="#3f5f53" stroke-width="5"/>')}
    ${hs('bin', '垃圾桶', '<path d="M428 210h40l-5 46h-30z" fill="#8f9aa4"/><circle cx="436" cy="206" r="8" fill="#fff" stroke="#c4ccd3"/><circle cx="452" cy="200" r="9" fill="#f5f1e6" stroke="#c4ccd3"/><circle cx="462" cy="208" r="7" fill="#fff" stroke="#c4ccd3"/><path d="M442 194l8 4" stroke="#e0a35a" stroke-width="5" stroke-linecap="round"/>')}
    ${hs('towel', '地上的毛巾', '<path d="M316 262q14-18 34-8q16-10 30 6q-8 14-30 10q-20 8-34-8z" fill="#fff" stroke="#c9d3dc" stroke-width="2"/><path d="M330 258q14 6 30-2M344 268q10-4 24 0" stroke="#7fa7d8" stroke-width="3" fill="none"/>')}
    ${hs('slippers', '拖鞋', '<ellipse cx="128" cy="248" rx="11" ry="20" fill="#fff" stroke="#c9d3dc" stroke-width="2"/><ellipse cx="156" cy="248" rx="11" ry="20" fill="#fff" stroke="#c9d3dc" stroke-width="2"/><path d="M118 240h20M146 240h20" stroke="#e9a3b8" stroke-width="5"/>')}
  </svg>`;
  return spotDrill(root, done, {
    head: '客房检查 · 1806 房', sub: '点一点房间里不对劲的地方', count: 5, svg,
    intro: '客人下午就要入住了。仔细看看：哪里还没整理好？',
    outro: '整理好以后，这间房就可以迎接客人了。',
    bad: {
      bed: '床单皱巴巴，枕头也歪了：换上干净的床单，把床铺平、枕头摆正。',
      table: '床头柜上留着用过的杯子和香蕉皮：收走垃圾，换上干净的杯子。',
      towel: '用过的毛巾扔在地上：收进布草车，再在浴室挂上新毛巾。',
      bin: '垃圾桶满了：倒干净，套上新的垃圾袋。',
      curtain: '右边窗帘的挂钩掉了，窗帘歪着：挂好挂钩，把窗帘拉整齐。',
    },
    fine: { clock: '墙上的钟走得准，没问题。', art: '墙上的画挂得正正的，没问题。', lamp: '台灯好好的，没问题。', chair: '椅子摆得好好的，没问题。', slippers: '拖鞋已经整整齐齐地摆在床边了。' },
  });
}

function htDesk(root, done) {
  const GUESTS = shuffle([
    { who: '小熊一家', n: 3, need: '爸爸、妈妈、小熊，还有 1 岁的宝宝', ask: '宝宝晚上要睡婴儿床。', room: 'family', why: '一家四口还要加一张婴儿床：家庭房最宽敞。' },
    { who: '狗奶奶', n: 2, need: '坐轮椅来新加坡看孙子', ask: '进出房门、用浴室都要方便一点。', room: 'access', why: '无障碍房的门更宽，浴室有扶手，坐轮椅也能自己进出。' },
    { who: '兔子姐妹', n: 2, need: '两位来参加数学比赛的同学', ask: '想各睡各的床，早点休息。', room: 'twin', why: '两个人各睡一张床：双床房刚刚好。' },
    { who: '猫先生', n: 1, need: '坐了一整夜飞机，明天一早还要开会', ask: '想安安静静地睡一觉，最好还能看到海。', room: 'quiet', why: '高层、远离电梯，又安静又能看海。' },
    { who: '狐叔叔', n: 4, need: '打篮球扭伤了脚，拄着拐杖', ask: '洗澡的时候很怕滑倒。', room: 'access', why: '无障碍房的浴室有扶手、地面防滑，受伤的客人用起来更安全。' },
  ]);
  return judgeDrill(root, done, {
    head: (i, n) => `前台 · 第 ${i + 1} / ${n} 位客人`,
    sub: '核对预订，安排最合适的房间',
    items: GUESTS,
    opts: [
      { id: 'family', name: '家庭房', sub: '两张大床 · 可加婴儿床', color: '#e9a21f' },
      { id: 'access', name: '无障碍房', sub: '门很宽 · 浴室有扶手', color: '#2f9e5b' },
      { id: 'twin', name: '双床房', sub: '两张单人床', color: '#4d8ff0' },
      { id: 'quiet', name: '高层海景房', sub: '一张大床 · 远离电梯', color: '#7a5cf0' },
    ],
    card: g => `<div class="qa"><p class="qa-k">预订 · 住 ${g.n} 晚</p><h4>${g.who}</h4><dl><dt>客人</dt><dd>${g.need}</dd><dt>需要</dt><dd class="v">${g.ask}</dd></dl></div>`,
    answer: g => g.room,
    why: g => g.why,
    prompt: () => '哪一间房最合适？',
  });
}

function htService(root, done) {
  const CASES = [
    {
      who: '熊先生', kind: 'bear', fur: '#c9905f', say: '我房间的空调一点都不冷，热得睡不着！',
      first: [['“非常抱歉！请您慢慢说，您住几号房？”', 1], ['“空调又不是我弄坏的。”', 0, '推卸责任只会让客人更生气。先道歉，听清楚情况。'], ['“热的话，您开窗吧。”', 0, '这没有真正解决问题。先认真听，再想办法。']],
      heard: '熊先生住 1806 房：空调吹出来的是热风。',
      fix: [['马上请工程部去修，先送一台风扇过去，修好后打电话回访', 1], ['请客人明天再说', 0, '客人今晚就要睡觉，问题要尽快解决。'], ['让客人自己去找工程部', 0, '客人的麻烦由我们来跑腿，不能让客人自己去找。']],
      thanks: '风扇先送来了，空调也修好了，还打电话问我睡得好不好。谢谢！',
    },
    {
      who: '兔小姐', kind: 'bunny', fur: '#f9eef3', say: '我把护照忘在出租车上了，明天就要坐飞机……',
      first: [['“别着急，我们一起想办法。您是怎么叫的车？”', 1], ['“这是您自己的事。”', 0, '客人遇到困难，正是最需要帮忙的时候。'], ['“护照丢了，您就回不了家了！”', 0, '吓唬客人只会让她更慌。先安慰，再帮忙。']],
      heard: '兔小姐是用手机叫的车，手机里有这次乘车的记录。',
      fix: [['根据乘车记录联系出租车公司，请司机把护照送回来', 1], ['请她明天去机场碰碰运气', 0, '没有护照上不了飞机，今天就要想办法。'], ['在大堂大声问陌生人有没有看见', 0, '客人的事情和资料要保密，不能随便告诉别人。']],
      thanks: '司机把护照送回来了！你们真是太贴心了。',
    },
    {
      who: '小猫', kind: 'cat', fur: '#f6b26b', say: '呜呜……我和爸爸妈妈走散了，找不到他们……',
      first: [['蹲下来，微笑着说：“别怕，我陪着你。你叫什么名字？”', 1], ['“大堂很大，你自己去找吧。”', 0, '小朋友一个人乱走很危险，要有大人陪着。'], ['大声叫他别哭了', 0, '小朋友已经很害怕了，要先让他安心。']],
      heard: '小猫叫咪咪，爸爸穿着蓝色的衣服，刚才在礼品店附近。',
      fix: [['陪着咪咪在前台等，请同事和保安帮忙找，核对清楚身份再交给爸爸妈妈', 1], ['让咪咪跟一位说“我认识这孩子”的陌生人走', 0, '小朋友一定要交给确认过身份的家长，不能随便交给别人。'], ['让咪咪一个人去停车场找找', 0, '停车场有车来车往，小朋友一个人去很危险。']],
      thanks: '找到爸爸妈妈啦！谢谢哥哥姐姐！',
    },
  ];
  let ci = 0, mistakes = 0;
  function render(stage) {
    const c = CASES[ci], opts = stage === 'first' ? c.first : c.fix;
    root.innerHTML = `
      <div class="g-head"><b>第 ${ci + 1} / ${CASES.length} 位客人</b><span>${stage === 'first' ? '先安抚客人，听清楚发生了什么' : '找对的人，把问题解决好'}</span></div>
      <div class="clinic">
        <div class="patient">${face(c.kind, c.fur, false)}<div class="say"><b>${c.who}</b>${c.say}</div></div>
        <div class="choices">
          ${stage === 'fix' ? `<p class="found">${c.heard}</p>` : ''}
          <p class="q">${stage === 'first' ? '你先说什么？' : '接下来怎么做？'}</p>
          ${shuffle(opts.map((o, i) => [o, i])).map(([o, i]) => `<button class="choice" data-i="${i}">${o[0]}</button>`).join('')}
          <p class="g-hint" id="hsHint">${stage === 'first' ? `${c.who}看起来很着急。` : '想一想：怎样做最安全、最快？'}</p>
        </div>
      </div>`;
    root.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
      const o = opts[+b.dataset.i];
      if (o[1]) {
        sfx.good();
        if (stage === 'first') return render('fix');
        root.querySelector('.patient').innerHTML = `${face(c.kind, c.fur, true)}<div class="say"><b>${c.who}</b>${c.thanks}</div>`;
        root.querySelector('.choices').innerHTML = `<p class="found ok">问题解决了！</p><button class="btn" id="hsNext">${ci < CASES.length - 1 ? '下一位客人' : '完成今天的服务'}</button>`;
        peek($('#hsNext', root));
        $('#hsNext', root).addEventListener('click', () => { ci++; ci < CASES.length ? render('first') : done(score(mistakes)); });
      } else {
        mistakes++; sfx.bad(); b.disabled = true; b.classList.add('wrong');
        $('#hsHint', root).textContent = o[2];
      }
    }));
  }
  render('first');
}

const htRoster = (root, done) => planDrill(root, done, {
  res: '', unit: '人',
  rounds: [
    { title: '今天的退房日', sub: '12 位员工，按工作量分配人手', total: 12, step: 1, max: 12,
      tip: '先算出每个部门要几个人，再用 + − 按钮分配。',
      rows: [{ name: '客房部', need: '48 间房退房，每人一天打扫 12 间', want: 4 }, { name: '前台', need: '早班、晚班各 2 人', want: 4 }, { name: '礼宾部', need: '旅行团到店，要 3 人帮忙搬行李', want: 3 }, { name: '工程部', need: '修 1 台空调，要 1 人', want: 1 }],
      done: '48 ÷ 12 = 4，2 × 2 = 4，再加 3 和 1，正好 12 人。' },
    { title: '国庆周末满房', sub: '客人特别多，18 位员工全部上岗', total: 18, step: 1, max: 18,
      tip: '礼宾部是“至少 2 人”：先排好其他部门，剩下的人都去礼宾部。',
      left: '剩下的人可以去礼宾部帮忙。',
      rows: [{ name: '客房部', need: '60 间房退房，每人打扫 12 间', want: 5 }, { name: '前台', need: '早、中、晚三班，每班 2 人', want: 6 }, { name: '餐厅', need: '早餐有 120 位客人，每位服务员照顾 30 位', want: 4 }, { name: '礼宾部', need: '至少 2 人', min: 2 }] },
  ],
  outro: '人手排得合理，客人不用排长队，同事们也不会累坏——这是值班经理每天开工前的功课。',
});

// ===================== 8. Curator =====================
function cuHandle(root, done) {
  return orderDrill(root, done, {
    head: '搬运作品 · 一幅借来的画', sub: '按规范的顺序排出正确的步骤',
    intro: '按顺序点击步骤卡片，从第 1 步开始。',
    outro: '作品安安全全地进了库房，登记本上也写得清清楚楚。',
    steps: [
      { text: '洗手，戴上干净的手套', tip: '手上的油和汗会在作品上留下印子。', clue: '第 1 步：碰作品之前，先把手准备好。' },
      { text: '检查作品的状况，拍照记录', tip: '先记下作品原来的样子，以后出了问题才说得清。', clue: '第 2 步：动它之前，先看清楚它现在的样子。' },
      { text: '用无酸纸和泡泡膜把作品包好', tip: '无酸纸不会伤画，泡泡膜能防碰撞。', clue: '第 3 步：搬之前，先给作品穿上“保护衣”。' },
      { text: '放进专用木箱，贴上作品编号', tip: '有了编号，每件作品都不会搞混。', clue: '第 4 步：包好以后，把它放进哪里？' },
      { text: '清空搬运路线，两个人一起抬', tip: '大件作品一定要两个人一起搬，路上也不能有障碍。', clue: '第 5 步：现在可以出发了——怎样搬？' },
      { text: '登记作品放在了哪里', clue: '最后一步：作品到了库房，还要写下什么？' },
    ],
  });
}

// little paintings for the hanging wall, drawn in their own w × h box
const ARTS = {
  boat: (w, h) => `<rect width="${w}" height="${h}" fill="#ffd9a0"/><circle cx="${w * 0.74}" cy="${h * 0.36}" r="${h * 0.16}" fill="#ff8a5c"/><rect y="${h * 0.6}" width="${w}" height="${h * 0.4}" fill="#3f8fc4"/><path d="M${w * 0.2} ${h * 0.62}h${w * 0.34}l-${w * 0.05} ${h * 0.12}h-${w * 0.24}z" fill="#8a5a3c"/><path d="M${w * 0.36} ${h * 0.62}v-${h * 0.36}l${w * 0.14} ${h * 0.3}z" fill="#fff"/>`,
  orchid: (w, h) => `<rect width="${w}" height="${h}" fill="#eef6e6"/><path d="M${w / 2} ${h}V${h * 0.45}" stroke="#4f8f3a" stroke-width="3"/><path d="M${w / 2} ${h * 0.8}q-${w * 0.3}-${h * 0.05}-${w * 0.36} ${h * 0.12}" stroke="#4f8f3a" stroke-width="3" fill="none"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${w / 2}" cy="${h * 0.32}" rx="${w * 0.12}" ry="${w * 0.24}" fill="#a25bc4" transform="rotate(${a} ${w / 2} ${h * 0.4})"/>`).join('')}<circle cx="${w / 2}" cy="${h * 0.4}" r="${w * 0.08}" fill="#f2c53d"/>`,
  shops: (w, h) => `<rect width="${w}" height="${h}" fill="#e5f2fb"/>${['#f2b6c6', '#a8d8b9', '#f6d58e', '#9cc7ea'].map((c, i) => `<rect x="${i * w / 4}" y="${h * 0.22}" width="${w / 4}" height="${h * 0.78}" fill="${c}"/><path d="M${i * w / 4} ${h * 0.22}l${w / 8}-${h * 0.12}l${w / 8} ${h * 0.12}" fill="#c9604a"/><rect x="${i * w / 4 + w * 0.06}" y="${h * 0.38}" width="${w * 0.13}" height="${h * 0.16}" fill="#fff"/><rect x="${i * w / 4 + w * 0.07}" y="${h * 0.7}" width="${w * 0.11}" height="${h * 0.3}" fill="#7a5a3c"/>`).join('')}`,
};
function cuHang(root, done) {
  const TARGET = 120, FLOOR = 280, TOP = 260;   // 1 unit = 1 cm; the wall is 2.6 m tall
  const ART = [
    { t: '驳船回家', art: 'boat', w: 70, h: 40, x: 100, y: 150 },
    { t: '胡姬花', art: 'orchid', w: 50, h: 80, x: 215, y: 30 },
    { t: '店屋一排排', art: 'shops', w: 90, h: 60, x: 330, y: 140 },
  ];
  let i = 0, mistakes = 0, lock = false, timer = 0;
  const ticks = Array.from({ length: TOP / 10 + 1 }, (_, k) => { const cm = k * 10, y = FLOOR - cm; return `<path d="M30 ${y}h${cm % 50 ? 6 : 12}" stroke="#6b5a48" stroke-width="${cm % 50 ? 1 : 2}"/>${cm % 50 || !cm ? '' : `<text x="26" y="${y + 4}" text-anchor="end">${cm}</text>`}`; }).join('');
  root.innerHTML = `
    <div class="g-head"><b id="hgHead"></b><span>给小朋友看的展览：画的中心对准离地 120 厘米</span></div>
    <div class="hang">
      <svg viewBox="0 0 420 300" role="img" aria-label="展厅的墙">
        <rect x="30" y="${FLOOR - TOP}" width="390" height="${TOP}" fill="#f7f2ea"/><rect x="30" y="${FLOOR}" width="390" height="20" fill="#b89a74"/>
        <path d="M30 ${FLOOR - TOP}V${FLOOR}" stroke="#6b5a48" stroke-width="2"/>${ticks}
        <path d="M34 ${FLOOR - TARGET}H420" stroke="#e0603a" stroke-width="2" stroke-dasharray="7 5"/>
        <text x="417" y="${FLOOR - TARGET - 5}" text-anchor="end" class="hg-eye">视线</text>
        <g id="hgArt"></g>
      </svg>
      <div class="hang-side">
        <p class="hg-key"><i></i>橙色虚线：小朋友的视线，离地 120 厘米</p>
        <p class="hg-read" id="hgRead"></p>
        <div class="row"><button class="btn ghost" id="hgUp">↑ 升高 10 厘米</button><button class="btn ghost" id="hgDown">↓ 降低 10 厘米</button></div>
        <button class="btn" id="hgOk">挂好了</button>
        <p class="g-hint" id="hgHint">画的中心在它一半高的地方。先算一算：下边要离地多高？</p>
      </div>
    </div>`;
  const hint = $('#hgHint', root);
  function draw() {
    $('#hgHead', root).textContent = `布展 · 第 ${Math.min(i + 1, ART.length)} / ${ART.length} 幅画`;
    $('#hgArt', root).innerHTML = ART.map((a, k) => {
      if (k > i) return '';
      const top = FLOOR - a.y - a.h, x0 = a.x - a.w / 2, hung = k < i;
      return `${hung ? `<path d="M${a.x - 6} ${FLOOR - TOP}L${x0 - 10} ${top - 4}H${x0 + a.w + 10}L${a.x + 6} ${FLOOR - TOP}z" fill="#fff3c4" opacity=".7"/>` : ''}
        <g transform="translate(${x0} ${top})" class="${hung ? '' : 'hg-now'}">${ARTS[a.art](a.w, a.h)}<rect width="${a.w}" height="${a.h}" fill="none" stroke="#7a5a3c" stroke-width="4"/>${hung ? '' : `<rect x="-6" y="-6" width="${a.w + 12}" height="${a.h + 12}" fill="none" stroke="var(--jc)" stroke-width="2" stroke-dasharray="5 4"/>`}</g>
        ${hung ? `<rect x="${x0 + a.w + 5}" y="${FLOOR - 112}" width="22" height="13" rx="2" fill="#fff" stroke="#c9bfae"/><path d="M${x0 + a.w + 8} ${FLOOR - 107}h15M${x0 + a.w + 8} ${FLOOR - 103}h10" stroke="#a89b86" stroke-width="1.5"/>` : ''}`;
    }).join('');
    const a = ART[i];
    if (a) $('#hgRead', root).innerHTML = `《${a.t}》高 <b>${a.h}</b> 厘米<br>下边离地 <b>${a.y}</b> 厘米`;
  }
  const move = d => {
    if (lock || i >= ART.length) return;
    const a = ART[i], y = Math.max(0, Math.min(TOP - a.h, a.y + d));
    if (y === a.y) return;
    a.y = y; sfx.click(); draw();
  };
  function check() {
    if (lock || i >= ART.length) return;
    const a = ART[i], c = a.y + a.h / 2;
    if (c === TARGET) {
      lock = true; sfx.good();
      const last = i === ART.length - 1, msg = last ? '三幅画都挂好了，中心排成一条线，小朋友一抬头就能看到！' : `下边 ${a.y} 厘米 + 一半高 ${a.h / 2} 厘米 = 120 厘米，正好！再贴上说明牌。`;
      i++; draw();
      hint.innerHTML = `<b class="okc">挂好了！</b>${msg}`; peek(hint);
      timer = setTimeout(() => { lock = false; if (last) done(score(mistakes, 0, 2)); else hint.textContent = '下一幅画大小不一样，要重新算一算。'; }, readTime(msg));
    } else {
      mistakes++; sfx.bad(); shake($('#hgOk', root));
      hint.textContent = `现在画的中心离地 ${c} 厘米，比 120 厘米${c > TARGET ? '高' : '低'}了 ${Math.abs(c - TARGET)} 厘米。中心 = 下边高度 + 画高的一半（${a.h} ÷ 2 = ${a.h / 2}）。`;
      peek(hint);
    }
  }
  $('#hgUp', root).addEventListener('click', () => move(10));
  $('#hgDown', root).addEventListener('click', () => move(-10));
  $('#hgOk', root).addEventListener('click', check);
  const onKey = e => {
    if (e.code === 'ArrowUp') { e.preventDefault(); move(10); }
    else if (e.code === 'ArrowDown') { e.preventDefault(); move(-10); }
    else if (e.code === 'Enter') { e.preventDefault(); check(); }
  };
  addEventListener('keydown', onKey);
  draw();
  return () => { clearTimeout(timer); removeEventListener('keydown', onKey); };
}

function cuPick(root, done) {
  const WORKS = shuffle([
    { t: '驳船回家', kind: '水彩画', by: '陈小河', d: '夕阳下，新加坡河上的驳船慢慢靠岸。', a: 'sea', why: '画的是新加坡河，放进「河与海」。' },
    { t: '巴刹的早晨', kind: '油画', by: '林安娣', d: '菜市场里，摊主和街坊一边挑菜一边聊天。', a: 'home', why: '巴刹是街坊每天见面的地方，放进「街坊生活」。' },
    { t: '楼下的棋局', kind: '摄影', by: '阿明', d: '组屋楼下，几位爷爷围着石桌下象棋。', a: 'home', why: '组屋楼下的邻里时光，正是「街坊生活」。' },
    { t: '潮来潮去', kind: '陶艺', by: '西蒂', d: '一组像海浪一样高低起伏的蓝色陶碗。', a: 'sea', why: '像海浪一样的作品，放进「河与海」。' },
    { t: '太空里的猫', kind: '数码画', by: '小宇', d: '一只戴着头盔的猫，在星星中间漂浮。', a: 'no', why: '很有趣，但和“家在新加坡”的主题不搭，这次先不展出。' },
    { t: '渔网大鱼', kind: '装置', by: '海岸小组', d: '用海边捡来的旧渔网，编成一条三米长的大鱼。', a: 'sea', why: '来自海边的材料，还提醒大家保护海洋，放进「河与海」。' },
    { t: '雪山日出', kind: '油画', by: '远山', d: '早晨的阳光照在高高的雪山顶上。', a: 'no', why: '新加坡没有雪山，这幅画和主题不搭。' },
    { t: '小贩中心的声音', kind: '声音作品', by: '阿娟', d: '戴上耳机，能听到炒锅、点单和大家聊天的声音。', a: 'home', why: '小贩中心热热闹闹的声音，也是街坊生活的一部分。' },
  ]);
  return judgeDrill(root, done, {
    head: (i, n) => `策展会议 · 第 ${i + 1} / ${n} 件作品`,
    sub: '展览主题：家在新加坡',
    items: WORKS,
    opts: [
      { id: 'sea', name: '展厅一', sub: '河与海', color: '#2f8fc4' },
      { id: 'home', name: '展厅二', sub: '街坊生活', color: '#e07a5f' },
      { id: 'no', name: '这次不展出', sub: '和主题不搭', color: '#8a8f98' },
    ],
    card: w => `<div class="qa"><p class="qa-k">${w.kind} · 作者：${w.by}</p><h4>《${w.t}》</h4><p class="qa-d">${w.d}</p></div>`,
    answer: w => w.a,
    why: w => w.why,
    prompt: () => '这件作品放进哪个展厅？',
  });
}

const cuFest = (root, done) => pickDrill(root, done, {
  unit: '小时',
  rounds: [
    { title: '周末户外剧场', sub: '户外剧场周六可以用 8 小时', cap: 8, slack: 1,
      tip: '先选上必须做的，再用剩下的时间挑节目。新加坡是多元文化的国家，节目单里最好有不同文化的表演。',
      cards: [
        { name: '安全检查和技术彩排', why: '规定：每次演出前都要做', cost: 2, must: '舞台、灯光和音响都要先检查、彩排，演出才安全。' },
        { name: '学校合唱团专场', why: '已经答应了学校', cost: 1, must: '答应别人的事要做到。' },
        { name: '华族舞蹈', why: '观众很喜欢', cost: 1 },
        { name: '马来传统鼓乐', why: '节奏欢快', cost: 1 },
        { name: '印度古典舞', why: '服装色彩缤纷', cost: 1 },
        { name: '本地乐队音乐会', why: '很多年轻人想看', cost: 2 },
        { name: '大型烟花秀', why: '很壮观，但准备很久', cost: 4 },
      ],
      done: '必须做的都排上了，剩下的时间也排满了精彩的节目。' },
    { title: '暴雨来了', sub: '户外剧场关闭，改到室内小剧场，只有 5 小时', cap: 5, slack: 1,
      tip: '换了场地，时间也少了。哪些是无论如何都要做到的？',
      cards: [
        { name: '安全检查和技术彩排', why: '换了新场地，更要检查', cost: 2, must: '换了新场地，舞台和音响都要重新检查、彩排。' },
        { name: '学校合唱团专场', why: '已经答应了学校', cost: 1, must: '答应学校的演出，换个场地也要做到。' },
        { name: '手语翻译导赏', why: '已经有听障观众报名', cost: 1, must: '答应观众的服务不能取消，要让每个人都能欣赏演出。' },
        { name: '马来传统鼓乐', why: '小剧场也能演', cost: 1 },
        { name: '本地乐队音乐会', why: '要很大的场地', cost: 2 },
        { name: '大型烟花秀', why: '下雨天不能放', cost: 3 },
      ] },
  ],
  outro: '安全第一、说到做到、让每个人都能参加——这是艺术节总策划的三条原则。',
});

const COURSES = {
  rocket: [
    { name: '绕机检查', tag: '停机坪', run: avWalk,
      rank: '见习机务', quiz: { q: '绕机检查前，你发现工卡上的飞机注册号，和眼前这架飞机不一样。你会怎么做？', opts: ["差不多，照样检查", "停下来，报告并核对清楚", "把工卡改成眼前这架的号码"], a: 1, why: '航空安全讲究“按章操作”：有一点疑问都要先停下来、报告、核对，绝不能“差不多”。' },
      learn: '在樟宜机场，每架飞机起飞前，机务人员都要做“航前检查”。他们按照“工卡”一步一步来，每做完一项都要签字，出了问题能查到是哪一步。',
      task: '把航前绕机检查的 6 个步骤排成正确的顺序。',
      recap: '领工卡 → 点工具 → 绕机检查 → 记录问题 → 再点工具 → 签字交接。工具一件都不能少！' },
    { name: '数据检查', tag: '维修机库', run: avQA,
      rank: '维修技术员', quiz: { q: '维修手册要求：主轮胎压 13～15 巴。实际测得 14 巴，这一项是？', opts: ["合格，在范围里", "不合格，不等于 15", "凭感觉判断"], a: 0, why: '检查看“范围”：实测值落在标准范围内就合格，超出范围才不合格。每个结论都要有数据。' },
      learn: '维修技术员拿着检查单逐项检查：量胎压、看滑油、查刹车、找机身上的凹坑。把实测数据和维修手册比一比，不合格的一定要修好才能飞。',
      task: '对照维修手册检查 6 个项目，判断每一项“合格”还是“不合格”。',
      recap: '数据在手册范围里才算合格；哪怕是一个小凹坑，也要评估、修好才能放行。' },
    { name: '放行起飞', tag: '放行席位', run: avDispatch,
      rank: '放行工程师', quiz: { q: '起飞前的 5 项检查里，4 项报告“GO”，1 项报告“NO-GO”。应该怎么办？', opts: ["4 项都好了，照常起飞", "暂停放行，先解决问题", "让报告 NO-GO 的人别说话"], a: 1, why: '只要有一项没准备好，就必须先停下来。全部“GO”，飞机才能推出、起飞。' },
      learn: '放行工程师是飞机起飞前的最后一道关：燃油、货舱、客舱、维修记录、天气，每一项都要确认没问题。他们签了字，飞机才能飞。',
      task: '听取 5 项报告，判断能不能放行；问题解决后，帮机长抓准时机起飞！',
      recap: '安全第一：所有项目都说“GO”，飞机才能起飞。' },
    { name: '机务排班', tag: '机库管理', run: avRoster,
      rank: '机库主管', quiz: { q: '今晚要检查 2 架飞机，每架需要 3 名机务。一共要安排几个人？', opts: ["5 人", "6 人", "3 人"], a: 1, why: '2 × 3 = 6。机库主管每天都要先算清楚任务需要多少人手，再排班。' },
      learn: '机库主管不再亲手拧螺丝，而是管理整个机库：看当天的航班和维修任务，算出每项工作要几个人，把机务分到各个小组，保证航班不延误。',
      task: '按照两份任务清单，给航前检查、发动机、轮胎刹车小组分配人手。',
      recap: '排班三步：算出每项任务要几个人 → 分配到小组 → 核对总人数。' },
  ],
  doctor: [
    { name: '七步洗手', tag: '入职第一课', run: drWash,
      rank: '医学生', quiz: { q: '刚看完一位小病人，手看起来干干净净。看下一位之前，还要洗手吗？', opts: ["不用，看着挺干净", "要，看不见的细菌也会传播", "在衣服上擦一擦就行"], a: 1, why: '细菌小到眼睛看不见。接触每一位病人之前和之后都要洗手，这是医护人员的铁规矩。' },
      learn: '医生和护士入职的第一课就是洗手！看病人之前、之后都要按“七步洗手法”认真洗手，这样细菌就不会从一个病人传给另一个病人。',
      task: '按“内、外、夹、弓、大、立、腕”的口诀，排好七步洗手法的顺序。',
      recap: '七步洗手：内、外、夹、弓、大、立、腕，至少洗 40 秒。' },
    { name: '测量体温', tag: '生命体征', run: drTemp,
      rank: '实习医生', quiz: { q: '用水银体温计量腋下体温，一般要夹多长时间？', opts: ["10 秒钟", "5～10 分钟", "1 个小时"], a: 1, why: '腋下体温要夹 5～10 分钟才能读准。量之前，还要先把水银柱甩到 35°C 以下。' },
      learn: '体温、心跳、呼吸叫作“生命体征”，病人一来就要先测量。医学生要练习准确地读体温计，还要牢牢记住正常值。',
      task: '给 4 位小病人测体温：先读出度数，再判断是正常、发热还是高热。',
      recap: '腋下体温 36.0～37.2°C 正常，37.3°C 以上是发热，39.1°C 以上是高热。' },
    { name: '门诊接诊', tag: '专科培训', run: drClinic,
      rank: '专科医生', quiz: { q: '一位小病人说“肚子疼”。医生第一步应该做什么？', opts: ["马上开药", "仔细问：哪里疼、疼多久、吃过什么", "让他忍一忍"], a: 1, why: '看病第一步是“问诊”：先听、再问、再检查，线索收集齐了，才能做出诊断。' },
      learn: '专科培训时，年轻医生跟着带教医生在门诊看病：先听病人说（问诊），再用工具检查，最后给出诊断和治疗建议。',
      task: '独立接诊三位小病人：选对检查工具，再给出最好的建议。',
      recap: '看病的顺序：问诊 → 检查 → 诊断 → 治疗建议。' },
    { name: '科室排班', tag: '科室管理', run: drRoster,
      rank: '科室主任', quiz: { q: '门诊预计来 60 位小病人，每位医生一上午能看 20 位。要安排几位医生？', opts: ["2 位", "3 位", "6 位"], a: 1, why: '60 ÷ 20 = 3。先估算病人数量，再安排医生，病人就不用排长队。' },
      learn: '科室主任除了看病，还要管理整个科室：根据病人多少安排医生的班次。门诊、病房、急诊都不能缺人，急诊更是 24 小时都要有人值班。',
      task: '根据病人数量，给门诊、病房、急诊安排医生。',
      recap: '病人数 ÷ 每位医生能照顾的人数 = 需要的医生数；急诊永远要留人。' },
  ],
  chef: [
    { name: '食品安全', tag: '上岗必修', run: chSafe,
      rank: '帮手学徒', quiz: { q: '刚切完生鸡肉的刀和砧板，能直接拿来切熟的叉烧吗？', opts: ["可以，擦一擦就行", "不行，生熟必须分开", "动作快一点就没事"], a: 1, why: '生肉上可能有细菌。刀、砧板、容器都要生熟分开，这是防止食物中毒的第一条规矩。' },
      learn: '在新加坡，小贩和帮手都要先上食品安全课、拿到证书，才能在档口卖食物。生的和熟的食物要用不同颜色的砧板分开切，防止细菌“串门”——这叫防止交叉污染。',
      task: '把 8 样食材放到正确颜色的砧板上。',
      recap: '红色切生肉，蓝色切海鲜，绿色切蔬果，黄色切熟食。' },
    { name: '刀工练习', tag: '清晨备菜', run: chKnife,
      rank: '备菜师傅', quiz: { q: '切菜时，按住食材的那只手应该怎么放？', opts: ["手指伸直压住", "弯成“猫爪”，指节抵着刀面", "离刀越近越好"], a: 1, why: '“猫爪手”把指尖藏在后面，刀面贴着指节走：又安全，又能控制每一片的厚薄。' },
      learn: '小贩天还没亮就开始备菜：鸡饭要配黄瓜片，叻沙要放鱼饼片。按住食材的手要弯成“猫爪”保护手指；切出来的片要厚薄一样，装盘才好看。',
      task: '刀对准虚线时按“切！”（或空格键），把黄瓜和鱼饼切得厚薄均匀。',
      recap: '刀工的关键：手成猫爪、节奏稳定、厚薄一致。' },
    { name: '按单出餐', tag: '午餐高峰', run: chOrder,
      rank: '档主', quiz: { q: '开档前，档主发现一包鱼饼已经过了保质期一天。应该怎么办？', opts: ["煮久一点照样用", "丢掉，并登记下来", "混进新鲜的鱼饼里"], a: 1, why: '过期食材必须丢弃并登记，绝不能“将就”。档主要对每一位客人的健康负责。' },
      learn: '午餐时间，小贩中心排起长队。档主要看清每一张单子，按顺序装盘出餐，又快又准。',
      task: '看清单子，从下往上装好咖椰吐司、海南鸡饭和叻沙，别让客人等太久！',
      recap: '看清单子、按顺序操作，是小贩又快又准的秘诀。' },
    { name: '备料计划', tag: '档口管理', run: chPrep,
      rank: '老字号档主', quiz: { q: '明天预计卖出 20 份海南鸡饭，每份配 3 片黄瓜。要准备多少片黄瓜？', opts: ["23 片", "60 片", "20 片"], a: 1, why: '20 × 3 = 60。备料数量 = 份数 × 每份用量：备少了会断货，备多了会浪费。' },
      learn: '老字号档主要管好整个档口。每天开档前，要根据预计卖出的份数写“备料单”：每样食材准备多少，提前洗好、切好，开档时才不会手忙脚乱。',
      task: '根据午市和晚市的预计份数，算出每样食材要准备多少。',
      recap: '备料数量 = 份数 × 每份用量；几道菜都用到的食材要加在一起。' },
  ],
  coder: [
    { name: '编写程序', tag: '编程基础', run: cdWrite,
      rank: '实习程序员', quiz: { q: '机器人脸朝右站着。执行“左转、前进”后，它会往哪边走？', opts: ["往右", "往上", "往下"], a: 1, why: '“左转”是按机器人自己的方向转：朝右站着，向左转就朝上了。编程时，要站在机器人的角度想。' },
      learn: '程序员把一个大问题拆成一条条小指令。电脑会严格地按顺序执行——它不会猜你心里在想什么！',
      task: '给机器人编排指令，绕开石头拿到电池。',
      recap: '程序就是一串按顺序执行的指令，一条都不能错。' },
    { name: '调试 Bug', tag: '测试与调试', run: cdDebug,
      rank: '开发工程师', quiz: { q: '程序运行到第 5 条指令时撞了墙。bug 一定在第 5 条吗？', opts: ["一定在第 5 条", "不一定，前面的指令可能已经让它走偏了", "是电脑坏了"], a: 1, why: '出错的位置不一定是 bug 所在。好的程序员会从出错的地方往前倒推，一条一条地检查。' },
      learn: '程序员很多时间都在“调试”：运行测试，观察哪里出错，再往前倒推找到 bug（程序里的错误），改好以后再测一遍。',
      task: '三段程序里各藏着一条错误指令。运行测试，找到它，点击修改。',
      recap: '出错的地方不一定就是 bug 所在——要从出错的位置往前找。' },
    { name: '循环优化', tag: '代码评审', run: cdLoop,
      rank: '高级工程师', quiz: { q: '要让机器人“前进、右转”重复 4 次。用循环的话，循环里要写几条指令？', opts: ["8 条", "2 条", "4 条"], a: 1, why: '循环里只写“前进、右转”2 条，再设置重复 4 次。代码更短，要修改时也只改一处。' },
      learn: '写完代码，同事之间会互相检查，这叫“代码评审”。一样的代码写了好多遍？用“循环”把它包起来，又短又不容易出错。',
      task: '循环里最多放 4 条指令，再选好重复次数，让机器人走到终点。',
      recap: '发现重复的规律，用循环把它包起来，代码更短也更清楚。' },
    { name: '迭代规划', tag: '项目管理', run: cdSprint,
      rank: '技术经理', quiz: { q: '下个版本时间有限。“修复闪退 bug”和“新增好看的皮肤”，应该先做哪个？', opts: ["先做新皮肤", "先修复闪退 bug", "两个都不做"], a: 1, why: '闪退会让用户根本没法用软件，必须最先修。好看的新功能可以放到之后的版本。' },
      learn: '技术经理带领一个开发团队。软件是一个版本一个版本更新的，每个版本的时间都有限：先把必须做的排上，再用剩下的时间挑选其他功能。',
      task: '给两个软件版本挑选任务：必须做的不能漏，时间也不能超。',
      recap: '先排“必须做”的，再用剩下的时间挑“想要做”的，总时间不能超。' },
  ],
  eco: [
    { name: '蓄水池采样', tag: '野外工作', run: ecSample,
      rank: '水库采样员', quiz: { q: '采好水样以后，为什么要当场贴好标签？', opts: ["贴上更好看", "记下地点、时间和编号，样品才不会搞混", "回实验室再贴也行"], a: 1, why: '没有标签的样品就是“身份不明”的样品，测得再准也没法用。当场贴签、当场记录，是采样的铁规矩。' },
      learn: '新加坡的水务工程师要定期到麦里芝等蓄水池采集水样，看看水质好不好。采样有严格的规范：步骤错了，样品就不准确，后面的检测也就白做了。',
      task: '把采集蓄水池水样的 6 个步骤排成正确的顺序。',
      recap: '润洗采样瓶、装满不留气泡、贴好标签、冷藏送检——一步都不能少。' },
    { name: '水质检测', tag: '实验室分析', run: ecPH,
      rank: '水质分析员', quiz: { q: '一份水样的 pH 是 4，它是什么性质的？', opts: ["偏酸性", "中性", "偏碱性"], a: 0, why: 'pH 7 是中性；小于 7 偏酸，数字越小越酸；大于 7 偏碱，数字越大越碱。' },
      learn: '回到实验室，要检测水样的酸碱度（pH）。把试纸浸一下，和比色卡对比颜色，就能读出 pH。本课用的标准是：pH 在 6～9 之间才算达标。',
      task: '检测 4 份水样：对比颜色读出 pH，再判断是否达标。',
      recap: 'pH 7 是中性，小于 7 偏酸，大于 7 偏碱；本课的标准是 6～9 之间才达标。' },
    { name: '四大水喉', tag: '讲解参观', run: ecSort,
      rank: '水务讲解员', quiz: { q: '给参观的同学介绍“四大水喉”，怎样讲大家更容易记住？', opts: ["只把名字念一遍", "用身边的例子，讲清每种水从哪里来", "一句话也不解释"], a: 1, why: '讲解不是背书，而是把道理讲明白。用下雨、喝水、洗手这些身边的例子，大家才记得住，也更愿意节约用水。' },
      learn: '新加坡土地小、没有大河，水非常宝贵。水务工程师常给参观的人讲解“四大水喉”：本地集水、进口水、新生水和淡化海水，让大家知道每一滴水从哪里来。',
      task: '参观的同学提出 10 个问题，告诉他们说的是哪一种水源。',
      recap: '本地集水、进口水、新生水、淡化海水——四大水喉一起，保证新加坡有水用。' },
    { name: '监测计划', tag: '站点管理', run: ecPlan,
      rank: '水质监测站站长', quiz: { q: '采样车时间有限。居民反映“排水渠附近有怪味”，另外还有一个例行监测点。应该先去哪里？', opts: ["先去例行监测点", "先去有人反映的排水渠", "哪里近去哪里"], a: 1, why: '有人反映的地方可能正在发生污染，要优先去测，尽快找到原因。' },
      learn: '监测站站长要安排整个站点的工作。采样车和人手都有限，不可能每天把所有点位都测一遍，所以要排出先后：有人反映问题的、按规定必测的先测。',
      task: '在有限的采样时间里，安排两次采样计划。',
      recap: '先排有人反映的、规定必测的，再用剩下的时间多测几个点。' },
  ],
  money: [
    { name: '需要和想要', tag: '了解客户', run: mnNeeds,
      rank: '理财助理', quiz: { q: '下面哪一样属于“需要”？', opts: ["最新款的游戏机", "上学穿的鞋子", "第五辆玩具车"], a: 1, why: '需要：生活和学习离不开的东西；想要：有了更开心，但可以等一等的东西。' },
      learn: '理财规划师先要了解客户的开销，把花钱的地方分成“需要”（生活必需）和“想要”（可以等一等）：先保证需要，再安排想要。',
      task: '帮小狐狸把 8 项开销分成“需要”和“想要”。',
      recap: '需要：生活离不开；想要：有了更开心，但可以等一等。' },
    { name: '防范诈骗', tag: '风险提示', run: mnScam,
      rank: '风控专员', quiz: { q: '有人打电话说：“你中奖了！把手机验证码告诉我就能领奖。”你该怎么做？', opts: ["马上告诉他", "挂断电话，告诉爸爸妈妈", "先问问奖品是什么"], a: 1, why: '验证码就像家门钥匙，谁要都不能给。“中奖”“补运费”“要验证码”，都是诈骗的常见套路。' },
      learn: '银行员工每年都要参加反诈骗培训，还会提醒客户：陌生人要钱、要密码、要验证码，或者冒充警察、政府官员叫你转账，一定要提高警惕。',
      task: '看 8 条手机消息，判断哪些是安全的，哪些是诈骗。',
      recap: '不轻信、不透露、不转账；遇到可疑的事，先问爸爸妈妈。' },
    { name: '储蓄规划', tag: '制定方案', run: mnBudget,
      rank: '理财规划师', quiz: { q: '每周存 10 新元，想买一个 60 新元的书包，至少要存几周？', opts: ["5 周", "6 周", "10 周"], a: 1, why: '60 ÷ 10 = 6，至少要 6 周。先把数算清楚，才能做出能实现的计划。' },
      learn: '最后，根据客户的零花钱和心愿制定储蓄计划：每周存多少、花多少、捐多少，再模拟一下能不能按时实现目标。',
      task: '帮三位小客户分配每周的零花钱：既要存够钱，又不能耽误日常开销。',
      recap: '好的理财计划 = 清楚的目标 + 每周一点点的坚持。' },
    { name: '活动预算', tag: '团队管理', run: mnEvent,
      rank: '理财部经理', quiz: { q: '宣传活动要印 300 份宣传册，每份 1 新元。宣传册一共要多少钱？', opts: ["30 新元", "300 新元", "301 新元"], a: 1, why: '300 × 1 = 300 新元。做预算时，先把能算准的固定开销算出来。' },
      learn: '理财部经理带领团队，也要管好团队的活动经费。办活动之前先做预算：每一项花多少钱，加起来正好等于总经费，还要留一点备用金以防万一。',
      task: '给两场社区活动做预算，把经费分到每一项。',
      recap: '做预算：先排固定开销 → 再满足最低要求 → 留好备用金 → 总数对得上。' },
  ],
  hotel: [
    { name: '客房检查', tag: '客房部', run: htRoom,
      rank: '客房服务员', quiz: { q: '客房服务员要进客人的房间打扫，第一步应该做什么？', opts: ['直接开门进去', '先敲门，说“客房服务”，等一等', '从门缝里看看有没有人'], a: 1, why: '房间是客人的私人空间。要先敲门、报出身份，等一等再进去；门上挂着“请勿打扰”牌时，就不能进去。' },
      learn: '客房服务员每天要整理十几间客房。打扫完还要像侦探一样再查一遍：床铺平了没有、垃圾倒了没有、用品补齐了没有……一个小细节没做好，客人就住得不舒服。',
      task: '这间客房还没整理好。找出房间里 5 个需要处理的问题。',
      recap: '检查客房要细心：床铺、垃圾、毛巾、窗帘、桌面，每一处都要看到。' },
    { name: '前台入住', tag: '酒店前台', run: htDesk,
      rank: '前台接待员', quiz: { q: '有位陌生人来前台问：“我朋友住在几号房？”你应该怎么做？', opts: ['直接告诉他房号', '不说房号，可以帮他打电话问问那位客人', '让他自己一层一层去找'], a: 1, why: '客人的房号和资料都要保密，这是为了客人的安全。可以帮忙联系客人，由客人自己决定要不要见面。' },
      learn: '前台接待员是客人走进酒店后见到的第一个人。他们要核对预订、了解客人的特别需要，再安排最合适的房间。还有一条铁规矩：客人的房号和资料一定要保密。',
      task: '为 5 位客人安排最合适的房间。',
      recap: '先听清客人的需要，再安排房间：带宝宝的住家庭房，坐轮椅、腿脚不方便的住无障碍房。' },
    { name: '宾客服务', tag: '酒店大堂', run: htService,
      rank: '宾客关系主任', quiz: { q: '一位客人生气地说：“我房间的空调不冷！”你第一步应该怎么做？', opts: ['告诉他“这不归我管”', '耐心听完，先道歉，再马上找人来修', '跟他争论空调其实没坏'], a: 1, why: '帮客人解决问题有四步：耐心倾听 → 真诚道歉 → 马上解决 → 事后回访。不推给别人，也不和客人争吵。' },
      learn: '宾客关系主任专门帮客人解决难题：房间出了毛病、东西丢了、小朋友走散了……先安抚客人、听清楚情况，再找对的同事一起把问题解决好。',
      task: '帮助 3 位遇到麻烦的客人：先说对第一句话，再选出最好的解决办法。',
      recap: '倾听 → 道歉 → 解决 → 回访；客人的资料要保密，走散的小朋友只能交给核对过身份的家长。' },
    { name: '人手调度', tag: '酒店管理', run: htRoster,
      rank: '值班经理', quiz: { q: '今天有 48 间房退房，每位客房服务员一天能打扫 12 间。要安排几位服务员？', opts: ['3 位', '4 位', '12 位'], a: 1, why: '48 ÷ 12 = 4。先算清楚工作量，再安排人手，新客人入住时房间才都准备好了。' },
      learn: '值班经理要照顾整座酒店。每天开工前，先看看今天有多少客人退房、入住、吃早餐，算出每个部门需要几个人，再把员工安排到最需要的地方。',
      task: '根据两份工作清单，给客房部、前台、礼宾部和餐厅分配人手。',
      recap: '排班三步：算出每项工作要几个人 → 分配到部门 → 核对总人数。' },
  ],
  curator: [
    { name: '搬运作品', tag: '藏品库房', run: cuHandle,
      rank: '展览助理', quiz: { q: '借来展出的画上落了一点灰尘。你会怎么做？', opts: ['用湿毛巾擦一擦', '先记录下来，请专业的修复师处理', '用嘴吹一吹'], a: 1, why: '作品很脆弱，擦错了可能会留下永远的伤痕。发现问题先记录、报告，再由专业的修复师来处理。' },
      learn: '展览助理每天都要和作品打交道。每一件作品都独一无二，坏了就再也找不回来。所以搬运作品有严格的规范：戴手套、做记录、包好、两个人一起搬、登记去向。',
      task: '把搬运一幅画的 6 个步骤排成正确的顺序。',
      recap: '戴手套 → 做记录 → 包好 → 装箱编号 → 两人搬运 → 登记去向。' },
    { name: '布展挂画', tag: '展厅', run: cuHang,
      rank: '布展专员', quiz: { q: '一幅画高 80 厘米。要让它的中心离地 120 厘米，画的下边应该离地多高？', opts: ['80 厘米', '120 厘米', '40 厘米'], a: 0, why: '画的中心在它一半高的地方：80 ÷ 2 = 40。120 − 40 = 80，所以下边离地 80 厘米。' },
      learn: '布展时，画不能随便挂。这次是给小朋友看的展览，每幅画的中心都要对准小朋友的视线：离地 120 厘米。画有大有小，要先算出它的下边该挂多高。',
      task: '用 ↑ ↓ 按钮调整高度，把 3 幅画的中心都挂到离地 120 厘米。',
      recap: '画的中心 = 下边高度 + 画高的一半。中心对齐视线，大家看起来最舒服。' },
    { name: '策划展览', tag: '策展会议', run: cuPick,
      rank: '策展人', quiz: { q: '展品旁边的说明牌，一定要写上什么？', opts: ['作品名和作者的名字', '策展人自己的名字', '作品卖多少钱'], a: 0, why: '作品是艺术家创作的。说明牌要写清作品名、作者、年份和材料：既尊重艺术家，也帮观众看懂作品。' },
      learn: '策展人要先想好展览的主题，再从很多作品里挑出合适的，分进不同的展厅，让观众一边走一边看懂一个完整的故事。和主题不搭的作品，再好也要忍痛割爱。',
      task: '这次展览的主题是“家在新加坡”。把 8 件作品分进两个展厅，或者决定这次先不展出。',
      recap: '先定主题，再挑作品：每一件作品都要能帮展览讲好这个故事。' },
    { name: '艺术节节目单', tag: '艺术节', run: cuFest,
      rank: '艺术节总策划', quiz: { q: '艺术节当天突然下起暴雨，户外舞台又湿又滑。你应该怎么做？', opts: ['照样在户外演出', '暂停户外演出，改到室内或者延期', '让观众自己决定'], a: 1, why: '观众和演员的安全永远第一。天气不好时，要果断换到室内，或者延期。' },
      learn: '艺术节总策划要安排一整个周末的节目。场地和时间都有限：先排规定必须做的安全检查和已经答应别人的演出，再用剩下的时间挑选精彩的节目。',
      task: '给艺术节排两份节目单：必须做的不能漏，时间也不能超。',
      recap: '先排安全和承诺，再挑精彩节目；天气变了，计划也要跟着变。' },
  ],
};
const GRADE = ['', '合格', '良好', '优秀'];
const gradeOf = t => Math.round(t.reduce((a, b) => a + b, 0) / t.length);
// Lessons 1–3 earn the certificate; lesson 4 is an optional manager course unlocked after it.
const CORE = 3;
const core = t => t.slice(0, CORE);
const graduated = t => core(t).every(Boolean);
const lname = i => (i < CORE ? `第 ${i + 1} 课` : '进阶主管课');
const today = () => { const d = new Date(); return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`; };

// ---------- modal flow: course plan → lesson → practice → lesson done → certificate ----------
// Inside a building (`inside`), each lesson is a work post: the flow starts at `start` and the buttons
// lead back into the building (onClose gets { go: i } to walk to post i) instead of the course plan.
export function openJob(job, { onClose, onResult, start = null, inside = false }) {
  const modal = $('#modal'), body = $('#mBody'), card = $('#modal .card');
  const C = COURSES[job.id];
  let cleanup = null, live = 0;
  state.train = state.train || {};
  const tr = () => {
    const t = (state.train[job.id] = state.train[job.id] || []);
    while (t.length < C.length) t.push(0); // older saves only have three lessons
    return t;
  };
  card.style.setProperty('--jc', job.color);
  $('#mTitle').innerHTML = `<i class="jb" style="--jc:${job.color}">${ICONS[job.id]}</i><span class="mt-place">${job.place} · </span>${job.job}培训`;
  modal.classList.remove('hidden');

  function stop() { live++; if (cleanup) cleanup(); cleanup = null; }
  function screen(html) { stop(); body.innerHTML = html; card.scrollTop = 0; }
  function close(res = null) {
    stop();
    modal.classList.add('hidden');
    body.innerHTML = '';
    $('#mClose').onclick = null;
    onClose(res);
  }
  $('#mClose').onclick = () => { sfx.click(); close(); };
  const on = (id, fn) => { $(id).onclick = () => { sfx.click(); fn(); }; };

  // three lessons, the certificate and the manager course as a little progress track
  const track = cur => {
    const t = tr(), li = (done, here, mark, name, cls = '') => `<li class="${done ? 'done' : ''}${here ? ' cur' : ''}${cls}"><i>${mark}</i><span>${name}</span></li>`;
    return `<ol class="track">${core(C).map((c, i) => li(t[i], i === cur, t[i] ? '✓' : i + 1, c.name)).join('')}${li(graduated(t), cur === 'cert', '证', '结业证书')}${li(t[CORE], cur === CORE, t[CORE] ? '✓' : '主', C[CORE].name, ' adv')}</ol>`;
  };

  const M = job.mentor;
  const mentorHTML = text => `<div class="mentor">${face(M.kind, M.fur, true)}<div class="say" id="jSay"><b>${M.name} · ${M.role}</b><span id="jSayT">${text}</span></div></div>`;
  const book = key => { state[key] = state[key] || {}; return state[key]; };

  // three tabs: the course ladder, a profile of the real job, and questions for the mentor
  let tab = 'course';
  function pane(which) {
    const t = tr(), grad = graduated(t), open = i => (i < CORE ? i === 0 || t[i - 1] > 0 : grad);
    const crs = (c, i) => `<button class="crs${t[i] ? ' done' : ''}" data-i="${i}"${open(i) ? '' : ' disabled'}><i>${i < CORE ? i + 1 : '主'}</i><span><b>${c.name}</b><small>岗位：${c.rank}<span class="tg"> · ${c.tag}</span></small></span>${t[i] ? starRow(t[i]) : `<em>${open(i) ? '可以开始' : i < CORE ? '学完上一课解锁' : '结业后解锁'}</em>`}</button>`;
    if (which === 'course') return `
      <h3>岗位晋升 · 三课全部学完，领取结业证书</h3>
      <div class="courses ladder">${core(C).map(crs).join('')}</div>
      <h3 class="adv-h">进阶 · 管理岗位<small>${grad ? '已解锁：学会安排人手、时间和经费' : '拿到结业证书后解锁'}</small></h3>
      <div class="courses adv">${crs(C[CORE], CORE)}</div>
      <p class="fine">游戏里的岗位是模拟的。现实中，每升一级都要经过多年的学习、培训和考核。</p>`;
    if (which === 'file') return `
      <div class="persona"><small>职业性格</small><b>${job.type[0]}</b><span>适合${job.type[1]}的你</span></div>
      <h3>核心本领</h3>
      <div class="abil">${job.abilities.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
      <h3>${job.job}的一天</h3>
      <ol class="day">${job.day.map(([h, w]) => `<li><time>${h}</time><span>${w}</span></li>`).join('')}</ol>
      <h3>现实中，怎样成为一名${job.job}？</h3>
      <ol class="path">${job.path.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ol>
      <h3>现在就能练的科目</h3>
      <div class="abil subj">${job.subjects.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>`;
    const seen = book('asked')[job.id] || [];
    return `
      <h3>问问${M.name}：点一个问题</h3>
      <div class="askq">${job.ask.map(([q], k) => `<button class="aq${seen.includes(k) ? ' seen' : ''}" data-k="${k}">${q}</button>`).join('')}</div>
      <p class="fine">第一次提出每个问题，+2 梦想值。好奇心是了解职业的第一步！</p>`;
  }
  function bindPane() {
    const box = $('#jPane', body);
    box.querySelectorAll('.crs').forEach(b => { b.onclick = () => { sfx.click(); if (inside) close({ go: +b.dataset.i }); else lesson(+b.dataset.i); }; });
    box.querySelectorAll('.aq').forEach(b => {
      b.onclick = () => {
        const k = +b.dataset.k, seen = book('asked')[job.id] = book('asked')[job.id] || [];
        const fresh = !seen.includes(k);
        if (fresh) { seen.push(k); state.points += 2; save(); }
        sfx.pop();
        box.querySelectorAll('.aq').forEach(x => x.classList.toggle('on', x === b));
        b.classList.add('seen');
        const say = $('#jSay', body);
        $('#jSayT', body).innerHTML = `<em class="q">“${job.ask[k][0]}”</em>${job.ask[k][1]}${fresh ? ' <i class="plus">+2 梦想值</i>' : ''}`;
        say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop');
        peek(say);
      };
    });
  }
  function setTab(which) {
    tab = which;
    body.querySelectorAll('.tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === which));
    $('#jPane', body).innerHTML = pane(which);
    $('#jSayT', body).textContent = M.hello;
    bindPane();
  }

  function intro() {
    const t = tr(), nextI = core(t).findIndex(s => !s), all = nextI < 0, adv = t[CORE] > 0;
    screen(`
      <div class="intro">
        <div class="badge" style="--jc:${job.color}">${ICONS[job.id]}</div>
        <div class="intro-text">
          <p class="kicker">${job.place} · 职业培训中心</p>
          <h2>${job.job}</h2>
          <p class="lead">${job.intro}</p>
          ${mentorHTML(M.hello)}
          <div class="tabs" role="tablist">${[['course', '培训课程'], ['file', '职业档案'], ['ask', '问问前辈']].map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}</div>
          <div id="jPane">${pane(tab)}</div>
          <div class="row">
            ${inside ? '' : `<button class="btn lime go-arrow" id="jStart">${!all ? (nextI === 0 ? '开始培训' : `继续第 ${nextI + 1} 课`) : adv ? '从第 1 课重新培训' : '挑战主管课'}</button>`}
            ${all ? '<button class="btn ghost" id="jCert">查看结业证书</button>' : ''}
            <button class="btn ${inside ? 'lime' : 'ghost'}" id="jLater">${inside ? '回到大楼' : '下次再来'}</button>
          </div>
        </div>
      </div>`);
    if (!inside) on('#jStart', () => lesson(!all ? nextI : adv ? 0 : CORE));
    if (all) on('#jCert', () => certificate(null));
    on('#jLater', close);
    body.querySelectorAll('.tabs [data-tab]').forEach(b => { b.onclick = () => { if (b.dataset.tab === tab) return; sfx.click(); setTab(b.dataset.tab); }; });
    bindPane();
  }

  const quizDone = i => !!(book('quiz')[job.id] || [])[i];
  function lesson(i) {
    const c = C[i], qd = quizDone(i);
    screen(`
      <div class="lesson">
        ${track(i)}
        <p class="kicker">${lname(i)} · ${c.tag} · 岗位：${c.rank}</p>
        <h2>${c.name}</h2>
        <div class="lesson-body"><div class="learn"><b>真实工作中</b><p>${c.learn}</p></div>
        <div class="mission"><b>${qd ? '练习任务' : '先上岗小测，再实操练习'}</b>${c.task}</div></div>
        <div class="row"><button class="btn lime go-arrow" id="lGo">${qd ? '开始练习' : '上岗小测'}</button><button class="btn ghost" id="lBack">${inside ? '先不上岗' : '返回课程表'}</button></div>
      </div>`);
    on('#lGo', () => (qd ? practice(i) : quiz(i)));
    on('#lBack', inside ? close : intro);
  }

  // one theory question before the hands-on part, like a real pre-shift check
  function quiz(i) {
    const c = C[i], Q = c.quiz, order = shuffle([0, 1, 2]);
    let answered = false;
    screen(`
      <div class="lesson quiz">
        ${track(i)}
        <p class="kicker">${lname(i)} · 上岗小测 · ${c.rank}</p>
        <h2 class="qz-q">${Q.q}</h2>
        <div class="qz-opts">${order.map((k, n) => `<button class="qz-opt" data-k="${k}"><i>${n + 1}</i><span>${Q.opts[k]}</span></button>`).join('')}</div>
        <p class="g-hint" id="qHint">想一想，真正的${job.job}会怎么做？</p>
      </div>`);
    const opts = [...body.querySelectorAll('.qz-opt')], hint = $('#qHint', body);
    const pick = k => {
      if (answered) return;
      answered = true;
      const ok = k === Q.a;
      opts.forEach(b => { b.disabled = true; const v = +b.dataset.k; if (v === Q.a) b.classList.add('right'); else if (v === k) b.classList.add('wrong'); });
      let plus = '';
      if (ok) {
        sfx.good();
        const qs = book('quiz')[job.id] = book('quiz')[job.id] || [];
        if (!qs[i]) { qs[i] = true; state.points += 3; plus = ' +3 梦想值'; }
        save();
      } else { sfx.bad(); shake(opts.find(b => +b.dataset.k === k)); }
      hint.innerHTML = `${ok ? `<b class="okc">答对了！${plus}</b>` : `<b class="noc">正确答案是“${Q.opts[Q.a]}”。</b>`}${Q.why} <button class="btn small" id="qGo">${ok ? '开始实操练习' : '记住了，开始实操'}</button>`;
      $('#qGo', body).onclick = () => { sfx.click(); practice(i); };
      peek($('#qGo', body));
    };
    opts.forEach(b => { b.onclick = () => pick(+b.dataset.k); });
    const onKey = e => {
      const n = +e.key;
      if (!answered && n >= 1 && n <= 3) { e.preventDefault(); pick(+opts[n - 1].dataset.k); }
      else if (answered && e.key === 'Enter') { e.preventDefault(); $('#qGo', body)?.click(); }
    };
    addEventListener('keydown', onKey);
    cleanup = () => removeEventListener('keydown', onKey);
  }

  function practice(i) {
    screen('<div class="game"></div>');
    const id = live;
    cleanup = C[i].run(body.firstElementChild, stars => {
      if (id !== live) return;
      finish(i, stars);
    }) || null;
  }

  // Lesson stars keep the best try; once the three core lessons are done the certificate grade can rise.
  // The first pass of the manager course adds a one-off promotion bonus.
  function finish(i, stars) {
    const t = tr(), promoted = !t[i], boss = i === CORE;
    t[i] = Math.max(t[i], stars);
    state.points += 5;
    let gain = 5, upgraded = 0, prev = bestOf(job.id);
    const bonus = boss && promoted ? 20 : 0;
    state.points += bonus; gain += bonus;
    if (graduated(t)) {
      const g = gradeOf(core(t));
      if (g > prev) {
        gain += (g - prev) * 20;
        state.points += (g - prev) * 20;
        state.best[job.id] = g;
        upgraded = g;
      }
    }
    save();
    if (upgraded) onResult(job, upgraded, prev);
    const last = i === CORE - 1;
    sfx.result(stars);
    const titles = ['', '完成练习！', '练得不错！', '满分通过！'];
    screen(`
      <div class="lesson done">
        ${track(i)}
        ${starRow(stars, 'big')}
        <h2>${lname(i)} · ${titles[stars]}</h2>
        ${promoted ? `<p class="promo${boss ? ' boss' : ''}"><small>${boss ? '晋升管理岗位' : '岗位晋升'}</small>你已胜任「${C[i].rank}」</p>` : ''}
        <p class="gain">+${gain} 梦想值${bonus ? '（含晋升奖励 20）' : ''}${upgraded && !last ? ` · 结业成绩提升为「${GRADE[upgraded]}」` : ''}</p>
        <div class="lesson-body"><div class="learn"><b>这一课要记住</b><p>${C[i].recap}</p></div>
        ${boss ? '' : `<div class="mission"><b>${last ? '领证后可挑战' : '下一课'} · ${C[i + 1].name} · ${C[i + 1].rank}岗位</b>${C[i + 1].task}</div>`}</div>
        <div class="row">
          ${boss ? '<button class="btn lime go-arrow" id="lNext">查看结业证书</button>' : last ? '<button class="btn lime go-arrow" id="lNext">领取结业证书</button>' : `<button class="btn lime go-arrow" id="lNext">${inside ? `去下一个岗位：${C[i + 1].rank}` : `进入第 ${i + 2} 课`}</button>`}
          <button class="btn ghost" id="lAgain">再练一次</button>
          <button class="btn ghost" id="lMenu">${inside ? '回到大楼' : '课程表'}</button>
        </div>
      </div>`);
    on('#lNext', () => (boss ? certificate(null) : last ? certificate({ gain: upgraded ? (upgraded - prev) * 20 : 0, fresh: prev === 0 && upgraded }) : inside ? close({ go: i + 1 }) : lesson(i + 1)));
    on('#lAgain', () => practice(i));
    on('#lMenu', inside ? close : intro);
  }

  // after the certificate: would the child like this job one day?
  const LIKES = [[3, '很想以后试试'], [2, '还挺有意思'], [1, '我更喜欢别的']];
  const reflectMore = v => v === 1
    ? `<p class="rf-say">没关系！试过才知道自己喜欢什么。星球上还有别的培训中心，去看看吧。</p>`
    : `<p class="rf-say">${v === 3 ? `${M.name}：太好了！` : `${M.name}：有兴趣就是好的开始。`}从现在起，可以多练练这些科目：</p>
       <div class="abil subj">${job.subjects.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>`;

  function certificate(news) {
    const t = tr(), g = gradeOf(core(t)), like = book('like')[job.id] || 0, adv = t[CORE] > 0;
    if (news) sfx.win(); else sfx.page();
    screen(`
      <div class="result">
        ${track('cert')}
        ${news ? starRow(g, 'big') : ''}
        <div class="cert" style="--jc:${job.color}">
          <p class="cert-k">梦想星球 · 职业体验培训</p>
          <h2>结业证书</h2>
          <p class="cert-txt"><b>${esc(state.name)}</b> 同学：<br>完成了「${job.place}」<b>${job.job}</b>职业培训的全部课程，<br>经考核，成绩评定为</p>
          <p class="grade">${GRADE[g]}</p>
          <ul class="cert-list">${core(C).map((c, i) => `<li><span>第 ${i + 1} 课 · ${c.name}<small>${c.rank}</small></span>${starRow(t[i])}</li>`).join('')}${adv ? `<li class="adv"><span>进阶 · ${C[CORE].name}<small>${C[CORE].rank}</small></span>${starRow(t[CORE])}</li>` : ''}</ul>
          <div class="cert-foot"><span>${today()}<br>职业性格：${job.type[0]}</span><i class="seal"><b>${job.place}</b><em>培训中心</em></i></div>
        </div>
        ${news && news.gain ? `<p class="gain">结业奖励 +${news.gain} 梦想值${news.fresh ? ' · 梦想树点亮了一盏新灯笼' : ''}</p>` : ''}
        <div class="chips">${job.skills.map(s => `<span class="chip${news ? ' up' : ''}" style="--sc:${SK[s].color}">${SK[s].name}${news ? ' ↑' : ''}</span>`).join('')}</div>
        <div class="reflect">
          <h3>${job.job}，会是你未来的工作吗？</h3>
          <div class="likes">${LIKES.map(([v, n]) => `<button class="like${like === v ? ' on' : ''}" data-v="${v}" aria-pressed="${like === v}">${n}</button>`).join('')}</div>
          <div id="rfMore">${like ? reflectMore(like) : ''}</div>
        </div>
        <p class="outro">${job.outro}</p>
        ${adv ? '' : `<div class="mission adv-tease"><b>进阶 · ${C[CORE].name} · ${C[CORE].rank}岗位</b>${C[CORE].task}</div>`}
        <div class="row">${adv ? '' : `<button class="btn lime go-arrow" id="rAdv">${inside ? '去主管岗位' : '挑战主管课'}</button>`}<button class="btn" id="rBack">${inside ? '回到大楼' : '回到星球'}</button>${inside ? '' : '<button class="btn ghost" id="rMenu">课程表</button>'}</div>
      </div>`);
    body.querySelectorAll('.like').forEach(b => {
      b.onclick = () => {
        const v = +b.dataset.v;
        book('like')[job.id] = v; save();
        sfx.pop();
        body.querySelectorAll('.like').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
        $('#rfMore', body).innerHTML = reflectMore(v);
        peek($('#rfMore', body));
      };
    });
    if (!adv) on('#rAdv', () => (inside ? close({ go: CORE }) : lesson(CORE)));
    on('#rBack', () => close());
    if (!inside) on('#rMenu', intro);
  }

  if (start && start.lesson != null) lesson(start.lesson);
  else if (start && start.cert) certificate(null);
  else { if (start && start.tab) tab = start.tab; intro(); }
}

// The four lessons of a career as work posts: name, rank and a one-line task.
export const courseInfo = id => COURSES[id].map(c => ({ name: c.name, rank: c.rank, tag: c.tag, task: c.task }));

// ---------- the career test: questions from the building's boards and staff, asked by the mentor ----------
export function openTest(job, items, { onClose, reward = 0 }) {
  const modal = $('#modal'), body = $('#mBody'), card = $('#modal .card'), M = job.mentor;
  const N = Math.min(6, items.length), PASS = Math.ceil(N * 2 / 3);
  let qs = [], i = 0, right = 0, answered = false, onKey = null;
  card.style.setProperty('--jc', job.color);
  $('#mTitle').innerHTML = `<i class="jb" style="--jc:${job.color}">${ICONS[job.id]}</i><span class="mt-place">${job.place} · </span>${job.job}职业测试`;
  modal.classList.remove('hidden');
  const unkey = () => { if (onKey) removeEventListener('keydown', onKey); onKey = null; };
  function close(res = null) { unkey(); modal.classList.add('hidden'); body.innerHTML = ''; $('#mClose').onclick = null; onClose(res); }
  $('#mClose').onclick = () => { sfx.click(); close(); };
  const dots = () => `<ol class="tdots">${qs.map((q, k) => `<li class="${k < i ? (q.ok ? 'ok' : 'no') : k === i ? 'cur' : ''}"></li>`).join('')}</ol>`;
  function begin() { qs = shuffle(items.slice()).slice(0, N).map(q => ({ ...q, ok: false })); i = 0; right = 0; ask(); }
  function ask() {
    unkey();
    const Q = qs[i], order = shuffle([0, 1, 2]);
    answered = false;
    body.innerHTML = `
      <div class="lesson quiz test">
        <div class="mentor small">${face(M.kind, M.fur, true)}<div class="say"><b>${M.name}</b><span>第 ${i + 1} 题，共 ${N} 题。答对 ${PASS} 题就算通过！</span></div></div>
        ${dots()}
        <p class="kicker">出自：${Q.src}</p>
        <h2 class="qz-q">${Q.q}</h2>
        <div class="qz-opts">${order.map((k, n) => `<button class="qz-opt" data-k="${k}"><i>${n + 1}</i><span>${Q.opts[k]}</span></button>`).join('')}</div>
        <p class="g-hint" id="tHint">想一想你在大楼里看到、听到的。</p>
      </div>`;
    card.scrollTop = 0;
    const opts = [...body.querySelectorAll('.qz-opt')], hint = $('#tHint', body);
    const pick = k => {
      if (answered) return;
      answered = true;
      const ok = k === Q.a;
      Q.ok = ok; if (ok) right++;
      opts.forEach(b => { b.disabled = true; const v = +b.dataset.k; if (v === Q.a) b.classList.add('right'); else if (v === k) b.classList.add('wrong'); });
      if (ok) sfx.good(); else { sfx.bad(); shake(opts.find(b => +b.dataset.k === k)); }
      hint.innerHTML = `${ok ? '<b class="okc">答对了！</b>' : `<b class="noc">正确答案是“${Q.opts[Q.a]}”。</b>`}${Q.why} <button class="btn small" id="tNext">${i + 1 < N ? '下一题' : '看成绩'}</button>`;
      $('#tNext', body).onclick = () => { sfx.click(); i++; if (i < N) ask(); else end(); };
      peek($('#tNext', body));
    };
    opts.forEach(b => { b.onclick = () => pick(+b.dataset.k); });
    onKey = e => {
      const n = +e.key;
      if (!answered && n >= 1 && n <= 3) { e.preventDefault(); pick(+opts[n - 1].dataset.k); }
      else if (answered && e.key === 'Enter') { e.preventDefault(); $('#tNext', body)?.click(); }
    };
    addEventListener('keydown', onKey);
  }
  function end() {
    unkey();
    const pass = right >= PASS;
    if (pass) sfx.win(); else sfx.page();
    const miss = qs.filter(q => !q.ok);
    body.innerHTML = `
      <div class="lesson done test-end">
        ${dots()}
        <h2>${pass ? '职业测试通过！' : '差一点点！'}<small>答对 ${right} / ${N} 题</small></h2>
        <div class="mentor">${face(M.kind, M.fur, pass)}<div class="say"><b>${M.name} · ${M.role}</b><span>${pass
          ? `太棒了，${esc(state.name)}！你已经了解了这里的工作。现在，穿上工作服，去各个岗位上班吧！`
          : `别灰心！答错的题，回到大楼里再看一看展板、问一问同事，就能找到答案。`}</span></div></div>
        ${pass && reward ? `<p class="gain">通过奖励 +${reward} 梦想值 · 解锁全部岗位</p>` : ''}
        ${miss.length ? `<div class="learn"><b>${pass ? '这几题可以再看看' : '回去找找这些答案'}</b><p>${miss.map(q => `· ${q.q}（${q.src}）`).join('<br>')}</p></div>` : ''}
        <div class="row">${pass ? '<button class="btn lime go-arrow" id="tGo">去第一个岗位上班</button>' : '<button class="btn lime" id="tAgain">马上再考一次</button>'}<button class="btn ghost" id="tBack">回到大楼</button></div>
      </div>`;
    card.scrollTop = 0;
    if (pass) $('#tGo', body).onclick = () => { sfx.click(); close({ pass, right, n: N, go: 0 }); };
    else $('#tAgain', body).onclick = () => { sfx.click(); begin(); };
    $('#tBack', body).onclick = () => { sfx.click(); close({ pass, right, n: N }); };
  }
  begin();
}

// The highest training rank reached for a job, or '' before the first lesson.
export function rankName(id) {
  const t = (state.train || {})[id] || [];
  let r = '';
  COURSES[id].forEach((c, i) => { if (t[i]) r = c.rank; });
  return r;
}

export { JOBS };
