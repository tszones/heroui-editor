import { ok, same } from '../editor-page.mjs';

const scene = {
  markdown: 'The draft is ready for review.\n\nSecond line.',
  props: { comments: true, commentAuthor: 'Mina' },
  panel: 'comments',
};

async function add(t, text, comment) {
  await t.select(text);
  await t.toolbar.getByRole('button', { name: 'Comment' }).click();
  await t.page.getByRole('textbox', { name: 'Write a comment' }).waitFor();
  await t.type(comment);
  await t.press('Enter');
}

export const comments = {
  id: 'comments',
  title: '评论',
  tests: [
    {
      id: 'add',
      title: '选字、写评论、发出，接着打字',
      async run(t) {
        await t.open(scene);
        await add(t, 'draft', 'Which one?');
        const panel = t.page
          .getByRole('complementary', { name: 'Comments' })
          .or(t.page.getByRole('region', { name: 'Comments' }));
        await panel.getByText('Which one?').waitFor();
        await t.click('Second line', 11);
        await t.type(' ok');
        ok((await t.markdown()).includes('Second line ok'), await t.markdown());
      },
    },
    {
      id: 'reply',
      title: '回复评论，点评论跳到原文',
      async run(t) {
        await t.open(scene);
        await add(t, 'draft', 'Which one?');
        const reply = t.page.getByRole('textbox', { name: 'Reply' });
        if (!(await reply.isVisible()))
          await t.page.getByText('Which one?').click();
        await reply.click();
        await t.type('The second');
        await t.press('Enter');
        await t.page.getByText('The second').waitFor();
        await t.page.getByRole('button', { name: /^Go to comment/ }).click();
        await t.settle();
        const anchor = await t.page.evaluate(
          () => getSelection().anchorNode?.textContent ?? ''
        );
        same(anchor, 'draft', 'the caret is in the commented text');
      },
    },
    {
      id: 'edit-inside',
      title: '在有评论的字里面打字，评论还在',
      async run(t) {
        await t.open(scene);
        await add(t, 'draft', 'Which one?');
        await t.click('draft', 3);
        await t.type('X');
        ok(
          (await t.markdown()).startsWith('The draXft is'),
          await t.markdown()
        );
        ok(
          await t.page.getByText('Which one?').isVisible(),
          'the comment is gone'
        );
      },
    },
  ],
};
