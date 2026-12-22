import type { componentItems as en } from '../en/component-items.ts';

export const componentItems: typeof en = {
  pages: [
    { url: '/docs/quick-start', title: '快速开始', detail: '文档' },
    { url: '/docs/theming', title: '主题', detail: '文档' },
    { url: '/docs/roadmap', title: '路线图', detail: '产品' },
  ],
  people: [
    { id: 'mina', name: '米娜', detail: '设计' },
    { id: 'leo', name: '里奥', detail: '开发' },
    { id: 'aiko', name: '爱子', detail: '研究' },
    { id: 'sam', name: '山姆', detail: '市场' },
    { id: 'noor', name: '努尔', detail: '客服' },
  ],
  kinds: { people: '人员', pages: '页面', dates: '日期' },
  targets: [
    { id: 'mina', name: '米娜', detail: '设计', group: 'people' },
    { id: 'leo', name: '里奥', detail: '开发', group: 'people' },
    { id: 'aiko', name: '爱子', detail: '研究', group: 'people' },
    { id: 'roadmap', name: '路线图', detail: '产品', group: 'pages' },
    { id: 'notes', name: '会议纪要', detail: '团队', group: 'pages' },
    { id: 'today', name: '今天', detail: '星期二', group: 'dates' },
    { id: 'tomorrow', name: '明天', detail: '星期三', group: 'dates' },
  ],
  templates: [
    {
      title: '会议纪要',
      content:
        '# 会议纪要\n\n## 决定\n\n- 渡船照常开\n\n## 接下来\n\n- [ ] 发出纪要\n- [ ] 约下次时间\n',
    },
    {
      title: '本周计划',
      content:
        '# 本周\n\n- [ ] 最重要的一件事\n- [ ] 第二件事\n- [ ] 顺手的小事\n\n## 以后\n\n可以先放一放的。\n',
    },
    {
      title: '项目简介',
      content:
        '# 项目简介\n\n> 一句话说清想法。\n\n## 为什么是现在\n\n## 给谁用\n\n## 第一版\n',
    },
  ],
};
