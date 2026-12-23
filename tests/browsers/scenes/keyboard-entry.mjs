import { ok, same } from '../editor-page.mjs';

const text = (value) => ({ type: 'text', version: 1, text: value });
const part = (type, children, data) => ({
  type,
  version: 1,
  ...data,
  children,
});

/** Blocks with buttons of their own before the first word. */
const documents = {
  buttons: part('link-buttons', [
    part('link-button', [text('Reserve')], { href: '/docs', look: 'main' }),
  ]),
  steps: part('steps', [
    part('step', [
      part('heading', [text('Pick up gloves')], { tag: 'h3' }),
      part('paragraph', [text('They hang in the shed.')]),
    ]),
  ]),
};

export const entries = Object.entries(documents).map(([block, first]) => ({
  id: `enter-${block}`,
  title: `文档以${block === 'steps' ? '步骤' : '按钮组'}开头，Tab 进来就能写`,
  only: (browser) => !browser.touch,
  async run(t) {
    await t.open({
      blocks: [block],
      document: { root: { ...part('root', [first]), direction: null } },
      layout: 'page',
      props: { blockHandle: false, toolbar: false },
    });
    // The text starts below what is on screen, after a field.
    await t.page.evaluate(() => {
      const gap = document.createElement('div');
      gap.style.height = '150vh';
      document.getElementById('app').before(gap);
      const field = document.createElement('input');
      gap.before(field);
      field.focus();
    });
    await t.press('Tab');
    ok(
      await t.editor.evaluate((root) => {
        const { top } = getSelection().getRangeAt(0).getBoundingClientRect();
        return document.activeElement === root && top > 0 && top < innerHeight;
      }),
      'the caret is not in view'
    );
    await t.type('Now ');
    const said = await t.editor.innerText();
    ok(/Now (Reserve|Pick up gloves)/.test(said), `typed into "${said}"`);
    same(await t.page.evaluate(() => getSelection().anchorOffset), 4, 'caret');
  },
}));
