// Everyone who works in (or visits) the eight career buildings, keyed by career id. Each language has its own copy of
// the words (Chinese here, English in ./en/); only the one being played is loaded.
import { EN } from '../i18n.js';
import { EGYPT } from '../planet.js';

// (on Egypt these stay unloaded: its careers bring their own people, added by ../egypt/index.js)
const IDS = EGYPT ? [] : ['rocket', 'doctor', 'chef', 'coder', 'eco', 'money', 'hotel', 'curator'];
const mods = await Promise.all(IDS.map(id => import(EN ? `./en/${id}.js` : `./${id}.js`)));

export const PEOPLE = Object.fromEntries(IDS.map((id, i) => [id, mods[i].default]));
