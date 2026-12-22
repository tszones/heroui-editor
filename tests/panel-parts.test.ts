import { expect, test } from 'bun:test';
import { createEditor } from 'lexical';
import { emojiItems, searchEmoji } from '../src/emoji-data.ts';
import { claimTrigger, isTriggerClaimed } from '../src/trigger-claims.ts';

test('emoji are found by English and Chinese words', () => {
  expect(searchEmoji(emojiItems, 'smile').map(({ id }) => id)).toContain('😊');
  expect(searchEmoji(emojiItems, '笑').length).toBeGreaterThan(0);
  expect(searchEmoji(emojiItems, 'nothing-like-this')).toEqual([]);
});

test('a trigger is free again when the last menu lets go', () => {
  const editor = createEditor();
  const first = claimTrigger(editor, '@');
  const second = claimTrigger(editor, '@');
  first();
  expect(isTriggerClaimed(editor, '@')).toBe(true);
  second();
  expect(isTriggerClaimed(editor, '@')).toBe(false);
});
