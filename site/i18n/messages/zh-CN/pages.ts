import { pricingMeta } from '../../pricing-meta.ts';
import { account } from './account.ts';
import { playground } from './playground.ts';

export const pages = {
  examples: {
    title: '示例',
    description:
      '在实时编辑器里试用功能，再打开“查看代码”复制对应的 React 组件。',
    metaDescription:
      '试用 HeroUI Editor 的四十多个可交互示例，涵盖表格、代码块、Mermaid 图表、媒体嵌入、评论和 Markdown，在浏览器里直接编辑并复制 React 源码。',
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
    categories: {
      All: '全部',
      Writing: '写作',
      Formatting: '格式',
      Blocks: '块',
      Document: '文档',
    },
  },
  templates: {
    title: '布局',
    metaTitle: 'React 编辑器布局 | HeroUI Editor',
    metaDescription:
      '点击即编辑和侧边面板编辑器两种 React 布局模板，基于 heroui-editor 块编辑器，可先在页面上试用，再把源码复制进自己的项目。',
    pageTitle: '{title}：React 布局 | HeroUI Editor',
    withCorePackage:
      '安装[核心包](/docs/installation)后，从[组件源码](/docs/source-registry)添加这个文件。',
    retired:
      'Blocks Pro 已停售。买过的用户可以在[购买记录](/purchases)里下载。',
  },
  pricing: {
    pro: {
      pageTitle: pricingMeta['zh-CN'].proTitle,
      metaDescription: pricingMeta['zh-CN'].proDescription,
      body: 'Notion 式的整页文档编辑器，交付 React 源码，直接用在你的 HeroUI 应用里。',
      once: '每位开发者，一次付清',
      buy: '购买',
      trial: '在线试用',
      picture: '在 HeroUI Editor Pro 里打开的发布计划',
      freeTitle: '核心编辑器免费，开源',
      tierNote:
        '核心 heroui-editor 包免费、MIT 许可、已在 npm 开源（npm install heroui-editor）。HeroUI Editor Pro 是另售的可选整页编辑器，一次性 {price}。',
      included: [
        '封面、图标、标题和目录',
        '数据库：看板、表格和日历',
        '评论和修改建议',
        '自动保存、断网草稿和历史版本',
        '导出 Word、PDF 和 Markdown，导入 Notion',
        '手机、深色模式和十种语言',
        'React 源码，12 个月更新',
        '14 天内全额退款',
      ],
      compare: 'Pro 和免费编辑器的对照',
    },
    pageTitle: '定价 | HeroUI Editor',
    metaDescription:
      'HeroUI Editor 采用 MIT 许可，免费使用：React 编辑器、工具栏源码、模板和示例，个人和商业应用都可以用。',
    title: '免费，开源',
    body: '采用 MIT 许可，个人和商业应用都可以用，不限用户数和文档数。',
    cta: '阅读快速开始',
    includedTitle: '包含这些',
    included: [
      {
        title: '编辑器',
        body: '标题、列表、表格、代码、图片、图表、评论和修改建议。',
        href: '/docs/blocks',
      },
      {
        title: '工具栏源码',
        body: '就是你项目里的一个文件，按钮可以增删和换顺序。',
        href: '/docs/source-registry',
      },
      {
        title: '沿用你的 HeroUI 主题',
        body: '颜色、圆角和字体都来自你的应用，浅色深色都适用。',
        href: '/docs/theming',
      },
      {
        title: '文档归你保存',
        body: 'JSON 存进你自己的数据库，也能导入导出 Markdown 和 HTML。',
        href: '/docs/content-state',
      },
      {
        title: '可以直接试的示例',
        body: '每个功能都能先试，再复制 React 源码。',
        href: '/examples',
      },
    ],
    support: '许可或接入问题，请发邮件到 {email}。',
  },
  account,
  playground,
};
