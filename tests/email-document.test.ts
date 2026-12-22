import { expect, test } from 'bun:test';
import {
  applyEmailVariables,
  emailLimits,
  emailPreviewFragment,
  escapeHtml,
  previewEmailDocument,
  renderEmailDocument,
  safeLinkUrl,
  validateEmailInput,
} from '../site/lib/email-document.ts';
import { safeImageUrl } from '../site/lib/email-inline.ts';

const base = {
  subject: 'Update for {{name}}',
  preheader: 'Latest {{product}} news',
  markdown: '# Hello {{name}}\n\nBody copy.',
};

test('returns a complete email-safe HTML document with inline styles and hidden preheader', () => {
  const { html } = renderEmailDocument({
    subject: 'Hello {{name}}',
    preheader: 'Preview {{product}}',
    markdown: `# Heading

Paragraph with **bold**, *italic*, \`inline code\` and a [link](https://example.test/path?a=1&b=2).

- one
- two

1. first
2. second

> quoted line

\`\`\`ts
const x = 1 < 2;
\`\`\`

![logo](https://example.test/logo.png)

---`,
  });
  expect(html.startsWith('<!doctype html>')).toBe(true);
  expect(html).toContain('<table role="presentation" width="600"');
  expect(html).toContain('max-width:600px');
  expect(html).toContain('style="');
  expect(html).toContain('display:none;max-height:0;overflow:hidden');
  expect(html).not.toContain('<link');
  expect(html).not.toContain('<script');
  expect(html).toContain('{{name}}');
  expect(html).toContain('{{product}}');
  expect(html).toMatch(/<h1 style="[^"]+">Heading<\/h1>/);
  expect(html).toContain('<strong style="font-weight:bold;">bold</strong>');
  expect(html).toContain('<em style="font-style:italic;">italic</em>');
  expect(html).toMatch(/<code style="[^"]+">inline code<\/code>/);
  expect(html).toContain(
    '<a href="https://example.test/path?a=1&amp;b=2" style="color:royalblue;text-decoration:underline;">link</a>'
  );
  expect(html).toContain('<ul style="');
  expect(html).toContain('<ol style="');
  expect(html).toContain('<li style="');
  expect(html).toContain('<blockquote style="');
  expect(html).toContain('<pre style="');
  expect(html).toContain('const x = 1 &lt; 2;');
  expect(html).toContain('<img src="https://example.test/logo.png"');
  expect(html).toContain('<hr style="');
});

test('preview fragment keeps email body styles and drops executable markup', () => {
  const { html } = renderEmailDocument({
    subject: 'Hello',
    preheader: 'Hidden preview',
    markdown: 'See the [guide](https://example.test/docs).',
  });
  const fragment = emailPreviewFragment(
    html.replace(
      '<div style="display:none',
      '<script>localStorage.getItem("x")</script><img src="x" onerror="localStorage.getItem(\'theme\')"><iframe sandbox="allow-same-origin" srcdoc="x"></iframe><div style="display:none'
    )
  );
  expect(fragment).toContain('Hidden preview');
  expect(fragment).toContain('href="https://example.test/docs"');
  expect(fragment).toContain('background-color:whitesmoke');
  expect(fragment).not.toMatch(/<script/i);
  expect(fragment).not.toMatch(/<iframe/i);
  expect(fragment).not.toContain('onerror');
  expect(fragment).not.toContain('localStorage');
  expect(fragment).not.toContain('allow-same-origin');
});

