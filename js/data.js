// Game content: careers, skills, friendly characters.
import { LL } from './i18n.js';
import { EGYPT } from './planet.js';

export const SKILLS = [
  { id: 'curious', name: LL('好奇心', 'Curiosity'), title: LL('小小探险家', 'Little Explorer'), color: '#4d8ff0' },
  { id: 'focus', name: LL('专注力', 'Focus'), title: LL('专注小达人', 'Focus Star'), color: '#ff6f4f' },
  { id: 'logic', name: LL('逻辑思维', 'Logic'), title: LL('逻辑小侦探', 'Little Detective'), color: '#7a5cf0' },
  { id: 'empathy', name: LL('同理心', 'Empathy'), title: LL('温暖小天使', 'Kind Heart'), color: '#e85d75' },
  { id: 'hands', name: LL('动手能力', 'Hands-on'), title: LL('巧手小工匠', 'Little Maker'), color: '#e9a21f' },
  { id: 'plan', name: LL('规划力', 'Planning'), title: LL('计划小能手', 'Super Planner'), color: '#14a294' },
];
export const SK = Object.fromEntries(SKILLS.map(s => [s.id, s]));

// `type[1]` is shown after "适合…的你": in English it is a verb phrase that follows "if you …".
const SG_JOBS = [
  {
    id: 'rocket', job: LL('航空工程师', 'Aircraft Engineer'), place: LL('樟宜机场', 'Changi Airport'), color: '#ff6f4f',
    skills: ['hands', 'focus', 'curious'],
    intro: LL('检查、维修和保养飞机，确保每一架飞机都平平安安地起飞。', 'Checks, repairs and looks after aircraft, so that every plane takes off safely.'),
    path: [[LL('理工学院或大学', 'Polytechnic or university'), LL('学航空工程：飞机结构、发动机和电子', 'Study aerospace engineering: how planes are built, engines and electronics')], [LL('当学徒', 'Become an apprentice'), LL('在机库跟着师傅做检查，一项一项考岗位资格', 'Do checks in the hangar alongside an experienced engineer, and pass the test for each task one by one')], [LL('考取执照', 'Get a licence'), LL('通过航空维修执照考试，才能签字放行飞机', 'Pass the aircraft maintenance licence exams. Only then can you sign to release a plane')]],
    outro: LL('每一次平安起飞，背后都有机务人员一丝不苟的检查和签字。', 'Behind every safe take-off are engineers who checked every detail and signed their name.'),
    mentor: { name: LL('熊工程师', 'Engineer Bear'), role: LL('樟宜机场 · 放行工程师', 'Changi Airport · Release Engineer'), kind: 'bear', fur: '#c08a5a', hello: LL('欢迎来到樟宜机场的机库！我是熊工程师。在这里，每一颗螺丝都要查到，每一次签字都要负责。准备好跟我绕飞机走一圈了吗？', "Welcome to the hangar at Changi Airport! I'm Engineer Bear. Here we check every single screw, and we take responsibility for every signature. Ready to walk around the plane with me?") },
    type: [LL('蓝天守护者', 'Sky Guardian'), LL('喜欢机器、观察仔细、做事一步一步不跳步', 'love machines, look closely and go step by step without skipping any')],
    abilities: [[LL('绕机检查', 'Walkaround check'), LL('按固定路线把飞机看一遍，不漏一处', 'Follow a set route around the plane and miss nothing')], [LL('数据判断', 'Reading data'), LL('对照手册标准，判断合不合格', 'Compare with the manual to decide pass or fail')], [LL('放行决策', 'Release decision'), LL('有一项不合格，就不能放行', 'If even one thing fails, the plane cannot go')], [LL('团队沟通', 'Teamwork'), LL('和机长、地勤说清楚飞机的状态', 'Tell the pilots and ground crew clearly how the plane is')]],
    day: [['05:30', LL('早班开始：领工卡，清点工具', 'Early shift starts: collect the job cards and count the tools')], ['06:00', LL('航班起飞前，绕着飞机做检查', 'Walk around each plane and check it before its flight')], ['10:00', LL('在机库给飞机做定期保养', 'Do regular maintenance on a plane in the hangar')], ['15:00', LL('写维修记录，签字交班', 'Write the maintenance records, sign them and hand over to the next shift')]],
    subjects: [[LL('数学', 'Maths'), LL('算数据、看图表、对照标准', 'Work with numbers, read charts and compare with standards')], [LL('科学', 'Science'), LL('弄懂力、气压和电路', 'Understand forces, air pressure and circuits')], [LL('英文', 'English'), LL('飞机手册和航空用语大多是英文', 'Most aircraft manuals and flying words are in English')]],
    ask: [
      [LL('飞机多久检查一次？', 'How often are planes checked?'), LL('每次起飞前都要绕机检查；飞了一段时间，还要开进机库做更仔细的定期检查。', 'Before every take-off, we walk around the plane and check it. After it has flown for a while, it also goes into the hangar for a more careful regular check.')],
      [LL('工作里最难的是什么？', "What's the hardest part of the job?"), LL('是“不放过任何小问题”。哪怕只是一个小凹坑，也要量一量、查手册，确认安全才行。', 'Not letting any small problem slip by. Even a tiny dent must be measured and checked in the manual until we are sure it is safe.')],
      [LL('最开心的是什么时候？', 'When are you happiest?'), LL('看着自己签字放行的飞机平安起飞，载着几百位乘客去旅行的时候。', 'When a plane I signed off takes off safely, carrying hundreds of passengers on their trip.')],
      [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('学好数学、科学和英文，多拼模型；做事养成检查两遍的好习惯。', 'Do well in Maths, Science and English, and build lots of models. Get into the habit of checking everything twice.')],
    ],
  },
  {
    id: 'doctor', job: LL('儿科医生', "Children's Doctor"), place: LL('中心医院', 'Central Hospital'), color: '#e85d75',
    skills: ['empathy', 'logic', 'hands'],
    intro: LL('专门给小朋友看病的医生，帮助大家健康长大。', 'A doctor who looks after sick children and helps them grow up healthy.'),
    path: [[LL('医学院', 'Medical school'), LL('读 5 年医学，学人体、疾病和药物', 'Study medicine for 5 years: the human body, illnesses and medicines')], [LL('实习医生', 'Junior doctor'), LL('在医院各科室实习 1 年，跟着老师看病人', 'Work in different parts of a hospital for 1 year, seeing patients with senior doctors')], [LL('儿科专科培训', 'Specialist training'), LL('再接受几年儿科培训，通过考试才成为儿科医生', "Train for a few more years in children's medicine, then pass the exams to become a children's doctor")]],
    outro: LL('真正的医生要学习很多年才能独立看病：每一个诊断，都来自认真倾听和仔细检查。', 'Real doctors study for many years before they can treat patients on their own. Every diagnosis comes from listening well and checking carefully.'),
    mentor: { name: LL('猫医生', 'Dr Cat'), role: LL('儿科 · 主任医师', "Children's Ward · Senior Doctor"), kind: 'cat', fur: '#f3e7d9', hello: LL('你好呀，我是猫医生。在中心医院的儿科，每一位医生都是从“洗手”开始学起的。准备好穿上白大褂了吗？', "Hello there, I'm Dr Cat. In the children's ward at Central Hospital, every doctor starts by learning to wash their hands. Ready to put on your white coat?") },
    type: [LL('温暖小侦探', 'Caring Detective'), LL('有耐心、愿意倾听、喜欢从线索里找答案', 'are patient, listen well and like finding answers in clues')],
    abilities: [[LL('手卫生', 'Clean hands'), LL('接触每位病人前后都要洗手', 'Wash your hands before and after touching each patient')], [LL('测量记录', 'Measuring'), LL('读准数据，写清单位和时间', 'Read numbers correctly and write down the units and the time')], [LL('问诊倾听', 'Listening'), LL('先听、再问、再检查', 'Listen first, then ask, then examine')], [LL('诊断推理', 'Finding the cause'), LL('把线索连起来，找出原因', 'Join up the clues to find out what is wrong')]],
    day: [['07:30', LL('交班：听夜班医生讲每位小病人的情况', 'Handover: the night doctors share how each young patient is doing')], ['08:30', LL('查房：一张张病床去看小病人', 'Ward round: visit the young patients bed by bed')], ['10:00', LL('门诊：问诊、检查、开检查单', 'Clinic: ask questions, examine patients and order tests')], ['17:00', LL('写病历，和护士商量明天的治疗', "Write patient notes and plan tomorrow's treatment with the nurses")]],
    subjects: [[LL('科学', 'Science'), LL('了解人体是怎样工作的', 'Learn how the human body works')], [LL('英文', 'English'), LL('病历、医学书和同事交流常用英文', 'Patient notes, medical books and talks with colleagues are mostly in English')], [LL('数学', 'Maths'), LL('读体温、算剂量都要精确', 'Reading temperatures and working out medicine doses must be exact')]],
    ask: [
      [LL('儿科医生有什么不一样？', "What's special about children's doctors?"), LL('小朋友常常说不清哪里不舒服，所以儿科医生要特别会观察、会哄，还要会问爸爸妈妈。', "Children often can't say what feels wrong. So children's doctors must be extra good at noticing things and calming children down, and at asking their mums and dads questions.")],
      [LL('当医生会害怕吗？', 'Do doctors ever feel scared?'), LL('会紧张。但我们有团队：护士、检验师、药剂师一起帮忙，不是一个人在战斗。', 'We do get nervous. But we have a team: nurses, lab scientists and pharmacists all help. Nobody has to do it alone.')],
      [LL('最开心的是什么时候？', 'When are you happiest?'), LL('小病人病好出院，冲我挥手说“谢谢医生”的时候。', 'When a young patient gets well, goes home and waves to me, saying “Thank you, doctor!”')],
      [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('好好学科学，养成勤洗手的习惯，多练习认真听别人说话。', 'Study Science well, wash your hands often, and practise listening carefully when others talk.')],
    ],
  },
  {
    id: 'chef', job: LL('熟食小贩', 'Hawker'), place: LL('小贩中心', 'Hawker Centre'), color: '#e9a21f',
    skills: ['hands', 'focus', 'plan'],
    intro: LL('在小贩中心掌管一个熟食摊位，把鸡饭、叻沙这些家常美食又快又干净地端给大家。', 'Runs a food stall at a hawker centre, serving everyday favourites like chicken rice and laksa, fast and clean.'),
    path: [[LL('食品卫生课', 'Food hygiene course'), LL('上食品安全课，拿到食物处理证书', 'Take a food safety course and get a food handler certificate')], [LL('拜师学艺', 'Learn from a master'), LL('跟老档主当学徒，或参加小贩培训计划，先在孵化档口试着经营', 'Learn from an experienced stall owner, or join a hawker training programme and try running a starter stall first')], [LL('申请执照', 'Get a licence'), LL('申请小贩执照，开一个属于自己的摊位', 'Apply for a hawker licence and open a stall of your own')]],
    outro: LL('2020 年，新加坡的小贩文化被列入联合国教科文组织的人类非物质文化遗产名录。一碗好吃的鸡饭，背后是几十年如一日的坚持。', "In 2020, Singapore's hawker culture was added to UNESCO's list of the Intangible Cultural Heritage of Humanity. Behind every tasty plate of chicken rice are decades of hard work, day after day."),
    mentor: { name: LL('兔安娣', 'Auntie Rabbit'), role: LL('小贩中心 · 第二代档主', 'Hawker Centre · Second-Generation Stall Owner'), kind: 'bunny', fur: '#fff6ee', hello: LL('来啦来啦！我是兔安娣，这个鸡饭档是我爸爸传给我的。在小贩中心，先学干净，再学刀工，最后才能站上灶台。', "Come, come! I'm Auntie Rabbit. My papa passed this chicken rice stall down to me. At the hawker centre, first you learn to keep clean, then you learn knife skills, and only then do you get to cook at the stove.") },
    type: [LL('街坊美食家', 'Neighbourhood Foodie'), LL('喜欢动手、对味道好奇、手脚麻利又爱干净', 'like using your hands, are curious about flavours, and work quickly and cleanly')],
    abilities: [[LL('食品安全', 'Food safety'), LL('生熟分开、手要干净、食材新鲜', 'Keep raw and cooked food apart, keep hands clean, use fresh ingredients')], [LL('刀工', 'Knife skills'), LL('猫爪手，切得厚薄均匀', "Tuck your fingers in like a cat's paw and cut even slices")], [LL('看单出餐', 'Orders up'), LL('听清点单，按顺序又快又准', 'Listen carefully to each order and serve in turn, fast and right')], [LL('算料备货', 'Planning stock'), LL('估好今天卖多少，提前备够料', "Guess how much you'll sell today and prepare enough ingredients early")]],
    day: [['05:30', LL('去巴刹（菜市场）买新鲜食材', 'Buy fresh ingredients at the pasar (wet market)')], ['07:00', LL('回摊位备料：煮鸡、煮饭、切黄瓜', 'Prep back at the stall: cook the chicken and rice, slice the cucumbers')], ['11:30', LL('午餐高峰：一边点单一边出餐', 'Lunch rush: take orders and serve food at the same time')], ['20:00', LL('收档：洗锅、消毒、记账', 'Close the stall: wash the pots, disinfect everything and do the accounts')]],
    subjects: [[LL('数学', 'Maths'), LL('算份量、算成本、找零钱', 'Work out portions, costs and change')], [LL('科学', 'Science'), LL('食物为什么会熟、为什么会变质', 'Why food cooks, and why it goes bad')], [LL('健康教育', 'Health Education'), LL('认识营养搭配和食品卫生', 'Learn about balanced meals and food hygiene')]],
    ask: [
      [LL('小贩每天要工作多久？', 'How long do hawkers work each day?'), LL('常常从天还没亮忙到晚上，一天十几个小时，所以要真心喜欢这份工作才行。', 'Often from before sunrise until night, more than ten hours a day. So you must really love this job.')],
      [LL('摊位里最重要的是什么？', "What's most important at a stall?"), LL('干净！卫生检查不合格，再好吃也要停业整顿。', 'Being clean! If a stall fails a hygiene check, it must close until it is fixed, however tasty the food is.')],
      [LL('最开心的是什么时候？', 'When are you happiest?'), LL('老顾客排着长队，吃完说“安娣，明天再来”的时候。', 'When my regular customers queue up in a long line, and after eating they say, “Auntie, see you tomorrow!”')],
      [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('在家帮忙洗菜、摆碗筷；跟家人去小贩中心时，看看档主是怎样又快又干净地工作的。', 'At home, help wash the vegetables and set out the bowls and chopsticks. When you visit a hawker centre with your family, watch how the stall owners work fast and keep clean.')],
    ],
  },
  {
    id: 'coder', job: LL('程序员', 'Programmer'), place: LL('新加坡科技研究局', 'A*STAR'), color: '#4d8ff0',
    skills: ['logic', 'plan', 'curious'],
    intro: LL('用代码告诉电脑和机器人该做什么，开发 App、游戏和让城市更聪明的系统。', 'Uses code to tell computers and robots what to do, and builds apps, games and systems that make the city smarter.'),
    path: [[LL('理工学院或大学', 'Polytechnic or university'), LL('学计算机科学和编程', 'Study computer science and programming')], [LL('做项目', 'Work on projects'), LL('和团队一起写代码，互相检查、一起测试', "Write code with a team, check each other's work and test it together")], [LL('不断学习', 'Keep learning'), LL('新技术层出不穷，程序员一直在学新本领', 'New technology keeps coming, so programmers are always learning new skills')]],
    outro: LL('写代码、找 bug、再优化——程序出错很正常，耐心调试就是程序员的超能力。新加坡的“智慧国”计划，正需要很多这样的人。', "Write code, find bugs, make it better. Mistakes in programs are normal, and patient debugging is a programmer's superpower. Singapore's Smart Nation plan needs lots of people like this."),
    mentor: { name: LL('狐工程师', 'Engineer Fox'), role: LL('科技研究局 · 软件架构师', 'A*STAR · Software Architect'), kind: 'fox', fur: '#f2913f', hello: LL('嗨，我是狐工程师！电脑非常听话，可它一点也不会“猜”。今天我们来学：怎样把话说得清清楚楚。', "Hi, I'm Engineer Fox! Computers always do what they're told, but they can't “guess” at all. Today we'll learn how to say things really, really clearly.") },
    type: [LL('逻辑建筑师', 'Logic Builder'), LL('喜欢解谜、做事有条理、出错了也愿意再试一次', 'love puzzles, work in an orderly way, and are happy to try again after a mistake')],
    abilities: [[LL('拆解问题', 'Breaking it down'), LL('把大任务拆成一条条小指令', 'Split a big task into small instructions')], [LL('调试', 'Debugging'), LL('从出错的地方往前找 bug', 'Start where it went wrong and work backwards to find the bug')], [LL('找规律', 'Spotting patterns'), LL('发现重复，用循环把它包起来', 'Find what repeats and wrap it in a loop')], [LL('测试', 'Testing'), LL('改完再运行一遍，确认真的好了', 'Run it again after a fix to make sure it really works')]],
    day: [['09:30', LL('站会：每人一分钟，说说昨天和今天的工作', "Stand-up meeting: one minute each to share yesterday's and today's work")], ['10:00', LL('写代码，做新功能', 'Write code for new features')], ['14:00', LL('代码评审：同事之间互相检查', "Code review: colleagues check each other's code")], ['16:00', LL('测试、修 bug，准备发布新版本', 'Test, fix bugs and get a new version ready to release')]],
    subjects: [[LL('数学', 'Maths'), LL('找规律、讲逻辑', 'Find patterns and think logically')], [LL('科学', 'Science'), LL('了解电和机器是怎样工作的', 'Learn how electricity and machines work')], [LL('英文', 'English'), LL('很多编程语言和资料都用英文', 'Many programming languages and guides use English')]],
    ask: [
      [LL('程序员整天都在打字吗？', 'Do programmers type all day?'), LL('不是哦。很多时间在思考、画图、和同事讨论。想清楚了，写代码反而很快。', "Not really. We spend lots of time thinking, drawing diagrams and talking with colleagues. Once it's clear in your head, writing the code is actually quick.")],
      [LL('写错了代码怎么办？', 'What if your code has mistakes?'), LL('很正常！所以要测试、要互相评审。我们每天都在找 bug、修 bug。', "That's normal! That's why we test and check each other's code. We find and fix bugs every day.")],
      [LL('最开心的是什么时候？', 'When are you happiest?'), LL('卡了好久的 bug 终于找到，程序一下子跑通的时候！', 'When I finally find a bug that kept me stuck for ages, and suddenly the program works!')],
      [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('玩一玩图形化编程，参加学校的机器人课外活动（CCA）；遇到难题，先把它拆成小步骤。', 'Try block coding, and join a robotics CCA (club) at school. When a problem is hard, break it into small steps first.')],
    ],
  },
  {
    id: 'eco', job: LL('水务工程师', 'Water Engineer'), place: LL('新生水厂', 'NEWater Plant'), color: '#1d9a9a',
    skills: ['curious', 'focus', 'empathy'],
    intro: LL('守护城市的每一滴水：去水库采样、检测水质，还要把用过的水净化成干净的新生水。', "Looks after every drop of the city's water: collects samples at reservoirs, tests the water, and cleans used water until it becomes NEWater."),
    path: [[LL('理工学院或大学', 'Polytechnic or university'), LL('学化学、环境工程或水处理', 'Study chemistry, environmental engineering or water treatment')], [LL('进水厂和实验室', 'Water plants and labs'), LL('学会采样、仪器检测和看懂数据', 'Learn to take samples, test with instruments and understand the data')], [LL('考核上岗', 'Pass the tests'), LL('通过岗位培训和考核，才能出具水质报告', 'Pass job training and assessments before you can sign off water quality reports')]],
    outro: LL('新加坡没有大河大湖做天然水源，却靠“四大水喉”让家家户户都有干净的水——这是很多水务工程师一起做到的。', 'Singapore has no big rivers or lakes for natural water, yet thanks to the “Four National Taps”, every home has clean water. Many water engineers worked together to make that happen.'),
    mentor: { name: LL('汪工程师', 'Engineer Pup'), role: LL('新生水厂 · 水质工程师', 'NEWater Plant · Water Quality Engineer'), kind: 'dog', fur: '#e6c597', hello: LL('你好，我是汪工程师！在新加坡，每一滴水都很珍贵。守护水源不能靠“感觉”，要靠数据。走，我们先去麦里芝水库采水样！', "Hello, I'm Engineer Pup! In Singapore, every drop of water is precious. To protect our water, we can't go by “feelings”. We need data. Come on, let's go to MacRitchie Reservoir first and collect some water samples!") },
    type: [LL('水滴守护者', 'Water Guardian'), LL('喜欢大自然、爱观察、做事认真又愿意为大家着想', 'love nature, notice things, work carefully and think about others')],
    abilities: [[LL('规范采样', 'Careful sampling'), LL('按步骤采样，样品才可靠', 'Follow the steps so the samples can be trusted')], [LL('仪器检测', 'Using instruments'), LL('读准数据，对照标准下结论', 'Read the numbers right and compare them with the standard')], [LL('用数据说话', 'Let data speak'), LL('靠证据判断，不靠猜', 'Decide with evidence, not guesses')], [LL('节水宣传', 'Saving water'), LL('把珍惜用水的道理讲给大家听', 'Explain to everyone why water should not be wasted')]],
    day: [['07:00', LL('带上采样箱，去水库采水样', 'Take the sample box to a reservoir and collect water samples')], ['10:00', LL('回实验室：登记样品，放进冷藏柜', 'Back at the lab: log the samples and put them in the fridge')], ['13:30', LL('检测 pH、浑浊度等指标', 'Test pH, cloudiness (turbidity) and more')], ['16:00', LL('写报告；周末去学校做节水讲座', 'Write reports; give talks at schools about saving water at the weekend')]],
    subjects: [[LL('科学', 'Science'), LL('了解水的循环、过滤和净化', 'Learn about the water cycle and how water is filtered and cleaned')], [LL('数学', 'Maths'), LL('记录数据，画成图表', 'Record data and turn it into charts')], [LL('英文', 'English'), LL('读懂仪器说明和国际资料', 'Read instrument guides and information from around the world')]],
    ask: [
      [LL('新加坡的水从哪里来？', "Where does Singapore's water come from?"), LL('有“四大水喉”：本地集水区收集的雨水、从外地进口的水、新生水和淡化海水。', 'From the “Four National Taps”: rainwater collected in local catchments, water brought in from overseas, NEWater, and desalinated water (seawater with the salt taken out).')],
      [LL('新生水能喝吗？', 'Can you drink NEWater?'), LL('能！新生水经过多重过滤和紫外线消毒，非常干净。不过它大多供工厂使用，也有一部分会注入水库。', 'Yes! NEWater goes through many filters and is cleaned with ultraviolet (UV) light, so it is very clean. But most of it goes to factories, and some of it is added to reservoirs.')],
      [LL('最开心的是什么时候？', 'When are you happiest?'), LL('下过大雨后，检测发现水库的水依然干净达标，大家可以放心用水的时候。', 'When tests after heavy rain show the reservoir water is still clean and safe, so everyone can use water without worrying.')],
      [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('养成节约用水的习惯，多观察身边的水沟和水库，学好科学。', 'Get into the habit of saving water, look closely at the drains and reservoirs around you, and do well in Science.')],
    ],
  },
  {
    id: 'money', job: LL('理财规划师', 'Financial Planner'), place: LL('莱佛士坊', 'Raffles Place'), color: '#d39a12',
    skills: ['plan', 'logic', 'empathy'],
    intro: LL('帮助人们规划怎样存钱、花钱和分享。', 'Helps people plan how to save, spend and share their money.'),
    path: [[LL('上大学', 'Go to university'), LL('学金融、经济和会计知识', 'Study finance, economics and accounting')], [LL('考取资格', 'Get qualified'), LL('通过金融从业考试，取得理财顾问资格', 'Pass the finance industry exams to become a qualified financial adviser')], [LL('持续培训', 'Keep training'), LL('每年学习新规定，还要参加反诈骗培训', 'Learn the new rules every year, and take anti-scam training too')]],
    outro: LL('分清需要和想要、守住钱袋子、坚持存钱——这三件事，大人也在每天练习。', 'Tell needs from wants, keep your money safe, and keep saving. Grown-ups practise these three things every day too.'),
    mentor: { name: LL('猫经理', 'Manager Cat'), role: LL('莱佛士坊 · 理财经理', 'Raffles Place · Wealth Manager'), kind: 'cat', fur: '#b9c0cb', hello: LL('欢迎来到莱佛士坊，我是猫经理。这里高楼林立，是新加坡的金融中心。理财不是变魔术，而是把每一块钱都安排得明明白白。', "Welcome to Raffles Place. I'm Manager Cat. All these tall towers make this Singapore's financial centre. Managing money isn't magic. It's about giving every single dollar a clear job.") },
    type: [LL('未来规划师', 'Future Planner'), LL('对数字敏感、做事有计划、愿意帮别人想办法', 'are good with numbers, like to plan ahead, and enjoy helping others find a way')],
    abilities: [[LL('了解需求', 'Knowing needs'), LL('分清需要和想要', 'Tell needs from wants')], [LL('风险意识', 'Staying alert'), LL('识别诈骗，守住钱袋子', 'Spot scams and keep money safe')], [LL('预算规划', 'Budgeting'), LL('算清每周存多少、花多少', 'Work out how much to save and spend each week')], [LL('诚信沟通', 'Honest talk'), LL('说真话，用客户听得懂的话讲', 'Tell the truth, in words clients can understand')]],
    day: [['08:30', LL('学习新规定，看看今天的新闻', "Learn the new rules and read today's news")], ['09:30', LL('接待客户：听听他的心愿和担心', 'Meet a client: listen to their wishes and worries')], ['14:00', LL('做规划方案，反复核对每个数字', 'Make a plan and check every number again and again')], ['16:00', LL('给客户讲方案，提醒防范诈骗', 'Explain the plan to the client and remind them to watch out for scams')]],
    subjects: [[LL('数学', 'Maths'), LL('加减乘除是理财的基本功', 'Adding, subtracting, multiplying and dividing are the basics of managing money')], [LL('品格与公民教育', 'Character & Citizenship'), LL('守规矩、讲诚信', 'Follow the rules and be honest')], [LL('英文', 'English'), LL('合同和报表常用英文', 'Contracts and reports are usually in English')]],
    ask: [
      [LL('是帮人赚大钱吗？', 'Do you help people get rich?'), LL('不完全是。我们更多是帮人把钱安排好：该花的花、该存的存，还要防范风险。', 'Not exactly. Mostly we help people sort out their money: spend on what they need, save what they should, and guard against risks.')],
      [LL('最重要的是什么？', "What's most important?"), LL('诚信。客户把信任交给你，你就要说真话，不能为了业绩乱推荐。', 'Honesty. When clients trust you, you must tell them the truth, and never suggest the wrong thing just to sell more.')],
      [LL('最开心的是什么时候？', 'When are you happiest?'), LL('客户按计划存够了钱、实现了心愿，回来跟我说谢谢的时候。', 'When a client sticks to the plan, saves enough to make a wish come true, and comes back to thank me.')],
      [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('用小本子记下零花钱是怎么花的，试着为一个小目标存钱；陌生人要密码或验证码，一定不给。', 'Write down in a little notebook how you spend your pocket money, and try saving up for a small goal. If a stranger asks for a password or a one-time code (OTP), never give it.')],
    ],
  },
  // the last two careers live inside landmarks: `at` names the landmark whose door opens the course
  {
    id: 'hotel', job: LL('酒店经理', 'Hotel Manager'), place: LL('滨海湾金沙', 'Marina Bay Sands'), at: 'mbs', color: '#3559b8',
    skills: ['empathy', 'plan', 'focus'],
    intro: LL('让来自世界各地的客人住得舒服、安心：从整理客房、办理入住，到安排整个酒店的团队。', 'Makes guests from all over the world feel comfortable and safe: from getting rooms ready and checking guests in, to organising the whole hotel team.'),
    path: [[LL('理工学院或大学', 'Polytechnic or university'), LL('学酒店与旅游管理：前台、客房、餐饮和服务礼仪', 'Study hotel and tourism management: front desk, housekeeping, food and drinks, and good service manners')], [LL('从基层做起', 'Start with the basics'), LL('在客房部、前台、礼宾部轮岗，把每个岗位的活儿都学会', 'Take turns working in housekeeping, at the front desk and at the concierge desk, and learn every job')], [LL('一步步晋升', 'Move up step by step'), LL('当上主管、经理，学会带团队、处理突发情况', 'Become a supervisor, then a manager, and learn to lead a team and handle surprises')]],
    outro: LL('新加坡每年接待上千万名游客。客人记住一座城市，常常是因为一句热情的问候和一间干干净净的房间。', 'Singapore welcomes more than ten million visitors every year. Guests often remember a city because of a warm hello and a spotless room.'),
    mentor: { name: LL('熊猫经理', 'Manager Panda'), role: LL('滨海湾金沙 · 酒店值班经理', 'Marina Bay Sands · Duty Manager'), kind: 'panda', fur: '#ffffff', hello: LL('欢迎光临！我是熊猫经理。酒店就像一座 24 小时不睡觉的小城市：客房部、前台、礼宾部、工程部，大家一起让客人住得开心。我们先从检查一间客房开始吧！', "Welcome! I'm Manager Panda. A hotel is like a little city that stays awake 24 hours a day. Housekeeping, the front desk, the concierge and the engineers all work together to give guests a happy stay. Let's start by checking a guest room!") },
    type: [LL('暖心大管家', 'Caring Host'), LL('喜欢和人打交道、观察细心、遇到问题不慌张', 'like meeting people, notice small details, and stay calm when problems come up')],
    abilities: [[LL('细节检查', 'Eye for detail'), LL('一间房里的每样东西都要到位', 'Everything in a room must be in its place')], [LL('热情接待', 'Warm welcome'), LL('微笑问候，记住客人的特别需要', "Greet with a smile and remember each guest's special needs")], [LL('解决问题', 'Problem solving'), LL('先听、再道歉、马上解决、事后回访', 'Listen, say sorry, fix it right away, then check back later')], [LL('团队调度', 'Team planning'), LL('算清人手，把大家安排到最需要的地方', 'Count your staff and send people where they are needed most')]],
    day: [['07:00', LL('早班交接：看看夜里发生了什么事', 'Morning handover: find out what happened during the night')], ['09:00', LL('巡楼：检查大堂、客房和泳池', 'Walk the floors: check the lobby, guest rooms and pool')], ['12:00', LL('退房高峰：帮前台和客房部调配人手', 'Check-out rush: move staff around to help the front desk and housekeeping')], ['15:00', LL('迎接新入住的客人，照顾他们的特别需要', 'Welcome new guests and take care of their special needs')]],
    subjects: [[LL('英文', 'English'), LL('和世界各地的客人交流', 'Talk with guests from all over the world')], [LL('数学', 'Maths'), LL('算房间数、人手和账单', 'Count rooms and staff, and work out bills')], [LL('品格与公民教育', 'Character & Citizenship'), LL('有礼貌，尊重不同文化的客人', 'Be polite and respect guests from every culture')]],
    ask: [
      [LL('酒店晚上也有人上班吗？', 'Does anyone work at night?'), LL('有！酒店 24 小时都有人值班：前台、保安、工程师，还有值班经理。客人半夜有事，也能找到人帮忙。', 'Yes! Someone is on duty 24 hours a day: the front desk, security, engineers and the duty manager. If a guest needs help in the middle of the night, someone is always there.')],
      [LL('工作里最难的是什么？', "What's the hardest part of the job?"), LL('是客人不开心的时候。这时要先耐心听完、真诚道歉，再马上想办法解决，绝不和客人争吵。', 'When a guest is unhappy. Then you listen patiently to the end, say sorry and mean it, and find a fix right away. Never argue with a guest.')],
      [LL('最开心的是什么时候？', 'When are you happiest?'), LL('客人退房时说“下次来新加坡还住这里”，还给我们留了一张感谢卡的时候。', "When a guest checks out saying, “Next time I come to Singapore, I'll stay here again,” and leaves us a thank-you card.")],
      [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('多练习用英文和人打招呼；在家整理好自己的房间、叠好被子；出门时留意服务人员是怎样帮助客人的。', "Practise greeting people in English. At home, keep your room tidy and fold your blanket. When you're out, notice how service staff help their customers.")],
    ],
  },
  {
    id: 'curator', job: LL('策展人', 'Curator'), place: LL('滨海艺术中心', 'Esplanade'), at: 'esplanade', color: '#a04fc9',
    skills: ['curious', 'plan', 'empathy'],
    intro: LL('为大家策划展览和艺术活动：挑选作品、想好主题，再把它们布置成一场看得懂、看得开心的展览。', 'Plans exhibitions and art events for everyone: chooses artworks, thinks of a theme, then sets them up as a show that is easy to understand and fun to see.'),
    path: [[LL('大学或艺术学院', 'University or art school'), LL('学艺术史、设计或文化管理', 'Study art history, design or arts management')], [LL('当展览助理', 'Exhibition assistant'), LL('在美术馆和艺术中心帮忙布展、写说明牌、照顾作品', 'Help set up shows at galleries and arts centres, write labels and look after artworks')], [LL('独立策展', 'Curate your own shows'), LL('自己提出主题、邀请艺术家，带着团队把展览办出来', 'Come up with your own themes, invite artists and lead a team to put on the show')]],
    outro: LL('一场好展览像一本立体的书：策展人决定讲什么故事、先讲什么、后讲什么，让每一位观众都能找到让自己心动的作品。', 'A good exhibition is like a book you can walk through. The curator decides what story to tell, what comes first and what comes next, so every visitor can find a work they love.'),
    mentor: { name: LL('鹿策展人', 'Curator Deer'), role: LL('滨海艺术中心 · 策展人', 'Esplanade · Curator'), kind: 'deer', fur: '#d9a06b', hello: LL('你好，我是鹿策展人！滨海艺术中心一年到头都有表演和展览。策展人就像讲故事的人：用一件件作品，把一个主题讲给大家听。我们先从照顾好作品学起。', "Hello, I'm Curator Deer! Esplanade has shows and exhibitions all year round. A curator is like a storyteller who uses artworks, one by one, to share a theme with everyone. Let's start by learning to take good care of artworks.") },
    type: [LL('艺术讲故事的人', 'Art Storyteller'), LL('好奇心强、喜欢美的东西、愿意把想法讲给别人听', 'are very curious, love beautiful things, and like sharing your ideas with others')],
    abilities: [[LL('保护作品', 'Caring for art'), LL('轻拿轻放，记下作品的状况', 'Handle works gently and note down what condition they are in')], [LL('布展设计', 'Show design'), LL('挂在合适的高度，让大家看得舒服', 'Hang works at the right height so they are easy to see')], [LL('主题策划', 'Theme planning'), LL('挑出合适的作品，讲好一个故事', 'Pick the right works to tell a good story')], [LL('统筹协调', 'Organising'), LL('在有限的时间和场地里，安排好艺术家和节目', 'Fit the artists and shows into limited time and space')]],
    day: [['09:30', LL('和艺术家开会，聊聊新作品', 'Meet artists to talk about new works')], ['11:00', LL('去库房检查作品，写状况报告', 'Check artworks in the store and write condition reports')], ['14:00', LL('在展厅布展：挂画、调灯光、贴说明牌', 'Set up the gallery: hang paintings, adjust the lights, put up labels')], ['17:00', LL('给观众导览，听听大家最喜欢哪件作品', 'Give visitors a tour and hear which works they like best')]],
    subjects: [[LL('美术', 'Art'), LL('认识颜色、构图和不同的艺术形式', 'Learn about colour, composition and different kinds of art')], [LL('英文', 'English'), LL('写说明牌，和各国的艺术家交流', 'Write labels and talk with artists from many countries')], [LL('社会研究', 'Social Studies'), LL('了解作品背后的历史和不同的文化', 'Learn about the history and cultures behind the artworks')]],
    ask: [
      [LL('策展人自己会画画吗？', 'Can curators paint?'), LL('有的会，有的不会。策展人最重要的本领是“看”和“想”：看懂作品，想出一个好主题，再把作品串起来讲给大家听。', "Some can and some can't. A curator's most important skills are “looking” and “thinking”: understanding the artworks, coming up with a good theme, then linking the works together to share with everyone.")],
      [LL('工作里最难的是什么？', "What's the hardest part of the job?"), LL('是“取舍”。好作品很多，展厅却有限，要选出最能讲好这个主题的那几件。', '“Choosing.” There are so many good artworks, but the gallery has only so much space. We must pick the few that tell the story best.')],
      [LL('最开心的是什么时候？', 'When are you happiest?'), LL('开幕那天，看到小朋友站在一件作品前不肯走，拉着爸爸妈妈讲个不停的时候。', "On opening day, when I see a child who won't leave an artwork, tugging at their mum and dad and talking about it non-stop.")],
      [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('多去美术馆和图书馆看展览，挑一件最喜欢的作品，说说你为什么喜欢它；也可以在家给自己的画办一个小展览！', 'Visit exhibitions at galleries and libraries. Pick your favourite artwork and say why you like it. You can even put on a little show of your own drawings at home!')],
    ],
  },
];

