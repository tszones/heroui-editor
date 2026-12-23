import { ok, same } from '../editor-page.mjs';
import { framesDuring, quantile, waitsFor, watchSpeed } from '../speed.mjs';
import { copiedSheet, sheetCells } from '../spreadsheet.mjs';

const BIG = [300, 12];
const SMALL = [10, 12];
/** Ms in which a key is drawn, or no more of them than this many times a small table. */
const QUICK = 32;
const RATIO = 1.5;
const ROUNDS = 3;

const kinds = {
  big: { table: BIG },
  small: { table: SMALL },
  text: { text: BIG },
};

/** The same steps in turns, because the machine is not equally busy all the time. */
async function openAll(t, names, scene = {}) {
  const pages = {};
  for (const name of names) {
    const page = await t.page.context().newPage();
    await watchSpeed(page);
    const query = new URLSearchParams({
      scene: JSON.stringify({ layout: 'page', ...kinds[name], ...scene }),
    });
    await page.goto(`${t.base}/?${query}`);
    const place = page.locator(
      kinds[name].table ? 'main tr:nth-child(5) > *' : 'main p'
    );
    await place.first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    pages[name] = page;
  }
  return pages;
}

/** A cell in the middle, or the paragraph in the middle, in view. */
async function middle(page, across = 6) {
  const cell = await page.evaluateHandle((column) => {
    const rows = document.querySelectorAll('main tr');
    const lines = document.querySelectorAll('main [role=textbox] > p');
    const row = rows[Math.floor(rows.length / 2)];
    const target = row?.children[column] ?? lines[Math.floor(lines.length / 2)];
    target.scrollIntoView({ block: 'center', inline: 'center' });
    return target;
  }, across);
  return cell.asElement();
}

const centerOf = async (element) => {
  const { x, y, width, height } = await element.boundingBox();
  return { x: x + width / 2, y: y + height / 2, width, height };
};

/** Every step returns the waits of one kind of event. */
const steps = {
  async typing({ page }) {
    await (await middle(page)).click();
    return waitsFor(page, 'keydown', () =>
      page.keyboard.type('some new words', { delay: 60 })
    );
  },
  /** Pulls a selection over a few cells, or over a few lines of text. */
  async selecting({ page }) {
    const from = await centerOf(await middle(page));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    const waits = await waitsFor(page, 'pointermove', async () => {
      for (let i = 1; i <= 12; i++) {
        await page.mouse.move(from.x + i * 12, from.y + i * 9);
        await page.waitForTimeout(20);
      }
    });
    await page.mouse.up();
    return waits;
  },
  /** The button below a row, or Enter in a paragraph. */
  async adding({ page }) {
    const target = await middle(page);
    if (await target.evaluate((element) => element.tagName === 'P')) {
      await target.click();
      return waitsFor(page, 'keydown', () => page.keyboard.press('Enter'));
    }
    const { x, y } = await centerOf(target);
    await page.mouse.move(x, y);
    const button = page.locator('[data-table-insert=row]').last();
    await button.waitFor();
    const at = await centerOf(button);
    await page.mouse.move(at.x, at.y);
    return waitsFor(page, 'pointerup', () => page.mouse.click(at.x, at.y));
  },
  async undoing({ page, mod }) {
    await (await middle(page)).click();
    await page.keyboard.type('x');
    return waitsFor(page, 'keydown', () => page.keyboard.press(`${mod}+z`));
  },
  /** The end of a column follows the pointer, and is saved on release. */
  async resizing({ page }) {
    const { x, y, width } = await centerOf(await middle(page));
    const edge = x + width / 2;
    await page.mouse.move(edge - 1, y);
    await page.locator('[data-table-resize]').waitFor();
    await page.mouse.down();
    const waits = await waitsFor(page, 'pointermove', async () => {
      for (let i = 1; i <= 12; i++) {
        await page.mouse.move(edge + i * 3, y);
        await page.waitForTimeout(20);
      }
    });
    const release = await waitsFor(page, 'pointerup', () => page.mouse.up());
    return [...waits, ...release];
  },
  async scrolling({ page }) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(600, 500);
    return framesDuring(page, async () => {
      for (let i = 0; i < 40; i++) await page.mouse.wheel(0, 120);
    });
  },
};

