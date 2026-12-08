// The Egyptologist at the Bibliotheca Alexandrina: reading hieroglyphs and sharing ancient Egypt.
import { LL } from '../../i18n.js';

export const job = {
  id: 'scribe', job: LL('埃及学家', 'Egyptologist'), place: LL('亚历山大图书馆', 'Bibliotheca Alexandrina'), color: '#3559b8',
  skills: ['curious', 'logic', 'empathy'],
  icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="13" y="4" width="22" height="34" rx="11" fill="none" stroke="#fff" stroke-width="4"/><path d="M10 43h28" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="15" r="3.6" fill="#fff"/><path d="M18.5 23h11M18.5 30h11" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  intro: LL('研究古埃及的文字、历史和文化，读懂象形文字，把古人的故事讲给大家听。', 'Studies the writing, history and culture of ancient Egypt, reads hieroglyphs and shares the stories of the past with everyone.'),
  path: [
    [LL('大学', 'University'), LL('学埃及学、历史或语言', 'Study Egyptology, history or languages')],
    [LL('学古文字', 'Learn ancient scripts'), LL('花好几年学象形文字和古埃及语的语法', 'Spend years learning hieroglyphs and the grammar of ancient Egyptian')],
    [LL('研究和分享', 'Research and share'), LL('读博士、写论文，也给博物馆和书写介绍', 'Do a PhD and write research, and also write for museums and books')],
  ],
  outro: LL('象形文字沉默了一千多年，是靠罗塞塔石碑和一代代学者的耐心，才重新“开口说话”。', 'Hieroglyphs fell silent for well over a thousand years. The Rosetta Stone and generations of patient scholars made them speak again.'),
  mentor: {
    name: LL('野兔教授', 'Professor Hare'), role: LL('亚历山大图书馆 · 埃及学家', 'Bibliotheca Alexandrina · Egyptologist'), kind: 'bunny', fur: '#d8c29e',
    hello: LL('欢迎来到亚历山大图书馆！很久以前，这座城市有古代世界最有名的图书馆。我是野兔教授，长耳朵最喜欢听古老的故事。今天我们来学古埃及人的文字——你能用象形文字写出自己的名字吗？',
      "Welcome to the Bibliotheca Alexandrina! Long ago this city had the most famous library of the ancient world. I'm Professor Hare, and my long ears love old stories. Today we'll learn the writing of ancient Egypt. Can you write your name in hieroglyphs?"),
  },
  type: [LL('解密高手', 'Code Cracker'), LL('喜欢文字和谜题，爱问为什么，也爱把知道的讲给别人听', 'love words and puzzles, always ask why, and enjoy sharing what you know')],
  abilities: [
    [LL('读象形文字', 'Reading hieroglyphs'), LL('认出符号代表的读音和意思', 'Know the sounds and meanings of the signs')],
    [LL('比较线索', 'Comparing clues'), LL('像罗塞塔石碑那样，用认识的文字破解不认识的', 'Like the Rosetta Stone, use a script you know to crack one you don\'t')],
    [LL('整理资料', 'Cataloguing'), LL('给文献和文物分类、编号', 'Sort and number old texts and objects')],
    [LL('讲故事', 'Storytelling'), LL('用简单的话把历史讲清楚', 'Explain history in simple words')],
  ],
  day: [
    ['09:00', LL('在图书馆研究一卷纸莎草文书的照片', 'Study photos of a papyrus scroll in the library')],
    ['11:00', LL('和同事讨论一个看不懂的符号', 'Talk over a puzzling sign with colleagues')],
    ['14:00', LL('给新收到的书和资料编目录', 'Catalogue newly arrived books and papers')],
    ['16:00', LL('给来参观的学生讲古埃及人的一天', 'Tell visiting students about a day in ancient Egypt')],
  ],
  subjects: [
    [LL('语文', 'Reading and writing'), LL('读得多、写得清楚，学会讲故事', 'Read a lot, write clearly and learn to tell stories')],
    [LL('历史', 'History'), LL('认识古埃及和地中海边的古代文明', 'Learn about ancient Egypt and the old Mediterranean world')],
    [LL('外语', 'Languages'), LL('学者们用阿拉伯语、英语、法语、德语写研究', 'Scholars write in Arabic, English, French and German')],
  ],
  ask: [
    [LL('象形文字是画画吗？', 'Are hieroglyphs just pictures?'), LL('不只是！很多符号代表一个读音，就像字母；还有的代表整个词。', 'Not just pictures! Many signs stand for a sound, like letters, and some stand for a whole word.')],
    [LL('古埃及人从哪边开始读？', 'Which way did they read?'), LL('看小鸟和人的脸朝哪边，就从那边读起。可以从右往左、从左往右，还能从上往下！', 'Look at which way the birds and faces point, and start reading from that side. It can go right to left, left to right, or even top to bottom!')],
    [LL('罗塞塔石碑为什么这么重要？', 'Why is the Rosetta Stone so important?'), LL('它用三种文字刻着同一份公告，其中一种是学者看得懂的古希腊文，所以能对照着破解象形文字。', 'It has the same message in three scripts. One was ancient Greek, which scholars could read, so they could compare them to crack the hieroglyphs.')],
    [LL('我现在能做什么准备？', 'How can I get ready now?'), LL('多读书、多猜谜；试着自己发明一套密码，给朋友写一封信！', 'Read lots and solve puzzles. Try inventing your own secret code and writing a letter to a friend!')],
  ],
};
