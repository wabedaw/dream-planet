// The agricultural engineer at the Siwa Oasis Farm.
import { LL } from '../../i18n.js';

export const job = {
  id: 'farm', job: LL('农业工程师', 'Agricultural Engineer'), place: LL('锡瓦绿洲农场', 'Siwa Oasis Farm'), color: '#5f9a3a',
  skills: ['plan', 'hands', 'curious'],
  icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 44V22" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M24 22C18 10 8 11 5 16c8-2 13 1 19 6zM24 22c6-12 16-11 19-6-8-2-13 1-19 6zM24 22c-3-10 3-16 8-18-2 6-4 12-8 18z" fill="#fff"/><path d="M13 44h22" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  intro: LL('用科学和工程帮农民在沙漠里种出更多粮食，同时节约用水、保护土地。', 'Uses science and engineering to help farmers grow more food in the desert while saving water and caring for the soil.'),
  path: [
    [LL('大学', 'University'), LL('读农业工程或农学，学土壤、水和农业机械', 'Study agricultural engineering or agriculture: soil, water and farm machines')],
    [LL('农场实践', 'Farm practice'), LL('到农场和农民一起干活，学会种植和灌溉', 'Work alongside farmers to learn planting and watering')],
    [LL('研究和推广', 'Research and outreach'), LL('试验新的灌溉方法和作物，再教给更多农民', 'Test new ways of watering and new crops, then teach them to more farmers')],
  ],
  outro: LL('在沙漠里种地，最珍贵的是水。好的农业工程师让每一滴水都用在根上，也让土地一代一代都能耕种。', 'In the desert, water is the most precious thing. A good agricultural engineer gets every drop to the roots and keeps the land good for farming for generations.'),
  mentor: {
    name: LL('骆驼工程师', 'Engineer Camel'), role: LL('锡瓦绿洲农场 · 灌溉工程师', 'Siwa Oasis Farm · Irrigation Engineer'), kind: 'camel', fur: '#d2a86e',
    hello: LL('你好，我是骆驼工程师！我在沙漠里走过很多路，最知道水有多宝贵。锡瓦绿洲有很多泉水，种着椰枣树和橄榄树。我们的工作是帮农民用更少的水，种出更多更好的庄稼。戴上草帽，一起下地吧！',
      "Hello, I'm Engineer Camel! I've walked a long way across the desert, so I know how precious water is. Siwa Oasis has lots of springs, with date palms and olive trees. Our job is to help farmers grow more and better crops with less water. Put on your straw hat and let's get to the fields!"),
  },
  type: [LL('沙漠绿手指', 'Desert Green Thumb'), LL('喜欢植物和动手，爱想办法解决实际问题', 'love plants and hands-on work, and like finding ways to solve real problems')],
  abilities: [
    [LL('测土壤', 'Soil testing'), LL('看看土里缺什么、盐多不多', 'Find out what the soil is missing and how salty it is')],
    [LL('设计灌溉', 'Designing irrigation'), LL('用滴灌把水直接送到根部', 'Use drip lines to send water straight to the roots')],
    [LL('照顾作物', 'Crop care'), LL('修剪、授粉、防虫害', 'Prune, pollinate and keep pests away')],
    [LL('收获和加工', 'Harvest and processing'), LL('采摘、晒干、分级、打包', 'Pick, dry, sort and pack')],
  ],
  day: [
    ['06:00', LL('趁凉快去农场，检查滴灌管有没有堵住', "Out to the farm while it's cool to check the drip lines for blockages")],
    ['09:00', LL('测土壤里的水分和盐分，记下数据', 'Measure the water and salt in the soil and record the data')],
    ['13:00', LL('和农民一起给椰枣树授粉，或者修剪橄榄树', 'With the farmers, pollinate the date palms or prune the olive trees')],
    ['16:00', LL('在工作室画新的灌溉图，算算要多少水', 'In the workshop, draw a new watering plan and work out how much water it needs')],
  ],
  subjects: [
    [LL('科学', 'Science'), LL('植物怎样长大，土壤和水有什么秘密', 'How plants grow, and the secrets of soil and water')],
    [LL('数学', 'Maths'), LL('算面积、用水量和收成', 'Work out areas, water use and harvests')],
    [LL('设计与技术', 'Design and technology'), LL('设计水管、水泵和太阳能水泵', 'Design pipes, pumps and solar-powered pumps')],
  ],
  ask: [
    [LL('沙漠里为什么会有绿洲？', 'Why are there oases in the desert?'), LL('沙漠底下藏着很古老的地下水。有的地方水会自己冒出来变成泉水，人们就在泉水旁边种树、盖房子。', 'Deep under the desert there is very old groundwater. In some places it comes up as springs, and people plant trees and build homes around them.')],
    [LL('水多了也不好吗？', 'Can there be too much water?'), LL('会的！浇水太多，水会把地下的盐带上来，土地变咸，庄稼就长不好。所以要按需要浇水，还要把多余的水排走。', 'Yes! Too much water can bring salt up from underground, so the soil turns salty and crops grow badly. So we give plants only the water they need and drain away the extra.')],
    [LL('椰枣树怎样结出椰枣？', 'How do date palms make dates?'), LL('椰枣树分雄树和雌树。农民会爬上雌树，把雄花的花粉放到雌花上，这样才能结出一串串椰枣。', 'Date palms are either male or female. Farmers climb the female trees and put pollen from the male flowers onto the female flowers, so bunches of dates can grow.')],
    [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('在家种一盆植物，记下每次浇了多少水、长高了多少；学好科学和数学。', 'Grow a plant at home and note how much you water it and how much it grows. Do well in Science and Maths.')],
  ],
};
