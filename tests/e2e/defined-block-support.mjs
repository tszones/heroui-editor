/** The page of `defined-block.mjs` and what its checks have in common. */
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import * as playwright from 'playwright';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
export const engine = process.env.BROWSER ?? 'chromium';
const fixture = fileURLToPath(
  new URL('./defined-block-fixture.html', import.meta.url)
);
export const browser = await playwright[engine].launch();
const context = await browser.newContext({
  viewport: { width: 1000, height: 1100 },
  ...(engine === 'chromium' && {
    permissions: ['clipboard-read', 'clipboard-write'],
  }),
});
export const page = await context.newPage();
page.setDefaultTimeout(15_000);
export const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (entry) => {
  if (entry.type() === 'error') errors.push(entry.text());
});

export const editor = page
  .locator('[contenteditable="true"][role="textbox"]')
  .first();
export const read = () =>
  page.evaluate(() => window.editor.getEditorState().toJSON().root.children);
export const types = async () => (await read()).map(({ type }) => type);
export const block = (type) => editor.locator(`[data-block="${type}"]`);
export const until = async (check, message) => {
  for (let tries = 0; tries < 60; tries++) {
    if (await check()) return;
    await page.waitForTimeout(50);
  }
  assert.fail(`${message}: ${JSON.stringify(await read())}`);
};
export const has = async (type) => (await types()).includes(type);

export async function open(query = '') {
  await page.goto(`${base}/@fs${fixture}${query}`);
  await editor.waitFor({ timeout: 40_000 });
  await editor.click();
}

export async function insert(name, type) {
  await page.keyboard.type(`/${name}`);
  await page.getByRole('option').first().waitFor();
  await page.keyboard.press('Enter');
  await until(() => has(type), `${type} was not inserted`);
}

/** Runs every check, also after one that failed, and closes the browser. */
export async function run(checks) {
  let failed = 0;
  try {
    for (const [name, check] of Object.entries(checks)) {
      errors.length = 0;
      try {
        await check();
        assert.deepEqual(errors, []);
        process.stdout.write(`ok ${name}\n`);
      } catch (error) {
        failed++;
        process.stdout.write(
          `FAILED ${name}: ${error.message.slice(0, 900)}\n`
        );
        if (process.env.SHOTS)
          await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
      }
    }
  } finally {
    await browser.close();
  }
  process.exitCode = failed ? 1 : 0;
}
