import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  type Commit,
  planReleases,
  releaseNotes,
  usableVersions,
} from '../scripts/release-notes.ts';
import {
  changelogMarkdown,
  changelogReleases,
  changelogUnits,
} from '../site/lib/changelog.ts';
import { changelogMdx, checkChangelog } from '../site/lib/changelog-page.ts';

const source = readFileSync(
  new URL('../CHANGELOG.md', import.meta.url),
  'utf8'
);

const example = `# Changelog

## 1.1.0

- Tables are
  faster.

### Fixed

- \`<Editor>\` renders {twice} <no> more.

## 1.0.0

- First release.
`;

describe('CHANGELOG.md', () => {
  test('keeps every word, however the lines wrap', () => {
    const words = (text: string) =>
      text
        .replace(/^#+ |^- /gm, '')
        .split(/\s+/)
        .filter(Boolean)
        .join(' ');
    expect(words(changelogMarkdown(changelogUnits(source)))).toBe(
      words(source.replace(/^# .*/, ''))
    );
    const versions = changelogReleases(source).map(({ version }) => version);
    expect(new Set(versions).size).toBe(versions.length);
  });

  test('refuses what the page and the notes cannot show', () => {
    expect(() => changelogUnits('## 1.0.0\n\n- One\n  - Two')).toThrow('Two');
    expect(() => changelogReleases('## Next')).toThrow('Next');
  });

  test('keeps unreleased changes to itself until they have a version', () => {
    const waiting = example.replace(
      '## 1.1.0',
      '## Unreleased\n\n### Added\n\n- Not on npm yet.\n\n## 1.1.0'
    );
    expect(changelogReleases(waiting)).toEqual(changelogReleases(example));
    const units = changelogUnits(waiting);
    expect(changelogMdx('en', units)).toBe(
      changelogMdx('en', changelogUnits(example))
    );
    expect(checkChangelog(units, {}).untranslated).toContain('Not on npm yet.');
  });
});

describe('changelog page', () => {
  test('gives each version an anchor and leaves sections out of the contents', () => {
    expect(changelogMdx('en', changelogUnits(example))).toBe(
      [
        '## 1.1.0 \\{#v1-1-0}',
        '- Tables are faster.',
        '<h3>Fixed</h3>',
        '- `<Editor>` renders \\{twice\\} \\<no> more.',
        '## 1.0.0 \\{#v1-0-0}',
        '- First release.',
      ].join('\n\n')
    );
  });

  test('shows and reports entries nobody translated', () => {
    const units = changelogUnits(example);
    const translations = {
      Fixed: '修复',
      'Tables are faster.': '表格更快了。',
      '`<Editor>` renders {twice} <no> more.': '不再重复渲染。',
      Gone: '没有了',
    };
    const page = changelogMdx('zh-CN', units, translations);
    expect(page).toContain('- 表格更快了。\n\n<h3>修复</h3>');
    expect(page).toContain('- <span lang="en">First release.</span>');
    expect(checkChangelog(units, translations)).toEqual({
      untranslated: ['First release.'],
      unused: ['Gone'],
      wrongCode: ['`<Editor>` renders {twice} <no> more.'],
    });
  });

  test('Chinese entries name the same code as the English ones', () => {
    expect(checkChangelog().wrongCode).toEqual([]);
  });
});

describe('GitHub releases', () => {
  const published = {
    versions: {
      '0.0.0-stage': {},
      '0.9.0': { deprecated: 'broken' },
      '1.0.0': {},
      '1.1.0': {},
    },
    time: {
      '1.0.0': '2026-01-01T10:00:00Z',
      '1.1.0': '2026-01-02T10:00:00Z',
    },
  };
  const at = (iso: string) => Date.parse(iso) / 1000;
  const commits: Commit[] = [
    { sha: 'd', time: at('2026-01-02T11:00:00Z'), version: '1.1.0' },
    { sha: 'c', time: at('2026-01-02T09:55:00Z'), version: '1.1.0' },
    { sha: 'b', time: at('2026-01-01T09:55:00Z'), version: '1.0.0' },
    { sha: 'a', time: at('2026-01-01T09:00:00Z'), version: '1.0.0' },
  ];
  const plan = (existing: string[], history = commits, changelog = example) =>
    planReleases({
      name: 'heroui-editor',
      published,
      changelog: changelogReleases(changelog),
      commits: history,
      existing: new Set(existing),
    });

  test('covers usable versions only, at the commit npm got them from', () => {
    expect(usableVersions(published)).toEqual(['1.0.0', '1.1.0']);
    expect(
      plan([]).releases.map(({ tag, target, latest }) => [tag, target, latest])
    ).toEqual([
      ['v1.0.0', 'b', false],
      ['v1.1.0', 'c', true],
    ]);
  });

  test('a second run has nothing to do', () => {
    const tags = plan([]).releases.map(({ tag }) => tag);
    expect(plan(tags)).toEqual({ releases: [], problems: [] });
  });

  test('finds the commit when the public repository was updated late', () => {
    const late = commits.map((commit) => ({
      ...commit,
      time: commit.time + 86_400,
    }));
    expect(plan(['v1.0.0'], late).releases[0].target).toBe('c');
  });

  test('says what is missing instead of publishing empty notes', () => {
    expect(plan(['v1.0.0'], commits, '## 1.0.0\n\n- First.')).toEqual({
      releases: [],
      problems: ['CHANGELOG.md has nothing about 1.1.0'],
    });
  });

  test('puts what one notices first and folds the full list', () => {
    const [newer, older] = changelogReleases(example);
    expect(releaseNotes('heroui-editor', newer)).toBe(
      '- Tables are faster.\n\n```bash\nnpm install heroui-editor@1.1.0\n```\n\n<details>\n<summary>All changes</summary>\n\n### Fixed\n\n- `<Editor>` renders {twice} <no> more.\n\n</details>\n'
    );
    expect(releaseNotes('heroui-editor', older)).not.toContain('<details>');
  });
});
