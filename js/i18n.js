// Two languages: English (the default) and Chinese. The choice is kept on this device and can be set with ?lang=en or
// ?lang=zh; switching reloads the page, so every sign, label and line of dialogue is built once in the right language.
const KEY = 'dream-planet-lang';
const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
const asked = new URLSearchParams(location.search).get('lang');
export const LANG = asked === 'zh' || asked === 'en' ? asked : read() === 'zh' ? 'zh' : 'en';
export const EN = LANG === 'en';

// LL('中文', 'English'): the text in the language being played
export const LL = (zh, en) => (EN ? en : zh);

export function setLang(lang) {
  try { localStorage.setItem(KEY, lang); } catch (e) { /* storage unavailable: the URL still carries it */ }
  const u = new URL(location.href);
  u.searchParams.set('lang', lang);
  location.replace(u.href);
}

document.documentElement.lang = EN ? 'en' : 'zh-CN';
