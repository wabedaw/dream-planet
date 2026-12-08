// Career training centres. Each job is a short course modelled on real vocational training:
// three lessons (what professionals really do → hands-on practice), then a graduation certificate.
import { JOBS, SK, ICONS } from './data.js';
import { state, save, bestOf } from './state.js';
import { sfx } from './audio.js';
import { LL, EN } from './i18n.js';
import { HOME_TXT } from './planet-text.js';

const $ = (s, r = document) => r.querySelector(s);
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>';
export const starRow = (n, cls = '') => `<span class="stars ${cls}" aria-label="${LL(`${n} 颗星`, `${n} star${n === 1 ? '' : 's'}`)}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;
const score = (m, a = 0, b = 2) => (m <= a ? 3 : m <= b ? 2 : 1);
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
// On short screens, bring feedback that landed below the fold into view.
const peek = el => (el.closest('.g-hint') || el).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
// long explanations stay up a little longer before moving on (English needs about 2.5 letters for each Chinese character)
const readTime = html => Math.min(3600, 1300 + html.replace(/<[^>]+>/g, '').length * (EN ? 18 : 45));
// English article for a job or role name: "an Aircraft Engineer", "a Hawker"
const aan = w => `${/^[AEIOU]/i.test(w) ? 'an' : 'a'} ${w}`;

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
      if (next < steps.length) { slots[next].classList.add('now'); hint.textContent = steps[i].tip || LL(`对了！接着找第 ${next + 1} 步。`, `Right! Now find step ${next + 1}.`); }
      else { sfx.good(); hint.innerHTML = LL(`<b class="okc">全部正确！</b>${outro}`, `<b class="okc">All correct!</b> ${outro}`); timer = setTimeout(() => done(score(mistakes, 0, fine)), readTime(outro)); }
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
      hint.innerHTML = LL(`<b class="okc">正确！</b>${w}`, `<b class="okc">Correct!</b> ${w}`);
      timer = setTimeout(nextItem, readTime(w));
    } else {
      mistakes++; sfx.bad(); shake(cardEl); cardEl.classList.add('no');
      hint.innerHTML = LL(`<b class="noc">应该选“${opts.find(o => o.id === want).name}”。</b>${w} <button class="btn small" id="jNext">知道了，下一个</button>`, `<b class="noc">The answer is “${opts.find(o => o.id === want).name}”.</b> ${w} <button class="btn small" id="jNext">Got it, next</button>`);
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
    // Egypt's animals: a camel's small ears and topknot, a donkey's tall ears; a sea turtle has none
    camel: `<ellipse cx="24" cy="50" rx="11" ry="6.5" fill="${fur}" ${st} transform="rotate(-28 24 50)"/><ellipse cx="96" cy="50" rx="11" ry="6.5" fill="${fur}" ${st} transform="rotate(28 96 50)"/><path d="M46 34q4-12 10-4q4-9 9 0q6-7 9 5z" fill="${fur}" ${st} stroke-linejoin="round"/>`,
    donkey: `<ellipse cx="38" cy="22" rx="9" ry="26" fill="${fur}" ${st} transform="rotate(-16 38 22)"/><ellipse cx="82" cy="22" rx="9" ry="26" fill="${fur}" ${st} transform="rotate(16 82 22)"/><ellipse cx="38" cy="24" rx="4" ry="16" fill="#e9dcd2" transform="rotate(-16 38 24)"/><ellipse cx="82" cy="24" rx="4" ry="16" fill="#e9dcd2" transform="rotate(16 82 24)"/>`,
  }[kind] || '';
  const mouth = happy ? '<path d="M50 88q10 9 20 0" fill="none" stroke="#3b2f3f" stroke-width="3" stroke-linecap="round"/>' : '<path d="M50 92q10-8 20 0" fill="none" stroke="#3b2f3f" stroke-width="3" stroke-linecap="round"/>';
  const muzzle = kind === 'fox' ? '<path d="M34 80q26 30 52 0q-8 20-26 22q-18-2-26-22z" fill="#fff3e6"/>' : '';
  const marks = {
    panda: '<ellipse cx="44" cy="67" rx="10" ry="13" fill="#2f2a33" transform="rotate(28 44 67)"/><ellipse cx="76" cy="67" rx="10" ry="13" fill="#2f2a33" transform="rotate(-28 76 67)"/>',
    deer: '<ellipse cx="60" cy="88" rx="19" ry="13" fill="#f6e3cc"/><circle cx="50" cy="45" r="3" fill="#fff3e3"/><circle cx="62" cy="41" r="2.6" fill="#fff3e3"/><circle cx="71" cy="47" r="2.2" fill="#fff3e3"/>',
    camel: '<ellipse cx="60" cy="88" rx="23" ry="15" fill="#ecd3ac"/>',
    donkey: '<ellipse cx="60" cy="89" rx="21" ry="14" fill="#ece6de"/>',
    turtle: '<g fill="#000" opacity=".12"><circle cx="47" cy="46" r="5"/><circle cx="60" cy="40" r="5.5"/><circle cx="73" cy="46" r="5"/></g>',
  }[kind] || '';
  const eyes = kind === 'panda'
    ? '<circle cx="45" cy="66" r="4.6" fill="#fff"/><circle cx="75" cy="66" r="4.6" fill="#fff"/><circle cx="45.6" cy="66.4" r="2.6" fill="#3b2f3f"/><circle cx="74.4" cy="66.4" r="2.6" fill="#3b2f3f"/>'
    : '<circle cx="45" cy="66" r="5" fill="#3b2f3f"/><circle cx="75" cy="66" r="5" fill="#3b2f3f"/><circle cx="47" cy="64" r="1.6" fill="#fff"/><circle cx="77" cy="64" r="1.6" fill="#fff"/>';
  return `<svg viewBox="0 0 120 124" class="face" aria-hidden="true">${ears}<circle cx="60" cy="72" r="42" fill="${fur}" ${st}/>${muzzle}${marks}${eyes}<ellipse cx="60" cy="79" rx="5" ry="3.5" fill="#3b2f3f"/><ellipse cx="37" cy="82" rx="7" ry="4" fill="#ff9fae" opacity=".85"/><ellipse cx="83" cy="82" rx="7" ry="4" fill="#ff9fae" opacity=".85"/>${mouth}${happy ? '' : '<path d="M95 52q4 8 0 12q-4-4 0-12z" fill="#7fd0f5"/>'}</svg>`;
}

// Manager lessons, part 1: share out a fixed pool (people, money, ingredients) across a plan.
// Each row has an exact need (`want`) or a floor (`min`); a pool `total`, when given, must be used up.
// `unit` and `res` build the Chinese amounts ("7 位医生"); `qty(n)` writes an amount in English ("7 doctors", "$50").
function planDrill(root, done, { res, unit, rounds, outro, qty = n => `${n}` }) {
  let r = 0, mistakes = 0, timer = 0, vals = [];
  function render() {
    const R = rounds[r];
    vals = R.rows.map(() => 0);
    root.innerHTML = `
      <div class="g-head"><b>${LL(`第 ${r + 1} / ${rounds.length} 份计划 · ${R.title}`, `Plan ${r + 1} of ${rounds.length} · ${R.title}`)}</b><span>${R.sub}</span></div>
      <div class="plan-board">
        ${R.total ? `<div class="pool"><span>${LL(`已安排 <b id="pUsed">0</b> / ${R.total} ${unit}${res}`, `Planned: <b id="pUsed">0</b> / ${qty(R.total)}`)}</span><i><b id="pBar"></b></i></div>` : ''}
        <ul class="plan-rows">${R.rows.map((w, k) => `
          <li data-k="${k}"><div class="pr-t"><b>${w.name}</b><span>${w.need}</span></div>
            <div class="stepper"><button class="st-btn" data-d="-1" aria-label="${LL(`${w.name}减少`, `${w.name}: less`)}">−</button><output id="pv${k}">0</output><button class="st-btn" data-d="1" aria-label="${LL(`${w.name}增加`, `${w.name}: more`)}">+</button></div>
            <em class="pr-ok" aria-hidden="true"></em></li>`).join('')}</ul>
        <div class="row"><button class="btn" id="pCheck">${LL('检查方案', 'Check plan')}</button><button class="btn ghost" id="pReset">${LL('清零', 'Reset')}</button></div>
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
      if (!ok && !problem) problem = w.min !== undefined ? LL(`${w.name}：${w.need}，现在只有 ${v} ${unit}。`, `${w.name}: ${w.need}. You've only given it ${qty(v)}.`) : LL(`${w.name}：${w.need}，${v < w.want ? '还不够' : '安排多了'}。再算一算？`, `${w.name}: ${w.need}. ${v < w.want ? "That's not enough" : "That's more than needed"}. Can you work it out again?`);
    });
    if (!problem && R.total) {
      const used = vals.reduce((a, b) => a + b, 0);
      if (used < R.total) problem = LL(`还有 ${R.total - used} ${unit}${res}没有安排。${R.left || ''}`, `${qty(R.total - used)} not planned yet. ${R.left || ''}`);
      else if (used > R.total) problem = LL(`一共只有 ${R.total} ${unit}${res}，多安排了 ${used - R.total} ${unit}。`, `You only have ${qty(R.total)} in all, but you've planned ${qty(used)}.`);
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
    hint.innerHTML = LL(`<b class="okc">方案通过！</b>${msg}`, `<b class="okc">Plan approved!</b> ${msg}`); peek(hint);
    timer = setTimeout(() => { r++; if (r < rounds.length) render(); else done(score(mistakes, 0, 2)); }, readTime(msg));
  }
  render();
  return () => clearTimeout(timer);
}

// Manager lessons, part 2: choose what fits in limited time. Musts are found from the reasons on each card.
function pickDrill(root, done, { unit, rounds, outro, qty = n => `${n}` }) {
  let r = 0, mistakes = 0, timer = 0, on = new Set();
  function render() {
    const R = rounds[r];
    on = new Set();
    root.innerHTML = `
      <div class="g-head"><b>${LL(`第 ${r + 1} / ${rounds.length} 份计划 · ${R.title}`, `Plan ${r + 1} of ${rounds.length} · ${R.title}`)}</b><span>${R.sub}</span></div>
      <div class="pool"><span>${LL(`已安排 <b id="kUsed">0</b> / ${R.cap} ${unit}`, `Planned: <b id="kUsed">0</b> / ${qty(R.cap)}`)}</span><i><b id="kBar"></b></i></div>
      <div class="picks">${R.cards.map((c, k) => `<button class="pick" data-k="${k}" aria-pressed="false"><span class="pk-t"><b>${c.name}</b><small>${c.why}</small></span><em>${LL(`${c.cost} ${unit}`, qty(c.cost))}</em></button>`).join('')}</div>
      <div class="row"><button class="btn" id="kCheck">${LL('确定计划', 'Confirm plan')}</button></div>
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
      problem = LL(`「${miss[0][0].name}」不能少：${miss[0][0].must}`, `You can't leave out “${miss[0][0].name}”: ${miss[0][0].must}`);
      miss.forEach(([, k]) => root.querySelector(`.pick[data-k="${k}"]`).classList.add('miss'));
    } else if (u > R.cap) problem = LL(`超出了 ${u - R.cap} ${unit}，做不完的。去掉一项不那么急的吧。`, `That's ${qty(u - R.cap)} too many. You can't finish it all, so take out something less urgent.`);
    else if (R.cap - u > R.slack) problem = LL(`还空着 ${R.cap - u} ${unit}。时间很宝贵，再加一项能做完的吧。`, `You still have ${qty(R.cap - u)} free. Time is precious, so add one more thing you can finish.`);
    if (problem) { mistakes++; sfx.bad(); shake($('#kCheck', root)); hint.textContent = problem; peek(hint); return; }
    sfx.good();
    root.querySelectorAll('.pick, #kCheck').forEach(b => { b.disabled = true; });
    const last = r === rounds.length - 1, msg = last ? outro : R.done;
    hint.innerHTML = LL(`<b class="okc">计划通过！</b>${msg}`, `<b class="okc">Plan approved!</b> ${msg}`); peek(hint);
    timer = setTimeout(() => { r++; if (r < rounds.length) render(); else done(score(mistakes, 0, 2)); }, readTime(msg));
  }
  render();
  return () => clearTimeout(timer);
}

const avRoster = (root, done) => planDrill(root, done, {
  res: '', unit: '人', qty: n => `${n} ${n === 1 ? 'person' : 'people'}`, // i18n-ok: unit and res only build the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('今晚的维修任务', "Tonight's repair jobs"), sub: LL('按任务需要分配人手，13 位机务都要上岗', 'Share out the work: all 13 engineers are on shift'), total: 13, step: 1, max: 16,
      tip: LL('先算出每个小组要几个人，再用 + − 按钮分配。', 'First work out how many people each team needs, then use the + and − buttons.'),
      rows: [{ name: LL('航前检查组', 'Pre-flight team'), need: LL('3 架飞机，每架要 2 人', '3 planes, 2 people each'), want: 6 }, { name: LL('发动机组', 'Engine team'), need: LL('1 台发动机做内窥检查，要 4 人', '1 engine to check inside with a tiny camera: 4 people'), want: 4 }, { name: LL('轮胎刹车组', 'Wheels & brakes team'), need: LL('换 3 个机轮，每个 1 人', 'Change 3 wheels, 1 person each'), want: 3 }],
      done: LL('6 + 4 + 3 = 13，人手刚刚好。', '6 + 4 + 3 = 13. Just the right number of people.') },
    { title: LL('假期航班高峰', 'Holiday rush'), sub: LL('航班变多了，16 位机务重新排班', 'More flights now: plan again for 16 engineers'), total: 16, step: 1, max: 16,
      tip: LL('待命小组是“至少 2 人”：先排好其他小组，剩下的人都去待命。', 'The standby team needs “at least 2”. Plan the other teams first, then everyone left goes on standby.'),
      left: LL('剩下的人可以去待命小组。', 'The people left over can join the standby team.'),
      rows: [{ name: LL('航前检查组', 'Pre-flight team'), need: LL('2 架飞机，每架 2 人', '2 planes, 2 people each'), want: 4 }, { name: LL('发动机组', 'Engine team'), need: LL('2 台发动机，每台 3 人', '2 engines, 3 people each'), want: 6 }, { name: LL('轮胎刹车组', 'Wheels & brakes team'), need: LL('复查 4 个机轮，每个 1 人', 'Recheck 4 wheels, 1 person each'), want: 4 }, { name: LL('待命小组', 'Standby team'), need: LL('随时处理突发故障，至少 2 人', 'Ready for sudden faults, at least 2 people'), min: 2 }] },
  ],
  outro: LL('人人有岗位、航班不延误——这就是机库主管每天开工前的功课。', "Everyone has a job and no flight is late. That's the hangar supervisor's homework before every shift."),
});

const drRoster = (root, done) => planDrill(root, done, {
  res: '医生', unit: '位', qty: n => `${n} doctor${n === 1 ? '' : 's'}`, // i18n-ok: unit and res only build the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('周一上午', 'Monday morning'), sub: LL('7 位医生，按病人数排班', '7 doctors: plan by the number of patients'), total: 7, step: 1, max: 10,
      tip: LL('病人数 ÷ 每位医生能照顾的人数 = 需要几位医生。', 'Patients ÷ patients per doctor = doctors needed.'),
      rows: [{ name: LL('门诊', 'Clinic'), need: LL('预计 60 位小病人，每位医生一上午看 20 位', 'About 60 young patients; each doctor sees 20 in a morning'), want: 3 }, { name: LL('病房', 'Ward'), need: LL('住着 16 位小病人，每位医生管 8 位', '16 young patients staying; each doctor looks after 8'), want: 2 }, { name: LL('急诊', 'Emergency'), need: LL('按规定随时要有 2 位医生值班', 'The rules say 2 doctors must be on duty at all times'), want: 2 }],
      done: LL('60 ÷ 20 = 3，16 ÷ 8 = 2，再加急诊 2 位，正好 7 位。', '60 ÷ 20 = 3, 16 ÷ 8 = 2, plus 2 for Emergency: exactly 7.') },
    { title: LL('流感高峰', 'Flu season'), sub: LL('病人变多了，10 位医生全部上岗', 'More patients now: all 10 doctors are working'), total: 10, step: 1, max: 10,
      tip: LL('病人多了，门诊和病房都要重新算。急诊“至少 2 位”。', 'With more patients, work out the clinic and the ward again. Emergency needs “at least 2”.'),
      left: LL('剩下的医生可以去急诊。', 'Any doctors left over can go to Emergency.'),
      rows: [{ name: LL('门诊', 'Clinic'), need: LL('预计 100 位小病人，每位医生看 20 位', 'About 100 young patients; each doctor sees 20'), want: 5 }, { name: LL('病房', 'Ward'), need: LL('住着 24 位小病人，每位医生管 8 位', '24 young patients staying; each doctor looks after 8'), want: 3 }, { name: LL('急诊', 'Emergency'), need: LL('至少 2 位医生值班', 'At least 2 doctors on duty'), min: 2 }] },
  ],
  outro: LL('排得合理，小病人就不用久等。科室主任既要会看病，也要会安排团队。', "With a good plan, young patients don't wait long. A head of department must treat patients and also organise the team."),
});

const chPrep = (root, done) => planDrill(root, done, {
  res: '', unit: '份', qty: n => `${n} portion${n === 1 ? '' : 's'}`, // i18n-ok: unit and res only build the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('午市备料', 'Lunch prep'), sub: LL('预计卖出 20 份海南鸡饭', 'Expecting to sell 20 plates of Hainanese chicken rice'), step: 10, max: 90,
      tip: LL('备料数量 = 份数 × 每份用量。每按一次 + 加 10。', 'Amount to prepare = plates × amount per plate. Each tap on + adds 10.'),
      rows: [{ name: LL('鸡油饭', 'Fragrant rice'), need: LL('每份 1 碗', 'Each plate: 1 bowl'), want: 20 }, { name: LL('白斩鸡', 'Steamed chicken'), need: LL('每份 4 片', 'Each plate: 4 slices'), want: 80 }, { name: LL('黄瓜片', 'Cucumber slices'), need: LL('每份 3 片', 'Each plate: 3 slices'), want: 60 }, { name: LL('辣椒酱', 'Chilli sauce'), need: LL('每份 1 小碟', 'Each plate: 1 small dish'), want: 20 }],
      done: LL('20 × 4 = 80，20 × 3 = 60。不断货，也不浪费。', '20 × 4 = 80, 20 × 3 = 60. Nothing runs out, and nothing is wasted.') },
    { title: LL('晚市备料', 'Dinner prep'), sub: LL('预计 15 份鸡饭 + 10 碗叻沙', 'Expecting 15 chicken rice + 10 bowls of laksa'), step: 5, max: 60,
      tip: LL('两道菜都用到的食材，要把用量加在一起。每按一次 + 加 5。', 'If both dishes use something, add the amounts together. Each tap on + adds 5.'),
      rows: [{ name: LL('鸡油饭', 'Fragrant rice'), need: LL('鸡饭每份 1 碗', 'Chicken rice: 1 bowl each'), want: 15 }, { name: LL('粗米粉', 'Thick rice noodles'), need: LL('叻沙每碗 1 份', 'Laksa: 1 portion per bowl'), want: 10 }, { name: LL('黄瓜片', 'Cucumber slices'), need: LL('鸡饭每份 2 片', 'Chicken rice: 2 slices each'), want: 30 }, { name: LL('辣椒酱', 'Chilli sauce'), need: LL('鸡饭、叻沙每份都要 1 小碟', 'Chicken rice and laksa: 1 small dish each'), want: 25 }] },
  ],
  outro: LL('准确的备料单，让档口开档时不慌不忙，食材也一点不浪费。', 'A careful prep list means a calm start when the stall opens, and no food goes to waste.'),
});

const mnEvent = (root, done) => planDrill(root, done, {
  res: '经费', unit: '新元', qty: n => `$${n}`, // i18n-ok: unit and res only build the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('社区防诈骗宣传活动', 'Community anti-scam event'), sub: LL('活动经费 1000 新元，要全部分完', 'Budget: $1000. Use all of it.'), total: 1000, step: 50, max: 1000,
      tip: LL('先排固定开销，再满足“至少”的项目，剩下的钱自己决定放在哪里。每按一次 + 加 50 新元。', 'First fill in the fixed costs, then the “at least” items. You decide where the rest goes. Each tap on + adds $50.'),
      left: LL('剩下的钱可以多买礼品，或者多留备用金。', 'You can spend what is left on more gifts, or keep more in the spare fund.'),
      rows: [{ name: LL('民众俱乐部场地', 'Community Club hall'), need: LL('固定 200 新元', 'Fixed: $200'), want: 200 }, { name: LL('宣传册', 'Leaflets'), need: LL('印 300 份，每份 1 新元', 'Print 300, $1 each'), want: 300 }, { name: LL('小礼品', 'Small gifts'), need: LL('至少 200 新元', 'At least $200'), min: 200 }, { name: LL('备用金', 'Spare fund'), need: LL('至少 100 新元，以防万一', 'At least $100, just in case'), min: 100 }],
      done: LL('固定的算准了，“至少”的也满足了，钱一分不差。', 'The fixed costs are right, the “at least” items are covered, and every dollar is used.') },
    { title: LL('亲子理财课', 'Parent-and-child money class'), sub: LL('活动经费 800 新元，要全部分完', 'Budget: $800. Use all of it.'), total: 800, step: 50, max: 800,
      tip: LL('学习单和奖品都要用乘法算。每按一次 + 加 50 新元。', 'Use multiplication for the worksheets and the prizes. Each tap on + adds $50.'),
      left: LL('剩下的钱可以放进备用金。', 'Put any money left into the spare fund.'),
      rows: [{ name: LL('讲师交通费', "Speaker's transport"), need: LL('固定 100 新元', 'Fixed: $100'), want: 100 }, { name: LL('学习单', 'Worksheets'), need: LL('印 60 份，每份 5 新元', 'Print 60, $5 each'), want: 300 }, { name: LL('存钱罐奖品', 'Piggy bank prizes'), need: LL('20 个，每个 10 新元', '20 of them, $10 each'), want: 200 }, { name: LL('备用金', 'Spare fund'), need: LL('至少 100 新元', 'At least $100'), min: 100 }] },
  ],
  outro: LL('先固定、再最低、留备用、对总数——管理一个团队的钱，靠的是清楚的预算。', "Fixed costs first, then the minimums, keep some spare, and check the total. A clear budget is how you look after a team's money."),
});

const cdSprint = (root, done) => pickDrill(root, done, {
  unit: '天', qty: n => `${n} day${n === 1 ? '' : 's'}`, // i18n-ok: unit only builds the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('下一个版本', 'Next version'), sub: LL('团队有 10 个工作日，挑选要做的任务', 'The team has 10 work days. Pick the tasks to do.'), cap: 10, slack: 1,
      tip: LL('看每张卡片上的说明：哪些是必须做的？先选上它们，再用剩下的时间挑别的。', 'Read each card. Which ones are must-dos? Pick those first, then use the time left for others.'),
      cards: [
        { name: LL('修复：点登录就闪退', 'Fix: app crashes on login'), why: LL('很多用户都在反馈', 'Lots of users are reporting it'), cost: 2, must: LL('影响很多用户的严重 bug，要最先修。', 'A serious bug that hits lots of users must be fixed first.') },
        { name: LL('上线前安全检查', 'Security check before launch'), why: LL('公司规定每次上线都要做', 'Company rule: do it before every launch'), cost: 2, must: LL('规定必须做的检查，一次也不能跳过。', 'A required check can never be skipped, not even once.') },
        { name: LL('机器人新动作：跳舞', 'New robot move: dance'), why: LL('已经答应用户这个版本上线', 'Promised to users for this version'), cost: 3, must: LL('答应用户的事要做到。', 'Keep your promises to users.') },
        { name: LL('夜间模式', 'Dark mode'), why: LL('有用户提了建议', 'A user suggested it'), cost: 2 },
        { name: LL('新皮肤商店', 'New skin shop'), why: LL('想做，但很费时间', 'Nice to have, but takes a long time'), cost: 4 },
        { name: LL('按钮音效', 'Button sounds'), why: LL('一个小改进', 'A small improvement'), cost: 1 },
      ],
      done: LL('必须做的 7 天全排上了，剩下的时间也没浪费。', 'All 7 days of must-dos are in, and no time is wasted.') },
    { title: LL('紧急修复版本', 'Urgent fix version'), sub: LL('只有 6 个工作日，先救急', 'Only 6 work days: fix the urgent things first'), cap: 6, slack: 1,
      tip: LL('紧急版本只解决要紧的问题。哪个 bug 会让用户吃亏？', 'An urgent version only fixes the important problems. Which bug hurts users?'),
      cards: [
        { name: LL('修复：付款页面算错钱', 'Fix: payment page adds up wrong'), why: LL('会让用户多付钱', 'Users may pay too much'), cost: 3, must: LL('让用户多付钱的 bug 最要紧，必须马上修。', 'A bug that makes users pay too much is the most urgent. Fix it now.') },
        { name: LL('回归测试', 'Full retest'), why: LL('改完要把重要功能全测一遍', 'After changes, test all the important features again'), cost: 2, must: LL('改了代码就要重新测试，确认没弄坏别的功能。', 'When code changes, test again to make sure nothing else broke.') },
        { name: LL('新功能：好友排行榜', 'New: friends leaderboard'), why: LL('大家想要，但不着急', 'People want it, but it can wait'), cost: 3 },
        { name: LL('修复：图片偶尔加载慢', 'Fix: pictures sometimes load slowly'), why: LL('影响不大', 'Not a big problem'), cost: 2 },
        { name: LL('更新使用说明', 'Update the help guide'), why: LL('一个小改进', 'A small improvement'), cost: 1 },
      ] },
  ],
  outro: LL('先保证软件好好用，再做锦上添花的功能——这就是技术经理的取舍。', "First make sure the app works well, then add the extras. That's how a tech manager chooses."),
});

