// Which planet is being played: Singapore (the first) or Egypt. Set with ?planet=sg or ?planet=eg, otherwise the one
// visited last on this device. The Wonder Door switches planets by reloading the page, so each world is built once.
const KEY = 'dream-planet-planet';
export const READY = ['sg', 'eg'];
const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
const asked = new URLSearchParams(location.search).get('planet');
export const PLANET = READY.includes(asked) ? asked : READY.includes(read()) ? read() : 'sg';
export const EGYPT = PLANET === 'eg';
try { localStorage.setItem(KEY, PLANET); } catch (e) { /* storage unavailable: the URL still carries it */ }

// arriving through the Wonder Door: the explorer steps straight out of the door, no title screen
const FROM = 'dream-planet-door';
export function setPlanet(id) {
  try { localStorage.setItem(KEY, id); sessionStorage.setItem(FROM, PLANET); } catch (e) { /* ignore */ }
  const u = new URL(location.href);
  u.searchParams.set('planet', id);
  location.replace(u.href);
}
// the planet the explorer just came from through the door (read once), or null
export const CAME_FROM = (() => {
  try { const v = sessionStorage.getItem(FROM); sessionStorage.removeItem(FROM); return v; } catch (e) { return null; }
})();
