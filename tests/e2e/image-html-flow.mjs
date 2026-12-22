/**
 * Images through HTML, Markdown and the clipboard, in a real DOM.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-html-flow.mjs
 */
import {
  captionText,
  documentOf,
  image,
  paragraph,
  runScenarios,
  saved,
} from './image-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const editors = (...blocks) => ({
  editors: [{ state: documentOf(...blocks) }],
});
const equal = (actual, expected, message) => {
  const [a, b] = [actual, expected].map((value) => JSON.stringify(value));
  assert(a === b, `${message}: ${a} instead of ${b}`);
};
const io = (page, name, ...args) =>
  page.evaluate(
    ([method, rest]) => window.documentIo[method](window.editors[0], ...rest),
    [name, args]
  );
const src = 'https://example.com/sea.jpg';

/** Imports HTML and returns the images it became, without the defaults. */
async function read(page, html) {
  await io(page, 'importHtml', html);
  return (await saved(page))
    .filter((node) => node.type === 'image')
    .map((node) => {
      const { type, version, $slots, ...fields } = node;
      return { ...fields, ...($slots && { caption: captionText(node) }) };
    });
}

const layouts = {
  'a width and an alignment': { displayWidth: 43.7, align: 'center' },
  'the end edge': { displayWidth: 25, align: 'end' },
  'a wide image': { displayWidth: 'wide' },
  'a full image': { displayWidth: 'full', align: 'center' },
  'a link': { link: 'https://example.com/story?a=1&b=2' },
  'no layout at all': {},
};

