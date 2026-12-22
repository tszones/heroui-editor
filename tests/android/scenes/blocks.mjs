import { ok, same, wait } from '../editor-phone.mjs';

const doc = {
  markdown: 'Alpha\n\nBeta\n\nGamma',
  props: { blockHandle: true },
};
const handle = 'button[aria-label^="Block actions"]';
const rows = '[role="menuitem"], [role="option"]';

/** The handle beside the block one is in, in screen points. */
async function grip(t, text) {
  await t.tapText(text, 2);
  const box = await t.box(handle);
  ok(box, 'there is no handle');
  return t.phone.toScreen(
    (box.left + box.right) / 2,
    (box.top + box.bottom) / 2
  );
}

export const blocks = {
  id: 'blocks',
  title: '块手柄',
  tests: [
    {
      id: 'menu',
      title: '点手柄，菜单整个看得见、每行够手指点，选完接着能打字',
      async run(t) {
        await t.open(doc);
        const { x, y } = await grip(t, 'Beta');
        await t.phone.tap(x, y);
        await t.phone.until(
          (rows) => Boolean(document.querySelector(rows)),
          rows
        );
        await t.still();
        const [sheet, view] = [await t.box('[role="dialog"]'), await t.view()];
        ok(sheet, 'the menu did not open');
        ok(
          sheet.top >= view.top - 1 && sheet.bottom <= view.bottom + 1,
          `the menu is at ${sheet.top}–${sheet.bottom}, one sees ${view.top}–${view.bottom}`
        );
        const low = await t.page(
          (rows) =>
            [...document.querySelectorAll(rows)]
              .map((row) => [row.textContent, row.getBoundingClientRect()])
              .filter(([, { height }]) => height > 0 && height < 43.5)
              .map(([name, { height }]) => `${name} ${Math.round(height)}`),
          rows
        );
        same(low, [], 'rows lower than 44px');
        const at = await t.page((rows) => {
          const row = [...document.querySelectorAll(rows)].find((row) =>
            row.textContent.startsWith('Duplicate')
          );
          row.scrollIntoView({ block: 'nearest' });
          const { left, top, width, height } = row.getBoundingClientRect();
          return [left + width / 2, top + height / 2];
        }, rows);
        await t.phone.tapPage(...at);
        await wait(700);
        same(await t.markdown(), 'Alpha\n\nBeta\n\nBeta\n\nGamma', 'document');
        await t.tapText('Gamma', 5);
        await t.type(' ok');
        same(
          await t.markdown(),
          'Alpha\n\nBeta\n\nBeta\n\nGamma ok',
          'after typing'
        );
      },
    },
    {
      id: 'drag',
      title: '按住手柄再拖，段落换位置，正文不会被选中',
      async run(t) {
        await t.open(doc);
        const { x, y } = await grip(t, 'Alpha');
        await t.phone.sh(
          `input motionevent DOWN ${x} ${y}; sleep 0.5; input motionevent MOVE ${x} ${y}`
        );
        // Selecting a block puts the keyboard away and the page slides back.
        await t.still();
        const to = await t.point('Gamma', 2);
        const below = to.y + Math.round(10 * t.keyboard.unit);
        const steps = [
          `MOVE ${to.x} ${Math.round((y + below) / 2)}`,
          `MOVE ${to.x} ${below}`,
          `MOVE ${to.x} ${below}`,
          `UP ${to.x} ${below}`,
        ];
        await t.phone.sh(
          steps.map((step) => `input motionevent ${step}`).join('; sleep 0.4; ')
        );
        await wait(900);
        same(await t.markdown(), 'Beta\n\nGamma\n\nAlpha', 'document');
        same(await t.selected(), '', 'selected text');
      },
    },
  ],
};