// White icons drawn on the job colour.
export const ICONS = {
  rocket: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M22 6c0-2.6 4-2.6 4 0v13l16 9v4l-16-5v9l5 4v3l-7-2-7 2v-3l5-4v-9L6 32v-4l16-9z" fill="#fff"/></svg>',
  doctor: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M19 7h10v12h12v10H29v12H19V29H7V19h12z" fill="#fff"/></svg>',
  chef: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 23h34c0 10-7 17-17 17S7 33 7 23z" fill="#fff"/><path d="M14 19c2-4 6-4 8 0M24 18c2-5 7-5 9 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M31 5l-8 14M37 7l-10 12" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
  coder: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="14" width="30" height="24" rx="6" fill="#fff"/><circle cx="18" cy="25" r="3.5" fill="var(--jc,#4d8ff0)"/><circle cx="30" cy="25" r="3.5" fill="var(--jc,#4d8ff0)"/><path d="M24 14V8" stroke="#fff" stroke-width="3"/><circle cx="24" cy="6" r="3" fill="#fff"/><path d="M18 32h12" stroke="var(--jc,#4d8ff0)" stroke-width="3" stroke-linecap="round"/></svg>',
  eco: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5c7 10 13 17 13 24a13 13 0 0 1-26 0c0-7 6-14 13-24z" fill="#fff"/><path d="M18 30a6 6 0 0 0 6 6" stroke="var(--jc,#1d9a9a)" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  money: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="#fff"/><path d="M28 16c-1.5-1.5-6-2-7.5 0s0 4 3.5 5 5 3 3.5 5.5-6 2-8 0M24 12v4M24 31v4" stroke="var(--jc,#d39a12)" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  hotel: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 32a14 14 0 0 1 28 0z" fill="#fff"/><rect x="7" y="33" width="34" height="5" rx="2.5" fill="#fff"/><rect x="20" y="11" width="8" height="4" rx="2" fill="#fff"/><path d="M24 15v4" stroke="#fff" stroke-width="3"/><path d="M16 28a9 9 0 0 1 6-7" stroke="var(--jc,#3559b8)" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>',
  curator: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="8" width="34" height="27" rx="3" fill="#fff"/><path d="M12 30l8-9 6 6 4-4 6 7z" fill="var(--jc,#a04fc9)"/><circle cx="31" cy="16" r="3" fill="var(--jc,#a04fc9)"/><path d="M24 35v6M17 42h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  tree: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 9h34l-13 11h-8z" fill="#fff"/><rect x="21" y="19" width="6" height="23" rx="2" fill="#fff"/><circle cx="12" cy="8" r="2.6" fill="#ffc93c"/><circle cx="24" cy="7" r="2.6" fill="#ff6f4f"/><circle cx="36" cy="8" r="2.6" fill="#4d8ff0"/></svg>',
  pin: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4a13 13 0 0 1 13 13c0 10-13 26-13 26S11 27 11 17A13 13 0 0 1 24 4z" fill="#fff"/><circle cx="24" cy="17" r="5" fill="var(--jc,#2a8c84)"/></svg>',
  bus: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="10" y="5" width="28" height="33" rx="5" fill="#fff"/><rect x="14" y="10" width="20" height="12" rx="2" fill="var(--jc,#4fa63a)"/><circle cx="17" cy="30" r="2.6" fill="var(--jc,#4fa63a)"/><circle cx="31" cy="30" r="2.6" fill="var(--jc,#4fa63a)"/><rect x="13" y="37" width="5" height="6" rx="1.5" fill="#fff"/><rect x="30" y="37" width="5" height="6" rx="1.5" fill="#fff"/></svg>',
};

