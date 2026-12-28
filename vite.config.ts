import { existsSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import mdx from '@mdx-js/rollup';
import rehypeShiki from '@shikijs/rehype';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import { type Plugin, defineConfig } from 'vite';

import { presentationCss } from './scripts/presentation-css.ts';
import { agentAssets } from './site/lib/agent-assets.ts';
import { apiPlugin } from './site/lib/api-plugin.ts';
import { changelogPlugin } from './site/lib/changelog-page.ts';
import {
  exampleSource,
  localizedExampleModules,
} from './site/lib/example-source.ts';
import { noTimeLimit } from './site/lib/highlight.ts';
import { i18nCheckPlugin } from './site/lib/i18n-check.ts';
import { landingCodePlugin } from './site/lib/landing-code-plugin.ts';
import { proManualPlugin } from './site/lib/pro-manual.ts';
import { codeFileName, recipeFiles } from './site/lib/recipe-files.ts';
import { rehypeCodeTokens } from './site/lib/rehype-code-tokens.ts';
import { rehypeExplicitHeadingIds } from './site/lib/rehype-heading-ids.ts';
import { searchPlugin } from './site/lib/search-plugin.ts';
import { themeHtmlPlugin } from './site/lib/theme-html-plugin.ts';
import { themeStripsPlugin } from './site/lib/theme-strips.ts';
import { HEROUI_CSS_BY_COMPONENT } from './site/lib/heroui-css-map.ts';

/**
 * Attach all HeroUI component sheets exclusively to the HeroUI presentation.
 * Website and editor modules only reference the presentation-neutral bridge.
 */
function heroUiComponentCssPlugin(): Plugin {
  return {
    name: 'heroui-component-css',
    enforce: 'post',
    transform(code, id) {
      if (!code.includes('@heroui/react')) return null;
      if (!id.endsWith('/site/ui/hero.ts')) return null;
      const names = new Set<string>();
      const pattern =
        /(?:import|export)\s+(?:type\s+)?\{([^}]+)\}\s*from\s*['"]@heroui\/react['"]/g;
      let match = pattern.exec(code);
      while (match) {
        for (const raw of match[1].split(',')) {
          const name = raw
            .trim()
            .replace(/^type\s+/, '')
            .split(/\s+as\s+/)[0]
            ?.trim();
          if (name) names.add(name);
        }
        match = pattern.exec(code);
      }
      const css = new Set<string>();
      for (const name of names) {
        for (const file of HEROUI_CSS_BY_COMPONENT[name] ?? []) css.add(file);
      }
      if (css.size === 0) return null;
      const from = dirname(id);
      const imports = [...css]
        .sort()
        .map((file) => {
          const path = relative(
            from,
            join(packageRoot(), 'site/heroui/components', `${file}.css`)
          ).replaceAll('\\', '/');
          return `import ${JSON.stringify(path.startsWith('.') ? path : `./${path}`)};`;
        })
        .join('\n');
      return { code: `${imports}\n${code}`, map: null };
    },
  };
}

/**
 * The editor's own stylesheet (base rules and Tailwind classes) loads with the
 * code that renders an editor. Modules that import `heroui-editor` at runtime
 * get the stylesheet import; pages that never render an editor do not.
 */
const EDITOR_RUNTIME_ENTRIES = new Set([
  'heroui-editor',
  'heroui-editor/runtime',
  'heroui-editor/table',
  'heroui-editor/migrate',
  'heroui-editor/docx',
  'heroui-editor/word',
  'heroui-editor/zip',
  'heroui-editor/blocks',
  'heroui-editor/extend',
  'heroui-editor/reader',
  'heroui-editor/reader/code',
  'heroui-editor/reader/math',
  'heroui-editor/reader/mermaid',
  'heroui-editor/reader/lightbox',
]);

function editorCssPlugin(): Plugin {
  const stylesheet = JSON.stringify(
    join(packageRoot(), 'site/editor-styles.css')
  );
  return {
    name: 'heroui-editor-css',
    enforce: 'post',
    transform(code, id) {
      if (!/\.(?:[cm]?[jt]sx?)$/.test(id)) return null;
      if (!inSiteSource(id)) return null;
      if (!code.includes('heroui-editor')) return null;
      const ast = this.parse(code);
      let usesEditor = false;
      for (const node of ast.body) {
        if (
          (node.type === 'ImportDeclaration' ||
            node.type === 'ExportNamedDeclaration' ||
            node.type === 'ExportAllDeclaration') &&
          node.source &&
          EDITOR_RUNTIME_ENTRIES.has(node.source.value as string)
        ) {
          usesEditor = true;
          break;
        }
      }
      if (!usesEditor) return null;
      return { code: `import ${stylesheet};\n${code}`, map: null };
    },
  };
}

function inSiteSource(id: string): boolean {
  if (!/\.(?:[cm]?[jt]sx?|mdx)$/.test(id)) return false;
  const root = packageRoot();
  return ['site', 'src', 'examples'].some((dir) =>
    id.startsWith(join(root, dir) + sep)
  );
}

function packageRoot(): string {
  return fileURLToPath(new URL('.', import.meta.url));
}

const PRO_THEMES = ['glass', 'brutalism', 'mouve'] as const;

/**
 * `@heroui-pro/react` is an optional, license-gated site enhancement. Its npm
 * shell installs without the CSS bundle unless a token fetched it, so require
 * the real stylesheet entries before treating Pro themes as available.
 */
function heroUIProAvailable(): boolean {
  try {
    const require = createRequire(join(packageRoot(), 'package.json'));
    const root = dirname(require.resolve('@heroui-pro/react/package.json'));
    return [
      'dist/css/index.css',
      ...PRO_THEMES.map((theme) => `dist/css/themes/${theme}/index.css`),
    ].every((relative) => existsSync(join(root, relative)));
  } catch {
    return false;
  }
}

function optionalProAliases() {
  if (heroUIProAvailable()) return [];
  const root = packageRoot();
  return [
    {
      find: /^@heroui-pro\/react\/themes\/(?:glass|brutalism|mouve)\?inline$/,
      replacement: join(root, 'site/lib/pro-themes-absent.ts'),
    },
  ];
}

/** Real `node_modules` root behind the workspace symlinks, or the local one. */
function sharedNodeModulesRoot(): string {
  try {
    const resolved = realpathSync(
      join(packageRoot(), 'node_modules/@fontsource-variable/inter')
    );
    const marker = resolved.indexOf(`${sep}node_modules${sep}`);
    if (marker !== -1) return join(resolved.slice(0, marker), 'node_modules');
    return resolved;
  } catch {
    return join(packageRoot(), 'node_modules');
  }
}

const prismGrammars =
  'clike javascript markup markdown c css objectivec sql powershell python rust swift typescript java cpp bash json jsx tsx yaml'.split(
    ' '
  );

/**
 * The site lives in `site/` and imports the package by name, so it doubles as a
 * consumer example. The alias is what makes that work without publishing.
 */
export default defineConfig({
  root: 'site',
  css: { postcss: { plugins: [presentationCss] } },
  // The recipe demos run server files in the browser.
  define: { 'process.env.SITE_URL': JSON.stringify('https://example.com') },
  plugins: [
    heroUiComponentCssPlugin(),
    {
      name: 'site-control-presentation',
      enforce: 'pre',
      resolveId(source, importer) {
        if (source !== '@heroui/react' || !importer || !inSiteSource(importer) || importer.includes('/site/ui/')) return null;
        return join(packageRoot(), 'site/ui/controls.tsx');
      },
    },
    editorCssPlugin(),
    i18nCheckPlugin(),
    agentAssets(),
    exampleSource(),
    localizedExampleModules(),
    landingCodePlugin(),
    searchPlugin(),
    themeHtmlPlugin(),
    themeStripsPlugin(packageRoot()),
    changelogPlugin(),
    recipeFiles(),
    apiPlugin(),
    proManualPlugin(),
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [remarkGfm],
        rehypePlugins: [
          rehypeSlug,
          rehypeExplicitHeadingIds,
          [
            rehypeShiki,
            {
              ...noTimeLimit,
              themes: {
                light: 'github-light-high-contrast',
                dark: 'github-dark-high-contrast',
              },
              defaultColor: false,
              parseMetaString: codeFileName,
            },
          ],
          rehypeCodeTokens,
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
    proxy: {
      // The trial is built from a private repository, so borrow the online one.
      '^/(?:zh-CN/)?try(?:[/?]|$)': {
        target: process.env.TRIAL_ORIGIN ?? 'https://heroui-editor.tszones.com',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: [
      {
        find: /^heroui-editor$/,
        replacement: join(packageRoot(), 'src/index.ts'),
      },
      {
        find: /^heroui-editor\/(runtime|table|migrate|docx|word|zip)$/,
        replacement: join(packageRoot(), 'src/$1.ts'),
      },
      {
        find: /^heroui-editor\/blocks$/,
        replacement: join(packageRoot(), 'src/block-editor-entry.ts'),
      },
      ...['zh-CN', 'zh-TW', 'ja', 'ko', 'es', 'fr', 'de', 'pt-BR', 'ar'].map(
        (tag) => ({
          find: `heroui-editor/locales/${tag}`,
          replacement: join(
            packageRoot(),
            `src/locales/${tag.toLowerCase()}.ts`
          ),
        })
      ),
      {
        find: /^heroui-editor\/reader$/,
        replacement: join(packageRoot(), 'src/reader.tsx'),
      },
      {
        find: /^heroui-editor\/reader\/(code|math|mermaid|lightbox)$/,
        replacement: join(packageRoot(), 'src/reader-$1'),
      },
      ...optionalProAliases(),
    ],
  },
  optimizeDeps: {
    // Grammars build on each other. Pre-bundling splits the ones the editor and
    // the reader share into chunks and runs them out of order.
    // The folder covers imports inside packages, the names cover our own files.
    exclude: [
      'prismjs/components',
      ...prismGrammars.map((name) => `prismjs/components/prism-${name}.js`),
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
