import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { chineseExampleText } from '../site/i18n/example-text.zh-cn.ts';
import { exampleStrings, localizedExample } from '../site/lib/example-text.ts';
import { publicExampleIds } from '../site/lib/public-examples.ts';

const read = (id: string) =>
  readFileSync(new URL(`../site/examples/${id}.tsx`, import.meta.url), 'utf8');

/** Examples that pick their own words, or whose words must stay as they are. */
const exceptions = new Set([
  'code-block', // Code stays in English.
  'heading-links',
  'list-numbering',
  'own-blocks',
  'sheet-editor',
  'source-view',
  'variables',
]);

describe('examples on Chinese pages', () => {
  test('only examples that exist have Chinese text', () => {
    for (const id of Object.keys(chineseExampleText))
      expect(publicExampleIds).toContain(id);
  });

  for (const id of publicExampleIds) {
    test(`${id} has no English sentence left`, () => {
      const source = localizedExample(id, read(id), 'zh-CN');
      if (exceptions.has(id)) return;
      const english = exampleStrings(source)
        .map(({ text }) => text)
        // Typing `rel` brings up the release phrases, as the guides say.
        .filter(
          (text) =>
            !/^(?:release |use client|(?:```mermaid\n)?flowchart )/.test(text)
        )
        .filter((text) => /[a-z]{2,},? [a-z]{2,}/i.test(text));
      expect(english).toEqual([]);
    });
  }

  test('every example with Chinese text still compiles', () => {
    for (const id of Object.keys(chineseExampleText)) {
      const { diagnostics } = ts.transpileModule(
        localizedExample(id, read(id), 'zh-CN'),
        { fileName: `${id}.tsx`, reportDiagnostics: true }
      );
      expect({ id, problems: diagnostics?.length }).toEqual({
        id,
        problems: 0,
      });
    }
  });

  test('only the words change, not the code', () => {
    const source = read('seeded-editor');
    const chinese = localizedExample('seeded-editor', source, 'zh-CN');
    expect(chinese).toContain("$createTextNode('更新说明')");
    const code = (text: string) => text.replaceAll(/'[^']*'/g, "''");
    expect(code(chinese)).toBe(code(source));
    expect(localizedExample('seeded-editor', source, 'en')).toBe(source);
  });

  test('a changed English sentence is not left behind', () => {
    expect(() =>
      localizedExample('simple-editor', "const a = 'Something new';", 'zh-CN')
    ).toThrow('example-text.zh-cn.ts');
  });
});