// Places to discover around the island. The world decides where they stand.
const SG_LANDMARKS = [
  { id: 'mbs', name: LL('滨海湾金沙', 'Marina Bay Sands'), color: '#3b7ea1', fact: LL('三栋 55 层高的酒店大楼，楼顶托着一艘长长的“空中花园船”。', 'Three 55-storey hotel towers hold up a long “sky garden ship” on their roofs.') },
  { id: 'merlion', name: LL('鱼尾狮', 'Merlion'), color: '#2a9d8f', fact: LL('狮子头代表“狮城”这个名字，鱼身代表新加坡从小渔村起步。', 'The lion head stands for the name “Lion City” (Singapura), and the fish body shows that Singapore began as a small fishing village.') },
  { id: 'esplanade', name: LL('滨海艺术中心', 'Esplanade'), color: '#b48a3c', fact: LL('两个圆顶上盖着 7000 多片三角形铝遮阳片，既挡太阳又透光，大家都叫它“榴梿”。', 'Its two domes are covered with more than 7,000 triangle-shaped aluminium sunshades that block the sun but let light in. Everyone calls it “the Durian”.') },
  { id: 'flyer', name: LL('新加坡摩天观景轮', 'Singapore Flyer'), color: '#4d8ff0', fact: LL('大约 165 米高，转一圈大约要 30 分钟，能看到整个海湾。', 'About 165 metres tall. One trip round takes about 30 minutes, and you can see the whole bay.') },
  { id: 'gardens', name: LL('滨海湾花园', 'Gardens by the Bay'), color: '#7a4a78', fact: LL('擎天树是种满植物的“垂直花园”，高 25 到 50 米。有的树顶装着太阳能板，晚上会亮起灯光。', 'The Supertrees are “vertical gardens” covered in plants, 25 to 50 metres tall. Some have solar panels on top, and they light up at night.') },
  { id: 'jewel', name: LL('星耀樟宜', 'Jewel Changi'), color: '#7c6cc4', fact: LL('玻璃穹顶里有一座室内瀑布“雨漩涡”。樟宜机场多次被评为世界最佳机场。', "Under its glass dome is an indoor waterfall called the Rain Vortex. Changi Airport has been voted the world's best airport many times.") },
  { id: 'mac', name: LL('麦里芝水库', 'MacRitchie Reservoir'), color: '#1d9a9a', fact: LL('新加坡最古老的水库。树顶吊桥离地大约 25 米。记住：不要喂猴子！', "Singapore's oldest reservoir. Its TreeTop Walk bridge hangs about 25 metres above the ground. Remember: don't feed the monkeys!") },
  { id: 'bukit', name: LL('武吉知马山', 'Bukit Timah Hill'), color: '#3f8f45', fact: LL('新加坡天然的最高点，大约 163 米，山上是一片原始雨林。', "Singapore's highest natural point, about 163 metres high, covered in old, untouched rainforest.") },
  { id: 'pagoda', name: LL('裕廊湖宝塔', 'Jurong Lake Pagoda'), color: '#a8432f', fact: LL('湖边的七层宝塔，一层比一层小，屋檐微微翘起。', 'A seven-storey pagoda by the lake. Each level is smaller than the one below, and the roof edges curl gently upwards.') },
  { id: 'hdb', name: LL('组屋区', 'HDB Estate'), color: '#e07a5f', fact: LL('大约八成新加坡居民住在组屋里。几栋组屋中间常有游乐场和“健身角”，楼下空空的“组屋底层”可以办活动和聚会。', 'About 8 in 10 Singapore residents live in HDB flats. Between the blocks there are often playgrounds and “fitness corners”, and the open “void deck” on the ground floor is used for events and gatherings.') },
  { id: 'condo', name: LL('公寓区', 'Condo'), color: '#3f9e9a', fact: LL('私人公寓有门卫室、游泳池和健身房，住户一起使用。新加坡大约每六户人家，就有一户住在公寓里。', 'Private condos have a guardhouse, a swimming pool and a gym that the residents share. About 1 in every 6 households in Singapore lives in a condo.') },
  { id: 'landed', name: LL('有地住宅区', 'Landed Estate'), color: '#d0703f', fact: LL('有地住宅连着自己的一块地：有排屋、半独立洋房和独立洋房，门前有车位和小花园。大约每二十户人家有一户住这样的房子。', 'Landed homes come with their own piece of land. There are terrace houses, semi-detached houses and bungalows, with a parking space and a small garden in front. About 1 in 20 households lives in one.') },
  { id: 'orchard', name: LL('乌节路', 'Orchard Road'), color: '#9a3b3b', fact: LL('名字来自从前路边的果园和种植园。现在这里是最有名的购物街，两旁种满大雨树；义安城的两座大楼用红褐色花岗岩建成。', 'It is named after the orchards and plantations that once lined the road. Today it is the most famous shopping street, lined with big rain trees. The two towers of Ngee Ann City are built of reddish-brown granite.') },
  { id: 'china', name: LL('牛车水', 'Chinatown'), color: '#d16a7c', fact: LL('彩色的店屋楼下开店、楼上住人，门前有遮阳挡雨的“五脚基”。街口红色的佛牙寺按唐朝风格建造，街上挂满红灯笼。', 'The colourful shophouses have shops downstairs and homes upstairs, with a covered “five-foot way” in front to keep off the sun and rain. The red Buddha Tooth Relic Temple at the corner is built in Tang dynasty style, and red lanterns hang along the streets.') },
  { id: 'river', name: LL('新加坡河', 'Singapore River'), color: '#3c93b4', fact: LL('从前河上挤满运货的驳船，现在小船载着游客慢慢游览，河边还常能看到一家家野生水獭在玩耍、抓鱼。', 'Long ago the river was crowded with bumboats carrying goods. Now small boats take visitors on slow tours, and you can often see families of wild otters playing and catching fish by the river.') },
];

