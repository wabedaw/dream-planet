// Progress kept in this browser only.
import { JOBS, SKILLS } from './data.js';
import { LL, EN } from './i18n.js';

const KEY = 'dream-planet-save-v1';
export const state = { look: null, name: LL('小探险家', 'Explorer'), points: 0, best: {}, met: [], lm: [], found: {}, sound: true, music: true, night: false, fireworks: 0 };

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') Object.assign(state, s);
    // the default name follows the language being played
    if (EN && state.name === '小探险家') state.name = 'Explorer'; // i18n-ok
    if (!EN && state.name === 'Explorer') state.name = '小探险家'; // i18n-ok
  } catch (e) { /* storage unavailable: play without saving */ }
}

let timer = 0;
export function save() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }, 150);
}

export function wipe() {
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
}

export const bestOf = id => state.best[id] || 0;
export const doneCount = () => JOBS.filter(j => bestOf(j.id) > 0).length;

// Each skill is fed by the careers that train it; 3 stars in all of them = 100.
export function skillValues() {
  const v = {};
  for (const s of SKILLS) {
    const js = JOBS.filter(j => j.skills.includes(s.id));
    const sum = js.reduce((a, j) => a + bestOf(j.id), 0);
    v[s.id] = Math.round(sum / (js.length * 3) * 100);
  }
  return v;
}

export function topSkill() {
  const v = skillValues();
  let best = null;
  for (const s of SKILLS) if (v[s.id] > 0 && (!best || v[s.id] > v[best.id])) best = s;
  return best;
}
