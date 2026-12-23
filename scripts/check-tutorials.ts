/**
 * Builds the project of each tutorial with a packed or published package and
 * does in a browser what its page promises.
 *
 *   bun scripts/check-tutorials.ts                     npm, latest release
 *   bun scripts/check-tutorials.ts --package core.tgz  a local archive from pack:core
 *   bun scripts/check-tutorials.ts --only blog
 *   bun scripts/check-tutorials.ts --pictures out    also takes the pictures of the pages
 *
 * The blog needs Postgres: DATABASE_URL, or a temporary one from npm.
 */
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { type Browser, chromium } from 'playwright';
import { locales } from '../site/i18n/config.ts';
import {
  type TutorialProject,
  tutorialProjects,
  tutorialsFolder,
} from '../site/lib/recipe-files.ts';
import {
  freePort,
  run,
  start,
  stop,
  stopAll,
  waitFor,
} from './project-process.ts';
import { pictures } from './tutorial-pictures.ts';
import { walkBlog, walkReview, walkWord } from './tutorial-walks.ts';

const { values } = parseArgs({
  options: {
    package: { type: 'string', default: 'latest' },
    only: { type: 'string' },
    pictures: { type: 'string' },
  },
});
const version = values.package.endsWith('.tgz')
  ? 'file:' + resolve(values.package).replaceAll('\\', '/')
  : values.package.replace('heroui-editor@', '');
const work = mkdtempSync(join(tmpdir(), 'editor-tutorials-'));

function copyProject(name: TutorialProject) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const source = join(root, tutorialsFolder, name);
  const app = join(work, name);
  const skipped =
    /[\\/](?:node_modules|\.next|dist|data|\.env\.local)(?:[\\/]|$)/;
  cpSync(source, app, {
    recursive: true,
    filter: (path) => !skipped.test(path.slice(source.length)),
  });
  const manifest = join(app, 'package.json');
  const project = JSON.parse(readFileSync(manifest, 'utf8'));
  project.dependencies['heroui-editor'] = version;
  writeFileSync(manifest, JSON.stringify(project, null, 2));
  return app;
}

/** Postgres in JavaScript, so this needs neither Docker nor an administrator. */
async function startPostgres(): Promise<string> {
  const folder = join(work, 'postgres');
  const port = await freePort();
  mkdirSync(folder);
  writeFileSync(join(folder, 'package.json'), '{"private":true}');
  // It brings the matching version of PGlite itself.
  await run(folder, 'bun add @electric-sql/pglite-socket');
  const server = start(folder, `bunx pglite-server --port=${port} -m 20`);
  for (let attempt = 0; attempt < 240; attempt++) {
    if (server.output().includes('listening on'))
      return `postgres://postgres:postgres@localhost:${port}/postgres`;
    if (server.child.exitCode !== null) break;
    await sleep(250);
  }
  throw new Error(`Postgres did not start\n${server.output()}`);
}

type Walk = (url: string, browser: Browser) => Promise<string[]>;

async function check(name: TutorialProject, walk: Walk, browser: Browser) {
  const app = copyProject(name);
  const port = await freePort();
  const url = `http://localhost:${port}`;
  await run(app, 'bun install');
  if (name === 'blog') {
    const database = process.env.DATABASE_URL ?? (await startPostgres());
    writeFileSync(
      join(app, '.env.local'),
      `DATABASE_URL=${database}\nADMIN_PASSWORD=choose-your-own\nSITE_URL=${url}\n`
    );
    await run(app, 'node --env-file=.env.local scripts/create-tables.mjs');
  }
  await run(app, 'bun run build');
  console.log(`ok ${name} builds`);
  const command =
    name === 'word'
      ? `bunx vite preview --port ${port} --strictPort`
      : `bunx next start -p ${port}`;
  const server = start(app, command);
  await waitFor(`${url}/`, server.output);
  const errors = await walk(url, browser);
  if (errors.length > 0) throw new Error(errors.join('\n'));
  console.log(`ok ${name} works`);
  if (values.pictures)
    for (const locale of locales) {
      const path = join(resolve(values.pictures), `${name}-${locale}.png`);
      await pictures[name]({ url, app, browser, locale, path });
    }
  await stop(server.child);
}

for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, async () => {
    await stopAll();
    process.exit(1);
  });

const walks = { blog: walkBlog, review: walkReview, word: walkWord };
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  args: ['--no-sandbox'],
});
try {
  for (const name of tutorialProjects) {
    if (values.only && values.only !== name) continue;
    await check(name, walks[name], browser).catch((error) => {
      console.error(`FAILED ${name}\n${error}`);
      process.exitCode = 1;
    });
  }
} finally {
  await browser.close();
  await stopAll();
  rmSync(work, { recursive: true, force: true, maxRetries: 10 });
}
