export const home = {
  seo: {
    title: 'heroui-editor：React 富文本编辑器',
    description:
      'heroui-editor 是免费、MIT 许可的 React 富文本编辑器，适配 HeroUI v3。HeroUI Editor Pro 是一次性 $29 的可选付费整页编辑器。',
  },
  hero: {
    titleLine1: '自在书写',
    titleLine2: '融入 HeroUI',
    body: 'heroui-editor 是免费、MIT 许可的开源 React 块编辑器，跟随你的 HeroUI 主题。',
    primaryCta: '阅读安装指南',
    editorLabel: '可编辑的标题',
  },
  stage: {
    pause: '暂停动画',
    play: '播放动画',
    copyInstall: '复制安装命令',
  },
  poster: {
    label: '一份完整文档，换上你的主题',
    themeOptions: '预览主题',
    filmTitle: '看编辑器如何运转',
    closeVideo: '关闭视频',
    filmDescription: '从第一行文字，到表格、代码和图表。',
    play: '看 20 秒演示',
    pause: '暂停操作演示',
    replay: '再看一遍',
    seek: '调整演示进度',
    fullscreen: '切换全屏',
    filmError: '视频暂时无法播放。',
    openVideo: '打开视频',
    useTheme: '使用 {theme} 主题',
    title: '春季版本已经准备好，可以发布了',
    lead: [
      'Mina 写完了更新日志，Leo 正在真机上测试',
      '移动端布局',
      '，周五会交付',
      '最终文案',
      '，然后开始录制演示。',
    ],
    columns: ['任务', '负责人', '状态', '截止', '备注'],
    rows: [
      ['更新日志', 'Mina', '已完成', '周一', '文档里已有链接'],
      ['移动端布局', 'Leo', '进行中', '周三', '再看一眼表格'],
      ['最终文案', 'Mina', '审阅中', '周五', '还剩两处修改'],
    ],
    checks: ['检查快捷键', '录制演示', '补一张截图'],
    quote: '先发布小的改动，再写下改了什么。',
  },
  writing: {
    titleBefore: '输入',
    titleAfter: '接着往下写',
    reset: '重新开始',
    slash: {
      label: '斜杠菜单',
      heading: '发布周',
      line: '每件事由谁负责，列在下面。',
      table: [
        ['任务', '负责人', '状态'],
        ['更新日志', 'Mina', '已完成'],
        ['移动端布局', 'Leo', '进行中'],
      ],
    },
    edits: {
      label: '改稿建议',
      // [before→after] marks one suggested change.
      lines: [
        '这份[草稿→终稿]已经可以[送审并→]发布。',
        '发布时间定在[周五→周一]。',
      ],
    },
    diagram: {
      label: 'Mermaid 图表',
      nodes: ['起草', '审阅', '发布'],
      typed: '法务',
    },
  },
  source: {
    titleLine1: '工具栏',
    titleLine2: '就在你的仓库里',
    linkLabel: '查看源码文件',
    fileName: 'format-toolbar.tsx',
    sample: '每一行都是一个按钮。',
    toggle: '切换{name}',
    moveUp: '上移{name}',
    moveDown: '下移{name}',
  },
  faq: {
    title: '选用前，你可能想知道',
    body: '许可、安装与技术栈。',
    items: [
      {
        question: 'heroui-editor 是开源的吗？',
        answer:
          '是。编辑器采用 MIT 许可，已以 heroui-editor 发布到 npm。可编辑工具栏、布局和免费模板源码在“组件源码”页。HeroUI Editor Pro 是另售的可选产品，一次付清；核心包继续采用 MIT 许可，免费使用。文档界面有一部分改编自 Apache-2.0 的 HeroUI 文档，声明见[许可说明](/licenses/NOTICE.txt)。',
      },
      {
        question: '如何安装编辑器？',
        answer:
          '运行 `npm install heroui-editor @heroui/react @heroui/styles`。[安装说明](/docs/installation)里有 Next.js、Vite、React Router、TanStack Start 和 Astro 可以直接复制的文件；工具栏和布局在[组件源码](/docs/source-registry)，保存文档见[快速开始](/docs/quick-start)。',
      },
      {
        question: '需要什么技术栈？',
        answer:
          'React 19、Tailwind CSS v4 和 HeroUI v3（`@heroui/react` 与 `@heroui/styles`）。编辑器使用 Lexical 0.54。',
      },
      {
        question:
          '它与 Tiptap、BlockNote 或 HeroUI Pro 自带的编辑器有什么区别？',
        answer:
          '它直接构建在 Lexical 之上，使用 HeroUI v3 控件和 React Aria 交互。这里的 Lexical 是文档引擎，不是另一层产品封装；Tiptap 和 BlockNote 各自引入了自己的扩展层和 UI 层。HeroUI Pro 自带 [Rich Text Editor](https://heroui.pro/docs/react/components/rich-text-editor)，它是基于 Tiptap 的可组合组件，保存 Tiptap JSON，需要 HeroUI Pro 许可。HeroUI Editor 采用 MIT 许可，保存 Lexical JSON，使用开源的 HeroUI 组件，工具栏源码放在你自己的仓库里。功能、价格、体积和什么时候该选别家，见[编辑器对比](/docs/compare)。',
      },
      {
        question: '可以用在商业应用里吗？',
        answer:
          '可以。核心 heroui-editor 包、工具栏源码和模板都采用 MIT 许可，不限用户数和文档数。HeroUI Editor Pro 可买可不买，一次性 $29。具体内容见[定价](/pricing)。',
      },
      {
        question: '如何联系支持？',
        answer:
          '许可或接入问题请联系 [support@tszones.com](mailto:support@tszones.com)。',
      },
    ],
  },
  closing: {
    title: '从一条命令开始',
    installation: '安装指南',
    alternatives: '编辑器替代方案',
    compare: '编辑器对比',
    howWeTest: '我们怎么测的',
    playground: 'Playground',
    agentSkill: 'Agent 技能',
  },
};
