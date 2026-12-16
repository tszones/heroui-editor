import { readFile } from 'node:fs/promises';
import { codeToTokens } from 'shiki';
import type { Plugin } from 'vite';
import type { ExampleCode } from './example-types.ts';
import { controlledExampleVariants } from './example-variants.ts';

import { publicExamplePath } from './public-examples.ts';
import { licensedSource, registrySourcePath } from './registry.ts';

/** Build highlighted source and the finite boolean variants; ship no highlighter. */
export function exampleSource(): Plugin {
  return {
    name: 'editor-example-source',
    enforce: 'pre',
    async load(id) {
      const registry = id.endsWith('?registry-source');
      if (!registry && !id.endsWith('?example-source')) return;
      const file = registry
        ? registrySourcePath(id.slice(0, -'?registry-source'.length))
        : publicExamplePath(id.slice(0, -'?example-source'.length));
      this.addWatchFile(file);
      const raw = await readFile(file, 'utf8');
      const code = registry ? licensedSource(raw) : raw.trimEnd();
      const controlled = controlledExampleVariants(code);
      const initial = await highlightExample(code);
      if (!controlled) return `export default ${JSON.stringify(initial)};`;
      const variants = Object.fromEntries(
        await Promise.all(
          Object.entries(controlled.variants).map(async ([key, source]) => [
            key,
            await highlightExample(source),
          ])
        )
      );
      return `export default ${JSON.stringify({ ...initial, controls: controlled.controls, variants })};`;
    },
  };
}

async function highlightExample(code: string): Promise<ExampleCode> {
  const { tokens } = await codeToTokens(code, {
    lang: 'tsx',
    themes: { light: 'github-light', dark: 'github-dark-default' },
    defaultColor: false,
  });
  const lines = tokens.map((line, index) => ({
    number: index + 1,
    tokens: line.map((token) => ({
      offset: token.offset,
      content: token.content,
      light: token.htmlStyle?.['--shiki-light'],
      dark: token.htmlStyle?.['--shiki-dark'],
    })),
  }));
  return { code, lines };
}
