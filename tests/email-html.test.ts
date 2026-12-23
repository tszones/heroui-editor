import { expect, test } from 'bun:test';
import { renderEmailHtml, renderEmailText } from '../src/reader.tsx';

const text = (value: string, format = 0) => ({
  type: 'text',
  text: value,
  format,
});
const node = (type: string, children: unknown[], more = {}) => ({
  type,
  children,
  ...more,
});
const document = (...children: unknown[]) =>
  JSON.stringify({ root: { type: 'root', children } });

const everything = document(
  node('heading', [text('Order 4182')], { tag: 'h2' }),
  node('paragraph', [text('Hello '), text('Aiko', 1), text(' <3')]),
  node(
    'list',
    [
      node('listitem', [text('Sent')], { checked: true }),
      node('listitem', [text('Paid')], { checked: false }),
    ],
    { listType: 'check' }
  ),
  node('quote', [text('One cable is missing.')]),
  node('code', [text('a  b'), { type: 'linebreak' }, text('c')]),
  node('table', [
    node('tablerow', [
      node('tablecell', [node('paragraph', [text('Lamp')])], {
        headerState: 1,
      }),
      node('tablecell', [node('paragraph', [text('2')])]),
    ]),
  ]),
  node('paragraph', [
    node('link', [text('the shop')], { url: 'https://example.com/?a=1&b=2' }),
    node('link', [text('a trap')], { url: 'javascript:alert(1)' }),
  ])
);

test('a mail needs no style sheet and fixes no color', () => {
  const html = renderEmailHtml(everything);
  expect(html).not.toMatch(/class=|<style|var\(|#[0-9a-f]{3,8}\b|rgb|oklch/i);
  // Outlook only honors padding in table cells and on lists.
  for (const [tag] of html.matchAll(/<[^>]*padding:(?!0)[^>]*>/g))
    expect(tag).toMatch(/^<t[dh]/);
});

test('text, links and boxes arrive as written', () => {
  const html = renderEmailHtml(everything);
  expect(html).toContain('Hello <b>Aiko</b> &lt;3');
  expect(html).toContain('href="https://example.com/?a=1&amp;b=2"');
  expect(html).not.toContain('javascript:');
  expect(html).toContain('a trap');
  expect(html).toContain('a &nbsp;b<br>c');
  expect(html).toMatch(/\u2611\ufe0e Sent.*\u2610\ufe0e Paid/);
  expect(html).toMatch(/<th [^>]*>Lamp<\/th><td [^>]*>2<\/td>/);
});

test('a picture that only this browser has stays out of the mail', () => {
  const image = (src: string) =>
    renderEmailHtml(document({ type: 'image', src, altText: 'A "lamp"' }));
  expect(image('data:image/png;base64,AAAA')).not.toContain('<img');
  expect(image('blob:https://example.com/1')).not.toContain('<img');
  expect(image('https://example.com/a.png')).toContain(
    'alt="A &quot;lamp&quot;"'
  );
});

test('files, videos and formulas are not lost', () => {
  const saved = document(
    {
      type: 'image',
      src: 'https://example.com/lamp.png',
      altText: 'Lamp',
      width: 1600,
      displayWidth: 50,
      link: 'https://example.com/shop',
      $slots: { caption: node('paragraph', [text('The new <lamp>')]) },
    },
    { type: 'attachment', src: 'https://example.com/a.pdf', name: 'Plan.pdf' },
    { type: 'video', src: 'https://example.com/a.mp4', name: 'Setup.mp4' },
    { type: 'video', src: 'blob:https://example.com/1', name: 'Local.mp4' },
    { type: 'media-embed', url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' },
    { type: 'equation', latex: 'a < b', inline: false }
  );
  const html = renderEmailHtml(saved);
  expect(html).toMatch(
    /<a href="https:\/\/example.com\/shop"><img [^>]*width="300"/
  );
  expect(html).toContain('The new &lt;lamp&gt;</div>');
  expect(html).toContain('<a href="https://example.com/a.pdf">Plan.pdf</a>');
  expect(html).toContain('<a href="https://example.com/a.mp4">Setup.mp4</a>');
  expect(html).toContain('href="https://www.youtube.com/watch?v=aqz-KE-bpKQ"');
  expect(html).not.toContain('Local.mp4');
  expect(html).toContain('a &lt; b</code>');
  expect(renderEmailText(saved)).toBe(
    [
      'Lamp\nThe new <lamp>',
      'Plan.pdf (https://example.com/a.pdf)',
      'Setup.mp4 (https://example.com/a.mp4)',
      'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
      'a < b',
    ].join('\n\n')
  );
});

const options = {
  signature: 'Mina Park\nLamp & Co.',
  quote: {
    intro: 'On May 3, Aiko wrote:',
    text: 'Hi,\n\none cable is missing.',
  },
};

test('signature and original are marked the way mail programs fold them', () => {
  const html = renderEmailHtml(
    document(node('paragraph', [text('Hi')])),
    options
  );
  expect(html).toMatch(
    /class="gmail_signature"[^>]*>Mina Park<br>Lamp &amp; Co\.</
  );
  expect(html).toMatch(/<blockquote type="cite" class="gmail_quote"/);
  expect(html).toContain('Hi,<br><br>one cable is missing.');
  expect(html.indexOf('gmail_signature')).toBeLessThan(
    html.indexOf('gmail_quote')
  );
});

test('an original with a page around it is quoted without the page', () => {
  const html = renderEmailHtml(document(), {
    quote: {
      ...options.quote,
      html: '<!doctype html><html><head><style>p{color:red}</style></head><body class="x"><p>Hi</p></body></html>',
    },
  });
  expect(html).toContain('<p>Hi</p></blockquote>');
  expect(html).not.toMatch(/<html|<body|<style|<head/i);
});

test('the plain version has the same three parts', () => {
  const hello = document(
    node('paragraph', [text('Hello '), text('Aiko', 1)]),
    node(
      'list',
      [
        node('listitem', [text('Two lamps')]),
        node('listitem', [
          node('link', [text('One cable')], { url: 'https://example.com/c' }),
        ]),
      ],
      { listType: 'number', start: 1 }
    )
  );
  expect(renderEmailText(hello, options)).toBe(
    'Hello Aiko\n\n1. Two lamps\n2. One cable (https://example.com/c)\n\n-- \nMina Park\nLamp & Co.\n\nOn May 3, Aiko wrote:\n> Hi,\n>\n> one cable is missing.'
  );
});

test('the plain version writes every kind of block', () => {
  expect(renderEmailText(everything)).toMatchInlineSnapshot(`
    "Order 4182

    Hello Aiko <3

    [x] Sent
    [ ] Paid

    > One cable is missing.

    a  b
    c

    Lamp | 2

    the shop (https://example.com/?a=1&b=2)a trap"
  `);
});

test('a reading and a poll arrive as text, not as a gap', () => {
  const mail = document(
    node('paragraph', [{ type: 'ruby', text: '漢字', reading: 'かんじ' }]),
    {
      type: 'feedback',
      feedback: {
        kind: 'poll',
        text: 'Lunch <today>?',
        options: ['Pizza', 'Soup'],
        selected: ['Soup'],
        multiple: false,
      },
    }
  );
  const html = renderEmailHtml(mail);
  expect(html).toContain('>漢字</p>');
  expect(html).toMatch(
    /<p [^>]*>Lunch &lt;today&gt;\?<br>- \[ \] Pizza<br>- \[x\] Soup<\/p>/
  );
});
