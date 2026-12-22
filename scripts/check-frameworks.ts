/**
 * Follow the installation page in a new project from each official starter,
 * then type in the production build.
 *
 *   bun scripts/check-frameworks.ts                     every starter, npm, latest release
 *   bun scripts/check-frameworks.ts next vite:pnpm      only these starters and managers
 *   bun scripts/check-frameworks.ts --package core.tgz  a local archive from pack:core
 *   bun scripts/check-frameworks.ts vite-min            the oldest HeroUI and React we accept
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { type Browser, chromium } from 'playwright';
import { useEditor } from './editor-walkthrough.ts';
import { type Manager, managers, starters } from './framework-starters.ts';
import { type FrameworkGuide, installGuide } from './install-guide.ts';
import {
  freePort,
  run,
  start,
  stop,
  stopAll,
  waitFor,
} from './project-process.ts';

type Setup = {
  oldest: Record<string, string>;
  app: string;
  guide: FrameworkGuide;
  manager: Manager;
  spec: string;
};
async function followGuide({ app, guide, manager, oldest, spec }: Setup) {
  const { bin, add } = managers[manager];
  if (guide.commands.length) await run(app, `${bin} install`);
  for (const command of guide.commands) await run(app, `${command} --yes`);
  const packages = [...new Set([...guide.packages, ...Object.keys(oldest)])]
    .map((name) => {
      if (name === 'heroui-editor') return spec;
      return name in oldest ? `${name}@${oldest[name]}` : name;
    })
    .join(' ');
  await run(app, `${bin} ${add} ${packages}`);
  for (const { path, code } of guide.files) {
    mkdirSync(dirname(join(app, path)), { recursive: true });
    writeFileSync(join(app, path), code);
  }
}

async function check(browser: Browser, target: string, spec: string) {
  const [name, manager = 'npm'] = target.split(':') as [string, Manager];
  const starter = starters[name];
  const guide = installGuide().find(({ id }) => id === starter?.guide);
  if (!starter || !guide || !managers[manager])
    throw new Error('Unknown target ' + target);
  const work = mkdtempSync(join(tmpdir(), 'editor-framework-'));
  const app = join(work, 'app');
  const began = performance.now();
  try {
    await run(work, starter.create);
    const created = performance.now();
    await followGuide({
      app,
      guide,
      manager,
      spec,
      oldest: starter.oldest ?? {},
    });
    const installed = performance.now();
    await run(app, `${managers[manager].bin} run build`);
    const built = performance.now();
    const port = await freePort();
    const server = start(
      app,
      `${managers[manager].exec} ${starter.serve(port)}`,
      { PORT: String(port) }
    );
    try {
      const url = `http://localhost:${port}/`;
      const status = await waitFor(url, server.output);
      const problems = [
        ...(status === 200 ? [] : [`HTTP ${status}\n${server.output()}`]),
        ...(await useEditor(browser, url, false)),
        ...(await useEditor(browser, url, true)),
      ];
      const seconds = (from: number, to: number) =>
        `${Math.round((to - from) / 1000)}s`;
      return {
        target,
        steps: guide.commands.length + 1 + guide.files.length,
        create: seconds(began, created),
        install: seconds(created, installed),
        build: seconds(installed, built),
        problems,
      };
    } finally {
      await stop(server.child);
    }
  } finally {
    rmSync(work, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 500,
    });
  }
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { package: { type: 'string', default: 'heroui-editor@latest' } },
});
const spec = values.package.endsWith('.tgz')
  ? 'file:' + resolve(values.package).replaceAll('\\', '/')
  : values.package;
const targets = positionals.length ? positionals : Object.keys(starters);
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, async () => {
    await stopAll();
    process.exit(1);
  });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  args: ['--no-sandbox'],
});
let failed = 0;
// Two at a time: each project holds a few hundred megabytes of node_modules.
const queue = [...targets];
await Promise.all(
  [0, 1].map(async () => {
    for (let target = queue.shift(); target; target = queue.shift()) {
      const result = await check(browser, target, spec).catch(
        (error: Error) => ({ target, problems: [error.message] })
      );
      if (result.problems.length) failed++;
      process.stdout.write(JSON.stringify(result) + '\n');
    }
  })
);
await browser.close();
process.exit(failed ? 1 : 0);
