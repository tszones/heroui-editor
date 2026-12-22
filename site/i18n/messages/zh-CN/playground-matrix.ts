/** Rows of the capability table on the Playground page. */
export const playgroundMatrix = [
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
      'toolbar（完整、简洁或隐藏）、toolbarPosition（顶部或底部）、slashMenu、selectionToolbar、blockHandle、tableHoverActions、contextMenu 与 statusBar。variants 改变表格、标题、浮动工具栏和斜杠菜单的外观。查找替换始终可用。',
  },
  {
    key: 'writing',
    capability: '写作工具',
    status: 'configurable',
    detail:
      'emoji、mentions、completions、dictation、textPatterns、maxLength、placeholder、locale、uploadImage、imageUploadTarget 与 uploadFile。语音输入取决于浏览器支持。',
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
    detail: '实时协作、聊天会话与模型服务不在本版本中。',
  },
];
