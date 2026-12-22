import {
  choose,
  createChecks,
  focused,
  handle,
  launchEngine,
  readDoc,
  readJson,
  same,
  settle,
} from './block-actions-support.mjs';
import { drop, grab, over } from './block-drag-support.mjs';
import { doc, expectSelected, mod, press } from './block-selection-support.mjs';
import { assert } from './support.mjs';

const { check, finish } = createChecks(await launchEngine());

const three = 'Beta | One | Two';
const selectThree = async (page, content) => {
  await content.getByText('Beta').click();
  await press(page, 'Escape', 'Shift+ArrowDown', 'Shift+ArrowDown');
  await expectSelected(page, three, 'three blocks');
};
const fromMenu = async (page, ...path) => {
  await press(page, `${mod}+/`);
  await choose(page, ...path);
  await focused(page);
};
const top = async (page, rows) =>
  (await readDoc(page)).split('\n').slice(0, rows).join('\n');

const steps = {
  convert: async ({ page }) => {
    await fromMenu(page, 'Turn into', 'Heading 2');
    same(
      await top(page, 5),
      'Alpha\n## Beta\n## One\n- Deep\n## Two',
      'converted'
    );
  },
  color: async ({ page }) => {
    await fromMenu(page, 'Color', 'Green');
    const colored = (await readJson(page)).match(/color: ?[^"]*success/g);
    assert(colored?.length >= 3, `all three are green: ${colored}`);
  },
  copy: async ({ page }) => {
    const before = await readDoc(page);
    await press(page, `${mod}+c`, `${mod}+v`);
    const rows = (await readDoc(page)).split('\n').length;
    same(rows, before.split('\n').length + 3, 'pasted below');
  },
  drag: async ({ page, content }) => {
    const pasted = content.getByText('Two').last();
    await press(page, 'Escape', 'Shift+ArrowUp', 'Shift+ArrowUp');
    await expectSelected(page, three, 'the pasted blocks');
    const start = await grab(page, pasted);
    await over(page, start, content.getByText('Alpha'), { x: 0.98 });
    await drop(page);
    same(
      await top(page, 7),
      '<sideBySide>\n  |\n    Alpha\n  |\n    ## Beta\n    ## One\n    ## Two',
      'beside Alpha'
    );
  },
  remove: async ({ page }) => {
    await press(page, 'Delete');
    same(await top(page, 2), 'Alpha\n## Beta', 'the column goes away');
  },
};

// WebKit on Linux keeps nothing but plain text, for any copy.
const engines = ['chromium', 'firefox'];
await check(
  'every operation on three blocks',
  { doc, engines },
  async (opened) => {
    const { page, content } = opened;
    await selectThree(page, content);
    const states = [await readJson(page)];
    for (const run of Object.values(steps)) {
      await run(opened);
      states.push(await readJson(page));
    }
    const last = states.pop();
    const names = Object.keys(steps);
    for (const [index, state] of states.entries().toArray().reverse()) {
      await press(page, `${mod}+z`);
      same(await readJson(page), state, `undo ${names[index]}`);
    }
    await expectSelected(page, three, 'the first selection is back');
    for (const _ of names) await press(page, `${mod}+Shift+z`);
    same(await readJson(page), last, 'redo all of them');
    assert((await handle(page).count()) < 2, 'one handle');
  }
);

const columns = (layout, ...names) =>
  [`<${layout}>`, ...names.flatMap((name) => ['  |', `    ${name}`])].join(
    '\n'
  );
const layouts = [
  columns('columns', 'A', 'B'),
  columns('columns', 'C', 'D', 'E'),
  columns('sideBySide', 'F', 'G', 'H', 'I', 'J'),
  columns('sideBySide', 'K', 'L'),
].join('\n');

await check('columns through HTML', { doc: layouts }, async ({ page }) => {
  await page.evaluate(() => window.blocks.throughHtml());
  await settle(page);
  same(await readDoc(page), layouts, 'the same columns');
});

await finish();
