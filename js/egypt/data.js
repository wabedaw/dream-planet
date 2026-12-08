// The Egypt planet's careers, landmarks and the people you can chat to outdoors (loaded by ../data.js on Egypt only).
import { LL } from '../i18n.js';
import { NPC_AT, thph } from './layout.js';
import { job as canal } from './careers/canal.js';
import { job as dig } from './careers/dig.js';
import { job as farm } from './careers/farm.js';
import { job as museum } from './careers/museum.js';
import { job as reef } from './careers/reef.js';
import { job as scribe } from './careers/scribe.js';
import { job as solar } from './careers/solar.js';
import { job as vet } from './careers/vet.js';

// in the order the quest suggests them, a tour of the country: start next door at the museum, out to the Suez Canal,
// along the coast to Alexandria and Siwa, then up the Nile through Middle Egypt to Luxor, the Red Sea and Aswan
export const JOBS = [museum, canal, scribe, farm, vet, dig, reef, solar];

export const ICONS = {
  ...Object.fromEntries(JOBS.map(j => [j.id, j.icon])),
  // the career obelisks (in place of Singapore's Supertree) and the felucca (in place of the bus)
  tree: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M19 40V13l5-8 5 8v27z" fill="#fff"/><path d="M19 13h10l-5-8z" fill="#ffd76a"/><rect x="13" y="39" width="22" height="5" rx="1.5" fill="#fff"/></svg>',
  bus: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 31h38l-7 9H12z" fill="#fff"/><path d="M25 4v26" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M23 7L9 28h14z" fill="#fff"/><path d="M27 11l11 17H27z" fill="#fff" opacity=".85"/></svg>',
};

