import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { browsers } from './browsers.mjs';
import { EditorPage } from './editor-page.mjs';
import { buildPage, serve } from './page-server.mjs';
import { drawOverlay } from './record-overlay.mjs';
import { scenes } from './scenes/index.mjs';

/**
 * Films one test at the pace of a person, with its keys and announcements:
 * `node tests/browsers/record.mjs --test write-document/whole`.
 */
const { values: options } = parseArgs({
  options: {
    test: { type: 'string' },
    out: { type: 'string', default: process.env.LAB_OUT ?? 'browser-report' },
  },
});
const [sceneId, testId] = (options.test ?? '').split('/');
const test = scenes
  .find(({ id }) => id === sceneId)
  ?.tests.find(({ id }) => id === testId);
if (!test) throw new Error(`There is no test "${options.test}"`);

const size = { width: 1280, height: 800 };
const pause = (time) => new Promise((done) => setTimeout(done, time));

class FilmedPage extends EditorPage {
  show(place, words) {
    return this.page.evaluate(
      ([id, text]) => window.recording(id, text),
      [place, words]
    );
  }

  async note(words) {
    await this.show('step', words);
    await pause(900);
  }

  async press(...keys) {
    for (const key of keys) {
      await this.show('keys', key.replaceAll('+', ' + '));
      await pause(180);
      await super.press(key);
      await pause(320);
    }
  }

  async type(text) {
    await this.show('keys', `输入「${text}」`);
    await this.page.keyboard.type(text, { delay: 55 });
    await this.settle();
    await pause(250);
  }
}

const out = resolve(options.out);
mkdirSync(out, { recursive: true });
const folder = await buildPage();
const server = await serve(folder);
const { type, launch } = browsers.chrome;
const browser = await type.launch(launch);
const context = await browser.newContext({
  viewport: size,
  locale: 'en-US',
  recordVideo: { dir: out, size },
});
context.setDefaultTimeout(20_000);
await context.addInitScript(drawOverlay);
const page = await context.newPage();
const t = new FilmedPage({ page, browser: browsers.chrome, base: server.url });
let problem = '';
await test.run(t).catch((error) => {
  problem = String(error);
});
await pause(2500);
const pointerEvents = await page.evaluate(() => window.pointerEvents);
const film = await page.video().path();
await context.close();
await browser.close();
server.close();
rmSync(folder, { recursive: true, force: true });
renameSync(film, join(out, `${sceneId}-${testId}.webm`));
const result = { test: options.test, problem, pointerEvents };
writeFileSync(join(out, 'recording.json'), JSON.stringify(result, null, 2));
process.stdout.write(`${JSON.stringify(result)}\n`);
process.exit(problem ? 1 : 0);
