import type { en } from '../en/index.ts';
import { templateChangelog } from './template-changelog.ts';
import { templateEmails } from './template-emails.ts';
import { templateIssues } from './template-issues.ts';

export const templateStyles: (typeof en)['templateStyles'] = {
  metaTitle: 'React 评论框、聊天输入框和更新日志模板 | HeroUI Editor',
  metaDescription:
    '免费的聊天输入、评论框、更新日志和邮件回复，用 React 和 HeroUI 写成。先在页面上试用，再用一条命令把源码装进你的项目。',
  title: '拿来就能发，',
  titleAfter: '源码随你改。',
  jump: '本页的模板',
  looks: '款式',
  size: '{size} KB，比完整编辑器少 {less} KB',
  sizeOfPages: '阅读页 {read} KB，写作页 {write} KB',
  setup:
    '编辑器、HeroUI 和样式会一起装好。项目里还没有 `components.json` 时，把 `add` 换成 `init`。新建的 Vite 项目要先有 [Tailwind CSS 和 @ 路径](/docs/source-registry#free-templates)。',
  itemTitle: '{group}：{look}',
  groups: {
    chat: '聊天输入',
    comments: '评论框',
    issues: '工单描述',
    changelog: '更新日志',
    emails: '邮件回复',
  },
  names: {
    'chat-input': '助手',
    'chat-input-line': '单行',
    'chat-input-channel': '频道',
    'comment-box': '讨论',
    'comment-thread': '回复串',
    'comment-plain': '文章',
    'issue-page': '页面',
    'issue-form': '表单',
    'issue-quick': '快速添加',
    'changelog-timeline': '时间线',
    'changelog-versions': '版本卡',
    'changelog-list': '列表',
    'email-reply': '回复框',
    'email-letter': '信纸',
    'email-split': '对照',
  },
  descriptions: {
    'chat-input':
      '和助手对话的输入框：随内容长高，打 / 出命令，回答到一半可以停。',
    'chat-input-line': '两个按钮夹着一行字，最多长到六行，适合客服对话和手机。',
    'chat-input-channel':
      '团队频道的输入框，上面是格式按钮，附件排在文字下面。',
    'comment-box':
      '平时只有一行，点进去展开成带格式按钮的评论框，上面是已有的评论。',
    'comment-thread': '一条评论和它的回复放在一张卡片里，最后一行直接回复。',
    'comment-plain': '放在文章末尾的评论：一条线上写大字，没有格式按钮。',
    'issue-page':
      '像一页文档一样的工单，自动保存：标题、正文、截图，以及完成了几项待办。',
    'issue-form':
      '新建工单的表单：带标签的标题、格式按钮、可以贴进正文的截图，还能从模板开始。',
    'issue-quick': '随手记一条的小卡片：标题、细节、下方的截图，下面跟着列表。',
    'changelog-timeline': '日期在左、内容在右的更新日志，带写作页和 RSS。',
    'changelog-versions':
      '每个版本一张卡、版本号最醒目的更新日志，带写作页和 RSS。',
    'changelog-list': '每个版本一行、点开看内容的更新日志，带写作页和 RSS。',
    'email-reply': '邮件应用里的回复框：签名、附件，原文折叠在三个点后面。',
    'email-letter': '单独一页的回信，带主题栏，适合要写一阵子的回复。',
    'email-split': '一边看来信一边写回信，适合客服和问题比较多的邮件。',
  },
  chat: {
    commands: [
      {
        id: 'summarize',
        name: '总结',
        detail: '列出一段文字的要点',
        text: '用五点总结下面的内容：',
      },
      {
        id: 'rewrite',
        name: '改写',
        detail: '更短、更清楚',
        text: '把下面的内容改短：',
      },
      {
        id: 'explain',
        name: '解释',
        detail: '用大白话讲',
        text: '用大白话解释：',
      },
    ],
    assistant: {
      label: '发给助手的消息',
      placeholder: '随便问，打 / 出命令',
      title: '和助手的对话',
      messages: [
        '能把我们的退款说明缩成两句话吗？',
        '购买后 30 天内都可以全额退款。下载类商品从第一次打开文件那天算起。',
        '再短一点，要放在付款按钮下面。',
        '30 天内可全额退款。',
        '下载类商品怎么写？',
        '打开文件后 30 天内可全额退款。',
      ],
      reply: '这个页面没有接模型。接上以后，它会收到这样一段内容：',
    },
    support: {
      label: '发给客服的消息',
      placeholder: '发消息',
      title: '订单 4182',
      agent: '小林',
      sent: '已发送',
      /** Taking turns, support first. */
      messages: [
        '你好，我是小林，有什么可以帮你？',
        '你好，想问一下订单 4182。',
        '看到了，两盏灯和一根线。出了什么问题？',
        '订单显示已送达，可是门口什么都没有。',
        '抱歉让你久等了。信箱里有送货单吗？',
        '有，但是字看不清。',
        '方便拍一张发给我吗？',
      ],
    },
    channel: {
      label: '发到“发布”频道的消息',
      placeholder: '发消息到 #发布',
      title: '发布',
      you: '你',
      messages: [
        {
          from: '何苗',
          time: '10:02',
          text: '今天有三个人问客服，按年付费的方案能不能暂停。',
        },
        {
          from: '周敏',
          time: '10:24',
          text: '新的价格页已经放到测试环境了，中午前谁能再看一遍？',
        },
        {
          from: '李想',
          time: '10:31',
          text: '我在看。小屏上少了按年付费的价格。',
        },
        {
          from: '周敏',
          time: '10:33',
          text: '收到，我先改这个。',
        },
      ],
    },
  },
  comments: {
    you: '你',
    discussion: {
      title: '让按年付费的方案可以暂停',
      label: '评论',
      placeholder: '写评论',
      send: '评论',
      comments: [
        {
          from: '何苗',
          text: '今天有三个人问这件事，都是经常出差的，一年里只有几个月用得上。',
        },
        {
          from: '李想',
          text: '可以先停掉续费，剩下的月份留着。改动不大，主要的工作是提醒邮件。',
        },
        {
          from: '周敏',
          text: '那先不做提醒。页面上要写什么，我来列一下。',
        },
      ],
    },
    thread: {
      title: '退款说明',
      before: '购买后 30 天内都可以退货。',
      marked: '下载类商品从第一次打开文件那天算起。',
      after: '钱会退回付款时用的那张卡。',
      more: '一般五个工作日内到账，有的银行会慢一点。',
      label: '回复',
      placeholder: '回复',
      comments: [
        {
          from: '周敏',
          text: '我们知道对方是哪天打开文件的吗？',
        },
        {
          from: '李想',
          text: '只知道哪天开始下载，我觉得从那天算就行。',
        },
        {
          from: '周敏',
          text: '好，这样也更容易说清楚。',
        },
      ],
    },
    article: {
      label: '评论',
      placeholder: '说说你的看法',
      send: '发表',
      comments: [
        {
          from: '小林',
          text: '先写邮件再做功能那一段我记住了。上周我们试了一次，砍掉了一半计划。',
        },
        {
          from: '孙悦',
          text: '很想看看那封邮件的第一稿和最后一稿放在一起是什么样。',
        },
        {
          from: '何苗',
          text: '我们把那封邮件打印出来贴在墙上。哪件事对读信的人没有用，就不做。',
        },
      ],
    },
  },
  changelog: templateChangelog,
  emails: templateEmails,
  issues: templateIssues,
};