const ecPlan = (root, done) => pickDrill(root, done, {
  unit: '小时', qty: n => `${n} hour${n === 1 ? '' : 's'}`, // i18n-ok: unit only builds the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('本周采样', "This week's sampling"), sub: LL('采样车这周能用 8 小时', 'The sampling van is free for 8 hours this week'), cap: 8, slack: 1,
      tip: LL('先找出必须测的点位：有人反映问题的、按规定必测的。剩下的时间再安排例行点位。', 'First find the must-test spots: places people have reported, and places the rules say to test. Use the time left for routine spots.'),
      cards: [
        { name: LL('工业区排水渠', 'Industrial area drain'), why: LL('居民反映：水沟有怪味', 'Residents report a strange smell'), cost: 3, must: LL('有人反映的地方可能正在污染，要尽快测清楚。', 'A reported place might be getting polluted right now. Test it soon.') },
        { name: LL('蓄水池取水口', 'Reservoir water intake'), why: LL('大家喝的水，规定每周必测', 'Drinking water: the rules say test it weekly'), cost: 2, must: LL('大家喝的水，按规定每周都要测。', 'Everyone drinks this water, so the rules say test it every week.') },
        { name: LL('公园池塘', 'Park pond'), why: LL('例行监测', 'Routine check'), cost: 1 },
        { name: LL('社区排水渠', 'Neighbourhood drain'), why: LL('例行监测', 'Routine check'), cost: 2 },
        { name: LL('远处的蓄水池', 'Faraway reservoir'), why: LL('例行监测，路很远', 'Routine check, long drive'), cost: 4 },
      ],
      done: LL('反映问题的排水渠和取水口都排上了，剩下的时间也用上了。', 'The reported drain and the water intake are both in, and the spare time is used too.') },
    { title: LL('暴雨过后', 'After the storm'), sub: LL('采样车只剩 6 小时', 'The van has only 6 hours left'), cap: 6, slack: 1,
      tip: LL('热带暴雨会把垃圾和泥沙冲进水道。哪些地方最需要马上去看看？', 'Tropical storms wash rubbish and mud into waterways. Which places need checking right away?'),
      cards: [
        { name: LL('大排水渠出口', 'Big canal outlet'), why: LL('暴雨后容易冲进垃圾和泥沙', 'Rubbish and mud wash in after storms'), cost: 2, must: LL('暴雨后最容易出问题，要尽快测。', 'This is where problems show up after storms. Test it soon.') },
        { name: LL('蓄水池取水口', 'Reservoir water intake'), why: LL('大家喝的水，规定每周必测', 'Drinking water: the rules say test it weekly'), cost: 2, must: LL('大家喝的水，按规定每周都要测。', 'Everyone drinks this water, so the rules say test it every week.') },
        { name: LL('学校旁的水道', 'Waterway by the school'), why: LL('老师反映水变浑了', 'A teacher says the water looks cloudy'), cost: 1, must: LL('有人反映问题，就要去查清楚。', 'When someone reports a problem, go and check.') },
        { name: LL('公园池塘', 'Park pond'), why: LL('例行监测', 'Routine check'), cost: 1 },
        { name: LL('远处的蓄水池', 'Faraway reservoir'), why: LL('例行监测，路很远', 'Routine check, long drive'), cost: 3 },
      ] },
  ],
  outro: LL('时间有限，先测最要紧的地方——监测站站长要学会分清轻重缓急。', 'Time is short, so test the most important places first. A station head must know what matters most.'),
});

// ===================== 1. Aviation engineer =====================
// A side-on airliner (our own drawing, no airline livery), nose to the right.
const PLANE = `<svg viewBox="0 0 160 60" aria-hidden="true"><path d="M15 23L7 4h12l19 19z" fill="#1d9a9a"/><path d="M8 31c0-6 6-9 14-9h112c12 0 20 4 24 9-4 5-12 9-24 9H22c-8 0-14-3-14-9z" fill="#f6f8fa" stroke="#8a97a6" stroke-width="1.5"/><rect x="22" y="32" width="118" height="3" fill="#1d9a9a"/>${Array.from({ length: 12 }, (_, k) => `<circle cx="${40 + k * 7.5}" cy="28" r="1.9" fill="#3d5a73"/>`).join('')}<path d="M139 25h9l5 5h-14z" fill="#2f4f6f"/><path d="M68 34L52 54h12l30-20z" fill="#c9d3dd" stroke="#8a97a6"/><rect x="66" y="40" width="24" height="9" rx="4.5" fill="#8a97a6"/><path d="M50 40v5M136 40v5" stroke="#555" stroke-width="2"/><circle cx="50" cy="47" r="3.6" fill="#333"/><circle cx="136" cy="47" r="3" fill="#333"/></svg>`;
const plScene = () => `<div class="rk-scene pl-scene" id="rkScene"><div class="pl-plane">${PLANE}</div><div class="rk-pad pl-run"></div></div>`;

function avWalk(root, done) {
  return orderDrill(root, done, {
    head: LL('航前检查 · 绕机一圈', 'Pre-flight check · Walk around the plane'), sub: LL('按工卡上的顺序，排出正确的步骤', 'Put the steps in the order on the job card'),
    intro: LL('按顺序点击步骤卡片，从第 1 步开始。', 'Tap the step cards in order, starting with step 1.'),
    outro: LL('工卡上的每一步都做完、签了字，这架飞机才算检查好了。', 'Only when every step on the job card is done and signed is the plane fully checked.'),
    steps: [
      { text: LL('领取工卡，核对飞机注册号', "Get the job card and check the plane's registration"), tip: LL('先确认“我检查的是哪一架飞机”，可别查错了！', "First make sure which plane you're checking. Don't check the wrong one!"), clue: LL('第 1 步：开工前，先拿到任务单，认准飞机。', 'Step 1: before you start, get your task sheet and find the right plane.') },
      { text: LL('清点工具箱，每件工具都登记', 'Count the toolbox and log every tool'), tip: LL('工具一件一件登记，收工时才能对得上数。', 'Log the tools one by one, so the count matches when you finish.'), clue: LL('第 2 步：干活之前，先把带去的工具数清楚。', "Step 2: before working, count the tools you're taking.") },
      { text: LL('从机头开始，绕飞机走一圈逐项检查', 'Start at the nose and walk round the plane, checking each part'), tip: LL('机头、机翼、起落架、发动机、机尾……一处都不漏。', "Nose, wings, landing gear, engines, tail… don't miss a thing."), clue: LL('第 3 步：现在去飞机旁边检查。', 'Step 3: now go and check the plane.') },
      { text: LL('把发现的问题写进记录本', 'Write any problems in the logbook'), tip: LL('发现问题要写下来，不能只靠脑子记。', "Write problems down. Don't just keep them in your head."), clue: LL('第 4 步：检查时发现的问题要怎么办？', 'Step 4: what do you do with the problems you find?') },
      { text: LL('再次清点工具，一件不少', 'Count the tools again: none missing'), tip: LL('少一件工具都不行：它可能掉进了发动机里！', 'Even one missing tool is a problem: it might have fallen into an engine!'), clue: LL('第 5 步：离开飞机之前，再确认一次工具。', 'Step 5: before leaving the plane, check the tools once more.') },
      { text: LL('签字，交给放行工程师', 'Sign and hand over to the release engineer'), clue: LL('最后一步：签上名字，把工卡交出去。', 'Last step: sign your name and hand in the job card.') },
    ],
  });
}

function avQA(root, done) {
  const gauge = it => {
    const p = v => ((v - it.min) / (it.max - it.min) * 100).toFixed(1);
    return `<div class="gauge"><span class="g-zone" style="left:${p(it.lo)}%;width:${p(it.hi) - p(it.lo)}%"></span><i class="g-mark" style="left:${p(it.val)}%"><b>${it.val}</b></i><em style="left:${p(it.lo)}%">${it.lo}</em><em style="left:${p(it.hi)}%">${it.hi}</em></div>`;
  };
  const ITEMS = shuffle([
    { part: LL('主起落架轮胎', 'Main landing gear tyre'), check: LL('胎压', 'Tyre pressure'), std: LL('13～15 巴', '13–15 bar'), val: 11, lo: 13, hi: 15, min: 8, max: 18, ok: false, why: LL('11 比标准的 13 还低：胎压不足，起飞降落时轮胎会过热，甚至爆胎。要先充气到标准范围，再复查一次。', '11 is below the minimum of 13. With low pressure, the tyre can overheat or even burst on take-off or landing. Pump it up into the right range, then check again.') },
    { part: LL('发动机', 'Engine'), check: LL('滑油量', 'Oil level'), std: LL('12～18 升', '12–18 litres'), val: 15, lo: 12, hi: 18, min: 6, max: 24, ok: true, why: LL('15 升在标准范围里，发动机润滑正常。', '15 litres is inside the range. The engine is well oiled.') },
    { part: LL('刹车', 'Brakes'), check: LL('磨损指示销', 'Wear pin'), std: LL('指示销要露出来', 'The pin must stick out'), res: LL('指示销已经和刹车外壳齐平，看不到了', "The pin is flush with the brake case and can't be seen"), ok: false, why: LL('指示销齐平，说明刹车片快磨完了。要换上新刹车，才能放行。', 'A flush pin means the brakes are almost worn out. Fit new brakes before release.') },
    { part: LL('机翼前缘', 'Wing front edge'), check: LL('外观检查', 'Visual check'), std: LL('表面光滑，没有凹坑和裂纹', 'Smooth, with no dents or cracks'), res: LL('发现一个鸟撞留下的小凹坑', 'A small dent from a bird strike'), ok: false, why: LL('鸟撞可能伤到机翼结构。要按手册量一量凹坑大小，工程师评估、修好以后才能飞。', 'A bird strike can damage the wing. Measure the dent as the manual says. An engineer must check it and fix it before the plane can fly.') },
    { part: LL('客舱应急灯', 'Cabin emergency lights'), check: LL('功能测试', 'Function test'), std: LL('按下测试键，全部点亮', 'Press the test button: all light up'), res: LL('全部点亮', 'All light up'), ok: true, why: LL('紧急时，应急灯会给乘客指路。全部正常才合格。', 'In an emergency, these lights show passengers the way out. They must all work to pass.') },
    { part: LL('货舱门', 'Cargo door'), check: LL('关闭检查', 'Closing check'), std: LL('关好，锁扣全部到位', 'Shut, with all latches locked'), res: LL('已关好，锁扣全部到位', 'Shut, with all latches locked'), ok: true, why: LL('舱门锁好，飞行中才安全。', 'A locked door keeps the flight safe.') },
  ]);
  return judgeDrill(root, done, {
    head: (i, n) => LL(`检查单 · 第 ${i + 1} / ${n} 项`, `Checklist · item ${i + 1} of ${n}`),
    sub: LL('把检查结果和维修手册比一比', 'Compare each result with the maintenance manual'),
    items: ITEMS,
    opts: [{ id: 'pass', name: LL('合格', 'Pass'), sub: LL('可以放行', 'OK to release'), color: '#2f9e5b' }, { id: 'fail', name: LL('不合格', 'Fail'), sub: LL('先修好再飞', 'Fix before flying'), color: '#d9473c' }],
    card: it => `<div class="qa"><p class="qa-k">${it.part}</p><h4>${it.check}</h4><dl><dt>${LL('标准', 'Standard')}</dt><dd>${it.std}</dd><dt>${it.val != null ? LL('实测', 'Measured') : LL('检查结果', 'Result')}</dt><dd class="v">${it.val != null ? it.val : it.res}</dd></dl>${it.val != null ? gauge(it) : ''}</div>`,
    answer: it => (it.ok ? 'pass' : 'fail'),
    why: it => it.why,
    prompt: it => (it.val != null ? LL('实测数据在绿色的标准范围里吗？', 'Is the reading inside the green range?') : LL('检查结果符合手册标准吗？', "Does the result meet the manual's standard?")),
  });
}

