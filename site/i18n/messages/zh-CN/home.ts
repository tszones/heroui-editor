export const home = {
  seo: {
    title: 'HeroUI Editor — 面向 HeroUI 的 React 块编辑器',
    description:
      '基于 HeroUI v3 和 Lexical 的 React 块编辑器。阅读快速开始、试用实时示例，并在项目中修改工具栏源码。',
  },
  hero: {
    titleLine1: '自在书写，',
    titleLine2: '融入 HeroUI。',
    body: '基于 Lexical 的 React 块编辑器。用熟悉的快捷键书写，组织文档，再把控件改成你的样子。',
    primaryCta: '阅读快速开始',
    secondaryCta: '浏览示例',
    installNote: '开发中。可在此试用，npm 包尚未发布。',
    demoLoading: '正在加载编辑器演示',
  },
  foundations: {
    title: '建立在熟悉的基础之上。',
  },
  features: {
    title: '块、快捷键，以及可以自己改的源码。',
    body: '组织文档、用键盘保持思路连贯，再把内容带入自己的应用。',
    preview: {
      task: '任务',
      owner: '负责人',
      mobileLayout: '移动端布局',
      leo: 'Leo',
      checkShortcuts: '检查快捷键',
      checkmark: '✓',
    },
    items: [
      {
        key: 'blocks',
        title: '由块组成的文档',
        body: '标题、列表、清单、引用、代码和分隔线。不止是纯文本的归宿。',
      },
      {
        key: 'keyboard',
        title: '双手不离键盘',
        body: 'Markdown 快捷输入、斜杠命令和熟悉的格式快捷键，让思路不停顿。',
      },
      {
        key: 'controls',
        title: '控件出现在需要的地方',
        body: '格式工具栏、选区工具栏和块边栏。按需选用合适的部分。',
      },
      {
        key: 'theme',
        title: '主题贯穿始终',
        body: '从第一段到最后一级菜单，都使用 HeroUI 组件和 token，自带浅色与深色。',
      },
      {
        key: 'portable',
        title: '内容始终可迁移',
        body: '保存 Lexical JSON，或通过 Markdown 和 HTML 导入导出文档。',
      },
      {
        key: 'extend',
        title: '为你的想法留空间',
        body: '从 Editor 组件开始，再用 Lexical 扩展组合自己的控件。',
      },
    ],
  },
  quickStart: {
    title: '先体验，再决定如何集成。',
    body: '核心包仍在私有开发中，尚未发布到 npm。目前可操作实时演示，并查看已提供的示例源码。',
    guideLink: '阅读快速开始',
    steps: [
      {
        title: '1. 试写一份文档',
        body: '打开模板或实时示例，在浏览器中试用格式、Markdown、表格与导出。',
      },
      {
        title: '2. 查看示例源码',
        body: '在源码注册表中阅读布局与工具栏文件。要在自己的应用中运行，仍需取得尚未发布的核心包。',
      },
      {
        title: '3. 了解开发进展',
        body: '在选用前查看路线图，核对当前能力和计划中的工作。',
      },
    ],
  },
  integration: {
    title: '工具栏就在你的仓库里。',
    body: '在 `format-toolbar.tsx` 里修改按钮。核心包负责选区、撤销和文档存储格式，升级包时你的文件保持原样。',
    linkLabel: '查看这两个源码文件',
    fileName: 'note.tsx',
    note: 'React 19、Tailwind CSS v4 和开源的 HeroUI v3 组件。',
  },
  pricingBoundary: {
    title: '开源核心，可选 Blocks Pro。',
    body: '核心编辑器采用 MIT 许可，可免费使用。可选的 Blocks Pro 源码包目前仍是预览，尚未开放售卖。',
    coreName: '编辑器核心',
    free: '免费',
    coreBody:
      '在 MIT 许可下，可在商业应用中使用编辑器、转换功能和可编辑工具栏。npm 包尚未发布。',
    proName: 'Blocks Pro',
    proPrice: '$29',
    proPriceNote: '每位开发者一次性买断',
    proBody:
      '包含两套工作流的源码、集成指南和测试，以及 12 个月更新。目前仅预览，尚未开放售卖。',
    linkLabel: '查看定价与开放情况',
  },
  faq: {
    title: '选用前，你可能想知道',
    body: '许可、安装、技术栈与 Blocks Pro。',
    items: [
      {
        question: 'HeroUI Editor 是开源的吗？',
        answer:
          '编辑器代码采用 MIT 许可，但仓库和 npm 包目前仍为私有开发状态，尚未公开发布。可编辑工具栏、布局和免费模板源码都可以通过源码注册表获取。文档界面的部分改编自 Apache-2.0 许可的 HeroUI 文档，声明见[许可说明](/licenses/NOTICE.txt)。',
      },
      {
        question: '如何安装编辑器？',
        answer:
          'npm 包尚未发布，目前不能从公共包仓库安装。可先操作[实时示例](/examples)并查看[源码注册表](/docs/source-registry)；在其他应用运行这些文件仍需取得核心包。[快速开始](/docs/quick-start)展示了集成方式。',
      },
      {
        question: '需要什么技术栈？',
        answer:
          'React 19、Tailwind CSS v4 和 HeroUI v3（`@heroui/react` 与 `@heroui/styles`）。编辑器使用 Lexical 0.54。严格的 TypeScript 项目可能需要在 lib 列表中加入 ES2023.Intl 和 ESNext.Disposable，详见[安装说明](/docs/installation)。',
      },
      {
        question: '它与 Tiptap、BlockNote 或 Lexical 有什么区别？',
        answer:
          '它直接构建在 Lexical 之上，使用 HeroUI v3 控件和 React Aria 交互。这里的 Lexical 是文档引擎，不是另一层产品封装；Tiptap 和 BlockNote 各自引入了自己的扩展层和 UI 层。如果你的应用已经在用 Lexical 和 HeroUI，可以保留两者，只维护自己仓库里的工具栏源码。当前可用能力见[路线图](/docs/roadmap)。',
      },
      {
        question: '可以商用吗？Blocks Pro 多了什么？',
        answer:
          'MIT 许可的核心包可以用于商业应用。Blocks Pro 计划以每位开发者一次性 $29 的价格提供额外的工作流源码、集成指南和测试，并包含 12 个月更新。目前仅预览，尚未开放售卖。详见[定价](/pricing)。',
      },
    ],
  },
  agent: {
    title: '在配合编码助手工作？',
    body: '分享文档索引、安装 agent 技能，或用 CLI 离线打印指南和示例。',
    aiToolsGuide: 'AI 工具指南',
    agentSkill: 'Agent 技能',
  },
  closing: {
    title: '给下一个想法留出空间。',
    body: '先在真实文档里试写，再了解如何融入你的 React 应用。',
    primaryCta: '阅读快速开始',
    secondaryCta: '浏览示例',
  },
  demo: {
    title: '这份文档，交给你来改',
    reset: '重置文档',
    editorLabel: '交互式编辑器演示',
    legend: '演示预设',
    presets: {
      checklist: '发布清单',
      code: '代码与图表',
    },
    hints: {
      checklist: '编辑表格单元格、勾选复选框，或输入 @Mina 和 /date。',
      code: '修改高亮代码、更改 Mermaid 围栏语言，或输入 / 插入更多块。',
    },
    placeholder: '写点什么。输入 / 插入块。',
    playground: '打开完整演练场',
    templates: '模板',
  },
};
