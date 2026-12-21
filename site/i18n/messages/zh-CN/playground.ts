export const playground = {
  title: 'Playground',
  metaTitle: 'Playground | HeroUI Editor',
  description:
    '在实时文档里开关真实的 Editor 属性，再复制对应的配置 JSON 或最小 JSX/TSX。未实现与仅源码级定制的能力会明确列出。',
  metaDescription:
    '在实时文档中配置 HeroUI Editor 的全部真实能力，并复制对应的配置 JSON 或 TSX。',
  loading: '正在加载 Playground…',
  settings: '编辑器设置',
  editorLabel: 'Playground 文档',
  openSettings: '配置编辑器',
  closeSettings: '关闭设置',
  presets: '预设',
  resetConfig: '重置配置',
  resetDocument: '重置文档',
  presetNames: {
    writing: '写作',
    full: '完整',
    minimal: '精简',
    comments: '评论',
    readonly: '只读',
    compact: '简洁',
    'toolbar-top': '工具栏在上',
    'toolbar-bottom': '工具栏在下',
  },
  groups: {
    editing: '编辑控件',
    appearance: '外观',
    writing: '写作工具',
    blocks: '块与文档结构',
  },
  controls: {
    toolbar: '工具栏',
    slashMenu: '斜杠菜单',
    floatingToolbar: '浮动工具栏',
    blockHandle: '块边栏',
    tableHoverActions: '表格悬停快捷操作',
    codeBlockWrap: '代码块自动换行',
    contextMenu: '块右键菜单',
    statusBar: '状态栏',
    readOnly: '只读',
    emoji: '表情选择器',
    mentions: '提及',
    completions: '常用语补全',
    textPatterns: '话题与占位符高亮',
    dictation: '语音输入',
    extendedNodes: '扩展文档节点',
    embeds: '媒体嵌入',
    equations: '公式',
    uploadImage: '图片上传',
    comments: '评论',
    suggestionsPanel: '建议审阅面板',
  },
  toolbarVariant: '工具栏样式',
  toolbarVariantOptions: {
    full: '完整',
    compact: '简洁',
  },
  toolbarPosition: '工具栏位置',
  toolbarPositionOptions: {
    top: '顶部',
    bottom: '底部',
  },
  variantsHint:
    '只改变表格、标题、选区工具栏和斜杠菜单的外观。未知值会回退到默认。',
  tableVariant: '表格',
  tableVariantOptions: {
    default: '默认',
    striped: '斑马纹',
    minimal: '极简',
    card: '卡片',
  },
  floatingToolbarVariant: '浮动工具栏',
  floatingToolbarVariantOptions: {
    default: '默认',
    pill: '胶囊',
    minimal: '极简',
  },
  headingVariant: '标题',
  headingVariantOptions: {
    default: '默认',
    editorial: '刊物',
    compact: '紧凑',
  },
  slashMenuVariant: '斜杠菜单',
  slashMenuVariantOptions: {
    default: '默认',
    compact: '紧凑',
    spacious: '宽松',
  },
  hints: {
    tableHoverActions:
      '在悬停或聚焦的可编辑表格边缘显示紧凑的插入/删除行与列按钮；删除列前会先弹出确认。工具栏中的“表格操作”菜单仍然保留。',
    codeBlockWrap: '在代码块内换行长代码行；关闭后保持单行显示，并可横向滚动。',
    extendedNodes:
      '控制文档结构。关闭后不再注册突出引用、分栏、卡片、折叠区、注音、投票、评分、公式、嵌入、评论与建议节点；已有扩展块会转为纯文本。',
    comments:
      '在浮动工具栏加入评论操作，并在文档下方显示 CommentsPanel。评论线程保存在 Lexical JSON 中，没有服务端。',
    suggestionsPanel:
      '显示用于审阅 proposeDiff 待处理标记的 SuggestionsPanel。没有接入 AI 服务。',
    uploadImage:
      '启用文件选择、粘贴与拖放。本地模式以 data URL 嵌入，上限 2 MB；托管模式上传到 /api/media，上限 5 MB，需要登录本站。',
    dictation: '仅在单独操作后启动浏览器语音识别，可用性取决于浏览器。',
    embeds: '识别受支持的链接。YouTube 预览默认加载，Figma 和 X 点击后加载。',
    equations: '在插入菜单提供 LaTeX 公式入口；已保存的公式节点仍保持注册。',
    readOnly: '禁用编辑并隐藏编辑控件。',
  },
  editorLocale: '编辑器语言与书写方向',
  imageUploadTarget: '图片上传存储',
  imageUploadTargetOptions: {
    local: '本地 data URL',
    hosted: '托管媒体（R2）',
  },
  editorLocaleOptions: {
    inherit: '跟随站点',
    en: 'English',
    'zh-CN': '简体中文',
    ar: 'العربية（从右到左）',
  },
  maxLength: '字符上限',
  maxLengthHint: '高亮超出内容但不截断；清空输入框即可关闭。',
  maxLengthPlaceholder: '不限制',
  placeholder: '占位文案',
  placeholderPlaceholder: '内置提示',
  disabledByReadOnly: '关闭只读后才能修改编辑控件。',
  disabledBySchema: '需要开启扩展文档节点。',
  sourceTitle: '源码级定制',
  sourceBody:
    '工具栏按钮属于可编辑源码。打开[源码注册表](/docs/source-registry)把文件复制到项目，并传入 `toolbar={<FormatToolbar />}` 使用自定义按钮；配置 JSON 无法表达组件源码。',
  exportTitle: '复制配置与代码',
  npmNotice:
    '`heroui-editor@0.1.0` 已发布到 npm。[安装说明](/docs/installation)写了安装命令和样式。以下片段只使用公开 Editor API 与真实属性。',
  configLabel: '配置 JSON',
  codeLabel: 'JSX / TSX',
  copyShareUrl: '复制分享 URL',
  copyConfig: '复制配置',
  copyCode: '复制 JSX',
  configNote: '当前驱动编辑器的生效配置。',
  codeNote: '由同一份配置生成的最小 React 组件。',
  shareNote: 'URL 会把当前配置写入查询参数，刷新或新标签打开可恢复。',
  mockSuggest: '生成示例建议',
  mockSuggestHint: '本地调用 proposeDiff，没有接入 AI 服务。',
  matrixTitle: '能力覆盖矩阵',
  matrixIntro:
    '本页可配置的内容、编辑器始终内置的能力，以及不通过公开属性提供的能力。',
  matrixColumns: {
    capability: '能力',
    status: '状态',
    detail: '说明',
  },
  matrixStatus: {
    configurable: '可配置',
    always: '始终可用',
    source: '源码级',
    unavailable: '未实现',
  },
  matrix: [
    {
      key: 'blocks',
      capability: '基础块',
      status: 'always',
      detail:
        '标题、段落、列表、清单、引用、分隔线、链接、行内格式、表格、Prism 代码块、Mermaid 图表与图片 URL 块。没有 Editor 属性可以关闭它们。',
    },
    {
      key: 'code',
      capability: '代码块换行',
      status: 'configurable',
      detail:
        'codeBlockWrap 默认开启，代码块内长行自动换行；设为 false 时保持单行并可横向滚动。',
    },
    {
      key: 'extended',
      capability: '扩展块与文档结构',
      status: 'configurable',
      detail:
        'extendedNodes 注册突出引用、分栏、卡片、折叠区、注音、投票、评分、公式、嵌入、评论与建议。',
    },
    {
      key: 'chrome',
      capability: '编辑控件',
      status: 'configurable',
      detail:
        'toolbar（完整、简洁或隐藏）、toolbarPosition（顶部或底部）、slashMenu、floatingToolbar、blockHandle、tableHoverActions、contextMenu 与 statusBar。variants 改变表格、标题、浮动工具栏和斜杠菜单的外观。查找替换始终可用。',
    },
    {
      key: 'writing',
      capability: '写作工具',
      status: 'configurable',
      detail:
        'emoji、mentions、completions、dictation、textPatterns、maxLength、placeholder、locale、uploadImage 与 imageUploadTarget。语音输入取决于浏览器支持。',
    },
    {
      key: 'comments',
      capability: '评论',
      status: 'configurable',
      detail:
        'comments 开启选区评论操作；CommentsPanel 由本页作为应用组合渲染。评论线程留在文档中，不需要后端。',
    },
    {
      key: 'suggestions',
      capability: 'AI 建议',
      status: 'configurable',
      detail:
        'suggestionsPanel 显示用于 proposeDiff 标记的 SuggestionsPanel。示例按钮只在本地生成；尚未实现服务端 AI 或聊天。',
    },
    {
      key: 'readonly',
      capability: '只读、主题与语言',
      status: 'configurable',
      detail: 'readOnly 禁用编辑。站点顶栏控制主题与语言并持久化。',
    },
    {
      key: 'tables',
      capability: '表格悬停快捷操作',
      status: 'configurable',
      detail:
        'tableHoverActions 在可编辑表格上提供紧凑的“在下方插入行”“删除行”“在右侧插入列”“删除列”按钮。删除列前会打开 AlertDialog 确认，仅剩一列时删除列按钮会禁用。工具栏中的表格操作仍然可用，只读视图中这些悬停控件会隐藏。',
    },
    {
      key: 'toolbarSource',
      capability: '自定义工具栏源码',
      status: 'source',
      detail:
        'toolbar 接受 ReactElement。可编辑按钮源码位于源码注册表，不会由配置 JSON 生成。',
    },
    {
      key: 'backend',
      capability: '协作、聊天与模型服务',
      status: 'unavailable',
      detail: '实时协作、聊天会话与模型服务不在本版本中。Pro 模板为公开预览。',
    },
  ],
};
