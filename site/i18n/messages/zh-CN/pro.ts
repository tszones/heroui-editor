import { faq } from './pro-faq.ts';

/** 付费整页编辑器的产品页，只随该页面加载。 */
export const pro = {
  pageTitle: 'HeroUI Editor Pro：Notion 式编辑器',
  metaDescription:
    '核心 heroui-editor 免费、MIT 许可；可选 Pro 整页版一次性 {price}：带数据库、评论、历史版本、Word/PDF 导出和全部 React 源码。',
  hero: {
    title: 'Notion 式编辑器，',
    titleEnd: '直接放进你的应用',
    body: '一个现成的 React 文档页，带数据库、评论、历史版本、Word 和 PDF 导出，附全部源码。它不是 HeroUI Pro 的一部分；核心 heroui-editor 包仍采用 MIT 许可，免费使用。',
    buy: '{price} 购买',
    trial: '全屏试用',
    frame: 'HeroUI Editor Pro，里面是一份发布计划和它的任务看板，都可以改',
  },
  tour: {
    label: '这个页面能做什么',
    frame: 'HeroUI Editor Pro 正在演示各项功能',
    steps: [
      {
        id: 'columns',
        name: '分栏',
        title: '拖到旁边就成分栏',
        body: '把一个块拖到另一个块旁边，两块就并排成栏，最多五栏。空出来的一栏会自动消失。',
      },
      {
        id: 'comments',
        name: '评论',
        title: '评论就在那句话旁边',
        body: '选中文字，写下意见，等同事回复。修改建议也在这一栏里接受或拒绝。',
      },
      {
        id: 'versions',
        name: '历史',
        title: '看清改了什么，再决定退回',
        body: '增删的字词直接标在正文里。起了名字的版本一直保留，恢复旧版本时，换下来的内容也会留着。',
      },
      {
        id: 'theme',
        name: '主题',
        title: '换上你的主题',
        body: '颜色、圆角和字体都来自你的 HeroUI 变量，改一处，整页跟着变。',
      },
      {
        id: 'phone',
        name: '手机',
        title: '同一页，放到手机上',
        body: '屏幕窄的时候，评论和历史版本从底部弹出。',
      },
    ],
  },
  files: {
    title: '导出 Word 和 PDF',
    body: 'Word 和 PDF 直接在浏览器里生成，不需要服务器。下面就是用演示里那份发布计划导出的文件。',
    pdf: 'PDF',
    openPdf: '打开这份 PDF',
    openWord: '下载这份 Word',
    word: 'Word',
    picture: '导出的 {format} 文件，第 {page} 页',
  },
  transfer: {
    title: '从 Notion 搬过来',
    body: '在 Notion 里导出，选 HTML（包含子页面），或者 Markdown 和 CSV，再把 .zip 交给页面菜单。文件在浏览器里解压，不会发给我们。搬完有一份清单，写明哪些没能搬过来。',
    manual: '导入的具体做法',
    film: '1.1.0 短片：Notion 导出的压缩包变成能改的页面，一张表换成看板和日历，再换成日文界面',
    comes: {
      title: '能搬过来',
      items: [
        '页面和它们的顺序，连同图标和封面',
        '数据库和每一行，以及行里面的页面',
        '图片、附件，以及页面之间的链接',
      ],
    },
    stays: {
      title: '搬不过来',
      items: [
        '评论、权限和自动化，Notion 导出的文件里没有',
        '关联和公式，只留下格子里显示的文字',
        '超过 4 MB 的附件，除非接上你自己的文件存储',
      ],
    },
  },
  install: {
    title: '安装 Pro',
    steps: [
      {
        id: 'download',
        title: '拿到源码',
        body: '这里列出的是 Pro 1.2.0 的文件，该版本暂时无法下载。请在购买记录中查看可用版本，按下载包内的说明安装。',
      },
      {
        id: 'add',
        title: '装进你的项目',
        body: '需要 React 19、Tailwind CSS 4 和 HeroUI 3.0.2 或更新的 3.x。没有 HeroUI 的话会一起装上。',
      },
      {
        id: 'show',
        title: '显示页面',
        body: '引入样式和组件。做下一步之前，内容保存在浏览器里。',
      },
      {
        id: 'server',
        title: '存进你的数据库',
        body: '要加三个文件：页面、接口和数据库代码。说明书里有 Next.js 配 Postgres 或 SQLite 的全部三个，也写了登录检查放在哪里。',
      },
    ],
    files: [
      ['src/', 'React 和 TypeScript 源码'],
      ['heroui-editor-page-{version}.tgz', '构建好的包'],
      ['demo/', '示例应用，带示例页面和五套主题'],
      ['tests/', '单元测试和浏览器测试'],
      ['README.md', '说明书，中英文各一份'],
    ],
    manual: '完整说明书，购买前就能看',
  },
  compare: {
    title: 'Pro 比免费编辑器多什么',
    body: 'Pro 建在免费编辑器上面。免费编辑器采用 MIT 许可，可以单独使用。',
    feature: '功能',
    free: '免费编辑器',
    paid: 'Pro',
    yes: '有',
    no: '没有',
    rows: [
      {
        id: 'blocks',
        name: '文字块、分栏、表格、公式、代码和目录',
        free: true,
        paid: true,
      },
      {
        id: 'database',
        name: '数据库：看板、表格和日历',
        free: false,
        paid: true,
      },
      { id: 'theme', name: '跟随你的 HeroUI 主题', free: true, paid: true },
      {
        id: 'comments',
        name: '评论和修改建议',
        free: '有现成面板，自己摆放',
        paid: '已做好，就在正文旁边',
      },
      { id: 'head', name: '封面、图标和页面标题', free: false, paid: true },
      {
        id: 'drafts',
        name: '自动保存和断网草稿',
        free: '文档里有自动保存的代码',
        paid: '已做好',
      },
      {
        id: 'server',
        name: '存到自己的服务器',
        free: '文档里有示例代码',
        paid: '自带接口函数，数据库代码从说明书里复制',
      },
      { id: 'history', name: '历史版本，标出改动', free: false, paid: true },
      {
        id: 'share',
        name: '只读链接',
        free: '有只读显示页面的组件',
        paid: '还有分享按钮；有链接就能看，但看不到评论',
      },
      {
        id: 'export',
        name: '导出',
        free: 'Markdown 和 HTML',
        paid: 'Word、PDF 和 Markdown',
      },
      {
        id: 'transfer',
        name: '导入 Notion 的整个导出包',
        free: false,
        paid: true,
      },
      { id: 'tree', name: '页面里再放页面', free: false, paid: true },
      { id: 'search', name: '跨页面搜索', free: false, paid: false },
      { id: 'together', name: '多人实时协作', free: false, paid: false },
      { id: 'license', name: '许可', free: 'MIT', paid: '商业许可，附源码' },
    ],
  },
  price: {
    title: '一次付清',
    once: '每位开发者一份',
    items: [
      'React 源码和构建好的 npm 包',
      '此后 12 个月内发布的所有版本，拿到就能一直用，不会自动续费',
      '自己的和客户的应用都能用，应用和用户数量都不限',
      '14 天内全额退款，不需要理由',
    ],
    free: '先用免费编辑器',
  },
  faq,
};
