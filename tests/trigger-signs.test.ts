import { afterEach, describe, expect, test } from 'bun:test';
import { LinkNode } from '@lexical/link';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  createEditor,
  KEY_ENTER_COMMAND,
  KEY_ESCAPE_COMMAND,
  PASTE_TAG,
  HISTORIC_TAG,
  type LexicalCommand,
  type LexicalEditor,
} from 'lexical';
import { Heading1 } from 'lucide-react';
import { IMPORT_TAG, SEED_TAG } from '../src/editor-history.ts';
import { spellHangul } from '../src/hangul.ts';
import { canFollow } from '../src/menu-session-rules.ts';
import { filterSlashItems } from '../src/slash-menu-items.ts';
import { slashMenuRule } from '../src/slash-menu-rule.ts';
import { suggestionMenuRule } from '../src/suggestion-menu-rule.ts';
import { suggest } from '../src/suggestions.ts';
import { claimTrigger } from '../src/trigger-claims.ts';
import { TriggerMenuController } from '../src/trigger-menu-controller.ts';
import {
  matchTriggerText,
  type TriggerMenuMatch,
} from '../src/trigger-menu-match.ts';
import type { SuggestionMenuDefinition } from '../src/trigger-menu-types.ts';

let dispose = () => {};
afterEach(() => dispose());

function setup(custom: readonly SuggestionMenuDefinition[] = []) {
  const editor = createEditor({
    nodes: [LinkNode],
    onError(error) {
      throw error;
    },
  });
  const insert = (text: string) => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) selection.insertText(text);
  };
  const slash = slashMenuRule(
    [
      { id: 'h1', label: '标题', hint: '', icon: Heading1, run: () => {} },
      { id: 'ul', label: '列表', hint: '', icon: Heading1, run: () => {} },
    ],
    ({ label }) => insert(`<${label}>`),
    '插入'
  );
  const mentions = [{ id: 'm', name: '小林' }];
  const suggestions = suggestionMenuRule({ emoji: true, mentions }, '建议');
  const controller = new TriggerMenuController(
    editor,
    [...custom, slash, suggestions],
    'menu'
  );
  dispose = controller.subscribe(() => {});
  return { editor, controller };
}

/** A line with the caret at its end. A second text gets its own format. */
function write(editor: LexicalEditor, ...texts: string[]) {
  editor.update(
    () => {
      const line = $createParagraphNode();
      const nodes = texts.map((text) => $createTextNode(text));
      if (nodes.length > 1) nodes[0].toggleFormat('bold');
      $getRoot()
        .clear()
        .append(line.append(...nodes));
      nodes.at(-1)?.selectEnd();
    },
    { discrete: true }
  );
}

const textOf = (editor: LexicalEditor) =>
  editor.read(() => $getRoot().getTextContent());

const press = <T>(editor: LexicalEditor, command: LexicalCommand<T>) =>
  editor.update(
    () =>
      void editor.dispatchCommand(command, {
        preventDefault() {},
        stopPropagation() {},
      } as T),
    { discrete: true }
  );

test('pasted or restored signs do not open menus, even with another letter', () => {
  for (const sign of ['／', '、', '；', '：', '：smile', '＠'])
    for (const tag of [PASTE_TAG, HISTORIC_TAG, IMPORT_TAG, SEED_TAG]) {
      const { editor, controller } = setup();
      editor.update(
        () =>
          $getRoot()
            .append($createParagraphNode().append($createTextNode(sign)))
            .selectEnd(),
        { discrete: true, tag }
      );
      expect(controller.getSnapshot()).toBeNull();
      // Firefox starts composition between the sign and the first Chinese word.
      const composing = editor.isComposing;
      editor.isComposing = () => true;
      controller.refresh();
      editor.isComposing = composing;
      editor.update(
        () => {
          const s = $getSelection();
          if ($isRangeSelection(s))
            s.insertText(sign === '＠' ? '小' : sign === '：' ? 's' : ' ');
        },
        { discrete: true }
      );
      expect(controller.getSnapshot()).toBeNull();
      write(editor, '／');
      expect(controller.getSnapshot()).not.toBeNull();
      dispose();
    }
});