// Friendly characters who share facts. `at` is [polar angle, azimuth] on the planet.
// `id` stays the same in both languages (saves list the friends you have met by it); `name` is what is shown.
const SG_NPCS = [
  {
    id: '邮递员阿乐', // i18n-ok: save key, not shown
    name: LL('邮递员阿乐', 'Postman Ah Lok'), at: [0.74, Math.PI / 6],
    look: { skin: 2, hair: 0, hairColor: 0, outfit: '#3a8f5c', pants: 0, bag: '#f2b632', extra: 2 },
    lines: [LL('新加坡的邮编有 6 位数字，我一看就知道是哪一栋楼！', 'Singapore postal codes have 6 digits. One look and I know exactly which building it is!'), LL('组屋每一栋都有自己的编号，送信前我会先规划好路线。', 'Every HDB block has its own number. Before I deliver the letters, I plan my route.'), LL('有些包裹要坐飞机、轮船，跨过大海才能送到你手里。', 'Some parcels travel by plane or ship across the sea before they reach you.')],
  },
  {
    id: '消防员小勇', // i18n-ok: save key, not shown
    name: LL('消防员小勇', 'Firefighter Yong'), at: [0.74, Math.PI * 5 / 6],
    look: { skin: 1, hair: 3, hairColor: 1, outfit: '#d9473c', pants: 0, bag: '#f4f4f4', extra: 3, hat: '#e2483d', trim: '#f2e14b' },
    lines: [LL('我是民防部队的消防员，不只灭火，还会教大家防火知识。', "I'm a firefighter with the Singapore Civil Defence Force (SCDF). I don't just put out fires. I also teach people how to keep safe from fires."), LL('遇到火灾要弯下腰、捂住口鼻，沿着安全出口撤离。', 'If there is a fire, stay low, cover your nose and mouth, and leave by the emergency exit.'), LL('遇到紧急情况，拨打 995 叫消防车和救护车！', 'In an emergency, call 995 for fire engines and ambulances!')],
  },
  {
    id: '导游阿美', // i18n-ok: save key, not shown
    name: LL('导游阿美', 'Tour Guide Ah Mei'), at: [Math.PI - 8.4 / 33, Math.PI * 205 / 180],
    look: { skin: 1, hair: 1, hairColor: 0, outfit: '#e85d75', pants: 1, bag: '#ffc93c', extra: 2 },
    lines: [LL('新加坡有四种官方语言：英语、华语、马来语和淡米尔语。', 'Singapore has four official languages: English, Mandarin, Malay and Tamil.'), LL('鱼尾狮喷出的水，一直流进滨海湾里。', 'The water spouting from the Merlion flows straight into Marina Bay.'), LL('新加坡的国花叫“卓锦·万代兰”，是一种紫色的胡姬花。', "Singapore's national flower is the Vanda Miss Joaquim, a purple orchid.")],
  },
  {
    id: '园艺师花花', // i18n-ok: save key, not shown
    name: LL('园艺师花花', 'Gardener Hua Hua'), at: [0.74, Math.PI * 3 / 2],
    look: { skin: 0, hair: 1, hairColor: 2, outfit: '#9b6fe0', pants: 2, bag: '#4fb393', extra: 5 },
    lines: [LL('擎天树上种满了真正的植物，有的还装着太阳能板，会收集雨水。', 'The Supertrees are covered in real plants. Some have solar panels, and they collect rainwater too.'), LL('新加坡被叫做“花园城市”，路边到处都是大树。', 'Singapore is called a “Garden City”: big trees line the roads everywhere.'), LL('雨树的树冠像一把大伞，能给路人遮阳。', 'The top of a rain tree spreads out like a big umbrella, giving shade to people walking by.')],
  },
  {
    id: '巴士车长阿明', // i18n-ok: save key, not shown
    name: LL('巴士车长阿明', 'Bus Captain Ah Ming'), at: [1.225, Math.PI * 95 / 180],
    look: { skin: 2, hair: 0, hairColor: 0, outfit: '#4fa63a', pants: 0, bag: '#2f4f8f', extra: 0 },
    lines: [LL('上车下车都要拍一下卡，车费会自动算好。', 'Tap your card when you get on and when you get off. The fare is worked out for you.'), LL('新加坡的车靠左行驶，过马路要先看右边！', 'In Singapore, cars drive on the left, so look right first before you cross the road!'), LL('走到巴士站就能坐车，一下子就到星球另一边。', "Walk to a bus stop and hop on. You'll be on the other side of the planet in no time!")],
  },
];

// the planet being played picks its own careers, landmarks and people (Egypt's are only loaded when you are there)
const EG = EGYPT ? await import('./egypt/data.js') : null;
export const JOBS = EG ? EG.JOBS : SG_JOBS;
export const LANDMARKS = EG ? EG.LANDMARKS : SG_LANDMARKS;
export const NPCS = EG ? EG.NPCS : SG_NPCS;
if (EG) Object.assign(ICONS, EG.ICONS);
