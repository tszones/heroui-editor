import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { diagnoseFolder } from '../../doctor/diagnose.ts';
import { shortPath } from '../../doctor/project.ts';

export type Files = Record<string, string>;

export const styles = `@import "tailwindcss";
@import "@heroui/styles";
@import "heroui-editor/styles.css";
`;
export const page = `import { Editor } from 'heroui-editor';

export default function Page() {
  return <Editor aria-label="Note" />;
}
`;
export const versions = {
  'heroui-editor': '0.6.0',
  '@heroui/react': '3.2.9',
  '@heroui/styles': '3.2.9',
  react: '19.2.0',
  'react-dom': '19.2.0',
  tailwindcss: '4.3.5',
};

const editorManifest = {
  exports: { '.': { import: './dist/index.js' } },
  peerDependencies: {
    react: '^19.0.0',
    'react-dom': '^19.0.0',
    tailwindcss: '>=4.0.0',
    '@heroui/react': '^3.0.0',
    '@heroui/styles': '^3.0.0',
  },
};

export function manifestText(
  dependencies: Record<string, string>,
  more: object = {}
) {
  return JSON.stringify({ name: 'app', dependencies, ...more }, null, 2);
}

/** Stand-ins for installed packages: the version is all that is read. */
export function installed(packages: Record<string, string>, at = ''): Files {
  return Object.fromEntries(
    Object.entries(packages).flatMap(([name, version]) => {
      const folder = `${at}node_modules/${name}`;
      const extra = name === 'heroui-editor' ? editorManifest : {};
      const own = [
        `${folder}/package.json`,
        JSON.stringify({ name, version, ...extra }),
      ];
      return name === 'heroui-editor'
        ? [
            own,
            [
              `${folder}/dist/index.js`,
              `export { Editor } from "./editor.js";\nexport { useEditorState as useEditor } from './state.js';\n`,
            ],
          ]
        : [own];
    })
  );
}

/** Each framework as its starter leaves it, with the editor added. */
export const good: Record<string, Files> = {
  next: {
    'package.json': manifestText(
      { ...versions, next: '16.5.3' },
      { scripts: { build: 'next build' } }
    ),
    'package-lock.json': '{}',
    'next.config.ts': `export default { turbopack: { rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } } } };`,
    'app/globals.css': styles,
    'app/layout.tsx': `import type { Metadata } from 'next';\nimport './globals.css';\n`,
    'app/page.tsx': page,
  },
  vite: {
    'package.json': manifestText({ ...versions, vite: '8.4.5' }),
    'pnpm-lock.yaml': '',
    'vite.config.ts': `import tailwindcss from '@tailwindcss/vite';\nexport default { plugins: [tailwindcss()] };`,
    'src/index.css': styles,
    'src/main.tsx': `import './index.css';\nimport App from './App.tsx';\n`,
    'src/App.tsx': page,
  },
  'react-router': {
    'package.json': manifestText({
      ...versions,
      vite: '8.4.5',
      '@react-router/dev': '8.0.0',
    }),
    'yarn.lock': '',
    'vite.config.ts': `import tailwindcss from "@tailwindcss/vite";\nexport default { plugins: [tailwindcss()] };`,
    'app/app.css': styles,
    'app/root.tsx': `import stylesheet from "./app.css?url";\n`,
    'app/routes/home.tsx': page,
  },
  'tanstack-start': {
    'package.json': manifestText({
      ...versions,
      vite: '8.4.5',
      '@tanstack/react-start': '1.170.0',
    }),
    'bun.lock': '',
    'vite.config.ts': `import tailwindcss from '@tailwindcss/vite'\nexport default { plugins: [tailwindcss()] }`,
    'src/styles.css': styles,
    'src/routes/__root.tsx': `import appCss from '../styles.css?url'\n`,
    'src/routes/index.tsx': page,
  },
  astro: {
    'package.json': manifestText({ ...versions, astro: '7.0.0' }),
    'package-lock.json': '{}',
    'astro.config.mjs': `import tailwindcss from '@tailwindcss/vite';\nexport default { vite: { plugins: [tailwindcss()] } };`,
    'src/styles/global.css': styles,
    'src/components/note.tsx': page,
    'src/pages/index.astro': `---
import '../styles/global.css';
import Note from '../components/note.tsx';
---

<html lang="en">
  <head><title>Editor</title></head>
  <body><Note onReady={() => 1} client:load /></body>
</html>
`,
  },
};

for (const files of Object.values(good))
  Object.assign(files, installed(versions));

export function write(files: Files) {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), 'doctor-')));
  for (const [name, text] of Object.entries(files)) {
    const file = join(directory, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return directory;
}

/** `styles-order app/globals.css:3` for every problem in every app. */
export function problemsIn(directory: string) {
  return (diagnoseFolder(directory) ?? []).flatMap(({ problems }) =>
    problems.map(
      ({ id, file, line }) => `${id} ${shortPath(directory, file)}:${line}`
    )
  );
}

export function problemsOf(files: Files) {
  return problemsIn(write(files));
}
