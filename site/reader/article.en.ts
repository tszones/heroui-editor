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
export const readerArticleEn = documentOf(
  heading(1, 'Set body text people finish: measure, leading and size'),
  p(
    'When an article feels tiring, the typeface is rarely the cause. The lines are too long, or too close together. Three numbers decide it, and they ',
    text('depend on each other', ['bold']),
    ': change the size and the other two have to move. Take them in the order below, then copy the styles at the end.'
  ),
  p(
    'Widths are given in ',
    text('ch', ['code']),
    ', the width of the digit 0. In most text faces a line of ',
    text('60ch', ['code']),
    ' holds about 70 characters, because letters are narrower than digits on average.'
  ),
  heading(2, 'Start with the measure'),
  p(
    'On a long line the eye loses its way back to the left edge. On a short one every sentence breaks in the middle. The strictest level of the web accessibility guidelines asks for ',
    text('no more than 80 characters a line', ['highlight']),
    ', see ',
    link(
      'https://www.w3.org/TR/WCAG22/#visual-presentation',
      'Visual Presentation (1.4.8)'
    ),
    '.'
  ),
  image(
    '/reader/line-width-en.webp',
    'The same paragraph set at about 30, 70 and 115 characters a line: the shortest breaks sentences apart, the longest makes the way back too far',
    1440,
    720,
    { caption: ['The same paragraph at 30, 70 and 115 characters a line'] }
  ),
  video(
    '/reader/line-width-en.mp4',
    'From 115 characters a line to 70',
    1920,
    600
  ),
  p(
    'The number of characters ',
    equation('n', true),
    ' follows from the container width ',
    equation('W', true),
    ', the font size ',
    equation('s', true),
    ' and the average letter width ',
    equation('a', true),
    ' in ems:'
  ),
  equation('n \\approx \\left\\lfloor \\frac{W}{a\\,s} \\right\\rfloor'),
  p(
    'With an average of 0.5 em, a 640 px column at 18 px holds about 71 characters. That is a comfortable line.'
  ),
  heading(3, 'Phones decide for you'),
  p(
    'A 390 px screen with 20 px on each side fits about 44 characters at 16 px. Make the side margins smaller before you make the text smaller.'
  ),
  heading(2, 'Then the leading'),
  p(
    'Longer lines need more space between them. Faces with a tall x-height need more as well, because they leave less white inside each line.'
  ),
  table(
    [
      ['Where', 'Size', 'Line height', 'Characters'],
      ['Long articles', '17–19 px', '1.6–1.75', '60–75'],
      ['Product docs', '16 px', '1.6', '60–80'],
      ['Cards, comments', '14–15 px', '1.5', '35–55'],
      ['Large headings', '28–40 px', '1.1–1.25', '20–40'],
    ],
    true
  ),
  quote(
    'Read the longest line to its end and find the next one. If you hesitate, add leading. Then step back and check that the page looks like one even gray.'
  ),
  heading(4, 'Headings need their own line height'),
  p(
    'A heading that inherits 1.7 from the body falls apart when it wraps. ',
    text('Large text wants tight leading', ['bold', 'italic']),
    ', usually between 1.1 and 1.25.'
  ),
  heading(2, 'Finish with the details'),
  p(
    'Browsers can now balance headings and avoid a single word on the last line. ',
    text('Hand-made line breaks move with the text', ['underline']),
    ' and end up in the wrong place on the next screen. The old advice: ',
    text('put a line break before the last two words', ['strikethrough']),
    '.'
  ),
  code(
    'css',
    `.article {
  max-width: 60ch;
  font-size: 1.125rem;
  line-height: 1.7;
  text-wrap: pretty; /* no single word on the last line */
  hanging-punctuation: first; /* Safari only for now */
}

.article h2 {
  margin-block: 2em 0.6em;
  line-height: 1.2;
  text-wrap: balance;
}`
  ),
  attachment('/reader/article.css', 'article.css', 276),
  p(
    'Footnote marks go above the line',
    text('1', ['superscript']),
    ' and formulas below it, as in H',
    text('2', ['subscript']),
    'O. Words from another script can carry their reading: ',
    ruby('組版', 'kumihan'),
    ' is Japanese for typesetting.'
  ),
  heading(3, 'When you are not sure'),
  code(
    'mermaid',
    `flowchart LR
  A[Tiring to read] --> B{Over 80 characters?}
  B -- Yes --> C[Narrow the column]
  B -- No --> D{Line height under 1.5?}
  D -- Yes --> E[Add leading]
  D -- No --> F[Check the contrast]`
  ),
  heading(2, 'Before and after'),
  region(
    'split',
    [p(text('Before', ['bold'])), p('14 px, line height 1.4, 120 characters.')],
    [p(text('After', ['bold'])), p('18 px, line height 1.7, 70 characters.')]
  ),
  region(
    'columns',
    [p(text('Phone', ['bold'])), p('16 px / 1.6, about 44 characters')],
    [p(text('Tablet', ['bold'])), p('17 px / 1.65, about 68 characters')],
    [p(text('Desktop', ['bold'])), p('18 px / 1.7, about 70 characters')]
  ),
  region(
    'card',
    [p('If you remember one thing')],
    [
      p(
        'Bring the line to about 70 characters, then set the line height to 1.7. Those two steps fix most pages.'
      ),
      p(
        text('Choose the typeface last.', [], 'color: var(--accent)'),
        br(),
        text(
          'A new typeface does not repair weak contrast.',
          [],
          'background-color: color-mix(in oklab, var(--success) 36%, transparent)'
        )
      ),
    ]
  ),
  region(
    'collapsible',
    [p('Should body text be justified?')],
    [
      p(
        'Only with hyphenation on and at least 60 characters a line. Set the page language too, or the browser cannot hyphenate.'
      ),
      p('Otherwise the word spaces open up and form rivers down the page.'),
    ]
  ),
  pullQuote('Nobody praises your leading. They just finish the article.'),
  heading(2, 'Before you publish'),
  list('check', [
    task(true, 'The longest line on a desktop stays under 80 characters'),
    task(true, 'Headings hold together when they wrap'),
    task(false, 'Dark mode keeps a contrast of at least 4.5:1'),
    task(false, 'Zooming to 200% never adds sideways scrolling'),
  ]),
  p('Go through the page in this order and stop at the first problem:'),
  list('number', [
    item('Test with a real article, not repeated filler'),
    {
      ...item('Open three widths side by side'),
      nested: list('bullet', [item('390 px'), item('820 px and 1440 px')]),
    },
    item('Ask someone new to read it through, and note where they pause'),
  ]),
  hr(),
  heading(2, 'Further reading'),
  list('bullet', [
    item(
      link('https://practicaltypography.com/line-length.html', 'Line length'),
      ' in Practical Typography, with a test you can do by eye'
    ),
    item(
      link(
        'https://developer.mozilla.org/en-US/docs/Web/CSS/line-height',
        'line-height'
      ),
      ' on MDN, and why it should be a number without a unit'
    ),
  ]),
  embed('https://www.youtube.com/watch?v=wOgIkxAfJsk'),
  poll(
    'How long are your lines?',
    ['Under 60 characters', '60 to 80', 'Over 80'],
    ['60 to 80']
  ),
  review('Was this article useful?', 4),
  aligned('center', text('End', [], 'color: var(--muted)'))
);
