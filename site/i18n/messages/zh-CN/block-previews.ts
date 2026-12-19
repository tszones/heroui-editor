export const blockPreviews = {
  flashcard: {
    sides: {
      Front: {
        label: '正面',
        text: '日语里的“komorebi”是什么意思？',
        placeholder: '写下问题',
      },
      Back: {
        label: '背面',
        text: '阳光透过树叶缝隙洒下来的样子。',
        placeholder: '写下答案',
      },
    },
    missingFront: '测试卡片前请先写下问题。',
    missingBack: '测试卡片前请先写下答案。',
    testCard: '测试卡片',
    editCard: '编辑卡片',
    showAnswer: '显示答案',
  },
  workspace: {
    layoutLabel: '写作布局',
    focus: '专注',
    fullToolbar: '完整工具栏',
    editorLabel: '野外笔记',
    seed: [
      '# 野外笔记',
      '## 周日在山脊上',
      '清晨 6:40，第一缕阳光照进草甸。我们先听见了啄木鸟，随后才看到它。',
      '## 下次再来',
      '- [ ] 带上长焦镜头',
      '- [x] 在地图上标出登山口',
    ].join('\n\n'),
  },
  emailEditor: {
    subjectLabel: '邮件主题',
    subjectPlaceholder: '填写邮件主题',
    preheaderLabel: '预抬头',
    preheaderPlaceholder: '主题后显示的简短预览文字',
    bodyLabel: '正文',
    editorLabel: '邮件正文',
    bodyPlaceholder: '填写邮件正文',
    previewTitle: '邮件预览',
    copyHtml: '复制 HTML',
    copyPlainText: '复制纯文本',
    copiedHtml: '已复制 HTML',
    copiedPlainText: '已复制纯文本',
    copyFailed: '无法写入剪贴板，请重试。',
    exportFailed: '导出失败，请重试。',
    invalid: '请填写正文，并确保各字段不超过长度限制。',
    purchaseRequired: '导出此邮件需要购买 Blocks Pro。',
    variablesLabel: '预览示例值：{{name}} → Mina · {{product}} → HeroUI Editor',
    seed: {
      subject: '{{name}}，用 {{product}} 更快编辑邮件',
      preheader: '预览并导出邮件安全 HTML。',
      markdown: [
        '# 给 {{name}} 的产品更新',
        '我们在 {{product}} 中上线了**新的邮件工作流**。编辑主题、预抬头和正文，导出前先查看实时预览。',
        '## 你可以做什么',
        '- 使用熟悉的 Markdown 块写作',
        '- 预览适配邮件的 600px 布局',
        '- 复制干净的 HTML 或纯文本',
        '> 导出文件会保留 {{name}} 和 {{product}} 占位符。',
        '需要帮助时可以阅读[模板指南](https://heroui-editor.tszones.com/zh-CN/docs/blocks)。',
        '谢谢，\n{{product}} 团队',
      ].join('\n\n'),
    },
  },
  proOffer: {
    availableToday: '当前预览中可用',
    plannedFor: 'Blocks Pro 计划功能',
    completeExample: '完整效果示例',
    plannedNote: '（计划中）',
    askOnIssues: '在 GitHub issues 提问',
    releaseUpdates: '发布动态',
    details: {
      flashcards: {
        today:
          '分别填写卡片正反面，点击“测试卡片”，再点击“显示答案”。卡片始终可编辑，所有内容都留在当前浏览器中。',
        sampleTitle: '闪卡审阅与导出示例',
        sampleRows: [
          ['已检查卡片', '12'],
          ['标记重复卡片', '1'],
          ['可导出到 Anki', '11'],
        ],
        sampleNote: '计划效果：批量审阅、重复检查，并一次导出一个 Anki 卡组。',
      },
      workspace: {
        today: '在“专注”和“完整工具栏”之间切换，文字、选区和撤销历史保持不变。',
        sampleTitle: '草稿恢复示例',
        sampleRows: [
          ['发现的已保存草稿', '3 分钟前'],
          ['已恢复版本', '草稿 2'],
          ['保存冲突检查', '未丢失修改'],
        ],
        sampleNote: '计划效果：恢复草稿并还原已保存版本，不丢失编辑内容。',
      },
      'email-editor': {
        today:
          '编辑主题、预抬头和正文，可使用 {{name}} 与 {{product}} 变量。输入时预览会同步更新；Blocks Pro 用户可导出 HTML 或纯文本。',
        sampleTitle: '邮件导出示例',
        sampleRows: [
          ['已替换变量', '2'],
          ['HTML 容器', '600px 表格'],
          ['纯文本链接', '已保留'],
        ],
        sampleNote:
          'Blocks Pro 效果：复制当前主题和正文对应的邮件安全 HTML 或纯文本。',
      },
    },
  },
};