export const LANDMARKS = [
  { id: 'pyramids', name: LL('吉萨金字塔', 'Pyramids of Giza'), color: '#d9a441', fact: LL('最大的胡夫金字塔大约 4500 年前建成，用了两百多万块石头。在将近 4000 年里，它都是世界上最高的建筑。', 'The biggest, the Great Pyramid of Khufu, was finished about 4,500 years ago from more than two million stone blocks. For nearly 4,000 years it was the tallest building in the world.') },
  { id: 'sphinx', name: LL('狮身人面像', 'Great Sphinx'), color: '#c79a52', fact: LL('狮子的身体、人的脸，是直接在山岩上雕出来的。它长约 73 米，一直望着东方太阳升起的地方。', "A lion's body with a human face, carved straight out of the rock of the hill. It is about 73 metres long and looks east, towards the sunrise.") },
  { id: 'citadel', name: LL('开罗城堡', 'Cairo Citadel'), color: '#8a6d4a', fact: LL('城堡建在开罗的山坡上。里面的穆罕默德·阿里清真寺有大圆顶和两座又细又高的宣礼塔，城里很多地方都能看到。', 'The Citadel stands on a hill in Cairo. Inside, the Muhammad Ali Mosque, with its big domes and two tall, slim minarets, can be seen from all over the city.') },
  { id: 'tower', name: LL('开罗塔', 'Cairo Tower'), color: '#3f8f8a', fact: LL('187 米高，塔身的格子像一朵莲花。站在塔顶能看到尼罗河，天气好时还能看到远处的金字塔。', 'It is 187 metres tall, with a lattice shaped like a lotus flower. From the top you can see the Nile, and on a clear day the pyramids far away.') },
  { id: 'bazaar', name: LL('汗·哈利利市场', 'Khan el-Khalili'), color: '#c45a3b', fact: LL('开罗有几百年历史的老市场。小巷里卖香料、铜灯和手工艺品，到处挂着五颜六色的灯。', 'A market in Cairo that is hundreds of years old. Its little lanes sell spices, brass lamps and crafts, and colourful lanterns hang everywhere.') },
  { id: 'qaitbay', name: LL('盖贝依城堡', 'Citadel of Qaitbay'), color: '#b8a27a', fact: LL('城堡建在亚历山大的海边，正好在古代“亚历山大灯塔”原来的位置。那座灯塔是古代世界七大奇迹之一。', 'The fort stands by the sea in Alexandria, on the very spot where the ancient Lighthouse of Alexandria stood. That lighthouse was one of the Seven Wonders of the Ancient World.') },
  { id: 'karnak', name: LL('卡纳克神庙', 'Karnak Temple'), color: '#b5833e', fact: LL('古埃及最大的神庙群。大柱厅里有 134 根巨大的石柱，走进去像走进一片石头森林。', 'The biggest temple complex of ancient Egypt. Its Great Hypostyle Hall has 134 huge stone columns: walking in feels like entering a forest of stone.') },
  { id: 'memnon', name: LL('门农巨像', 'Colossi of Memnon'), color: '#a77b4f', fact: LL('两座坐着的石像，每座高约 18 米，已经在尼罗河西岸守了三千多年。', 'Two seated stone giants, each about 18 metres tall, have guarded the west bank of the Nile for more than 3,000 years.') },
  { id: 'philae', name: LL('菲莱神庙', 'Philae Temple'), color: '#c9a06a', fact: LL('修建阿斯旺的大坝时，为了不让神庙被水淹没，人们把它一块一块拆下来，搬到旁边的小岛上重新建好。', "When the dams at Aswan were built, the temple was taken apart block by block and rebuilt on a nearby island, so the water wouldn't drown it.") },
  { id: 'nubian', name: LL('努比亚村', 'Nubian Village'), color: '#3f8fd0', fact: LL('尼罗河西岸的努比亚人家，房子刷成蓝色、黄色和粉色，画着花纹，屋顶是圆圆的拱顶。', 'Nubian homes on the west bank of the Nile are painted blue, yellow and pink with patterns, and topped with rounded domes and vaults.') },
  { id: 'dam', name: LL('阿斯旺高坝', 'Aswan High Dam'), color: '#5a7d9a', fact: LL('大坝拦住尼罗河，造出了巨大的纳赛尔湖。它能防洪、给农田供水，还能发电。', 'The dam holds back the Nile to make the huge Lake Nasser. It stops floods, waters farms and makes electricity.') },
  { id: 'abusimbel', name: LL('阿布辛拜勒神庙', 'Abu Simbel'), color: '#d08a4a', fact: LL('门口坐着四尊约 20 米高的拉美西斯二世像。每年有两天，阳光会一直照进神庙最深处。它也被整个搬到了高处，躲开上涨的湖水。', 'Four statues of Ramesses II, about 20 metres tall, sit at its entrance. On two days each year, sunlight reaches all the way to the back of the temple. It too was moved, piece by piece, up away from the rising lake.') },
  { id: 'white', name: LL('白沙漠', 'White Desert'), color: '#b9b2a0', fact: LL('风沙把白色的石灰岩吹成了“蘑菇”“小鸡”一样的怪石，远远看去像下过雪。', 'Wind and sand have carved the white chalk rock into shapes like mushrooms and chickens. From far away it looks as if it has snowed.') },
  { id: 'siwa', name: LL('锡瓦绿洲', 'Siwa Oasis'), color: '#5f9a4a', fact: LL('沙漠中间的一片绿洲，有泉水、盐湖和几十万棵椰枣树。老城是用盐块和泥砌成的。', 'A green oasis in the middle of the desert, with springs, salt lakes and hundreds of thousands of date palms. Its old town was built from blocks of salt and mud.') },
  { id: 'reef', name: LL('红海珊瑚礁', 'Red Sea Reef'), color: '#e0607e', fact: LL('红海的水又暖又清，珊瑚礁里住着上千种鱼，是世界上最美的海底花园之一。', 'The Red Sea is warm and clear, and over a thousand kinds of fish live on its coral reefs. It is one of the most beautiful underwater gardens in the world.') },
  { id: 'suez', name: LL('苏伊士运河', 'Suez Canal'), color: '#3c7fb4', fact: LL('一条人工挖成的大运河，连起地中海和红海。轮船走这里，就不用绕过整个非洲了。', 'A huge canal dug by people to join the Mediterranean and the Red Sea, so ships no longer have to sail all the way round Africa.') },
];

