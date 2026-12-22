/**
 * Pictures of every surface in the languages the package ships, for a person
 * who reads that language. Needs a built page:
 *
 *   bunx vite build --config tests/locale-screens/vite.config.ts --outDir <page>
 *   node tests/locale-screens/run.mjs --page <page> --out <folder> [--language de] [--step find]
 *
 * Next to the pictures it writes `labels.json`: each label in English and in
 * the language, with the pictures it is on, and `cut.json`: text that does not
 * fit where it stands.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, devices } from 'playwright';
import { serve } from '../browsers/page-server.mjs';
import { readPage } from './read-page.mjs';
import { steps } from './steps.mjs';

const all = ['zh-TW', 'ja', 'ko', 'es', 'fr', 'de', 'pt-BR', 'ar'];
const { values: options } = parseArgs({
  options: {
    page: { type: 'string' },
    out: { type: 'string' },
    language: { type: 'string' },
    step: { type: 'string' },
  },
});
const languages = options.language?.split(',') ?? all;
const wanted = Object.entries(steps).filter(
  ([name]) => !options.step || options.step.split(',').includes(name)
);

const { url, close } = await serve(options.page);
const browser = await chromium.launch({ channel: 'chrome' });

function tools(page, labels, kept) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  return {
    page,
    l: labels,
    picture,
    keys: page.keyboard,
    editor: page.locator('[contenteditable=true][role=textbox]').first(),
    button: (name) => button(name).first(),
    shown: (locator) => locator.first().waitFor(),
    /** Waits for it, and wants it on the picture too. */
    stays: async (locator) => {
      await locator.first().waitFor();
      kept.push(locator.first());
    },
    line: (name) =>
      page
        .locator('[role=menuitem], [role=menuitemradio]')
        .filter({ has: page.getByText(name, { exact: true }) })
        .last(),
  };
}

/** The toolbar has found its width, and menus and dialogs have faded in. */
async function settled(page) {
  await page.waitForTimeout(260);
  await page.evaluate(() =>
    Promise.race([
      Promise.allSettled(
        document
          .getAnimations()
          .filter((one) => one.effect?.getTiming().iterations !== Infinity)
          .map((one) => one.finished)
      ),
      new Promise((done) => setTimeout(done, 2000)),
    ])
  );
}

async function shoot(page, language, name, step) {
  const { scene, run, width = 1000, height = 900 } = step;
  await page.setViewportSize({ width, height });
  const query = new URLSearchParams({
    scene: JSON.stringify({ language, ...scene }),
  });
  await page.goto(`${url}/?${query}`);
  await page
    .locator('main [role=textbox], main [role=alert]')
    .first()
    .waitFor({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  const labels = await page.evaluate(() => window.labels);
  let problem = null;
  const kept = [];
  try {
    await settled(page);
    await run(tools(page, labels, kept));
    await settled(page);
    for (const locator of kept)
      if (!(await locator.isVisible())) problem = `closed again: ${locator}`;
  } catch (error) {
    problem = error.message.split('\n').slice(0, 3).join(' ').slice(0, 260);
  }
  await page.screenshot({
    path: join(options.out, language, `${name}.png`),
    timeout: 30_000,
  });
  return { problem, ...(await page.evaluate(readPage)) };
}

/** A low picture, so the panels under the document stay in the window. */
const picture = await (async () => {
  const page = await browser.newPage({ viewport: { width: 480, height: 150 } });
  await page.setContent(
    '<body style="margin:0;height:150px;background:linear-gradient(#8bb8cc,#3c6e47)">'
  );
  const body = await page.screenshot();
  await page.close();
  return body;
})();

/** The browser speaks the language too: it draws date fields itself. */
async function open(language, device) {
  const context = await browser.newContext({ ...device, locale: language });
  await context.route('**/*.webp', (route) =>
    route.fulfill({ contentType: 'image/png', body: picture })
  );
  return context;
}

for (const language of languages) {
  const contexts = {
    desk: await open(language),
    phone: await open(language, {
      ...devices['Pixel 7'],
      deviceScaleFactor: 2,
    }),
  };
  mkdirSync(join(options.out, language), { recursive: true });
  const labels = new Map();
  const cut = {};
  const problems = {};
  const queue = [...wanted];
  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, step] = next;
      const page = await contexts[step.touch ? 'phone' : 'desk'].newPage();
      // Clicks fail fast; loading and pictures wait for a busy machine.
      page.setDefaultTimeout(7000);
      page.setDefaultNavigationTimeout(30_000);
      const began = Date.now();
      let result = await shoot(page, language, name, step);
      // A busy machine can close a menu or miss a click: once more, then tell.
      if (result.problem) result = await shoot(page, language, name, step);
      if (options.step)
        console.log(name, Date.now() - began, result.problem ?? '');
      await page.close();
      if (result.problem) problems[name] = result.problem;
      if (result.cut.length) cut[name] = result.cut;
      for (const { key, english, text, seen } of result.labels) {
        const row = labels.get(key) ?? { key, english, text, on: [] };
        if (seen) row.on.push(name);
        labels.set(key, row);
      }
    }
  };
  // Three tabs of one browser: quick, and easy on the machine.
  await Promise.all([work(), work(), work()]);
  for (const context of Object.values(contexts)) await context.close();
  const write = (file, value) =>
    writeFileSync(
      join(options.out, language, file),
      `${JSON.stringify(value, null, 1)}\n`
    );
  write('labels.json', [...labels.values()]);
  write('cut.json', cut);
  const rows = [...labels.values()];
  console.log(
    `${language}: ${wanted.length - Object.keys(problems).length} of ${wanted.length} steps, ` +
      `${rows.filter(({ on }) => on.length).length} of ${rows.length} labels seen, ` +
      `${Object.keys(cut).length} pictures with cut text`
  );
  for (const [name, problem] of Object.entries(problems))
    console.log(`  ${name}: ${problem}`);
}
await browser.close();
close();
