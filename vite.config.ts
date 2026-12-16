import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import mdx from '@mdx-js/rollup';
import rehypeShiki from '@shikijs/rehype';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import { defineConfig } from 'vite';

import { agentAssets } from './site/lib/agent-assets.ts';
import { exampleSource } from './site/lib/example-source.ts';
import { searchPlugin } from './site/lib/search-plugin.ts';

function packageRoot(): string {
  return fileURLToPath(new URL('.', import.meta.url));
}

/** Real `node_modules` root behind the workspace symlinks, or the local one. */
function sharedNodeModulesRoot(): string {
  try {
    const resolved = realpathSync(
      join(packageRoot(), 'node_modules/@fontsource-variable/inter')
    );
    const marker = resolved.indexOf('/node_modules/');
    if (marker !== -1) return `${resolved.slice(0, marker)}/node_modules`;
    return resolved;
  } catch {
    return join(packageRoot(), 'node_modules');
  }
}

/**
 * The site lives in `site/` and imports the package by name, so it doubles as a
 * consumer example. The alias is what makes that work without publishing.
 */
export default defineConfig({
  root: 'site',
  plugins: [
    agentAssets(),
    exampleSource(),
    searchPlugin(),
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [remarkGfm],
        rehypePlugins: [
          rehypeSlug,
          [
            rehypeShiki,
            {
              themes: { light: 'github-light', dark: 'github-dark-default' },
              defaultColor: false,
            },
          ],
        ],
      }),
    },
    react(),
    tailwindcss(),
  ],
  server: {
    // In this workspace node_modules can be a symlink into a shared Bun store
    // outside the checkout, and Vite answers 403 for font files served from
    // there. Allow the real store root as well as the package itself.
    fs: {
      allow: [packageRoot(), sharedNodeModulesRoot()],
    },
  },
  resolve: {
    alias: [
      {
        find: /^heroui-editor$/,
        replacement: join(packageRoot(), 'src/index.ts'),
      },
      {
        find: /^heroui-editor\/(runtime|table)$/,
        replacement: join(packageRoot(), 'src/$1.ts'),
      },
    ],
  },
  esbuild: {
    // Keep copyright and modification notices in the distributed JS and CSS.
    legalComments: 'inline',
  },
  build: {
    license: { fileName: 'licenses/dependencies.md' },
    outDir: '../dist',
    emptyOutDir: true,
  },
});