const NPC = (id, name, where, look, lines) => ({ id, name, at: thph(NPC_AT[where]), look, lines });
export const NPCS = [
  NPC('骆驼向导阿里', LL('骆驼向导阿里', 'Camel Guide Ali'), 'camel', // i18n-ok: the first argument is a save key, not shown
    { skin: 3, hair: 'short', hairColor: 0, outfit: '#f2efe6', pants: '#e9e2cf', bag: '#c8742c', extra: 0, head: 'turban', hat: '#ffffff' }, [
      LL('骆驼的驼峰里存的是脂肪，不是水！走长路时，脂肪能变成能量。', "A camel's hump stores fat, not water! On long journeys the fat turns into energy."),
      LL('骆驼有长长的睫毛，鼻孔还能关上，所以不怕风沙。', 'Camels have long eyelashes and can close their nostrils, so blowing sand doesn\'t bother them.'),
      LL('大金字塔的四个面，几乎正对着东、南、西、北。古埃及人是看星星来定方向的。', 'The four sides of the Great Pyramid face almost exactly north, south, east and west. The ancient Egyptians used the stars to find directions.'),
    ]),
  NPC('帆船船长哈桑', LL('帆船船长哈桑', 'Felucca Captain Hassan'), 'captain', // i18n-ok: save key
    { skin: 3, hair: 'short', hairColor: 0, outfit: '#3f6fa8', pants: '#e9e2cf', bag: '#f2efe6', extra: 0, head: 'turban', hat: '#e9e2cf' }, [
      LL('尼罗河从南往北流。船往北走，顺着水漂；往南走，就靠北风吹帆。', 'The Nile flows from south to north. Boats drift north with the current, and sail south with the north wind in their sails.'),
      LL('尼罗河是世界上最长的河之一，大约有 6650 公里长。', 'The Nile is one of the longest rivers in the world, about 6,650 kilometres long.'),
      LL('从前尼罗河每年夏天涨水，退水后留下肥沃的黑泥，所以古埃及人把自己的国家叫做“黑土地”。', 'Long ago the Nile flooded every summer and left rich black mud behind, so the ancient Egyptians called their land Kemet, the Black Land.'),
    ]),
  NPC('热气球驾驶员莎拉', LL('热气球驾驶员莎拉', 'Balloon Pilot Sara'), 'pilot', // i18n-ok: save key
    { skin: 2, hair: 'long', hairColor: 0, outfit: '#e85d75', pants: 0, bag: '#ffc93c', extra: 0, head: 'cap', hat: '#f2b632' }, [
      LL('热气球靠加热里面的空气飞起来：热空气比冷空气轻。', 'A hot-air balloon flies because the air inside is heated, and hot air is lighter than cold air.'),
      LL('我们天刚亮就起飞，那时候的风最小、最安全。', "We take off just after dawn, when the wind is calmest and it's safest."),
      LL('从天上往下看，尼罗河两边是一条绿色的田，再往外就全是沙漠了。', 'From up in the sky you see a green strip of fields along the Nile, and beyond it, nothing but desert.'),
    ]),
  NPC('香料店的法蒂玛', LL('香料店的法蒂玛', 'Fatma the Spice Seller'), 'spice', // i18n-ok: save key
    { skin: 2, hair: 'none', hairColor: 0, outfit: '#7a4fa0', pants: 1, bag: '#e9a21f', extra: 0, head: 'tudung', hat: '#e9a21f' }, [
      LL('这是孜然，那是红红的木槿花茶，埃及人叫它“卡尔卡德”。', "This is cumin, and that's red hibiscus tea. Egyptians call it karkadeh."),
      LL('埃及有一道家家都爱的菜叫“库莎丽”：米饭、扁豆、通心粉，再浇上番茄酱和炸洋葱。', 'A dish every family loves in Egypt is koshari: rice, lentils and pasta topped with tomato sauce and crispy fried onions.'),
      LL('在市场里买东西可以讲价，但一定要有礼貌、面带微笑！', 'You can bargain in the market, but always be polite and smile!'),
    ]),
  NPC('椰枣农夫优素福', LL('椰枣农夫优素福', 'Date Farmer Youssef'), 'farmer', // i18n-ok: save key
    { skin: 3, hair: 'short', hairColor: 0, outfit: '#5f9a4a', pants: '#e9e2cf', bag: '#f2efe6', extra: 0, head: 'turban', hat: '#f2efe6' }, [
      LL('椰枣树要长好几年才结果，之后一棵树一年能结好多公斤椰枣。', 'A date palm takes several years to bear fruit. After that, one tree can give many kilograms of dates a year.'),
      LL('锡瓦有很多泉水，最有名的一个叫“克娄巴特拉泉”。', "Siwa has lots of springs. The most famous is called Cleopatra's Spring."),
      LL('绿洲的水是从很深的地下冒出来的，非常珍贵，一滴都不能浪费。', 'The oasis water comes up from deep underground. It is very precious, so we never waste a drop.'),
    ]),
];
