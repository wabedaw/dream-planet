# 梦想星球 · Dream Planet

一个给小朋友玩的 3D 职业体验小游戏。你在一颗小小的“新加坡星球”上走来走去，走进 8 个职业中心，读展板、和同事聊天、通过导师的测试，然后上岗体验一份工作，收集职业护照上的印章。

**在线玩：<https://wabedaw.github.io/dream-planet/>**（电脑或平板的浏览器都可以，手机也能玩）

游戏有中文和英文两种语言，默认是英文。在标题页右下角或“怎么玩”页面里可以切换；也可以在网址后面加 `?lang=zh`（中文）或 `?lang=en`（英文）。

## 8 个职业

| 职业 | 地点 |
| --- | --- |
| 航空工程师 | 樟宜机场 |
| 儿科医生 | 中心医院 |
| 熟食小贩 | 小贩中心 |
| 程序员 | 新加坡科技研究局 |
| 水务工程师 | 新生水厂 |
| 理财规划师 | 莱佛士坊 |
| 酒店经理 | 滨海湾金沙 |
| 策展人 | 滨海艺术中心 |

## 星球上还有

- 滨海湾、鱼尾狮、摩天观景轮、滨海湾花园、星耀樟宜等地标，每个都有一句小知识
- 组屋区（带健身角）、公寓区、有地住宅区、乌节路、牛车水
- 绕星球一圈的新加坡河，7 座桥，河里住着一家水獭
- 环岛公路、巴士站和巴士，可以坐车去别的地方
- 白天 / 夜晚切换：晚上路灯、窗户和桥都会亮起来
- 每完成一个职业，就能在晚上去滨海湾的烟花台放一场烟花
- 星耀樟宜旁边的任意门：打开它，在星图上看看埃及、中国、美国、法国、日本、澳大利亚等别的星球（建造中，敬请期待）

## 怎么玩

| 操作 | 作用 |
| --- | --- |
| WASD / 方向键，或左下角摇杆 | 在星球上走路 |
| 点击地面或职业中心 | 自动走过去 |
| 拖动画面 / 滚轮 | 转动视角、拉近拉远 |
| E 或回车 | 走进附近的职业中心、坐巴士、放烟花 |
| P | 打开职业护照 |
| M | 开关背景音乐 |
| N（或右上角月亮按钮） | 白天和夜晚切换 |

## 在自己电脑上运行

游戏是纯网页（HTML + JavaScript 模块），不需要安装或打包，但要用一个本地网页服务器打开（直接双击 `index.html` 浏览器会拦住 JavaScript 模块）：

```bash
cd dream-planet
python3 -m http.server 8000
```

然后在浏览器里打开 <http://localhost:8000>。

3D 引擎是 [Three.js](https://threejs.org/) r170，从 jsDelivr 加载；字体来自 Google Fonts。所以第一次打开时需要联网。

## 文件

- `index.html`、`css/style.css`：页面和界面
- `js/main.js`：游戏主循环、镜头、操作
- `js/world.js`、`js/districts.js`、`js/builds.js`、`js/nature.js`：星球、道路、河流、建筑和植物
- `js/inside.js`、`js/rooms.js`、`js/people/`：8 个职业中心的室内场景和人物
- `js/games.js`：各个职业的小游戏和测试
- `js/night.js`、`js/fireworks.js`、`js/otters.js`：夜晚、烟花秀、水獭
- `js/data.js`：职业、地标和知识内容
- `js/portal.js`：任意门和星图
- `js/i18n.js`、`js/people/en/`、`docs/glossary-en.md`：英文版（语言切换、英文人物对话、英文词表）
- `docs/职业设计分析.md`：设计思路和每次更新的记录

## 说明

游戏里的建筑参照新加坡的真实地标和公共场所设计，但没有使用任何公司、品牌的名字或标志。所有题目、对话和美术都是原创的。

## English

Dream Planet is a 3D career adventure for children. Walk around a little Singapore planet, step into 8 career centres, read the info boards, chat with colleagues, pass the mentor's test and try out each job's work stations. The Wonder Door beside Jewel Changi opens a star map of other planets that are still being built.

**Play online: <https://wabedaw.github.io/dream-planet/>** (English by default; switch to Chinese with the 中文 button or add `?lang=zh` to the address).

To run it on your own computer, start a local web server in the folder (`python3 -m http.server 8000`) and open <http://localhost:8000>.
