import { account } from './account.ts';
import { playground } from './playground.ts';

export const pages = {
  examples: {
    title: '示例',
    description:
      '在实时编辑器里试用功能，再打开“查看代码”复制对应的 React 组件。',
    metaDescription:
      '试用 HeroUI Editor 的实时示例并复制 React 源码：表格、代码块、Mermaid 图表、媒体嵌入等。',
    searchLabel: '搜索示例',
    searchPlaceholder: '搜索示例…',
    searchClear: '清空示例搜索',
    emptyMatch: '没有与“{query}”匹配的示例。',
    clearSearch: '清空搜索',
    showing: '显示 {shown} / {total} 个示例{matching}。',
    matching: '，匹配“{query}”',
    docsLink: '阅读文档',
    openPlayground: '在 Playground 中打开',
    blocksGuideLink: '块与格式指南',
    templatesLink: '浏览模板',
    categories: {
      All: '全部',
      Writing: '写作',
      Formatting: '格式',
      Blocks: '区块',
      Document: '文档',
    },
  },
  templates: {
    title: '模板',
    description: '复制免费的 React 组件，或试用 Blocks Pro 工作流预览。',
    metaDescription: '免费的编辑器模板，以及 Blocks Pro 工作流公开预览。',
    pageTitle: '{title} | 模板 | HeroUI Editor',
    freeSource: '免费源码',
    proPreviews: 'Pro 预览',
    plannedLabel: '计划中',
    backToTemplates: '全部模板',
    withCorePackage:
      '安装[核心包](/docs/installation)后，从[源码注册表](/docs/source-registry)添加这个文件。',
    seePricing: '查看定价',
    openPlayground: '在 Playground 中打开',
    tryOtherPro: '试用另一个 Pro 预览',
  },
  pricing: {
    pageTitle: '定价 | HeroUI Editor',
    title: '定价',
    description:
      '从免费编辑器开始。Blocks Pro 提供整套工作流，可按需调整到你的应用中。',
    metaDescription:
      'MIT 许可的编辑器核心免费使用。Blocks Pro 每位开发者一次性 $29，含两套工作流源码、集成指南和测试。',
    core: {
      name: '编辑器核心',
      price: '免费',
      body: '在 MIT 许可下，可在商业应用中使用编辑器、转换功能和可编辑工具栏。从 npm 安装 heroui-editor。',
      cta: '浏览免费源码',
    },
    pro: {
      name: 'Blocks Pro',
      priceNote: '每位开发者一次性买断',
      body: '包含两套工作流的源码、集成指南和测试，以及 12 个月更新。购买后通过 heroui-editor-pro CLI 安装和更新。',
      cta: '试用 Pro 预览',
    },
    license: {
      title: 'Blocks Pro 许可',
      whoPays: '谁需要付费',
      whoPaysBody: '每位可访问源码的开发者一份许可。不按文档或最终用户收费。',
      commercialUse: '商业使用',
      commercialUseBody: '可用于发布多个应用。不能将源码作为模板转售或再分发。',
      updates: '更新',
      updatesBody: '包含 12 个月更新。已获得的版本可永久保留，不会自动续费。',
      support: '支持',
      supportEmail: 'support@tszones.com',
    },
  },
  account,
  playground,
};
