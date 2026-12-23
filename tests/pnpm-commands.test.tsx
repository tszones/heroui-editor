import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { version } from '../package.json';
import { coreReadme } from '../scripts/core-texts.ts';
import { PmTabs } from '../site/components/docs/pm-tabs.tsx';
import { locales } from '../site/i18n/config.ts';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { agentFiles } from '../site/lib/agent-content.ts';
import { installCommands } from '../site/lib/agent-markdown.ts';
import { missingContent } from '../site/lib/page-content-check.ts';
import { pnpmAdd } from '../site/lib/pnpm-command.ts';

// pnpm 11 and later skip versions younger than a day. The old ones are
// deprecated, so a bare `pnpm add heroui-editor` ends at the empty 0.0.0-stage.
const bare =
  /\bpnpm\s+(?:add|install|i)\b[^\n`'"]*["' ]heroui-editor(?!@|[-\w/.])/g;
const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const folder = (path: string) =>
  readdirSync(new URL(path, root), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.(tsx?|mdx?|json|html)$/.test(file))
    .map((file) => path + file);

test('the check finds a pnpm command without a version', () => {
  const found = (text: string) => text.match(bare)?.length ?? 0;
  expect(found('pnpm add heroui-editor @heroui/react')).toBe(1);
  expect(found('pnpm add @heroui/react heroui-editor')).toBe(1);
  expect(found('pnpm add heroui-editor@0.6.2 @heroui/react')).toBe(0);
  expect(found('pnpm add "heroui-editor@$(npm view heroui-editor version)"'))
    // The name inside `npm view` is not what pnpm installs.
    .toBe(0);
});

test('every pnpm command names the version', () => {
  const texts = new Map([
    ...['README.md', ...folder('site/'), ...folder('skills/')].map(
      (file) => [file, read(file)] as const
    ),
    ['README on npm', coreReadme()] as const,
    ...agentFiles('https://example.com'),
  ]);
  const wrong = [...texts].filter(([, text]) => text.match(bare));
  expect(wrong.map(([file]) => file)).toEqual([]);
});

test('npm and assistants get the command for this version', () => {
  const command = `pnpm add heroui-editor@${version} @heroui/react @heroui/styles`;
  expect(coreReadme()).toContain(command);
  expect(coreReadme()).not.toContain('{version}');
  const files = agentFiles('https://example.com');
  for (const path of [
    '/llms.txt',
    '/zh-CN/index.md',
    '/docs/installation.md',
    '/zh-CN/docs/installation.md',
  ])
    expect(files.get(path)).toContain(command);
  expect(files.get('/skills/heroui-editor/SKILL.md')).toContain(
    'pnpm add "heroui-editor@$(npm view heroui-editor version)"'
  );
});

test('only this package gets its version', () => {
  expect(pnpmAdd('heroui-editor @heroui/react @heroui/styles')).toBe(
    `pnpm add heroui-editor@${version} @heroui/react @heroui/styles`
  );
  expect(pnpmAdd('postgres')).toBe('pnpm add postgres');
  for (const [file, text] of agentFiles('https://example.com'))
    for (const [command, name] of text.matchAll(/pnpm add ([^@\s]+)@\d\S*/g))
      expect(`${file}: ${command} ${name}`).toEndWith(' heroui-editor');
});

test.each([...locales])('the page says what its .md says: %s', (locale) => {
  for (const packages of ['heroui-editor @heroui/react', 'postgres']) {
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/docs/installation">
        <PmTabs packageName={packages} />
      </SiteI18nProvider>
    );
    const markdown = installCommands(packages, messages[locale].agentContent);
    expect(missingContent(markdown, html)).toEqual([]);
    expect(html.includes('<noscript>')).toBe(packages !== 'postgres');
  }
});
