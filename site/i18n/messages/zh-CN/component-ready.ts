import type { componentReady as en } from '../en/component-ready.ts';

const steps = [
  ['领一副手套', '挂在大门后面的小屋里。'],
  ['找到你的菜畦', '木牌上写着你的名字。'],
  ['走之前浇一次水', '早上浇，贴着土浇。'],
];
const dates = [
  ['三月', '最早的十块菜畦', '邻居们用一个周末搭好了。'],
  ['六月', '周六开放', '谁都可以来帮忙。'],
  ['九月', '丰收晚餐', '一张长桌，四十把椅子。'],
];
const questions = [
  ['没种过菜可以来吗？', '可以，第一天会有人带着你。'],
  ['下雨怎么办？', '照常见面，在温室里干活。'],
  ['能带孩子吗？', '能，要有大人陪着。'],
];

export const componentReady: typeof en = {
  group: '块',
  article: '放在一篇文章里',
  names: {
    'buttons-start': '按钮',
    'buttons-center': '按钮：居中',
    'buttons-fill': '按钮：占满一行',
    'steps-line': '步骤：连线',
    'steps-divided': '步骤：大号数字',
    'steps-check': '步骤：逐步打勾',
    'timeline-line': '时间线',
    'timeline-side': '时间线：日期在左侧',
    'timeline-across': '时间线：横向滑动',
    'faq-fold': '常见问题：可以收起',
    'faq-columns': '常见问题：左问右答',
    'faq-cards': '常见问题：卡片',
    'gallery-grid': '图片组：网格',
    'gallery-slide': '图片组：左右翻',
    'gallery-compare': '图片组：前后对比',
    'chart-bar': '柱状图',
    'chart-line': '折线图',
    'chart-pie': '环形图',
    'stats-row': '数字卡：并排',
    'stats-cards': '数字卡：卡片',
    'stats-list': '数字卡：每行一个',
    'pros-cons-columns': '优缺点：左右两栏',
    'pros-cons-cards': '优缺点：带底色',
    'pros-cons-rows': '优缺点：上下两行',
    'people-cards': '人物卡',
    'people-rows': '人物卡：每行一个',
    'people-byline': '人物卡：小号并排',
    'audio-line': '音频：一行',
    'audio-card': '音频：带倍速和快进',
  },
  samples: {
    buttons: ['报名', '看看安排', '问一个问题'],
    steps,
    dates,
    questions,
    pictures: ['清晨的田野', '十月末', '晚餐之后'],
    compared: ['一月', '六月'],
    chart: {
      title: '每个月来了多少人',
      series: ['今年', '去年'],
      points: ['五月', '六月', '七月', '八月', '九月'],
    },
    shares: {
      title: '菜畦里种了什么',
      points: ['蔬菜', '香草', '花', '浆果'],
    },
    numbers: [
      ['1,284', '今年来过的人'],
      ['40', '块菜畦'],
      ['98%', '想再来一次'],
    ],
    sides: [
      ['优点', '吃得到自己种的菜', '每周都认识新邻居'],
      ['缺点', '鞋会沾泥', '放假时也得有人浇水'],
    ],
    people: [
      ['林秋禾', '照看温室'],
      ['周一帆', '安排菜畦，订种子'],
      ['陈素云', '周六给大家做饭'],
    ],
    audio: '温室的早晨',
    title: '港口菜园开放日',
    intro: '每个周六，我们一起种菜、浇水、吃饭。来一个小时也行，待一整天也行。',
    stepsTitle: '第一天上午',
    datesTitle: '菜园的来历',
    questionsTitle: '来之前',
    numbersTitle: '这一季的数字',
    picturesTitle: '冬天和夏天',
    sidesTitle: '适合你吗',
    peopleTitle: '你会遇到谁',
  },
};
