// The archaeologist at the Valley of the Kings: what the job is, how you get there, a day at work, the mentor.
import { LL } from '../../i18n.js';

export const job = {
  id: 'dig', job: LL('考古学家', 'Archaeologist'), place: LL('帝王谷', 'Valley of the Kings'), color: '#c8742c',
  skills: ['curious', 'focus', 'hands'],
  icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5l11 14-11 13-11-13z" fill="#fff"/><rect x="21.5" y="31" width="5" height="12" rx="2.5" fill="#fff"/><path d="M24 11v15" stroke="#c8742c" stroke-width="2" stroke-linecap="round"/></svg>',
  intro: LL('小心地挖掘、记录和研究古代遗址，从泥土里读出几千年前的故事。', 'Carefully digs, records and studies ancient sites, reading stories from thousands of years ago in the soil.'),
  path: [
    [LL('大学', 'University'), LL('读考古学或历史，学习古代文明和野外工作的方法', 'Study archaeology or history: ancient civilisations and how to work in the field')],
    [LL('田野实习', 'Field school'), LL('跟着考古队去工地，学习画图、拍照，一层一层地挖', 'Join a dig team on site and learn to draw, take photos and dig one layer at a time')],
    [LL('研究生和发掘许可', 'Further study and a dig permit'), LL('读硕士、博士；要带队发掘，还要得到埃及文物部门的批准', "Do a master's degree and a PhD. To lead a dig, you also need permission from Egypt's antiquities authority")],
  ],
  outro: LL('考古不是寻宝：一件文物从哪一层、哪个位置挖出来，比它值多少钱重要得多。', 'Archaeology is not treasure hunting: which layer an object came from, and exactly where, matters far more than what it is worth.'),
  mentor: {
    name: LL('耳廓狐博士', 'Dr Fennec'), role: LL('帝王谷 · 考古队队长', 'Valley of the Kings · Dig Director'), kind: 'fox', fur: '#eac38c',
    hello: LL('欢迎来到帝王谷！我是耳廓狐博士。我的大耳朵能听见沙子底下的秘密——开玩笑的！考古靠的是耐心：一把小刷子、一本记录本，一层一层慢慢来。准备好了吗？',
      "Welcome to the Valley of the Kings! I'm Dr Fennec. My big ears can hear secrets under the sand… just kidding! Archaeology runs on patience: a little brush, a notebook, and one layer at a time. Ready?"),
  },
  type: [LL('时光侦探', 'Time Detective'), LL('喜欢历史、观察仔细、能耐心做完一件慢功夫', 'love history, notice small details and can stick with slow, careful work')],
  abilities: [
    [LL('分层发掘', 'Digging in layers'), LL('从上往下，一层一层地挖', 'Dig from the top down, one layer at a time')],
    [LL('记录', 'Recording'), LL('每件发现都要画图、拍照、量位置', 'Draw, photograph and measure the spot of every find')],
    [LL('推理', 'Reasoning'), LL('从线索推断古人怎样生活', 'Work out from clues how people lived')],
    [LL('团队合作', 'Teamwork'), LL('和修复师、测量员、当地工人一起工作', 'Work with conservators, surveyors and local workers')],
  ],
  day: [
    ['06:00', LL('天一亮就出发，趁凉快开始挖', "Set off at sunrise and dig while it's cool")],
    ['09:00', LL('用小铲和刷子清理一层土，发现东西先别拿起来', "Clear a layer with a trowel and brush. Don't pick up finds yet")],
    ['12:00', LL('太阳最晒的时候回考古队的工作室，给文物编号、拍照', "In the midday heat, go back to the dig house to number and photograph the finds")],
    ['16:00', LL('写发掘日记，画好今天的地层图', "Write the dig diary and draw today's plan of the layers")],
  ],
  subjects: [
    [LL('历史', 'History'), LL('了解古埃及的法老、文字和生活', 'Learn about the pharaohs, writing and daily life of ancient Egypt')],
    [LL('数学', 'Maths'), LL('量尺寸、算深度、按比例画图', 'Measure, work out depths and draw plans to scale')],
    [LL('科学', 'Science'), LL('用碳十四等方法测出东西有多老', 'Find out how old things are with methods like radiocarbon dating')],
  ],
  ask: [
    [LL('你挖到过黄金吗？', 'Have you ever found gold?'), LL('大部分时候挖到的是陶片、种子和动物骨头。它们不值钱，却能告诉我们古人吃什么、怎么生活。', "Most of the time we find bits of pottery, seeds and animal bones. They aren't worth money, but they tell us what people ate and how they lived.")],
    [LL('为什么不能直接把宝贝拿出来？', "Why can't you just pull the treasure out?"), LL('东西一旦拿出来，它原来的位置就再也找不回来了。所以要先拍照、量位置、画图，再小心取出。', 'Once you lift something, its exact spot is lost forever. So first we photograph, measure and draw it, then lift it out carefully.')],
    [LL('最开心的是什么时候？', 'When are you happiest?'), LL('一块块碎片拼起来，突然能读懂几千年前一个人的故事的时候。', 'When the pieces come together and suddenly I can read the story of someone who lived thousands of years ago.')],
    [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('多读历史书、去博物馆；在家也可以练习观察和记录，比如给你的收藏写标签。', 'Read history books and visit museums. At home, practise looking closely and recording: try writing labels for your own collection.')],
  ],
};
