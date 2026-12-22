import { describe, expect, test } from 'bun:test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readOptions, run, systemLanguage } from '../../doctor/cli.ts';
import { fill, labels, problemTexts } from '../../doctor/messages.ts';
import { good, installed, styles, write } from './sample.ts';

const { next = {} } = good;
const broken = () =>
  write({
    ...next,
    'app/globals.css': styles.replace('@import "@heroui/styles";\n', ''),
  });

describe('the output', () => {
  test('--json has a fixed shape', () => {
    const directory = broken();
    const { code, output } = run(
      ['doctor', directory, '--json', '--lang=en'],
      {}
    );
    expect(code).toBe(1);
    const report = JSON.parse(output);
    expect(Object.keys(report)).toEqual([
      'schemaVersion',
      'version',
      'ok',
      'projects',
      'changed',
      'docs',
    ]);
    expect(report).toMatchObject({
      schemaVersion: 1,
      ok: false,
      projects: [
        {
          framework: 'next',
          packageManager: 'npm',
          versions: { react: '19.2.0', 'heroui-editor': '0.6.0' },
          problems: [
            {
              id: 'styles-missing',
              severity: 'error',
              title: 'The stylesheet lacks an import',
              line: 1,
              fixable: true,
            },
          ],
        },
      ],
      changed: [],
    });
    expect(Object.keys(report.projects[0].problems[0])).toEqual([
      'id',
      'severity',
      'title',
      'message',
      'fix',
      'file',
      'line',
      'fixable',
    ]);
    const fixed = run(['doctor', directory, '--json', '--fix'], {});
    expect(fixed.code).toBe(0);
    expect(JSON.parse(fixed.output).changed[0].lines).toEqual([
      { sign: '+', line: 2, text: '@import "@heroui/styles";' },
    ]);
  });

  test('a healthy project ends with 0 and one plain sentence', () => {
    const { code, output } = run(['doctor', write(next), '--lang', 'zh'], {});
    expect(code).toBe(0);
    expect(output).toEndWith('没有发现问题。');
  });

  test('a folder without a project ends with 2', () => {
    const empty = join(mkdtempSync(join(tmpdir(), 'doctor-')), 'none');
    expect(run(['doctor', empty], { LANG: 'en_US.UTF-8' })).toEqual({
      code: 2,
      output: labels.en.noPackage,
    });
  });
});

describe('the arguments', () => {
  test('follow the system language unless one is named', () => {
    expect(systemLanguage({ LANG: 'zh_CN.UTF-8' })).toBe('zh');
    expect(systemLanguage({ LANG: 'zh_CN.UTF-8', LC_ALL: 'C' })).toBe('en');
    expect(readOptions(['--lang', 'en'], { LANG: 'zh_CN' }).language).toBe(
      'en'
    );
    expect(readOptions(['doctor', 'apps/web'], {}).folder).toBe('apps/web');
  });

  test('that make no sense show the usage', () => {
    for (const words of [['repair'], ['doctor', '--fxi'], ['--lang', 'xx']])
      expect(run(words, {}).code).toBe(2);
  });
});

test('both languages have the same placeholders in every message', () => {
  const holes = (text: object) =>
    [...new Set(JSON.stringify(text).match(/\{\w+\}/g))].sort();
  for (const [id, text] of Object.entries(problemTexts.en))
    expect({ id, holes: holes(problemTexts.zh[id as never]) }).toEqual({
      id,
      holes: holes(text),
    });
  expect(fill('{a} {b}', { a: '1' })).toBe('1 {b}');
});

describe('the published file', () => {
  const source = join(import.meta.dir, '../..');

  test('needs only Node.js, and nothing in the editor loads it', async () => {
    const folder = write({});
    const built = await Bun.build({
      entrypoints: [join(source, 'doctor/main.ts')],
      target: 'node',
      outdir: join(folder, 'bin'),
    });
    expect(built.success).toBe(true);
    const file = join(folder, 'bin/main.js');
    const code = await Bun.file(file).text();
    const loaded = [...code.matchAll(/\bfrom\s*"([^"]+)"/g)].map(
      ([, path]) => path
    );
    expect([...new Set(loaded)].sort()).toEqual([
      'node:crypto',
      'node:fs',
      'node:path',
      'node:url',
    ]);
    expect(code).not.toMatch(/\bfetch\(|https?\.request|XMLHttpRequest/);
    for (const path of new Bun.Glob('src/**/*.{ts,tsx,css}').scanSync(source))
      expect(await Bun.file(join(source, path)).text()).not.toMatch(
        /(from|import)\s*['"][^'"]*\/(doctor|bin)\//
      );
  });
});

test('a project without the editor gets one command for all of it', () => {
  const directory = write({ 'package.json': '{"name":"empty"}' });
  const { output } = run(['doctor', directory, '--json'], {});
  const { problems } = JSON.parse(output).projects[0];
  expect(problems.map(({ id }: { id: string }) => id)).toEqual([
    'not-installed',
    'tailwind-missing',
  ]);
});

test('one React for react and react-dom, never an older one than needed', () => {
  const command = (react: string) => {
    const directory = write({
      ...good.vite,
      ...installed({ react }, 'node_modules/heroui-editor/'),
    });
    return run(['doctor', directory, '--lang', 'en'], {}).output;
  };
  expect(command('19.1.0')).toContain('react@19.1.0 react-dom@19.1.0');
  expect(command('18.3.1')).toContain('react@19.2.0 react-dom@19.2.0');
});
