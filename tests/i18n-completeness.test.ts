import { describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { en } from '../site/i18n/messages/en/index.ts';
import { zhCN } from '../site/i18n/messages/zh-CN/index.ts';
import {
  checkEditorI18nCompleteness,
  compareLocaleValues,
  resolveEditorPackageLayout,
} from '../site/lib/i18n-completeness.ts';
import { exampleActionLiteralIssues } from '../site/lib/i18n-completeness-examples.ts';

const packageRoot = fileURLToPath(new URL('..', import.meta.url)).replace(
  /[/\\]+$/,
  ''
);

/** The text in backticks of every message, by its path. */
function codeByPath(value: unknown, path = ''): Record<string, string> {
  if (typeof value === 'string') {
    const code = value.match(/`[^`]+`/g);
    return code ? { [path]: code.sort().join(' ') } : {};
  }
  if (!value || typeof value !== 'object') return {};
  return Object.assign(
    {},
    ...Object.entries(value).map(([key, item]) =>
      codeByPath(item, `${path}.${key}`)
    )
  );
}

async function withTempPackage(
  prefix: string,
  run: (root: string) => Promise<void>
) {
  const root = await mkdtemp(join(tmpdir(), prefix));
  try {
    await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function expectPublicExportPasses(): Promise<void> {
  await withTempPackage('heroui-i18n-public-', async (root) => {
    await symlink(join(packageRoot, 'site'), join(root, 'site'), 'dir');
    await symlink(join(packageRoot, 'src'), join(root, 'src'), 'dir');
    expect(await resolveEditorPackageLayout(root)).toEqual({
      packageRoot: root,
      displayPrefix: '',
    });
    expect(await checkEditorI18nCompleteness(root)).toEqual([]);
  });
}

async function expectPublicExportMissingPaths(): Promise<void> {
  await withTempPackage('heroui-i18n-public-missing-', async (root) => {
    await mkdir(join(root, 'site/i18n/messages/en'), { recursive: true });
    expect(await checkEditorI18nCompleteness(root)).toEqual([
      {
        file: 'site/i18n/messages/zh-CN',
        key: 'zh-CN',
        message: 'missing locale message directory',
      },
      {
        file: 'src/locales/zh-cn.ts',
        key: 'zh-CN',
        message: 'missing EditorMessages file',
      },
    ]);
  });
}

describe('editor i18n completeness', () => {
  test('the package catalogs, editor messages and block aliases match', async () => {
    const layout = await resolveEditorPackageLayout(packageRoot);
    expect(layout.displayPrefix).toBe('');
    expect(layout.packageRoot).toBe(packageRoot);
    expect(await checkEditorI18nCompleteness(packageRoot)).toEqual([]);
  });

  test('commands and names in backticks are the same in both languages', () => {
    expect(codeByPath(zhCN)).toEqual(codeByPath(en));
  });

  test('a public export layout has no packages/heroui-editor prefix', () =>
    expectPublicExportPasses());

  test('a public export reports missing files relative to the package root', () =>
    expectPublicExportMissingPaths());

  test('a missing nested key fails with the file and key path', () => {
    const issues = compareLocaleValues({
      file: 'packages/heroui-editor/site/i18n/messages/zh-CN/pages.ts',
      key: 'pages',
      expected: {
        templates: {
          actions: { edit: 'Edit', cancel: 'Cancel', save: 'Save' },
        },
      },
      actual: {
        templates: { actions: { edit: '编辑', cancel: '取消' } },
      },
    });
    expect(issues).toEqual([
      {
        file: 'packages/heroui-editor/site/i18n/messages/zh-CN/pages.ts',
        key: 'pages.templates.actions.save',
        message: 'missing key',
      },
    ]);
  });

  test('example buttons cannot hardcode English chrome', () => {
    const file = 'site/examples/ai-diff.tsx';
    expect(
      exampleActionLiteralIssues(
        '<Button onPress={() => save()}>Suggest edits</Button>',
        file
      )
    ).toEqual([
      {
        file,
        key: 'Suggest edits',
        message: 'hardcoded English example action',
      },
    ]);
    expect(
      exampleActionLiteralIssues(
        '<Button aria-label={commands.undo}>{actions.suggest}</Button><Label>Markdown</Label>',
        file
      )
    ).toEqual([]);
    expect(
      exampleActionLiteralIssues('<p>Live Lexical JSON</p>', file).map(
        (issue) => issue.key
      )
    ).toEqual(['Live Lexical JSON']);
  });

  test('array length and unexpected keys fail', () => {
    const issues = compareLocaleValues({
      file: 'fixture/zh.ts',
      expected: { items: ['one', 'two'] },
      actual: { items: ['一'], extra: '多余' },
    });
    expect(issues.map((issue) => `${issue.key}: ${issue.message}`)).toEqual([
      'items: expected 2 items, found 1',
      'extra: unexpected key',
    ]);
  });
});
