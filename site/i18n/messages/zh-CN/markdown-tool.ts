export const markdownTool = {
  title: 'Word 转 Markdown',
  pageTitle: 'Word 转 Markdown：粘贴 Word、Google 文档、飞书内容',
  metaDescription:
    '从 Word、Google 文档、飞书、Notion 或网页复制，粘贴后拿走干净的 Markdown 或 HTML。嵌套列表、表格和代码都保留。免费，不上传。',
  lead: '从 Word、Google 文档、飞书、Notion 或网页复制，粘贴到这里，拿走干净的 Markdown。文字只留在这个浏览器里。',
  document: '文档',
  placeholder: '粘贴到这里',
  openFile: '打开文件',
  clear: '清空',
  result: '结果',
  format: '格式',
  example: '看一个示例',
  download: '下载',
  downloadFailed: '下载失败',
  headings: '标题起始级别',
  asPasted: '与原文相同',
  tables: '表格',
  pictures: '图片',
  keep: '保留',
  leaveOut: '去掉',
  pictureFiles: '文档里带有 {count} 张图片，下载时会一起保存。',
  isHtml: '这是一段 HTML 源代码。',
  convertHtml: '转换',
  problems: {
    word: '暂时不能直接打开 Word 文件。请在 Word 里打开，全选复制后粘贴到这里。',
    format: '请选择 Markdown、HTML 或文本文件。',
  },
  keptTitle: '哪些内容会保留',
  kept: [
    ['标题、粗体、斜体、删除线、链接', '保留'],
    ['嵌套列表、有序列表、待办清单', '保留，字母和罗马数字编号变成数字'],
    ['表格', '保留。有合并单元格，或格子里有列表和代码时，把表格选为 HTML。'],
    ['代码块', '保留，原文标明语言时一并带上'],
    ['下划线、高亮、上标、下标', '写成 HTML 标签，GitHub 能正常显示'],
    ['图片', '网页上的图片保留地址，Word 里的图片存成文件'],
    ['颜色、字体、对齐', '去掉'],
  ],
  madeWith: '使用这个编辑器制作：',
  sample: `# 发布计划

周五上线**新编辑器**，先看一遍[说明](https://heroui-editor.tszones.com/zh-CN/docs/introduction)。

1. 检查构建
    - 运行测试
    - 在手机上试一遍
2. 通知团队

| 任务 | 负责人 |
| --- | --- |
| 截图 | 小林 |
| 更新日志 | 小周 |

\`\`\`bash
bun run build
\`\`\``,
};