test('search uses both Chinese scripts alongside the current labels', () => {
  for (const [word, id] of [
    ['代码', 'code'],
    ['代碼', 'code'],
    ['程式碼', 'code'],
    ['標題', 'h1'],
    ['清單', 'check'],
    ['清单', 'check'],
    ['提示塊', 'callout'],
    ['表格', 'table'],
    ['code', 'code'],
  ]) {
    expect(filterSlashItems(word).map((item) => item.id)).toContain(id);
  }
  for (const word of ['笑', '微笑', 'smile'])
    expect(suggest('：' + word, { emoji: true })[0]?.icon).toBe('😊');
});

describe('what a Chinese input method types for a key', () => {
  test('、 and ／ open the slash menu like /, and choosing removes them', () => {
    for (const sign of ['/', '、', '／']) {
      const { editor, controller } = setup();
      write(editor, sign);
      expect(controller.getSnapshot()?.items).toHaveLength(2);
      write(editor, `${sign}标`);
      expect(controller.getSnapshot()?.match.query).toBe('标');
      press(editor, KEY_ENTER_COMMAND);
      expect([sign, textOf(editor)]).toEqual([sign, '<标题>']);
      dispose();
    }
  });

  test('after a space only what was typed goes', () => {
    const { editor, controller } = setup();
    write(editor, '先看这里 、列');
    expect(controller.getSnapshot()?.items[0]?.title).toBe('列表');
    press(editor, KEY_ENTER_COMMAND);
    expect(textOf(editor)).toBe('先看这里 <列表>');
    write(editor, '粗体', ' 、列');
    press(editor, KEY_ENTER_COMMAND);
    expect(textOf(editor)).toBe('粗体 <列表>');
    // Two wide spaces are how a Chinese paragraph is indented.
    write(editor, '\u3000\u3000、标');
    press(editor, KEY_ENTER_COMMAND);
    expect(textOf(editor)).toBe('<标题>');
  });
});

describe('signs that are only punctuation', () => {
  test('inside a sentence they open nothing', () => {
    const { editor, controller } = setup();
    for (const line of [
      '苹果、',
      '苹果、梨',
      '他说：',
      '注意：笑',
      '一／',
      '很长的一句话，中间有苹果、梨、桃',
    ]) {
      write(editor, line);
      expect([line, controller.getSnapshot()]).toEqual([line, null]);
    }
    write(editor, '粗体', '、');
    expect(controller.getSnapshot()).toBeNull();
    // `/` needs a space in front of it as well.
    write(editor, 'one/');
    expect(controller.getSnapshot()).toBeNull();
  });

  test('Escape and going on writing leave the sign in the text', () => {
    const { editor, controller } = setup();
    write(editor, '、');
    press(editor, KEY_ESCAPE_COMMAND);
    expect(controller.getSnapshot()).toBeNull();
    expect(textOf(editor)).toBe('、');
    write(editor, '、没有这个块');
    expect(controller.getSnapshot()).toBeNull();
    expect(textOf(editor)).toBe('、没有这个块');
  });
});

