import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { buildPage, serve } from '../browsers/page-server.mjs';
import { EditorPhone } from './editor-phone.mjs';
import { scenes } from './scenes/index.mjs';

const { values: options } = parseArgs({
  options: {
    scene: { type: 'string', default: '' },
    serial: { type: 'string' },
    out: { type: 'string', default: 'android-report' },
    /** A page that is already running, for example a dev server. */
    base: { type: 'string' },
    record: { type: 'boolean', default: false },
  },
});
const out = resolve(options.out);
mkdirSync(out, { recursive: true });
const say = (line) => process.stdout.write(`${line}\n`);
const server = options.base ? null : await serve(await buildPage());
const base = options.base ?? server.url;

const t = await EditorPhone.start({ serial: options.serial, base });
const { port } = new URL(base);
await t.phone.adb('reverse', `tcp:${port}`, `tcp:${port}`);
const wanted = options.scene.split(',');
const results = [];
const device = await t.phone.describe();
/** After every test: a phone can go away in the middle. */
const save = () =>
  writeFileSync(
    join(out, 'results.json'),
    JSON.stringify({ device, results }, null, 2)
  );
let spoken = '';
for (const scene of scenes)
  for (const test of scene.tests) {
    const name = `${scene.id}/${test.id}`;
    if (!wanted.some((part) => name.includes(part))) continue;
    const { keyboard = 'english' } = scene;
    if (spoken !== keyboard && !(await t.speak(keyboard))) {
      results.push({
        name,
        title: test.title,
        reason: `no ${keyboard} keyboard`,
      });
      save();
      say(`FAIL ${name} the phone has no ${keyboard} keyboard`);
      continue;
    }
    spoken = keyboard;
    const started = Date.now();
    const file = join(out, name.replace('/', '-'));
    const stop = options.record ? t.phone.record() : null;
    t.phone.logs = [];
    let reason = '';
    try {
      await test.run(t);
      if (t.phone.logs.length) reason = `page error: ${t.phone.logs[0]}`;
    } catch (error) {
      reason = String(error.message).split('\n').slice(0, 3).join(' ');
    }
    if (reason) await t.phone.shot(`${file}.png`);
    await stop?.(`${file}.mp4`);
    results.push({ name, title: test.title, reason });
    save();
    const time = ((Date.now() - started) / 1000).toFixed(1);
    say(`${reason ? 'FAIL' : 'ok  '} ${name} ${time}s ${reason}`);
  }
const failed = results.filter(({ reason }) => reason).length;
say(`${device}: ${results.length - failed} passed, ${failed} failed`);
t.phone.close();
server?.close();
process.exit(failed ? 1 : 0);
