import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runBun } from './run-bun.ts';

/** The installed command finds nothing here, and repairs what this breaks. */
export async function checkDoctor(host: string, stylesheet: string) {
  const doctor = async (...words: string[]) =>
    JSON.parse(
      await runBun(host, 'x', 'heroui-editor', 'doctor', '--json', ...words)
    );
  const healthy = await doctor();
  assert.equal(healthy.ok, true, JSON.stringify(healthy, null, 2));
  const file = join(host, stylesheet);
  const css = readFileSync(file, 'utf8');
  const broken = css.replace(/@import ["']heroui-editor\/styles\.css["'];/, '');
  assert.notEqual(broken, css);
  writeFileSync(file, broken);
  const fixed = await doctor('--fix');
  assert.equal(fixed.ok, true, JSON.stringify(fixed, null, 2));
  assert.equal(fixed.changed.length, 1);
  await doctor('--undo');
  assert.equal(readFileSync(file, 'utf8'), broken);
  writeFileSync(file, css);
}
