export const blockMeta = {
  'click-to-edit': {
    title: '点击即编辑',
    description:
      '点击即编辑：在文章里点开一条笔记就地修改，保存后更新原文，或取消并恢复原内容；一个可直接复制的 React 布局模板，基于 heroui-editor 块编辑器。',
  },
  'sheet-editor': {
    title: '侧边面板编辑器',
    description:
      '侧边面板编辑器：不离开当前页面，在右侧面板里打开并编辑项目简报，保存后内容回到正文；一个可直接复制的 React 布局模板，使用 heroui-editor 构建。',
  },
  flashcards: {
    title: '闪卡编辑器',
    description: '分别编辑卡片正面和背面，然后测试卡片。',
  },
  workspace: {
    title: '文档工作区',
    description: '在专注写作和完整工具栏之间切换，不丢失编辑内容。',
  },
  'email-editor': {
    title: '邮件模板编辑器',
    description:
      '编辑邮件主题、预抬头和正文，支持变量与实时预览，并可导出 HTML 或纯文本。',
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
  'block-buttons': {
    title: '按钮',
    description: '一个或几个按钮，按下打开链接。',
  },
  'block-contents': {
    title: '目录',
    description: '把文章的标题列成链接，跟着标题自动更新。',
  },
  'block-steps': {
    title: '步骤',
    description: '带编号的步骤，每步有标题，下面放什么都行。',
  },
  'block-timeline': {
    title: '时间线',
    description: '日期、标题和内容，写历程或更新记录。',
  },
  'block-faq': {
    title: '常见问题',
    description: '一问一答，读者可以逐条打开。',
  },
  'block-gallery': {
    title: '图片组',
    description: '排成网格、左右翻，或者前后对比。',
  },
  'block-chart': {
    title: '图表',
    description: '柱状、折线或占比，数字就在块里的小表格里改。',
  },
  'block-stats': {
    title: '数字卡',
    description: '大号数字，每个配一行说明。',
  },
  'block-pros-cons': {
    title: '优缺点',
    description: '一边写好处，一边写坏处，一行一条。',
  },
  'block-people': {
    title: '人物卡',
    description: '姓名、头像和几句介绍，用来写团队或作者。',
  },
  'block-audio': {
    title: '音频',
    description: '填一个地址就能播放，带倍速和快进。',
  },
  'inline-status': {
    title: '状态',
    description: '放在句子里的状态，名字和颜色能换成自己的。',
  },
  'inline-date': {
    title: '日期',
    description: '放在句子里的日期：今天、周五，或者还剩几天。',
  },
  'inline-progress': {
    title: '进度',
    description: '做到了百分之几，在句子里拖一下或点一下就能改。',
  },
  'inline-rating': {
    title: '评分',
    description: '句子里的一到五颗星，也能显示成数字或表情。',
  },
  'block-product': {
    title: '商品卡片',
    description: '搜索商店，把选中的商品留在文档里。',
  },
  'block-poll': {
    title: '快速投票',
    description: '一个问题和几个选项，读者可以投票。',
  },
  'block-ticket': {
    title: '工单',
    description: '输入工单编号，它就变成卡片。',
  },
  'command-today': {
    title: '今天',
    description: '插入日期的菜单项、工具栏按钮和快捷键。',
  },
  'trigger-variables': {
    title: '变量',
    description: '输入 {{，从菜单里选一个变量。',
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
    text: '先看 heroui-editor 技能或安装说明。检查项目是否已有 React 19、HeroUI v3、Tailwind v4 和 Lexical 0.54。heroui-editor 已发布到 npm；只有宿主 manifest 里还没有它时，才用宿主的包管理器安装，用 pnpm 时写明版本号。阅读安装和快速开始，用现有设计 token 加上可访问的编辑器。运行 `npx heroui-editor@latest doctor --json`，解决它报告的问题。最后验证键盘编辑和深色模式。',
  },
  toolbar: {
    title: '自定义工具栏',
    text: '阅读组件源码页，并检查本地的 format-toolbar.tsx。宿主 manifest 里还没有 heroui-editor 时，先安装 heroui-editor，再用 basic-editor 和 format-toolbar。只保留加粗、斜体、撤销和重做。保留翻译后的标签和选中状态，不要覆盖本地修改。验证选区格式化、撤销、重做和只读模式。',
  },
  persist: {
    title: '保存与恢复文档',
    text: '阅读公开的内容状态指南 https://heroui-editor.tszones.com/docs/content-state。使用现有存储层。通过 defaultValue 恢复 Lexical JSON，保存 onChange 返回的序列化值，并在写入失败时保留编辑内容。测试切换文档、撤销、刷新和双栏块。测试使用合成内容。',
  },
  sheet: {
    title: '在侧边面板中编辑',
    text: '先看 heroui-editor 技能或安装说明。宿主项目还没有 heroui-editor 时，安装 heroui-editor。阅读 sheet-editor 示例源码 https://heroui-editor.tszones.com/examples/sheet-editor.md。把免费示例适配到当前应用，草稿和已保存文档分开。验证保存只提交一次，Escape 和取消会丢弃修改，焦点回到触发按钮。在手机宽度下测试，并报告改过的文件。',
  },
};

export const blockDemoLabels = {
  defaultShortcut: '默认',
  titles: {
    paragraph: '段落',
    'heading-1': '标题 1',
    'heading-2': '标题 2',
    'heading-3': '标题 3',
    'bulleted-list': '无序列表',
    'numbered-list': '有序列表',
    checklist: '清单',
    quote: '引用',
    divider: '分隔线',
    'code-block': '代码块',
  },
  samples: {
    paragraph: '默认的块就是段落。按 Enter 再写一段。',
    heading: '标题',
    items: ['第一项', '第二项', '第三项'],
    tasks: ['已经做完', '还没做', '再加一项'],
    quote: '引用自己就是一个块，不只是换了样式的段落。',
    above: '分隔线上面的内容。',
    below: '分隔线下面的内容。',
  },
};
