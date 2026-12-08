// The solar engineer at Benban Solar Park, in the desert near Aswan.
import { LL } from '../../i18n.js';

export const job = {
  id: 'solar', job: LL('太阳能工程师', 'Solar Engineer'), place: LL('本班太阳能公园', 'Benban Solar Park'), color: '#e39a14',
  skills: ['plan', 'logic', 'hands'],
  icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="15" cy="13" r="6" fill="#fff"/><path d="M15 2v3M15 21v3M4 13h3M23 13h3M7 5l2 2M21 19l2 2M7 21l2-2M21 7l2-2" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M14 42l6-17h23l-6 17z" fill="#fff"/><path d="M25 25l-6 17M33 25l-6 17M17 33h23" stroke="#e39a14" stroke-width="2"/></svg>',
  intro: LL('设计、建造和维护太阳能电站，把沙漠里的阳光变成干净的电。', 'Designs, builds and looks after solar power plants, turning desert sunshine into clean electricity.'),
  path: [
    [LL('大学', 'University'), LL('学电气工程或能源工程', 'Study electrical or energy engineering')],
    [LL('现场实习', 'Site training'), LL('在电站跟着师傅装板、接线、巡检，学会安全规定', 'On a solar plant, fit panels, connect wires and do inspections with experienced engineers, and learn the safety rules')],
    [LL('注册工程师', 'Chartered engineer'), LL('积累经验、通过考核，就能设计和负责整座电站', 'Build up experience and pass assessments to design and run whole power plants')],
  ],
  outro: LL('本班太阳能公园是世界上最大的太阳能园区之一：几百万块光伏板一起，给几十万户人家送电。', 'Benban is one of the biggest solar parks in the world: millions of panels together power hundreds of thousands of homes.'),
  mentor: {
    name: LL('瞪羚工程师', 'Engineer Gazelle'), role: LL('本班太阳能公园 · 运维工程师', 'Benban Solar Park · Operations Engineer'), kind: 'deer', fur: '#d9a86b',
    hello: LL('欢迎来到本班太阳能公园！这里是阿斯旺附近的沙漠，一年到头几乎天天都是晴天。我是瞪羚工程师，跑得快，算得也快！今天我们一起把阳光变成电，记得戴好安全帽。',
      "Welcome to Benban Solar Park! We're in the desert near Aswan, where the sun shines almost every day of the year. I'm Engineer Gazelle: quick on my feet and quick with numbers! Today we'll turn sunshine into electricity together. Hard hat on!"),
  },
  type: [LL('阳光捕手', 'Sunshine Catcher'), LL('喜欢科学和机器、会算数、做事先想安全', 'love science and machines, are good with numbers, and always think of safety first')],
  abilities: [
    [LL('选址和角度', 'Siting and angles'), LL('让光伏板正对太阳', 'Point the panels to face the sun')],
    [LL('巡检清洁', 'Inspecting and cleaning'), LL('擦掉沙尘，找出坏了的板子', 'Wipe off dust and find broken panels')],
    [LL('安全接线', 'Safe wiring'), LL('按图纸接线，先断电再动手', 'Wire to the drawing, and switch off before you touch')],
    [LL('电网调度', 'Grid planning'), LL('白天存电，晚上用电', 'Store power in the day to use at night')],
  ],
  day: [
    ['06:00', LL('太阳升起，查看电站开始发电的数据', 'The sun rises: check the plant is starting to make power')],
    ['08:00', LL('开着清洗车，给一排排光伏板除沙尘', 'Drive the cleaning truck along the rows to clear off sand and dust')],
    ['13:00', LL('在控制室看数据，找出发电少的那一排', 'In the control room, use the data to find a row making less power')],
    ['17:00', LL('安排晚上的电池供电，写交班记录', 'Plan the batteries for the night and write the shift log')],
  ],
  subjects: [
    [LL('科学', 'Science'), LL('弄懂光、电和电路', 'Understand light, electricity and circuits')],
    [LL('数学', 'Maths'), LL('算角度、算发电量', 'Work out angles and how much power is made')],
    [LL('地理', 'Geography'), LL('了解太阳、气候和沙漠', 'Learn about the sun, the climate and deserts')],
  ],
  ask: [
    [LL('为什么在沙漠里建太阳能电站？', 'Why build solar plants in the desert?'), LL('阳光又强又多，很少下雨，地方也大，不用和农田抢地。', "The sunshine is strong and plentiful, it hardly ever rains, and there's lots of space that farms don't need.")],
    [LL('沙子会不会把板子弄脏？', 'Does the sand make the panels dirty?'), LL('会！一层沙尘就能让发电变少，所以要经常清洁，有的电站还用机器人来擦。', 'Yes! A layer of dust means less power, so the panels are cleaned often. Some plants even use robots to wipe them.')],
    [LL('晚上没有太阳怎么办？', 'What happens at night?'), LL('白天多发的电可以存进大电池，晚上再放出来；电网里也有别的电站帮忙。', 'Extra power from the day can be stored in big batteries for the night, and other power stations on the grid help too.')],
    [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('学好数学和科学，试试用小太阳能板做一个小风扇或者小车！', 'Do well in Maths and Science, and try making a little fan or car with a small solar panel!')],
  ],
};
