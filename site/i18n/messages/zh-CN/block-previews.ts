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
  proOffer: {
    availableToday: '当前预览中可用',
    plannedFor: 'Blocks Pro 计划功能',
    completeExample: '完整效果示例',
    plannedNote: '（计划中）',
    salesNotice: '尚未开放售卖。关注发布动态，或在 GitHub 上提问。',
    askOnIssues: '在 GitHub issues 提问',
    releaseUpdates: '发布动态',
    availabilityPrefix: '尚未开放售卖。关注',
    availabilityMid: '，或在',
    availabilitySuffix: '中申请早期体验。',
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
    },
  },
};
