import { describe, expect, test } from 'bun:test';
import { diagnoseFolder } from '../../doctor/diagnose.ts';
import { version } from '../../package.json';
import {
  type Files,
  good,
  installed,
  manifestText,
  page,
  problemsOf,
  styles,
  versions,
  write,
} from './sample.ts';

const { next = {}, vite = {}, astro = {} } = good;
const without = (files: Files, ...names: string[]) =>
  Object.fromEntries(
    Object.entries(files).filter(
      ([file]) => !names.some((name) => file.startsWith(name))
    )
  );
const viteWith = (packages: Record<string, string>): Files => ({
  ...vite,
  'package.json': manifestText({ ...versions, vite: '8.4.5', ...packages }),
  ...installed(packages),
});
const [tailwind = '', heroui = '', editor = ''] = styles.split('\n');
const css = (...lines: string[]): Files => ({
  ...next,
  'app/globals.css': lines.join('\n'),
});

const website: Files = {
  'site/index.html': '<link rel="stylesheet" href="assets/style.css">',
  'site/assets/style.css':
    'h2 { margin: 1em; }\n@media (prefers-color-scheme: dark) { :root { --border: #333; } }',
};

const fine: Record<string, Files> = {
  'a separate website beside the Next.js app': { ...next, ...website },
  'a separate website beside the Vite app': { ...vite, ...website },
  'an older Lexical that another editor needs': {
    ...next,
    'package.json': manifestText({
      ...versions,
      next: '16.5.3',
      lexical: '0.48.0',
      '@mdxeditor/editor': '4.0.4',
    }),
    ...installed({ lexical: '0.48.0' }),
    ...installed({ lexical: '0.54.0' }, 'node_modules/heroui-editor/'),
    'node_modules/@mdxeditor/editor/package.json': JSON.stringify({
      name: '@mdxeditor/editor',
      version: '4.0.4',
      dependencies: { lexical: '^0.48.0' },
    }),
  },
  'own colors for both themes': css(
    styles,
    ':root { --accent: #06f; --background: #fafafa; }',
    '.dark { --accent: #39f; --background: #111; }'
  ),
  'a complete theme that follows the computer': css(
    styles,
    '@media (prefers-color-scheme: dark) {',
    ':root { --background: #000; --foreground: #fff; --surface: #111; --overlay: #222; }',
    '}'
  ),
  'colors of its own names in dark mode': css(
    styles,
    '@media (prefers-color-scheme: dark) { :root { --page: #000; } }'
  ),
  'styles split over files and an alias': {
    ...next,
    'app/globals.css': '@import "../styles/base.css";\n',
    'styles/base.css': styles,
    'app/layout.tsx': `import '@/app/globals.css';\n`,
  },
  'styles from a package that cannot be read': {
    ...next,
    'app/globals.css': '@import "@acme/theme/styles.css";\n',
  },
  'fonts and another package between the imports': css(
    '@import url("https://fonts.example/css2?family=Inter;wght@400");',
    tailwind,
    '@import "tw-animate-css";',
    heroui,
    '@import "@heroui-pro/react/styles.css";',
    editor
  ),
  'page rules in a layer': {
    ...next,
    'app/globals.css': `${styles}@import "./old.css" layer(old);\n`,
    'app/old.css': '* { margin: 0; } button { padding: 9px; }',
  },
  'code samples in strings': {
    ...next,
    'app/sample.tsx': `const a = '@import "heroui-editor/styles.css";';
const b = \`import 'heroui-editor/styles.css';
import { Missing } from 'heroui-editor';\`;
`,
  },
  'page elements only inside a class': css(
    styles,
    '.sheet :is(p, h1, h2) { color: red; }',
    '.sheet { button { padding: 0; } }'
  ),
  'two copies of React that Vite merges': {
    ...vite,
    'vite.config.ts': `import tailwindcss from '@tailwindcss/vite';\nexport default { plugins: [tailwindcss()], resolve: { dedupe: ['react'] } };`,
    ...installed({ react: '19.1.0' }, 'node_modules/heroui-editor/'),
  },
  'Tailwind CSS that HeroUI imports itself': {
    ...css(heroui, editor),
    'node_modules/@heroui/styles/dist/index.css': '@import "tailwindcss";',
  },
  'two copies of React next to the one inside Next.js': {
    ...next,
    ...installed({ react: '19.1.0' }, 'node_modules/heroui-editor/'),
  },
  'only the reader': {
    ...next,
    'app/page.tsx': `import { DocumentReader } from 'heroui-editor/reader';\n`,
    'app/globals.css': styles.replace('/styles.css', '/reader.css'),
  },
  'an older Lexical for another editor': {
    ...next,
    'package.json': manifestText({
      ...versions,
      next: '16.5.3',
      lexical: '0.35.0',
    }),
    ...installed({ lexical: '0.54.0' }),
  },
  'the PostCSS plugin': {
    ...without(next, 'next.config.ts'),
    'postcss.config.mjs': `export default { plugins: { '@tailwindcss/postcss': {} } };`,
  },
  'plugins from a shared config package': {
    ...without(next, 'next.config.ts'),
    'postcss.config.mjs': `export { default } from '@repo/tailwind/postcss';`,
  },
  'an Astro page with a layout': {
    ...astro,
    'src/pages/index.astro': `---
import Layout from '../layouts/main.astro';
import Note from '../components/note.tsx';
---
<Layout><Note client:visible /></Layout>
`,
    'src/layouts/main.astro': `---\nimport '../styles/global.css';\n---\n<html><head></head><body><slot /></body></html>`,
  },
  'a repository with the editor in one app': {
    'package.json': JSON.stringify({ workspaces: ['apps/*'] }),
    ...Object.fromEntries(
      Object.entries(vite).map(([file, text]) => [`apps/web/${file}`, text])
    ),
    'apps/api/package.json': manifestText({ hono: '4.0.0' }),
  },
};

