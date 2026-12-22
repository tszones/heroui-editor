import { same, selectedBlocks, settle } from './block-actions-support.mjs';

export const mod = 'Control';

export const press = async (page, ...keys) => {
  for (const key of keys) await page.keyboard.press(key);
  await settle(page);
};
export const expectSelected = async (page, names, label) =>
  same(await selectedBlocks(page), names, label);
export const highlights = (page) => page.locator('[data-block-selected]');
export const spoken = (page) =>
  page.locator('[data-editor-scroll] [aria-live="polite"]').textContent();

export const doc = `Alpha
Beta
- One
  - Deep
- Two
<columns>
  |
    Left
  |
    Middle
  |
    Right
<toggle> Title
  Inside
End`;
