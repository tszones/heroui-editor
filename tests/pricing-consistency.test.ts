import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { agentFiles, siteOrigin } from '../site/lib/agent-content.ts';

const root = join(import.meta.dir, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

test('rich text editor guide names the free MIT core and optional Pro in both languages', () => {
  const en = read('site/docs/heroui-rich-text-editor.mdx');
  const zh = read('site/docs/zh-CN/heroui-rich-text-editor.mdx');
  expect(en).not.toContain('| Price | [Free, MIT]');
  expect(en).toContain('[Free MIT core]');
  expect(en).toContain('optional [Pro page paid once](/pricing)');
  expect(en).toContain('The optional Pro page');
  expect(zh).toContain('[核心 MIT 免费]');
  expect(zh).toContain('可选 [Pro 整页一次付清](/pricing)');
  expect(zh).toContain('可选的 Pro 整页版');
});

test('roadmap and Pro overview say Pro is a separate paid page, not HeroUI Pro', () => {
  const roadmap = read('site/docs/roadmap.mdx');
  const roadmapZh = read('site/docs/zh-CN/roadmap.mdx');
  expect(roadmap).toContain('MIT-licensed and free');
  expect(roadmap).toContain('The optional [HeroUI Editor Pro](/pro) page is a separate one-time');
  expect(roadmapZh).toContain('采用 MIT 许可，可以免费用于商业应用');
  expect(roadmapZh).toContain('可选的 [HeroUI Editor Pro](/pro) 整页版另售');
  const overview = read('site/docs/pro/pro-overview.mdx');
  const overviewZh = read('site/docs/zh-CN/pro/pro-overview.mdx');
  expect(overview).toContain('It is not part of HeroUI Pro');
  expect(overview).toContain('the free heroui-editor core remains MIT-licensed');
  expect(overviewZh).toContain('它不是 HeroUI Pro 的一部分');
  expect(overviewZh).toContain('免费的 heroui-editor 核心仍采用 MIT 许可');
});

test('public README and npm README state the MIT core and optional $29 Pro page', () => {
  const readme = read('README.md');
  const publicReadme = readme.slice(
    0,
    readme.indexOf('## Accounts and payment tracking')
  );
  expect(publicReadme).toContain('MIT-licensed and free on npm');
  expect(publicReadme).toContain('optional one-time $29 per developer page editor');
  expect(publicReadme).toContain('it is not HeroUI Pro');
  for (const readme of ['README.md', 'scripts/core-readme.md']) {
    const source = read(readme).replace(/\s+/g, ' ');
    expect(source).toMatch(/optional one-time \$29/);
    expect(source).toContain('not HeroUI Pro');
    expect(source).toMatch(/MIT-licensed and free/);
  }
});

test('the agent skill and pricing Markdown mention the optional Pro product', () => {
  const skill = read('skills/heroui-editor/SKILL.md');
  expect(skill).toContain('MIT-licensed and free on npm');
  expect(skill).toContain('optional one-time page editor');
  expect(skill).toContain('not HeroUI Pro');
  const files = agentFiles(siteOrigin());
  expect(files.get('/pricing.md')).toContain('MIT license');
  expect(files.get('/pricing.md')).toContain('optional one-time purchase');
  expect(files.get('/zh-CN/pricing.md')).toContain('MIT 许可，免费使用');
  expect(files.get('/zh-CN/pricing.md')).toContain('可选产品，一次付清');
});