const scenarios = {
  async 'everything survives a trip through HTML'(open) {
    const { page } = await open(editors(paragraph('x')));
    for (const [name, fields] of Object.entries(layouts)) {
      for (const caption of [undefined, 'Harbour <1998> & more']) {
        const state = documentOf(image(fields, caption), paragraph('After'));
        const [before, after] = await page.evaluate((json) => {
          const [editor] = window.editors;
          editor.setEditorState(editor.parseEditorState(JSON.stringify(json)));
          const first = () =>
            JSON.stringify(editor.getEditorState().toJSON().root.children[0]);
          const from = first();
          const html = window.documentIo.exportHtml(editor);
          window.documentIo.importHtml(editor, html);
          return [from, first()];
        }, state);
        equal(JSON.parse(after), JSON.parse(before), name);
      }
    }
  },

  async 'an image without layout exports as before'(open) {
    const { page } = await open(editors(image()));
    equal(
      await io(page, 'exportHtml'),
      '<img src="/picture/1600x900-sea.svg" alt="Sea" width="1600" height="900">',
      'bare img'
    );
  },

  async 'the exported figure needs none of our styles'(open) {
    const { page, context } = await open(
      editors(
        image(
          { displayWidth: 60, align: 'center', link: 'https://example.com/' },
          'Caption'
        )
      )
    );
    const html = await io(page, 'exportHtml');
    const blank = await context.newPage();
    await blank.setViewportSize({ width: 800, height: 600 });
    await blank.setContent(`<body style="margin:0">${html}</body>`);
    const shown = await blank.locator('figure').evaluate((figure) => {
      const { left, width } = figure.getBoundingClientRect();
      return {
        left,
        width,
        caption: figure.querySelector('figcaption').textContent,
        href: figure.querySelector('a').href,
      };
    });
    equal([shown.left, shown.width], [160, 480], 'centred at 60%');
    assert(shown.caption === 'Caption', 'caption');
    assert(!html.includes('<p'), 'no paragraph inside the caption');
    equal(shown.href, 'https://example.com/', 'link');
  },

  async 'WordPress images keep caption, width and alignment'(open) {
    const { page } = await open(editors(paragraph('x')));
    equal(
      await read(
        page,
        `<figure class="wp-block-image aligncenter size-large is-resized">
           <a href="https://example.com/big"><img src="${src}" alt="Sea" class="wp-image-7" style="width:360px;height:auto"/></a>
           <figcaption class="wp-element-caption">By <a href="https://example.com/ann">Ann</a></figcaption>
         </figure><p>After</p>`
      ),
      [
        {
          src,
          altText: 'Sea',
          displayWidth: 50,
          align: 'center',
          link: 'https://example.com/big',
          caption: 'By ',
        },
      ],
      'block editor'
    );
    equal(
      await read(
        page,
        `<div id="attachment_7" style="width: 310px" class="wp-caption alignright">
           <img src="${src}" alt="Sea" width="300" height="200" />
           <p id="caption-attachment-7" class="wp-caption-text">Old theme</p></div>`
      ),
      [
        {
          src,
          altText: 'Sea',
          width: 300,
          height: 200,
          align: 'end',
          caption: 'Old theme',
        },
      ],
      'classic editor'
    );
    equal(
      await read(
        page,
        `<figure class="wp-block-image alignwide"><img src="${src}" alt=""/></figure>`
      ),
      [{ src, altText: '', displayWidth: 'wide' }],
      'wide'
    );
  },

  async 'Notion images drop the link to their own file'(open) {
    const { page } = await open(editors(paragraph('x')));
    equal(
      await read(
        page,
        `<figure id="1f" class="image"><a href="${src}?X-Amz=1"><img style="width:180px" src="${src}"/></a><figcaption>Harbour</figcaption></figure>`
      ),
      [{ src, altText: '', displayWidth: 25, caption: 'Harbour' }],
      'export'
    );
  },

  async 'a Word caption joins the picture above it'(open) {
    const { page } = await open(editors(paragraph('x')));
    equal(
      await read(
        page,
        `<p class="MsoNormal"><span lang="ZH-CN"><img width="553" height="311" src="${src}"></span></p>
         <p class="MsoCaption"><span lang="ZH-CN">图</span> <b>1</b> 码头</p><p class="MsoNormal">正文</p>`
      ),
      [{ src, altText: '', width: 553, height: 311, caption: '图 1 码头' }],
      'image and caption'
    );
    const rest = (await saved(page)).map((node) => node.type);
    equal(rest, ['image', 'paragraph'], 'the caption is not repeated');
    await read(
      page,
      `<p class="MsoNormal"><img src="file:///C:/a.png"></p><p class="MsoCaption">图 1</p>`
    );
    assert(
      (await io(page, 'exportText')).includes('图 1'),
      'the text stays when the picture cannot be read'
    );
  },

  async 'text next to an image is not lost'(open) {
    const { page } = await open(editors(paragraph('x')));
    await io(
      page,
      'importHtml',
      `<div>Before <img src="${src}"> after</div><figure><table><tr><td>Cell</td></tr></table><img src="${src}"></figure>`
    );
    const text = await io(page, 'exportText');
    for (const word of ['Before', 'after', 'Cell'])
      assert(text.includes(word), `${word} is kept`);
  },

  async 'links that run code never reach the page'(open) {
    const { page } = await open(editors(paragraph('x')));
    for (const link of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      '&#106;avascript:alert(1)',
      'java&#10;script:alert(1)',
      'data:text/html,<b>x</b>',
      'vbscript:x',
    ]) {
      const [found] = await read(
        page,
        `<figure><a href="${link}"><img src="${src}"></a></figure>`
      );
      equal(found, { src, altText: '' }, link);
    }
    const state = documentOf(image({ link: 'javascript:alert(1)' }));
    const again = await open({ editors: [{ readOnly: true, state }] });
    equal(await again.figure.locator('a').count(), 0, 'read-only editor');
    const reader = await open({ reader: true, editors: [{ state }] });
    equal(await reader.page.locator('main a').count(), 0, 'reader');
  },

  async 'Markdown keeps the caption, alt text and link'(open) {
    const { page } = await open(
      editors(
        image(
          {
            src,
            altText: 'A [sea]',
            link: 'https://example.com/a',
            displayWidth: 50,
          },
          'Say "hi"'
        )
      )
    );
    const markdown = await io(page, 'exportMarkdown');
    equal(
      markdown,
      `[![A \\[sea\\]](${src} "Say \\"hi\\"")](https://example.com/a)`,
      'export'
    );
    await io(page, 'importMarkdown', markdown);
    const [node] = await saved(page);
    equal(
      [node.altText, node.link, captionText(node), node.displayWidth ?? null],
      ['A [sea]', 'https://example.com/a', 'Say "hi"', null],
      'import'
    );
    await io(page, 'importMarkdown', `[![x](${src})](javascript:alert(1))`);
    const [unsafe] = await saved(page);
    assert(unsafe.link === undefined, 'no unsafe link');
  },

  async 'Markdown can keep the layout as a figure'(open) {
    const { page } = await open(editors(paragraph('x')));
    for (const [name, fields] of Object.entries(layouts)) {
      const state = documentOf(
        paragraph('Before'),
        image({ ...fields, src, altText: 'Two\nlines' }, 'Harbour <1998>'),
        paragraph('After')
      );
      const [before, markdown, after] = await page.evaluate((json) => {
        const [editor] = window.editors;
        editor.setEditorState(editor.parseEditorState(JSON.stringify(json)));
        const now = () => JSON.stringify(editor.getEditorState().toJSON());
        const from = now();
        const source = window.documentIo.exportMarkdown(editor, {
          images: 'html',
        });
        window.documentIo.importMarkdown(editor, source);
        return [from, source, now()];
      }, state);
      equal(JSON.parse(after), JSON.parse(before), name);
      equal(markdown.split('\n\n').length, 3, `${name}: one line each`);
    }
    await io(page, 'importMarkdown', `![Sea](${src})`);
    equal(
      await page.evaluate(() =>
        window.documentIo.exportMarkdown(window.editors[0], { images: 'html' })
      ),
      `![Sea](${src})`,
      'a plain image stays Markdown'
    );
  },

  async 'a picture in a table cell keeps its layout too'(open) {
    const { page } = await open(editors(paragraph('x')));
    const [markdown, picture] = await page.evaluate((src) => {
      const [editor] = window.editors;
      const { importHtml, importMarkdown, exportMarkdown } = window.documentIo;
      importHtml(
        editor,
        `<table><tr><th>Place</th></tr><tr><td><figure data-align="end" style="width: 50%"><img src="${src}" alt="Sea"><figcaption>One<br>two | three</figcaption></figure></td></tr></table>`
      );
      const find = (node) =>
        node.type === 'image'
          ? node
          : (node.children ?? []).map(find).find(Boolean);
      const now = () =>
        JSON.stringify(find(editor.getEditorState().toJSON().root));
      const from = now();
      const source = exportMarkdown(editor, { images: 'html' });
      importMarkdown(editor, source);
      return [source, [from, now()]];
    }, src);
    equal(picture[1], picture[0], markdown);
    assert(JSON.parse(picture[0]).displayWidth === 50, picture[0]);
  },

  async 'find and replace reach the caption'(open) {
    const { page, figure } = await open({
      editors: [
        {
          toolbar: true,
          state: documentOf(
            paragraph('Sea'),
            image({}, 'The sea'),
            paragraph('')
          ),
        },
      ],
    });
    await figure.locator('figcaption p').click();
    await page.keyboard.press('Control+f');
    const search = page.locator('search[aria-label="Find in document"]');
    await search.locator('input').first().fill('sea');
    await search.locator('output', { hasText: /2$/ }).waitFor();
  },

  async 'plain text includes the caption'(open) {
    const { page } = await open(
      editors(paragraph('Before'), image({}, 'Harbour'), paragraph('After'))
    );
    equal(
      await io(page, 'exportText'),
      'Before\n\nHarbour\n\nAfter',
      'exported text'
    );
  },

  async 'cut and paste moves an image with its caption'(open) {
    const { page, picture, editor } = await open(
      editors(
        paragraph('Before'),
        image({ displayWidth: 40, align: 'center' }, 'Moved'),
        paragraph('After')
      )
    );
    await page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write']);
    await picture.click();
    await page.keyboard.press('Control+x');
    await editor.locator('p').last().click();
    await page.keyboard.press('End');
    await page.keyboard.press('Control+v');
    await page.waitForTimeout(200);
    const nodes = await saved(page);
    const moved = nodes.find((node) => node.type === 'image');
    assert(nodes.indexOf(moved) >= 2, 'below the text');
    equal(
      [moved.displayWidth, moved.align, captionText(moved)],
      [40, 'center', 'Moved'],
      'layout and caption'
    );
  },
};

await runScenarios(launchBrowser, scenarios);
