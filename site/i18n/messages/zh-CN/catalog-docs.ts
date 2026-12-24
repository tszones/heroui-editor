import { apiMeta } from './catalog-api.ts';
import { proMeta } from './catalog-pro.ts';
import { recipeMeta } from './catalog-recipes.ts';
import { tutorialMeta } from './catalog-tutorials.ts';

export const docMeta = {
  introduction: {
    title: '简介',
    description: '用 Lexical、React Aria 和 HeroUI 构建的块编辑器。',
  },
  compare: {
    title: '编辑器对比',
    description:
      '从功能、价格和体积对比 heroui-editor 与另外九个编辑器，并说明什么时候该选别家。',
  },
  'heroui-editor-vs-heroui-lexical-editor': {
    title: 'heroui-editor 与 heroui-lexical-editor 的区别',
    description:
      'heroui-editor（npm 包名 heroui-editor）和 dan6erbond/heroui-lexical-editor 不是同一个项目。对比引擎、安装方式、许可、评论、表格和 Word 粘贴。',
  },
  'heroui-rich-text-editor': {
    title: '给 HeroUI 加富文本编辑器',
    description:
      '给 HeroUI 应用加富文本编辑器的四种办法：价格、下载体积，以及一条 Tiptap 工具栏的完整代码。',
  },
  'how-we-test': {
    title: '我们怎么测的',
    description:
      '在哪些浏览器和框架里测过、大文档有多快、付费版结果怎样，哪些没过、哪些还没测，以及怎么自己跑一遍。',
  },
  faq: {
    title: '常见问题',
    description:
      '关于定价、运行环境、保存与导出、上传、块类型、界面语言、主题、迁移和测试的简短回答，并链接到完整文档。',
  },
  installation: {
    title: '安装',
    description: 'HeroUI Editor 需要 React 19、HeroUI v3 和 Tailwind CSS v4。',
  },
  'quick-start': {
    title: '快速开始',
    description: '放一个编辑器，写好初始内容，再拿到用户的改动。',
  },
  'nextjs-rich-text-editor': {
    title: 'Next.js 接入指南',
    description:
      '在 Next.js App Router 项目里接入 heroui-editor：客户端边界、HeroUI 样式、动态加载、服务端只读显示和保存到路由处理器。',
  },
  'vite-rich-text-editor': {
    title: 'Vite 接入指南',
    description:
      '在 Vite + React 项目里接入 heroui-editor：Tailwind CSS v4 插件、样式导入顺序、onChange 拿 JSON、导出 Markdown 和主题设置。',
  },
  'remix-rich-text-editor': {
    title: 'Remix / React Router 接入指南',
    description:
      '在 Remix 或 React Router 项目里接入 heroui-editor：样式顺序、在路由里渲染编辑器、用 action 保存、导出 Markdown 和 HTML，以及 SSR 注意点。',
  },
  'astro-rich-text-editor': {
    title: 'Astro 接入指南',
    description:
      '在 Astro 站点里接入 heroui-editor：用 React island 的 client:load 或 client:only 渲染编辑器、Tailwind CSS v4 样式顺序、保存 JSON、导出 Markdown 和 HTML，以及常见修复。',
  },
  'sveltekit-rich-text-editor': {
    title: 'SvelteKit 接入指南',
    description:
      '在 SvelteKit 项目里接入 heroui-editor：在 onMount 里挂载 React 编辑器、按顺序加载 HeroUI 和 Tailwind CSS v4 样式、保存 JSON、导出 Markdown 和 HTML，并避开 SSR 报错。',
  },
  'nuxt-rich-text-editor': {
    title: 'Nuxt 接入指南',
    description:
      '在 Nuxt 项目里接入 heroui-editor：在 Vue 组件里挂载 React 编辑器、按顺序加载 HeroUI 和 Tailwind CSS v4 样式、保存 JSON、导出 Markdown 和 HTML，并避开 SSR 报错。',
  },
  'vue-rich-text-editor': {
    title: 'Vue 3 接入指南',
    description:
      '在 Vue 3 + Vite 项目里接入 heroui-editor：在 onMounted 里用 createRoot 挂载 React 编辑器、在 tsconfig 里启用 React JSX、按顺序加载 HeroUI 和 Tailwind CSS v4 样式、保存 JSON、导出 Markdown 和 HTML。',
  },
  'angular-rich-text-editor': {
    title: 'Angular 接入指南',
    description:
      '在 Angular 项目里接入 heroui-editor：在 ngAfterViewInit 里用 createRoot 挂载 React 编辑器、在 tsconfig 里启用 JSX、按顺序加载 HeroUI 和 Tailwind CSS v4 样式、保存 JSON、导出 Markdown 和 HTML。',
  },
  'vanilla-js-rich-text-editor': {
    title: 'Vanilla JS 接入指南',
    description:
      '在没有框架的 Vite 原生 TypeScript 页面里接入 heroui-editor：用 createRoot 挂载和卸载 React 编辑器、按顺序加载 HeroUI 和 Tailwind CSS v4 样式、保存 JSON 并导出 Markdown 和 HTML。',
  },
  'electron-rich-text-editor': {
    title: 'Electron 接入指南',
    description:
      '在 Electron 应用里接入 heroui-editor：用 loadFile 加载 Vite 构建、用 preload 和 IPC 打开和保存本地文件、配好 CSP 和样式资源，并避开空白窗口等常见问题。',
  },
  'react-rich-text-editor': {
    title: 'React 接入指南',
    description:
      '在通用 React 项目里接入 heroui-editor：安装依赖和样式、渲染最小可运行组件、在博客、评论和后台表单里保存草稿，以及 JSON、Markdown 和 HTML 取值和 SSR 注意点。',
  },
  'tailwind-rich-text-editor': {
    title: 'Tailwind CSS 接入指南',
    description:
      '在 Tailwind CSS v4 项目里接入 heroui-editor：安装依赖、导入顺序、@source 内容扫描、HeroUI 主题和深色模式、样式覆盖和常见问题。',
  },
  'source-registry': {
    title: '组件源码',
    description: '升级 heroui-editor 不会覆盖已复制的文件。',
  },
  'ai-tools': {
    title: 'AI 工具',
    description: '把编辑器文档、技能和可运行示例交给你的编码助手。',
  },
  ...tutorialMeta,
  ...recipeMeta,
  blocks: {
    title: '块与格式',
    description: '标题、列表、引用、代码、表格、图片、分隔线、链接和行内格式。',
  },
  'build-a-notion-like-editor': {
    title: '做一个 Notion 式块编辑器',
    description:
      '用 heroui-editor 搭一个 Notion 式块编辑器：斜杠菜单、块拖拽手柄、表格图片、JSON 和 Markdown 存取、评论和自定义块，以及还缺什么。',
  },
  'content-state': {
    title: '内容与状态',
    description: '给编辑器放初始内容，把文档存成 JSON，下次再打开。',
  },
  reader: {
    title: '显示保存的内容',
    description: '不加载编辑器，直接在服务器或浏览器里显示保存的文档。',
  },
  'open-word-files': {
    title: '打开 Word 文件',
    description:
      '打开 Word、WPS、Google Docs 和 LibreOffice 保存的 .docx 文件，把它转换成可编辑文档，并列出哪些内容没带过来，浏览器和服务器都能用。',
  },
  'migrate-quill': {
    title: '从 Quill 迁移',
    description:
      '用脚本或在浏览器里转换 Quill 保存的文档，并列出没带过来的内容。',
  },
  'migrate-tiptap': {
    title: '从 Tiptap 迁移',
    description:
      '把 Tiptap、ProseMirror 和 Novel 保存的文档转换成 heroui-editor 使用的 Lexical JSON，可在浏览器或脚本里处理并列出未转换内容。',
  },
  'migrate-blocknote': {
    title: '从 BlockNote 迁移',
    description:
      '把 BlockNote 保存的文档数组转换成 heroui-editor 使用的 Lexical JSON，支持在浏览器、脚本或数据库迁移中批量转换，并列出丢失内容。',
  },
  'migrate-editorjs': {
    title: '从 Editor.js 迁移',
    description:
      '把 Editor.js 的 blocks 数据转换成 heroui-editor 使用的 Lexical JSON，可在浏览器、脚本或数据库里处理，并得到一份没带过来的内容清单。',
  },
  'migrate-slate': {
    title: '从 Slate 和 Plate 迁移',
    description:
      '把 Slate 和 Plate 保存的文档转换成 heroui-editor 使用的 Lexical JSON，支持浏览器、脚本和数据库迁移，并给出没带过来的内容清单。',
  },
  'migrate-draft': {
    title: '从 Draft.js 迁移',
    description:
      '用脚本或在浏览器里转换 Draft.js 和 react-draft-wysiwyg 保存的文档，并列出没带过来的内容。',
  },
  'migrate-prosemirror': {
    title: '从 ProseMirror 迁移',
    description:
      '把 ProseMirror 的 doc.toJSON() 文档转换成 heroui-editor 使用的 Lexical JSON，并列出没带过来的内容。',
  },
  'migrate-lexical': {
    title: '从 Lexical 迁移',
    description:
      '直接载入原生 Lexical 的 EditorState JSON，了解哪些节点可以直接用、哪些要先转换。',
  },
  'migrate-html': {
    title: '从 TinyMCE、CKEditor、Froala（HTML 内容）迁移到 heroui-editor',
    description:
      '用 importHtml 把 TinyMCE、CKEditor 5、Froala 保存的 HTML 导入 heroui-editor，列出保留与丢失的内容、导入前清洗和多篇批量转换示例。',
  },
  'migrate-wangeditor': {
    title: '从 wangEditor 迁移',
    description:
      '用 importHtml 把 wangEditor 5 和 wangEditor-next 保存的 HTML 导入 heroui-editor，列出保留与丢失的内容、导入前清洗和批量转换示例。',
  },
  'migrate-umo': {
    title: '从 Umo Editor 迁移',
    description:
      '用 fromTiptap 把 Umo Editor 的 getJSON() 文档转换成 heroui-editor 的 Lexical JSON，列出保留、丢弃的内容和 notes 清单。',
  },
  'migrate-vditor': {
    title: '从 Vditor 迁移',
    description:
      '用 importMarkdown 把 Vditor 的 getValue() Markdown 导入 heroui-editor，说明保留、变化和需要提前清理的语法。',
  },
  alternatives: {
    title: 'React 编辑器替代方案',
    description:
      '逐个介绍 React 编辑器是什么、什么时候该换掉，以及已经保存的文档怎么处理。',
  },
  'draft-js-alternatives': {
    title: 'Draft.js 停了以后用什么',
    description:
      'Draft.js 现在的状况，以及什么时候该换成 HeroUI Editor、Lexical、Tiptap 或 BlockNote。',
  },
  'tiptap-alternatives': {
    title: 'Tiptap 替代方案',
    description:
      '什么时候该换掉 Tiptap，以及各替代编辑器的许可、价格、下载体积，还有怎么处理旧的 Tiptap 文档。',
  },
  'blocknote-alternatives': {
    title: 'BlockNote 替代方案',
    description:
      '什么时候该换掉 BlockNote，以及各替代编辑器的许可、价格、下载体积，还有怎么处理旧的 BlockNote 文档。',
  },
  'quill-alternatives': {
    title: 'Quill 替代方案',
    description:
      '什么时候该换掉 Quill，以及各替代编辑器的许可、价格、下载体积，还有怎么处理旧的 Quill 文档。',
  },
  'tinymce-alternatives': {
    title: 'TinyMCE 替代方案',
    description:
      '什么时候该换掉 TinyMCE，以及它的 GPL 与商业许可、编辑器加载次数、价格，还有旧 HTML 文档怎么处理。',
  },
  'ckeditor-alternatives': {
    title: 'CKEditor 替代方案',
    description:
      '什么时候该换掉 CKEditor 5，以及它的 GPL 与商业许可、免费计划的品牌水印、价格，还有旧 HTML 文档怎么处理。',
  },
  'froala-alternatives': {
    title: 'Froala 替代方案',
    description:
      '什么时候该换掉 Froala，以及它的商业许可条款、价格、域名限制、包含的功能，还有旧 HTML 文档怎么处理。',
  },
  'editorjs-alternatives': {
    title: 'Editor.js 替代方案',
    description:
      '什么时候该换掉 Editor.js，以及它的 Apache-2.0 核心、独立工具包、没有官方 React 封装的情况，还有旧块 JSON 怎么处理。',
  },
  'slate-alternatives': {
    title: 'Slate 替代方案',
    description:
      '什么时候该换掉 Slate，以及它的 beta 状态、MIT 许可、包里没有工具栏的情况，还有旧 Slate JSON 怎么处理。',
  },
  'prosemirror-alternatives': {
    title: 'ProseMirror 替代方案',
    description:
      '什么时候该换掉 ProseMirror，以及它的 MIT 许可、原生 JavaScript 包、包里没有工具栏的情况，还有 ProseMirror JSON 怎么处理。',
  },
  'lexical-alternatives': {
    title: 'Lexical 替代方案',
    description:
      '什么时候该换掉 Lexical，以及它的 MIT 许可、扩展包、包里没有现成工具栏的情况，还有 Lexical JSON 怎么处理。',
  },
  'plate-alternatives': {
    title: 'Plate 替代方案',
    description:
      '什么时候该换掉 Plate，以及它的 Slate 底层、shadcn/ui 工作流、MIT 许可、Plate Plus 暂停新购和 Slate JSON 怎么处理。',
  },
  'wangeditor-alternatives': {
    title: 'wangEditor 替代方案',
    description:
      '什么时候该换掉 wangEditor，以及它的 MIT 许可、维护状态、wangEditor-next 分支和旧 HTML 文档怎么处理。',
  },
  'umo-editor-alternatives': {
    title: 'Umo Editor 替代方案',
    description:
      '什么时候该换掉 Umo Editor，以及它的 Vue 3 技术栈、MIT 许可、商业版 Umo Editor Next 价格和文档 JSON 怎么处理。',
  },
  'vditor-alternatives': {
    title: 'Vditor 替代方案',
    description:
      '什么时候该换掉 Vditor，以及它的 Markdown 模式、MIT 许可、下载体积和 Markdown 文档怎么处理。',
  },
  uploads: {
    title: '上传',
    description: '把图片传到自己的服务器、S3 兼容存储或第三方服务。',
  },
  markdown: {
    title: 'Markdown',
    description: '用 Markdown 写法输入和粘贴，也能导入和导出。',
  },
  theming: {
    title: '主题',
    description: '沿用应用里的 HeroUI 颜色、字体和深色模式，或粘贴一套主题。',
  },
  localization: {
    title: '多语言与界面文案',
    description:
      '把编辑器界面切换成中文或其他九种语言，只改其中几条文案，并说明界面文案和文档内容的区别。',
  },
  'your-own-block': {
    title: '自己的块',
    description: '用单个文件定义自己的块：登记一次后，斜杠菜单、工具栏、块把手、复制粘贴、HTML、Markdown 和只读显示里都会出现它，还能保存自定义字段。',
  },
  'your-own-commands': {
    title: '自己的命令',
    description: '不改编辑器源码，就能添加菜单项、工具栏按钮、快捷键和输入触发字符，把自定义命令和块放进同一个 extensions 数组里，并控制出现位置。',
  },
  'status-and-dates': {
    title: '状态、日期和评分',
    description: '在句子、列表和表格里插入状态、日期、进度和评分，支持多种样式，名字和颜色都能换成自己的，写作者和只读页面看到的样式保持一致。',
  },
  'long-articles': {
    title: '长文章',
    description: '为长文章提供自动更新的目录和指向某一节的链接：标题新增、改名、移动或删除时目录跟着变化，支持三种样式，只读页面也能使用。',
  },
  extensions: {
    title: '扩展',
    description: '扩展是什么，怎么加新的块，怎么自己搭编辑器。',
  },
  editor: {
    title: 'Editor 组件',
    description: 'Editor 有哪些属性和回调，各自怎么用。',
  },
  toolbar: {
    title: '工具栏',
    description: '按 Tab 进入工具栏，用左右方向键切换按钮。',
  },
  'slash-menu': {
    title: '斜杠菜单',
    description: '在空行或空格后输入 /。',
  },
  'floating-toolbar': {
    title: '选区工具栏',
    description: '选中文字后出现的工具栏，用来改格式、加链接。',
  },
  'status-bar': {
    title: '状态栏',
    description: '在编辑器下方显示字数和字符数，也可以限制长度。',
  },
  'ai-diff': {
    title: 'AI 建议',
    description: '把 AI 的修改变成一条条建议，逐条接受或拒绝。',
  },
  comments: {
    title: '评论',
    description: '给选中的文字写评论，在旁边的面板里回复和处理。',
  },
  commands: {
    title: '命令与辅助函数',
    description: '用代码改格式、加链接，插入表格、图片和分隔线。',
  },
  'keyboard-shortcuts': {
    title: '键盘快捷键',
    description: '改格式、用菜单的按键，还有 Markdown 写法。',
  },
  accessibility: {
    title: '无障碍与键盘',
    description:
      '编辑器对键盘、读屏软件、对比度、动效和文字方向的支持，测过什么，以及哪些要由应用自己补上。',
  },
  'upgrade-0-9': {
    title: '升级到 0.9',
    description: '从 0.8 升级到 0.9 的改名对照：Editor 属性、variants、messages 和导入路径换成新名字，旧名字在 1.0 之前都能用。',
  },
  ...apiMeta,
  ...proMeta,
  roadmap: {
    title: '路线图',
    description: '还没有什么，现在能用什么。',
  },
  changelog: {
    title: '更新日志',
    description: '每个版本新增、改动和修复了什么。',
  },
};
