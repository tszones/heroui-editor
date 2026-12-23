import type { EditorMessages } from '../editor-messages.tsx';

export const zhLinkMessages: EditorMessages['link'] = {
  placeholder: '粘贴或输入链接',
  placeholderSections: '粘贴链接，或搜本文的标题',
  apply: '应用',
  remove: '移除',
  cancel: '取消',
  label: '链接地址',
  panel: '链接',
  text: '文字',
  visit: '打开链接',
  copy: '复制链接',
  copied: '已复制',
  edit: '编辑链接',
  invalid: '请填写网址、邮箱，或以 / 开头的路径。',
  search: '搜索页面或粘贴链接',
  pages: '页面',
  noPages: '没有找到页面',
  searchFailed: '搜索失败，仍然可以粘贴链接。',
  linkTo: '链接到 {url}',
};