describe('the other menus', () => {
  test('＠ and ： find people and emoji', () => {
    const { editor, controller } = setup();
    write(editor, '请 ＠小');
    press(editor, KEY_ENTER_COMMAND);
    expect(textOf(editor)).toBe('请 @小林 ');
    // Nobody writes a space before a name in Chinese.
    for (const line of ['请@小', '你好，＠小', '谢谢（@小']) {
      write(editor, line);
      expect([line, controller.getSnapshot()?.items.length]).toEqual([line, 1]);
    }
    for (const line of ['mail@小', 'a.b-@小', '请:微笑', '好：微笑']) {
      write(editor, line);
      expect([line, controller.getSnapshot()]).toEqual([line, null]);
    }
    write(editor, '好的 ：wave');
    press(editor, KEY_ENTER_COMMAND);
    expect(textOf(editor)).toBe('好的 👋');
    // A menu of the page answers both ways to write the character.
    const release = claimTrigger(editor, '@');
    write(editor, '＠小');
    expect(controller.getSnapshot()).toBeNull();
    release();
  });

  test('menus of the host take them too, and their own trigger comes first', () => {
    const menu = (trigger: string): SuggestionMenuDefinition => ({
      trigger,
      items: () => [],
      allowedPrefixes: null,
    });
    const menus = [menu('/'), menu(':'), menu('@'), menu('#')];
    const read = (text: string) =>
      matchTriggerText(text, menus)?.menu.trigger ?? '';
    expect(['、a', '／a', 'x ：a', '请＠a'].map((text) => read(text))).toEqual([
      '/',
      '/',
      ':',
      '@',
    ]);
    expect(['苹果、a', '他说：a', '＃a'].map((text) => read(text))).toEqual([
      '',
      '',
      '',
    ]);
    const own = [menu('/'), menu('、')];
    expect(matchTriggerText('、a', own)?.menu.trigger).toBe('、');
    expect(
      matchTriggerText('a 、b', [{ ...menu('/'), startOfLine: true }])
    ).toBeNull();
  });
});

describe('other languages', () => {
  const opens = async (...texts: string[]) => {
    const { editor, controller } = setup();
    write(editor, ...texts);
    await Promise.resolve();
    const items = controller.getSnapshot()?.items.map(({ title }) => title);
    dispose();
    return items;
  };

  test('Japanese: ； opens the slash menu, ・ is for lists, @ follows ー', async () => {
    expect(await opens('；')).toEqual(['标题', '列表']);
    expect(await opens('・')).toBeUndefined();
    expect(await opens('メンバー＠')).toHaveLength(1);
    expect(await opens('メンバー@小')).toHaveLength(1);
  });

  test('French: a colon after its space waits for a letter', async () => {
    expect(await opens('Voici la liste :')).toBeUndefined();
    expect(await opens('Voici la liste\u00a0:')).toBeUndefined();
    expect(await opens('Bravo :wave')).toHaveLength(1);
    expect((await opens(':'))?.length).toBeGreaterThan(5);
  });

  test('Spanish: people after ¿ and ¡', async () => {
    expect(await opens('¿@小')).toHaveLength(1);
    expect(await opens('correo@小')).toBeUndefined();
  });
});

describe('Korean', () => {
  test('is found by what the keyboard shows on the way to a word', () => {
    const items = ['제목', '표', '번호 목록'].map((label) => ({
      id: label,
      label,
      hint: '',
      icon: Heading1,
      run: () => {},
    }));
    const found = (query: string) =>
      filterSlashItems(query, items).map(({ label }) => label);
    for (const typed of ['ㅈ', '제', '젬', '제모', '제목'])
      expect(found(typed)).toContain('제목');
    expect(found('ㅍ')).toEqual(['표']);
    expect(found('목로')).toEqual(['번호 목록']);
    expect(found('제밥')).toEqual([]);
    const people = [{ id: '1', name: '김민수' }];
    expect(suggest('@기', { mentions: people })).toHaveLength(1);
    expect(suggest('@김밍', { mentions: people })).toHaveLength(0);
  });

  test('double vowels and final pairs are the keys they are typed with', () => {
    expect(spellHangul('값')).toBe('ㄱㅏㅂㅅ');
    expect(spellHangul('과')).toBe('ㄱㅗㅏ');
    expect(spellHangul('ㅘㅄ')).toBe('ㅗㅏㅂㅅ');
    expect(spellHangul('Tee 표')).toBe('Tee ㅍㅛ');
  });

  test('a menu follows the syllable that is still open, not pinyin', () => {
    const { editor, controller } = setup();
    write(editor, '/标题');
    expect(controller.getSnapshot()).not.toBeNull();
    editor._compositionKey = 'x';
    const match = { text: '/제' } as TriggerMenuMatch;
    expect(canFollow(editor, match)).toBe(true);
    expect(canFollow(editor, { ...match, text: '/biao' })).toBe(false);
    expect(canFollow(editor, { ...match, text: '/みだし' })).toBe(false);
  });
});
