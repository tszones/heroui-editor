/** 付费整页编辑器的产品页，只随该页面加载。 */
export const pro = {
  pageTitle: 'HeroUI Editor Pro：Notion 式 React 整页编辑器',
  metaDescription:
    '把完整的 Notion 式文档页放进你的 HeroUI 应用：评论、历史版本、Word 和 PDF 导出。{price} 一次付清，附全部 React 源码。',
  hero: {
    title: 'Notion 式编辑器，',
    titleEnd: '直接放进你的应用',
    body: '一个 React 组件，封面、评论、历史版本和导出都已经做好，源码归你。',
    buy: '{price} 购买',
    trial: '全屏试用',
    frame: 'HeroUI Editor Pro，里面是一份可以修改的发布计划',
  },
  tour: {
    label: '这个页面能做什么',
    frame: 'HeroUI Editor Pro 正在演示各项功能',
    steps: [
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
        body: '增删的字词直接标在正文里。自动保存的版本越久留得越少，起了名字的一直保留。恢复旧版本时，换下来的内容也会留着。',
      },
      {
        id: 'columns',
        name: '分栏',
        title: '拖到旁边就成分栏',
        body: '把一个块拖到另一个块旁边，两块就并排成栏，最多五栏。空出来的一栏会自动消失。',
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
        body: '布局跟着页面自己的宽度走。评论和历史版本改从底部弹出。',
      },
    ],
  },
  files: {
    title: '导出来就是真正的文件',
    body: 'Word 和 PDF 直接在浏览器里生成，不需要服务器。下面就是用上面那份计划导出的文件。',
    pdf: 'PDF',
    openPdf: '打开这份 PDF',
    openWord: '下载这份 Word',
    word: 'Word',
    picture: '导出的 {format} 文件，第 {page} 页',
  },
  install: {
    title: '你的应用里只多三行',
    body: '在应用的文件夹里运行两条命令，加一行样式，引入页面，渲染出来。内容先存在浏览器里，要存到自己的服务器，实现三个方法就行。',
    needs: '项目需要先有 React 19、HeroUI 3 和 Tailwind CSS 4。',
    manual: '买之前先看完整的说明书',
  },
  compare: {
    title: '编辑器免费，整页收费',
    body: '免费版没有任何功能被锁住。Pro 是编辑器外面的那一整页，已经做好，附源码。',
    feature: '功能',
    free: '免费编辑器',
    paid: 'Pro',
    yes: '有',
    no: '没有',
    rows: [
      { name: '文字块、表格、公式、代码和目录', free: true, paid: true },
      { name: '跟随你的 HeroUI 主题', free: true, paid: true },
      {
        name: '评论和修改建议',
        free: '提供组件，自己组装',
        paid: '已做好，就在正文旁边',
      },
      { name: '封面、图标和页面标题', free: false, paid: true },
      {
        name: '自动保存和断网草稿',
        free: '文档里有自动保存的代码',
        paid: '已做好',
      },
      { name: '历史版本，标出改动', free: false, paid: true },
      { name: '导出', free: 'Markdown 和 HTML', paid: 'Word、PDF 和 Markdown' },
      { name: '许可', free: 'MIT', paid: '商业许可，附源码' },
    ],
  },
  price: {
    title: '一次付清',
    once: '一次性，供一名开发者使用',
    items: [
      '完整页面，包括 npm 包和 React 源码',
      '此后 12 个月内发布的所有版本',
      '自己的和客户的应用都能用，数量不限',
      '14 天内可以全额退款',
    ],
    free: '先用免费编辑器',
  },
  faq: {
    title: '购买前，你可能想问',
    items: [
      {
        question: '能拿到源码吗？',
        answer:
          '能。下载包里有 React 和 TypeScript 源码、构建好的包和一个示例应用。你可以改源码，再自己打包。',
      },
      {
        question: '团队怎么买？',
        answer:
          '每位需要阅读或修改源码的开发者各买一份，用自己的账号购买。只使用你的应用的人不需要许可。',
      },
      {
        question: '可以退款吗？',
        answer:
          '可以。14 天内全额退款，不需要理由，发邮件到 [support@tszones.com](mailto:support@tszones.com) 就行。退款后许可随之终止，详见[服务条款](/terms)。',
      },
      {
        question: '和 HeroUI Pro 自带的编辑器有什么不同？',
        answer:
          'HeroUI Pro 里的 [Rich Text Editor](https://heroui.pro/docs/react/components/rich-text-editor) 是一组基于 Tiptap 的组件，需要自己组合。HeroUI Editor Pro 是基于 Lexical 的完整文档页，带存储、历史版本和文件导出。它是独立项目，不是 HeroUI 团队的产品，也不需要 HeroUI Pro 许可。更多编辑器见[对比页](/docs/compare)。',
      },
      {
        question: '以后不更新了怎么办？',
        answer:
          '你手里的版本照常能用。它不连接任何许可服务器，拿到的版本可以一直用，源码也在你手里，可以自己改。底层的核心编辑器采用 MIT 许可。',
      },
      {
        question: '支持多人实时协作吗？',
        answer:
          '不支持，两个人不能同时在一页里打字。两个窗口都改了同一页时，先保存的为准，另一份会留成副本，可以对比和恢复。',
      },
      {
        question: '文档存在哪里？',
        answer:
          '默认存在访客自己的浏览器里，也可以通过 load、open、commit 三个方法存到你的服务器。文档不会发给我们。',
      },
    ],
  },
};
