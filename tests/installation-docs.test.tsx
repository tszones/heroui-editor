import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { problemTexts } from '../doctor/messages.ts';
import { installGuide } from '../scripts/install-guide.ts';
import { coreManifest } from '../scripts/pack-core.ts';
import { PmTabs } from '../site/components/docs/pm-tabs.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const sources = {
  en: read('site/docs/installation.mdx'),
  'zh-CN': read('site/docs/zh-CN/installation.mdx'),
} as const;
const guide = installGuide();
const packages = 'heroui-editor @heroui/react @heroui/styles';

test('both languages give every framework the same commands and files', () => {
  expect(guide.map(({ id }) => id)).toEqual([
    'next',
    'vite',
    'react-router',
    'tanstack-start',
    'astro',
  ]);
  expect(installGuide('zh-CN')).toEqual(guide);
});

test('each framework installs HeroUI and loads the styles in order', () => {
  for (const framework of guide) {
    // pnpm and yarn do not expose peer dependencies to the app by themselves.
    expect(framework.packages.join(' ')).toStartWith(packages);
    const css = framework.files.find(({ path }) => path.endsWith('.css'));
    const imports = '@import "tailwindcss";\n@import "@heroui/styles";\n@import "heroui-editor/styles.css";\n';
    const firstPress = '\n[data-editor-floating-toolbar][data-state="closed"] {\n  pointer-events: none;\n}\n';
    expect(css?.code).toBe(framework.id === 'vite' ? imports + firstPress : imports);
    expect(
      framework.files.some(({ code }) =>
        code.includes("import { Editor } from 'heroui-editor';")
      )
    ).toBe(true);
  }
  const [starter] = guide;
  for (const file of ['README.md', 'scripts/core-readme.md']) {
    const readme = read(file);
    for (const command of ['npm install', 'yarn add', 'bun add'])
      expect(readme).toContain(`${command} ${packages}\n`);
    for (const { code } of starter.files) expect(readme).toContain(code);
  }
});

test('the install command has a tab for each package manager', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/docs/installation">
        <PmTabs packageName={packages} />
      </SiteI18nProvider>
    );
    expect(html).toContain('bun add ' + packages);
    for (const name of ['npm', 'pnpm', 'yarn'])
      expect(html).toContain(`>${name}</div>`);
    expect(html).toContain(locale === 'en' ? 'Copy code' : '复制代码');
  }
});

test('installation guides explain setup errors and leave out what is not sold', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const source = sources[locale];
    expect(source).not.toMatch(/heroui-editor@\d/);
    expect(source).toMatch(
      locale === 'en' ? /^## Fix setup$/m : /^## .+\\\{#fix-setup}$/m
    );
    expect(source).not.toMatch(/heroui-editor-pro|Blocks Pro|EDITOR_PRO_TOKEN/);
  }
});

test('the moving pictures in the README are on the site and under 600 KB', () => {
  for (const file of ['README.md', 'scripts/core-readme.md']) {
    const readme = read(file);
    const names = [
      ...readme.matchAll(
        /https:\/\/heroui-editor\.tszones\.com\/readme\/([\w.-]+\.webp)/g
      ),
    ].map(([, name]) => name);
    expect(names).toEqual(['slash.webp', 'paste.webp', 'images.webp']);
    for (const name of names)
      expect(
        readFileSync(new URL(`site/public/readme/${name}`, root)).length
      ).toBeLessThanOrEqual(600_000);
  }
});

test('the example projects match the installation guide', () => {
  for (const id of ['next', 'vite', 'astro']) {
    const framework = guide.find((entry) => entry.id === id);
    const example = JSON.parse(read(`examples/${id}/package.json`));
    const declared = { ...example.dependencies, ...example.devDependencies };
    for (const name of framework?.packages ?? [])
      expect(declared).toHaveProperty(name);
    for (const { path, code } of framework?.files ?? [])
      expect(read(`examples/${id}/${id === 'vite' ? path : path.toLowerCase()}`)).toBe(code);
    if (id === 'vite') {
      expect(framework?.files.some(file => file.path === 'src/app.tsx')).toBe(true);
      expect(read('examples/vite/src/main.tsx')).toContain("from './app.tsx'");
    }
  }
});

test('every online example link opens a file that is in the repository', () => {
  const online = (source: string) =>
    [
      ...source.matchAll(
        /https:\/\/stackblitz\.com\/github\/tszones\/heroui-editor\/tree\/main\/([^?)]+)\?file=([^)]+)\)/g
      ),
    ].map(([, project, file]) => `${project}/${file}`);
  const links = online(sources.en);
  expect(links).toHaveLength(2);
  expect(online(sources['zh-CN'])).toEqual(links);
  for (const readme of ['README.md', 'scripts/core-readme.md'])
    expect(online(read(readme))).toEqual(links.slice(0, 1));
  for (const path of links)
    expect(read(path)).toContain("from 'heroui-editor'");
});

test('the docs only name import paths the package has', () => {
  const paths = new Set(
    Object.keys(coreManifest(true).exports).map((key) =>
      key.replace('.', 'heroui-editor')
    )
  );
  const pages = readdirSync(new URL('site/docs/', root), {
    recursive: true,
    encoding: 'utf8',
  }).filter((file) => file.endsWith('.mdx'));
  const unknown = [
    ...pages.map((file) => `site/docs/${file}`),
    'README.md',
    'CHANGELOG.md',
    'scripts/core-readme.md',
  ].flatMap((file) =>
    [
      ...read(file).matchAll(
        /(?:`|(?:from|import) ['"])(heroui-editor\/[\w./-]+)['"`]/g
      ),
    ]
      .filter(([, path]) => !paths.has(path))
      .map(([, path]) => `${file}: ${path}`)
  );
  expect(unknown).toEqual([]);
});

test('the documented problems are the ones the doctor command reports', () => {
  for (const [page, language] of [
    ['site/docs/ai-tools.mdx', 'en'],
    ['site/docs/zh-CN/ai-tools.mdx', 'zh'],
  ] as const) {
    const rows = [...read(page).matchAll(/^\| `([a-z-]+)` \| .+ \|$/gm)];
    const ids = Object.keys(problemTexts[language]);
    expect(rows.map(([, id]) => id).filter((id) => id !== 'search')).toEqual(
      expect.arrayContaining(ids)
    );
  }
  for (const source of Object.values(sources))
    expect(source.split('{#fix-setup}').at(-1)).toContain(
      '```bash\nnpx heroui-editor@latest doctor\n```'
    );
});
