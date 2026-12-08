// Egypt's careers plug into the same buildings, people and lessons as Singapore's: each career's rooms and lessons
// (careers/<id>.play.js) and its people (careers/<id>.people.js) are added to the shared tables here. main.js loads this
// before the world is built, and only on the Egypt planet.
import { COURSES } from '../games.js';
import { LAYOUTS, MENTOR_LOOKS } from '../rooms.js';
import { PEOPLE } from '../people/index.js';
import { JOBS } from './data.js';

const got = await Promise.all(JOBS.map(j => Promise.all([import(`./careers/${j.id}.play.js`), import(`./careers/${j.id}.people.js`)])
  .catch(e => { console.warn(`Egypt career ${j.id} is not ready yet`, e); return null; })));
JOBS.forEach((j, i) => {
  if (!got[i]) return;
  const [play, people] = got[i];
  LAYOUTS[j.id] = play.layout;
  MENTOR_LOOKS[j.id] = play.mentorLook;
  COURSES[j.id] = play.courses;
  PEOPLE[j.id] = people.default;
});