function avDispatch(root, done) {
  const SYS = [
    [LL('燃油', 'Fuel'), LL('燃油已经按飞行计划加好，油单签了字。', 'Fuel is loaded as planned, and the fuel sheet is signed.'), LL('加的油比飞行计划少了 2 吨。', 'We loaded 2 tonnes less fuel than the flight plan says.'), LL('油不够，就飞不到目的地。必须先补足燃油！', "Without enough fuel, the plane can't reach its destination. Top up first!")],
    [LL('货舱', 'Cargo hold'), LL('行李和货物都已绑好，重量分布正常。', 'Bags and cargo are strapped down and well balanced.'), LL('有一个货盘没有绑紧。', "One cargo pallet isn't strapped tight."), LL('起飞和颠簸时货物会滑动，影响飞机平衡。必须重新绑好！', "Loose cargo can slide during take-off or bumps and upset the plane's balance. Strap it down again!")],
    [LL('客舱', 'Cabin'), LL('乘客已经坐好，安全演示做完了。', 'Passengers are seated and the safety demo is done.'), LL('有一件行李堵住了紧急出口。', 'A bag is blocking an emergency exit.'), LL('紧急出口必须一直畅通，要先把行李放好。', 'Emergency exits must always be clear. Put the bag away first.')],
    [LL('维修记录', 'Maintenance log'), LL('所有维修项目都已完成，签字齐全。', 'All repair jobs are done and signed.'), LL('记录本上还有一个故障没有处理完。', 'The log still shows one fault that is not fixed.'), LL('有没处理完的故障，就不能放行。要先修好，或者按手册处理。', "With an open fault, the plane can't be released. Fix it first, or deal with it as the manual says.")],
    [LL('天气', 'Weather'), LL('天气晴，风不大，适合起飞。', 'Clear skies and light wind. Good for take-off.'), LL('跑道上空出现了雷暴。', "There's a thunderstorm over the runway."), LL('雷暴会带来强风和闪电，要等它过去再起飞。', 'Thunderstorms bring strong winds and lightning. Wait for it to pass before take-off.')],
  ];
  const bad = new Set(shuffle([0, 1, 2, 3, 4]).slice(0, 2));
  const items = SYS.map((s, k) => ({ sys: s[0], msg: bad.has(k) ? s[2] : s[1], go: !bad.has(k), why: bad.has(k) ? s[3] : LL(`${s[0]}没有问题。`, `${s[0]}: all good.`) }));
  let stop = () => {}, poll = 0, fails = 0, raf = 0, phase = 'poll', pos = 0, dir = 1, zoneL = 40, zoneW = 20, speed = 75, last = 0;
  const timers = [];
  stop = judgeDrill(root, (st, m) => { poll = m; stop(); hold(); }, {
    head: (i, n) => LL(`放行检查 · 第 ${i + 1} / ${n} 项`, `Release check · item ${i + 1} of ${n}`),
    sub: LL('放行前逐项确认：准备好了吗？', 'Check every item before release: ready?'),
    items,
    opts: [{ id: 'go', name: 'GO', sub: LL('可以起飞', 'Ready to fly'), color: '#2f9e5b' }, { id: 'nogo', name: 'NO-GO', sub: LL('暂停，先解决', 'Stop and fix first'), color: '#d9473c' }],
    card: it => `<div class="radio"><p class="qa-k">${it.sys} · ${LL('报告', 'report')}</p><h4>“${it.msg}”</h4></div>`,
    answer: it => (it.go ? 'go' : 'nogo'),
    why: it => it.why,
    prompt: it => LL(`放行工程师：“${it.sys}，准备好了吗？”`, `Release engineer: “${it.sys}, are you ready?”`),
  });
  function hold() {
    const probs = items.filter(it => !it.go);
    root.innerHTML = `
      <div class="g-head"><b>${LL('暂停放行 · 先解决问题', 'Release on hold · fix the problems')}</b><span>${LL('只要有一项 NO-GO，就要先停下来', 'Even one NO-GO means stop first')}</span></div>
      <ul class="fixlist">${probs.map(p => `<li><b>${p.sys}</b><span>${p.msg}</span><em>${LL('处理中…', 'Fixing…')}</em></li>`).join('')}</ul>
      <p class="g-hint" id="fxHint">${LL('放行工程师：“暂停放行！先把问题处理好。”', 'Release engineer: “Hold the release! Fix the problems first.”')}</p>`;
    const lis = root.querySelectorAll('.fixlist li');
    probs.forEach((p, k) => timers.push(setTimeout(() => { lis[k].classList.add('fixed'); lis[k].querySelector('em').textContent = LL('已解决 ✓', 'Fixed ✓'); sfx.pop(); }, 1000 + k * 900)));
    timers.push(setTimeout(() => { $('#fxHint', root).textContent = LL('再次确认：全部 GO！签字放行，飞机滑向跑道。', 'Checked again: all GO! The release is signed, and the plane taxis to the runway.'); sfx.good(); }, 1000 + probs.length * 900));
    timers.push(setTimeout(takeoff, 2400 + probs.length * 900));
  }
  function takeoff() {
    phase = 'launch';
    root.innerHTML = `
      <div class="g-head"><b>${LL('跑道 · 起飞', 'Runway · take-off')}</b><span>${LL('塔台：“可以起飞。”', 'Tower: “Cleared for take-off.”')}</span></div>
      <div class="rk">${plScene()}
        <div class="rk-side">
          <div class="meter" id="rkMeter"><div class="zone" id="rkZone"></div><div class="needle" id="rkNeedle"></div></div>
          <button class="btn lime big" id="rkFire">${LL('起飞！', 'Take off!')}</button>
          <p class="g-hint" id="rkHint">${LL('飞机加速滑跑。指针走进绿色区域时，按下“起飞！”（或空格键），帮机长抓准时机。', 'The plane speeds down the runway. When the needle is in the green zone, press “Take off!” (or Space) to help the captain time it right.')}</p>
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
      hint.innerHTML = LL('<b class="okc">起飞！</b>“飞机爬升正常！”——一路平安！', '<b class="okc">Take-off!</b> “Climbing normally!” Have a safe flight!');
      timers.push(setTimeout(() => done(score(poll + fails, 0, 2)), 2600));
    } else {
      fails++; sfx.bad(); shake($('#rkMeter', root));
      if (fails >= 2) { zoneW = 32; speed = 55; hint.textContent = LL('没关系！绿色区域调宽了一点，再试一次。', 'Never mind! The green zone is a bit wider now. Try again.'); }
      else hint.textContent = LL('差一点点！盯住绿色区域再按。', 'So close! Watch the green zone, then press.');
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
    // the Chinese rhyme names each step with one character; in English the steps are simply numbered
    head: LL('手卫生 · 七步洗手法', 'Hand hygiene · Seven-step handwash'), sub: LL('口诀：内、外、夹、弓、大、立、腕', 'Palms, backs, between, knuckles, thumbs, tips, wrists'), keyed: !EN,
    intro: LL('按口诀的顺序，找出每一步对应的动作卡片。', 'Tap the cards in order, from step 1 to step 7.'),
    outro: LL('每一步都要认真揉搓，整个洗手过程至少 40 秒，细菌就被冲走啦！', 'Rub well at every step. Wash for at least 40 seconds, and the germs wash away!'),
    steps: [
      { key: LL('内', '1'), text: LL('掌心相对，手指并拢，相互揉搓', 'Palm to palm, fingers together, rub'), clue: LL('第 1 步“内”：先洗手掌心，两个手心面对面。', 'Step 1, palms: wash your palms first, facing each other.') },
      { key: LL('外', '2'), text: LL('手心对着手背，沿指缝揉搓，两手交换', 'Palm over the back of the other hand, rub between the fingers, then swap'), clue: LL('第 2 步“外”：洗手背，一只手的手心盖在另一只手的手背上。', 'Step 2, backs: one palm covers the back of the other hand.') },
      { key: LL('夹', '3'), text: LL('掌心相对，十指交叉，沿指缝揉搓', 'Palm to palm, fingers crossed, rub between them'), clue: LL('第 3 步“夹”：手指交叉夹在一起，洗指缝。', 'Step 3, between: cross your fingers to wash between them.') },
      { key: LL('弓', '4'), text: LL('弯曲手指关节，在另一只手的掌心转动揉搓', 'Bend your fingers and rub the knuckles round in the other palm'), clue: LL('第 4 步“弓”：把手指弯成一张小弓。', 'Step 4, knuckles: curl your fingers like a little hook.') },
      { key: LL('大', '5'), text: LL('一只手握住另一只手的大拇指，转动揉搓', 'Hold one thumb in the other hand and twist to rub'), clue: LL('第 5 步“大”：洗大拇指。', 'Step 5, thumbs: wash your thumbs.') },
      { key: LL('立', '6'), text: LL('五个指尖并拢立起来，在另一只手的掌心揉搓', 'Put your fingertips together and rub them in the other palm'), clue: LL('第 6 步“立”：指尖立起来洗。', 'Step 6, tips: stand your fingertips up to wash them.') },
      { key: LL('腕', '7'), text: LL('握住手腕转动揉搓，两手交换', 'Hold your wrist and twist to rub, then swap'), clue: LL('第 7 步“腕”：最后洗手腕。', 'Step 7, wrists: wash your wrists last.') },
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
  return `<svg viewBox="0 0 530 104" class="thermo" role="img" aria-label="${LL('体温计', 'Thermometer')}"><rect x="40" y="26" width="480" height="28" rx="14" class="glass"/><circle cx="40" cy="40" r="21" class="glass"/><circle cx="40" cy="40" r="13" class="merc"/><rect x="40" y="36" width="${TX(35) - 40}" height="8" rx="4" class="merc" id="merc"/><line x1="${TX(37)}" x2="${TX(37)}" y1="29" y2="51" class="r37"/><g class="ticks">${ticks}</g><text x="508" y="18" class="unit">°C</text></svg>`;
}

function drTemp(root, done) {
  const PTS = shuffle([
    { who: LL('小狗', 'Puppy'), kind: 'dog', fur: '#f3d3a6', t: 36.6, say: LL('我是来做健康检查的。', "I'm here for a check-up.") },
    { who: LL('小兔', 'Bunny'), kind: 'bunny', fur: '#f9eef3', t: 38.4, say: LL('我头有点晕，身上烫烫的。', 'My head feels dizzy, and I feel hot all over.') },
    { who: LL('小猫', 'Kitty'), kind: 'cat', fur: '#f6b26b', t: 37.5, say: LL('我觉得有一点点热。', 'I feel a tiny bit warm.') },
    { who: LL('小熊', 'Little Bear'), kind: 'bear', fur: '#c9905f', t: 39.6, say: LL('我好难受，还一直在发抖……', 'I feel awful, and I keep shivering…') },
  ]);
  const LV = { ok: [LL('正常', 'Normal'), LL('36.0～37.2°C', '36.0–37.2°C'), LL('体温正常，身体棒棒的！', 'Normal temperature. Healthy and strong!')], fever: [LL('发热', 'Fever'), LL('37.3～39.0°C', '37.3–39.0°C'), LL('发热了：多喝温水、好好休息，体温太高时按医生的嘱咐用药。', "It's a fever: drink warm water and rest well. If it gets too high, take medicine as the doctor says.")], high: [LL('高热', 'High fever'), LL('39.1°C 及以上', '39.1°C and above'), LL('高热要马上处理：报告医生，及时退烧，还要查清发烧的原因。', 'A high fever needs care right away: tell the doctor, bring the fever down, and find out what caused it.')] };
  const lvOf = t => (t < 37.3 ? 'ok' : t < 39.1 ? 'fever' : 'high');
  let pi = 0, mistakes = 0, raf = 0;
  function render() {
    const p = PTS[pi], d = Math.random() < 0.5 ? 1 : -1;
    const alts = shuffle([p.t, p.t + d, p.t - d * 0.5]).map(v => v.toFixed(1));
    root.innerHTML = `
      <div class="g-head"><b>${LL(`第 ${pi + 1} / ${PTS.length} 位 · 测体温`, `Patient ${pi + 1} of ${PTS.length} · Temperature`)}</b><span>${LL('先读出度数，再判断情况', 'Read the number, then decide')}</span></div>
      <div class="clinic vitals">
        <div class="patient">${face(p.kind, p.fur, lvOf(p.t) === 'ok')}<div class="say"><b>${p.who}</b>${p.say}</div></div>
        <div class="choices">
          <div class="thermo-box">${thermoSVG()}</div>
          <p class="ref"><b>${LL('腋下体温参考', 'Underarm temperature guide')}</b>${Object.values(LV).map(l => `<span>${l[1]} ${l[0]}</span>`).join('')}</p>
          <p class="q" id="vQ">${LL('体温计上显示的是多少度？', 'What temperature does the thermometer show?')}</p>
          <div class="v-opts" id="vOpts">${alts.map(v => `<button class="choice" data-v="${v}" disabled>${v} °C</button>`).join('')}</div>
          <p class="g-hint" id="vHint">${LL('体温计夹在腋下，等待 5 分钟……', 'The thermometer is under the arm. Wait 5 minutes…')}</p>
        </div>
      </div>`;
    const merc = $('#merc', root), x0 = TX(35), x1 = TX(p.t), t0 = performance.now();
    const anim = now => {
      const k = Math.min(1, (now - t0) / 1500), e = 1 - (1 - k) ** 3;
      merc.setAttribute('width', (x0 + (x1 - x0) * e - 40).toFixed(1));
      if (k < 1) raf = requestAnimationFrame(anim);
      else { $('#vHint', root).textContent = LL('5 分钟到！横着拿起体温计，看红色液柱停在哪里。每一大格 1 度，每一小格 0.1 度。', '5 minutes are up! Hold the thermometer level and see where the red line stops. Each big mark is 1 degree; each small mark is 0.1.'); root.querySelectorAll('#vOpts .choice').forEach(b => { b.disabled = false; }); }
    };
    raf = requestAnimationFrame(anim);
    root.querySelectorAll('#vOpts .choice').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.v === p.t.toFixed(1)) { sfx.good(); judge(p); }
      else { mistakes++; sfx.bad(); b.disabled = true; b.classList.add('wrong'); $('#vHint', root).textContent = LL('再看仔细：液柱的末端在哪两个长刻度之间？中间那条稍长的刻度是 .5。', 'Look closely: between which two long marks does the red line end? The slightly longer mark in the middle is .5.'); }
    }));
  }
  function judge(p) {
    const want = lvOf(p.t);
    $('#vQ', root).innerHTML = LL(`体温 <b class="big-num">${p.t.toFixed(1)} °C</b>：${p.who}的体温属于哪一种？`, `It's <b class="big-num">${p.t.toFixed(1)} °C</b>. Which group does ${p.who}'s temperature fit?`);
    $('#vOpts', root).innerHTML = Object.entries(LV).map(([k, l]) => `<button class="choice" data-k="${k}"><b>${l[0]}</b> <small>${l[1]}</small></button>`).join('');
    $('#vHint', root).textContent = LL('对照上面的参考值来判断。', 'Use the guide above to decide.');
    root.querySelectorAll('#vOpts .choice').forEach(b => b.addEventListener('click', () => {
      const ok = b.dataset.k === want;
      if (ok) sfx.good(); else { mistakes++; sfx.bad(); }
      root.querySelectorAll('#vOpts .choice').forEach(x => { x.disabled = true; if (x.dataset.k === want) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('#vHint', root).innerHTML = LL(`${ok ? '<b class="okc">判断正确！</b>' : `<b class="noc">应该是“${LV[want][0]}”。</b>`}${LV[want][2]} <button class="btn small" id="vNext">${pi < PTS.length - 1 ? '下一位' : '完成测量'}</button>`, `${ok ? '<b class="okc">Correct!</b>' : `<b class="noc">It should be “${LV[want][0]}”.</b>`} ${LV[want][2]} <button class="btn small" id="vNext">${pi < PTS.length - 1 ? 'Next patient' : 'Finish'}</button>`);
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
      who: LL('小兔', 'Bunny'), kind: 'bunny', fur: '#f9eef3', say: LL('医生，我的额头好烫，浑身没力气……', 'Doctor, my forehead is so hot, and I feel weak all over…'),
      tools: [[LL('体温计', 'Thermometer'), 1], [LL('反射锤', 'Reflex hammer'), 0, LL('反射锤用来检查膝跳反射，量体温可用不上它。', "A reflex hammer tests your knee-jerk. It can't take a temperature.")], [LL('视力表', 'Eye chart'), 0, LL('视力表是检查眼睛的，小兔的问题不在眼睛哦。', "An eye chart checks eyes. Bunny's problem isn't her eyes.")]],
      found: LL('体温计显示 38.6°C —— 小兔发烧了。', 'The thermometer shows 38.6°C. Bunny has a fever.'),
      treat: [[LL('多喝水、好好休息，按医生开的药退烧', 'Drink lots of water, rest well, and take the medicine the doctor gives'), 1], [LL('马上去操场跑三圈，出出汗', 'Run three laps of the field to sweat it out'), 0, LL('发烧时身体很累，剧烈运动会更难受。', 'With a fever your body is tired. Hard exercise makes it worse.')], [LL('吃两大盒冰淇淋降降温', 'Eat two big tubs of ice cream to cool down'), 0, LL('冰淇淋治不了发烧，还可能让肚子不舒服。', "Ice cream can't cure a fever, and it may upset your tummy.")]],
      thanks: LL('谢谢医生！我回家就好好休息。', "Thank you, Doctor! I'll go home and rest."),
    },
    {
      who: LL('小熊', 'Little Bear'), kind: 'bear', fur: '#c9905f', say: LL('咳咳……我咳嗽好几天了，喉咙也有点痛。', "Cough, cough… I've been coughing for days, and my throat hurts a bit."),
      tools: [[LL('听诊器', 'Stethoscope'), 1], [LL('创可贴', 'Plaster'), 0, LL('创可贴是盖小伤口的，咳嗽用不上。', "Plasters cover small cuts. They won't help a cough.")], [LL('体重秤', 'Weighing scale'), 0, LL('体重秤只能量体重，听不出咳嗽的原因。', "A scale only measures weight. It can't tell what's causing a cough.")]],
      found: LL('用听诊器听一听：呼吸音有点粗，像是感冒引起的咳嗽。', 'You listen with the stethoscope: the breathing sounds a bit rough, like a cough from a cold.'),
      treat: [[LL('多喝温水、戴好口罩，按时吃医生开的药', 'Drink warm water, wear a mask, and take the medicine on time'), 1], [LL('吃一大锅辣辣的火锅', 'Eat a big, spicy hotpot'), 0, LL('辣的食物会刺激喉咙，咳得更厉害。', 'Spicy food hurts the throat and makes the cough worse.')], [LL('把门窗关得严严实实，一直闷在屋里', 'Shut all the doors and windows and stay inside'), 0, LL('房间要常通风，空气新鲜才好得快。', 'Let fresh air into the room. Fresh air helps you get better faster.')]],
      thanks: LL('我会戴好口罩，不把感冒传给朋友！', "I'll wear my mask so my friends don't catch my cold!"),
    },
    {
      who: LL('小猫', 'Kitty'), kind: 'cat', fur: '#f6b26b', say: LL('我在操场上摔了一跤，膝盖擦破皮了，好疼！', 'I fell over in the playground and scraped my knee. It hurts!'),
      tools: [[LL('生理盐水和棉签', 'Saline and cotton buds'), 1], [LL('听诊器', 'Stethoscope'), 0, LL('听诊器听心跳和呼吸，处理伤口要用别的工具。', 'A stethoscope listens to the heart and breathing. Cuts need other tools.')], [LL('体温计', 'Thermometer'), 0, LL('小猫没有发烧，先处理伤口更要紧。', "Kitty doesn't have a fever. Caring for the cut matters more.")]],
      found: LL('伤口不深，但沾了一些沙土，需要先清洗干净。', "The cut isn't deep, but there's some sand in it. Clean it first."),
      treat: [[LL('清洗消毒后，盖上干净的纱布或创可贴', 'Clean it, disinfect it, then cover it with clean gauze or a plaster'), 1], [LL('用手指把沙子抠出来就好', 'Just pick the sand out with your fingers'), 0, LL('手上有细菌，伤口可能会感染。', 'Fingers carry germs. The cut could get infected.')], [LL('抹点泥巴止止血', 'Put some mud on it to stop the bleeding'), 0, LL('泥土很脏，会让伤口发炎！', 'Mud is dirty and will make the cut infected!')]],
      thanks: LL('一点都不疼了，谢谢医生！', "It doesn't hurt at all now. Thank you, Doctor!"),
    },
  ];
  let ci = 0, mistakes = 0;
  function render(stage) {
    const c = CASES[ci];
    const opts = stage === 'tool' ? c.tools : c.treat;
    root.innerHTML = `
      <div class="g-head"><b>${LL(`第 ${ci + 1} / 3 位小病人`, `Patient ${ci + 1} of 3`)}</b><span>${stage === 'tool' ? LL('问诊之后，选一个合适的检查工具', 'After listening, pick the right tool to check') : LL('根据检查结果，给出最好的建议', 'Use the result to give the best advice')}</span></div>
      <div class="clinic">
        <div class="patient">${face(c.kind, c.fur, false)}<div class="say"><b>${c.who}</b>${c.say}</div></div>
        <div class="choices">
          ${stage === 'treat' ? `<p class="found">${c.found}</p>` : ''}
          <p class="q">${stage === 'tool' ? LL('你要用哪个工具检查？', 'Which tool will you use?') : LL(`给${c.who}什么建议？`, `What advice will you give ${c.who}?`)}</p>
          ${shuffle(opts.map((o, i) => [o, i])).map(([o, i]) => `<button class="choice" data-i="${i}">${o[0]}</button>`).join('')}
          <p class="g-hint" id="dHint">${LL(`仔细听听${c.who}说了什么。`, `Listen carefully to what ${c.who} says.`)}</p>
        </div>
      </div>`;
    root.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
      const o = opts[+b.dataset.i];
      if (o[1]) {
        sfx.good();
        if (stage === 'tool') return render('treat');
        root.querySelector('.patient').innerHTML = `${face(c.kind, c.fur, true)}<div class="say"><b>${c.who}</b>${c.thanks}</div>`;
        root.querySelector('.choices').innerHTML = `<p class="found ok">${LL('诊断正确！', 'Right diagnosis!')}</p><button class="btn" id="dNext">${ci < 2 ? LL('下一位病人', 'Next patient') : LL('完成接诊', 'Finish')}</button>`;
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
    { id: 'red', name: LL('红色砧板', 'Red board'), sub: LL('生肉', 'Raw meat'), color: '#d9473c' },
    { id: 'blue', name: LL('蓝色砧板', 'Blue board'), sub: LL('生海鲜', 'Raw seafood'), color: '#2f7fd8' },
    { id: 'green', name: LL('绿色砧板', 'Green board'), sub: LL('蔬菜水果', 'Fruit & veg'), color: '#3c9a5c' },
    { id: 'yellow', name: LL('黄色砧板', 'Yellow board'), sub: LL('熟食', 'Cooked food'), color: '#e2a01b' },
  ];
  const FOOD = {
    red: [[LL('生鸡（做鸡饭用）', 'Raw chicken (for chicken rice)'), LL('生鸡肉上可能带着细菌，要在红色砧板上处理。', 'Raw chicken may carry germs. Cut it on the red board.')], [LL('生猪肉片', 'Raw pork slices'), LL('生猪肉属于生肉，用红色砧板。', 'Raw pork is raw meat: red board.')], [LL('生牛肉片', 'Raw beef slices'), LL('生牛肉属于生肉，用红色砧板，切完要把砧板洗干净。', 'Raw beef is raw meat: red board. Wash the board well afterwards.')]],
    blue: [[LL('鲜虾（煮叻沙用）', 'Fresh prawns (for laksa)'), LL('生虾是海鲜，用蓝色砧板。', 'Raw prawns are seafood: blue board.')], [LL('鲜鱼片', 'Fresh fish slices'), LL('生的鱼属于海鲜，用蓝色砧板。', 'Raw fish is seafood: blue board.')], [LL('血蚶', 'Cockles'), LL('血蚶是贝类海鲜，用蓝色砧板。', 'Cockles are shellfish, a kind of seafood: blue board.')]],
    green: [[LL('黄瓜', 'Cucumber'), LL('黄瓜洗干净后，在绿色砧板上切。鸡饭旁边的黄瓜片就是这样切出来的。', "Wash the cucumber, then slice it on the green board. That's how the slices next to chicken rice are made.")], [LL('豆芽', 'Bean sprouts'), LL('豆芽是蔬菜，用绿色砧板。', 'Bean sprouts are vegetables: green board.')], [LL('空心菜', 'Kangkong'), LL('空心菜是蔬菜，用绿色砧板。', 'Kangkong is a vegetable: green board.')]],
    yellow: [[LL('白斩鸡', 'Steamed chicken'), LL('鸡已经煮熟，切好就直接吃，绝不能和生肉用同一块砧板！', 'This chicken is cooked and eaten straight after cutting. Never use the raw meat board for it!'), LL('已经煮熟', 'Already cooked')], [LL('叉烧', 'Char siew'), LL('叉烧是熟食，用黄色砧板。', 'Char siew (roast pork) is cooked food: yellow board.'), LL('已经烤熟', 'Already roasted')], [LL('鱼饼', 'Fish cake'), LL('鱼饼已经煮熟，属于熟食，用黄色砧板，防止沾上生肉的细菌。', 'Fish cake is already cooked, so use the yellow board to keep raw meat germs away.'), LL('已经煮熟', 'Already cooked')]],
  };
  const items = shuffle(Object.entries(FOOD).flatMap(([b, list]) => shuffle(list).slice(0, 2).map(f => ({ name: f[0], why: f[1], tag: f[2] || '', board: b }))));
  return judgeDrill(root, done, {
    head: (i, n) => LL(`第 ${i + 1} / ${n} 样食材`, `Ingredient ${i + 1} of ${n}`),
    sub: LL('数字键 1–4 也可以选砧板', 'You can also press keys 1–4'),
    items, opts: BOARDS, cls: 'boards', fine: 2,
    card: it => `<p class="qa-k">${it.tag || LL('要切的食材', 'To cut')}</p><b class="food">${it.name}</b>`,
    answer: it => it.board,
    why: it => it.why,
    prompt: () => LL('这样食材应该放在哪块砧板上切？', 'Which board should this go on?'),
  });
}

function chKnife(root, done) {
  const ROUNDS = [
    { name: LL('黄瓜', 'cucumber'), cls: 'cuke', gap: 48, n: 6, speed: 78 },
    { name: LL('鱼饼', 'fish cake'), cls: 'fcake', gap: 42, n: 7, speed: 96 },
  ];
  const TOTAL = ROUNDS.reduce((a, r) => a + r.n, 0);
  let ri = 0, raf = 0, x = 0, last = 0, kx = 0, len = 0, R = null, hit = [], running = false, good = 0, slips = 0, roundGood = 0;
  const timers = [];
  root.innerHTML = `
    <div class="g-head"><b id="kTitle"></b><span>${LL('刀对准虚线时按“切！”（或空格键）', 'Press “Chop!” (or Space) when the knife is on a dotted line')}</span></div>
    <div class="knife">
      <div class="board" id="kBoard"><div class="veg" id="kVeg"></div><div class="blade" id="kBlade"><i></i></div><span class="kpop" id="kPop"></span></div>
      <div class="row"><button class="btn lime big" id="kCut">${LL('切！', 'Chop!')}</button><span class="kstat" id="kStat"></span></div>
      <p class="g-hint" id="kHint">${LL('左手弯成“猫爪”按住食材，右手稳稳下刀。', "Curl your left hand into a “cat's paw” to hold the food, and chop steadily with your right.")}</p>
    </div>`;
  const board = $('#kBoard', root), veg = $('#kVeg', root), blade = $('#kBlade', root), pop = $('#kPop', root), hint = $('#kHint', root);
  const stat = () => { $('#kStat', root).textContent = LL(`均匀 ${good} 片 · 切歪 ${slips} 刀`, `Even: ${good} · Off: ${slips}`); };
  function startRound() {
    R = ROUNDS[ri];
    $('#kTitle', root).textContent = LL(`第 ${ri + 1} / ${ROUNDS.length} 根 · 切${R.name}片`, `Round ${ri + 1} of ${ROUNDS.length} · Slice the ${R.name}`);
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
    hint.textContent = LL('准备……', 'Get ready…');
    timers.push(setTimeout(() => { running = true; hint.textContent = LL(`切${R.name}片：厚薄要一样！`, `Slice the ${R.name}: make every slice the same!`); last = performance.now(); raf = requestAnimationFrame(tick); }, 900));
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    x -= R.speed * dt;
    veg.style.transform = `translateX(${x}px)`;
    hit.forEach((h, k) => {
      if (!h && x + (k + 1) * R.gap < kx - 16) { hit[k] = 'miss'; veg.children[k].classList.add('miss'); hint.textContent = LL('漏切了一刀！跟上节奏。', 'Missed one! Keep up the rhythm.'); }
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
    if (q === 'bad') { slips++; sfx.bad(); popText(LL('切歪了', 'Off!'), 'bad'); hint.textContent = LL('这一刀离虚线太远，切出来的片厚薄不一。', "Too far from the line. The slices won't be even."); }
    else if (q === 'perfect') { sfx.pop(); popText(LL('完美！', 'Perfect!'), 'perfect'); }
    else { sfx.click(); popText(LL('不错', 'Good'), 'good'); }
    veg.insertAdjacentHTML('beforeend', `<b class="ct ${q}" style="left:${rel.toFixed(1)}px"></b>`);
    stat();
  }
  function endRound() {
    running = false; cancelAnimationFrame(raf);
    sfx.good();
    hint.innerHTML = LL(`<b class="okc">${R.name}切好了！</b>均匀的有 ${roundGood} / ${R.n} 片。`, `<b class="okc">All sliced!</b> ${roundGood} of ${R.n} slices are even.`);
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
  const ING = { toast: LL('吐司', 'Toast'), kaya: LL('咖椰酱', 'Kaya'), butter: LL('牛油片', 'Butter'), rice: LL('鸡油饭', 'Rice'), cuke: LL('黄瓜片', 'Cucumber'), chicken: LL('白斩鸡', 'Chicken'), noodle: LL('粗米粉', 'Noodles'), soup: LL('叻沙汤', 'Laksa soup'), tofu: LL('豆卜', 'Tau pok'), fcake: LL('鱼饼片', 'Fish cake'), prawn: LL('鲜虾', 'Prawns'), chili: LL('辣椒酱', 'Chilli') };
  const ORDERS = [
    { name: LL('咖椰吐司', 'Kaya toast'), layers: ['toast', 'kaya', 'butter', 'toast'] },
    { name: LL('海南鸡饭 · 加鸡', 'Chicken rice · extra chicken'), layers: ['rice', 'cuke', 'chicken', 'chicken', 'chili'] },
    { name: LL('叻沙', 'Laksa'), layers: ['noodle', 'soup', 'tofu', 'fcake', 'prawn', 'chili'] },
  ];
  const LIMIT = 30;
  let oi = 0, step = 0, mistakes = 0, late = 0, left = LIMIT, timer = 0, busy = false, wait = 0;
  root.innerHTML = `
    <div class="g-head"><b id="cTitle"></b><span>${LL('单子从下往上看，按顺序装盘', 'Read the order from the bottom up and stack it in order')}</span></div>
    <div class="kitchen">
      <div class="ticket" id="cTicket"></div>
      <div class="plate-col"><div class="timer"><i id="cTime"></i></div><div class="plate" id="cPlate"><div class="stack" id="cStack"></div><div class="dish"></div></div></div>
      <div class="ings">${Object.entries(ING).map(([k, v]) => `<button class="ing-btn" data-k="${k}"><span class="ly ly-${k}"></span>${v}</button>`).join('')}</div>
    </div>
    <p class="g-hint" id="cHint">${LL('点击食材，把它装进盘子里。', 'Tap an ingredient to put it on the plate.')}</p>`;
  const hint = $('#cHint', root), stackEl = $('#cStack', root), ticket = $('#cTicket', root), bar = $('#cTime', root);
  function drawTicket() {
    const o = ORDERS[oi];
    $('#cTitle', root).textContent = LL(`第 ${oi + 1} / 3 单 · ${o.name}`, `Order ${oi + 1} of 3 · ${o.name}`);
    ticket.innerHTML = `<h4>${LL('点单', 'Order')}</h4><ol>${o.layers.map((k, i) => `<li class="${i < step ? 'done' : i === step ? 'now' : ''}"><span>${i + 1}</span>${ING[k]}</li>`).join('')}</ol><small>${LL('1 在最下面', '1 goes at the bottom')}</small>`;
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
      if (left <= 0) { clearInterval(timer); late++; sfx.bad(); hint.textContent = LL('超时啦，客人有点着急。没关系，赶快做下一单！', "Time's up, and the customer is getting impatient. Never mind, on to the next order!"); next(); }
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
        hint.textContent = left > 15 ? LL('又快又准，出餐！客人笑开了花。', 'Fast and right. Order up! The customer is all smiles.') : LL('出餐！味道好极了。', 'Order up! It tastes great.');
        next();
      } else hint.textContent = LL(`很好！下一层：${ING[ORDERS[oi].layers[step]]}。`, `Good! Next: ${ING[ORDERS[oi].layers[step]]}.`);
    } else {
      mistakes++; sfx.bad(); shake($('#cPlate', root));
      hint.textContent = LL(`不对哦，单子上第 ${step + 1} 层是“${ING[want]}”。`, `Not quite. Layer ${step + 1} on the order is “${ING[want]}”.`);
    }
  }));
  startOrder();
  return () => { clearInterval(timer); clearTimeout(wait); };
}

// ===================== 4. Programmer =====================
const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const CMD = { F: LL('前进', 'Forward'), L: LL('左转', 'Turn left'), R: LL('右转', 'Turn right') };
const CMD_BTNS = `<div class="cmds"><button class="cmd" data-c="F">↑ ${CMD.F}</button><button class="cmd" data-c="L">↺ ${CMD.L}</button><button class="cmd" data-c="R">↻ ${CMD.R}</button></div>`;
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
// `at` names the command that went wrong: "command n" by default, or a place inside a loop (see cdLoop)
const crashMsg = (res, n, at = LL(`第 ${n} 条指令`, `Command ${n}`)) => ({ rock: LL(`${at}让机器人撞上了石头！`, `${at} made the robot crash into a rock!`), wall: LL(`${at}让机器人走出了场地。`, `${at} sent the robot off the grid.`), water: LL(`${at}让机器人掉进了池塘！`, `${at} made the robot fall into the pond!`), short: LL('指令都执行完了，机器人还没拿到电池。', "All the commands ran, but the robot still hasn't got the battery.") }[res]);

function cdWrite(root, done) {
  const LEVELS = [
    { start: [0, 4, 1], goal: [3, 1], rocks: [], max: 10, tip: LL('机器人要先往前走，再转个弯。', 'The robot needs to go forward, then turn.') },
    { start: [0, 5, 0], goal: [4, 0], rocks: [[0, 1], [1, 1], [2, 3], [3, 3], [4, 3]], max: 14, tip: LL('路上有石头，想好在哪里转弯。', 'There are rocks in the way. Plan where to turn.') },
  ];
  let li = 0, prog = [], fails = 0, running = false, R = null, wait = 0;
  function render() {
    const L = LEVELS[li];
    root.innerHTML = `
      <div class="g-head"><b>${LL(`第 ${li + 1} / ${LEVELS.length} 关`, `Level ${li + 1} of ${LEVELS.length}`)}</b><span>${L.tip}</span></div>
      <div class="code">${gridHTML(L)}
        <div class="code-side">${CMD_BTNS}
          <div class="prog" id="prog"></div>
          <div class="row"><button class="btn" id="run">${LL('运行程序', 'Run')}</button><button class="btn ghost" id="undo">${LL('撤销', 'Undo')}</button><button class="btn ghost" id="clear">${LL('清空', 'Clear')}</button></div>
          <p class="g-hint" id="cHint">${LL('点击指令把它加进程序（键盘方向键也可以），然后点“运行程序”。', 'Tap commands to add them to your program (arrow keys work too), then tap “Run”.')}</p>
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
    $('#prog', root).innerHTML = prog.length ? prog.map((c, i) => `<span class="${i === active ? 'on' : ''}">${CMD[c]}</span>`).join('') + `<em>${prog.length} / ${max}</em>` : `<em>${LL(`程序是空的（最多 ${max} 条指令）`, `Your program is empty (up to ${max} commands)`)}</em>`;
  }
  function add(c) {
    if (running) return;
    if (prog.length >= LEVELS[li].max) { $('#cHint', root).textContent = LL('指令太多啦，试试更短的路线。', 'Too many commands! Try a shorter route.'); return; }
    prog.push(c); sfx.click(); drawProg();
  }
  function run() {
    if (running || !prog.length) return;
    running = true;
    R.run(prog, i => drawProg(i), (res, i) => {
      if (res === 'goal') {
        $('#cHint', root).innerHTML = LL('<b class="okc">拿到电池啦！</b>程序运行成功。', '<b class="okc">Got the battery!</b> Your program worked.');
        wait = setTimeout(() => { li++; prog = []; running = false; li < LEVELS.length ? render() : done(score(fails)); }, 1200);
        return;
      }
      fails++;
      $('#cHint', root).textContent = crashMsg(res, i + 1) + LL('检查一下指令吧！', ' Check your commands!');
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
      <div class="g-head"><b>${LL(`第 ${li + 1} / ${LEVELS.length} 个 bug`, `Bug ${li + 1} of ${LEVELS.length}`)}</b><span>${LL('这段程序里有 1 条指令写错了', 'One command in this program is wrong')}</span></div>
      <div class="code">${gridHTML(L)}
        <div class="code-side">
          <p class="dbg-note">${LL('点一下指令就能修改它：前进 → 左转 → 右转', 'Tap a command to change it: Forward → Turn left → Turn right')}</p>
          <div class="prog dbg" id="prog"></div>
          <div class="row"><button class="btn" id="run">${LL('运行测试', 'Run test')}</button><button class="btn ghost" id="reset">${LL('还原代码', 'Reset code')}</button></div>
          <p class="g-hint" id="cHint">${LL('先点“运行测试”，看看机器人在哪一步出了问题。', 'First tap “Run test” to see where the robot goes wrong.')}</p>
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
        $('#cHint', root).innerHTML = LL('<b class="okc">测试通过！</b>bug 修好了，机器人顺利拿到电池。', '<b class="okc">Test passed!</b> The bug is fixed, and the robot got the battery.');
        wait = setTimeout(() => { li++; running = false; li < LEVELS.length ? render() : done(score(fails, 0, 2)); }, 1400);
        return;
      }
      if (wasEdited) fails++;
      drawProg(-1, res === 'short' ? -1 : i);
      $('#cHint', root).textContent = res === 'short'
        ? LL('指令都执行完了，机器人还没走到电池那里。看看是哪一步走偏了？', "All the commands ran, but the robot didn't reach the battery. Which step went the wrong way?")
        : LL(`${crashMsg(res, i + 1)}bug 可能就在这条指令，也可能在它前面——往前倒推看看！`, `${crashMsg(res, i + 1)} The bug may be in this command, or in one before it. Work backwards!`);
      peek($('#cHint', root));
      wait = setTimeout(() => { R.place(); running = false; }, 900);
    });
  }
  render();
  return () => { clearTimeout(wait); if (R) R.stop(); };
}

function cdLoop(root, done) {
  const LEVELS = [
    { start: [0, 5, 1], goal: [3, 2], rocks: [[2, 5], [3, 4], [4, 3], [5, 2], [0, 2], [1, 1]], tip: LL('像爬楼梯一样：每一级台阶的动作都一样！', 'Like climbing stairs: every step uses the same moves!') },
    { start: [1, 1, 1], goal: [1, 4], rocks: [[0, 3]], water: [[2, 2], [3, 2], [2, 3], [3, 3]], tip: LL('绕着池塘走：每一条边的动作都一样！', 'Walk round the pond: every side uses the same moves!') },
  ];
  const MAX = 4;
  let li = 0, body = [], times = 2, fails = 0, running = false, R = null, wait = 0;
  function render() {
    const L = LEVELS[li];
    body = []; times = 2;
    root.innerHTML = `
      <div class="g-head"><b>${LL(`第 ${li + 1} / ${LEVELS.length} 关`, `Level ${li + 1} of ${LEVELS.length}`)}</b><span>${L.tip}</span></div>
      <div class="code">${gridHTML(L)}
        <div class="code-side">${CMD_BTNS}
          <div class="loop">
            <div class="loop-head">${LL('重复', 'Repeat')} <span class="cnt">${[2, 3, 4].map(n => `<button class="cn" data-n="${n}">${n}</button>`).join('')}</span> ${LL('次', 'times')}</div>
            <div class="prog loop-body" id="prog"></div>
          </div>
          <p class="expand" id="expand"></p>
          <div class="row"><button class="btn" id="run">${LL('运行程序', 'Run')}</button><button class="btn ghost" id="undo">${LL('撤销', 'Undo')}</button><button class="btn ghost" id="clear">${LL('清空', 'Clear')}</button></div>
          <p class="g-hint" id="cHint">${LL(`循环里最多放 ${MAX} 条指令。找到重复的规律，再选重复几次。`, `Up to ${MAX} commands fit in the loop. Find the pattern that repeats, then choose how many times.`)}</p>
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
    $('#prog', root).innerHTML = body.length ? body.map((c, i) => `<span class="${i === active ? 'on' : ''}">${CMD[c]}</span>`).join('') + `<em>${body.length} / ${MAX}</em>` : `<em>${LL(`把指令放进循环里（最多 ${MAX} 条）`, `Put commands in the loop (up to ${MAX})`)}</em>`;
    root.querySelectorAll('.cn').forEach(b => b.classList.toggle('on', +b.dataset.n === times));
    $('#expand', root).innerHTML = body.length ? LL(`展开后相当于 <b>${body.length * times}</b> 条指令`, `Same as <b>${body.length * times}</b> commands without a loop`) : '';
  }
  function add(c) {
    if (running) return;
    if (body.length >= MAX) { $('#cHint', root).textContent = LL(`循环里最多放 ${MAX} 条指令哦。`, `Only ${MAX} commands fit in the loop.`); return; }
    body.push(c); sfx.click(); drawProg();
  }
  function run() {
    if (running || !body.length) return;
    running = true;
    const seq = Array.from({ length: times }, () => body).flat();
    R.run(seq, i => { drawProg(i % body.length); $('#expand', root).innerHTML = LL(`正在执行：第 <b>${Math.floor(i / body.length) + 1}</b> / ${times} 次循环`, `Running: loop round <b>${Math.floor(i / body.length) + 1}</b> of ${times}`); }, (res, i) => {
      if (res === 'goal') {
        $('#cHint', root).innerHTML = LL(`<b class="okc">成功！</b>循环里只有 ${body.length} 条指令——不用循环的话，要写 ${body.length * times} 条呢。`, `<b class="okc">Success!</b> Only ${body.length} command${body.length === 1 ? '' : 's'} in the loop. Without a loop, you'd need ${body.length * times}!`);
        wait = setTimeout(() => { li++; running = false; li < LEVELS.length ? render() : done(score(fails)); }, 1900);
        return;
      }
      fails++;
      const at = LL(`第 ${Math.floor(i / body.length) + 1} 次循环里的第 ${i % body.length + 1} 条指令`, `Command ${i % body.length + 1} in loop round ${Math.floor(i / body.length) + 1}`);
      $('#cHint', root).textContent = LL(`${crashMsg(res, i + 1, at)}改一改再试试。`, `${crashMsg(res, i + 1, at)} Change it and try again.`);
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
    head: LL('蓄水池采样 · 采集水样', 'Reservoir sampling · Collect a water sample'), sub: LL('按采样规范排出正确的顺序', 'Put the steps in order, following the sampling rules'),
    intro: LL('按顺序点击步骤卡片，从第 1 步开始。', 'Tap the step cards in order, starting with step 1.'),
    outro: LL('采样规范做到了，样品才能真实地反映蓄水池的水质。', 'Follow the rules, and the sample truly shows how clean the reservoir is.'),
    steps: [
      { text: LL('穿好救生衣，戴上手套', 'Put on a life jacket and gloves'), tip: LL('在水边工作安全第一，手套还能防止手上的东西污染样品。', 'Safety first by the water. Gloves also stop dirt on your hands from spoiling the sample.'), clue: LL('第 1 步：上船之前，先保护好自己。', 'Step 1: before getting in the boat, protect yourself.') },
      { text: LL('用池水把采样瓶冲洗 3 遍', 'Rinse the sample bottle 3 times with reservoir water'), tip: LL('这叫“润洗”：把瓶子里原来的杂质冲掉。', 'This is called “pre-rinsing”: it washes out anything left in the bottle.'), clue: LL('第 2 步：正式取水之前，瓶子要先……', 'Step 2: before taking the real sample, the bottle must first be…') },
      { text: LL('把瓶子伸到水面下取水，避开漂浮的落叶', 'Dip the bottle below the surface, away from floating leaves'), tip: LL('避开水面的漂浮物，取到的水更有代表性。', 'Keeping away from floating bits gives a sample that shows the real water.'), clue: LL('第 3 步：开始正式取水。', 'Step 3: now take the real sample.') },
      { text: LL('装满水样，不留气泡，拧紧瓶盖', 'Fill it right up with no bubbles, and screw the cap on tight'), tip: LL('气泡里的空气会改变水里的成分。', "Air in bubbles can change what's in the water."), clue: LL('第 4 步：水取好了，要怎样封好瓶子？', 'Step 4: you have the water. How do you seal the bottle?') },
      { text: LL('贴标签：写上地点、时间和编号', 'Label it with the place, time and number'), tip: LL('没有标签的样品，回到实验室就分不清了！', 'Without labels, nobody can tell the samples apart back at the lab!'), clue: LL('第 5 步：给样品做一张“身份证”。', 'Step 5: give the sample an “ID card”.') },
      { text: LL('放进冷藏箱，尽快送回实验室', 'Put it in a cool box and take it to the lab quickly'), clue: LL('最后一步：把样品安全地带回去。', 'Last step: get the sample back safely.') },
    ],
  });
}

