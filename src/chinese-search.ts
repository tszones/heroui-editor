// Search terms only. Never substitute these into the document or into labels.
const blocks: Record<string, string> = {
  paragraph: '正文 段落',
  bullet: '无序列表 無序列表 項目符號',
  number: '有序列表 编号 編號',
  check: '清单 清單 任务 任务列表 任務 待办 待辦',
  quote: '引用 引言',
  pullQuote: '突出引用',
  code: '代码块 代碼塊 程式碼 區塊',
  callout: '提示块 提示塊 提示框',
  split: '双栏 雙欄 两栏 兩欄 并排 並排',
  columns: '三栏 三欄',
  card: '卡片',
  collapsible: '折叠区 折疊區 展开 展開',
  table: '表格',
  image: '图片 圖片 图像 圖像',
  divider: '分隔线 分隔線 水平線 水平线',
  equation: '公式 数学 數學',
  footnote: '脚注 腳註 註腳',
  emoji: '表情 繪文字',
  date: '日期 时间 時間',
  ruby: '注音 拼音',
  poll: '投票',
  dictation: '听写 聽寫',
  video: '视频 視頻 影片',
  file: '文件 檔案 附件',
  embed: '嵌入 網頁 网页',
  review: '审阅 審閱',
};

export function blockSearchTerms(id: string): string {
  return /^h[1-6]$/.test(id)
    ? `标题 ${id[1]} 標題 ${id[1]} 标题${id[1]} 標題${id[1]}`
    : (blocks[id] ?? '');
}

/** Traditional search words for the small offline colon menu. */
export const emojiTerms: Record<string, string> = {
  grin: '開心 高興',
  wink: '調皮',
  heart: '愛心 紅心',
  thumbsup: '讚 點讚',
  thumbsdown: '反對',
  wave: '揮手 再見',
  celebrate: '慶祝 禮花',
  fire: '熱門',
  eyes: '圍觀',
  check: '對勾 確認',
  cross: '錯誤',
  question: '問號',
  idea: '燈泡 靈感',
  book: '書',
  memo: '筆記',
  pin: '圖釘',
  calendar: '日曆',
  clock: '鬧鐘 時間',
  sun: '太陽',
  cat: '貓',
  tree: '樹',
};
