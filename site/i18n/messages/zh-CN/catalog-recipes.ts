/** Titles and descriptions of the recipes in the docs. */
export const recipeMeta = {
  'react-patterns': {
    title: '在 React 里常见的接法',
    description:
      '接上 state、TanStack Query、Redux、表单和弹窗，不丢字，光标也不跳。',
  },
  'submit-with-a-form': {
    title: '放进表单提交',
    description:
      '正文和其他字段一起提交，在服务器上校验，错误显示在对应的字段旁边。',
  },
  'save-to-a-database': {
    title: '存进数据库',
    description:
      '用 Next.js 把文档存进 Postgres，下次打开接着写；别人先保存了会提醒你。',
  },
  autosave: {
    title: '自动保存',
    description: '边写边存，断网会重试；两个标签页改了同一篇，会问你留哪一份。',
  },
  'store-images': {
    title: '图片传到 S3 或 R2',
    description: '图片从浏览器直接传进你自己的存储桶，正文里只存地址。',
  },
  'publish-a-page': {
    title: '发布成网页',
    description:
      '把保存的文档变成服务器直接输出的网页，带目录，分享链接时有标题和简介。',
  },
  'store-comments': {
    title: '保存评论',
    description:
      '把评论存进你自己的数据库，列出所有文档里没解决的评论，有新评论时通知别人。',
  },
  'send-as-email': {
    title: '做成邮件',
    description:
      '把保存的文档变成邮件能用的 HTML，标题、列表和表格都带着样式。',
  },
  'connect-your-ai': {
    title: '接上自己的 AI',
    description:
      '让你自己的模型来改文章，回答还没写完，每处修改就已经标在正文里。',
  },
};
