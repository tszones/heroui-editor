export const exampleCategories = {
  Writing: '写作',
  Formatting: '格式',
  Blocks: '块',
  Document: '文档',
};

export const exampleMeta = {
  'basic-editor': {
    title: '编辑器',
    description: 'HeroUI Editor 默认的写作界面，带完整格式工具栏，支持标题、列表、链接、撤销重做等基础编辑操作；在浏览器里直接试用，再拿走实现它的 React 源码。',
  },
  'seeded-editor': {
    title: '带初始内容的文档',
    description: '带初始内容的 HeroUI Editor 文档：打开时已有标题、无序列表和引用，而不是空白页；直接输入就能体验初始内容加载，源码按钮提供完整 React 组件。',
  },
  'writing-tools': {
    title: '提及与补全建议',
    description: '输入 @ 提及成员、输入 : 选择表情、输入 rel 补全常用语，还可右键操作块；演示 HeroUI Editor 的提及与补全建议，可在页面里试完再复制对应代码。',
  },
  'character-limit': {
    title: '字符上限',
    description: '设置字符上限后，超出部分的文字会被标出，删到不超为止；演示 HeroUI Editor 的实时字数统计、状态栏和长度限制，源码可直接粘贴到项目里使用。',
  },
  'allowed-blocks': {
    title: '限制可用块',
    description: '只允许列表、引用和代码块的简短输入框，演示限制可用块类型后的工具栏、粘贴和菜单行为；HeroUI Editor 示例里可在线体验，并取用 React 实现。',
  },
  regions: {
    title: '卡片、分栏与折叠区',
    description: '用 Tab 在卡片、分栏和折叠区之间切换，点开箭头查看或隐藏答案；演示 HeroUI Editor 的区域布局和统一撤销历史，浏览器里试完即可照着源码集成。',
  },
  embeds: {
    title: '媒体嵌入',
    description:
      '空行粘贴 YouTube、Figma 或 X 链接即可嵌入媒体：YouTube 默认加载，Figma 和 X 按需加载；HeroUI Editor 示例演示媒体嵌入，可参考实现。',
  },
  equations: {
    title: '公式',
    description: '插入行内公式或独立公式，点击公式即可修改 LaTeX 源码；演示 HeroUI Editor 的数学公式输入与渲染，打开页面可在编辑器里试用，也可查看并取用源码。',
  },
  annotations: {
    title: '注音标注',
    description: '选中词语后选择“插入 → 注音标注”即可添加上方读音，点击读音还能继续修改；演示 HeroUI Editor 的注音标注，试用后可在页面下方查看 React 组件。',
  },
  feedback: {
    title: '投票与评分',
    description: '在文档里插入投票和评分，选择答案或给草稿打分，选项会作为可编辑内容保存在文档中；演示 HeroUI Editor 的投票与评分块，页面附带可复用的组件代码。',
  },
  'right-to-left': {
    title: '从右到左书写',
    description: '阿拉伯语文档示例：正文和控件都从右向左排列，还能为显示的控件提供翻译文案；演示 HeroUI Editor 的从右到左布局，可查看对应的 React 配置与消息覆盖。',
  },
  tables: {
    title: '表格',
    description: '在工具栏或行把手处编辑单元格、切换表头、插入或删除行列；演示 HeroUI Editor 的表格编辑，支持调整列宽和合并单元格，试用后可复制表格演示的源码。',
  },
  images: {
    title: '图片',
    description: '通过图片地址插入或选择本地图片，可调整大小并填写图注，文件只留在当前浏览器；演示 HeroUI Editor 的图片块，试完缩放与替换后看源码里的实现方式。',
  },
  files: {
    title: '视频和附件',
    description:
      '输入 /视频 或 /附件，或把视频和文件拖进正文，文件只保留在当前浏览器；演示 HeroUI Editor 的视频与附件块，页面上的源码按钮能取到完整组件。',
  },
  'heading-links': {
    title: '标题链接',
    description: '把鼠标移到标题上即可复制该小节的直达链接，编辑标题时锚点也会同步更新；演示 HeroUI Editor 的标题链接，适合长文档和目录，参考源码可接入自动锚点。',
  },
  fullscreen: {
    title: '全屏写作',
    description: '写作时让编辑器铺满整个浏览器窗口，按 Esc 返回页面；演示 HeroUI Editor 的全屏写作模式，适合专注写长文或在小屏幕上编辑，源码展示了全屏开关的实现。',
  },
  'source-view': {
    title: '源代码视图',
    description: '在所见即所得写作界面与 Markdown、HTML 源代码之间切换，修改源码后再转换回来；演示 HeroUI Editor 的源代码视图，方便检查格式输出，可参考示例接法。',
  },
  variables: {
    title: '变量',
    description: '输入两个花括号插入姓名或公司名变量，发送邮件时再填入真实内容；演示 HeroUI Editor 的变量建议菜单和补全交互，适合邮件模板和通知文案，源码给出了建议菜单配置。',
  },
  'list-numbering': {
    title: '列表编号',
    description: '从任意数字开始列表，在数字、字母和罗马数字之间切换，或接着上一个列表继续编号；演示 HeroUI Editor 的列表编号格式，写步骤说明时可直接套用示例配置。',
  },
  'plain-editor': {
    title: '没有工具栏',
    description:
      '没有工具栏、斜杠菜单和选区工具栏的极简编辑器，Markdown 快捷输入仍然有效；演示 HeroUI Editor 的最小配置，可嵌入小输入框，也适合替代表单里的文本框。',
  },
  'compact-editor': {
    title: '备注输入框',
    description: '适合短消息和备注的紧凑输入框：选中文字即可设置格式，输入 / 可以插入块；演示 HeroUI Editor 的备注输入框样式，可直接在浏览器里操作并查看组件源码。',
  },
  'simple-editor': {
    title: '简短工具栏',
    description: '备注上方只保留一条简短格式工具栏，提供基础行内格式按钮；演示 HeroUI Editor 的简短工具栏布局，用来替换较大的默认工具栏，源码位于示例卡片下方。',
  },
  'toolbar-top': {
    title: '工具栏在上',
    description: '把格式工具栏放在文档上方，而不是默认的下方；演示 HeroUI Editor 的工具栏位置选项，适合工具栏在底部的备注场景，打开源码即可看到对应属性写法。',
  },
  'toolbar-bottom': {
    title: '工具栏在下',
    description: '把格式工具栏放在文档下方，而不是默认的上方；演示 HeroUI Editor 的工具栏位置选项，适合页面顶部空间紧张的场景，源码里给出了切换位置的属性。',
  },
  'inline-formats': {
    title: '行内格式',
    description: '给选中的文字添加高亮、上标或下标，也可以一键清除格式；演示 HeroUI Editor 的行内格式按钮效果，在页面里直接试用，查看源码即可复用相同格式控制。',
  },
  'link-paste': {
    title: '粘贴链接',
    description: '直接粘贴网址生成链接，或把网址粘贴到已选文字上保留文字并加上链接；演示 HeroUI Editor 的粘贴链接行为，浏览器里试用后可参考源码处理链接粘贴。',
  },
  'block-formatting': {
    title: '对齐与列表',
    description: '把段落设为居中或其他对齐方式，再通过工具栏或 Tab 缩进列表；演示 HeroUI Editor 的段落对齐与列表格式控制，适合排版提示和步骤说明，源码可复制。',
  },
  'code-block': {
    title: '代码块',
    description: '插入带语言标记的代码块，支持语法高亮和自动换行；演示 HeroUI Editor 的代码块编辑与显示效果，写技术文档或教程时可先试用，再参考源码接入编辑器。',
  },
  mermaid: {
    title: 'Mermaid 图表',
    description: '在代码块里输入 Mermaid 语法，流程图等图表会实时绘制在源码下方；演示 HeroUI Editor 的 Mermaid 图表块，可在浏览器里编辑图表并查看组件的接入方式。',
  },
  'ai-diff': {
    title: 'AI 建议（模拟）',
    description: '生成可审阅的模拟 AI 修改建议，逐条接受或拒绝插入与删除，再导出最终文稿；演示 HeroUI Editor 的 AI 建议流程，可测试审阅交互并参考源码接入自己的模型。',
  },
  comments: {
    title: '评论',
    description: '选中文字发起评论讨论，在文档旁回复、跳到高亮原文或确认后删除；演示 HeroUI Editor 的评论与回复功能，讨论会随文档保存，示例源码包含评论面板。',
  },
  'find-replace': {
    title: '查找与替换',
    description: '在正文、表格和代码中搜索内容，并替换单处或全部匹配项，支持高亮显示结果；演示 HeroUI Editor 的查找与替换，适合长文档校对，源码展示了界面接法。',
  },
  'open-word': {
    title: '打开 Word 文档',
    description: '把 .docx 文件拖进编辑器，接着往下改。',
  },
  'own-blocks': {
    title: '自己的块',
    description: '商品卡片、投票和工单，每个只写了一个文件。',
  },
  'own-commands': {
    title: '自己的命令',
    description: '从菜单、按钮或快捷键插入日期。',
  },
  'suggestion-menus': {
    title: '自定义建议菜单',
    description: '输入 # 选话题，输入 $ 选币种。',
  },
  'slash-menu': {
    title: '斜杠菜单',
    description: '输入 / 打开斜杠菜单，插入标题、列表、表格或其他块，继续输入可筛选列表并支持键盘选择；演示 HeroUI Editor 的斜杠菜单，可调整外观和菜单项，源码可复制。',
  },
  'block-gutter': {
    title: '块把手',
    description: '通过块把手转换块类型、上色、复制、移动或直接拖动，也支持键盘快捷键调整顺序；演示 HeroUI Editor 的块把手与拖拽交互，参考组件源码即可在自己的编辑器启用。',
  },
  'floating-toolbar': {
    title: '选区工具栏',
    description: '选中文字时在光标旁显示选区工具栏，可直接设置格式、添加链接，不占用固定工具栏空间；演示 HeroUI Editor 的浮动选区工具栏，源码说明了替换默认样式的方法。',
  },
  markdown: {
    title: 'Markdown',
    description: '把 Markdown 文本导入编辑器，或将当前文档导出为 Markdown，保留标题、列表和表格；演示 HeroUI Editor 的导入导出，可在页面里试用。',
  },
  'content-state': {
    title: '保存与恢复',
    description: '保存当前文档的 JSON 快照，继续编辑后再恢复到保存时的状态；演示 HeroUI Editor 的内容保存与恢复流程，适合接入自己的存储，源码演示了快照与恢复逻辑。',
  },
  'block-editor': {
    title: '只装需要的块',
    description:
      '只加载标题、列表和链接等需要的块，体积比完整编辑器小约三分之一，可再按需引入其他块；演示 HeroUI Editor 的按需裁剪配置，源码展示了精简构建的导入写法。',
  },
  'document-reader': {
    title: '显示已保存的文档',
    description: '用保存的 JSON 直接渲染一篇已发布文章，带目录，页面上不加载编辑器；演示 HeroUI Editor 的文档阅读视图，适合帮助页和博客，源码说明了阅读组件的用法。',
  },
  'read-only-editor': {
    title: '只读模式',
    description: '关闭编辑但保留格式显示，正文仍可选中和复制；演示 HeroUI Editor 的只读模式，适合展示已发布文章或锁定内容，打开源码可以看到只读属性的配置方式。',
  },
  'keyboard-shortcuts': {
    title: '键盘快捷键',
    description: '不使用工具栏，改用 Markdown 触发词和快捷键完成加粗、斜体、链接、列表和撤销；演示 HeroUI Editor 的键盘操作，适合极简写作界面，示例附带按键配置源码。',
  },
  commands: {
    title: '命令',
    description: '通过自定义按钮控制块类型和行内格式，不依赖默认工具栏；演示 HeroUI Editor 的命令接口与辅助函数，适合自己设计工具栏，源码列出每个按钮调用的方法。',
  },
  'custom-composition': {
    title: '自己搭编辑器',
    description: '用各个编辑器部件自己拼装工具栏、斜杠菜单和选区工具栏，按需摆放控件；演示 HeroUI Editor 的自定义组合方式，适合打造自己的写作界面，源码展示了各部件装配。',
  },
};
