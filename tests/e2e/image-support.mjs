import { fileURLToPath } from 'node:url';
import { assert, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const fixture =
  '/@fs' + fileURLToPath(new URL('./image-fixture.html', import.meta.url));

export const TOOLBAR = '[data-editor-image-toolbar][data-state="open"]';

const text = (value, format = 0) => ({
  type: 'text',
  version: 1,
  text: value,
  format,
  detail: 0,
  mode: 'normal',
  style: '',
});

export const block = (type, children, extra = {}) => ({
  type,
  version: 1,
  children,
  direction: null,
  format: '',
  indent: 0,
  ...extra,
});

export const paragraph = (value = '') =>
  block('paragraph', value ? [text(value)] : [], {
    textFormat: 0,
    textStyle: '',
  });

/** `/picture/1600x900-sea.svg` is answered by `openImages` below. */
export const image = (fields = {}, caption) => ({
  type: 'image',
  version: 1,
  src: '/picture/1600x900-sea.svg',
  altText: 'Sea',
  width: 1600,
  height: 900,
  ...fields,
  ...(caption === undefined ? {} : { $slots: { caption: paragraph(caption) } }),
});

export const documentOf = (...children) => ({ root: block('root', children) });

function picture(url) {
  const [, width, height, name] = /(\d+)x(\d+)-?([^./]*)/.exec(url) ?? [
    undefined,
    400,
    300,
    '',
  ];
  const hue = [...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 360;
  const w = Number(width);
  const h = Number(height);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="hsl(${hue} 45% 62%)"/><circle cx="${w * 0.3}" cy="${h * 0.4}" r="${Math.min(w, h) * 0.18}" fill="hsl(${hue} 60% 85%)"/><path d="M0 ${h} L${w * 0.45} ${h * 0.5} L${w * 0.7} ${h * 0.75} L${w} ${h * 0.45} V${h}Z" fill="hsl(${hue} 40% 38%)"/></svg>`;
}

/** Opens the test page with the given editors and answers every picture. */
export async function openImages(browser, options, contextOptions = {}) {
  const context = await browser.newContext({
    viewport: { width: 1000, height: 800 },
    ...contextOptions,
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.route('**/picture/**', (route) => {
    const url = route.request().url();
    return url.includes('missing')
      ? route.fulfill({ contentType: 'image/png', body: 'broken' })
      : route.fulfill({ contentType: 'image/svg+xml', body: picture(url) });
  });
  await page.route('https://example.com/**', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: picture('400x300') })
  );
  await page.addInitScript((value) => {
    window.fixture = value;
    // Firefox leaves out the data of an event made by a script.
    window.pasteEvent = (data) =>
      Object.defineProperty(
        new ClipboardEvent('paste', { bubbles: true, cancelable: true }),
        'clipboardData',
        { value: data }
      );
  }, options);
  await page.goto(`${base}${fixture}`);
  await page
    .locator('[contenteditable], [data-editor-reader], main > div > *')
    .first()
    .waitFor();
  await page.waitForTimeout(300);
  return {
    context,
    page,
    errors,
    editor: page.locator('[data-lexical-editor]').first(),
    toolbar: page.locator(TOOLBAR),
    figure: page.locator('figure').first(),
    picture: page.locator('figure img').first(),
  };
}

export const lanes = (layout, ...contents) =>
  block(
    'split',
    contents.map((children, index) =>
      block('split-lane', children, {
        lane: ['first', 'second', 'third'][index],
      })
    ),
    layout === 'collapsible'
      ? { layout, open: true }
      : { layout, lanes: contents.length }
  );

export const near = (actual, expected, slack, message) =>
  assert(
    Math.abs(actual - expected) <= slack,
    `${message}: ${actual} is not within ${slack} of ${expected}`
  );

/** Nothing sticks out of the page or of the document. */
export async function assertFits(page, message) {
  const wide = await page.evaluate(() =>
    [
      document.documentElement,
      ...document.querySelectorAll(
        '[data-editor-scroll], [data-editor-reader]'
      ),
    ]
      .filter((element) => element.scrollWidth > element.clientWidth + 1)
      .map((element) => `${element.scrollWidth} > ${element.clientWidth}`)
  );
  assert(!wide.length, `${message}: ${wide.join(', ')}`);
}

/** The document as the host would save it. */
export const saved = (page, index = 0) =>
  page.evaluate(
    (i) => window.editors[i].getEditorState().toJSON().root.children,
    index
  );

export const captionText = (node) =>
  (node.$slots?.caption?.children ?? []).map((child) => child.text).join('');

export const box = (locator) =>
  locator.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { left, top, width, height, right: left + width };
  });

/** Types with an input method, the way Chrome reports one. */
export async function compose(page, steps, result) {
  const session = await page.context().newCDPSession(page);
  for (const step of steps) {
    await session.send('Input.dispatchKeyEvent', {
      type: 'rawKeyDown',
      windowsVirtualKeyCode: 229,
      key: 'Process',
      code: 'KeyA',
    });
    await session.send('Input.imeSetComposition', {
      text: step,
      selectionStart: step.length,
      selectionEnd: step.length,
    });
    await page.waitForTimeout(40);
  }
  if (result !== undefined)
    await session.send('Input.insertText', { text: result });
  await page.waitForTimeout(60);
  await session.detach();
}

/**
 * Runs each scenario on its own page, a few at a time, and lists every
 * failure instead of stopping at the first.
 */
export async function runScenarios(launch, scenarios) {
  const only = process.env.ONLY;
  // Firefox needs one: its pages take focus from each other.
  const jobs = Number(process.env.JOBS ?? 4);
  const queue = Object.entries(scenarios).filter(
    ([name]) => !only || name.includes(only)
  );
  const browser = await launch();
  const failures = [];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, run] = next;
      const pages = [];
      const open = async (...args) => {
        const opened = await openImages(browser, ...args);
        pages.push(opened);
        return opened;
      };
      try {
        await run(open);
        const errors = pages.flatMap((opened) => opened.errors);
        if (errors.length) throw new Error(`console: ${errors.join(' | ')}`);
        console.log(`ok    ${name}`);
      } catch (error) {
        failures.push(name);
        console.log(`FAIL  ${name}\n      ${error.message}`);
      } finally {
        for (const { context } of pages) await context.close();
      }
    }
  };
  try {
    await Promise.all(Array.from({ length: jobs }, worker));
  } finally {
    await browser.close();
  }
  if (failures.length) process.exitCode = 1;
}

export const editors = (...blocks) => ({
  editors: [{ state: documentOf(...blocks) }],
});
export const equal = (actual, expected, message) => {
  const [a, b] = [actual, expected].map((value) => JSON.stringify(value));
  assert(a === b, `${message}: ${a} instead of ${b}`);
};
export const io = (page, name, ...args) =>
  page.evaluate(
    ([method, rest]) => window.documentIo[method](window.editors[0], ...rest),
    [name, args]
  );
