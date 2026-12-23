import { documented } from '../documented-keys.mjs';
import { ok, same } from '../editor-page.mjs';
import { focused, listen, said, walk } from '../screen-reader.mjs';
import { blockChecks } from './shortcuts-blocks.mjs';
import { fillWindow, toggleSection } from './shortcuts-handle.mjs';
import { imageChecks } from './shortcuts-images.mjs';

const text = 'textbox Document';
const after = 'textarea Plain text';

const heading56 =
  'Heading 5 and 6, when [`headingLevels`](/docs/blocks#heading-levels) has them';

const wholeWindow =
  'Fill the window, with [`fullscreen`](/docs/editor#full-screen)';

const open = async (t, markdown, props) => {
  await t.open({ markdown, props });
  await t.caretAtEnd();
};
const table = '| a | b |\n| --- | --- |\n| c | d |';
const caretText = (t) =>
  t.page.evaluate(() => getSelection().anchorNode.textContent);

const chosen = (t) =>
  t.page.locator('[role=option][aria-selected=true]').innerText();

/** Opens the emoji menu and returns what it offers first. */
async function emoji(t) {
  await t.open({ markdown: 'one', panel: 'emoji' });
  await t.caretAtEnd();
  await t.type(' :hea');
  await t.page.getByRole('option').first().waitFor();
  return chosen(t);
}

/** Selects the last word and presses the keys. */
const onWord = (expected) => async (t, keys) => {
  await open(t, 'one two');
  // The keys that select a word depend on the system under the browser.
  await t.select('two');
  await t.press(...keys);
  same(await t.markdown(), expected, 'document');
};

/**
 * One check for every row on the keyboard shortcuts page. Each gets the keys
 * from the page, so the page cannot name a key that does nothing.
 * `tests/shortcuts-page.test.mjs` finds rows without a check.
 */