const broken: Record<string, [Files, ...string[]]> = {
  'React 18': [
    viteWith({ react: '18.3.1', 'react-dom': '18.3.1' }),
    'react-version package.json:7',
  ],
  'react-dom of another version': [
    viteWith({ 'react-dom': '19.1.0' }),
    'react-dom-version package.json:8',
  ],
  'HeroUI v2': [
    viteWith({ '@heroui/react': '2.8.5' }),
    'heroui-version package.json:5',
  ],
  'HeroUI not installed': [
    {
      ...without(vite, 'node_modules/@heroui/styles', 'package.json'),
      'package.json': manifestText({
        ...Object.fromEntries(
          Object.entries(versions).filter(([name]) => name !== '@heroui/styles')
        ),
        vite: '8.4.5',
      }),
    },
    'heroui-missing package.json:3',
  ],
  'Tailwind CSS v3': [
    viteWith({ tailwindcss: '3.4.17' }),
    'tailwind-version package.json:9',
  ],
  'versions known from package.json only': [
    {
      ...without(vite, 'node_modules', 'package.json'),
      'package.json': manifestText({
        ...versions,
        vite: '8.4.5',
        react: '^18.2.0',
      }),
    },
    'not-downloaded package.json:4',
    'react-version package.json:7',
  ],
  'Tailwind CSS without its Vite plugin': [
    {
      ...vite,
      'vite.config.ts': `// import tailwindcss from '@tailwindcss/vite'\nexport default {}`,
    },
    'tailwind-not-running vite.config.ts:1',
  ],
  'webpack in a Next.js 16 starter': [
    {
      ...next,
      'package.json': manifestText(
        { ...versions, next: '16.5.3' },
        { scripts: { build: 'next build --webpack' } }
      ),
    },
    'tailwind-not-running next.config.ts:1',
  ],
  'no Tailwind CSS import': [
    css('/* mine */', heroui, editor),
    'styles-missing app/globals.css:2',
  ],
  'no HeroUI import': [
    css(tailwind, editor),
    'styles-missing app/globals.css:1',
  ],
  'no editor import': [
    css('', tailwind, heroui),
    'styles-missing app/globals.css:2',
  ],
  'imports in the wrong order': [
    css(tailwind, editor, heroui),
    'styles-order app/globals.css:2',
  ],
  'a stylesheet that nothing loads': [
    { ...next, 'app/layout.tsx': 'export {};\n' },
    'styles-not-loaded app/globals.css:1',
  ],
  'styles imported in a component': [
    {
      ...next,
      'app/globals.css': `${tailwind}\n${heroui}\n`,
      'app/page.tsx': `\nimport 'heroui-editor/styles.css';\n${page}`,
    },
    'styles-in-script app/page.tsx:2',
  ],
  'a Tailwind CSS prefix': [
    css('@import "tailwindcss" prefix(tw);', heroui, editor),
    'styles-prefix app/globals.css:1',
  ],
  'the dark colors of the Next.js starter': [
    css(
      styles,
      '@media (prefers-color-scheme: dark) {',
      '  :root {',
      '    --background: #0a0a0a;',
      '  }',
      '}'
    ),
    'colors-overridden app/globals.css:7',
  ],
  'rules for every button and element': [
    css(
      styles,
      '@layer base { button { padding: 0; } }',
      'a { color: red; } .card button { padding: 0; }',
      '@media (width > 1px) { h1, .title { font-size: 9px; } }',
      '* { margin: 0; }'
    ),
    'page-rules app/globals.css:8',
  ],
  'the color names of shadcn/ui': [
    css(styles, ':root {', '--muted: #eee;', '--muted-foreground: #777; }'),
    'colors-shared-names app/globals.css:6',
  ],
  'a component from a newer release': [
    {
      ...next,
      'components/editor/link-card.tsx': `'use client';\nimport {\n  Editor,\n  type EditorProps,\n  LinkPanel,\n  useEditor as use,\n} from 'heroui-editor';\n`,
    },
    'component-too-new components/editor/link-card.tsx:7',
  ],
  'two copies of React': [
    {
      ...vite,
      ...installed({ react: '19.1.0' }, 'node_modules/heroui-editor/'),
    },
    'duplicate-react package.json:7',
  ],
  'two copies of Lexical, used together': [
    {
      ...next,
      'package.json': manifestText({
        ...versions,
        next: '16.5.3',
        lexical: '0.35.0',
      }),
      ...installed({ lexical: '0.35.0' }),
      ...installed({ lexical: '0.54.0' }, 'node_modules/heroui-editor/'),
      'app/plugin.tsx': `import { $getRoot } from 'lexical';\nimport { Editor } from 'heroui-editor';\n`,
    },
    'duplicate-lexical package.json:11',
  ],
  'the empty package that pnpm falls back to': [
    { ...next, ...installed({ 'heroui-editor': '0.0.0-stage' }) },
    'empty-package package.json:4',
  ],
  'an editor version that does not start': [
    {
      ...vite,
      ...installed({ 'heroui-editor': '0.2.0' }),
    },
    'editor-version package.json:4',
  ],
  'the editor imported in an Astro page': [
    {
      ...astro,
      'src/pages/index.astro': `---\nimport '../styles/global.css';\nimport { Editor } from 'heroui-editor';\n---\n<html><head></head><Editor client:load /></html>\n`,
    },
    'astro-direct-import src/pages/index.astro:3',
  ],
  'an Astro page without directive and head': [
    {
      ...astro,
      'src/pages/index.astro': `---\nimport '../styles/global.css';\nimport Note from '../components/note.tsx';\n---\n<Note />\n`,
    },
    'astro-client src/pages/index.astro:5',
    'astro-head src/pages/index.astro:1',
  ],
  'the editor at the top of a repository': [
    {
      'package.json': manifestText(versions, { workspaces: ['apps/*'] }),
      ...installed(versions),
      ...Object.fromEntries(
        Object.entries(without(vite, 'node_modules')).map(([file, text]) => [
          `apps/web/${file}`,
          text,
        ])
      ),
      'apps/web/package.json': manifestText({
        vite: '8.4.5',
        react: '19.2.0',
      }),
    },
    'wrong-place apps/web/package.json:1',
  ],
  'a project without the editor': [
    {
      'package.json': manifestText({
        ...versions,
        'heroui-editor': '',
      }).replace(/\s*"heroui-editor": "",/, ''),
      ...installed({ react: '19.2.0', 'react-dom': '19.2.0' }),
    },
    'not-installed package.json:1',
  ],
};