function ecPH(root, done) {
  const PH = ['#e1262b', '#ea4a2b', '#f37a29', '#f8a12a', '#f2c82e', '#c9d33a', '#8cc540', '#3fae4a', '#25a38f', '#2f86c6', '#3d5fb4', '#5b4aa6', '#7a3f9e', '#5a2d7f'];
  const SAMPLES = shuffle([
    { where: LL('麦里芝水库', 'MacRitchie Reservoir'), ph: 7, why: LL('pH 7 是中性，在 6～9 之间，水质达标。', "pH 7 is neutral. It's between 6 and 9, so the water passes.") },
    { where: LL('工业区排水渠', 'Industrial drain'), ph: 4, why: LL('pH 4 太酸了，鱼虾会受到伤害。要找到排污的源头，让工厂整改！', 'pH 4 is too acidic and will hurt fish and prawns. Find where the dirty water comes from and get the factory to fix it!') },
    { where: LL('公园池塘', 'Park pond'), ph: 8, why: LL('pH 8 稍微偏碱，但还在 6～9 之间，达标。', 'pH 8 is slightly alkaline, but still between 6 and 9. It passes.') },
    { where: LL('工厂排水口', 'Factory outlet'), ph: 11, why: LL('pH 11 碱性太强，超过了标准。要追查是谁在排放污水。', 'pH 11 is far too alkaline and fails the standard. Find out who is letting out dirty water.') },
  ]);
  let si = 0, mistakes = 0;
  const timers = [];
  function render() {
    const s = SAMPLES[si];
    root.innerHTML = `
      <div class="g-head"><b>${LL(`第 ${si + 1} / ${SAMPLES.length} 份水样 · ${s.where}`, `Sample ${si + 1} of ${SAMPLES.length} · ${s.where}`)}</b><span>${LL('pH 试纸检测', 'pH paper test')}</span></div>
      <div class="ph">
        <div class="ph-bench"><div class="bottle"><i></i><span>${s.where}</span></div><div class="strip" id="strip"><i id="pad"></i></div></div>
        <div class="ph-main">
          <p class="q" id="pQ">${LL('试纸变成了什么颜色？在比色卡上点出最接近的一格。', 'What colour did the paper turn? Tap the closest square on the colour chart.')}</p>
          <div class="chart" id="chart">${PH.map((c, k) => `<button class="sw" data-v="${k + 1}" style="--c:${c}" disabled><b>${k + 1}</b></button>`).join('')}</div>
          <p class="chart-k"><span>${LL('← 酸性', '← Acidic')}</span><span>${LL('中性 7', 'Neutral 7')}</span><span>${LL('碱性 →', 'Alkaline →')}</span></p>
          <div class="v-opts two hidden" id="pJudge"><button class="choice" data-ok="1"><b>${LL('达标', 'Pass')}</b> <small>${LL('pH 在 6～9 之间', 'pH between 6 and 9')}</small></button><button class="choice" data-ok="0"><b>${LL('超标', 'Fail')}</b> <small>${LL('pH 不在 6～9 之间', 'pH not between 6 and 9')}</small></button></div>
          <p class="g-hint" id="pHint">${LL('把试纸在水样里浸一下……', 'Dipping the paper into the sample…')}</p>
        </div>
      </div>`;
    const strip = $('#strip', root);
    timers.push(setTimeout(() => strip.classList.add('dip'), 100));
    timers.push(setTimeout(() => { $('#pad', root).style.background = PH[s.ph - 1]; }, 900));
    timers.push(setTimeout(() => {
      strip.classList.remove('dip');
      $('#pQ', root).innerHTML = LL(`试纸变成了这个颜色 <i class="pad-chip" style="--c:${PH[s.ph - 1]}"></i> 在比色卡上点出最接近的一格。`, `The paper turned this colour <i class="pad-chip" style="--c:${PH[s.ph - 1]}"></i>. Tap the closest square on the colour chart.`);
      $('#pHint', root).textContent = LL('试纸变色了！拿它和比色卡一格一格地对比。', 'The paper changed colour! Compare it with the chart, one square at a time.');
      root.querySelectorAll('.sw').forEach(b => { b.disabled = false; });
    }, 1700));
    root.querySelectorAll('.sw').forEach(b => b.addEventListener('click', () => {
      const v = +b.dataset.v;
      if (v === s.ph) {
        sfx.good();
        root.querySelectorAll('.sw').forEach(x => { x.disabled = true; });
        b.classList.add('pick');
        $('#pQ', root).innerHTML = LL(`读数：<b class="big-num">pH ${s.ph}</b>。本课的标准是 pH 6～9，这份水样……`, `Reading: <b class="big-num">pH ${s.ph}</b>. Our standard is pH 6–9. This sample…`);
        $('#pJudge', root).classList.remove('hidden');
        $('#pHint', root).textContent = LL('这份水样达标吗？', 'Does this sample pass?');
      } else {
        if (Math.abs(v - s.ph) > 1) mistakes++;
        sfx.bad(); shake(b);
        $('#pHint', root).textContent = Math.abs(v - s.ph) === 1 ? LL('很接近了！再仔细比一比颜色。', 'Very close! Compare the colours again carefully.') : LL('颜色差得有点远，再对比一下试纸。', 'That colour is quite far off. Compare it with the paper again.');
      }
    }));
    root.querySelectorAll('#pJudge .choice').forEach(b => b.addEventListener('click', () => {
      const pass = s.ph >= 6 && s.ph <= 9, ok = (b.dataset.ok === '1') === pass;
      if (ok) sfx.good(); else { mistakes++; sfx.bad(); }
      root.querySelectorAll('#pJudge .choice').forEach(x => { x.disabled = true; if ((x.dataset.ok === '1') === pass) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('#pHint', root).innerHTML = LL(`${ok ? '<b class="okc">判断正确！</b>' : `<b class="noc">应该是“${pass ? '达标' : '超标'}”。</b>`}${s.why} <button class="btn small" id="pNext">${si < SAMPLES.length - 1 ? '下一份水样' : '完成检测'}</button>`, `${ok ? '<b class="okc">Correct!</b>' : `<b class="noc">It should be “${pass ? 'Pass' : 'Fail'}”.</b>`} ${s.why} <button class="btn small" id="pNext">${si < SAMPLES.length - 1 ? 'Next sample' : 'Finish'}</button>`);
      peek($('#pNext', root));
      $('#pNext', root).addEventListener('click', () => { sfx.click(); si++; si < SAMPLES.length ? render() : done(score(mistakes, 0, 2)); });
    }));
  }
  render();
  return () => timers.forEach(clearTimeout);
}

function ecSort(root, done) {
  const TAPS = [
    { id: 'loc', name: LL('本地集水', 'Local catchment'), color: '#2f9e5b' },
    { id: 'imp', name: LL('进口水', 'Imported water'), color: '#8a6cc9' },
    { id: 'new', name: LL('新生水', 'NEWater'), color: '#2f7fd8' },
    { id: 'des', name: LL('淡化海水', 'Desalinated water'), color: '#1d9a9a' },
  ];
  const ITEMS = [
    [LL('下雨时，雨水顺着水沟流进蓄水池', 'When it rains, rainwater flows along drains into reservoirs'), 'loc', LL('这是本地集水：把雨水收集起来，储存在蓄水池里。', 'This is local catchment: rain is collected and stored in reservoirs.')],
    [LL('麦里芝水库里的水', 'The water in MacRitchie Reservoir'), 'loc', LL('麦里芝水库是新加坡最早的蓄水池之一，收集的是本地的雨水。', "MacRitchie is one of Singapore's oldest reservoirs. It collects local rain.")],
    [LL('滨海堤坝把河口围成了淡水湖', 'Marina Barrage turned a river mouth into a freshwater lake'), 'loc', LL('滨海蓄水池建在市中心，收集城市里的雨水。', 'Marina Reservoir is in the city centre and collects rain from the city.')],
    [LL('组屋屋顶的雨水流进排水沟', 'Rain from HDB rooftops flows into drains'), 'loc', LL('屋顶、马路上的雨水，最后都会流进蓄水池，这也是本地集水。', "Rain from rooftops and roads ends up in reservoirs too. That's also local catchment.")],
    [LL('从柔佛河买来的水', 'Water bought from the Johor River'), 'imp', LL('这是进口水：新加坡按照协议，从马来西亚柔佛州买水。', 'This is imported water: under an agreement, Singapore buys water from Johor in Malaysia.')],
    [LL('通过长堤上的大水管送来的水', 'Water that comes through big pipes along the Causeway'), 'imp', LL('进口水通过跨过长堤的水管，送到新加坡。', 'Imported water reaches Singapore through pipes across the Causeway.')],
    [LL('用过的水经过超滤、反渗透和紫外线消毒', 'Used water is cleaned with ultrafiltration, reverse osmosis and UV light'), 'new', LL('这是新生水：把用过的水层层净化，干净到可以再用。', "This is NEWater: used water is cleaned step by step until it's clean enough to use again.")],
    [LL('芯片工厂用的超纯净水', 'Ultra-pure water for chip factories'), 'new', LL('新生水非常纯净，很多芯片工厂都用它。', 'NEWater is so pure that many chip factories use it.')],
    [LL('把用过的水变干净，再用一次', 'Make used water clean and use it again'), 'new', LL('这就是新生水的想法：水可以循环使用。', "That's the idea of NEWater: water can be used again and again.")],
    [LL('把海水里的盐分去掉', 'Take the salt out of seawater'), 'des', LL('这是淡化海水：用特殊的膜把海水里的盐挡住。', 'This is desalinated water: special filters called membranes hold back the salt.')],
    [LL('就算很久不下雨，也能稳定供水', "Steady water, even when it hasn't rained for ages"), 'des', LL('新加坡四面环海，不下雨的时候，淡化海水也能照常供水。', "Singapore is surrounded by sea, so desalinated water keeps flowing even when there's no rain.")],
  ];
  const byTap = id => shuffle(ITEMS.filter(i => i[1] === id));
  const deck = shuffle([...byTap('loc').slice(0, 3), ...byTap('imp').slice(0, 2), ...byTap('new').slice(0, 3), ...byTap('des').slice(0, 2)]);
  let i = 0, right = 0, lock = false, timer = 0;
  root.innerHTML = `
    <div class="g-head"><b id="eCount"></b><span>${LL('数字键 1–4 也可以选水源', 'You can also press keys 1–4')}</span></div>
    <div class="eco taps">
      <div class="item-card" id="eItem"></div>
      <div class="bins">${TAPS.map((b, k) => `<button class="bin" data-id="${b.id}" style="--bc:${b.color}"><span class="lid"></span><span class="can"><small>${k + 1}</small>${b.name}</span></button>`).join('')}</div>
      <p class="g-hint" id="eHint">${LL('参观的同学问：这说的是哪一种水源？', 'A visiting student asks: which water source is this?')}</p>
    </div>`;
  const show = () => { $('#eCount', root).textContent = LL(`第 ${i + 1} / ${deck.length} 个问题 · 答对 ${right} 个`, `Question ${i + 1} of ${deck.length} · ${right} right`); $('#eItem', root).innerHTML = `<span class="tag">${LL('参观者的问题', "Visitor's question")}</span><b>${deck[i][0]}</b>`; $('#eItem', root).classList.remove('fly'); };
  function choose(id) {
    if (lock) return;
    lock = true;
    const it = deck[i], ok = it[1] === id;
    const tapName = TAPS.find(b => b.id === it[1]).name;
    if (ok) { right++; sfx.good(); $('#eItem', root).classList.add('fly'); }
    else { sfx.bad(); shake($('#eItem', root)); }
    $('#eHint', root).innerHTML = LL(`${ok ? '<b class="okc">答对了！</b>' : `<b class="noc">这是“${tapName}”。</b>`}${it[2]}`, `${ok ? '<b class="okc">Right!</b>' : `<b class="noc">This is “${tapName}”.</b>`} ${it[2]}`);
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
    need: [[LL('在学校食堂吃午饭', 'Lunch at the school canteen'), LL('3 新元', '$3'), LL('吃饭是生活必需，属于“需要”。', "Eating is a must, so it's a “need”.")], [LL('上学穿的校服', 'School uniform'), LL('25 新元', '$25'), LL('学校要求穿校服，是必要的开销。', 'Your school says you must wear a uniform, so you have to buy it.')], [LL('作业本和铅笔', 'Exercise books and pencils'), LL('4 新元', '$4'), LL('学习用品是上学必需的。', 'You need school supplies to learn.')], [LL('下雨天用的雨伞', 'An umbrella for rainy days'), LL('8 新元', '$8'), LL('新加坡常下大雨，上学要带伞，这是“需要”。', "It often pours in Singapore, so you need an umbrella for school. That's a “need”.")], [LL('坐巴士上学的车费', 'Bus fare to school'), LL('1 新元', '$1'), LL('每天要去学校，交通费是“需要”。', 'You go to school every day, so bus fare is a “need”.')]],
    want: [[LL('第 6 个毛绒玩具', 'A 6th soft toy'), LL('15 新元', '$15'), LL('已经有 5 个了，再买一个是“想要”。', 'You already have 5. Another one is a “want”.')], [LL('游戏里的新皮肤', 'A new skin in a game'), LL('8 新元', '$8'), LL('有了更开心，但不买也不影响生活。', "It's fun to have, but life is fine without it.")], [LL('一杯珍珠奶茶', 'A cup of bubble tea'), LL('4 新元', '$4'), LL('奶茶好喝，但不是必需品。', "Bubble tea is yummy, but you don't need it.")], [LL('限量版球鞋', 'Limited-edition sneakers'), LL('199 新元', '$199'), LL('普通运动鞋就能满足需要，限量版是“想要”。', 'Normal sports shoes do the job. A limited edition is a “want”.')], [LL('最新款的手机壳', 'The newest phone case'), LL('12 新元', '$12'), LL('旧的还能用，换新款是“想要”。', 'The old one still works, so a new one is a “want”.')]],
  };
  const items = shuffle(Object.entries(LIST).flatMap(([k, l]) => shuffle(l).slice(0, 4).map(x => ({ name: x[0], price: x[1], why: x[2], k }))));
  return judgeDrill(root, done, {
    head: (i, n) => LL(`小狐狸的开销清单 · 第 ${i + 1} / ${n} 项`, `Little Fox's spending list · item ${i + 1} of ${n}`),
    sub: LL('先保证“需要”，再考虑“想要”', 'Needs first, then wants'),
    items,
    opts: [{ id: 'need', name: LL('需要', 'Need'), sub: LL('生活必需', 'Must have'), color: '#2a8c84' }, { id: 'want', name: LL('想要', 'Want'), sub: LL('可以等一等', 'Can wait'), color: '#d39a12' }],
    card: it => `<div class="bill">${face('fox', '#f08a4b', true)}<div><p class="qa-k">${LL('开销', 'Cost')} · ${it.price}</p><b class="food">${it.name}</b></div></div>`,
    answer: it => it.k,
    why: it => it.why,
    prompt: it => LL(`“${it.name}”是需要，还是想要？`, `“${it.name}”: a need or a want?`),
  });
}

function mnScam(root, done) {
  const MSGS = shuffle([
    { from: LL('陌生号码', 'Unknown number'), text: LL('恭喜你抽中一等奖平板电脑！先转 10 新元手续费，马上就能领奖。', 'Congratulations, you won first prize: a tablet! Just send a $10 fee first to claim it.'), scam: true, why: LL('真正的中奖不会让你先交钱。“先交钱”是骗子最常用的套路！', "Real prizes never ask you to pay first. “Pay first” is a scammer's favourite trick!") },
    { from: LL('陌生号码', 'Unknown number'), text: LL('我是你的班主任，班费账户换了，快把钱转到这个新账号，别告诉爸妈。', "I'm your form teacher. The class fund account has changed. Quickly send the money to this new account, and don't tell your parents."), scam: true, why: LL('冒充熟人、要钱、还要求保密——三个危险信号！一定要当面问清楚。', 'Pretending to be someone you know, asking for money, and asking you to keep a secret: three danger signs! Always check face to face.') },
    { from: LL('“游戏客服”', '“Game support”'), text: LL('免费送你限定皮肤！请把账号、密码和手机验证码发给我。', 'A free limited skin for you! Just send me your account name, password and phone verification code.'), scam: true, why: LL('密码和验证码就像家门钥匙，谁要都不能给！', 'Passwords and codes are like your house keys. Never give them to anyone!') },
    { from: LL('“快递公司”', '“Delivery company”'), text: LL('你的包裹寄不出去，请点击链接补交 2 新元运费，并填写银行卡号和密码。', "Your parcel can't be delivered. Click the link to pay $2 more postage, and enter your bank card number and password."), scam: true, why: LL('来路不明的链接不要点，银行卡号和密码绝对不能填。', "Don't click links from strangers, and never type in your bank card number or password.") },
    { from: LL('“政府官员”', '“Government officer”'), text: LL('你的银行户口涉嫌犯罪，马上把钱转到“安全户口”，不然就要被抓。', 'Your bank account is linked to a crime. Move your money to a “safe account” now, or you will be arrested.'), scam: true, why: LL('真正的警察和政府部门，绝不会在电话里叫你转账。越吓唬你，越可能是骗子！', "Real police and government offices never ask you to transfer money over the phone. The scarier it sounds, the more likely it's a scam!") },
    { from: LL('妈妈', 'Mum'), text: LL('放学我在校门口接你，然后一起去巴刹买菜。', "I'll pick you up at the school gate after school, then we'll go to the wet market together."), scam: false, why: LL('家人的日常消息，没有要钱，也没有要密码。', 'A normal message from family. No money, no passwords.') },
    { from: LL('社区图书馆', 'Community library'), text: LL('你借的两本书下周三到期，记得按时归还哦。', 'Your two library books are due next Wednesday. Remember to return them on time!'), scam: false, why: LL('只是提醒你还书，不要钱也不要个人信息。', 'Just a reminder about books. It asks for no money and no personal details.') },
    { from: LL('银行 App 通知', 'Bank app alert'), text: LL('你的储蓄户口收到利息 0.05 新元。', 'Your savings account received $0.05 interest.'), scam: false, why: LL('只是告诉你一件事，不需要你点链接、转账或者提供密码。', "It just tells you something. You don't need to click a link, send money or give a password.") },
  ]);
  return judgeDrill(root, done, {
    head: (i, n) => LL(`风险提示 · 第 ${i + 1} / ${n} 条消息`, `Risk alert · message ${i + 1} of ${n}`),
    sub: LL('不轻信、不透露、不转账', "Don't trust, don't tell, don't transfer"),
    items: MSGS,
    opts: [{ id: 'safe', name: LL('安全', 'Safe'), sub: LL('正常的消息', 'A normal message'), color: '#2f9e5b' }, { id: 'scam', name: LL('诈骗！', 'Scam!'), sub: LL('不理睬，告诉大人', 'Ignore it, tell an adult'), color: '#d9473c' }],
    card: m => `<div class="phone"><p class="ph-from">${m.from}</p><div class="bubble">${m.text}</div></div>`,
    answer: m => (m.scam ? 'scam' : 'safe'),
    why: m => m.why,
    prompt: () => LL('这条消息安全吗？', 'Is this message safe?'),
  });
}

function mnBudget(root, done) {
  const CLIENTS = [
    { who: LL('小狗', 'Puppy'), kind: 'dog', fur: '#f3d3a6', A: 25, W: 4, goal: 60, item: LL('一套画笔', 'a set of paintbrushes'), need: 8, needWhat: LL('坐巴士', 'for the bus'), share: 2, shareWhat: LL('流浪猫救助站', 'the stray cat shelter') },
    { who: LL('小兔', 'Bunny'), kind: 'bunny', fur: '#f9eef3', A: 30, W: 5, goal: 100, item: LL('一个新篮球', 'a new basketball'), need: 6, needWhat: LL('买课间点心', 'for recess snacks'), share: 0, shareWhat: '' },
    { who: LL('小熊', 'Little Bear'), kind: 'bear', fur: '#c9905f', A: 40, W: 6, goal: 180, item: LL('一台天文望远镜', 'a telescope'), need: 8, needWhat: LL('买文具', 'for stationery'), share: 2, shareWhat: LL('社区图书角', 'the community reading corner') },
  ];
  let ci = 0, mistakes = 0, sv = 0, sh = 0, busy = false, timer = 0;
  function render() {
    const c = CLIENTS[ci];
    sv = Math.round(c.A * 0.3); sh = 0; busy = false;
    root.innerHTML = `
      <div class="g-head"><b>${LL(`第 ${ci + 1} / 3 位客户`, `Client ${ci + 1} of 3`)}</b><span>${LL('拖动滑块，分配每周的零花钱', 'Drag the sliders to share out the weekly pocket money')}</span></div>
      <div class="bank">
        <div class="patient">${face(c.kind, c.fur, true)}<div class="say"><b>${c.who}</b>${LL(`我每周有 <b>${c.A} 新元</b>零花钱。想在 <b>${c.W} 周</b>后买${c.item}（<b>${c.goal} 新元</b>）。每周${c.needWhat}要花 <b>${c.need} 新元</b>${c.share ? `，还想每周捐 <b>${c.share} 新元</b>给${c.shareWhat}` : ''}。`, `I get <b>$${c.A}</b> pocket money a week. In <b>${c.W} weeks</b> I want to buy ${c.item} (<b>$${c.goal}</b>). Each week I need <b>$${c.need}</b> ${c.needWhat}${c.share ? `, and I'd like to give <b>$${c.share}</b> a week to ${c.shareWhat}` : ''}.`)}</div></div>
        <div class="plan">
          <label>${LL('储蓄罐（每周）', 'Savings jar (weekly)')}<output id="oS"></output><input type="range" id="rS" min="0" max="${c.A}" step="1" value="${sv}"></label>
          <label>${LL('爱心罐（每周）', 'Giving jar (weekly)')}<output id="oH"></output><input type="range" id="rH" min="0" max="${c.A}" step="1" value="${sh}"></label>
          <div class="jars">
            <div class="jar s"><div class="fill" id="jS"></div><div class="goal-line" style="--g:${Math.round(c.goal / (c.A * c.W) * 100)}%"></div><b id="tS">${LL('0 新元', '$0')}</b><small>${LL('储蓄', 'Save')}</small></div>
            <div class="jar p"><div class="fill" id="jP"></div><b id="tP">${LL('0 新元', '$0')}</b><small>${LL('零用', 'Spend')}</small></div>
            <div class="jar h"><div class="fill" id="jH"></div><b id="tH">${LL('0 新元', '$0')}</b><small>${LL('爱心', 'Give')}</small></div>
          </div>
          <p class="weekly" id="weekly"></p>
          <button class="btn" id="mGo">${LL(`按这个计划模拟 ${c.W} 周`, `Try this plan for ${c.W} weeks`)}</button>
          <p class="g-hint" id="mHint">${LL(`提示：先算一算，${c.W} 周存够 ${c.goal} 新元，每周至少要存多少？`, `Tip: to save $${c.goal} in ${c.W} weeks, how much must you save each week at least?`)}</p>
        </div>
      </div>`;
    const rS = $('#rS', root), rH = $('#rH', root);
    const sync = src => {
      sv = +rS.value; sh = +rH.value;
      if (sv + sh > c.A) { if (src === 'S') sh = c.A - sv; else sv = c.A - sh; rS.value = sv; rH.value = sh; }
      $('#oS', root).textContent = LL(`${sv} 新元`, `$${sv}`); $('#oH', root).textContent = LL(`${sh} 新元`, `$${sh}`);
      $('#weekly', root).innerHTML = LL(`每周：储蓄 <b>${sv}</b> · 零用 <b>${c.A - sv - sh}</b> · 爱心 <b>${sh}</b>（共 ${c.A} 新元）`, `Each week: Save <b>$${sv}</b> · Spend <b>$${c.A - sv - sh}</b> · Give <b>$${sh}</b> (total $${c.A})`);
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
      $('#jS', root).style.height = (sv * w / total * 100) + '%'; $('#tS', root).textContent = LL(`${sv * w} 新元`, `$${sv * w}`);
      $('#jP', root).style.height = (sp * w / total * 100) + '%'; $('#tP', root).textContent = LL(`${sp * w} 新元`, `$${sp * w}`);
      $('#jH', root).style.height = (sh * w / total * 100) + '%'; $('#tH', root).textContent = LL(`${sh * w} 新元`, `$${sh * w}`);
      $('#mHint', root).textContent = LL(`第 ${w} 周……`, `Week ${w}…`);
      sfx.coin();
      if (w < c.W) { timer = setTimeout(tickW, 420); return; }
      const problems = [];
      if (sv * c.W < c.goal) problems.push(LL(`存的钱不够：${c.W} 周只存了 ${sv * c.W} 新元，离 ${c.goal} 新元还差 ${c.goal - sv * c.W} 新元。`, `Not enough savings: in ${c.W} weeks you only save $${sv * c.W}. You need $${c.goal}, so you're $${c.goal - sv * c.W} short.`));
      if (sp < c.need) problems.push(LL(`零用钱不够：每周${c.needWhat}要 ${c.need} 新元，现在只留了 ${sp} 新元。`, `Not enough spending money: you need $${c.need} a week ${c.needWhat}, but only $${sp} is left.`));
      if (sh < c.share) problems.push(LL(`别忘了${c.who}的心愿：每周想给${c.shareWhat}捐 ${c.share} 新元。`, `Don't forget ${c.who}'s wish: to give $${c.share} a week to ${c.shareWhat}.`));
      if (!problems.length) {
        sfx.good();
        $('#mHint', root).innerHTML = LL(`<b class="okc">计划成功！</b>${c.W} 周后存下 ${sv * c.W} 新元，可以买${c.item}啦。`, `<b class="okc">The plan works!</b> After ${c.W} weeks you'll have $${sv * c.W}, enough to buy ${c.item}.`);
        $('#mGo', root).outerHTML = `<button class="btn" id="mNext">${ci < 2 ? LL('下一位客户', 'Next client') : LL('完成规划', 'Finish')}</button>`;
        peek($('#mNext', root));
        $('#mNext', root).addEventListener('click', () => { ci++; ci < CLIENTS.length ? render() : done(score(mistakes)); });
      } else {
        mistakes++; sfx.bad();
        $('#mHint', root).innerHTML = LL(`<b class="noc">计划要调整：</b>${problems.join(' ')}`, `<b class="noc">The plan needs changes:</b> ${problems.join(' ')}`);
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
    <p class="spot-n">${LL(`已找到 <b id="spN">0</b> / ${count} 个问题`, `Found <b id="spN">0</b> of ${count} problems`)}</p>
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
      hint.innerHTML = LL(`<b class="okc">找到了！</b>${bad[k]}${all ? `<br><b class="okc">${count} 个问题全部找到！</b>${outro}` : ''}`, `<b class="okc">Found it!</b> ${bad[k]}${all ? `<br><b class="okc">All ${count} problems found!</b> ${outro}` : ''}`);
      peek(hint);
      if (all) timer = setTimeout(() => done(score(mistakes, 0, 2)), readTime(bad[k] + outro));
    } else {
      mistakes++; sfx.bad(); shake(hint);
      hint.textContent = LL(`${fine[k]}再找找别的地方。`, `${fine[k]} Look somewhere else.`);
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
  const svg = `<svg viewBox="0 0 480 300" role="img" aria-label="${LL('一间还没整理好的客房', "A hotel room that isn't tidy yet")}">
    <rect width="480" height="214" fill="#efe5d3"/><rect y="214" width="480" height="86" fill="#aebdcc"/><path d="M0 214h480" stroke="#d6c9b1" stroke-width="5"/>
    ${hs('clock', LL('墙上的钟', 'Wall clock'), '<circle cx="46" cy="58" r="20" fill="#fff" stroke="#6b5a48" stroke-width="4"/><path d="M46 58V44M46 58l9 6" stroke="#3b2f3f" stroke-width="3" stroke-linecap="round"/>')}
    ${hs('art', LL('墙上的画', 'Picture on the wall'), '<rect x="122" y="30" width="96" height="60" fill="#fff7e6" stroke="#b08a4a" stroke-width="5"/><path d="M128 84l24-26 16 16 12-10 32 20z" fill="#7cb54a"/><circle cx="196" cy="48" r="7" fill="#f2c53d"/>')}
    ${hs('curtain', LL('窗户和窗帘', 'Window and curtains'), '<rect x="300" y="36" width="120" height="102" fill="#bfe6f5" stroke="#fff" stroke-width="6"/><path d="M360 36v102M300 86h120" stroke="#fff" stroke-width="4"/><path d="M286 28h150" stroke="#8a6a4a" stroke-width="5" stroke-linecap="round"/><path d="M290 30h26v118h-26z" fill="#d96a6a"/><path d="M398 64l34-34v118h-30z" fill="#d96a6a"/><path d="M398 64l34-34" stroke="#b84f4f" stroke-width="2"/>')}
    ${hs('bed', LL('床', 'Bed'), '<rect x="66" y="110" width="200" height="56" rx="12" fill="#8a6a4a"/><rect x="58" y="150" width="216" height="58" rx="6" fill="#fdfbf6"/><rect x="62" y="206" width="10" height="12" fill="#6b5a48"/><rect x="260" y="206" width="10" height="12" fill="#6b5a48"/><rect x="88" y="132" width="62" height="26" rx="10" fill="#fff" stroke="#cfd6de" stroke-width="2" transform="rotate(-20 119 145)"/><path d="M58 172l18-10 16 12 20-14 18 12 22-12 16 14 22-10 18 12 22-12 18 10v34H58z" fill="#6f8fc9"/><path d="M84 182l20 8M140 178l14 12M196 184l18 6M230 176l10 14" stroke="#53709f" stroke-width="3" stroke-linecap="round"/>')}
    ${hs('table', LL('床头柜', 'Bedside table'), '<rect x="280" y="152" width="78" height="62" rx="4" fill="#9a7a56"/><path d="M284 178h70" stroke="#7d6043" stroke-width="2"/><rect x="318" y="128" width="16" height="24" rx="3" fill="#fff" stroke="#9aa6b2" stroke-width="2"/><path d="M320 142h12" stroke="#a8743c" stroke-width="4"/><path d="M336 152q4-16 14-14q4 6-4 8q8 0 6 6z" fill="#f2d24a" stroke="#c9a62c" stroke-width="1.5"/><path d="M340 140q-6 4-6 12" stroke="#c9a62c" stroke-width="2" fill="none"/>')}
    ${hs('lamp', LL('台灯', 'Lamp'), '<path d="M284 118h32l-7-24h-18z" fill="#f7e3a3" stroke="#d9b24a" stroke-width="2"/><path d="M300 118v30" stroke="#8a7558" stroke-width="4"/><rect x="290" y="146" width="20" height="6" rx="3" fill="#8a7558"/>')}
    ${hs('chair', LL('椅子', 'Chair'), '<rect x="374" y="156" width="38" height="40" rx="6" fill="#5b8c7a"/><rect x="370" y="192" width="46" height="12" rx="4" fill="#4c7a69"/><path d="M376 204v16M410 204v16" stroke="#3f5f53" stroke-width="5"/>')}
    ${hs('bin', LL('垃圾桶', 'Bin'), '<path d="M428 210h40l-5 46h-30z" fill="#8f9aa4"/><circle cx="436" cy="206" r="8" fill="#fff" stroke="#c4ccd3"/><circle cx="452" cy="200" r="9" fill="#f5f1e6" stroke="#c4ccd3"/><circle cx="462" cy="208" r="7" fill="#fff" stroke="#c4ccd3"/><path d="M442 194l8 4" stroke="#e0a35a" stroke-width="5" stroke-linecap="round"/>')}
    ${hs('towel', LL('地上的毛巾', 'Towel on the floor'), '<path d="M316 262q14-18 34-8q16-10 30 6q-8 14-30 10q-20 8-34-8z" fill="#fff" stroke="#c9d3dc" stroke-width="2"/><path d="M330 258q14 6 30-2M344 268q10-4 24 0" stroke="#7fa7d8" stroke-width="3" fill="none"/>')}
    ${hs('slippers', LL('拖鞋', 'Slippers'), '<ellipse cx="128" cy="248" rx="11" ry="20" fill="#fff" stroke="#c9d3dc" stroke-width="2"/><ellipse cx="156" cy="248" rx="11" ry="20" fill="#fff" stroke="#c9d3dc" stroke-width="2"/><path d="M118 240h20M146 240h20" stroke="#e9a3b8" stroke-width="5"/>')}
  </svg>`;
  return spotDrill(root, done, {
    head: LL('客房检查 · 1806 房', 'Room inspection · Room 1806'), sub: LL('点一点房间里不对劲的地方', 'Tap the things that are wrong in the room'), count: 5, svg,
    intro: LL('客人下午就要入住了。仔细看看：哪里还没整理好？', 'A guest is checking in this afternoon. Look carefully: what still needs tidying?'),
    outro: LL('整理好以后，这间房就可以迎接客人了。', "Once it's tidy, the room is ready for the guest."),
    bad: {
      bed: LL('床单皱巴巴，枕头也歪了：换上干净的床单，把床铺平、枕头摆正。', 'The sheets are crumpled and the pillow is crooked. Put on clean sheets, smooth the bed and straighten the pillow.'),
      table: LL('床头柜上留着用过的杯子和香蕉皮：收走垃圾，换上干净的杯子。', 'A used cup and a banana peel are on the bedside table. Clear the rubbish and put out a clean cup.'),
      towel: LL('用过的毛巾扔在地上：收进布草车，再在浴室挂上新毛巾。', 'A used towel is on the floor. Put it in the linen cart and hang a fresh one in the bathroom.'),
      bin: LL('垃圾桶满了：倒干净，套上新的垃圾袋。', 'The bin is full. Empty it and put in a new bin bag.'),
      curtain: LL('右边窗帘的挂钩掉了，窗帘歪着：挂好挂钩，把窗帘拉整齐。', "The right curtain's hooks have come off, so it hangs crooked. Put the hooks back and straighten the curtains."),
    },
    fine: { clock: LL('墙上的钟走得准，没问题。', 'The clock shows the right time. No problem.'), art: LL('墙上的画挂得正正的，没问题。', 'The picture hangs straight. No problem.'), lamp: LL('台灯好好的，没问题。', 'The lamp is fine. No problem.'), chair: LL('椅子摆得好好的，没问题。', 'The chair is in its place. No problem.'), slippers: LL('拖鞋已经整整齐齐地摆在床边了。', 'The slippers are neatly set out by the bed.') },
  });
}

function htDesk(root, done) {
  const GUESTS = shuffle([
    { who: LL('小熊一家', 'The Bear family'), n: 3, need: LL('爸爸、妈妈、小熊，还有 1 岁的宝宝', 'Dad, Mum, Little Bear and a 1-year-old baby'), ask: LL('宝宝晚上要睡婴儿床。', 'The baby needs a cot at night.'), room: 'family', why: LL('一家四口还要加一张婴儿床：家庭房最宽敞。', 'A family of four plus a cot: the family room has the most space.') },
    { who: LL('狗奶奶', 'Grandma Dog'), n: 2, need: LL('坐轮椅来新加坡看孙子', 'Uses a wheelchair; visiting her grandson in Singapore'), ask: LL('进出房门、用浴室都要方便一点。', 'Needs to get through the door and use the bathroom easily.'), room: 'access', why: LL('无障碍房的门更宽，浴室有扶手，坐轮椅也能自己进出。', 'The accessible room has wider doors and grab bars in the bathroom, so she can get around in her wheelchair on her own.') },
    { who: LL('兔子姐妹', 'The Rabbit sisters'), n: 2, need: LL('两位来参加数学比赛的同学', 'Two students here for a maths contest'), ask: LL('想各睡各的床，早点休息。', 'Want a bed each and an early night.'), room: 'twin', why: LL('两个人各睡一张床：双床房刚刚好。', 'Two people, one bed each: a twin room is just right.') },
    { who: LL('猫先生', 'Mr Cat'), n: 1, need: LL('坐了一整夜飞机，明天一早还要开会', 'Flew all night and has a meeting early tomorrow'), ask: LL('想安安静静地睡一觉，最好还能看到海。', 'Wants a quiet sleep, and a sea view would be nice.'), room: 'quiet', why: LL('高层、远离电梯，又安静又能看海。', 'High up and far from the lifts: quiet, with a sea view.') },
    { who: LL('狐叔叔', 'Uncle Fox'), n: 4, need: LL('打篮球扭伤了脚，拄着拐杖', 'Hurt his foot playing basketball and uses crutches'), ask: LL('洗澡的时候很怕滑倒。', "He's scared of slipping in the shower."), room: 'access', why: LL('无障碍房的浴室有扶手、地面防滑，受伤的客人用起来更安全。', "The accessible room's bathroom has grab bars and a non-slip floor, so it's safer for an injured guest.") },
  ]);
  return judgeDrill(root, done, {
    head: (i, n) => LL(`前台 · 第 ${i + 1} / ${n} 位客人`, `Front desk · guest ${i + 1} of ${n}`),
    sub: LL('核对预订，安排最合适的房间', 'Check the booking and pick the best room'),
    items: GUESTS,
    opts: [
      { id: 'family', name: LL('家庭房', 'Family room'), sub: LL('两张大床 · 可加婴儿床', '2 big beds · cot OK'), color: '#e9a21f' },
      { id: 'access', name: LL('无障碍房', 'Accessible room'), sub: LL('门很宽 · 浴室有扶手', 'Wide doors · grab bars'), color: '#2f9e5b' },
      { id: 'twin', name: LL('双床房', 'Twin room'), sub: LL('两张单人床', '2 single beds'), color: '#4d8ff0' },
      { id: 'quiet', name: LL('高层海景房', 'Sea-view room'), sub: LL('一张大床 · 远离电梯', '1 big bed · high up · far from lifts'), color: '#7a5cf0' },
    ],
    card: g => `<div class="qa"><p class="qa-k">${LL(`预订 · 住 ${g.n} 晚`, `Booking · ${g.n} night${g.n === 1 ? '' : 's'}`)}</p><h4>${g.who}</h4><dl><dt>${LL('客人', 'Guests')}</dt><dd>${g.need}</dd><dt>${LL('需要', 'Needs')}</dt><dd class="v">${g.ask}</dd></dl></div>`,
    answer: g => g.room,
    why: g => g.why,
    prompt: () => LL('哪一间房最合适？', 'Which room fits best?'),
  });
}

function htService(root, done) {
  const CASES = [
    {
      who: LL('熊先生', 'Mr Bear'), kind: 'bear', fur: '#c9905f', say: LL('我房间的空调一点都不冷，热得睡不着！', "The air-con in my room isn't cold at all. It's too hot to sleep!"),
      first: [[LL('“非常抱歉！请您慢慢说，您住几号房？”', "“I'm so sorry! Please tell me what happened. What's your room number?”"), 1], [LL('“空调又不是我弄坏的。”', "“I didn't break the air-con.”"), 0, LL('推卸责任只会让客人更生气。先道歉，听清楚情况。', 'Blaming others only makes the guest angrier. Say sorry first, then listen.')], [LL('“热的话，您开窗吧。”', "“If it's hot, just open the window.”"), 0, LL('这没有真正解决问题。先认真听，再想办法。', "That doesn't really fix anything. Listen carefully first, then find a way.")]],
      heard: LL('熊先生住 1806 房：空调吹出来的是热风。', 'Mr Bear is in Room 1806. The air-con is blowing hot air.'),
      fix: [[LL('马上请工程部去修，先送一台风扇过去，修好后打电话回访', 'Call Engineering to fix it now, send a fan first, and phone him afterwards to check'), 1], [LL('请客人明天再说', 'Ask him to come back tomorrow'), 0, LL('客人今晚就要睡觉，问题要尽快解决。', 'He needs to sleep tonight. Fix it as soon as possible.')], [LL('让客人自己去找工程部', 'Tell him to find Engineering himself'), 0, LL('客人的麻烦由我们来跑腿，不能让客人自己去找。', 'We do the running around for guests. Never send them off to sort it out alone.')]],
      thanks: LL('风扇先送来了，空调也修好了，还打电话问我睡得好不好。谢谢！', 'A fan came first, then the air-con was fixed, and they even called to ask if I slept well. Thank you!'),
    },
    {
      who: LL('兔小姐', 'Miss Rabbit'), kind: 'bunny', fur: '#f9eef3', say: LL('我把护照忘在出租车上了，明天就要坐飞机……', 'I left my passport in a taxi, and I fly tomorrow…'),
      first: [[LL('“别着急，我们一起想办法。您是怎么叫的车？”', "“Don't worry, we'll sort it out together. How did you book the taxi?”"), 1], [LL('“这是您自己的事。”', "“That's your own problem.”"), 0, LL('客人遇到困难，正是最需要帮忙的时候。', "When a guest is in trouble, that's when they need help most.")], [LL('“护照丢了，您就回不了家了！”', "“Without your passport, you can't go home!”"), 0, LL('吓唬客人只会让她更慌。先安慰，再帮忙。', 'Scaring her only makes her panic more. Calm her first, then help.')]],
      heard: LL('兔小姐是用手机叫的车，手机里有这次乘车的记录。', 'Miss Rabbit booked the taxi on her phone, and the phone has a record of the ride.'),
      fix: [[LL('根据乘车记录联系出租车公司，请司机把护照送回来', 'Use the ride record to contact the taxi company and ask the driver to bring the passport back'), 1], [LL('请她明天去机场碰碰运气', 'Tell her to try her luck at the airport tomorrow'), 0, LL('没有护照上不了飞机，今天就要想办法。', "She can't fly without a passport. Solve it today.")], [LL('在大堂大声问陌生人有没有看见', "Shout across the lobby asking strangers if they've seen it"), 0, LL('客人的事情和资料要保密，不能随便告诉别人。', "A guest's business and details are private. Don't tell everyone.")]],
      thanks: LL('司机把护照送回来了！你们真是太贴心了。', 'The driver brought my passport back! You are all so kind.'),
    },
    {
      who: LL('小猫', 'Kitty'), kind: 'cat', fur: '#f6b26b', say: LL('呜呜……我和爸爸妈妈走散了，找不到他们……', "Boo hoo… I got lost from my mum and dad, and I can't find them…"),
      first: [[LL('蹲下来，微笑着说：“别怕，我陪着你。你叫什么名字？”', "Crouch down and smile: “Don't be scared, I'm here with you. What's your name?”"), 1], [LL('“大堂很大，你自己去找吧。”', '“The lobby is big. Go and look for them yourself.”'), 0, LL('小朋友一个人乱走很危险，要有大人陪着。', 'A child wandering alone is in danger. An adult must stay with them.')], [LL('大声叫他别哭了', 'Tell him loudly to stop crying'), 0, LL('小朋友已经很害怕了，要先让他安心。', "He's already very scared. Help him feel safe first.")]],
      heard: LL('小猫叫咪咪，爸爸穿着蓝色的衣服，刚才在礼品店附近。', "Kitty's name is Mimi. Dad is wearing blue and was near the gift shop just now."),
      fix: [[LL('陪着咪咪在前台等，请同事和保安帮忙找，核对清楚身份再交给爸爸妈妈', 'Wait with Mimi at the front desk, ask colleagues and security to help look, and check ID before handing Mimi to Mum and Dad'), 1], [LL('让咪咪跟一位说“我认识这孩子”的陌生人走', 'Let Mimi go with a stranger who says “I know this child”'), 0, LL('小朋友一定要交给确认过身份的家长，不能随便交给别人。', 'A child must only go to parents whose ID has been checked, never to just anyone.')], [LL('让咪咪一个人去停车场找找', 'Send Mimi to look in the car park alone'), 0, LL('停车场有车来车往，小朋友一个人去很危险。', "Cars come and go in the car park. It's dangerous for a child alone.")]],
      thanks: LL('找到爸爸妈妈啦！谢谢哥哥姐姐！', 'I found Mum and Dad! Thank you so much!'),
    },
  ];
  let ci = 0, mistakes = 0;
  function render(stage) {
    const c = CASES[ci], opts = stage === 'first' ? c.first : c.fix;
    root.innerHTML = `
      <div class="g-head"><b>${LL(`第 ${ci + 1} / ${CASES.length} 位客人`, `Guest ${ci + 1} of ${CASES.length}`)}</b><span>${stage === 'first' ? LL('先安抚客人，听清楚发生了什么', 'Calm the guest and find out what happened') : LL('找对的人，把问题解决好', 'Get the right people and solve the problem')}</span></div>
      <div class="clinic">
        <div class="patient">${face(c.kind, c.fur, false)}<div class="say"><b>${c.who}</b>${c.say}</div></div>
        <div class="choices">
          ${stage === 'fix' ? `<p class="found">${c.heard}</p>` : ''}
          <p class="q">${stage === 'first' ? LL('你先说什么？', 'What do you say first?') : LL('接下来怎么做？', 'What do you do next?')}</p>
          ${shuffle(opts.map((o, i) => [o, i])).map(([o, i]) => `<button class="choice" data-i="${i}">${o[0]}</button>`).join('')}
          <p class="g-hint" id="hsHint">${stage === 'first' ? LL(`${c.who}看起来很着急。`, `${c.who} looks very worried.`) : LL('想一想：怎样做最安全、最快？', "Think: what's the safest, quickest way?")}</p>
        </div>
      </div>`;
    root.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
      const o = opts[+b.dataset.i];
      if (o[1]) {
        sfx.good();
        if (stage === 'first') return render('fix');
        root.querySelector('.patient').innerHTML = `${face(c.kind, c.fur, true)}<div class="say"><b>${c.who}</b>${c.thanks}</div>`;
        root.querySelector('.choices').innerHTML = `<p class="found ok">${LL('问题解决了！', 'Problem solved!')}</p><button class="btn" id="hsNext">${ci < CASES.length - 1 ? LL('下一位客人', 'Next guest') : LL('完成今天的服务', "Finish today's shift")}</button>`;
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
  res: '', unit: '人', qty: n => `${n} ${n === 1 ? 'person' : 'people'}`, // i18n-ok: unit and res only build the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('今天的退房日', "Today's check-outs"), sub: LL('12 位员工，按工作量分配人手', '12 staff: share them out by workload'), total: 12, step: 1, max: 12,
      tip: LL('先算出每个部门要几个人，再用 + − 按钮分配。', 'First work out how many people each department needs, then use the + and − buttons.'),
      rows: [{ name: LL('客房部', 'Housekeeping'), need: LL('48 间房退房，每人一天打扫 12 间', '48 rooms checking out; each person cleans 12 a day'), want: 4 }, { name: LL('前台', 'Front desk'), need: LL('早班、晚班各 2 人', '2 people each on the morning and evening shifts'), want: 4 }, { name: LL('礼宾部', 'Concierge'), need: LL('旅行团到店，要 3 人帮忙搬行李', 'A tour group is arriving: 3 people to help with bags'), want: 3 }, { name: LL('工程部', 'Engineering'), need: LL('修 1 台空调，要 1 人', 'Fix 1 air-con: 1 person'), want: 1 }],
      done: LL('48 ÷ 12 = 4，2 × 2 = 4，再加 3 和 1，正好 12 人。', '48 ÷ 12 = 4, 2 × 2 = 4, plus 3 and 1: exactly 12 people.') },
    { title: LL('国庆周末满房', 'National Day weekend: full house'), sub: LL('客人特别多，18 位员工全部上岗', 'Lots of guests: all 18 staff are working'), total: 18, step: 1, max: 18,
      tip: LL('礼宾部是“至少 2 人”：先排好其他部门，剩下的人都去礼宾部。', 'Concierge needs “at least 2”. Plan the other departments first, then everyone left goes to Concierge.'),
      left: LL('剩下的人可以去礼宾部帮忙。', 'The people left over can help at Concierge.'),
      rows: [{ name: LL('客房部', 'Housekeeping'), need: LL('60 间房退房，每人打扫 12 间', '60 rooms checking out; each person cleans 12'), want: 5 }, { name: LL('前台', 'Front desk'), need: LL('早、中、晚三班，每班 2 人', '3 shifts (morning, afternoon, night), 2 people each'), want: 6 }, { name: LL('餐厅', 'Restaurant'), need: LL('早餐有 120 位客人，每位服务员照顾 30 位', '120 guests at breakfast; each waiter serves 30'), want: 4 }, { name: LL('礼宾部', 'Concierge'), need: LL('至少 2 人', 'At least 2 people'), min: 2 }] },
  ],
  outro: LL('人手排得合理，客人不用排长队，同事们也不会累坏——这是值班经理每天开工前的功课。', "With a good plan, guests don't queue for long and colleagues don't get worn out. That's the duty manager's homework before every shift."),
});

// ===================== 8. Curator =====================
function cuHandle(root, done) {
  return orderDrill(root, done, {
    head: LL('搬运作品 · 一幅借来的画', 'Moving artworks · A borrowed painting'), sub: LL('按规范的顺序排出正确的步骤', 'Put the steps in the proper order'),
    intro: LL('按顺序点击步骤卡片，从第 1 步开始。', 'Tap the step cards in order, starting with step 1.'),
    outro: LL('作品安安全全地进了库房，登记本上也写得清清楚楚。', 'The artwork is safe in the store, and the logbook says exactly where it is.'),
    steps: [
      { text: LL('洗手，戴上干净的手套', 'Wash your hands and put on clean gloves'), tip: LL('手上的油和汗会在作品上留下印子。', 'Oil and sweat from hands leave marks on art.'), clue: LL('第 1 步：碰作品之前，先把手准备好。', 'Step 1: before touching the art, get your hands ready.') },
      { text: LL('检查作品的状况，拍照记录', 'Check its condition and take photos'), tip: LL('先记下作品原来的样子，以后出了问题才说得清。', 'Record how it looks now, so any later problem is easy to explain.'), clue: LL('第 2 步：动它之前，先看清楚它现在的样子。', 'Step 2: before moving it, look closely at how it is now.') },
      { text: LL('用无酸纸和泡泡膜把作品包好', 'Wrap it in acid-free paper and bubble wrap'), tip: LL('无酸纸不会伤画，泡泡膜能防碰撞。', "Acid-free paper won't harm the painting, and bubble wrap protects it from bumps."), clue: LL('第 3 步：搬之前，先给作品穿上“保护衣”。', 'Step 3: before moving it, give the artwork a “coat” to protect it.') },
      { text: LL('放进专用木箱，贴上作品编号', "Put it in a special wooden crate and label it with the artwork's number"), tip: LL('有了编号，每件作品都不会搞混。', 'With numbers, artworks never get mixed up.'), clue: LL('第 4 步：包好以后，把它放进哪里？', 'Step 4: once it is wrapped, where does it go?') },
      { text: LL('清空搬运路线，两个人一起抬', 'Clear the route and carry it with two people'), tip: LL('大件作品一定要两个人一起搬，路上也不能有障碍。', 'Big artworks always need two people to carry them, and nothing in the way.'), clue: LL('第 5 步：现在可以出发了——怎样搬？', 'Step 5: time to go. How do you carry it?') },
      { text: LL('登记作品放在了哪里', 'Write down where the artwork is kept'), clue: LL('最后一步：作品到了库房，还要写下什么？', 'Last step: the art is in the store. What do you still need to write down?') },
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
    { t: LL('驳船回家', 'Bumboats Coming Home'), art: 'boat', w: 70, h: 40, x: 100, y: 150 },
    { t: LL('胡姬花', 'Orchids'), art: 'orchid', w: 50, h: 80, x: 215, y: 30 },
    { t: LL('店屋一排排', 'Rows of Shophouses'), art: 'shops', w: 90, h: 60, x: 330, y: 140 },
  ];
  let i = 0, mistakes = 0, lock = false, timer = 0;
  const ticks = Array.from({ length: TOP / 10 + 1 }, (_, k) => { const cm = k * 10, y = FLOOR - cm; return `<path d="M30 ${y}h${cm % 50 ? 6 : 12}" stroke="#6b5a48" stroke-width="${cm % 50 ? 1 : 2}"/>${cm % 50 || !cm ? '' : `<text x="26" y="${y + 4}" text-anchor="end">${cm}</text>`}`; }).join('');
  root.innerHTML = `
    <div class="g-head"><b id="hgHead"></b><span>${LL('给小朋友看的展览：画的中心对准离地 120 厘米', "A show for children: hang each painting's centre 120 cm above the floor")}</span></div>
    <div class="hang">
      <svg viewBox="0 0 420 300" role="img" aria-label="${LL('展厅的墙', 'Gallery wall')}">
        <rect x="30" y="${FLOOR - TOP}" width="390" height="${TOP}" fill="#f7f2ea"/><rect x="30" y="${FLOOR}" width="390" height="20" fill="#b89a74"/>
        <path d="M30 ${FLOOR - TOP}V${FLOOR}" stroke="#6b5a48" stroke-width="2"/>${ticks}
        <path d="M34 ${FLOOR - TARGET}H420" stroke="#e0603a" stroke-width="2" stroke-dasharray="7 5"/>
        <text x="417" y="${FLOOR - TARGET - 5}" text-anchor="end" class="hg-eye">${LL('视线', 'Eye level')}</text>
        <g id="hgArt"></g>
      </svg>
      <div class="hang-side">
        <p class="hg-key"><i></i>${LL('橙色虚线：小朋友的视线，离地 120 厘米', "Orange dotted line: children's eye level, 120 cm above the floor")}</p>
        <p class="hg-read" id="hgRead"></p>
        <div class="row"><button class="btn ghost" id="hgUp">${LL('↑ 升高 10 厘米', '↑ Up 10 cm')}</button><button class="btn ghost" id="hgDown">${LL('↓ 降低 10 厘米', '↓ Down 10 cm')}</button></div>
        <button class="btn" id="hgOk">${LL('挂好了', 'Hang it')}</button>
        <p class="g-hint" id="hgHint">${LL('画的中心在它一半高的地方。先算一算：下边要离地多高？', "A painting's centre is halfway up it. Work it out first: how high above the floor should the bottom edge be?")}</p>
      </div>
    </div>`;
  const hint = $('#hgHint', root);
  function draw() {
    $('#hgHead', root).textContent = LL(`布展 · 第 ${Math.min(i + 1, ART.length)} / ${ART.length} 幅画`, `Hanging · painting ${Math.min(i + 1, ART.length)} of ${ART.length}`);
    $('#hgArt', root).innerHTML = ART.map((a, k) => {
      if (k > i) return '';
      const top = FLOOR - a.y - a.h, x0 = a.x - a.w / 2, hung = k < i;
      return `${hung ? `<path d="M${a.x - 6} ${FLOOR - TOP}L${x0 - 10} ${top - 4}H${x0 + a.w + 10}L${a.x + 6} ${FLOOR - TOP}z" fill="#fff3c4" opacity=".7"/>` : ''}
        <g transform="translate(${x0} ${top})" class="${hung ? '' : 'hg-now'}">${ARTS[a.art](a.w, a.h)}<rect width="${a.w}" height="${a.h}" fill="none" stroke="#7a5a3c" stroke-width="4"/>${hung ? '' : `<rect x="-6" y="-6" width="${a.w + 12}" height="${a.h + 12}" fill="none" stroke="var(--jc)" stroke-width="2" stroke-dasharray="5 4"/>`}</g>
        ${hung ? `<rect x="${x0 + a.w + 5}" y="${FLOOR - 112}" width="22" height="13" rx="2" fill="#fff" stroke="#c9bfae"/><path d="M${x0 + a.w + 8} ${FLOOR - 107}h15M${x0 + a.w + 8} ${FLOOR - 103}h10" stroke="#a89b86" stroke-width="1.5"/>` : ''}`;
    }).join('');
    const a = ART[i];
    if (a) $('#hgRead', root).innerHTML = LL(`《${a.t}》高 <b>${a.h}</b> 厘米<br>下边离地 <b>${a.y}</b> 厘米`, `“${a.t}” is <b>${a.h}</b> cm tall<br>Bottom edge: <b>${a.y}</b> cm up`);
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
      const last = i === ART.length - 1, msg = last ? LL('三幅画都挂好了，中心排成一条线，小朋友一抬头就能看到！', 'All three paintings are up, with their centres in a line. Children can see them just by looking up!') : LL(`下边 ${a.y} 厘米 + 一半高 ${a.h / 2} 厘米 = 120 厘米，正好！再贴上说明牌。`, `Bottom edge ${a.y} cm + half the height ${a.h / 2} cm = 120 cm. Spot on! Now add the label.`);
      i++; draw();
      hint.innerHTML = LL(`<b class="okc">挂好了！</b>${msg}`, `<b class="okc">Up it goes!</b> ${msg}`); peek(hint);
      timer = setTimeout(() => { lock = false; if (last) done(score(mistakes, 0, 2)); else hint.textContent = LL('下一幅画大小不一样，要重新算一算。', 'The next painting is a different size. Work it out again.'); }, readTime(msg));
    } else {
      mistakes++; sfx.bad(); shake($('#hgOk', root));
      hint.textContent = LL(`现在画的中心离地 ${c} 厘米，比 120 厘米${c > TARGET ? '高' : '低'}了 ${Math.abs(c - TARGET)} 厘米。中心 = 下边高度 + 画高的一半（${a.h} ÷ 2 = ${a.h / 2}）。`, `The centre is now ${c} cm up: ${Math.abs(c - TARGET)} cm too ${c > TARGET ? 'high' : 'low'}. Centre = bottom edge + half the height (${a.h} ÷ 2 = ${a.h / 2}).`);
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
    { t: LL('驳船回家', 'Bumboats Coming Home'), kind: LL('水彩画', 'Watercolour'), by: LL('陈小河', 'Tan Xiao He'), d: LL('夕阳下，新加坡河上的驳船慢慢靠岸。', 'At sunset, bumboats on the Singapore River slowly come in to the shore.'), a: 'sea', why: LL('画的是新加坡河，放进「河与海」。', 'It shows the Singapore River, so it goes in “River and Sea”.') },
    { t: LL('巴刹的早晨', 'Morning at the Market'), kind: LL('油画', 'Oil painting'), by: LL('林安娣', 'Auntie Lim'), d: LL('菜市场里，摊主和街坊一边挑菜一边聊天。', 'At the wet market, stallholders and neighbours chat while choosing vegetables.'), a: 'home', why: LL('巴刹是街坊每天见面的地方，放进「街坊生活」。', 'The wet market (pasar) is where neighbours meet every day, so it goes in “Neighbourhood Life”.') },
    { t: LL('楼下的棋局', 'Chess Downstairs'), kind: LL('摄影', 'Photograph'), by: LL('阿明', 'Ah Ming'), d: LL('组屋楼下，几位爷爷围着石桌下象棋。', 'Under an HDB block, some grandpas play Chinese chess round a stone table.'), a: 'home', why: LL('组屋楼下的邻里时光，正是「街坊生活」。', 'Time with neighbours under the HDB block is exactly “Neighbourhood Life”.') },
    { t: LL('潮来潮去', 'Tides In, Tides Out'), kind: LL('陶艺', 'Ceramics'), by: LL('西蒂', 'Siti'), d: LL('一组像海浪一样高低起伏的蓝色陶碗。', 'A set of blue clay bowls that rise and fall like waves.'), a: 'sea', why: LL('像海浪一样的作品，放进「河与海」。', 'It looks like ocean waves, so it goes in “River and Sea”.') },
    { t: LL('太空里的猫', 'Cat in Space'), kind: LL('数码画', 'Digital art'), by: LL('小宇', 'Xiao Yu'), d: LL('一只戴着头盔的猫，在星星中间漂浮。', 'A cat in a helmet floats among the stars.'), a: 'no', why: LL('很有趣，但和“家在新加坡”的主题不搭，这次先不展出。', "It's fun, but it doesn't fit the theme “Home in Singapore”, so not this time.") },
    { t: LL('渔网大鱼', 'The Big Net Fish'), kind: LL('装置', 'Installation'), by: LL('海岸小组', 'Shoreline Group'), d: LL('用海边捡来的旧渔网，编成一条三米长的大鱼。', 'A three-metre-long fish woven from old fishing nets found on the beach.'), a: 'sea', why: LL('来自海边的材料，还提醒大家保护海洋，放进「河与海」。', 'It is made from things found by the sea and reminds us to protect the ocean, so it goes in “River and Sea”.') },
    { t: LL('雪山日出', 'Sunrise on the Snowy Peak'), kind: LL('油画', 'Oil painting'), by: LL('远山', 'Yuan Shan'), d: LL('早晨的阳光照在高高的雪山顶上。', 'Morning sun shines on a tall, snowy mountain top.'), a: 'no', why: LL('新加坡没有雪山，这幅画和主题不搭。', "Singapore has no snowy mountains, so this painting doesn't fit the theme.") },
    { t: LL('小贩中心的声音', 'Sounds of the Hawker Centre'), kind: LL('声音作品', 'Sound art'), by: LL('阿娟', 'Ah Juan'), d: LL('戴上耳机，能听到炒锅、点单和大家聊天的声音。', 'Put on headphones to hear woks sizzling, orders being called and people chatting.'), a: 'home', why: LL('小贩中心热热闹闹的声音，也是街坊生活的一部分。', 'The lively sounds of a hawker centre are part of neighbourhood life too.') },
  ]);
  return judgeDrill(root, done, {
    head: (i, n) => LL(`策展会议 · 第 ${i + 1} / ${n} 件作品`, `Curators' meeting · artwork ${i + 1} of ${n}`),
    sub: LL('展览主题：家在新加坡', 'Theme: Home in Singapore'),
    items: WORKS,
    opts: [
      { id: 'sea', name: LL('展厅一', 'Gallery 1'), sub: LL('河与海', 'River and Sea'), color: '#2f8fc4' },
      { id: 'home', name: LL('展厅二', 'Gallery 2'), sub: LL('街坊生活', 'Neighbourhood Life'), color: '#e07a5f' },
      { id: 'no', name: LL('这次不展出', 'Not this time'), sub: LL('和主题不搭', "Doesn't fit the theme"), color: '#8a8f98' },
    ],
    card: w => `<div class="qa"><p class="qa-k">${LL(`${w.kind} · 作者：${w.by}`, `${w.kind} · by ${w.by}`)}</p><h4>${LL(`《${w.t}》`, `“${w.t}”`)}</h4><p class="qa-d">${w.d}</p></div>`,
    answer: w => w.a,
    why: w => w.why,
    prompt: () => LL('这件作品放进哪个展厅？', 'Which gallery does this go in?'),
  });
}

const cuFest = (root, done) => pickDrill(root, done, {
  unit: '小时', qty: n => `${n} hour${n === 1 ? '' : 's'}`, // i18n-ok: unit only builds the Chinese amounts; qty writes the English ones
  rounds: [
    { title: LL('周末户外剧场', 'Weekend outdoor stage'), sub: LL('户外剧场周六可以用 8 小时', 'The outdoor stage is free for 8 hours on Saturday'), cap: 8, slack: 1,
      tip: LL('先选上必须做的，再用剩下的时间挑节目。新加坡是多元文化的国家，节目单里最好有不同文化的表演。', "Pick the must-dos first, then fill the rest with shows. Singapore is a multicultural country, so it's best to have shows from different cultures."),
      cards: [
        { name: LL('安全检查和技术彩排', 'Safety check and tech rehearsal'), why: LL('规定：每次演出前都要做', 'Rule: before every show'), cost: 2, must: LL('舞台、灯光和音响都要先检查、彩排，演出才安全。', 'The stage, lights and sound must be checked and rehearsed so the show is safe.') },
        { name: LL('学校合唱团专场', 'School choir show'), why: LL('已经答应了学校', 'Already promised to the school'), cost: 1, must: LL('答应别人的事要做到。', 'Keep your promises.') },
        { name: LL('华族舞蹈', 'Chinese dance'), why: LL('观众很喜欢', 'Audiences love it'), cost: 1 },
        { name: LL('马来传统鼓乐', 'Malay drums'), why: LL('节奏欢快', 'Happy, lively beats'), cost: 1 },
        { name: LL('印度古典舞', 'Indian classical dance'), why: LL('服装色彩缤纷', 'Colourful costumes'), cost: 1 },
        { name: LL('本地乐队音乐会', 'Local band concert'), why: LL('很多年轻人想看', 'Lots of young people want to see it'), cost: 2 },
        { name: LL('大型烟花秀', 'Big fireworks show'), why: LL('很壮观，但准备很久', 'Amazing, but takes a long time to set up'), cost: 4 },
      ],
      done: LL('必须做的都排上了，剩下的时间也排满了精彩的节目。', 'All the must-dos are in, and the rest of the time is full of great shows.') },
    { title: LL('暴雨来了', 'Here comes a storm'), sub: LL('户外剧场关闭，改到室内小剧场，只有 5 小时', 'The outdoor stage is closed. Move to the small indoor theatre: only 5 hours'), cap: 5, slack: 1,
      tip: LL('换了场地，时间也少了。哪些是无论如何都要做到的？', 'New place, less time. What must happen no matter what?'),
      cards: [
        { name: LL('安全检查和技术彩排', 'Safety check and tech rehearsal'), why: LL('换了新场地，更要检查', 'New place: even more reason to check'), cost: 2, must: LL('换了新场地，舞台和音响都要重新检查、彩排。', 'In a new place, the stage and sound must be checked and rehearsed again.') },
        { name: LL('学校合唱团专场', 'School choir show'), why: LL('已经答应了学校', 'Already promised to the school'), cost: 1, must: LL('答应学校的演出，换个场地也要做到。', 'A show promised to the school still happens, even in a new place.') },
        { name: LL('手语翻译导赏', 'Sign language guide'), why: LL('已经有听障观众报名', 'Deaf audience members have signed up'), cost: 1, must: LL('答应观众的服务不能取消，要让每个人都能欣赏演出。', "A service promised to the audience can't be cancelled. Everyone should be able to enjoy the show.") },
        { name: LL('马来传统鼓乐', 'Malay drums'), why: LL('小剧场也能演', 'Works in a small theatre too'), cost: 1 },
        { name: LL('本地乐队音乐会', 'Local band concert'), why: LL('要很大的场地', 'Needs a big space'), cost: 2 },
        { name: LL('大型烟花秀', 'Big fireworks show'), why: LL('下雨天不能放', "Can't go off in the rain"), cost: 3 },
      ] },
  ],
  outro: LL('安全第一、说到做到、让每个人都能参加——这是艺术节总策划的三条原则。', "Safety first, keep your promises, and let everyone join in. These are the festival director's three rules."),
});

const COURSES = {
  rocket: [
    { name: LL('绕机检查', 'Walkaround Check'), tag: LL('停机坪', 'Apron'), run: avWalk,
      rank: LL('见习机务', 'Trainee Technician'), quiz: { q: LL('绕机检查前，你发现工卡上的飞机注册号，和眼前这架飞机不一样。你会怎么做？', "Before your walkaround, you see that the registration on the job card doesn't match the plane in front of you. What do you do?"), opts: [LL("差不多，照样检查", "It's close enough. Check it anyway"), LL("停下来，报告并核对清楚", 'Stop, report it and check'), LL("把工卡改成眼前这架的号码", "Change the card to this plane's number")], a: 1, why: LL('航空安全讲究“按章操作”：有一点疑问都要先停下来、报告、核对，绝不能“差不多”。', 'Air safety means “follow the rules”: if anything is unclear, stop, report and check. “Close enough” is never OK.') },
      learn: LL('在樟宜机场，每架飞机起飞前，机务人员都要做“航前检查”。他们按照“工卡”一步一步来，每做完一项都要签字，出了问题能查到是哪一步。', 'At Changi Airport, engineers do a “pre-flight check” before every plane takes off. They follow a “job card” step by step and sign after each item, so if something goes wrong, you can see which step it was.'),
      task: LL('把航前绕机检查的 6 个步骤排成正确的顺序。', 'Put the 6 steps of the pre-flight walkaround in the right order.'),
      recap: LL('领工卡 → 点工具 → 绕机检查 → 记录问题 → 再点工具 → 签字交接。工具一件都不能少！', 'Get the job card → count tools → walk around → log problems → count tools again → sign and hand over. Not a single tool may go missing!') },
    { name: LL('数据检查', 'Data Check'), tag: LL('维修机库', 'Maintenance Hangar'), run: avQA,
      rank: LL('维修技术员', 'Maintenance Technician'), quiz: { q: LL('维修手册要求：主轮胎压 13～15 巴。实际测得 14 巴，这一项是？', 'The manual says the main tyre pressure must be 13–15 bar. You measure 14 bar. This item is…'), opts: [LL("合格，在范围里", "A pass: it's inside the range"), LL("不合格，不等于 15", "A fail: it isn't 15"), LL("凭感觉判断", 'Decide by feel')], a: 0, why: LL('检查看“范围”：实测值落在标准范围内就合格，超出范围才不合格。每个结论都要有数据。', 'Checks use a range: inside the range is a pass, outside is a fail. Every decision needs data.') },
      learn: LL('维修技术员拿着检查单逐项检查：量胎压、看滑油、查刹车、找机身上的凹坑。把实测数据和维修手册比一比，不合格的一定要修好才能飞。', 'Maintenance technicians go down a checklist: tyre pressure, oil, brakes, dents on the body. They compare each reading with the maintenance manual, and anything that fails must be fixed before the plane flies.'),
      task: LL('对照维修手册检查 6 个项目，判断每一项“合格”还是“不合格”。', 'Check 6 items against the manual. Is each one a “Pass” or a “Fail”?'),
      recap: LL('数据在手册范围里才算合格；哪怕是一个小凹坑，也要评估、修好才能放行。', "Only readings inside the manual's range pass. Even a small dent must be checked and fixed before release.") },
    { name: LL('放行起飞', 'Release for Take-off'), tag: LL('放行席位', 'Release Desk'), run: avDispatch,
      rank: LL('放行工程师', 'Release Engineer'), quiz: { q: LL('起飞前的 5 项检查里，4 项报告“GO”，1 项报告“NO-GO”。应该怎么办？', 'Before take-off, 4 of the 5 checks say “GO” and 1 says “NO-GO”. What should happen?'), opts: [LL("4 项都好了，照常起飞", '4 are fine, so take off as usual'), LL("暂停放行，先解决问题", 'Hold the release and fix the problem first'), LL("让报告 NO-GO 的人别说话", 'Tell the NO-GO person to be quiet')], a: 1, why: LL('只要有一项没准备好，就必须先停下来。全部“GO”，飞机才能推出、起飞。', "If even one item isn't ready, you must stop. Only when all say “GO” can the plane push back and take off.") },
      learn: LL('放行工程师是飞机起飞前的最后一道关：燃油、货舱、客舱、维修记录、天气，每一项都要确认没问题。他们签了字，飞机才能飞。', 'The release engineer is the last check before take-off: fuel, cargo hold, cabin, maintenance log and weather must all be OK. Only after they sign can the plane fly.'),
      task: LL('听取 5 项报告，判断能不能放行；问题解决后，帮机长抓准时机起飞！', 'Hear 5 reports and decide if the plane can be released. Once the problems are fixed, help the captain time the take-off!'),
      recap: LL('安全第一：所有项目都说“GO”，飞机才能起飞。', 'Safety first: the plane only takes off when every item says “GO”.') },
    { name: LL('机务排班', 'Crew Roster'), tag: LL('机库管理', 'Hangar Management'), run: avRoster,
      rank: LL('机库主管', 'Hangar Supervisor'), quiz: { q: LL('今晚要检查 2 架飞机，每架需要 3 名机务。一共要安排几个人？', 'Tonight 2 planes need checking, and each needs 3 engineers. How many people do you need in total?'), opts: [LL("5 人", '5 people'), LL("6 人", '6 people'), LL("3 人", '3 people')], a: 1, why: LL('2 × 3 = 6。机库主管每天都要先算清楚任务需要多少人手，再排班。', '2 × 3 = 6. Every day, the hangar supervisor works out how many people the jobs need before making the roster.') },
      learn: LL('机库主管不再亲手拧螺丝，而是管理整个机库：看当天的航班和维修任务，算出每项工作要几个人，把机务分到各个小组，保证航班不延误。', "The hangar supervisor doesn't turn screws any more, but runs the whole hangar: looks at the day's flights and repair jobs, works out how many people each job needs, and puts engineers into teams so no flight is late."),
      task: LL('按照两份任务清单，给航前检查、发动机、轮胎刹车小组分配人手。', 'Using two job lists, share out people to the pre-flight, engine, and wheels and brakes teams.'),
      recap: LL('排班三步：算出每项任务要几个人 → 分配到小组 → 核对总人数。', 'Rostering in three steps: work out the people for each job → put them in teams → check the total.') },
  ],
  doctor: [
    { name: LL('七步洗手', 'Seven-Step Handwash'), tag: LL('入职第一课', 'First Lesson'), run: drWash,
      rank: LL('医学生', 'Medical Student'), quiz: { q: LL('刚看完一位小病人，手看起来干干净净。看下一位之前，还要洗手吗？', "You've just seen a young patient, and your hands look clean. Do you still wash them before the next one?"), opts: [LL("不用，看着挺干净", 'No, they look clean'), LL("要，看不见的细菌也会传播", "Yes, germs you can't see can spread too"), LL("在衣服上擦一擦就行", 'Just wipe them on your clothes')], a: 1, why: LL('细菌小到眼睛看不见。接触每一位病人之前和之后都要洗手，这是医护人员的铁规矩。', 'Germs are too small to see. Washing hands before and after every patient is a golden rule for doctors and nurses.') },
      learn: LL('医生和护士入职的第一课就是洗手！看病人之前、之后都要按“七步洗手法”认真洗手，这样细菌就不会从一个病人传给另一个病人。', "The very first lesson for new doctors and nurses is handwashing! Before and after seeing a patient, they wash carefully with the seven-step method, so germs don't pass from one patient to another."),
      task: LL('按“内、外、夹、弓、大、立、腕”的口诀，排好七步洗手法的顺序。', 'Put the seven handwashing steps in order: palms, backs, between, knuckles, thumbs, tips, wrists.'),
      recap: LL('七步洗手：内、外、夹、弓、大、立、腕，至少洗 40 秒。', 'Seven steps: palms, backs, between, knuckles, thumbs, tips, wrists. Wash for at least 40 seconds.') },
    { name: LL('测量体温', 'Taking Temperatures'), tag: LL('生命体征', 'Vital Signs'), run: drTemp,
      rank: LL('实习医生', 'Junior Doctor'), quiz: { q: LL('用水银体温计量腋下体温，一般要夹多长时间？', 'How long do you usually hold a mercury thermometer under the arm?'), opts: [LL("10 秒钟", '10 seconds'), LL("5～10 分钟", '5–10 minutes'), LL("1 个小时", '1 hour')], a: 1, why: LL('腋下体温要夹 5～10 分钟才能读准。量之前，还要先把水银柱甩到 35°C 以下。', 'It takes 5–10 minutes under the arm to get a true reading. Before you start, shake the mercury down below 35°C.') },
      learn: LL('体温、心跳、呼吸叫作“生命体征”，病人一来就要先测量。医学生要练习准确地读体温计，还要牢牢记住正常值。', 'Temperature, heartbeat and breathing are called “vital signs”. They are measured as soon as a patient arrives. Medical students practise reading thermometers and learn the normal values by heart.'),
      task: LL('给 4 位小病人测体温：先读出度数，再判断是正常、发热还是高热。', "Take 4 young patients' temperatures: read the number, then decide if it's normal, a fever or a high fever."),
      recap: LL('腋下体温 36.0～37.2°C 正常，37.3°C 以上是发热，39.1°C 以上是高热。', 'Underarm temperature: 36.0–37.2°C is normal, 37.3°C and up is a fever, 39.1°C and up is a high fever.') },
    { name: LL('门诊接诊', 'Seeing Patients'), tag: LL('专科培训', 'Specialist Training'), run: drClinic,
      rank: LL('专科医生', 'Specialist'), quiz: { q: LL('一位小病人说“肚子疼”。医生第一步应该做什么？', 'A young patient says, “My tummy hurts.” What should the doctor do first?'), opts: [LL("马上开药", 'Give medicine straight away'), LL("仔细问：哪里疼、疼多久、吃过什么", 'Ask carefully: where it hurts, for how long, and what they ate'), LL("让他忍一忍", 'Tell him to put up with it')], a: 1, why: LL('看病第一步是“问诊”：先听、再问、再检查，线索收集齐了，才能做出诊断。', 'The first step is “asking”: listen, ask, then examine. Only with all the clues can you make a diagnosis.') },
      learn: LL('专科培训时，年轻医生跟着带教医生在门诊看病：先听病人说（问诊），再用工具检查，最后给出诊断和治疗建议。', 'In specialist training, young doctors see patients with a senior doctor: first they listen to the patient and ask questions, then they examine with tools, and finally they give a diagnosis and advice.'),
      task: LL('独立接诊三位小病人：选对检查工具，再给出最好的建议。', 'See three young patients on your own: pick the right tool, then give the best advice.'),
      recap: LL('看病的顺序：问诊 → 检查 → 诊断 → 治疗建议。', 'The order: ask → examine → diagnose → advise.') },
    { name: LL('科室排班', 'Ward Roster'), tag: LL('科室管理', 'Ward Management'), run: drRoster,
      rank: LL('科室主任', 'Head of Department'), quiz: { q: LL('门诊预计来 60 位小病人，每位医生一上午能看 20 位。要安排几位医生？', 'About 60 young patients are coming to the clinic. Each doctor can see 20 in a morning. How many doctors do you need?'), opts: [LL("2 位", '2 doctors'), LL("3 位", '3 doctors'), LL("6 位", '6 doctors')], a: 1, why: LL('60 ÷ 20 = 3。先估算病人数量，再安排医生，病人就不用排长队。', '60 ÷ 20 = 3. Estimate the number of patients first, then plan the doctors, and nobody waits in a long queue.') },
      learn: LL('科室主任除了看病，还要管理整个科室：根据病人多少安排医生的班次。门诊、病房、急诊都不能缺人，急诊更是 24 小时都要有人值班。', "Besides treating patients, a head of department runs the whole department, planning doctors' shifts by how many patients there are. The clinic, the ward and Emergency all need people, and Emergency must have a doctor on duty 24 hours a day."),
      task: LL('根据病人数量，给门诊、病房、急诊安排医生。', 'Plan doctors for the clinic, the ward and Emergency by the number of patients.'),
      recap: LL('病人数 ÷ 每位医生能照顾的人数 = 需要的医生数；急诊永远要留人。', 'Patients ÷ patients per doctor = doctors needed. Emergency always needs someone.') },
  ],
  chef: [
    { name: LL('食品安全', 'Food Safety'), tag: LL('上岗必修', 'Must-Learn'), run: chSafe,
      rank: LL('帮手学徒', 'Kitchen Helper'), quiz: { q: LL('刚切完生鸡肉的刀和砧板，能直接拿来切熟的叉烧吗？', 'You have just cut raw chicken. Can you use the same knife and board for cooked char siew?'), opts: [LL("可以，擦一擦就行", 'Yes, just wipe them'), LL("不行，生熟必须分开", 'No, raw and cooked must stay apart'), LL("动作快一点就没事", "It's fine if you're quick")], a: 1, why: LL('生肉上可能有细菌。刀、砧板、容器都要生熟分开，这是防止食物中毒的第一条规矩。', "Raw meat may carry germs. Keep separate knives, boards and containers for raw and cooked food. That's rule number one against food poisoning.") },
      learn: LL('在新加坡，小贩和帮手都要先上食品安全课、拿到证书，才能在档口卖食物。生的和熟的食物要用不同颜色的砧板分开切，防止细菌“串门”——这叫防止交叉污染。', "In Singapore, hawkers and their helpers must take a food safety course and get a certificate before selling food at a stall. Raw and cooked food are cut on boards of different colours so germs can't “visit” other food. This is called stopping cross-contamination."),
      task: LL('把 8 样食材放到正确颜色的砧板上。', 'Put 8 ingredients on the right colour board.'),
      recap: LL('红色切生肉，蓝色切海鲜，绿色切蔬果，黄色切熟食。', 'Red for raw meat, blue for seafood, green for fruit and veg, yellow for cooked food.') },
    { name: LL('刀工练习', 'Knife Skills'), tag: LL('清晨备菜', 'Morning Prep'), run: chKnife,
      rank: LL('备菜师傅', 'Prep Cook'), quiz: { q: LL('切菜时，按住食材的那只手应该怎么放？', 'When cutting, how should you hold the food with your other hand?'), opts: [LL("手指伸直压住", 'Fingers straight, pressing down'), LL("弯成“猫爪”，指节抵着刀面", "Curled like a “cat's paw”, knuckles against the blade"), LL("离刀越近越好", 'As close to the knife as possible')], a: 1, why: LL('“猫爪手”把指尖藏在后面，刀面贴着指节走：又安全，又能控制每一片的厚薄。', "A “cat's paw” tucks your fingertips back, and the blade slides along your knuckles. It's safe, and you control how thick each slice is.") },
      learn: LL('小贩天还没亮就开始备菜：鸡饭要配黄瓜片，叻沙要放鱼饼片。按住食材的手要弯成“猫爪”保护手指；切出来的片要厚薄一样，装盘才好看。', "Hawkers start prep before sunrise: cucumber slices for chicken rice, fish cake slices for laksa. The holding hand curls into a “cat's paw” to keep fingers safe, and every slice should be the same thickness so the plate looks good."),
      task: LL('刀对准虚线时按“切！”（或空格键），把黄瓜和鱼饼切得厚薄均匀。', 'Press “Chop!” (or Space) when the knife is on a dotted line. Slice the cucumber and fish cake evenly.'),
      recap: LL('刀工的关键：手成猫爪、节奏稳定、厚薄一致。', "Knife skills: a cat's paw hand, a steady rhythm and even slices.") },
    { name: LL('按单出餐', 'Order Up'), tag: LL('午餐高峰', 'Lunch Rush'), run: chOrder,
      rank: LL('档主', 'Stall Owner'), quiz: { q: LL('开档前，档主发现一包鱼饼已经过了保质期一天。应该怎么办？', 'Before opening, the stall owner finds a pack of fish cake that is one day past its use-by date. What should they do?'), opts: [LL("煮久一点照样用", 'Cook it longer and use it'), LL("丢掉，并登记下来", 'Throw it away and write it down'), LL("混进新鲜的鱼饼里", 'Mix it in with the fresh fish cake')], a: 1, why: LL('过期食材必须丢弃并登记，绝不能“将就”。档主要对每一位客人的健康负责。', "Out-of-date food must be thrown away and recorded. Never “make do”. A stall owner is responsible for every customer's health.") },
      learn: LL('午餐时间，小贩中心排起长队。档主要看清每一张单子，按顺序装盘出餐，又快又准。', 'At lunchtime, long queues form at the hawker centre. The stall owner reads every order carefully and plates it up in the right order, fast and right.'),
      task: LL('看清单子，从下往上装好咖椰吐司、海南鸡饭和叻沙，别让客人等太久！', "Read each order and build kaya toast, Hainanese chicken rice and laksa from the bottom up. Don't keep the customers waiting!"),
      recap: LL('看清单子、按顺序操作，是小贩又快又准的秘诀。', "Reading orders carefully and working in order is a hawker's secret to being fast and right.") },
    { name: LL('备料计划', 'Ingredient Plan'), tag: LL('档口管理', 'Stall Management'), run: chPrep,
      rank: LL('老字号档主', 'Heritage Stall Owner'), quiz: { q: LL('明天预计卖出 20 份海南鸡饭，每份配 3 片黄瓜。要准备多少片黄瓜？', 'Tomorrow you expect to sell 20 plates of Hainanese chicken rice, each with 3 cucumber slices. How many slices do you need?'), opts: [LL("23 片", '23 slices'), LL("60 片", '60 slices'), LL("20 片", '20 slices')], a: 1, why: LL('20 × 3 = 60。备料数量 = 份数 × 每份用量：备少了会断货，备多了会浪费。', '20 × 3 = 60. Amount to prepare = plates × amount per plate. Too little and you run out; too much and it goes to waste.') },
      learn: LL('老字号档主要管好整个档口。每天开档前，要根据预计卖出的份数写“备料单”：每样食材准备多少，提前洗好、切好，开档时才不会手忙脚乱。', "A heritage stall owner runs the whole stall. Before opening each day, they write a “prep list” from the expected sales: how much of each ingredient to get ready, washed and cut in advance, so there's no rush when the stall opens."),
      task: LL('根据午市和晚市的预计份数，算出每样食材要准备多少。', 'From the expected lunch and dinner sales, work out how much of each ingredient to prepare.'),
      recap: LL('备料数量 = 份数 × 每份用量；几道菜都用到的食材要加在一起。', 'Amount = plates × amount per plate. If several dishes use the same thing, add the amounts together.') },
  ],
  coder: [
    { name: LL('编写程序', 'Write a Program'), tag: LL('编程基础', 'Coding Basics'), run: cdWrite,
      rank: LL('实习程序员', 'Intern Programmer'), quiz: { q: LL('机器人脸朝右站着。执行“左转、前进”后，它会往哪边走？', 'The robot is facing right. After “Turn left, Forward”, which way does it move?'), opts: [LL("往右", 'Right'), LL("往上", 'Up'), LL("往下", 'Down')], a: 1, why: LL('“左转”是按机器人自己的方向转：朝右站着，向左转就朝上了。编程时，要站在机器人的角度想。', "“Turn left” turns from the robot's own point of view: facing right, a left turn makes it face up. When coding, think like the robot.") },
      learn: LL('程序员把一个大问题拆成一条条小指令。电脑会严格地按顺序执行——它不会猜你心里在想什么！', "Programmers break a big problem into small commands. The computer follows them strictly in order. It can't guess what you're thinking!"),
      task: LL('给机器人编排指令，绕开石头拿到电池。', 'Write commands so the robot gets round the rocks to the battery.'),
      recap: LL('程序就是一串按顺序执行的指令，一条都不能错。', 'A program is a list of commands that run in order. Every one must be right.') },
    { name: LL('调试 Bug', 'Fix the Bug'), tag: LL('测试与调试', 'Testing & Debugging'), run: cdDebug,
      rank: LL('开发工程师', 'Software Developer'), quiz: { q: LL('程序运行到第 5 条指令时撞了墙。bug 一定在第 5 条吗？', 'The program hits a wall at command 5. Is the bug definitely in command 5?'), opts: [LL("一定在第 5 条", 'Yes, definitely command 5'), LL("不一定，前面的指令可能已经让它走偏了", 'Not always: an earlier command may have sent it the wrong way'), LL("是电脑坏了", 'The computer is broken')], a: 1, why: LL('出错的位置不一定是 bug 所在。好的程序员会从出错的地方往前倒推，一条一条地检查。', "Where it goes wrong isn't always where the bug is. Good programmers work backwards from the error, checking one command at a time.") },
      learn: LL('程序员很多时间都在“调试”：运行测试，观察哪里出错，再往前倒推找到 bug（程序里的错误），改好以后再测一遍。', 'Programmers spend lots of time “debugging”: they run tests, see where things go wrong, work backwards to find the bug (a mistake in the program), fix it and test again.'),
      task: LL('三段程序里各藏着一条错误指令。运行测试，找到它，点击修改。', 'Each of three programs hides one wrong command. Run a test, find it, and tap it to fix it.'),
      recap: LL('出错的地方不一定就是 bug 所在——要从出错的位置往前找。', "Where it goes wrong isn't always where the bug is. Search backwards from the error.") },
    { name: LL('循环优化', 'Loop It'), tag: LL('代码评审', 'Code Review'), run: cdLoop,
      rank: LL('高级工程师', 'Senior Engineer'), quiz: { q: LL('要让机器人“前进、右转”重复 4 次。用循环的话，循环里要写几条指令？', 'You want the robot to do “Forward, Turn right” 4 times. With a loop, how many commands go inside the loop?'), opts: [LL("8 条", '8'), LL("2 条", '2'), LL("4 条", '4')], a: 1, why: LL('循环里只写“前进、右转”2 条，再设置重复 4 次。代码更短，要修改时也只改一处。', 'Put just 2 commands, “Forward, Turn right”, in the loop and set it to repeat 4 times. The code is shorter, and a change only needs one edit.') },
      learn: LL('写完代码，同事之间会互相检查，这叫“代码评审”。一样的代码写了好多遍？用“循环”把它包起来，又短又不容易出错。', "After writing code, colleagues check each other's work. This is called a “code review”. The same code written over and over? Wrap it in a “loop”: it's shorter, with fewer mistakes."),
      task: LL('循环里最多放 4 条指令，再选好重复次数，让机器人走到终点。', 'Put up to 4 commands in a loop, choose how many times to repeat it, and get the robot to the goal.'),
      recap: LL('发现重复的规律，用循环把它包起来，代码更短也更清楚。', 'Spot the pattern that repeats and wrap it in a loop. Your code gets shorter and clearer.') },
    { name: LL('迭代规划', 'Sprint Planning'), tag: LL('项目管理', 'Project Management'), run: cdSprint,
      rank: LL('技术经理', 'Tech Manager'), quiz: { q: LL('下个版本时间有限。“修复闪退 bug”和“新增好看的皮肤”，应该先做哪个？', 'Time is short for the next version. “Fix the crash bug” or “Add cool new skins”: which comes first?'), opts: [LL("先做新皮肤", 'New skins first'), LL("先修复闪退 bug", 'Fix the crash bug first'), LL("两个都不做", 'Do neither')], a: 1, why: LL('闪退会让用户根本没法用软件，必须最先修。好看的新功能可以放到之后的版本。', "A crash means users can't use the app at all, so fix it first. Nice new features can wait for a later version.") },
      learn: LL('技术经理带领一个开发团队。软件是一个版本一个版本更新的，每个版本的时间都有限：先把必须做的排上，再用剩下的时间挑选其他功能。', 'A tech manager leads a team of developers. Software is updated one version at a time, and each version has limited time: plan the must-dos first, then use the time left for other features.'),
      task: LL('给两个软件版本挑选任务：必须做的不能漏，时间也不能超。', "Pick tasks for two versions: leave out no must-do, and don't go over time."),
      recap: LL('先排“必须做”的，再用剩下的时间挑“想要做”的，总时间不能超。', 'Plan the must-dos first, then the nice-to-haves with the time left. Never go over the total.') },
  ],
  eco: [
    { name: LL('蓄水池采样', 'Reservoir Sampling'), tag: LL('野外工作', 'Fieldwork'), run: ecSample,
      rank: LL('水库采样员', 'Reservoir Sampler'), quiz: { q: LL('采好水样以后，为什么要当场贴好标签？', 'Why do you label a water sample on the spot?'), opts: [LL("贴上更好看", 'It looks nicer'), LL("记下地点、时间和编号，样品才不会搞混", 'Writing down the place, time and number stops samples getting mixed up'), LL("回实验室再贴也行", 'Labelling at the lab is fine too')], a: 1, why: LL('没有标签的样品就是“身份不明”的样品，测得再准也没法用。当场贴签、当场记录，是采样的铁规矩。', "A sample without a label is a “mystery” sample, useless however well you test it. Label and record on the spot: that's the golden rule of sampling.") },
      learn: LL('新加坡的水务工程师要定期到麦里芝等蓄水池采集水样，看看水质好不好。采样有严格的规范：步骤错了，样品就不准确，后面的检测也就白做了。', "Singapore's water engineers regularly take samples from reservoirs like MacRitchie to check the water. Sampling has strict rules: get a step wrong and the sample is no good, so all the testing after it is wasted."),
      task: LL('把采集蓄水池水样的 6 个步骤排成正确的顺序。', 'Put the 6 steps for taking a reservoir sample in the right order.'),
      recap: LL('润洗采样瓶、装满不留气泡、贴好标签、冷藏送检——一步都不能少。', 'Pre-rinse the bottle, fill it with no bubbles, label it, and keep it cool on the way to the lab. Never skip a step.') },
    { name: LL('水质检测', 'Water Testing'), tag: LL('实验室分析', 'Lab Analysis'), run: ecPH,
      rank: LL('水质分析员', 'Water Analyst'), quiz: { q: LL('一份水样的 pH 是 4，它是什么性质的？', 'A water sample has a pH of 4. What kind is it?'), opts: [LL("偏酸性", 'Acidic'), LL("中性", 'Neutral'), LL("偏碱性", 'Alkaline')], a: 0, why: LL('pH 7 是中性；小于 7 偏酸，数字越小越酸；大于 7 偏碱，数字越大越碱。', 'pH 7 is neutral. Below 7 is acidic: the lower, the more acidic. Above 7 is alkaline: the higher, the more alkaline.') },
      learn: LL('回到实验室，要检测水样的酸碱度（pH）。把试纸浸一下，和比色卡对比颜色，就能读出 pH。本课用的标准是：pH 在 6～9 之间才算达标。', "Back at the lab, the sample's pH (how acidic or alkaline it is) is tested. Dip a test paper, compare its colour with a chart, and read the pH. In this lesson, a sample passes if its pH is between 6 and 9."),
      task: LL('检测 4 份水样：对比颜色读出 pH，再判断是否达标。', 'Test 4 samples: match the colour to read the pH, then decide if each one passes.'),
      recap: LL('pH 7 是中性，小于 7 偏酸，大于 7 偏碱；本课的标准是 6～9 之间才达标。', 'pH 7 is neutral, below 7 is acidic, above 7 is alkaline. In this lesson, pH 6–9 passes.') },
    { name: LL('四大水喉', 'Four National Taps'), tag: LL('讲解参观', 'Guided Tour'), run: ecSort,
      rank: LL('水务讲解员', 'Water Guide'), quiz: { q: LL('给参观的同学介绍“四大水喉”，怎样讲大家更容易记住？', 'How can you explain the “Four National Taps” to visiting students so they remember?'), opts: [LL("只把名字念一遍", 'Just read out the names'), LL("用身边的例子，讲清每种水从哪里来", 'Use everyday examples to explain where each kind of water comes from'), LL("一句话也不解释", "Don't explain anything")], a: 1, why: LL('讲解不是背书，而是把道理讲明白。用下雨、喝水、洗手这些身边的例子，大家才记得住，也更愿意节约用水。', "Guiding isn't reciting; it's making things clear. With everyday examples like rain, drinking and handwashing, people remember, and they want to save water too.") },
      learn: LL('新加坡土地小、没有大河，水非常宝贵。水务工程师常给参观的人讲解“四大水喉”：本地集水、进口水、新生水和淡化海水，让大家知道每一滴水从哪里来。', 'Singapore is small and has no big rivers, so water is precious. Water engineers often explain the “Four National Taps” to visitors: local catchment, imported water, NEWater and desalinated water, so everyone knows where each drop comes from.'),
      task: LL('参观的同学提出 10 个问题，告诉他们说的是哪一种水源。', 'Visiting students ask 10 questions. Tell them which water source each one is about.'),
      recap: LL('本地集水、进口水、新生水、淡化海水——四大水喉一起，保证新加坡有水用。', 'Local catchment, imported water, NEWater and desalinated water: together, the Four National Taps keep Singapore supplied with water.') },
    { name: LL('监测计划', 'Monitoring Plan'), tag: LL('站点管理', 'Site Management'), run: ecPlan,
      rank: LL('水质监测站站长', 'Station Head'), quiz: { q: LL('采样车时间有限。居民反映“排水渠附近有怪味”，另外还有一个例行监测点。应该先去哪里？', "The sampling van has little time. Residents report “a strange smell near the drain”, and there's also a routine spot. Where do you go first?"), opts: [LL("先去例行监测点", 'The routine spot'), LL("先去有人反映的排水渠", 'The drain that people reported'), LL("哪里近去哪里", 'Whichever is nearer')], a: 1, why: LL('有人反映的地方可能正在发生污染，要优先去测，尽快找到原因。', 'A reported place might be getting polluted right now. Test it first and find the cause quickly.') },
      learn: LL('监测站站长要安排整个站点的工作。采样车和人手都有限，不可能每天把所有点位都测一遍，所以要排出先后：有人反映问题的、按规定必测的先测。', "The station head plans the whole station's work. Vans and people are limited, so you can't test every spot every day. You must decide what comes first: places people have reported, and spots the rules say to test."),
      task: LL('在有限的采样时间里，安排两次采样计划。', 'Plan two sampling trips within the time you have.'),
      recap: LL('先排有人反映的、规定必测的，再用剩下的时间多测几个点。', 'Reported spots and required spots first, then use the time left to test more.') },
  ],
  money: [
    { name: LL('需要和想要', 'Needs and Wants'), tag: LL('了解客户', 'Know Your Client'), run: mnNeeds,
      rank: LL('理财助理', 'Planning Assistant'), quiz: { q: LL('下面哪一样属于“需要”？', 'Which of these is a “need”?'), opts: [LL("最新款的游戏机", 'The newest game console'), LL("上学穿的鞋子", 'Shoes for school'), LL("第五辆玩具车", 'A fifth toy car')], a: 1, why: LL('需要：生活和学习离不开的东西；想要：有了更开心，但可以等一等的东西。', "Needs are things you can't live or learn without. Wants make you happier, but they can wait.") },
      learn: LL('理财规划师先要了解客户的开销，把花钱的地方分成“需要”（生活必需）和“想要”（可以等一等）：先保证需要，再安排想要。', 'A financial planner first learns how a client spends money, sorting it into “needs” (must-haves) and “wants” (things that can wait). Needs come first, then wants.'),
      task: LL('帮小狐狸把 8 项开销分成“需要”和“想要”。', 'Help Little Fox sort 8 things into “needs” and “wants”.'),
      recap: LL('需要：生活离不开；想要：有了更开心，但可以等一等。', "Needs: you can't live without them. Wants: nice to have, but they can wait.") },
    { name: LL('防范诈骗', 'Spot the Scam'), tag: LL('风险提示', 'Risk Alert'), run: mnScam,
      rank: LL('风控专员', 'Risk Officer'), quiz: { q: LL('有人打电话说：“你中奖了！把手机验证码告诉我就能领奖。”你该怎么做？', 'Someone calls and says: “You\'ve won a prize! Just tell me your phone verification code to claim it.” What do you do?'), opts: [LL("马上告诉他", 'Tell them right away'), LL("挂断电话，告诉爸爸妈妈", 'Hang up and tell Mum and Dad'), LL("先问问奖品是什么", 'Ask what the prize is first')], a: 1, why: LL('验证码就像家门钥匙，谁要都不能给。“中奖”“补运费”“要验证码”，都是诈骗的常见套路。', 'A verification code is like your house key: never give it to anyone. “You\'ve won”, “pay extra postage” and “give me your code” are all common scam tricks.') },
      learn: LL('银行员工每年都要参加反诈骗培训，还会提醒客户：陌生人要钱、要密码、要验证码，或者冒充警察、政府官员叫你转账，一定要提高警惕。', 'Bank staff take anti-scam training every year and warn customers: be on guard when strangers ask for money, passwords or codes, or pretend to be police or government officers and tell you to transfer money.'),
      task: LL('看 8 条手机消息，判断哪些是安全的，哪些是诈骗。', 'Read 8 phone messages and decide which are safe and which are scams.'),
      recap: LL('不轻信、不透露、不转账；遇到可疑的事，先问爸爸妈妈。', "Don't trust, don't tell, don't transfer. If something seems odd, ask Mum and Dad first.") },
    { name: LL('储蓄规划', 'Savings Plan'), tag: LL('制定方案', 'Making a Plan'), run: mnBudget,
      rank: LL('理财规划师', 'Financial Planner'), quiz: { q: LL('每周存 10 新元，想买一个 60 新元的书包，至少要存几周？', 'You save $10 a week and want a $60 school bag. How many weeks must you save, at least?'), opts: [LL("5 周", '5 weeks'), LL("6 周", '6 weeks'), LL("10 周", '10 weeks')], a: 1, why: LL('60 ÷ 10 = 6，至少要 6 周。先把数算清楚，才能做出能实现的计划。', '60 ÷ 10 = 6, so at least 6 weeks. Do the maths first to make a plan that really works.') },
      learn: LL('最后，根据客户的零花钱和心愿制定储蓄计划：每周存多少、花多少、捐多少，再模拟一下能不能按时实现目标。', "Finally, make a savings plan from the client's pocket money and wishes: how much to save, spend and give each week. Then try it out to see if the goal is reached in time."),
      task: LL('帮三位小客户分配每周的零花钱：既要存够钱，又不能耽误日常开销。', 'Help three young clients share out their weekly pocket money: save enough, but still cover everyday costs.'),
      recap: LL('好的理财计划 = 清楚的目标 + 每周一点点的坚持。', 'A good money plan = a clear goal + a little saved every week.') },
    { name: LL('活动预算', 'Event Budget'), tag: LL('团队管理', 'Team Management'), run: mnEvent,
      rank: LL('理财部经理', 'Planning Manager'), quiz: { q: LL('宣传活动要印 300 份宣传册，每份 1 新元。宣传册一共要多少钱？', 'An event needs 300 leaflets at $1 each. How much do all the leaflets cost?'), opts: [LL("30 新元", '$30'), LL("300 新元", '$300'), LL("301 新元", '$301')], a: 1, why: LL('300 × 1 = 300 新元。做预算时，先把能算准的固定开销算出来。', '300 × 1 = $300. When budgeting, first work out the fixed costs you know exactly.') },
      learn: LL('理财部经理带领团队，也要管好团队的活动经费。办活动之前先做预算：每一项花多少钱，加起来正好等于总经费，还要留一点备用金以防万一。', "A planning manager leads a team and looks after the team's event money. Before an event, they make a budget: how much each item costs, adding up exactly to the total, with a little kept spare just in case."),
      task: LL('给两场社区活动做预算，把经费分到每一项。', 'Budget two community events, sharing the money across every item.'),
      recap: LL('做预算：先排固定开销 → 再满足最低要求 → 留好备用金 → 总数对得上。', 'Budgeting: fixed costs → minimums → keep some spare → check the total.') },
  ],
  hotel: [
    { name: LL('客房检查', 'Room Inspection'), tag: LL('客房部', 'Housekeeping'), run: htRoom,
      rank: LL('客房服务员', 'Room Attendant'), quiz: { q: LL('客房服务员要进客人的房间打扫，第一步应该做什么？', "A room attendant is going to clean a guest's room. What's the first step?"), opts: [LL('直接开门进去', 'Just open the door and go in'), LL('先敲门，说“客房服务”，等一等', 'Knock, say “Housekeeping”, and wait'), LL('从门缝里看看有没有人', 'Peek through the gap to see if anyone is in')], a: 1, why: LL('房间是客人的私人空间。要先敲门、报出身份，等一等再进去；门上挂着“请勿打扰”牌时，就不能进去。', "The room is the guest's private space. Knock, say who you are, and wait before going in. If there's a “Do Not Disturb” sign on the door, don't go in.") },
      learn: LL('客房服务员每天要整理十几间客房。打扫完还要像侦探一样再查一遍：床铺平了没有、垃圾倒了没有、用品补齐了没有……一个小细节没做好，客人就住得不舒服。', "Room attendants tidy more than ten rooms a day. After cleaning, they check again like a detective: is the bed smooth, is the bin empty, is everything restocked? Miss one small thing and the guest won't be comfortable."),
      task: LL('这间客房还没整理好。找出房间里 5 个需要处理的问题。', "This room isn't ready yet. Find 5 problems that need fixing."),
      recap: LL('检查客房要细心：床铺、垃圾、毛巾、窗帘、桌面，每一处都要看到。', 'Inspect rooms carefully: bed, rubbish, towels, curtains, tables. Check every spot.') },
    { name: LL('前台入住', 'Check-in'), tag: LL('酒店前台', 'Front Desk'), run: htDesk,
      rank: LL('前台接待员', 'Receptionist'), quiz: { q: LL('有位陌生人来前台问：“我朋友住在几号房？”你应该怎么做？', 'A stranger at the front desk asks, “What room is my friend in?” What do you do?'), opts: [LL('直接告诉他房号', 'Tell them the room number'), LL('不说房号，可以帮他打电话问问那位客人', "Don't give the number, but offer to call the guest for them"), LL('让他自己一层一层去找', 'Let them search floor by floor')], a: 1, why: LL('客人的房号和资料都要保密，这是为了客人的安全。可以帮忙联系客人，由客人自己决定要不要见面。', "Guests' room numbers and details are kept private for their safety. You can contact the guest, and the guest decides whether to meet.") },
      learn: LL('前台接待员是客人走进酒店后见到的第一个人。他们要核对预订、了解客人的特别需要，再安排最合适的房间。还有一条铁规矩：客人的房号和资料一定要保密。', "The receptionist is the first person guests meet in the hotel. They check bookings, learn about any special needs, and give each guest the best room. And one golden rule: guests' room numbers and details are always private."),
      task: LL('为 5 位客人安排最合适的房间。', 'Find the best room for 5 guests.'),
      recap: LL('先听清客人的需要，再安排房间：带宝宝的住家庭房，坐轮椅、腿脚不方便的住无障碍房。', 'Listen to what guests need, then pick a room: families with babies get a family room, and guests in wheelchairs or with hurt legs get an accessible room.') },
    { name: LL('宾客服务', 'Guest Service'), tag: LL('酒店大堂', 'Hotel Lobby'), run: htService,
      rank: LL('宾客关系主任', 'Guest Relations Officer'), quiz: { q: LL('一位客人生气地说：“我房间的空调不冷！”你第一步应该怎么做？', 'An angry guest says, “The air-con in my room isn\'t cold!” What do you do first?'), opts: [LL('告诉他“这不归我管”', 'Say “That\'s not my job”'), LL('耐心听完，先道歉，再马上找人来修', 'Listen patiently, say sorry, then get someone to fix it right away'), LL('跟他争论空调其实没坏', "Argue that the air-con isn't really broken")], a: 1, why: LL('帮客人解决问题有四步：耐心倾听 → 真诚道歉 → 马上解决 → 事后回访。不推给别人，也不和客人争吵。', "Solving a guest's problem has four steps: listen patiently → say sorry and mean it → fix it right away → check back afterwards. Don't pass it on, and don't argue with the guest.") },
      learn: LL('宾客关系主任专门帮客人解决难题：房间出了毛病、东西丢了、小朋友走散了……先安抚客人、听清楚情况，再找对的同事一起把问题解决好。', 'A guest relations officer helps guests with tricky problems: something wrong in the room, a lost item, a lost child… First calm the guest and find out what happened, then get the right colleagues to solve it together.'),
      task: LL('帮助 3 位遇到麻烦的客人：先说对第一句话，再选出最好的解决办法。', 'Help 3 guests in trouble: say the right first thing, then choose the best way to fix it.'),
      recap: LL('倾听 → 道歉 → 解决 → 回访；客人的资料要保密，走散的小朋友只能交给核对过身份的家长。', "Listen → say sorry → fix → check back. Guests' details are private, and a lost child only goes to parents whose ID has been checked.") },
    { name: LL('人手调度', 'Staff Scheduling'), tag: LL('酒店管理', 'Hotel Management'), run: htRoster,
      rank: LL('值班经理', 'Duty Manager'), quiz: { q: LL('今天有 48 间房退房，每位客房服务员一天能打扫 12 间。要安排几位服务员？', '48 rooms are checking out today, and each room attendant can clean 12 a day. How many attendants do you need?'), opts: [LL('3 位', '3 attendants'), LL('4 位', '4 attendants'), LL('12 位', '12 attendants')], a: 1, why: LL('48 ÷ 12 = 4。先算清楚工作量，再安排人手，新客人入住时房间才都准备好了。', '48 ÷ 12 = 4. Work out the workload first, then plan the people, so every room is ready when new guests arrive.') },
      learn: LL('值班经理要照顾整座酒店。每天开工前，先看看今天有多少客人退房、入住、吃早餐，算出每个部门需要几个人，再把员工安排到最需要的地方。', "The duty manager looks after the whole hotel. Before each day starts, they check how many guests are checking out, checking in and having breakfast, work out how many people each department needs, and put staff where they're needed most."),
      task: LL('根据两份工作清单，给客房部、前台、礼宾部和餐厅分配人手。', 'Using two work lists, share out staff to Housekeeping, the front desk, Concierge and the restaurant.'),
      recap: LL('排班三步：算出每项工作要几个人 → 分配到部门 → 核对总人数。', 'Rostering in three steps: work out the people for each job → put them in departments → check the total.') },
  ],
  curator: [
    { name: LL('搬运作品', 'Moving Artworks'), tag: LL('藏品库房', 'Collection Store'), run: cuHandle,
      rank: LL('展览助理', 'Exhibition Assistant'), quiz: { q: LL('借来展出的画上落了一点灰尘。你会怎么做？', 'A painting borrowed for the show has a little dust on it. What do you do?'), opts: [LL('用湿毛巾擦一擦', 'Wipe it with a wet towel'), LL('先记录下来，请专业的修复师处理', 'Write it down and ask a trained conservator to deal with it'), LL('用嘴吹一吹', 'Blow on it')], a: 1, why: LL('作品很脆弱，擦错了可能会留下永远的伤痕。发现问题先记录、报告，再由专业的修复师来处理。', 'Artworks are fragile, and the wrong wipe can leave a mark forever. Record and report any problem, and let a trained conservator deal with it.') },
      learn: LL('展览助理每天都要和作品打交道。每一件作品都独一无二，坏了就再也找不回来。所以搬运作品有严格的规范：戴手套、做记录、包好、两个人一起搬、登记去向。', 'Exhibition assistants work with artworks every day. Each piece is one of a kind, and once damaged it can never be replaced. So moving art has strict rules: wear gloves, make a record, wrap it, carry it with two people, and log where it goes.'),
      task: LL('把搬运一幅画的 6 个步骤排成正确的顺序。', 'Put the 6 steps for moving a painting in the right order.'),
      recap: LL('戴手套 → 做记录 → 包好 → 装箱编号 → 两人搬运 → 登记去向。', 'Gloves → record → wrap → crate and number → carry with two → log where it is.') },
    { name: LL('布展挂画', 'Hanging the Show'), tag: LL('展厅', 'Gallery'), run: cuHang,
      rank: LL('布展专员', 'Exhibition Installer'), quiz: { q: LL('一幅画高 80 厘米。要让它的中心离地 120 厘米，画的下边应该离地多高？', 'A painting is 80 cm tall. For its centre to be 120 cm above the floor, how high should its bottom edge be?'), opts: [LL('80 厘米', '80 cm'), LL('120 厘米', '120 cm'), LL('40 厘米', '40 cm')], a: 0, why: LL('画的中心在它一半高的地方：80 ÷ 2 = 40。120 − 40 = 80，所以下边离地 80 厘米。', "A painting's centre is halfway up: 80 ÷ 2 = 40. 120 − 40 = 80, so the bottom edge is 80 cm above the floor.") },
      learn: LL('布展时，画不能随便挂。这次是给小朋友看的展览，每幅画的中心都要对准小朋友的视线：离地 120 厘米。画有大有小，要先算出它的下边该挂多高。', "When setting up a show, paintings can't just go anywhere. This show is for children, so each painting's centre must be at their eye level: 120 cm above the floor. Paintings come in different sizes, so first work out how high the bottom edge goes."),
      task: LL('用 ↑ ↓ 按钮调整高度，把 3 幅画的中心都挂到离地 120 厘米。', 'Use the ↑ ↓ buttons to hang all 3 paintings with their centres 120 cm above the floor.'),
      recap: LL('画的中心 = 下边高度 + 画高的一半。中心对齐视线，大家看起来最舒服。', 'Centre = bottom edge + half the height. With centres at eye level, everyone can enjoy them easily.') },
    { name: LL('策划展览', 'Planning a Show'), tag: LL('策展会议', "Curators' Meeting"), run: cuPick,
      rank: LL('策展人', 'Curator'), quiz: { q: LL('展品旁边的说明牌，一定要写上什么？', 'What must the label next to an artwork show?'), opts: [LL('作品名和作者的名字', "The artwork's title and the artist's name"), LL('策展人自己的名字', "The curator's own name"), LL('作品卖多少钱', 'How much it costs')], a: 0, why: LL('作品是艺术家创作的。说明牌要写清作品名、作者、年份和材料：既尊重艺术家，也帮观众看懂作品。', 'The artist made the work. A label gives the title, artist, year and materials: it respects the artist and helps visitors understand the work.') },
      learn: LL('策展人要先想好展览的主题，再从很多作品里挑出合适的，分进不同的展厅，让观众一边走一边看懂一个完整的故事。和主题不搭的作品，再好也要忍痛割爱。', "A curator first picks a theme for the show, then chooses the right works from many and places them in different galleries, so visitors follow a whole story as they walk. Works that don't fit the theme must be left out, however good they are."),
      task: LL('这次展览的主题是“家在新加坡”。把 8 件作品分进两个展厅，或者决定这次先不展出。', 'The theme of this show is “Home in Singapore”. Put 8 works into two galleries, or decide to leave them out this time.'),
      recap: LL('先定主题，再挑作品：每一件作品都要能帮展览讲好这个故事。', 'Theme first, then works: every piece should help the show tell its story.') },
    { name: LL('艺术节节目单', 'Festival Programme'), tag: LL('艺术节', 'Arts Festival'), run: cuFest,
      rank: LL('艺术节总策划', 'Festival Director'), quiz: { q: LL('艺术节当天突然下起暴雨，户外舞台又湿又滑。你应该怎么做？', 'On festival day a storm suddenly hits, and the outdoor stage is wet and slippery. What do you do?'), opts: [LL('照样在户外演出', 'Carry on outdoors'), LL('暂停户外演出，改到室内或者延期', 'Stop the outdoor show and move indoors or postpone'), LL('让观众自己决定', 'Let the audience decide')], a: 1, why: LL('观众和演员的安全永远第一。天气不好时，要果断换到室内，或者延期。', 'The safety of the audience and performers always comes first. In bad weather, move indoors or postpone without delay.') },
      learn: LL('艺术节总策划要安排一整个周末的节目。场地和时间都有限：先排规定必须做的安全检查和已经答应别人的演出，再用剩下的时间挑选精彩的节目。', 'The festival director plans a whole weekend of shows. Space and time are limited: first plan the safety checks the rules require and the shows already promised, then fill the time left with great acts.'),
      task: LL('给艺术节排两份节目单：必须做的不能漏，时间也不能超。', "Plan two festival programmes: leave out no must-do, and don't go over time."),
      recap: LL('先排安全和承诺，再挑精彩节目；天气变了，计划也要跟着变。', 'Safety and promises first, then the best shows. When the weather changes, the plan changes too.') },
  ],
};
const GRADE = ['', LL('合格', 'Pass'), LL('良好', 'Good'), LL('优秀', 'Excellent')];
const gradeOf = t => Math.round(t.reduce((a, b) => a + b, 0) / t.length);
// Lessons 1–3 earn the certificate; lesson 4 is an optional manager course unlocked after it.
const CORE = 3;
const core = t => t.slice(0, CORE);
const graduated = t => core(t).every(Boolean);
const lname = i => (i < CORE ? LL(`第 ${i + 1} 课`, `Lesson ${i + 1}`) : LL('进阶主管课', 'Supervisor Course'));
const today = () => { const d = new Date(); return LL(`${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`, d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })); };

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
  $('#mTitle').innerHTML = `<i class="jb" style="--jc:${job.color}">${ICONS[job.id]}</i><span class="mt-place">${job.place} · </span>${LL(`${job.job}培训`, `${job.job} Training`)}`;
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
    return `<ol class="track">${core(C).map((c, i) => li(t[i], i === cur, t[i] ? '✓' : i + 1, c.name)).join('')}${li(graduated(t), cur === 'cert', LL('证', '🎓'), LL('结业证书', 'Certificate'))}${li(t[CORE], cur === CORE, t[CORE] ? '✓' : LL('主', '★'), C[CORE].name, ' adv')}</ol>`;
  };

  const M = job.mentor;
  const mentorHTML = text => `<div class="mentor">${face(M.kind, M.fur, true)}<div class="say" id="jSay"><b>${M.name} · ${M.role}</b><span id="jSayT">${text}</span></div></div>`;
  const book = key => { state[key] = state[key] || {}; return state[key]; };

  // three tabs: the course ladder, a profile of the real job, and questions for the mentor
  let tab = 'course';
  function pane(which) {
    const t = tr(), grad = graduated(t), open = i => (i < CORE ? i === 0 || t[i - 1] > 0 : grad);
    const crs = (c, i) => `<button class="crs${t[i] ? ' done' : ''}" data-i="${i}"${open(i) ? '' : ' disabled'}><i>${i < CORE ? i + 1 : LL('主', '★')}</i><span><b>${c.name}</b><small>${LL('岗位：', 'Role: ')}${c.rank}<span class="tg"> · ${c.tag}</span></small></span>${t[i] ? starRow(t[i]) : `<em>${open(i) ? LL('可以开始', 'Ready to start') : i < CORE ? LL('学完上一课解锁', 'Unlocks after last lesson') : LL('结业后解锁', 'Unlocks after graduating')}</em>`}</button>`;
    if (which === 'course') return `
      <h3>${LL('岗位晋升 · 三课全部学完，领取结业证书', 'Move up · Finish all three lessons to get your graduation certificate')}</h3>
      <div class="courses ladder">${core(C).map(crs).join('')}</div>
      <h3 class="adv-h">${LL('进阶 · 管理岗位', 'Advanced · Manager role')}<small>${grad ? LL('已解锁：学会安排人手、时间和经费', 'Unlocked: learn to plan people, time and money') : LL('拿到结业证书后解锁', 'Unlocks once you have your certificate')}</small></h3>
      <div class="courses adv">${crs(C[CORE], CORE)}</div>
      <p class="fine">${LL('游戏里的岗位是模拟的。现实中，每升一级都要经过多年的学习、培训和考核。', 'The roles in this game are pretend. In real life, each step up takes years of study, training and tests.')}</p>`;
    if (which === 'file') return `
      <div class="persona"><small>${LL('职业性格', 'Personality')}</small><b>${job.type[0]}</b><span>${LL(`适合${job.type[1]}的你`, `Suits you if you ${job.type[1]}`)}</span></div>
      <h3>${LL('核心本领', 'Key skills')}</h3>
      <div class="abil">${job.abilities.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
      <h3>${LL(`${job.job}的一天`, `A day as ${aan(job.job)}`)}</h3>
      <ol class="day">${job.day.map(([h, w]) => `<li><time>${h}</time><span>${w}</span></li>`).join('')}</ol>
      <h3>${LL(`现实中，怎样成为一名${job.job}？`, `How do you become ${aan(job.job)} in real life?`)}</h3>
      <ol class="path">${job.path.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ol>
      <h3>${LL('现在就能练的科目', 'Subjects you can practise now')}</h3>
      <div class="abil subj">${job.subjects.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>`;
    const seen = book('asked')[job.id] || [];
    return `
      <h3>${LL(`问问${M.name}：点一个问题`, `Ask ${M.name}: tap a question`)}</h3>
      <div class="askq">${job.ask.map(([q], k) => `<button class="aq${seen.includes(k) ? ' seen' : ''}" data-k="${k}">${q}</button>`).join('')}</div>
      <p class="fine">${LL('第一次提出每个问题，+2 梦想值。好奇心是了解职业的第一步！', 'Each question you ask for the first time earns +2 Dream Points. Curiosity is the first step to getting to know a job!')}</p>`;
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
        $('#jSayT', body).innerHTML = `<em class="q">“${job.ask[k][0]}”</em>${job.ask[k][1]}${fresh ? ` <i class="plus">${LL('+2 梦想值', '+2 Dream Points')}</i>` : ''}`;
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
          <p class="kicker">${job.place} · ${LL('职业培训中心', 'Career Training Centre')}</p>
          <h2>${job.job}</h2>
          <p class="lead">${job.intro}</p>
          ${mentorHTML(M.hello)}
          <div class="tabs" role="tablist">${[['course', LL('培训课程', 'Courses')], ['file', LL('职业档案', 'Job File')], ['ask', LL('问问前辈', 'Ask')]].map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}</div>
          <div id="jPane">${pane(tab)}</div>
          <div class="row">
            ${inside ? '' : `<button class="btn lime go-arrow" id="jStart">${!all ? (nextI === 0 ? LL('开始培训', 'Start training') : LL(`继续第 ${nextI + 1} 课`, `Continue lesson ${nextI + 1}`)) : adv ? LL('从第 1 课重新培训', 'Train again from lesson 1') : LL('挑战主管课', 'Try the supervisor course')}</button>`}
            ${all ? `<button class="btn ghost" id="jCert">${LL('查看结业证书', 'View certificate')}</button>` : ''}
            <button class="btn ${inside ? 'lime' : 'ghost'}" id="jLater">${inside ? LL('回到大楼', 'Back to building') : LL('下次再来', 'Come back later')}</button>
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
        <p class="kicker">${lname(i)} · ${c.tag} · ${LL('岗位：', 'Role: ')}${c.rank}</p>
        <h2>${c.name}</h2>
        <div class="lesson-body"><div class="learn"><b>${LL('真实工作中', 'In the real job')}</b><p>${c.learn}</p></div>
        <div class="mission"><b>${qd ? LL('练习任务', 'Your task') : LL('先上岗小测，再实操练习', 'First a quick quiz, then hands-on practice')}</b>${c.task}</div></div>
        <div class="row"><button class="btn lime go-arrow" id="lGo">${qd ? LL('开始练习', 'Start practice') : LL('上岗小测', 'Quick quiz')}</button><button class="btn ghost" id="lBack">${inside ? LL('先不上岗', 'Not now') : LL('返回课程表', 'Back to courses')}</button></div>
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
        <p class="kicker">${lname(i)} · ${LL('上岗小测', 'Quick quiz')} · ${c.rank}</p>
        <h2 class="qz-q">${Q.q}</h2>
        <div class="qz-opts">${order.map((k, n) => `<button class="qz-opt" data-k="${k}"><i>${n + 1}</i><span>${Q.opts[k]}</span></button>`).join('')}</div>
        <p class="g-hint" id="qHint">${LL(`想一想，真正的${job.job}会怎么做？`, `Think: what would a real ${job.job} do?`)}</p>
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
        if (!qs[i]) { qs[i] = true; state.points += 3; plus = LL(' +3 梦想值', ' +3 Dream Points'); }
        save();
      } else { sfx.bad(); shake(opts.find(b => +b.dataset.k === k)); }
      hint.innerHTML = LL(`${ok ? `<b class="okc">答对了！${plus}</b>` : `<b class="noc">正确答案是“${Q.opts[Q.a]}”。</b>`}${Q.why} <button class="btn small" id="qGo">${ok ? '开始实操练习' : '记住了，开始实操'}</button>`, `${ok ? `<b class="okc">Correct!${plus}</b>` : `<b class="noc">The answer is “${Q.opts[Q.a]}”.</b>`} ${Q.why} <button class="btn small" id="qGo">${ok ? 'Start practice' : 'Got it, start practice'}</button>`);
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
    const titles = ['', LL('完成练习！', 'Practice done!'), LL('练得不错！', 'Well done!'), LL('满分通过！', 'Perfect score!')];
    screen(`
      <div class="lesson done">
        ${track(i)}
        ${starRow(stars, 'big')}
        <h2>${lname(i)} · ${titles[stars]}</h2>
        ${promoted ? `<p class="promo${boss ? ' boss' : ''}"><small>${boss ? LL('晋升管理岗位', 'Promoted to manager') : LL('岗位晋升', 'Promotion')}</small>${LL(`你已胜任「${C[i].rank}」`, `You're now ${aan(C[i].rank)}!`)}</p>` : ''}
        <p class="gain">${LL(`+${gain} 梦想值${bonus ? '（含晋升奖励 20）' : ''}${upgraded && !last ? ` · 结业成绩提升为「${GRADE[upgraded]}」` : ''}`, `+${gain} Dream Points${bonus ? ' (with a 20-point promotion bonus)' : ''}${upgraded && !last ? ` · Certificate grade up to “${GRADE[upgraded]}”` : ''}`)}</p>
        <div class="lesson-body"><div class="learn"><b>${LL('这一课要记住', 'Remember')}</b><p>${C[i].recap}</p></div>
        ${boss ? '' : `<div class="mission"><b>${LL(`${last ? '领证后可挑战' : '下一课'} · ${C[i + 1].name} · ${C[i + 1].rank}岗位`, `${last ? 'After your certificate' : 'Next lesson'} · ${C[i + 1].name} · ${C[i + 1].rank}`)}</b>${C[i + 1].task}</div>`}</div>
        <div class="row">
          ${boss ? `<button class="btn lime go-arrow" id="lNext">${LL('查看结业证书', 'View certificate')}</button>` : last ? `<button class="btn lime go-arrow" id="lNext">${LL('领取结业证书', 'Get your certificate')}</button>` : `<button class="btn lime go-arrow" id="lNext">${inside ? LL(`去下一个岗位：${C[i + 1].rank}`, `Next station: ${C[i + 1].rank}`) : LL(`进入第 ${i + 2} 课`, `Go to lesson ${i + 2}`)}</button>`}
          <button class="btn ghost" id="lAgain">${LL('再练一次', 'Practise again')}</button>
          <button class="btn ghost" id="lMenu">${inside ? LL('回到大楼', 'Back to building') : LL('课程表', 'Courses')}</button>
        </div>
      </div>`);
    on('#lNext', () => (boss ? certificate(null) : last ? certificate({ gain: upgraded ? (upgraded - prev) * 20 : 0, fresh: prev === 0 && upgraded }) : inside ? close({ go: i + 1 }) : lesson(i + 1)));
    on('#lAgain', () => practice(i));
    on('#lMenu', inside ? close : intro);
  }

  // after the certificate: would the child like this job one day?
  const LIKES = [[3, LL('很想以后试试', "I'd love to try it")], [2, LL('还挺有意思', "It's quite fun")], [1, LL('我更喜欢别的', 'I prefer something else')]];
  const reflectMore = v => v === 1
    ? `<p class="rf-say">${LL('没关系！试过才知道自己喜欢什么。星球上还有别的培训中心，去看看吧。', "That's OK! Trying things is how you find out what you like. There are other training centres on the planet. Go and explore!")}</p>`
    : `<p class="rf-say">${LL(`${v === 3 ? `${M.name}：太好了！` : `${M.name}：有兴趣就是好的开始。`}从现在起，可以多练练这些科目：`, `${v === 3 ? `${M.name}: Wonderful!` : `${M.name}: Being interested is a great start.`} From now on, you can practise these subjects:`)}</p>
       <div class="abil subj">${job.subjects.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>`;

  function certificate(news) {
    const t = tr(), g = gradeOf(core(t)), like = book('like')[job.id] || 0, adv = t[CORE] > 0;
    if (news) sfx.win(); else sfx.page();
    screen(`
      <div class="result">
        ${track('cert')}
        ${news ? starRow(g, 'big') : ''}
        <div class="cert" style="--jc:${job.color}">
          <p class="cert-k">${LL('梦想星球 · 职业体验培训', 'Dream Planet · Career Experience Training')}</p>
          <h2>${LL('结业证书', 'Graduation Certificate')}</h2>
          <p class="cert-txt">${LL(`<b>${esc(state.name)}</b> 同学：<br>完成了「${job.place}」<b>${job.job}</b>职业培训的全部课程，<br>经考核，成绩评定为`, `This is to certify that <b>${esc(state.name)}</b><br>has finished every lesson of the <b>${job.job}</b> training at ${job.place},<br>with the grade`)}</p>
          <p class="grade">${GRADE[g]}</p>
          <ul class="cert-list">${core(C).map((c, i) => `<li><span>${LL(`第 ${i + 1} 课 · ${c.name}`, `Lesson ${i + 1} · ${c.name}`)}<small>${c.rank}</small></span>${starRow(t[i])}</li>`).join('')}${adv ? `<li class="adv"><span>${LL(`进阶 · ${C[CORE].name}`, `Advanced · ${C[CORE].name}`)}<small>${C[CORE].rank}</small></span>${starRow(t[CORE])}</li>` : ''}</ul>
          <div class="cert-foot"><span>${today()}<br>${LL('职业性格：', 'Personality: ')}${job.type[0]}</span><i class="seal"><b>${job.place}</b><em>${LL('培训中心', 'Training Centre')}</em></i></div>
        </div>
        ${news && news.gain ? `<p class="gain">${LL(`结业奖励 +${news.gain} 梦想值`, `Graduation reward +${news.gain} Dream Points`)}${news.fresh ? ` · ${HOME_TXT.newLight}` : ''}</p>` : ''}
        <div class="chips">${job.skills.map(s => `<span class="chip${news ? ' up' : ''}" style="--sc:${SK[s].color}">${SK[s].name}${news ? ' ↑' : ''}</span>`).join('')}</div>
        <div class="reflect">
          <h3>${LL(`${job.job}，会是你未来的工作吗？`, `Could you be ${aan(job.job)} one day?`)}</h3>
          <div class="likes">${LIKES.map(([v, n]) => `<button class="like${like === v ? ' on' : ''}" data-v="${v}" aria-pressed="${like === v}">${n}</button>`).join('')}</div>
          <div id="rfMore">${like ? reflectMore(like) : ''}</div>
        </div>
        <p class="outro">${job.outro}</p>
        ${adv ? '' : `<div class="mission adv-tease"><b>${LL(`进阶 · ${C[CORE].name} · ${C[CORE].rank}岗位`, `Advanced · ${C[CORE].name} · ${C[CORE].rank}`)}</b>${C[CORE].task}</div>`}
        <div class="row">${adv ? '' : `<button class="btn lime go-arrow" id="rAdv">${inside ? LL('去主管岗位', 'Go to the supervisor station') : LL('挑战主管课', 'Try the supervisor course')}</button>`}<button class="btn" id="rBack">${inside ? LL('回到大楼', 'Back to building') : LL('回到星球', 'Back to the planet')}</button>${inside ? '' : `<button class="btn ghost" id="rMenu">${LL('课程表', 'Courses')}</button>`}</div>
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
  $('#mTitle').innerHTML = `<i class="jb" style="--jc:${job.color}">${ICONS[job.id]}</i><span class="mt-place">${job.place} · </span>${LL(`${job.job}职业测试`, `${job.job} Career Test`)}`;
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
        <div class="mentor small">${face(M.kind, M.fur, true)}<div class="say"><b>${M.name}</b><span>${LL(`第 ${i + 1} 题，共 ${N} 题。答对 ${PASS} 题就算通过！`, `Question ${i + 1} of ${N}. Get ${PASS} right to pass!`)}</span></div></div>
        ${dots()}
        <p class="kicker">${LL(`出自：${Q.src}`, `From: ${Q.src}`)}</p>
        <h2 class="qz-q">${Q.q}</h2>
        <div class="qz-opts">${order.map((k, n) => `<button class="qz-opt" data-k="${k}"><i>${n + 1}</i><span>${Q.opts[k]}</span></button>`).join('')}</div>
        <p class="g-hint" id="tHint">${LL('想一想你在大楼里看到、听到的。', 'Think about what you saw and heard in the building.')}</p>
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
      hint.innerHTML = LL(`${ok ? '<b class="okc">答对了！</b>' : `<b class="noc">正确答案是“${Q.opts[Q.a]}”。</b>`}${Q.why} <button class="btn small" id="tNext">${i + 1 < N ? '下一题' : '看成绩'}</button>`, `${ok ? '<b class="okc">Correct!</b>' : `<b class="noc">The answer is “${Q.opts[Q.a]}”.</b>`} ${Q.why} <button class="btn small" id="tNext">${i + 1 < N ? 'Next question' : 'See results'}</button>`);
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
        <h2>${pass ? LL('职业测试通过！', 'Career test passed!') : LL('差一点点！', 'So close!')}<small>${LL(`答对 ${right} / ${N} 题`, `${right} / ${N} correct`)}</small></h2>
        <div class="mentor">${face(M.kind, M.fur, pass)}<div class="say"><b>${M.name} · ${M.role}</b><span>${pass
          ? LL(`太棒了，${esc(state.name)}！你已经了解了这里的工作。现在，穿上工作服，去各个岗位上班吧！`, `Brilliant, ${esc(state.name)}! You know what the work here is about. Now put on your uniform and go to work at each station!`)
          : LL(`别灰心！答错的题，回到大楼里再看一看展板、问一问同事，就能找到答案。`, "Don't give up! For the ones you missed, look at the info boards and ask your colleagues in the building again, and you'll find the answers.")}</span></div></div>
        ${pass && reward ? `<p class="gain">${LL(`通过奖励 +${reward} 梦想值 · 解锁全部岗位`, `Pass reward +${reward} Dream Points · All work stations unlocked`)}</p>` : ''}
        ${miss.length ? `<div class="learn"><b>${pass ? LL('这几题可以再看看', 'Worth another look') : LL('回去找找这些答案', 'Go and find these answers')}</b><p>${miss.map(q => LL(`· ${q.q}（${q.src}）`, `· ${q.q} (${q.src})`)).join('<br>')}</p></div>` : ''}
        <div class="row">${pass ? `<button class="btn lime go-arrow" id="tGo">${LL('去第一个岗位上班', 'Go to the first work station')}</button>` : `<button class="btn lime" id="tAgain">${LL('马上再考一次', 'Try again now')}</button>`}<button class="btn ghost" id="tBack">${LL('回到大楼', 'Back to building')}</button></div>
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
// for the careers of other planets (js/egypt/careers/*.play.js): the course table to add to, and the shared drills
export { COURSES, orderDrill, judgeDrill, planDrill, pickDrill, spotDrill, score, shake, peek, readTime, aan, $, shuffle, esc, svgEl };
