/**
 * Takes the texts of the paid editor's manual out of the archive buyers
 * download, so the site shows the same words:
 *
 *   bun run pro-manual heroui-editor-pro-1.0.0.zip
 *   bun run pro-manual heroui-editor-pro-1.0.0.zip --check   changes nothing
 *
 * Only the two READMEs, the tested versions and the size of each folder are kept.
 * The paid source never enters this repository.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { locales } from '../site/i18n/config.ts';
import type { ManualRelease } from '../site/lib/pro-files.ts';
import {
  type ManualText,
  manualFile,
  manualFolder,
} from '../site/lib/pro-manual.ts';

const sha256 = (data: string | Uint8Array) =>
  createHash('sha256').update(data).digest('hex');

const handWritten = new Set(['.ts', '.tsx', '.mjs', '.css']);

function codeIn(folder: string, deep: boolean) {
  const files = readdirSync(folder, { recursive: deep, encoding: 'utf8' })
    .filter((name) => handWritten.has(extname(name)))
    .map((name) => readFileSync(join(folder, name), 'utf8'));
  const lines = files.reduce((sum, text) => sum + text.split('\n').length, 0);
  // Every file ends with a line break, which starts no line of its own.
  return { files: files.length, lines: lines - files.length };
}

function codeOf(archive: string): ManualRelease['code'] {
  const folders = readdirSync(join(archive, 'src'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => `src/${name}`);
  const bySize = folders
    .map((name) => [name, codeIn(join(archive, name), true)] as const)
    .sort(([, a], [, b]) => b.lines - a.lines);
  return Object.fromEntries([
    ['src', codeIn(join(archive, 'src'), false)],
    ...bySize,
    ['demo', codeIn(join(archive, 'demo'), true)],
    ['tests', codeIn(join(archive, 'tests'), true)],
  ]);
}

/** File name to content, as they belong in `site/pro-manual`. */
async function readArchive(path: string): Promise<Map<string, string>> {
  const folder = mkdtempSync(join(tmpdir(), 'pro-manual-'));
  try {
    await promisify(execFile)('unzip', ['-q', resolve(path), '-d', folder]);
    const [name] = readdirSync(folder);
    const archive = join(folder, name);
    const { version } = JSON.parse(
      readFileSync(join(archive, 'package.json'), 'utf8')
    );
    const files = new Map<string, string>();
    const places: Record<ManualText, string> = {
      README: archive,
      COMPATIBILITY: archive,
      // The app that `create` makes has a README of its own.
      APP: join(archive, 'starter'),
    };
    for (const [text, place] of Object.entries(places))
      for (const locale of locales) {
        const name = text === 'APP' ? 'README' : (text as ManualText);
        files.set(
          manualFile(text as ManualText, locale),
          readFileSync(join(place, manualFile(name, locale)), 'utf8')
        );
      }
    const release: ManualRelease = {
      version,
      archive: sha256(readFileSync(path)),
      texts: Object.fromEntries(
        [...files].map(([file, text]) => [file, sha256(text)])
      ),
      code: codeOf(archive),
    };
    files.set('release.json', JSON.stringify(release, null, 2) + '\n');
    return files;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { check: { type: 'boolean', default: false } },
});
if (positionals.length !== 1)
  throw new Error('usage: bun run pro-manual <archive.zip> [--check]');

const changed: string[] = [];
for (const [file, text] of await readArchive(positionals[0])) {
  const path = join(manualFolder, file);
  if (existsSync(path) && readFileSync(path, 'utf8') === text) continue;
  changed.push(file);
  if (!values.check) writeFileSync(path, text);
}
if (values.check && changed.length > 0)
  throw new Error(
    `The site shows other words than this archive: ${changed.join(', ')}. Run it again without --check.`
  );
console.log(changed.length > 0 ? `Updated ${changed.join(', ')}` : 'Same');
