import { apiMeta } from './catalog-api.ts';
import { recipeMeta } from './catalog-recipes.ts';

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
  installation: {
    title: '安装',
    description: '在 React 应用中安装核心包，并引入编辑器样式。',
  },
  'quick-start': {
    title: '快速开始',
    description: '渲染编辑器、添加初始内容，并监听内容变化。',
  },
  'source-registry': {
    title: '组件源码',
    description:
      '把可用的编辑器和工具栏复制到项目中。升级核心包时保留你的修改。',
  },
  'ai-tools': {
    title: 'AI 工具',
    description: '把编辑器文档、技能和可运行示例交给你的编码助手。',
  },
  ...recipeMeta,
  blocks: {
    title: '块与格式',
    description: '标题、列表、引用、代码、表格、图片、分隔线、链接和行内格式。',
  },
  'content-state': {
    title: '内容与状态',
    description: '初始化文档、保存 Lexical JSON，并恢复已保存的状态。',
  },
  reader: {
    title: '显示保存的内容',
    description: '不加载编辑器，直接在服务器或浏览器里显示保存的文档。',
  },
  'migrate-quill': {
    title: '从 Quill 迁移',
    description:
      '用脚本或在浏览器里转换 Quill 保存的文档，并列出没带过来的内容。',
  },
  'migrate-tiptap': {
    title: '从 Tiptap 迁移',
    description:
      '用脚本或在浏览器里转换 Tiptap、ProseMirror 和 Novel 保存的文档，并列出没带过来的内容。',
  },
  'migrate-blocknote': {
    title: '从 BlockNote 迁移',
    description:
      '用脚本或在浏览器里转换 BlockNote 保存的文档，并列出没带过来的内容。',
  },
  'migrate-editorjs': {
    title: '从 Editor.js 迁移',
    description:
      '用脚本或在浏览器里转换 Editor.js 保存的文档，并列出没带过来的内容。',
  },
  'migrate-slate': {
    title: '从 Slate 和 Plate 迁移',
    description:
      '用脚本或在浏览器里转换 Slate 和 Plate 保存的文档，并列出没带过来的内容。',
  },
  uploads: {
    title: '上传',
    description: '用 uploadImage 接入图片上传，并了解存储方案与托管媒体 API。',
  },
  markdown: {
    title: 'Markdown',
    description: '使用编辑器的转换器输入快捷写法并导入导出 Markdown。',
  },
  theming: {
    title: '主题',
    description: '沿用应用里的 HeroUI 颜色、字体和深色模式，或粘贴一套主题。',
  },
  'your-own-block': {
    title: '自己的块',
    description: '用一个文件加一种块，菜单、编辑、导出和只读显示都有。',
  },
  'your-own-commands': {
    title: '自己的命令',
    description: '加菜单项、工具条按钮、快捷键和触发字符。',
  },
  extensions: {
    title: '扩展',
    description: '理解根扩展，并组合自定义的 Lexical 编辑器。',
  },
  editor: {
    title: 'Editor 组件',
    description: '编辑器组件、属性、回调与组合边界。',
  },
  toolbar: {
    title: '工具栏',
    description: '块选择、表格、图片、行内格式、历史、链接和分隔线。',
  },
  'slash-menu': {
    title: '斜杠菜单',
    description: '在段落开头输入 / 插入块。',
  },
  'floating-toolbar': {
    title: '浮动工具栏',
    description: '在选区工具栏中格式化选中文字并添加链接。',
  },
  'status-bar': {
    title: '状态栏',
    description: '为编辑器和自定义组合提供实时字数和字符统计。',
  },
  'ai-diff': {
    title: 'AI 差异建议',
    description: '审阅待处理的插入、删除和替换建议，支持接受、拒绝和撤销。',
  },
  comments: {
    title: '评论',
    description: '把评论线程锚定到选中文字，并在可折叠面板中审阅。',
  },
  commands: {
    title: '命令与辅助函数',
    description: '格式化块与文本，插入表格、图片和分隔线，并管理链接。',
  },
  'keyboard-shortcuts': {
    title: '键盘快捷键',
    description: '行内格式快捷键、插入菜单控制键和 Markdown 触发符。',
  },
  'upgrade-0-9': {
    title: '升级到 0.9',
    description: '从 0.8 到 0.9 改了哪些名字。旧名字在 0.10 之前都能用。',
  },
  ...apiMeta,
  roadmap: {
    title: '路线图',
    description: '现在能用的功能、当前限制，以及项目边界。',
  },
};