export const checks = {
  'moving-around': {
    async 'Leave the text'(t, [next, back]) {
      await open(t, '```js\ncode\n```\n\nEnd');
      same(await walk(t, next), [after], next);
      same(await walk(t, back), [text], back);
      ok((await walk(t, back))[0].startsWith('button'), 'not in the toolbar');
    },
    async 'Go to the toolbar'(t, [key]) {
      await open(t, 'Text');
      same(await walk(t, key), ['button Block type: Text'], key);
    },
    async 'Go back to the text'(t, [key]) {
      await open(t, 'Text');
      await t.press(`${t.mod}+f`, key);
      same(await focused(t), text, 'after find');
    },
    [wholeWindow]: fillWindow,
  },
  'inline-formatting': {
    Bold: onWord('one **two**'),
    Italic: onWord('one *two*'),
    async Underline(t, [key]) {
      await open(t, 'one');
      await t.press(key);
      same(
        await t.mainToolbarButton('Underline').getAttribute('aria-pressed'),
        'true',
        'underline'
      );
    },
    Strikethrough: onWord('one ~~two~~'),
    'Inline code': onWord('one `two`'),
    async Link(t, [key]) {
      await open(t, 'one');
      await t.press(key);
      same(await focused(t), 'textbox Link URL', key);
    },
  },
  undo: {
    async Undo(t, [key]) {
      await open(t, 'one');
      await t.press('Enter', key);
      same(await t.blocks(), ['one'], key);
    },
    async Redo(t, keys) {
      for (const key of keys) {
        await open(t, 'one');
        await t.press('Enter', `${t.mod}+z`, key);
        same((await t.blocks()).length, 2, key);
      }
    },
  },
  'block-type': {
    async Text(t, keys) {
      for (const key of keys) {
        await open(t, '# one');
        await t.press(key);
        same(await t.markdown(), 'one', key);
      }
    },
    async 'Heading 1 to 4'(t, keys) {
      await open(t, 'one');
      await pressLevels(t, keys);
    },
    async [heading56](t, keys) {
      await open(t, 'one', { headingLevels: [5, 6] });
      await pressLevels(t, keys);
    },
  },
  ...blockChecks,
  ...imageChecks,
  lists: {
    async 'Nest the list item'(t, [key]) {
      await open(t, '- one\n- two');
      await t.press(key);
      same(await t.markdown(), '- one\n    - two', key);
    },
    async 'Unnest the list item'(t, [key]) {
      await open(t, '- one\n    - two');
      await t.press(key);
      same(await t.markdown(), '- one\n- two', key);
    },
  },
  checklists: {
    async 'Go to the checkbox, from the start of its line'(t, [key]) {
      await open(t, '- [ ] one');
      await t.press('Home');
      same(await walk(t, key), ['checkbox one'], key);
    },
    async 'Check or uncheck'(t, [key]) {
      await open(t, '- [ ] one');
      await walk(t, 'Home', 'ArrowLeft', key);
      same(await t.markdown(), '- [x] one', 'checked');
      await t.press(key);
      same(await t.markdown(), '- [ ] one', 'unchecked');
    },
    async 'Go to the previous / next checkbox'(t, [up, down]) {
      await open(t, '- [ ] one\n- [ ] two');
      await walk(t, 'Home', 'ArrowLeft');
      same(await walk(t, up, down), ['checkbox one', 'checkbox two'], 'moves');
    },
    async 'Go back to the text'(t, [key]) {
      await open(t, '- [ ] one');
      same((await walk(t, 'Home', 'ArrowLeft', key))[2], text, key);
    },
  },
  'tables-columns-and-code': {
    'Open or close the collapsible section': toggleSection,
    async 'Next / previous cell'(t, [next, back]) {
      await open(t, table);
      await t.click('c', 1);
      await t.press(next);
      same(await caretText(t), 'd', next);
      await t.press(back);
      same(await caretText(t), 'c', back);
    },
    async 'Add a row, in the last cell'(t, [key]) {
      await open(t, table);
      await t.click('d', 1);
      await t.press(key);
      await t.type('e');
      ok((await t.markdown()).endsWith('| c | d |\n| e |  |'), key);
    },
    async 'Select cells'(t, keys) {
      const from = { Up: 'c', Down: 'a', Left: 'b', Right: 'a' };
      for (const key of keys) {
        await open(t, table);
        await t.click(from[key.replace(/.*Arrow/, '')], 1);
        // The first press selects this cell, the second the one beside it.
        await listen(t);
        await walk(t, key, key);
        await t.page.waitForTimeout(400);
        const size = /Up|Down/.test(key) ? '2 by 1' : '1 by 2';
        same((await said(t)).at(-1), `Selected cells: ${size}`, key);
      }
    },
    async 'Empty the selected cells'(t, keys) {
      for (const key of keys) {
        await open(t, table);
        await t.click('a', 1);
        await walk(t, 'Shift+ArrowDown', 'Shift+ArrowDown', key);
        same(await t.markdown(), '|  | b |\n| --- | --- |\n|  | d |', key);
      }
    },
    async 'Open the table menu'(t, keys) {
      await open(t, table);
      await t.click('a', 1);
      await t.press(keys[t.browser.apple ? 0 : 1]);
      await t.page.getByRole('menuitem', { name: 'Column width' }).waitFor();
    },
    async 'Next / previous column'(t, [next, back]) {
      await open(t, '');
      await t.type('/two columns');
      await t.page.getByRole('option').first().waitFor();
      await t.press('Enter');
      await t.type('left');
      await t.press(next);
      await t.type('right');
      await t.press(back);
      same(await caretText(t), 'left', back);
    },
    async 'Go to the text, from the title of a card or section'(t, [key]) {
      await open(t, '');
      await t.type('/collapsible');
      await t.page.getByRole('option').first().waitFor();
      await t.press('Enter');
      await t.type('title');
      await t.press(key);
      await t.type('text');
      same(await caretText(t), 'text', key);
      await t.press('Shift+Tab');
      same(await caretText(t), 'title', `${key}, then Shift+Tab`);
    },
    async 'Indent / unindent a line of code'(t, [next, back]) {
      await open(t, '```js\ncode\n```');
      await t.press('Home', next);
      same(await t.markdown(), '```js\n\tcode\n```', next);
      await t.press(back);
      same(await t.markdown(), '```js\ncode\n```', back);
    },
    async 'Write below the code, at its end when nothing follows'(t, [key]) {
      await open(t, '```js\ncode\n```');
      await t.press('End', key);
      await t.type('below');
      same(await t.markdown(), '```js\ncode\n```\n\nbelow', key);
    },
  },
  'search-and-replace': {
    async 'Next / previous match'(t, [next, back]) {
      for (const key of [next, back]) {
        await open(t, 'a one\n\na two\n\na three');
        await t.press(`${t.mod}+f`);
        await t.type('a ');
        await t.press(key, 'Escape');
        await t.type('X');
        const at = key === next ? 'Xtwo' : 'Xthree';
        ok((await t.markdown()).includes(at), `${key} did not find ${at}`);
      }
    },
    async 'Close the find bar and select the match in the text'(t, [key]) {
      await open(t, 'one two');
      await t.press(`${t.mod}+f`);
      await t.type('one');
      await t.press(key);
      same([await focused(t), await t.selectedText()], [text, 'one'], key);
    },
    async 'Select the search text again'(t, keys) {
      await open(t, 'one two');
      await t.press(`${t.mod}+f`);
      await t.type('one');
      await t.press(keys[t.browser.apple ? 0 : 1]);
      await t.type('two');
      const field = t.page.getByRole('textbox', { name: 'Find' });
      same(await field.inputValue(), 'two', 'search text');
    },
  },
  panels: {
    async 'Move to the next / previous open panel, then back to the text'(
      t,
      keys
    ) {
      for (const key of keys) {
        await t.open({ markdown: 'one', panel: 'notes' });
        await t.caretAtEnd();
        same(await walk(t, key, key), ['button Note', text], key);
      }
    },
    async 'Close the open menu, then the panel, and return to the text'(
      t,
      [key]
    ) {
      await open(t, 'one');
      await t.press('Alt+F10', 'Enter');
      await t.page.getByRole('menu').first().waitFor();
      await t.press(key);
      await t.page.getByRole('menu').first().waitFor({ state: 'hidden' });
      await t.press(key, key);
      same(await focused(t), text, key);
    },
  },
  'slash-menu': {
    async 'Move through the results'(t, [down, up]) {
      await open(t, '');
      await t.type('/head');
      await t.page.getByRole('option').first().waitFor();
      const first = await chosen(t);
      await t.press(down);
      ok((await chosen(t)) !== first, `${down} did not move`);
      await t.press(up);
      same(await chosen(t), first, up);
    },
    async 'Choose the highlighted block'(t, [key]) {
      await open(t, '');
      await t.type('/heading 2');
      await t.page.getByRole('option').first().waitFor();
      await t.press(key);
      await t.type('one');
      same(await t.markdown(), '## one', key);
    },
    async 'Close the menu'(t, [key]) {
      await open(t, '');
      await t.type('/head');
      await t.page.getByRole('option').first().waitFor();
      await t.press(key);
      same(await t.page.getByRole('option').count(), 0, 'options');
    },
  },
  'menus-that-open-while-typing': {
    async 'Move through the results'(t, [key]) {
      const first = await emoji(t);
      // The page says "Arrow keys".
      same(key, 'Arrowkeys', 'keys');
      await t.press('ArrowDown');
      ok((await chosen(t)) !== first, 'Arrow Down did not move');
      await t.press('ArrowUp');
      same(await chosen(t), first, 'Arrow Up');
    },
    async 'Insert the highlighted one'(t, keys) {
      for (const key of keys) {
        await emoji(t);
        await t.press(key);
        ok(!(await t.markdown()).includes(':'), `${key} kept the typed text`);
        same(await t.page.getByRole('option').count(), 0, 'options');
      }
    },
    async 'Close the menu and keep the typed text'(t, [key]) {
      await emoji(t);
      await t.press(key);
      same(await t.page.getByRole('option').count(), 0, 'options');
      same(await t.markdown(), 'one :hea', 'document');
    },
  },
  'toolbar-access': {
    async 'Previous / next control'(t, [left, right]) {
      await open(t, 'one');
      const [first, second, again] = await walk(t, 'Alt+F10', right, left);
      ok(first !== second, `${right} did not move`);
      same(again, first, left);
    },
    async 'First / last control'(t, [home, end]) {
      await open(t, 'one');
      const [first, last, again] = await walk(t, 'Alt+F10', end, home);
      ok(first !== last, `${end} did not move`);
      same(again, first, home);
    },
    async 'Close the tooltip, then go back to the text'(t, [key]) {
      await open(t, 'one');
      await t.press('Alt+F10', key);
      if ((await focused(t)) !== text) await t.press(key);
      same(await focused(t), text, key);
    },
  },
};

/** The key says which level it sets. */
async function pressLevels(t, keys) {
  for (const key of keys) {
    await t.press(key);
    same(await t.markdown(), `${'#'.repeat(Number(key.at(-1)))} one`, key);
  }
}

const idOf = (action) => action.toLowerCase().replace(/[^a-z\d]+/g, '-');

export const shortcuts = {
  id: 'shortcuts',
  title: '快捷键页上的每一行',
  tests: Object.entries(checks).flatMap(([section, rows]) =>
    Object.entries(rows).map(([action, check]) => ({
      id: `${section}-${idOf(action)}`,
      title: `快捷键页：${action}`,
      only: (browser) => !browser.touch,
      run: (t) => check(t, documented(section, action, t.browser.apple)),
    }))
  ),
};
