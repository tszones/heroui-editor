/** What the checks of the blocks in the registry have in common. */
import assert from 'node:assert/strict';
import {
  open as openPage,
  page,
  read,
  until,
} from './defined-block-support.mjs';

export const open = (query = '') => openPage(query, 'block-items');
export const press = async (...keys) => {
  for (const key of keys) await page.keyboard.press(key);
};
export const reader = page.getByRole('region', { name: 'Reader' });

/** `steps[step[# One | text]]`: short enough to compare. */
const outline = (nodes) =>
  nodes
    .map(({ type, text, children = [] }) => {
      if (type === 'text') return text;
      if (type === 'paragraph') return outline(children) || '-';
      if (type === 'heading') return `# ${outline(children)}`.trim();
      return `${type}[${outline(children)}]`;
    })
    .join(' | ');
export const shape = async () => outline(await read());
export const expectShape = async (wanted) => {
  try {
    await until(async () => (await shape()) === wanted, 'shape');
  } catch {
    assert.equal(await shape(), wanted);
  }
};
/** Undoes up to a shape. A slow computer cuts one word into several steps. */
export const undoTo = async (wanted, limit) => {
  for (let step = 0; step < limit; step += 1) {
    await press('Control+z');
    if ((await shape()) === wanted) return;
  }
  assert.equal(await shape(), wanted);
};
