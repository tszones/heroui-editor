import { ok, same } from '../editor-page.mjs';
import { focused } from '../screen-reader.mjs';
import { handleChecks } from './shortcuts-handle.mjs';

const three = 'one\n\ntwo\n\nthree';

const open = async (t, markdown = three) => {
  await t.open({ markdown, props: { blockHandle: true } });
  await t.caretAtEnd();
};
/** Types over the selected blocks, which shows what was selected. */
const left = async (t) => {
  await t.press('Delete');
  return t.markdown();
};

/** Selects the last block and presses the key once. */
const select = (rest) => async (t, keys) => {
  for (const [index, key] of keys.entries()) {
    await open(t);
    await t.press('Escape', ...(rest[index].first ?? []), key);
    same(await left(t), rest[index].left, `after ${key} and Delete`);
  }
};

/** Shortcuts for whole blocks, from the text and with blocks selected. */
export const blockChecks = {
  blocks: {
    ...handleChecks,
    async 'Move up or down'(t, [up, down]) {
      await open(t);
      await t.press(up);
      same(await t.markdown(), 'one\n\nthree\n\ntwo', up);
      await t.press(down);
      same(await t.markdown(), three, down);
    },
    async Duplicate(t, [key]) {
      await open(t, 'one');
      await t.press(key);
      same(await t.markdown(), 'one\n\none', key);
    },
    async 'Open the block menu'(t, [key]) {
      await open(t);
      await t.press(key);
      await t.page.getByRole('menuitem').first().waitFor();
    },
    async 'Focus the handle'(t, [key]) {
      await open(t);
      await t.press(key);
      same(await focused(t), 'button Block actions', key);
    },
    async 'Select the block'(t, [key]) {
      await open(t);
      await t.press(key);
      same(await left(t), 'one\n\ntwo', key);
    },
    'Select the previous / next block': select([
      { left: 'one\n\nthree' },
      { first: ['ArrowUp', 'ArrowUp'], left: 'one\n\nthree' },
    ]),
    async 'Select the block in the next column'(t, keys) {
      await open(t, '');
      await t.type('/two columns');
      await t.page.getByRole('option').first().waitFor();
      await t.press('Enter');
      await t.type('left');
      await t.press('Tab');
      await t.type('right');
      const [toLeft, toRight] = keys;
      await t.press('Escape', toLeft, toRight, toLeft, 'Enter');
      await t.type('!');
      ok((await t.markdown()).includes('left!'), `${toLeft} did not move`);
    },
    'Select the first / last block': select([
      { left: 'two\n\nthree' },
      { first: ['Home'], left: 'one\n\ntwo' },
    ]),
    async 'Select more or fewer blocks'(t, [more, fewer]) {
      await open(t);
      await t.press('Escape', more, more, fewer);
      same(await left(t), 'one', 'after Delete');
    },
    async 'Select all blocks'(t, keys) {
      await open(t);
      await t.press('Escape', keys[t.browser.apple ? 0 : 1]);
      same(await left(t), '', 'after Delete');
    },
    async 'Nest / unnest list items'(t, [nest, unnest]) {
      await open(t, '- one\n- two');
      await t.press('Escape', nest);
      same(await t.markdown(), '- one\n    - two', nest);
      await t.press(unnest);
      same(await t.markdown(), '- one\n- two', unnest);
    },
    async 'Delete the blocks'(t, keys) {
      for (const key of keys) {
        await open(t);
        await t.press('Escape', key);
        same(await t.markdown(), 'one\n\ntwo', key);
      }
    },
    async 'Return to the text, or write below an image'(t, [key]) {
      await open(t);
      await t.press('Escape', key);
      await t.type('!');
      same(await t.markdown(), `${three}!`, key);
    },
    async 'Leave the editor'(t, [key]) {
      await open(t);
      await t.press('Escape', key);
      same(await focused(t), 'group Document', key);
    },
  },
};
