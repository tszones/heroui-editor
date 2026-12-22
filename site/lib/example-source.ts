import { readFile } from 'node:fs/promises';
import type { Plugin } from 'vite';
import { controlledExampleVariants } from './example-variants.ts';
import { highlightCode } from './highlight.ts';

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
      const initial = await highlightCode(code, 'tsx');
      if (!controlled) return `export default ${JSON.stringify(initial)};`;
      const variants = Object.fromEntries(
        await Promise.all(
          Object.entries(controlled.variants).map(async ([key, source]) => [
            key,
            await highlightCode(source, 'tsx'),
          ])
        )
      );
      return `export default ${JSON.stringify({ ...initial, controls: controlled.controls, variants })};`;
    },
  };
}
