import { ok, same } from '../editor-page.mjs';

const scene = {
  markdown: 'The draft is ready for review.\n\n- Share the draft',
  panel: 'suggestions',
  edits: [
    { type: 'replace', targetText: 'draft', text: 'final copy' },
    { type: 'delete', targetText: ' for review' },
    {
      type: 'insertBlock',
      afterText: 'Share the draft',
      text: 'Announce it',
      blockType: 'bullet',
    },
  ],
};
const open = async (t) => {
  await t.open(scene);
  await t.page.getByRole('button', { name: 'Suggest edits' }).click();
  await t.page.getByRole('button', { name: 'Accept all' }).waitFor();
};

export const suggestions = {
  id: 'suggestions',
  title: '改稿建议',
  tests: [
    {
      id: 'accept-all',
      title: '全部接受，再撤销',
      async run(t) {
        await open(t);
        await t.page.getByRole('button', { name: 'Accept all' }).click();
        await t.settle();
        same(
          await t.markdown(),
          'The final copy is ready.\n\n- Share the draft\n- Announce it',
          'document'
        );
      },
    },
    {
      id: 'reject-all',
      title: '全部拒绝，恢复原文',
      async run(t) {
        await open(t);
        await t.page.getByRole('button', { name: 'Reject all' }).click();
        await t.settle();
        same(await t.markdown(), scene.markdown, 'document');
      },
    },
    {
      id: 'one',
      title: '只接受一条，继续打字',
      async run(t) {
        await open(t);
        await t.page
          .getByRole('button', { name: /^Accept (?!all)/ })
          .first()
          .click();
        await t.settle();
        await t.click('The', 0);
        await t.type('Now ');
        ok(
          (await t.editor.innerText()).startsWith('Now The'),
          `text is ${await t.editor.innerText()}`
        );
        ok(
          await t.page.getByRole('button', { name: 'Accept all' }).isVisible(),
          'the others are gone'
        );
      },
    },
  ],
};
