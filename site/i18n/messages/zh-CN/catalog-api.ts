/** Titles and descriptions of the API reference pages. */
export const apiMeta = {
  'api-editor': {
    title: '编辑器和设置',
    description:
      'Editor 组件的 API 参考：全部属性、读取编辑器和文档状态的 hook，以及怎样切换界面语言，每项都附带类型签名和用法示例代码。',
  },
  'api-content': {
    title: '导入和导出',
    description: '文档导入导出的 API 参考：把编辑内容转换成 HTML、Markdown 或纯文本，也支持从 Markdown、HTML 等外部内容导入，附函数签名与示例。',
  },
  'api-text': {
    title: '文字、链接和查找',
    description: '文字与选区相关的 API 参考：设置字体、字号、颜色和高亮，管理链接，执行查找替换，以及读取和修改选中文字的格式，并附调用示例。',
  },
  'api-blocks': {
    title: '块和表格',
    description: '块操作相关的 API 参考：转换、移动、复制、插入和删除块，插入图片与表格，读取块的 key，以及自定义块菜单和块类型的操作与示例。',
  },
  'api-media': {
    title: '图片、视频和附件',
    description: '图片、视频和附件相关的 API 参考：插入媒体节点、查看上传进度、更换图片和管理附件，以及怎样搭建自己的图片工具栏，附用法示例。',
  },
  'api-extend': {
    title: '自己的块和命令',
    description:
      '扩展 API 参考：注册自己的块、菜单项、快捷键和输入时打开的菜单，定义块属性与命令，每样只需写在一个地方，并附带可运行的示例。',
  },
  'api-block-styles': {
    title: '块款式的零件',
    description: '块款式相关的 API 参考：让写作者为同一个块选择不同样式，用现成的零件和样式定义拼出外观，并支持在编辑器里切换，附调用示例。',
  },
  'api-toolbars': {
    title: '工具栏和菜单',
    description:
      '工具栏和菜单的 API 参考：用现成的按钮、菜单和面板组合顶部工具栏、选区工具栏、斜杠菜单和块菜单，也能配合自己写的工具栏使用。',
  },
  'api-review': {
    title: '审阅',
    description: '审阅相关的 API 参考：读取和写入评论、创建修改建议、逐条接受或拒绝，以及管理审阅状态，适合接入自己的保存和审核流程，附函数签名。',
  },
  'api-reader': {
    title: '阅读组件和函数',
    description: '阅读相关的 API 参考：不用加载编辑器就能显示保存的文档，取出标题、摘要和阅读时间等信息，还能自定义渲染和只读组件，附用法示例。',
  },
  'api-nodes': {
    title: '节点和 Lexical',
    description:
      '节点相关的 API 参考：用代码创建编辑器自带节点，了解写自定义节点需要的 Lexical 类和工具，并从 heroui-editor/runtime 引入依赖。',
  },
};
