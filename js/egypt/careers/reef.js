// The marine biologist at the Red Sea Marine Station.
import { LL } from '../../i18n.js';

export const job = {
  id: 'reef', job: LL('海洋生物学家', 'Marine Biologist'), place: LL('红海海洋研究站', 'Red Sea Marine Station'), color: '#1f8fb0',
  skills: ['curious', 'focus', 'logic'],
  icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 24c6-9 18-12 28-6l9-7v26l-9-7C23 36 11 33 5 24z" fill="#fff"/><circle cx="14" cy="22" r="2.6" fill="#1f8fb0"/><path d="M22 17c2 4 2 10 0 14" stroke="#1f8fb0" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  intro: LL('研究海洋里的生物和它们的家，保护珊瑚礁和海洋动物。', 'Studies the living things of the sea and their homes, and helps protect coral reefs and sea animals.'),
  path: [
    [LL('大学', 'University'), LL('读海洋生物学或生物学，学会游泳和潜水', 'Study marine biology or biology, and learn to swim and dive')],
    [LL('野外实习', 'Fieldwork'), LL('跟着研究船出海，在珊瑚礁上做调查', 'Go out on a research boat and survey coral reefs')],
    [LL('研究生', 'Further study'), LL('选一种生物或一个问题深入研究，比如珊瑚为什么会白化', 'Choose one creature or question to study deeply, like why corals bleach')],
  ],
  outro: LL('海洋生物学家不只在水下工作：一半的时间在实验室和电脑前分析数据、写报告，把发现告诉大家。', 'Marine biologists do not only work underwater: much of the time they are in the lab or at the computer, studying data, writing reports and sharing what they find.'),
  mentor: {
    name: LL('海龟博士', 'Dr Turtle'), role: LL('红海海洋研究站 · 珊瑚礁研究员', 'Red Sea Marine Station · Coral Reef Scientist'), kind: 'turtle', fur: '#7fb48a',
    hello: LL('你好，我是海龟博士！海龟的祖先在大海里游了一亿多年，我见过好多珊瑚礁的故事。红海的水又暖又清，是研究珊瑚的好地方。穿好潜水服，我们一起去看看海底的“城市”吧！',
      "Hello, I'm Dr Turtle! Sea turtles' ancestors have swum the oceans for over 100 million years, and I've seen many coral reef stories. The Red Sea is warm and clear, a perfect place to study corals. Wetsuit on, let's go and visit the city under the sea!"),
  },
  type: [LL('海洋守护者', 'Ocean Guardian'), LL('喜欢动物和大海，爱观察，做事有条理', 'love animals and the sea, enjoy watching closely and work in an orderly way')],
  abilities: [
    [LL('认识物种', 'Identifying species'), LL('认出不同的鱼、珊瑚和海洋动物', 'Recognise different fish, corals and sea creatures')],
    [LL('野外调查', 'Field surveys'), LL('沿着一条调查线数鱼、拍珊瑚，收集数据', 'Count fish and photograph corals along a survey line to collect data')],
    [LL('安全潜水', 'Safe diving'), LL('和潜伴一起下水，检查装备，看好气量', 'Dive with a buddy, check the kit and keep an eye on the air')],
    [LL('保护行动', 'Protecting the sea'), LL('向渔民、游客和学校解释怎样保护海洋', 'Explain to fishers, visitors and schools how to look after the sea')],
  ],
  day: [
    ['07:00', LL('坐研究船出海，检查天气和潜水装备', 'Head out on the research boat; check the weather and the dive kit')],
    ['09:00', LL('潜到珊瑚礁上，沿着调查线数鱼、拍照', 'Dive on the reef to count fish and take photos along a survey line')],
    ['13:00', LL('回实验室，在显微镜下看海水样本', 'Back in the lab, look at seawater samples under the microscope')],
    ['16:00', LL('把数据录进电脑，画出珊瑚礁的“健康地图”', "Enter the data and draw a map of the reef's health")],
  ],
  subjects: [
    [LL('科学', 'Science'), LL('认识生物、食物链和海水的变化', 'Living things, food chains and how seawater changes')],
    [LL('数学', 'Maths'), LL('数数量、做图表、算平均数', 'Count, make charts and work out averages')],
    [LL('体育', 'PE'), LL('游泳要好，潜水要有体力', 'Swim well and stay fit for diving')],
  ],
  ask: [
    [LL('红海为什么叫红海？', 'Why is it called the Red Sea?'), LL('名字从哪里来，大家还在讨论。有一种说法是：海里有时会长出很多红色的小藻类，让海水看起来发红。', 'Nobody knows for sure. One idea is that tiny reddish algae sometimes grow in huge numbers and make the water look red.')],
    [LL('珊瑚是植物还是动物？', 'Is coral a plant or an animal?'), LL('珊瑚是动物！一块珊瑚由成千上万只小小的珊瑚虫组成。它们身体里住着会晒太阳做食物的藻类，所以珊瑚喜欢阳光。', 'Coral is an animal! A coral is made of thousands of tiny polyps. Algae living inside them make food from sunlight, which is why corals love light.')],
    [LL('什么是珊瑚白化？', 'What is coral bleaching?'), LL('海水太热时，珊瑚会把身体里的藻类赶走，变成白色。如果海水很快变凉，珊瑚还能恢复；热得太久，它们就会饿死。', 'When the water gets too hot, corals push out the algae living in them and turn white. If the water cools soon, they can recover; if the heat lasts too long, they starve.')],
    [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('学好游泳，多去水族馆和海边观察，用小本子画下你看到的生物。', 'Learn to swim well, visit aquariums and beaches, and draw the creatures you see in a notebook.')],
  ],
};
