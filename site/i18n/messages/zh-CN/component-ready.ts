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
  },
  samples: {
    buttons: ['报名', '看看安排', '问一个问题'],
    steps,
    dates,
    questions,
    title: '港口菜园开放日',
    intro: '每个周六，我们一起种菜、浇水、吃饭。来一个小时也行，待一整天也行。',
    stepsTitle: '第一天上午',
    datesTitle: '菜园的来历',
    questionsTitle: '来之前',
  },
};
