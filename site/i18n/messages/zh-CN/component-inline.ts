import type { componentInline as en } from '../en/component-inline.ts';

export const componentInline: typeof en = {
  group: '句子里的小件',
  article: '放在一份计划里',
  names: {
    'status-tag': '状态：标签',
    'status-dot': '状态：圆点加文字',
    'status-icon': '状态：只有图标',
    'date-day': '日期',
    'date-full': '日期：写全',
    'date-due': '日期：还剩几天',
    'progress-bar': '进度：横条',
    'progress-ring': '进度：圆环',
    'progress-steps': '进度：五格',
    'rating-stars': '评分：星星',
    'rating-number': '评分：数字',
    'rating-face': '评分：表情',
  },
  samples: {
    tasks: ['登录页', '支付', '搜索'],
    days: ['发邀请函', '给印刷厂打电话', '开门迎客'],
    parts: ['设计', '文案', '翻译'],
    places: ['港口小馆', '街角面包店', '车站咖啡'],
    title: '春季版本',
    due: '上线',
    done: '，目前做到',
    score: '第一批试用的人打了',
    columns: ['部分', '状态', '日期', '进度'],
  },
};
