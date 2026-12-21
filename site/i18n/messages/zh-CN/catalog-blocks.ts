export const blockMeta = {
  'click-to-edit': {
    title: '点击即编辑',
    description: '就地编辑一条笔记。保存修改，或取消并恢复原文。',
  },
  'sheet-editor': {
    title: '侧边面板编辑器',
    description: '不用离开页面，在侧边面板中编辑项目简报。',
  },
  flashcards: {
    title: '闪卡编辑器',
    description: '分别编辑卡片正面和背面，然后测试卡片。',
    planned: '批量审阅、缺失或重复卡片检查，以及 Anki 导出。',
  },
  workspace: {
    title: '文档工作区',
    description: '在专注写作和完整工具栏之间切换，不丢失编辑内容。',
    planned: '草稿恢复、保存冲突处理和版本还原。',
  },
  'email-editor': {
    title: '邮件模板编辑器',
    description:
      '编辑邮件主题、预抬头和正文，支持变量与实时预览，并可导出 HTML 或纯文本。',
    planned: '保存模板、品牌预设和发送服务接入。',
  },
};

export const registryMeta = {
  'basic-editor': {
    title: '基础编辑器',
    description: '带工具栏的写作界面，可以在项目里直接修改。',
  },
  'format-toolbar': {
    title: '格式工具栏',
    description: '为现有编辑器提供行内格式和历史按钮。',
  },
  'click-to-edit': {
    title: '点击即编辑',
    description: '就地编辑一条笔记。保存修改，或取消并恢复原文。',
  },
  'sheet-editor': {
    title: '侧边面板编辑器',
    description: '不用离开页面，在侧边面板中编辑项目简报。',
  },
};

export const agentPromptsMeta = {
  setup: {
    title: '添加编辑器',
    text: '先看 heroui-editor 技能或安装说明。检查项目是否已有 React 19、HeroUI v3、Tailwind v4 和 Lexical 0.54。heroui-editor@0.1.0 已发布到 npm；只有宿主 manifest 里还没有它时，才用宿主的包管理器安装。阅读安装和快速开始，用现有设计 token 加上可访问的编辑器，并验证键盘编辑和深色模式。',
  },
  toolbar: {
    title: '自定义工具栏',
    text: '阅读源码注册表，并检查本地的 format-toolbar.tsx。宿主 manifest 里还没有 heroui-editor 时，先安装 heroui-editor@0.1.0，再用 basic-editor 和 format-toolbar。只保留加粗、斜体、撤销和重做。保留翻译后的标签和选中状态，不要覆盖本地修改。验证选区格式化、撤销、重做和只读模式。',
  },
  persist: {
    title: '保存与恢复文档',
    text: '阅读公开的内容状态指南 https://heroui-editor.tszones.com/docs/content-state。使用现有存储层。通过 initialState 恢复 Lexical JSON，保存 onChange 返回的序列化值，并在写入失败时保留编辑内容。测试切换文档、撤销、刷新和双栏块。测试使用合成内容。',
  },
  sheet: {
    title: '在侧边面板中编辑',
    text: '先看 heroui-editor 技能或安装说明。宿主项目还没有 heroui-editor 时，安装 heroui-editor@0.1.0。阅读 sheet-editor 示例源码 https://heroui-editor.tszones.com/examples/sheet-editor.md。把免费示例适配到当前应用，草稿和已保存文档分开。验证保存只提交一次，Escape 和取消会丢弃修改，焦点回到触发按钮。在手机宽度下测试，并报告改过的文件。',
  },
};

export const blockDemoLabels = {
  defaultShortcut: '默认',
  titles: {
    paragraph: '段落',
    'heading-1': '一级标题',
    'heading-2': '二级标题',
    'heading-3': '三级标题',
    'bulleted-list': '无序列表',
    'numbered-list': '有序列表',
    checklist: '清单',
    quote: '引用',
    divider: '分隔线',
    'code-block': '代码块',
  },
};
