/** Titles and descriptions of the recipes in the docs. */
export const recipeMeta = {
  'react-patterns': {
    title: '在 React 里常见的接法',
    description:
      '介绍在 React 应用里接编辑器的常见方式：state、TanStack Query、Redux、表单和弹窗，并给出换文档、保存和避免丢字或光标跳动的规则。',
  },
  'submit-with-a-form': {
    title: '放进表单提交',
    description:
      '把编辑器正文和其他表单字段一起提交，在服务器上重新校验内容，并把错误显示在对应字段旁边，基于 Next.js 实现完整的反馈表单。',
  },
  'save-to-a-database': {
    title: '存进数据库',
    description:
      '用 Next.js 把编辑器文档存进 Postgres，下次打开继续编辑；保存时检查版本，别人先保存过会提醒你，避免互相覆盖内容，附建表脚本。',
  },
  autosave: {
    title: '自动保存',
    description: '边写边自动保存到数据库，断网失败后会重试，页面切换或关闭前立即保存；两个标签页同时改同一篇时会停下，提醒你选择保留哪一份。',
  },
  'store-images': {
    title: '图片传到 S3 或 R2',
    description: '图片从浏览器直接上传到自己的 S3 兼容存储或 Cloudflare R2，正文里只保存图片地址，并说明怎样设置 CORS、访问权限和访问密钥。',
  },
  'publish-a-page': {
    title: '发布成网页',
    description:
      '把保存的文档渲染成服务器直接输出的网页，自动生成目录、标题和分享摘要，让链接有预览卡片，也能被搜索引擎抓取和索引，无需在客户端加载编辑器。',
  },
  'store-comments': {
    title: '保存评论',
    description:
      '把评论存进自己的数据库，列出所有文档里还没解决的评论，有新评论时通知别人；页面会从保存的文档里取出评论并同步到评论表，方便集中处理。',
  },
  'send-as-email': {
    title: '做成邮件',
    description:
      '把保存的文档转换成邮件里能正常显示的 HTML，标题、列表、表格和图片都带着内联样式，还可以在服务器上调用同一个函数生成邮件。',
  },
  'connect-your-ai': {
    title: '接上自己的 AI',
    description:
      '让你自己的模型修改文档：在服务器上接入兼容 OpenAI 格式的服务，把回答逐步显示为修改建议，边生成边在正文里逐条接受或拒绝。',
  },
};
