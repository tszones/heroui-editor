import type { componentPanels as en } from '../en/component-panels.ts';

export const componentPanels: typeof en = {
  jump: '跳到',
  groups: {
    links: '链接',
    findPanels: '查找替换',
    outlines: '目录',
    commentPanels: '评论',
  },
  names: {
    'link-card': '悬停卡片',
    'link-inline': '原地编辑',
    'link-picker': '搜索页面',
    'find-bar': '右上角小条',
    'find-dock': '手机底栏查找',
    'find-sidebar': '全部结果',
    'outline-tree': '左侧树',
    'outline-bar': '当前章节',
    'outline-lines': '右侧细线',
    'comment-margin': '页边对齐',
    'comment-sidebar': '筛选列表',
    'comment-bubble': '正文里弹出',
  },
  descriptions: {
    'link-card': '显示链接去向，可以打开、复制、编辑或移除。',
    'link-inline': '这一行原地变成文字和地址两个输入框。',
    'link-picker': '搜索你的站内页面，也可以粘贴网址。',
    'find-bar': '正文右上角的小方框，替换在下方展开。',
    'find-dock': '底部横条，按钮 44 像素，拇指容易点到。',
    'find-sidebar': '列出每一处匹配和所在句子，按标题分组。',
    'outline-tree': '一列可以折叠的标题，标出正在看的一节。',
    'outline-bar': '顶部显示正在看的一节，可以上一节、下一节或展开列表。',
    'outline-lines': '边上每个标题一条细线，展开后显示标题。',
    'comment-margin': '卡片和原文对齐，给打开的那张让出位置。',
    'comment-sidebar': '未解决、已解决和原文已删除的评论都在一列里筛选。',
    'comment-bubble': '对话直接出现在这几个字下面。',
  },
};