test('escapes user content and rejects dangerous links and image URLs', () => {
  const { html } = renderEmailDocument({
    subject: '<script>subject()</script>',
    preheader: '"><img src=x onerror=alert(1)>',
    markdown:
      '# <img src=x onerror=alert(1)>\n\n<script>alert(1)</script>\n\n[bad](javascript:alert(1)) [data](data:text/html,hi) [vb](vbscript:msgbox) [ok](mailto:team@example.test) [web](https://ok.test)',
  });
  expect(html).not.toMatch(/<script/i);
  expect(html).not.toMatch(/<img src=x/i);
  expect(html).toContain('&lt;script&gt;subject()&lt;/script&gt;');
  expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  expect(html).not.toContain('javascript:');
  expect(html).not.toContain('data:text/html');
  expect(html).not.toContain('vbscript:');
  expect(html).toContain('bad');
  expect(html).toContain('href="mailto:team@example.test"');
  expect(html).toContain('href="https://ok.test"');
  expect(escapeHtml('<a href="x">&\'')).toBe(
    '&lt;a href=&quot;x&quot;&gt;&amp;&#39;'
  );
});

test('validates link and image protocols', () => {
  for (const value of [
    'http://example.test',
    'https://example.test/path',
    'mailto:team@example.test',
  ]) {
    expect(safeLinkUrl(value)).toBe(value);
  }
  for (const value of [
    'javascript:alert(1)',
    'JAVASCRIPT:alert(1)',
    'data:text/html,hi',
    'vbscript:msgbox',
    'file:///etc/passwd',
    '//evil.test',
    '/relative',
    'https://example.test/a b',
    'mailto:',
  ]) {
    expect(safeLinkUrl(value)).toBeNull();
  }
  expect(safeImageUrl('https://example.test/a.png')).toBe(
    'https://example.test/a.png'
  );
  expect(safeImageUrl('data:image/png;base64,abc')).toBeNull();
  expect(safeImageUrl('javascript:alert(1)')).toBeNull();
});

test('plain text keeps readable line breaks and link text without HTML markup', () => {
  const { text } = renderEmailDocument({
    subject: 'Plain subject',
    preheader: 'Plain preheader',
    markdown: `# Heading

Paragraph with **bold**, *italic*, \`code\` and [docs](https://example.test/docs).

- one
- two

1. first
2. second

> quoted

\`\`\`
const x = 1 < 2;
\`\`\`

---`,
  });
  expect(text).toContain('Plain subject');
  expect(text).toContain('Plain preheader');
  expect(text).toContain('Heading');
  expect(text).toContain(
    'Paragraph with bold, italic, code and docs (https://example.test/docs).'
  );
  expect(text).toContain('- one\n- two');
  expect(text).toContain('1. first\n2. second');
  expect(text).toContain('> quoted');
  expect(text).toContain('const x = 1 < 2;');
  expect(text).toContain('---');
  expect(text).not.toMatch(
    /<\/?(?:p|h1|strong|em|a|ul|ol|li|blockquote|pre|code|table|div|span|hr|img)\b/i
  );
  expect(text).not.toContain('style=');
});

test('keeps variable placeholders in exports and resolves them only in previews', () => {
  const rendered = renderEmailDocument(base);
  expect(rendered.html).toContain('{{name}}');
  expect(rendered.html).toContain('{{product}}');
  expect(rendered.text).toContain('{{name}}');
  expect(rendered.text).toContain('{{product}}');
  const preview = previewEmailDocument(base);
  expect(preview.subject).toBe('Update for Mina');
  expect(preview.preheader).toBe('Latest HeroUI Editor news');
  expect(preview.html).toContain('Hello Mina');
  expect(preview.text).toContain('Hello Mina');
  expect(preview.html).not.toContain('{{name}}');
  expect(preview.html).not.toContain('{{product}}');
  expect(preview.text).not.toContain('{{name}}');
  expect(preview.text).not.toContain('{{product}}');
  expect(applyEmailVariables('{{name}} / {{ product }} / {{other}}')).toBe(
    'Mina / HeroUI Editor / {{other}}'
  );
});

test('preserves unsupported syntax and raw text instead of dropping it', () => {
  const markdown = '| a | b |\n\n~~strike~~ and <div>raw</div>';
  const { html, text } = renderEmailDocument({
    subject: '',
    preheader: '',
    markdown,
  });
  expect(html).toContain('| a | b |');
  expect(html).toContain('~~strike~~');
  expect(html).toContain('&lt;div&gt;raw&lt;/div&gt;');
  expect(text).toContain('| a | b |');
  expect(text).toContain('~~strike~~');
  expect(text).toContain('<div>raw</div>');
});