describe('projects that work get no report', () => {
  for (const [name, files] of Object.entries(good))
    test(name, () => expect(problemsOf(files)).toEqual([]));

  for (const [name, files] of Object.entries(fine))
    test(name, () => expect(problemsOf(files)).toEqual([]));
});

describe('one broken project for each cause', () => {
  for (const [name, [files, ...expected]] of Object.entries(broken))
    test(name, () => expect(problemsOf(files)).toEqual(expected));
});

test('pnpm commands name the version, others do not need to', () => {
  const commands = (files: Files) =>
    (diagnoseFolder(write(without(files, 'node_modules/heroui-editor'))) ?? [])
      .flatMap(({ problems }) => problems)
      .map(({ values }) => values?.command ?? '');
  const notListed = (files: Files) => ({
    ...files,
    'package.json': manifestText({ react: '19.2.0', vite: '8.4.5' }),
  });
  expect(commands(notListed(vite)).join()).toContain(
    `pnpm add heroui-editor@${version} `
  );
  expect(commands(notListed(next)).join()).toContain(
    'npm install heroui-editor '
  );
});

test('the empty package comes before what else is missing', () => {
  const [first, ...rest] = problemsOf({
    'package.json': manifestText({ 'heroui-editor': '0.0.0-stage' }),
    ...installed({ 'heroui-editor': '0.0.0-stage' }),
  });
  expect(first).toStartWith('empty-package');
  expect(rest.length).toBeGreaterThan(0);
});
