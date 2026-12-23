import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import manifest from '../package.json';

export const notices = 'THIRD_PARTY_NOTICES.md';
const read = (file: string) =>
  readFileSync(new URL('../' + file, import.meta.url), 'utf8');

/** The page on npm. pnpm needs the version, see tests/pnpm-commands.test.tsx. */
export const coreReadme = () =>
  read('scripts/core-readme.md').replaceAll('{version}', manifest.version);

/** Where the emoji names come from, with the whole license. */
export function coreNotices() {
  const source = read('scripts/core-notices.md').trimEnd();
  const license = read('site/public/licenses/Unicode-3.0.txt').trimEnd();
  return `${source}\n\n\`\`\`text\n${license}\n\`\`\`\n`;
}

export function writeCoreTexts(dir: string) {
  writeFileSync(join(dir, 'README.md'), coreReadme());
  writeFileSync(join(dir, notices), coreNotices());
}
