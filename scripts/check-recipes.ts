/**
 * Build the project from the recipe pages with a packed or published package,
 * then use the pages that need no database, storage or model.
 *
 *   bun scripts/check-recipes.ts                     npm, latest release
 *   bun scripts/check-recipes.ts --package core.tgz  a local archive from pack:core
 */
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium, type Page } from 'playwright';
import { recipePages, recipesFolder } from '../site/lib/recipe-files.ts';
import {
  freePort,
  run,
  start,
  stop,
  stopAll,
  waitFor,
} from './project-process.ts';

const { values } = parseArgs({
  options: { package: { type: 'string', default: 'latest' } },
});
const version = values.package.endsWith('.tgz')
  ? 'file:' + resolve(values.package).replaceAll('\\', '/')
  : values.package.replace('heroui-editor@', '');

function copyProject(app: string) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const skipped = /[\\/](?:node_modules|\.next|\.env\.local)(?:[\\/]|$)/;
  const source = join(root, recipesFolder);
  cpSync(source, app, {
    recursive: true,
    filter: (path) => !skipped.test(path.slice(source.length)),
  });
  const manifest = join(app, 'package.json');
  const project = JSON.parse(readFileSync(manifest, 'utf8'));
  project.dependencies['heroui-editor'] = version;
  writeFileSync(manifest, JSON.stringify(project, null, 2));
}

/** A failing build prints the file, so say which page shows it. */
function namePages(message: string): string {
  const shown = [...recipePages()].filter(([path]) => message.includes(path));
  return [
    message,
    ...shown.map(([path, pages]) => `${path} is shown on ${pages.join(', ')}`),
  ].join('\n');
}

async function sendForm(page: Page) {
  const send = page.getByRole('button', { name: 'Send' });
  await send.click();
  await page.getByText('Enter a subject.').waitFor();
  await page.getByLabel('Subject').fill('Hello');
  await page.locator('[contenteditable=true]').click();
  await page.keyboard.type('From the recipe');
  await send.click();
  await page.locator('article').getByText('From the recipe').waitFor();
}

async function typeText(page: Page) {
  const surface = page.locator('[contenteditable=true]');
  await surface.click();
  await page.keyboard.type('Hello');
  await surface.getByText('Hello').waitFor();
}

const visits = { '/contact': sendForm, '/images': typeText, '/ai': typeText };

async function usePages(url: string) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    channel: process.env.CHROME_PATH ? undefined : 'chrome',
    args: ['--no-sandbox'],
  });
  try {
    for (const [path, use] of Object.entries(visits)) {
      const page = await browser.newPage();
      const errors: string[] = [];
      page.on('pageerror', ({ message }) => errors.push(message));
      await page.goto(url + path);
      await use(page);
      if (errors.length) throw new Error(`${path}\n${errors.join('\n')}`);
      console.log(`ok ${path}`);
    }
  } finally {
    await browser.close();
  }
}

for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, async () => {
    await stopAll();
    process.exit(1);
  });

const work = mkdtempSync(join(tmpdir(), 'editor-recipes-'));
const app = join(work, 'app');
try {
  copyProject(app);
  await run(app, 'bun install');
  await run(app, 'bun run build');
  console.log('ok build');
  const port = await freePort();
  const server = start(app, `bunx next start -p ${port}`);
  await waitFor(`http://localhost:${port}/`, server.output);
  await usePages(`http://localhost:${port}`);
  await stop(server.child);
} catch (error) {
  console.error(namePages(String(error)));
  process.exitCode = 1;
} finally {
  await stopAll();
  rmSync(work, { recursive: true, force: true, maxRetries: 10 });
}
