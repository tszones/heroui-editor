import {
  aligned,
  attachment,
  br,
  code,
  documentOf,
  embed,
  equation,
  heading,
  hr,
  image,
  item,
  link,
  list,
  p,
  poll,
  pullQuote,
  quote,
  region,
  review,
  ruby,
  table,
  task,
  text,
  video,
} from './json-blocks.ts';

/** A real article that uses every block the editor can save. */
export const readerArticleZh = documentOf(
  heading(1, '把中文正文排好：行宽、行高和字号'),
  p(
    '一篇文章读着累，多半不是字体选错了，而是一行太长、行与行太挤。这三个数字',
    text('互相牵制', ['bold']),
    '：改了字号，行宽和行高都要跟着改。下面按决定的顺序走一遍，最后给出可以直接用的样式。'
  ),
  p(
    '文中的“字”指全角汉字。',
    text('em', ['code']),
    ' 等于当前字号，所以 ',
    text('36em', ['code']),
    ' 的容器正好放得下 36 个汉字。'
  ),
  heading(2, '先定行宽'),
  p(
    '行太长，眼睛回到下一行开头时容易串行；行太短，句子被切得很碎。网页内容无障碍指南的 AAA 级要求是：每行不超过 ',
    text('80 个字符，中日韩文字不超过 40 个', ['highlight']),
    '，见 ',
    link(
      'https://www.w3.org/TR/WCAG22/#visual-presentation',
      '视觉呈现（1.4.8）'
    ),
    '。'
  ),
  image(
    '/reader/line-width-zh.webp',
    '同一段中文分别排成每行 16、34、60 个字：最短的句子被切碎，最长的回行太远',
    1440,
    720,
    { caption: ['同一段话，每行 16、34、60 个字'] }
  ),
  video('/reader/line-width-zh.mp4', '每行从 54 字收到 36 字', 1920, 600),
  p(
    '每行字数 ',
    equation('n', true),
    ' 由容器宽度 ',
    equation('W', true),
    '、字号 ',
    equation('s', true),
    ' 和字距 ',
    equation('t', true),
    '（以 em 计）决定：'
  ),
  equation('n = \\left\\lfloor \\frac{W}{s\\,(1 + t)} \\right\\rfloor'),
  p('容器 680 像素、字号 17 像素、不加字距，一行正好 40 个字，已经到了上限。'),
  heading(3, '手机上不用管行宽'),
  p(
    '390 像素宽的屏幕减去左右各 20 像素，16 像素的字一行放 21 个。这时该做的是把两侧留白减小，而不是把字缩小。'
  ),
  heading(2, '再定行高'),
  p(
    '汉字是方的，没有拉丁字母的上伸和下延，字面几乎填满整格，所以同样的行高看起来比英文更挤。'
  ),
  table(
    [
      ['用在哪里', '字号', '行高', '每行字数'],
      ['长文正文', '17–18 px', '1.75–1.9', '34–38'],
      ['产品说明', '16 px', '1.7', '30–36'],
      ['卡片、评论', '14–15 px', '1.6', '18–28'],
      ['大标题', '28–36 px', '1.25–1.35', '12–20'],
    ],
    true
  ),
  quote(
    '行宽越长，行高要越大。先看最长的那一行读完能不能顺利回到下一行，再看整页的灰度是否均匀。'
  ),
  heading(4, '标题的行高要单独设'),
  p(
    '标题继承正文的 1.8 倍行高，折成两行时会像两个标题。',
    text('大字用小行高', ['bold', 'italic']),
    '，一般在 1.25 到 1.35 之间。'
  ),
  heading(2, '最后处理标点和混排'),
  p(
    '中英文之间的空隙以前靠手打空格，现在可以交给浏览器。',
    text('手打的空格会跟着内容一起被复制和搜索', ['underline']),
    '，批量清理时还会误伤代码。过去常见的做法：',
    text('每处中英文之间都敲一个空格', ['strikethrough']),
    '。'
  ),
  code(
    'css',
    `.article {
  max-width: 36em;
  font-size: 1.0625rem;
  line-height: 1.8;
  line-break: strict; /* 避头尾 */
  text-autospace: normal; /* 中英文之间自动留空 */
  text-spacing-trim: trim-start; /* 行首的全角标点只占半格 */
}

.article h2 {
  margin-block: 2em 0.6em;
  line-height: 1.3;
}`
  ),
  attachment('/reader/article-zh.css', 'article.css', 311),
  p(
    '脚注编号用上标',
    text('1', ['superscript']),
    '，化学式用下标，例如 H',
    text('2', ['subscript']),
    'O。多音字和生僻字可以注音：',
    ruby('龃龉', 'jǔ yǔ'),
    '、',
    ruby('楷书', 'kǎi shū'),
    '。'
  ),
  heading(3, '拿不准的时候按这个顺序判断'),
  code(
    'mermaid',
    `flowchart LR
  A[读着累] --> B{一行超过 40 字?}
  B -- 是 --> C[收窄容器]
  B -- 否 --> D{行高小于 1.6?}
  D -- 是 --> E[加大行高]
  D -- 否 --> F[检查颜色对比]`
  ),
  heading(2, '改之前和改之后'),
  region(
    'split',
    [p(text('改之前', ['bold'])), p('14 px，行高 1.5，每行 62 个字。')],
    [p(text('改之后', ['bold'])), p('17 px，行高 1.8，每行 36 个字。')]
  ),
  region(
    'columns',
    [p(text('手机', ['bold'])), p('16 px / 1.75，每行约 21 字')],
    [p(text('平板', ['bold'])), p('17 px / 1.8，每行约 36 字')],
    [p(text('桌面', ['bold'])), p('18 px / 1.8，每行约 36 字')]
  ),
  region(
    'card',
    [p('只记一句')],
    [
      p('先把一行控制在 36 个字左右，再把行高调到 1.8。这两步解决大部分问题。'),
      p(
        text('字体可以最后再选。', [], 'color: var(--accent)'),
        br(),
        text(
          '颜色对比不够时，换字体没有用。',
          [],
          'background-color: color-mix(in oklab, var(--success) 36%, transparent)'
        )
      ),
    ]
  ),
  region(
    'collapsible',
    [p('两端对齐要不要开？')],
    [
      p('中文正文可以开，因为每个字一样宽，空隙会均匀摊开。'),
      p('中英混排较多、或者一行不到 20 个字时不要开，空隙会忽大忽小。'),
    ]
  ),
  pullQuote('读者不会夸你的行高，他们只会把文章读完。'),
  heading(2, '上线前检查'),
  list('check', [
    task(true, '桌面上最长的一行不超过 40 个字'),
    task(true, '标题折成两行时不散'),
    task(false, '深色模式下正文和背景的对比度至少 4.5:1'),
    task(false, '浏览器放大到 200% 不出现横向滚动'),
  ]),
  p('检查时按这个顺序来，前一步没过就不用看后一步：'),
  list('number', [
    item('用真实文章测，不要用重复的假文'),
    {
      ...item('同时打开三种宽度'),
      nested: list('bullet', [item('390 像素'), item('820 像素和 1440 像素')]),
    },
    item('请一个没看过的人从头读到尾，记下他停顿的地方'),
  ]),
  hr(),
  heading(2, '延伸阅读'),
  list('bullet', [
    item(
      link('https://www.w3.org/TR/clreq/', '中文排版需求'),
      '：标点挤压、避头尾和行间注的完整规则'
    ),
    item(
      link(
        'https://developer.mozilla.org/zh-CN/docs/Web/CSS/line-height',
        'line-height'
      ),
      '：为什么推荐不带单位的数值'
    ),
  ]),
  embed('https://www.youtube.com/watch?v=wOgIkxAfJsk'),
  poll(
    '你的正文每行大约多少字？',
    ['少于 30', '30 到 40', '超过 40'],
    ['30 到 40']
  ),
  review('这篇文章对你有用吗？', 4),
  aligned('center', text('完', [], 'color: var(--muted)'))
);
