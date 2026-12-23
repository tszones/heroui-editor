import { describe, expect, test } from 'bun:test';
import { checkLocale } from '../scripts/locale-check.ts';
import { emojiIn, emojiItems, searchEmoji } from '../src/emoji-data.ts';
import { zhCN } from '../src/locales/zh-cn.ts';
import { zhTW } from '../src/locales/zh-tw.ts';
import { emojiList, suggest } from '../src/suggestions.ts';

const languages = [
  ['zh-CN', zhCN.emojiNames as Record<string, string>],
  ['zh-TW', zhTW.emojiNames as Record<string, string>],
] as const;

describe.each(languages)('emoji in %s', (_, names) => {
  const items = emojiIn(names);
  const found = (query: string) =>
    searchEmoji(items, query).map(({ id }) => id);

  test('each has a Chinese name of its own', () => {
    const own = items.map(({ name }) => name);
    expect(own.filter((name) => !/^\p{Script=Han}+$/u.test(name))).toEqual([]);
    expect(new Set(own).size).toBe(own.length);
    expect(emojiList.filter(([, text]) => !names[text])).toEqual([]);
  });

  test('the name comes first, then other words, also from inside a word', () => {
    expect(found('微笑')[0]).toBe('😊');
    expect(found('笑')[0]).toBe('😂');
    expect(found('笑')).toContain('😀');
    expect(found('泡')).toEqual(['💡']);
    expect(found('不')).toContain('👎');
  });

  test('the English names still find them', () => {
    expect(found('smile')).toContain('😊');
    expect(found('rocket')).toEqual(['🚀']);
  });

  test('the built-in menu shows and finds them too', () => {
    const sources = { emoji: true, emojiNames: names };
    expect(suggest(':微笑', sources)).toEqual([
      { label: '微笑', icon: '😊', text: '😊' },
    ]);
    expect(suggest('：微笑', sources)).toHaveLength(1);
    expect(suggest(':smile', sources)[0]?.label).toBe('微笑');
  });
});

test('in English nothing changes', () => {
  expect(emojiIn({})).toEqual([...emojiItems]);
  expect(suggest(':smi', { emoji: true })).toEqual([
    { label: ':smile:', icon: '😊', text: '😊' },
  ]);
});

test('a language file is told about names that no menu shows', () => {
  const names = { '😊': 'Lächeln', '🦖': 'Dino' };
  const report = checkLocale('de', { locale: 'de', emojiNames: names });
  expect(report.problems).toEqual(['emojiNames.🦖 is not in the emoji menu']);
  expect(report.untranslated).toContain('emojiNames.😀');
  expect(report.untranslated).not.toContain('emojiNames.😊');
  expect(checkLocale('de', { locale: 'de' }).untranslated).toContain(
    'emojiNames'
  );
});
