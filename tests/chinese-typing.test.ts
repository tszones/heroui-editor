import { expect, test } from 'bun:test';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { $isListNode, registerList } from '@lexical/list';
import { $convertToMarkdownString } from '@lexical/markdown';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  BLUR_COMMAND,
  COMPOSITION_END_TAG,
  HISTORIC_TAG,
  KEY_ENTER_COMMAND,
  PASTE_TAG,
  REDO_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import { setAllowedBlocks } from '../src/block-access.ts';
import {
  checkListRules,
  codeRules,
  headingRules,
  linkRules,
  listRules,
  quoteRules,
  registerMarkdown,
} from '../src/block-markdown.ts';
import { $createCodeNode } from '@lexical/code-core';
import { $createHorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { watchEarlyTyping } from '../src/early-typing.ts';
import { setAllowedFormats } from '../src/format-access.ts';
import { registerTyping } from '../src/lane-shortcuts.ts';
import { letteredListRule } from '../src/list-numbering-rule.ts';
import { typingRules } from '../src/markdown-limits.ts';
import { markdownTransformers } from '../src/markdown-transformers.ts';
import { fullEditor } from './reader-editor.ts';

const kits = [
  ...checkListRules,
  ...headingRules,
  ...listRules,
  ...quoteRules,
  ...codeRules,
  ...linkRules,
];
function writer(blocks = false, seed = '', limited = false) {
  const editor = fullEditor();
  registerList(editor);
  registerHistory(editor, createEmptyHistoryState(), 0);
  editor.update(
    () => {
      const p = $createParagraphNode();
      if (seed) p.append($createTextNode(seed));
      $getRoot().clear().append(p).selectEnd();
    },
    { discrete: true }
  );
  if (limited) {
    setAllowedBlocks(editor, []);
    setAllowedFormats(editor, []);
  } else
    watchEarlyTyping(editor, {
      code: $createCodeNode,
      divider: blocks ? undefined : $createHorizontalRuleNode,
    }).finish();
  const rules = markdownTransformers.filter(
    (rule) => !('dependencies' in rule) || editor.hasNodes(rule.dependencies)
  );
  if (blocks) registerMarkdown(editor, limited ? [] : kits, new Set());
  else
    registerTyping(editor, typingRules(editor, [...rules, letteredListRule]));
  const insert = (value: string, tag?: string) =>
    editor.update(
      () => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) throw new Error('missing caret');
        selection.insertText(value);
      },
      { discrete: true, tag }
    );
  const type = (value: string) => {
    for (const char of value) insert(char);
  };
  const enter = () => editor.dispatchCommand(KEY_ENTER_COMMAND, null);
  const markdown = () => editor.read(() => $convertToMarkdownString(rules));
  const kind = () =>
    editor.read(() => {
      const first = $getRoot().getFirstChildOrThrow();
      return $isListNode(first) ? first.getListType() : first.getType();
    });
  const text = () => editor.read(() => $getRoot().getTextContent());
  return { editor, insert, type, enter, kind, text, markdown };
}

