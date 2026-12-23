import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import * as docx from '../src/docx.ts';
import * as extend from '../src/extend.ts';
import * as main from '../src/index.ts';
import * as word from '../src/word.ts';

const entries: Record<string, object> = {
  'heroui-editor': main,
  'heroui-editor/extend': extend,
  'heroui-editor/docx': docx,
  'heroui-editor/word': word,
};
const guides = [
  'your-own-block',
  'your-own-commands',
  'extensions',
  'open-word-files',
  'status-and-dates',
  'long-articles',
].flatMap((name) => [`${name}.mdx`, `zh-CN/${name}.mdx`]);

/** Every value a guide imports from the package, or names as `<Component />`. */
function importsOf(guide: string) {
  const text = readFileSync(
    new URL(`../site/docs/${guide}`, import.meta.url),
    'utf8'
  );
  const inText = [...text.matchAll(/`<([A-Z]\w*)[^`]*>`/g)].map(([, name]) => ({
    name,
    entry: 'heroui-editor',
  }));
  const imported = [
    ...text.matchAll(/import \{([^}]+)\} from ['"](heroui-editor[^'"]*)['"]/g),
  ].flatMap(([, names, entry]) =>
    names
      .split(',')
      .map((name) => name.trim().split(' as ')[0])
      .filter((name) => name && !name.startsWith('type '))
      .map((name) => ({ name, entry }))
  );
  return [...imported, ...inText];
}

describe('the guides about extensions', () => {
  test.each(guides)('%s imports only names that exist', (guide) => {
    const used = importsOf(guide);
    expect(used.length).toBeGreaterThan(0);
    const missing = used.filter(
      ({ name, entry }) => entries[entry] && !(name in entries[entry])
    );
    expect(missing).toEqual([]);
  });
});