/** Takes a step on every page in turns and notes how long each one took. */
async function compare(t, title, step, names, scene) {
  const pages = await openAll(t, names, scene);
  const all = Object.fromEntries(names.map((name) => [name, []]));
  for (let round = 0; round < ROUNDS; round++)
    for (const [name, page] of Object.entries(pages)) {
      await page.bringToFront();
      all[name].push(...(await steps[step]({ page, mod: t.mod })));
    }
  const tell = (share) =>
    names
      .map((name) => `${name} ${Math.round(quantile(all[name], share))}`)
      .join(', ');
  t.notes.push(`${title}, ms: half within ${tell(0.5)}; 95% ${tell(0.95)}`);
  return all;
}

function quickEnough(all, beside) {
  const [big, other] = [all.big, all[beside]].map((one) => quantile(one, 0.95));
  ok(
    big <= Math.max(QUICK, other * RATIO),
    `95% within ${Math.round(big)} ms, and ${Math.round(other)} ms in ${beside}`
  );
}

const everything = ['big', 'small', 'text'];
/** Safari has one window, and these need three pages. */
const desktop = ({ touch, jobs }) => !touch && jobs !== 1;

/** Pastes a sheet of a spreadsheet program into the empty document. */
const pasteSheet = (t, sheet) =>
  waitsFor(t.page, 'paste', () =>
    t.editor.evaluate((root, data) => {
      const clipboardData = new DataTransfer();
      for (const [type, value] of Object.entries(data))
        clipboardData.setData(type, value);
      const event = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
      });
      // Firefox leaves out what is given to the constructor.
      Object.defineProperty(event, 'clipboardData', { value: clipboardData });
      root.dispatchEvent(event);
    }, sheet)
  );

/**
 * A table of 300 rows beside a small one and beside the same words as plain
 * text. What counts is how they compare, as no machine is equally fast twice.
 */
export const tableSpeed = {
  id: 'table-speed',
  title: '大表格的速度',
  alone: true,
  onRequest: true,
  tests: [
    {
      id: 'typing',
      title: '在 300 行的表中间连续打字',
      async run(t) {
        quickEnough(await compare(t, 'key', 'typing', everything), 'small');
      },
    },
    ...Object.entries({
      selecting: '在 300 行的表里拖选格子',
      undoing: '在 300 行的表里撤销',
      resizing: '在 300 行的表里拖列宽',
      adding: '在 300 行的表里加行',
    }).map(([id, title]) => ({
      id,
      title,
      run: (t) =>
        compare(t, id, id, id === 'resizing' ? ['big', 'small'] : everything),
    })),
    {
      id: 'scrolling',
      title: '上下滚动 300 行的表',
      async run(t) {
        quickEnough(await compare(t, 'frame', 'scrolling', everything), 'text');
      },
    },
    {
      id: 'reading',
      title: '在只读页面里滚动 300 行的表',
      async run(t) {
        const scene = { reader: true };
        quickEnough(
          await compare(t, 'frame', 'scrolling', everything, scene),
          'text'
        );
      },
    },
    {
      id: 'pasting',
      title: '粘贴 1000 行 10 列，马上撤销',
      async run(t) {
        await watchSpeed(t.page);
        await t.open({ layout: 'page' });
        await t.clickStart();
        const [paste] = await pasteSheet(t, copiedSheet(1000, 10));
        const cells = await t.editor.evaluate((root) =>
          [...root.querySelectorAll('tr')].map((row) =>
            [...row.cells].map((cell) => cell.innerText.trim())
          )
        );
        same(cells, sheetCells(1000, 10), 'cells');
        const [undo] = await waitsFor(t.page, 'keydown', () =>
          t.page.keyboard.press(`${t.mod}+z`)
        ).then((waits) => waits.slice(-1));
        same(await t.editor.locator('tr').count(), 0, 'rows after undo');
        t.notes.push(
          `paste ${Math.round(paste)} ms, undo ${Math.round(undo)} ms`
        );
        ok(paste <= 3000, `the table took ${Math.round(paste)} ms`);
      },
    },
  ].map((test) => ({ ...test, only: desktop })),
};
