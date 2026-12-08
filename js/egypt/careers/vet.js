// The vet at the Nile Animal Hospital.
import { LL } from '../../i18n.js';

export const job = {
  id: 'vet', job: LL('兽医', 'Vet'), place: LL('尼罗河动物医院', 'Nile Animal Hospital'), color: '#d4607a',
  skills: ['empathy', 'hands', 'logic'],
  icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="31" rx="9.5" ry="8.5" fill="#fff"/><circle cx="12.5" cy="20" r="4.3" fill="#fff"/><circle cx="19.5" cy="12.5" r="4.3" fill="#fff"/><circle cx="28.5" cy="12.5" r="4.3" fill="#fff"/><circle cx="35.5" cy="20" r="4.3" fill="#fff"/></svg>',
  intro: LL('给生病或受伤的动物看病，从小猫小狗到驴、马和骆驼都要照顾。', 'Treats sick and injured animals, from cats and dogs to donkeys, horses and camels.'),
  path: [
    [LL('大学', 'University'), LL('读兽医专业，大约要学五年，学动物的身体和疾病', "Study to be a vet for about five years: how animals' bodies work and what makes them ill")],
    [LL('临床实习', 'Clinical training'), LL('在动物医院跟着兽医看诊、帮忙做手术', 'Train at an animal hospital, seeing patients and helping in operations')],
    [LL('拿到执照', 'Get a licence'), LL('通过考试拿到执照；有的兽医专门照顾大动物或野生动物', 'Pass exams to get a licence. Some vets go on to specialise in big animals or wildlife')],
  ],
  outro: LL('动物不会说自己哪里疼，兽医要从它们的动作、样子和主人的描述里找线索，所以耐心和细心最重要。', 'Animals cannot say where it hurts, so vets look for clues in how they move, how they look and what their owners say. Patience and care matter most.'),
  mentor: {
    name: LL('埃及猫医生', 'Dr Mau'), role: LL('尼罗河动物医院 · 院长', 'Nile Animal Hospital · Head Vet'), kind: 'cat', fur: '#d8cba8',
    hello: LL('喵！我是埃及猫医生。我们埃及猫身上有漂亮的斑点，古埃及人特别喜欢猫。在尼罗河动物医院，我们照顾小猫小狗，也照顾驮东西的驴子、拉车的马和沙漠里的骆驼。先洗手，再轻轻地和小病人打个招呼吧！',
      "Meow! I'm Dr Mau. Egyptian Mau cats like me have pretty spots, and the ancient Egyptians loved cats. At the Nile Animal Hospital we look after cats and dogs, and the donkeys, horses and camels that work so hard. Wash your hands first, then say a gentle hello to our little patients!"),
  },
  type: [LL('动物守护者', 'Animal Friend'), LL('爱动物，温柔又勇敢，不怕脏也不怕累', "love animals, are gentle and brave, and don't mind getting messy or tired")],
  abilities: [
    [LL('检查身体', 'Check-ups'), LL('听心跳、量体温、看牙齿和蹄子', 'Listen to the heart, take the temperature, check teeth and hooves')],
    [LL('找出病因', 'Finding the problem'), LL('从症状推断动物得了什么病', 'Work out what is wrong from the signs')],
    [LL('治疗', 'Treatment'), LL('清洗伤口、打针、做手术', 'Clean wounds, give injections and do operations')],
    [LL('教主人照顾', 'Teaching owners'), LL('告诉主人怎样喂养，怎样让动物好好休息', 'Show owners how to feed their animals and let them rest')],
  ],
  day: [
    ['08:00', LL('查房：看看昨晚住院的小病人', 'Ward round: check on the animals who stayed overnight')],
    ['10:00', LL('门诊：给小猫打疫苗，给驴子检查蹄子', "Clinic: vaccinate a kitten and check a donkey's hooves")],
    ['13:00', LL('开着流动诊疗车去村子里，给骆驼和水牛看病', 'Drive the mobile clinic out to a village to see camels and water buffalo')],
    ['16:00', LL('写病历，打电话问问主人动物好些了没有', 'Write up the notes and phone owners to ask how their animals are doing')],
  ],
  subjects: [
    [LL('科学', 'Science'), LL('动物的身体、细菌和药物', 'Animal bodies, germs and medicines')],
    [LL('数学', 'Maths'), LL('按体重算药量', 'Work out medicine doses by weight')],
    [LL('体育', 'PE'), LL('抱起大狗、扶住小牛都要力气', 'Lifting big dogs and holding calves takes strength')],
  ],
  ask: [
    [LL('兽医会被动物咬吗？', 'Do vets get bitten?'), LL('有时候会。所以我们动作要慢、声音要轻，请主人帮忙，需要时用安全的口罩和毛巾。', 'Sometimes. So we move slowly, speak softly, ask the owner to help, and use safe muzzles and towels when we need to.')],
    [LL('为什么驴子的蹄子要修？', "Why do donkeys' hooves need trimming?"), LL('蹄子会一直长。太长了走路会疼，还容易生病。定期修蹄，驴子才能舒舒服服地干活。', 'Hooves keep growing. If they get too long, walking hurts and they can get sore. Regular trimming keeps donkeys comfortable.')],
    [LL('骆驼为什么能很久不喝水？', 'How can camels go so long without water?'), LL('骆驼很会省水：它们出汗很少，尿也很少。驼峰里存的是脂肪，不是水！', 'Camels are great at saving water: they sweat very little and make very little wee. Their hump stores fat, not water!')],
    [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('学好科学，多观察身边的动物；照顾宠物时，记下它吃了多少、睡得好不好。', 'Do well in Science and watch the animals around you. When you look after a pet, note how much it eats and how well it sleeps.')],
  ],
};
