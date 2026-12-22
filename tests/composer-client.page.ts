import { afterAll, beforeAll } from 'bun:test';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Browser, chromium, type Page } from 'playwright';

let browser: Browser;
let origin: string;
let server: ReturnType<typeof Bun.serve>;

export function serveComposer(fixture = 'composer-client.fixture.tsx') {
  beforeAll(async () => {
    const dir = await mkdtemp(join(tmpdir(), 'composer-'));
    const built = await Bun.build({
      entrypoints: [join(import.meta.dir, fixture)],
      outdir: dir,
      target: 'browser',
      splitting: true,
      naming: { entry: 'fixture.[ext]' },
    });
    if (!built.success)
      throw new Error(built.logs.map((log) => log.message).join('\n'));
    await Bun.write(
      join(dir, 'index.html'),
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><div id="root"></div><script type="module" src="/fixture.js"></script>'
    );
    server = Bun.serve({
      port: 0,
      hostname: '127.0.0.1',
      async fetch(request) {
        const { pathname } = new URL(request.url);
        const file = Bun.file(
          join(dir, pathname === '/' ? 'index.html' : pathname)
        );
        return (await file.exists())
          ? new Response(file)
          : new Response('missing', { status: 404 });
      },
    });
    origin = `http://127.0.0.1:${server.port}`;
    browser = await chromium.launch();
  }, 30_000);

  afterAll(async () => {
    await browser?.close();
    server?.stop(true);
  });
}

/** The page of the fixture. Call `serveComposer` first. */
export async function openPage(
  options: Parameters<Browser['newContext']>[0] = {},
  script = ''
) {
  const context = await browser.newContext(options);
  await context.addInitScript(script);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(8000);
  await page.goto(origin);
  return { context, page, errors };
}

/** The same with the caret in the message. */
export async function open(...args: Parameters<typeof openPage>) {
  const opened = await openPage(...args);
  const text = opened.page.getByRole('textbox', { name: 'Message' });
  await text.click();
  await opened.page.waitForTimeout(300);
  return { ...opened, text };
}

export const read = <T>(page: Page, get: string) =>
  page.evaluate(`JSON.parse(JSON.stringify(${get} ?? null))`) as Promise<T>;
export const sent = (page: Page) =>
  read<
    { text: string; markdown: string; mentions: string[]; files: string[] }[]
  >(page, 'fixture.sent');
export const state = async (page: Page) =>
  JSON.parse(await page.locator('[data-state]').innerText());
export const set = (page: Page, options: object) =>
  page.evaluate(`fixture.set(${JSON.stringify(options)})`);
