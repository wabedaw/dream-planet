// The conservator at the Grand Egyptian Museum.
import { LL } from '../../i18n.js';

export const job = {
  id: 'museum', job: LL('文物修复师', 'Conservator'), place: LL('大埃及博物馆', 'Grand Egyptian Museum'), color: '#2a8c84',
  skills: ['hands', 'focus', 'logic'],
  icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M18 5h12v5c0 2 4 4 6 9 3 8-2 19-12 24C14 38 9 27 12 19c2-5 6-7 6-9z" fill="#fff"/><path d="M16 21h16M15 29h18" stroke="#2a8c84" stroke-width="2.4"/></svg>',
  intro: LL('用科学的方法清洁、加固和修复古老的文物，让它们再保存几千年。', 'Uses science to clean, strengthen and repair ancient objects, so they last for thousands more years.'),
  path: [
    [LL('大学', 'University'), LL('学文物保护、化学或考古', 'Study conservation, chemistry or archaeology')],
    [LL('实验室实习', 'Lab training'), LL('在博物馆的修复室跟着老师练习，从陶器、木器修到布料', 'Train in a museum lab with experienced conservators, on pottery, wood and cloth')],
    [LL('专项修复', 'Specialise'), LL('选一种材料深入研究，比如石头、金属或纸莎草纸', 'Choose one material to become an expert in, like stone, metal or papyrus')],
  ],
  outro: LL('好的修复要“诚实”：不乱加东西、以后能拆掉、全部记录下来，这样将来的人还能接着研究。', 'Good repairs are honest: add nothing that is not needed, make sure it can be undone, and record everything, so people in the future can keep studying.'),
  mentor: {
    name: LL('猫修复师', 'Conservator Cat'), role: LL('大埃及博物馆 · 首席修复师', 'Grand Egyptian Museum · Head Conservator'), kind: 'cat', fur: '#d9b27c',
    hello: LL('喵～欢迎来到大埃及博物馆的修复实验室！古埃及人很喜欢猫，我也很喜欢他们留下的宝贝。在这里，动手之前要先观察、先记录。戴好手套，我们开始吧！',
      "Meow, welcome to the conservation lab at the Grand Egyptian Museum! The ancient Egyptians loved cats, and I love the treasures they left behind. Here we always look and record before we touch. Gloves on, let's begin!"),
  },
  type: [LL('文物医生', 'Treasure Doctor'), LL('手稳、有耐心，喜欢科学实验和精细的手工', 'have steady hands and lots of patience, and love science experiments and fine handiwork')],
  abilities: [
    [LL('细心观察', 'Close looking'), LL('用放大镜和显微镜找出裂缝和污渍', 'Find cracks and dirt with a magnifier and a microscope')],
    [LL('安全清洁', 'Safe cleaning'), LL('选对工具，从最温和的方法开始', 'Pick the right tool and start with the gentlest method')],
    [LL('拼合修补', 'Putting pieces together'), LL('按形状和花纹把碎片拼回去', 'Fit broken pieces back together by shape and pattern')],
    [LL('环境控制', 'Climate control'), LL('管好温度、湿度和光线', 'Keep the temperature, humidity and light just right')],
  ],
  day: [
    ['08:30', LL('巡查展厅，看看温度湿度计的读数', 'Walk round the galleries and read the temperature and humidity meters')],
    ['10:00', LL('在显微镜下清理一只彩绘木盒', 'Clean a painted wooden box under the microscope')],
    ['14:00', LL('给一只碎陶罐拼图，记下每一片的位置', 'Piece a broken jar together and note where every piece goes')],
    ['16:30', LL('写修复报告，拍好修复前后的对比照片', 'Write the repair report, with photos from before and after')],
  ],
  subjects: [
    [LL('科学', 'Science'), LL('知道哪种清洁剂会伤害哪种材料', 'Know which cleaners can harm which materials')],
    [LL('美术', 'Art'), LL('认得颜色、花纹和古代的手艺', 'Recognise colours, patterns and old crafts')],
    [LL('数学', 'Maths'), LL('测量、记录数据、画图', 'Measure, record data and draw diagrams')],
  ],
  ask: [
    [LL('修文物会不会把它修坏？', 'Could you break something while fixing it?'), LL('所以我们先在不显眼的小地方试一试，只用以后能拆掉、不伤文物的材料。', "That's why we test on a tiny hidden spot first, and only use materials that can be removed later without harming the object.")],
    [LL('为什么不把缺的地方画得和原来一模一样？', 'Why not paint the missing bits to look just like before?'), LL('我们不能假装知道原来是什么样子。补上的地方颜色接近，但走近能看出来，这叫“诚实的修复”。', "We can't pretend to know what was there. Filled parts are close in colour but can be spotted up close. We call it an honest repair.")],
    [LL('最难修的是什么？', "What's the hardest to fix?"), LL('纸莎草纸和麻布，又薄又脆，一口气都可能把它吹碎。', 'Papyrus and linen. They are thin and brittle, and even one breath could crumble them.')],
    [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('多拼拼图、做手工，练习手稳；学好科学，做实验时认真记录。', 'Do lots of puzzles and crafts to steady your hands. Do well in Science and record your experiments carefully.')],
  ],
};
