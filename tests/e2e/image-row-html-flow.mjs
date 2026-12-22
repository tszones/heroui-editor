/**
 * A row of images through HTML and Markdown, in a real DOM.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-row-html-flow.mjs
 */
import {
  editors,
  equal,
  image,
  io,
  near,
  paragraph,
  runScenarios,
  saved,
} from './image-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const scenarios = {
  async 'a row survives HTML and Markdown, and stands on any page'(open) {
    const tall = { src: '/picture/900x1200-b.svg', width: 900, height: 1200 };
    const row = [
      image({ src: '/picture/1600x900-a.svg', displayWidth: 40 }),
      image({ ...tall, row: true }, 'Tower'),
      image({ src: '/picture/1600x900-c.svg', row: true }),
    ];
    const uneven = [
      image({ rowShare: 70, link: 'https://example.com/' }),
      image({ row: true, rowShare: 30 }),
    ];
    const { page } = await open(
      editors(...row, paragraph('Between'), ...uneven, paragraph('After'))
    );
    const before = await saved(page);
    const html = await io(page, 'exportHtml');
    await io(page, 'importHtml', html);
    equal(await saved(page), before, 'HTML');
    const markdown = await io(page, 'exportMarkdown', { images: 'html' });
    await io(page, 'importMarkdown', markdown);
    equal(await saved(page), before, 'Markdown with HTML');

    // On a page without our styles, and with a line break after every figure.
    for (const [width, isRow] of [
      [900, true],
      [360, false],
    ]) {
      const boxes = await page.evaluate(
        ([source, size]) => {
          const box = document.createElement('div');
          box.style.cssText = `width:${size}px;all:initial;display:block;width:${size}px`;
          document.body.append(box);
          const spaced = source.replaceAll('</figure>', '</figure>\n');
          const parsed = new DOMParser().parseFromString(spaced, 'text/html');
          box.append(...parsed.body.childNodes);
          const found = [...box.querySelectorAll('img')].map((img) => {
            const { left, top, width, height } = img.getBoundingClientRect();
            return { left, top, width, height };
          });
          const wide = box.scrollWidth;
          box.remove();
          return { found, wide };
        },
        [html, width]
      );
      const [a, b, c, d, e] = boxes.found;
      assert((a.top === b.top) === isRow, `${width}: ${a.top} and ${b.top}`);
      assert((b.top === c.top) === isRow, `${width}: ${b.top} and ${c.top}`);
      assert((d.top === e.top) === isRow, `${width}: ${d.top} and ${e.top}`);
      if (isRow) near(a.height, b.height, 1, 'equally high');
      else near(b.width, width, 1, 'the whole line');
      assert(boxes.wide <= width + 16, `${boxes.wide} fits ${width}`);
    }
  },
};

await runScenarios(launchBrowser, scenarios);
