/** 购买付费编辑器之前常问的问题。 */
export const faq = {
  title: '购买前，你可能想问',
  items: [
    {
      question: '它做不到什么？',
      answer:
        '两个人不能同时在一页里打字。两边都改了同一页时，先保存的为准，另一份留成副本，可以对比和恢复。不能跨页面搜索。数据库的行之间没有关联、汇总和公式，我们测过的最多是 500 行。导出的 Word、PDF 和 CSV 里有每一行，但没有行里面的页面。页面菜单列出的是存在浏览器里的页面，要列出和删除服务器上的，得自己写一个接口。没有 AI 写作，也没有“只能评论”的权限。已知问题和修复进度见[我们怎么测的](/docs/how-we-test#the-paid-version)：最近一次完整测试用的是 1.0.2，手册介绍的 1.2.0 暂时无法下载。',
    },
    {
      question: '谁在维护？',
      answer:
        '由 TS Zones 开发和维护。免费核心的源码和每一次更新都在 [GitHub](https://github.com/tszones/heroui-editor) 上公开。遇到问题，写信到 [support@tszones.com](mailto:support@tszones.com)。免费编辑器和 Pro 都是 2026 年 12 月首次发布的，还没有客户案例。',
    },
    {
      question: '以后不更新了怎么办？',
      answer:
        '它不连接任何许可服务器，拿到的版本可以一直用。以后 React 或 HeroUI 出大版本时可能要改代码，得你自己在源码里改。底层的核心编辑器采用 MIT 许可。测过什么、哪些没过，见[我们怎么测的](/docs/how-we-test)。',
    },
    {
      question: '怎么拿到新版本？',
      answer:
        '购买后 12 个月内发布的版本都包含在内。运行 `npx heroui-editor-pro@latest update`，它先列出有什么新内容、会改哪些文件，你同意以后才写入。你改过源码的话，新版本会合并进去；两边改了同一处时，会告诉你是哪个文件、哪一行。`undo` 可以撤回最近一次更新。旧版本存的文档照常打开，但放了数据库的页面需要 1.1.0 或更新的版本。详见[更新](/docs/pro-license#updates)。',
    },
    {
      question: '这是 HeroUI Pro 的一部分吗？',
      answer:
        '不是。这是独立项目，不是 HeroUI 团队的产品，也不需要 HeroUI Pro 许可。HeroUI Pro 自带的 [Rich Text Editor](https://heroui.pro/docs/react/components/rich-text-editor) 是一组基于 Tiptap 的组件，需要自己组合。HeroUI Editor Pro 是基于 Lexical 的现成文档页，带存储、历史版本和文件导出，不能装进已有的 Tiptap 编辑器里。',
    },
    {
      question: '可以退款吗？',
      answer:
        '可以。14 天内全额退款，不需要理由，发邮件到 [support@tszones.com](mailto:support@tszones.com) 就行。退款后许可随之终止，详见[服务条款](/terms)。',
    },
    {
      question: '团队和客户项目怎么买？',
      answer:
        '每位阅读或修改源码的开发者都需要单独的席位，用自己的账号购买。只使用做好的应用的同事不需要。可用于不限数量的自有和客户产品，包括商业产品。客户那边接手后，也要读或改源码的开发者，同样各要一份。以上依据[服务条款](/terms)第 2 节。需要发票，请写信到 [support@tszones.com](mailto:support@tszones.com)。',
    },
    {
      question: '用免费编辑器能自己做出来吗？',
      answer:
        '能。文档里有[自动保存](/docs/autosave)和[存进数据库](/docs/save-to-a-database)的代码，其余要自己写。工作量可以参考 Pro 1.2.0：数据库 8,535 行源码，导出文件 8,297 行，历史版本 1,253 行。',
    },
    {
      question: '和 Tiptap、BlockNote、Plate 有什么不同？',
      answer:
        'Tiptap 的 [Notion 式模板](https://tiptap.dev/docs/ui-components/templates/notion-like-editor)上线使用需要[订阅](https://tiptap.dev/pricing)。BlockNote 免费，但在闭源产品里用它的分栏、Word 和 PDF 导出，需要[商业许可](https://www.blocknotejs.org/pricing)。Plate 的评论、版本对比和 Word 导出都免费，是一组 shadcn/ui 组件，要自己组合。需要多人实时协作，或者不用 HeroUI，就选这三家。详细对照见[对比页](/docs/compare)。',
    },
    {
      question: '历史版本保留多久？',
      answer:
        '最近 30 分钟的每次保存都在。一天以内每 10 分钟留一份，30 天以内每小时留一份，再往前每天留一份。起了名字的和恢复过的版本一直保留。',
    },
    {
      question: '应用会变大多少？',
      answer:
        '应用已经在用 HeroUI 的话，gzip 压缩后多约 390 KB 的 JavaScript 和 CSS，只用免费编辑器是 231 KB。导出文件用的代码和字体，第一次导出时才加载。',
    },
    {
      question: '文档很长时快不快？',
      answer:
        '用 Pro 1.0.0 量过一份英文长文档：13,000 个词、500 个块、20 张表格，没有图片；这些数字还没有在 1.2.0 上重测。在一台电脑上（Ryzen 9 7945HX，Chromium），打开用 0.5 秒（最慢 0.8 秒），打一个字母 19 毫秒后显示（最慢 90 毫秒）。手机尺寸、处理器降速 4 倍时，打开用 2.5 秒（最慢 2.9 秒），打一个字母 97 毫秒后显示（最慢 550 毫秒）。括号外都是中位数，不含网络时间。真手机和图片很多的文档还没有量过。',
    },
    {
      question: '文档存在哪里，谁能打开？',
      answer:
        '默认存在访客自己的浏览器里，接上你的服务器后存在你那里，不会发给我们。存在服务器上时，内容是你数据库里的 JSON，谁能看、谁能改每一份，由你的登录检查决定；检查写好之前，示例上线后会拒绝所有人。图片传到你自己的上传接口，谁能传由那个接口自己检查。[分享链接](/docs/pro-share)打开的是你应用里的一个页面，不用登录就能看，除非你在那里加上登录。代码见[你的服务器和登录](/docs/pro-server)。',
    },
  ],
};
