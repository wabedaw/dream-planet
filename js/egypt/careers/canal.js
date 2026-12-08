// The canal pilot at the Suez Canal Pilot Station.
import { LL } from '../../i18n.js';

export const job = {
  id: 'canal', job: LL('运河引航员', 'Canal Pilot'), place: LL('苏伊士运河引航站', 'Suez Canal Pilot Station'), color: '#2f5d9e',
  skills: ['focus', 'plan', 'logic'],
  icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="11" fill="none" stroke="#fff" stroke-width="4"/><circle cx="24" cy="24" r="3.6" fill="#fff"/><path d="M24 5v38M5 24h38M10.6 10.6l26.8 26.8M37.4 10.6L10.6 37.4" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  intro: LL('登上大轮船给船长当“向导”，带着大船安全地穿过苏伊士运河。', 'Climbs aboard big ships and guides their captains safely through the Suez Canal.'),
  path: [
    [LL('航海学校', 'Maritime academy'), LL('学航海、天气、看海图和驾驶船舶', 'Learn navigation, weather, charts and how to handle a ship')],
    [LL('在船上工作', 'Work at sea'), LL('当驾驶员，一步一步升到船长', "Work as a ship's officer and work your way up to captain")],
    [LL('引航员培训', 'Pilot training'), LL('熟悉运河的每一段，跟着老引航员一起带船', 'Learn every stretch of the canal and guide ships alongside experienced pilots')],
  ],
  outro: LL('船长最了解自己的船，引航员最了解这条运河。两个人一起合作，大船才能安全通过。', 'The captain knows the ship best; the pilot knows the canal best. Working together, they bring the big ship through safely.'),
  mentor: {
    name: LL('萨路基船长', 'Captain Saluki'), role: LL('苏伊士运河引航站 · 高级引航员', 'Suez Canal Pilot Station · Senior Pilot'), kind: 'dog', fur: '#ecd6ae',
    hello: LL('汪！欢迎来到苏伊士运河引航站，我是萨路基船长。萨路基是一种很古老的猎犬，古埃及的画里就有像我们这样的狗。这条运河连起了地中海和红海，每天都有很多大船排队通过。引航员要爬上大船，帮船长把船开得又稳又准。准备好上船了吗？',
      "Woof! Welcome to the Suez Canal Pilot Station. I'm Captain Saluki. Salukis are a very old breed of hound, and dogs like us appear in ancient Egyptian paintings. This canal joins the Mediterranean to the Red Sea, and big ships queue up to sail through every day. Pilots climb aboard to help the captain steer steady and true. Ready to go aboard?"),
  },
  type: [LL('大船向导', 'Ship Guide'), LL('沉着冷静、方向感好，喜欢船和地图', 'stay calm, have a good sense of direction, and love ships and maps')],
  abilities: [
    [LL('读懂运河', 'Knowing the canal'), LL('记住哪里弯、哪里窄、哪里可以会船', 'Remember where it bends, where it narrows and where ships can pass')],
    [LL('操纵大船', 'Ship handling'), LL('告诉舵手往哪边转、开多快', 'Tell the helmsman which way to steer and how fast to go')],
    [LL('无线电沟通', 'Radio talk'), LL('和运河控制中心、拖船清楚地对话', 'Talk clearly by radio with canal control and the tugs')],
    [LL('安全第一', 'Safety first'), LL('看好天气、风和能见度，不对劲就停下来', 'Watch the weather, the wind and how far you can see, and stop if anything is wrong')],
  ],
  day: [
    ['05:00', LL('到引航站报到，看今天的船队名单和天气', "Report to the pilot station; check today's convoy list and the weather")],
    ['06:00', LL('坐引航艇靠近大船，顺着引航梯爬上去', 'Ride the pilot boat out to a big ship and climb up the pilot ladder')],
    ['07:00', LL('在驾驶台上给船长建议航向和速度', 'On the bridge, advise the captain on course and speed')],
    ['12:00', LL('在伊斯梅利亚附近换班，下一位引航员接着带船', 'Hand over near Ismailia; the next pilot takes the ship on')],
  ],
  subjects: [
    [LL('地理', 'Geography'), LL('看地图，认识大海和航线', 'Read maps and learn about seas and shipping routes')],
    [LL('数学', 'Maths'), LL('算速度、距离和时间', 'Work out speed, distance and time')],
    [LL('英语', 'English'), LL('海上的无线电通话常用英语', 'Radio talk at sea is usually in English')],
  ],
  ask: [
    [LL('运河有多长？', 'How long is the canal?'), LL('大约 190 公里。一艘大船从头走到尾，要花大半天。', 'About 190 kilometres. A big ship takes most of a day to sail from one end to the other.')],
    [LL('为什么要引航员？', 'Why does a ship need a pilot?'), LL('运河又长又窄，船长不一定熟悉每一段。引航员天天在这里工作，知道哪里有弯、哪里水浅。', 'The canal is long and narrow, and a captain may not know every stretch. Pilots work here every day and know every bend and every shallow spot.')],
    [LL('运河里有船闸吗？', 'Are there locks in the canal?'), LL('没有！地中海和红海的水面差不多一样高，所以苏伊士运河不需要船闸，船可以一直开过去。', 'No! The Mediterranean and the Red Sea are at about the same level, so the Suez Canal needs no locks and ships sail straight through.')],
    [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('多看地图，学好数学和英语；坐船的时候，观察船员是怎样工作的。', 'Look at lots of maps and do well in Maths and English. When you ride on a boat, watch how the crew work.')],
  ],
};