for (const block of [false, true]) {
  const name = block ? 'BlockEditor' : 'Editor';
  for (const [marker, kind] of [
    ['＃', 'heading'],
    ['#＃', 'heading'],
    ['>', 'quote'],
    ['＞', 'quote'],
    ['》', 'quote'],
    ['－', 'bullet'],
    ['＊', 'bullet'],
    ['＋', 'bullet'],
    ['１．', 'number'],
    ['1。', 'number'],
    ['2、', 'number'],
    ['【】', 'check'],
    ['［ｘ］', 'check'],
    ['【　】', 'check'],
    ['－ 【Ｘ】', 'check'],
    ['｀｀｀ts', 'code'],
    ['···js', 'code'],
    ['```', 'code'],
  ]) {
    test(`${name} ${marker} accepts a space or a committed ideographic space`, () => {
      for (const space of [' ', '　']) {
        const t = writer(block);
        t.type(marker + space);
        expect(t.kind()).toBe(kind);
        t.type('正文');
        expect(t.text()).toBe('正文');
        const once = writer(block);
        once.insert(marker + space, COMPOSITION_END_TAG);
        expect(once.kind()).toBe(kind);
      }
    });
  }
  for (const marker of ['>', '＞', '》']) {
    test(`${name} leaves ${marker} and Enter to normal paragraph splitting`, () => {
      for (const limited of [false, true]) {
        const t = writer(block, '', limited);
        t.insert(marker, COMPOSITION_END_TAG);
        expect(t.enter()).toBe(false);
        expect(t.kind()).toBe('paragraph');
        expect(t.text()).toBe(marker);
      }
    });
  }
  for (const [input, out] of [
    ['＊字＊', '*字*'],
    ['＊＊字＊＊', '**字**'],
    ['＊＊＊字＊＊＊', '***字***'],
    ['＿字＿', '*字*'],
    ['＿＿字＿＿', '**字**'],
    ['＿＿＿字＿＿＿', '***字***'],
    ['～～字～～', '~~字~~'],
    ['〜〜甲〜〜', '~~甲~~'],
    ['*＊字＊*', '**字**'],
    ['＊＊字**', '**字**'],
    ['**字＊＊', '**字**'],
    ['｀字｀', '`字`'],
    ['·sum()·', '`sum()`'],
    ['【标题】（https://example.org/a）', '[标题](https://example.org/a)'],
    ['［原字］(https://example.org)', '[原字](https://example.org)'],
  ]) {
    test(`${name} ${input} exports standard syntax`, () => {
      for (const once of [false, true]) {
        const t = writer(block);
        if (once) t.insert(input, COMPOSITION_END_TAG);
        else t.type(input);
        expect(t.markdown()).toBe(out);
        t.type('后');
        expect(t.markdown()).toBe(out + '后');
      }
    });
  }
  test(`${name} an already closed ASCII pair keeps its meaning inside stars`, () => {
    const t = writer(block);
    t.type('＊*字*＊');
    expect(t.markdown()).toBe('＊*字*＊');
    expect(t.text()).toBe('＊字＊');
  });
  test(`${name} does not consume existing or pasted markers`, () => {
    for (const [old, end] of [
      ['＃', ' '],
      ['1。', '　'],
      ['【】', ' '],
      ['＊＊原文', '＊＊'],
      ['｀原文', '｀'],
      ['【原文】（https://example.org', '）'],
    ]) {
      for (const tag of [PASTE_TAG, HISTORIC_TAG, 'seed']) {
        const t = writer(block, tag === 'seed' ? old : '');
        if (tag !== 'seed') t.insert(old, tag);
        t.type(end);
        expect(t.kind()).toBe('paragraph');
        expect(t.text()).toBe(old + end);
      }
    }
  });
  test(`${name} loses eligibility when the writer leaves or restores text`, async () => {
    for (const [marker, tail] of [
      ['···', ' '],
      ['＃', '　'],
      ['＊＊原文', '＊＊'],
      ['【】', ' '],
    ]) {
      for (const reason of ['blur', 'history']) {
        const t = writer(block);
        t.insert(marker);
        if (reason === 'blur')
          t.editor.dispatchCommand(BLUR_COMMAND, {} as FocusEvent);
        else {
          t.editor.dispatchCommand(UNDO_COMMAND, undefined);
          await Promise.resolve();
          t.editor.dispatchCommand(REDO_COMMAND, undefined);
          await Promise.resolve();
        }
        t.type(tail);
        expect(t.kind()).toBe('paragraph');
        expect(t.text()).toBe(marker + tail);
      }
    }
  });
  test(`${name} preserves prose and unmatched signs`, () => {
    for (const input of [
      '张三·李四·王五',
      '等等··· ',
      '《书名》 ',
      '一、二、三',
      '1。原文',
      '１０：３０',
      '￥1.00',
      '【说明】（不是链接）',
      '—— ',
      '…… ',
      '－1 ',
      '＋86 ',
      'a＿b＿',
      '｀未完',
      '·John·',
      '·甲·',
      '！【字】（https://example.org）',
      '·张·',
      '【说明］ ',
      '周六、周日',
      '￥３．５',
      'https://host/path?a=1',
      '【网址】（普通文字）',
      '···正文 ',
      '···:js正文',
    ]) {
      const t = writer(block);
      t.type(input);
      expect(t.kind()).toBe('paragraph');
      expect(t.text()).toBe(input);
    }
  });
}

test('full-only numbering and highlight', () => {
  for (const start of ['ａ。', 'ｉ．', '（１）', '(１)', '一、']) {
    const t = writer();
    t.type(start + '　');
    expect(t.kind()).toBe('number');
  }
  const t = writer();
  t.type('＝＝重点＝＝');
  expect(t.markdown()).toBe('==重点==');
  const b = writer(true);
  b.type('＝＝重点＝＝');
  expect(b.text()).toBe('＝＝重点＝＝');
});

test('full-width divider needs a separate Enter', () => {
  const t = writer();
  t.type('－－－');
  expect(t.kind()).toBe('paragraph');
  expect(t.enter()).toBe(true);
  expect(t.kind()).toBe('horizontalrule');
});

test('limits still constrain full-width markers', () => {
  for (const marker of [
    '＃ ',
    '＞ ',
    '【】 ',
    '２． ',
    'ａ． ',
    '＊＊粗＊＊',
    '｀code｀',
    '＝＝字＝＝',
    '【字】（https://example.org）',
  ]) {
    const t = writer(false, '', true);
    t.type(marker);
    expect(t.kind()).toBe('paragraph');
    expect(t.text()).toBe(marker);
  }
});