test('validates input bounds and required body', () => {
  expect(
    validateEmailInput({
      subject: 'a'.repeat(emailLimits.subject),
      preheader: 'b'.repeat(emailLimits.preheader),
      markdown: 'c'.repeat(emailLimits.markdown),
    })
  ).toEqual({
    ok: true,
    value: {
      subject: 'a'.repeat(emailLimits.subject),
      preheader: 'b'.repeat(emailLimits.preheader),
      markdown: 'c'.repeat(emailLimits.markdown),
    },
  });
  for (const value of [
    null,
    [],
    {},
    { subject: 1, preheader: '', markdown: 'Body' },
    { subject: '', preheader: 1, markdown: 'Body' },
    { subject: '', preheader: '', markdown: '' },
    { subject: '', preheader: '', markdown: '   ' },
    { subject: 'a'.repeat(201), preheader: '', markdown: 'Body' },
    { subject: '', preheader: 'b'.repeat(301), markdown: 'Body' },
    { subject: '', preheader: '', markdown: 'c'.repeat(50001) },
  ]) {
    expect(validateEmailInput(value).ok).toBe(false);
  }
  expect(validateEmailInput({ markdown: 'Body only' })).toEqual({
    ok: true,
    value: { subject: '', preheader: '', markdown: 'Body only' },
  });
});

const figure = (attributes: string, inside: string) =>
  `<figure ${attributes} style="width:25%">${inside}</figure>`;
const photo =
  '<img src="https://example.test/a.png" alt="A &amp; B" width="1600" height="900" style="width:100%">';

test('an image keeps its width, link, alignment and caption in an email', () => {
  const { html, text } = renderEmailDocument({
    ...base,
    markdown: `Before\n${figure(
      'data-image-width="25" data-image-align="center"',
      `<a href="https://example.test/story?a=1&amp;b=2">${photo}</a><figcaption>By <b>Ann</b> &lt;3</figcaption>`
    )}\nAfter`,
  });
  // Outlook only reads the attribute, and only in pixels: 25% of 544.
  expect(html).toMatch(
    /<img [^>]*width="136" style="width:136px;max-width:100%/
  );
  expect(html).toContain('<a href="https://example.test/story?a=1&amp;b=2">');
  expect(html).toContain('<td align="center"');
  expect(html).toContain('>By Ann &lt;3</div>');
  expect(html).toContain('alt="A &amp; B"');
  expect(html).not.toContain('<figure');
  expect(text).toContain(
    'Before\n\nA & B\nBy Ann <3 (https://example.test/story?a=1&b=2)\n\nAfter'
  );
});

test('a large image fits the email and a small one keeps its size', () => {
  const width = (markdown: string) =>
    /<img [^>]*width="(\d+)"/.exec(
      renderEmailDocument({ ...base, markdown }).html
    )?.[1];
  expect(width(figure('data-image-width=""', photo))).toBe('544');
  expect(width(figure('data-image-width="full"', photo))).toBe('544');
  const icon = photo.replace('1600', '32');
  expect(width(figure('data-image-width=""', icon))).toBe('32');
});

test('an image in an email cannot carry code', () => {
  const link = (href: string) =>
    figure('data-image-width="50"', `<a href="${href}">${photo}</a>`);
  const image = (src: string) =>
    figure('data-image-width="50"', `<img src="${src}" alt="Map">`);
  for (const markdown of [
    link('javascript:alert(1)'),
    link('&#106;avascript:alert(1)'),
    image('data:image/svg+xml,<svg onload=alert(1)>'),
    figure(
      'data-image-width="50"',
      `${photo}<figcaption><script>alert(1)</script></figcaption>`
    ),
  ]) {
    const { html } = renderEmailDocument({ ...base, markdown });
    expect(html).not.toMatch(/javascript:|<script|<svg/i);
  }
});
