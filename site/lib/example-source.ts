import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import type { Plugin } from 'vite';
import type { Locale } from '../i18n/config.ts';
import { localizedExample } from './example-text.ts';
import { controlledExampleVariants } from './example-variants.ts';
import { highlightCode } from './highlight.ts';

import { publicExamplePath } from './public-examples.ts';
import { licensedSource, registrySourcePath } from './registry.ts';

const chinese = '?locale=zh-CN';

/** The example a page in this language shows and runs. */
async function readExample(file: string, locale: Locale) {
  const source = await readFile(publicExamplePath(file), 'utf8');
  return localizedExample(basename(file, '.tsx'), source, locale);
}

/** An example as it runs on a Chinese page. */
export function localizedExampleModules(): Plugin {
  return {
    name: 'editor-localized-example',
    enforce: 'pre',
    async load(id) {
      if (!id.endsWith('.tsx' + chinese)) return;
      const file = id.slice(0, -chinese.length);
      this.addWatchFile(file);
      return { code: await readExample(file, 'zh-CN'), map: null };
    },
  };
}

/**
 * One string instead of an object with thousands of parts. The bundler would
 * keep a syntax tree of all of them in memory, for every language.
 */
function jsonModule(value: unknown) {
  return `export default JSON.parse(${JSON.stringify(JSON.stringify(value))});`;
}

/** Build highlighted source and the finite boolean variants; ship no highlighter. */
export function exampleSource(): Plugin {
  return {
    name: 'editor-example-source',
    enforce: 'pre',
    async load(id) {
      const registry = id.endsWith('?registry-source');
      const [path = '', locale] = id.split('?example-source=');
      if (!registry && !locale) return;
      const file = registry
        ? registrySourcePath(id.slice(0, -'?registry-source'.length))
        : path;
      this.addWatchFile(file);
      const code = registry
        ? licensedSource(await readFile(file, 'utf8'))
        : (await readExample(file, locale as Locale)).trimEnd();
      const controlled = controlledExampleVariants(code);
      const initial = await highlightCode(code, 'tsx');
      if (!controlled) return jsonModule(initial);
      const variants = Object.fromEntries(
        await Promise.all(
          Object.entries(controlled.variants).map(async ([key, source]) => [
            key,
            await highlightCode(source, 'tsx'),
          ])
        )
      );
      return jsonModule({
        ...initial,
        controls: controlled.controls,
        variants,
      });
    },
  };
}
