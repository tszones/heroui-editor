import type { EditorLanguage } from '../editor-messages.tsx';

export const zhLayoutNames = {
  split: '双栏',
  card: '卡片',
  columns: '三栏',
  collapsible: '折叠区',
};

/** Styles of tables, code and callouts. */
export const zhBlockStyleMessages = {
  blockStyles: {
    open: '块样式',
    sideHeader: '左侧表头',
    totals: '合计行',
    compact: '紧凑',
    total: '合计',
    wrap: '自动换行',
    lineNumbers: '行号',
    fold: '折叠长代码',
    showAll: '展开全部 {count} 行',
    showLess: '收起',
    fileName: '文件名',
    tableTitle: '表格标题',
    source: '出处',
  },
  callout: {
    change: '图标和语气',
    title: '标题',
    tone: '语气',
    icon: '图标',
    noIcon: '不显示图标',
    info: '说明',
    success: '成功',
    warning: '注意',
    danger: '危险',
    neutral: '中性',
  },
  calloutIcons: {
    info: '说明',
    lightbulb: '灯泡',
    check: '对勾',
    warning: '警告',
    stop: '停止',
    note: '便签',
    pin: '图钉',
    star: '星星',
    heart: '爱心',
    flame: '火焰',
    rocket: '火箭',
    bell: '铃铛',
    clock: '时钟',
    book: '书本',
    message: '消息',
    link: '链接',
    lock: '锁',
  },
} satisfies Partial<EditorLanguage>;
