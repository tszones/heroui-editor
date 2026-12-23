import type { searchTitles as en } from '../en/search-titles.ts';

/** 搜索结果和分享卡片里显示的标题与描述。 */
export const searchTitles: typeof en = {
  exampleTitle: '{title}：React 编辑器示例 | HeroUI Editor',
  exampleDescription: '{description}可以在浏览器里直接运行，并复制代码。',
  docs: {
    introduction: {
      title: 'HeroUI Editor 是什么：React 块编辑器',
      description:
        '开源的 React 块编辑器，用 Lexical 编辑，用 HeroUI v3 做界面。这一页介绍它包含什么、各部分怎么配合。',
    },
    compare: {
      title: 'React 富文本编辑器对比：体积、价格、功能',
      description:
        '把 Tiptap、BlockNote、Plate、Lexical、Quill、CKEditor 等九个编辑器和 heroui-editor 放在一起比：实测下载体积、价格、功能，以及什么时候该选别家。',
    },
    'heroui-editor-vs-heroui-lexical-editor': {
      title: 'heroui-editor 和 heroui-lexical-editor 的区别',
      description:
        'heroui-editor 与 dan6erbond/heroui-lexical-editor 不是同一个项目：对比引擎、安装方式、许可、表格、评论和 Word 粘贴。',
    },
    'heroui-rich-text-editor': {
      title: 'HeroUI 富文本编辑器：四种办法',
      description:
        'HeroUI 的免费组件里没有富文本编辑器。对比 heroui-editor、tiptop-editor、HeroUI Pro，以及用 Tiptap 配 HeroUI 工具栏，附可以直接复制的代码。',
    },
    'how-we-test': {
      title: '编辑器怎么测的，哪些还没测',
      description:
        'Chrome、Edge、Firefox 和 WebKit、九种框架、随机编辑、打字速度和安全测试的结果，附公开的运行记录和自己重跑的命令。',
    },
    installation: {
      title: '在 React 项目中安装富文本编辑器',
      description:
        '在使用 HeroUI v3 和 Tailwind CSS v4 的 React 19 项目里安装编辑器，并引入样式。',
    },
    'quick-start': {
      title: '快速开始：给 React 应用加一个编辑器',
      description:
        '渲染编辑器、放入初始文档、监听内容变化，代码可以直接粘贴到你的项目里。',
    },
    'source-registry': {
      title: '把编辑器和工具栏源码复制到项目',
      description:
        '把能直接运行的编辑器和工具栏复制到项目里随意修改，升级核心包时保留你的改动。',
    },
    'ai-tools': {
      title: 'AI 工具',
      description:
        '让 Claude Code、Codex 或 Cursor 读到编辑器文档，安装技能，连接 MCP 服务，并使用可运行的示例。',
    },
    blocks: {
      title: '编辑器支持的块：标题、表格、代码、图片',
      description:
        'HeroUI Editor 的每一种块和文字格式都有可以直接编辑的示例：标题、列表、引用、代码、表格、图片和链接。',
    },
    'content-state': {
      title: '保存和恢复编辑器内容（JSON）',
      description:
        '从已有文档开始编辑，边写边保存 Lexical JSON，之后再把它载入编辑器。',
    },
    reader: {
      title: '不加载编辑器，直接显示保存的内容',
      description:
        '在 React 服务端组件或浏览器里显示保存的文档，不用加载编辑器。',
    },
    'migrate-quill': {
      title: '从 Quill 迁移到 Lexical 编辑器',
      description:
        '用脚本或在浏览器里转换 Quill 保存的文档，并得到一份没带过来的内容清单。',
    },
    'migrate-draft': {
      title: '从 Draft.js 迁移到 Lexical 编辑器',
      description:
        '用脚本或在浏览器里转换 Draft.js 和 react-draft-wysiwyg 保存的文档，并得到一份没带过来的内容清单。',
    },
    'draft-js-alternatives': {
      title: 'Draft.js 替代方案：React 编辑器怎么选',
      description:
        'Draft.js 已归档。什么时候选 HeroUI Editor、Lexical、Tiptap 或 BlockNote，以及它们各自怎么处理旧文档。',
    },
    uploads: {
      title: 'React 编辑器图片上传',
      description:
        '用 uploadImage 把图片传到自己的服务器、R2 或 S3，文件不符合要求时给出清楚的提示。',
    },
    markdown: {
      title: 'Markdown 导入、导出和快捷输入',
      description:
        '输入 Markdown 立即变成对应格式，也可以把整篇文档与 Markdown 文本互相转换。',
    },
    theming: {
      title: '用 HeroUI 变量定制编辑器主题',
      description:
        '编辑器跟随你的 HeroUI 颜色、圆角和字体，支持浅色与深色。这一页列出它读取哪些变量、怎么修改。',
    },
    extensions: {
      title: '组合自己的 Lexical 编辑器',
      description: '根扩展提供了什么，以及怎样用同样的部件搭一个自己的编辑器。',
    },
    editor: {
      title: 'Editor 组件：属性和回调',
      description:
        'Editor 组件的全部属性和回调，以及什么时候应该自己组合各个部件。',
    },
    toolbar: {
      title: 'Lexical 工具栏 React 组件',
      description:
        '现成的工具栏：块类型、表格、图片、行内格式、撤销重做和链接。可以整个使用，也可以只取需要的几组。',
    },
    'slash-menu': {
      title: 'React 编辑器斜杠菜单',
      description:
        '输入 / 插入标题、列表、表格等内容，继续输入可以筛选，用键盘就能选中。',
    },
    'floating-toolbar': {
      title: '选中文字时出现的选区工具栏',
      description:
        '选中文字就地设置格式或添加链接。这一页说明怎样开启它、怎样自己组合。',
    },
    'status-bar': {
      title: '编辑器字数和字符统计',
      description:
        '在默认编辑器下方或你自己组合的编辑器里显示实时字数和字符数。',
    },
    'ai-diff': {
      title: '在 React 编辑器里接受或拒绝 AI 修改',
      description:
        '在文档里标出 AI 建议的插入、删除和替换，由读者逐条接受、拒绝或撤销。',
    },
    comments: {
      title: 'React 编辑器评论功能',
      description:
        '给选中的文字添加评论，在侧边面板里回复，评论随文档一起保存。',
    },
    commands: {
      title: '编辑器命令和辅助函数',
      description:
        '用你自己的按钮设置块类型和文字格式，插入表格、图片和分隔线，管理链接。',
    },
    'keyboard-shortcuts': {
      title: '编辑器键盘快捷键',
      description:
        'HeroUI Editor 的全部格式快捷键、插入菜单按键和 Markdown 快捷输入。',
    },
    roadmap: {
      title: '路线图：已有能力和后续计划',
      description:
        'HeroUI Editor 现在能做什么、计划增加哪些块、哪些不在范围内。',
    },
    changelog: {
      title: '更新日志：每个版本有什么变化',
      description: 'heroui-editor 在 npm 上每个版本的新功能、改动和修复。',
    },
  },
};
