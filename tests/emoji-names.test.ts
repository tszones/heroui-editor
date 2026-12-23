import { describe, expect, test } from 'bun:test';
import { checkLocale } from '../scripts/locale-check.ts';
import { emojiIn, emojiItems, searchEmoji } from '../src/emoji-data.ts';
import { emojiNames as ar } from '../src/locales/ar-emoji.ts';
import { emojiNames as de } from '../src/locales/de-emoji.ts';
import { emojiNames as es } from '../src/locales/es-emoji.ts';
import { emojiNames as fr } from '../src/locales/fr-emoji.ts';
import { emojiNames as ja } from '../src/locales/ja-emoji.ts';
import { emojiNames as ko } from '../src/locales/ko-emoji.ts';
import { emojiNames as pt } from '../src/locales/pt-br-emoji.ts';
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
  expect(checkLocale('de', { locale: 'de' }).untranslated).not.toContain(
    'emojiNames'
  );
  expect(checkLocale('it', { locale: 'it' }).untranslated).toContain(
    'emojiNames'
  );
});

describe('the names from Unicode', () => {
  const official = { ar, de, es, fr, ja, ko, pt };
  const typed = [
    ['de', 'freu', '😂'],
    ['de', 'HERZ', '❤️'],
    ['fr', 'fusee', '🚀'],
    ['fr', 'cœur', '❤️'],
    ['es', 'corazon', '❤️'],
    ['pt', 'coracao', '❤️'],
    ['pt', 'coração', '❤️'],
    ['ja', 'ロケット', '🚀'],
    ['ja', '笑', '😂'],
    ['ko', '로켓', '🚀'],
    // Without the sign above the first letter, as most people write it.
    ['ar', 'احمر', '❤️'],
  ] as const;

  test.each(
    Object.entries(official)
  )('%s names each emoji once', (_, names) => {
    expect(Object.keys(names)).toEqual(emojiItems.map(({ id }) => id));
    const own = emojiIn(names).map(({ name }) => name);
    expect(new Set(own).size).toBe(own.length);
    expect(own.filter((name) => !name || name.includes(' '))).toEqual([]);
  });

  test.each(typed)('%s: %s finds %s', (language, query, id) => {
    const names = official[language];
    const ids = searchEmoji(emojiIn(names), query).map((item) => item.id);
    expect(ids).toContain(id);
    const menu = suggest(`:${query}`, { emoji: true, emojiNames: names });
    expect(menu.map(({ text }) => text)).toContain(id);
  });

  test('a menu asks for them, a mention does not', () => {
    let asked = 0;
    const askEmojiNames = () => {
      asked += 1;
    };
    suggest('@fe', { emoji: true, mentions: [], askEmojiNames });
    expect(asked).toBe(0);
    suggest(':fe', { emoji: true, askEmojiNames });
    expect(asked).toBe(1);
  });
});
