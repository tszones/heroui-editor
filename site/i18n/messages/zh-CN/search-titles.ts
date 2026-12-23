import type { searchTitles as en } from '../en/search-titles.ts';

/** 搜索结果和分享卡片里显示的标题与描述。 */
export const searchTitles: typeof en = {
  exampleTitle: '{title}：React 编辑器示例 | HeroUI Editor',
  exampleDescription: '{description}',
  docs: {
    introduction: {
      title: 'HeroUI Editor：React 块编辑器',
      description:
        '开源的 React 块编辑器，用 Lexical 编辑，用 HeroUI v3 做界面。这一页介绍它包含什么、各部分怎么配合。',
    },
    compare: {
      title: 'React 富文本编辑器对比：体积、价格',
      description:
        '对比 Tiptap、BlockNote、Plate、Lexical、Quill、CKEditor 等九个编辑器与 heroui-editor 的体积、价格和功能，说明何时选别家。',
    },
    'heroui-editor-vs-heroui-lexical-editor': {
      title: 'heroui-editor 和 heroui-lexical-editor 区别',
      description:
        'heroui-editor 与 dan6erbond/heroui-lexical-editor 不是同一个项目：对比引擎、安装方式、许可、表格、评论和 Word 粘贴。',
    },
    'heroui-rich-text-editor': {
      title: 'HeroUI 富文本编辑器：四种办法',
      description:
        'HeroUI 组件里没有富文本编辑器。对比 heroui-editor、tiptop-editor、HeroUI Pro 和 Tiptap 配 HeroUI 工具栏，附可复制代码。',
    },
    'how-we-test': {
      title: '编辑器怎么测的，哪些还没测',
      description:
        'Chrome、Edge、Firefox 和 WebKit、九种框架、随机编辑、打字速度和安全测试的结果，附公开的运行记录和自己重跑的命令。',
    },
    faq: {
      title: '常见问题：定价、接入与存储',
      description:
        '关于 heroui-editor 的常见问题：MIT 核心免费、可选 Pro、React 19 要求、JSON 与 Markdown 导出、数据库和表单保存、图片上传、界面语言、主题与迁移。',
    },
    installation: {
      title: '在 React 项目中安装富文本编辑器',
      description:
        '在 React 19、HeroUI v3 和 Tailwind CSS v4 项目里安装 heroui-editor：引入样式，配置框架入口，并运行 doctor 检查样式冲突。',
    },
    'quick-start': {
      title: '快速开始：给 React 应用加一个编辑器',
      description:
        '把 heroui-editor 放进 React 应用：渲染编辑器、设置高度、传入初始文档并用 onChange 接收 JSON 内容，示例代码可以直接粘贴到你的项目里运行。',
    },
    'nextjs-rich-text-editor': {
      title: 'Next.js 接入富文本编辑器',
      description:
        '在 Next.js App Router 里接入 heroui-editor：客户端边界、样式顺序、动态加载、DocumentReader 只读渲染和保存示例。',
    },
    'vite-rich-text-editor': {
      title: 'Vite 接入富文本编辑器',
      description:
        '在 Vite + React 里接入 heroui-editor：Tailwind CSS v4 插件、样式导入顺序、onChange 拿 JSON、导出 Markdown 和主题设置。',
    },
    'remix-rich-text-editor': {
      title: 'Remix / React Router 接入富文本编辑器',
      description:
        '在 Remix 或 React Router 里接入 heroui-editor：样式顺序、路由渲染编辑器、用 action 保存 JSON、导出 Markdown 和 HTML。',
    },
    'astro-rich-text-editor': {
      title: 'Astro 接入 React 富文本编辑器',
      description:
        '在 Astro 站点里接入 heroui-editor：React island 的 client:load 或 client:only、Tailwind v4 样式顺序、保存和导出。',
    },
    'sveltekit-rich-text-editor': {
      title: 'SvelteKit 接入富文本编辑器',
      description:
        '在 SvelteKit 里接入 heroui-editor：用 onMount 挂载 React 编辑器、加载 Tailwind v4 样式、保存 JSON 并导出 Markdown 和 HTML。',
    },
    'nuxt-rich-text-editor': {
      title: 'Nuxt 接入 React 富文本编辑器',
      description:
        '在 Nuxt 里接入 heroui-editor：在 Vue 组件里挂载 React 编辑器、加载 Tailwind v4 样式、保存 JSON 并导出 Markdown 和 HTML。',
    },
    'vue-rich-text-editor': {
      title: 'Vue 3 接入富文本编辑器',
      description:
        '在 Vue 3 + Vite 里接入 heroui-editor：onMounted 挂载 React 编辑器，配置 React JSX 与 Tailwind v4 样式并导出 Markdown。',
    },
    'angular-rich-text-editor': {
      title: 'Angular 接入富文本编辑器',
      description:
        '在 Angular 里接入 heroui-editor：ngAfterViewInit 挂载 React 编辑器，配置 JSX 与 Tailwind v4 样式并导出 Markdown。',
    },
    'vanilla-js-rich-text-editor': {
      title: 'Vanilla JS 接入富文本编辑器',
      description:
        '在没有框架的 Vite 原生 TypeScript 页面里接入 heroui-editor：createRoot 挂载、Tailwind v4 样式、保存 JSON 并导出 Markdown。',
    },
    'electron-rich-text-editor': {
      title: 'Electron 接入富文本编辑器',
      description:
        '在 Electron 应用里接入 heroui-editor：用 loadFile 加载 Vite 构建、用 preload 和 IPC 读写文件、配好 CSP 与样式。',
    },
    'react-rich-text-editor': {
      title: 'React 接入富文本编辑器',
      description:
        '在通用 React 项目里接入 heroui-editor：装好依赖和样式、渲染最小组件，在博客、评论和后台表单里保存草稿，并了解 Markdown、HTML 和 SSR。',
    },
    'tailwind-rich-text-editor': {
      title: 'Tailwind CSS 富文本编辑器接入',
      description:
        '在 Tailwind CSS v4 项目里接入 heroui-editor：安装、导入顺序、@source 内容扫描、HeroUI 主题和深色模式、样式覆盖和常见问题。',
    },
    'source-registry': {
      title: '把编辑器和工具栏源码复制到项目',
      description:
        '用 shadcn CLI 或手动复制，把可运行的编辑器组件和格式工具栏源码放进项目，按需要修改按钮和样式，升级 heroui-editor 核心包时保留你的改动。',
    },
    'ai-tools': {
      title: 'AI 工具',
      description:
        '让 Claude Code、Codex 或 Cursor 读到编辑器文档，安装技能，连接 MCP 服务，并使用可运行的示例。',
    },
    blocks: {
      title: '编辑器支持的块：标题、表格、代码、图片',
      description:
        '介绍 HeroUI Editor 支持的每一种块和文字格式：标题、列表、引用、代码块、表格、图片、分隔线和链接，每种都有可以直接在编辑器里操作的示例。',
    },
    'build-a-notion-like-editor': {
      title: '做一个 Notion 式块编辑器',
      description:
        '用 heroui-editor 搭一个 Notion 式块编辑器：斜杠菜单、块拖拽手柄、表格图片、JSON 和 Markdown 存取、评论和自定义块，以及还缺什么。',
    },
    'content-state': {
      title: '保存和恢复编辑器内容（JSON）',
      description:
        '了解如何给 heroui-editor 设置初始文档、把内容保存为 Lexical JSON 并重新载入，以及查看同一份文档的 JSON、Markdown 和 HTML 输出。',
    },
    reader: {
      title: '不加载编辑器，直接显示保存的内容',
      description:
        '用 DocumentReader 在 React 服务端组件或浏览器里直接显示保存的文档，不用加载编辑器，还能取出标题、摘要和阅读时间等信息，页面更轻更快。',
    },
    'migrate-quill': {
      title: '从 Quill 迁移到 Lexical',
      description:
        '把 Quill 保存的 Delta 文档转换成 heroui-editor 可用的 Lexical JSON，可在浏览器或脚本里批量处理，并得到一份没有带过来的内容清单。',
    },
    'migrate-draft': {
      title: 'Draft.js 迁移到 Lexical',
      description:
        '用脚本或在浏览器里转换 Draft.js 和 react-draft-wysiwyg 保存的文档，并得到一份没带过来的内容清单。',
    },
    'migrate-prosemirror': {
      title: 'ProseMirror 迁移到 Lexical',
      description:
        '把 ProseMirror 的 doc.toJSON() 文档用 fromTiptap 转成 heroui-editor 的 Lexical JSON，并列出哪些节点、标记和表格保留，哪些会丢掉。',
    },
    'migrate-lexical': {
      title: '从原生 Lexical 迁移',
      description:
        '把原生 Lexical 的 editor.getEditorState().toJSON() 文档交给 heroui-editor，说明哪些节点可直接载入，哪些要先转换。',
    },
    'migrate-html': {
      title: '从 TinyMCE、CKEditor、Froala 迁移',
      description:
        '用 importHtml 把 TinyMCE、CKEditor 5、Froala 保存的 HTML 导入 heroui-editor，列出保留与丢失的内容、导入前清洗和多篇批量转换示例。',
    },
    'migrate-wangeditor': {
      title: '从 wangEditor 迁移到 Lexical',
      description:
        '把 wangEditor 5 和 wangEditor-next 保存的 HTML 用 importHtml 导入 heroui-editor，列出保留与丢失的内容、清洗步骤和浏览器批量转换示例。',
    },
    'migrate-umo': {
      title: '从 Umo Editor 迁移到 Lexical',
      description:
        '把 Umo Editor 用 getJSON() 保存的 Tiptap 文档交给 fromTiptap 转换，列出保留与丢弃的节点、表格、公式和提示清单。',
    },
    'migrate-vditor': {
      title: '从 Vditor 迁移到 Lexical',
      description:
        '把 Vditor 的 getValue() Markdown 用 importMarkdown 导入 heroui-editor，说明公式、脚注、图表、标题 ID、front matter 的处理。',
    },
    alternatives: {
      title: 'React 富文本编辑器的开源替代方案',
      description:
        '汇总 React 富文本编辑器的替代方案页：Lexical、Tiptap、BlockNote、wangEditor、Umo Editor、Vditor 等，含何时该换和迁移。',
    },
    'draft-js-alternatives': {
      title: 'Draft.js 替代方案怎么选',
      description:
        'Draft.js 已归档。什么时候选 HeroUI Editor、Lexical、Tiptap 或 BlockNote，以及它们各自怎么处理旧文档。',
    },
    'tiptap-alternatives': {
      title: 'Tiptap 开源替代方案：React 编辑器怎么选',
      description:
        '对比 Tiptap 与 heroui-editor、BlockNote、Plate、Lexical 的开源许可、价格、下载体积和迁移办法，说明什么时候该换掉 Tiptap。',
    },
    'blocknote-alternatives': {
      title: 'BlockNote 开源替代方案：React 编辑器怎么选',
      description:
        '对比 BlockNote 与 heroui-editor、Tiptap、Plate、Lexical 的开源许可、价格、下载体积和迁移办法，说明什么时候该换掉 BlockNote。',
    },
    'quill-alternatives': {
      title: 'Quill 开源替代方案：React 编辑器怎么选',
      description:
        '对比 Quill、react-quill 与 heroui-editor、Tiptap、Plate、Lexical 的维护状态、React 19 兼容、许可、价格、体积和迁移办法。',
    },
    'tinymce-alternatives': {
      title: 'TinyMCE 开源替代方案：React 编辑器怎么选',
      description:
        '对比 TinyMCE 与 heroui-editor、Tiptap、CKEditor 5、Lexical 的 GPL 与商业许可、编辑器加载次数、价格、体积和 HTML 迁移。',
    },
    'ckeditor-alternatives': {
      title: 'CKEditor 开源替代方案：React 编辑器怎么选',
      description:
        '对比 CKEditor 5 与 heroui-editor、Tiptap、TinyMCE、Plate 的 GPL 与商业许可、免费计划水印、价格、体积和 HTML 迁移。',
    },
    'froala-alternatives': {
      title: 'Froala 开源替代方案：React 编辑器怎么选',
      description:
        '对比 Froala 与 heroui-editor、Tiptap、TinyMCE、CKEditor 5 的商业许可、价格、域名限制、包含功能和 HTML 迁移。',
    },
    'editorjs-alternatives': {
      title: 'Editor.js 开源替代方案：React 编辑器怎么选',
      description:
        '对比 Editor.js 与 heroui-editor、Tiptap、Plate、Lexical 的开源许可、工具包、React 封装、价格和 JSON 迁移。',
    },
    'slate-alternatives': {
      title: 'Slate 开源替代方案：React 编辑器怎么选',
      description:
        '对比 Slate 与 heroui-editor、Plate、Lexical、Tiptap 的 beta 状态、MIT 许可、工具栏、协作方案、价格和 JSON 迁移。',
    },
    'prosemirror-alternatives': {
      title: 'ProseMirror 替代方案：React 编辑器怎么选',
      description:
        '对比 ProseMirror 与 heroui-editor、Tiptap、Lexical、Plate：MIT 许可、原生 JavaScript 包、工具栏、协作和 JSON 迁移。',
    },
    'lexical-alternatives': {
      title: 'Lexical 替代方案：React 编辑器怎么选',
      description:
        '对比 Lexical 与 heroui-editor、Tiptap、Plate、BlockNote：MIT 许可、React 绑定、工具栏、协作和 Lexical JSON 迁移。',
    },
    'plate-alternatives': {
      title: 'Plate 替代方案：React 编辑器怎么选',
      description:
        '对比 Plate 与 heroui-editor、Lexical、Tiptap、Slate：Slate 底层、MIT 许可、shadcn/ui 流程、Plate Plus 和 JSON 迁移。',
    },
    'wangeditor-alternatives': {
      title: 'wangEditor 开源替代方案：React 编辑器怎么选',
      description:
        '对比 wangEditor、wangEditor-next 与 heroui-editor、Tiptap、Lexical 的维护状态、MIT 许可、React 适配和 HTML 迁移。',
    },
    'umo-editor-alternatives': {
      title: 'Umo Editor 替代方案：Vue 编辑器怎么选',
      description:
        '对比 Umo Editor 与 heroui-editor、Tiptap、Plate、CKEditor 5：Vue 3 支持、MIT 许可、商业版价格、Word 式分页和文档迁移。',
    },
    'vditor-alternatives': {
      title: 'Vditor 替代方案：Markdown 编辑器怎么选',
      description:
        '对比 Vditor 与 heroui-editor、Tiptap、Lexical：Markdown 三种模式、MIT 许可、下载体积、React 用法和 Markdown 迁移。',
    },
    uploads: {
      title: 'React 编辑器图片上传',
      description:
        '通过 uploadImage 回调把图片上传到自己的服务器、S3 兼容存储、R2 或第三方服务，支持选择、拖入和粘贴图片，显示上传进度并给出失败原因。',
    },
    markdown: {
      title: 'Markdown 导入、导出和快捷输入',
      description:
        '在 heroui-editor 里输入 Markdown 快捷写法，或用 markdownOnly 模式导入和导出整篇文档，保留标题、列表、表格和代码块等常用格式。',
    },
    theming: {
      title: '用 HeroUI 变量定制编辑器主题',
      description:
        '让编辑器跟随应用的 HeroUI 主题变量，调整颜色、圆角、字体、间距和深色模式；这一页列出它读取哪些变量，以及怎样粘贴或生成自己的主题。',
    },
    localization: {
      title: '编辑器多语言与界面文案',
      description:
        '把编辑器界面切换成中文或其他九种语言，只改几条文案，按需加载语言文件；还有界面文案和站点翻译的区别、文字方向和只读渲染器的语言设置。',
    },
    extensions: {
      title: '组合自己的 Lexical 编辑器',
      description: '介绍 Lexical 扩展的基本结构：根扩展提供了哪些节点和行为，以及怎样用同样的部件注册自己的块、命令和菜单，搭一个属于自己的编辑器。',
    },
    editor: {
      title: 'Editor 组件：属性和回调',
      description:
        'Editor 组件的全部属性和回调：高度、初始内容、工具栏、语言、评论和上传等设置，以及什么时候应该自己组合各个部件来搭建界面，附完整示例。',
    },
    toolbar: {
      title: 'Lexical 工具栏 React 组件',
      description:
        '现成的工具栏包含块类型、表格、图片、行内格式、对齐、撤销重做和链接等按钮，可以整个使用，也可以只取需要的几组，还能调整分组和顺序。',
    },
    'slash-menu': {
      title: 'React 编辑器斜杠菜单',
      description:
        '在空行或空格后输入 / 打开斜杠菜单，插入标题、列表、表格、代码块等内容，继续输入即可筛选，并用键盘选中；这一页列出可用块和外观选项。',
    },
    'floating-toolbar': {
      title: '选中文字时出现的选区工具栏',
      description:
        '选中文字时在选区旁显示浮动工具栏，可就地设置格式、颜色、对齐和链接，也能开启评论；这一页说明怎样使用默认工具栏或自己组合工具栏。',
    },
    'status-bar': {
      title: '编辑器字数和字符统计',
      description:
        '在默认编辑器下方或自己组合的编辑器里显示实时字数和字符数，设置字符上限后标出超出部分，并能通过 hook 读取文档的统计信息。',
    },
    'ai-diff': {
      title: '在 React 编辑器里审阅 AI 修改',
      description:
        '把 AI 或模型提出的修改显示为可审阅建议，在文档里逐条接受、拒绝或撤销插入、删除和替换，处理完再导出干净的 Markdown、HTML 或纯文本。',
    },
    comments: {
      title: 'React 编辑器评论功能',
      description:
        '给选中的文字添加评论，在侧边面板里查看、回复或删除讨论，评论和高亮一起保存在 Lexical JSON 里，可以随文档保存、恢复并同步到自己的数据库。',
    },
    commands: {
      title: '编辑器命令和辅助函数',
      description:
        '通过代码命令和辅助函数控制编辑器：设置块类型和行内格式，插入表格、图片和分隔线，管理链接和选区，也能拿到编辑器实例来扩展自己的按钮。',
    },
    'keyboard-shortcuts': {
      title: '编辑器键盘快捷键',
      description:
        'HeroUI Editor 的完整键盘快捷键：格式化文字、打开插入菜单、在工具栏和正文间移动焦点，以及 Markdown 快捷输入和全屏写作等操作。',
    },
    accessibility: {
      title: '无障碍与键盘支持',
      description:
        '编辑器支持键盘操作、读屏软件播报、主题对比度、减少动效和从右到左排版；这一页说明测过什么、还没测什么，以及哪些要由宿主应用补上。',
    },
    roadmap: {
      title: '路线图：已有能力和后续计划',
      description:
        '说明 HeroUI Editor 现在已经能做什么、计划增加哪些块和功能、哪些不在范围内，以及图片上传、AI 修改建议等需要应用自己接入的部分。',
    },
    changelog: {
      title: '更新日志：每个版本有什么变化',
      description: 'heroui-editor 在 npm 上每个版本的更新日志，按版本列出新增功能、行为改动、修复内容和升级注意事项，方便锁定版本后再安排升级。',
    },
  },
};
