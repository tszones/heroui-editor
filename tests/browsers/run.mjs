import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { browsers } from './browsers.mjs';
import { buildPage, serve } from './page-server.mjs';
import { writeReport } from './report.mjs';
import { runTest } from './run-test.mjs';
import { scenes } from './scenes/index.mjs';

const { values: options } = parseArgs({
  options: {
    browser: { type: 'string' },
    scene: { type: 'string' },
    out: { type: 'string', default: process.env.LAB_OUT ?? 'browser-report' },
    page: { type: 'string' },
    jobs: { type: 'string', default: '4' },
    repeat: { type: 'string', default: '1' },
    // `2/3` runs the second third, for three machines side by side.
    part: { type: 'string', default: '1/1' },
  },
});
const out = resolve(options.out);
const [part, parts] = options.part.split('/').map(Number);
const wanted = (options.scene ?? '').split(',');
const say = (line) => process.stdout.write(`${line}\n`);

function selected(name) {
  if (options.browser) return options.browser.split(',').includes(name);
  const { platforms } = browsers[name];
  return !platforms || platforms.includes(process.platform);
}

/** Speed depends on the machine, so it is only measured when asked for. */
const isWanted = (scene, test) =>
  wanted.some(
    (part) =>
      `${scene.id}/${test.id}`.includes(part) &&
      (!scene.onRequest || part.startsWith(scene.id))
  );

function testsFor(browser) {
  const rounds = Array.from(
    { length: Number(options.repeat) },
    (_, i) => i + 1
  );
  const all = rounds.flatMap((round) =>
    scenes.flatMap((scene) =>
      scene.tests
        .filter((test) => !test.only || test.only(browser))
        .filter((test) => isWanted(scene, test))
        .map((test) => ({ scene, test, round }))
    )
  );
  return all.filter((_, index) => index % parts === part - 1);
}

const marks = { pass: 'ok  ', fail: 'FAIL', untestable: 'n/a ' };

async function runBrowser(name, base) {
  const started = Date.now();
  const browser = browsers[name];
  const instance = await browser.type.launch(browser.launch);
  const results = [];
  const run = async (job) => {
    const start = () => runTest({ instance, name, browser, base, out, ...job });
    let result = await start();
    if (result.again) result = await start();
    results.push(result);
    if (result.status === 'fail' || options.scene)
      say(
        `${marks[result.status]} ${name}/${result.scene}/${result.test} ${result.reason ?? ''}`
      );
    for (const note of result.notes ?? []) say(`       ${note}`);
  };
  const all = testsFor(browser);
  // The clipboard, a held mouse button and the input method belong to the
  // whole browser, so tests that use them cannot share it.
  const alone = all.filter(({ scene, test }) => scene.alone || test.alone);
  const together = all.filter((job) => !alone.includes(job));
  const work = async () => {
    for (let job = together.shift(); job; job = together.shift())
      await run(job);
  };
  const jobs = browser.jobs ?? Number(options.jobs);
  await Promise.all(Array.from({ length: jobs }, work));
  for (const job of alone) await run(job);
  const version = instance.version();
  await instance.close();
  const count = (status) => results.filter((r) => r.status === status).length;
  say(
    `${name} ${version}: ${count('pass')} passed, ${count('fail')} failed, ${count('untestable')} not testable, ${Math.round((Date.now() - started) / 1000)}s`
  );
  return { name, title: browser.title, version, results };
}

mkdirSync(out, { recursive: true });
const page = options.page ? resolve(options.page) : await buildPage();
const server = await serve(page);
const runs = [];
for (const name of Object.keys(browsers).filter(selected))
  runs.push(await runBrowser(name, server.url));
server.close();
if (!options.page) rmSync(page, { recursive: true, force: true });
const report = { platform: process.platform, runs };
writeFileSync(join(out, 'results.json'), JSON.stringify(report, null, 2));
writeReport(join(out, 'report.md'), [report]);
const failed = runs.some((run) => run.results.some((r) => r.status === 'fail'));
process.exit(failed ? 1 : 0);
