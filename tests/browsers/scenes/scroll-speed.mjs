import { ok } from '../editor-page.mjs';
import { measurePlainPage, measureScroll, tooSlow } from '../scroll-frames.mjs';

/** About a hundred screens of a phone. */
const long = { sections: 190, layout: 'page' };
const rounds = 3;

const focusText = (t) =>
  t.editor.evaluate((root) => {
    root.focus();
    const words = root.querySelector('p');
    getSelection().setBaseAndExtent(words, 0, words, 0);
  });
const selectText = (t) =>
  t.editor.evaluate((root) => {
    root.focus();
    getSelection().selectAllChildren(root.querySelector('p'));
  });

/** One quick round is enough: something else may have slowed down the others. */
async function scrollsWell(t, scene, prepare) {
  let problem = null;
  for (let round = 0; round < rounds; round += 1) {
    await t.open(scene);
    await prepare?.(t);
    // The toolbar moves to the keyboard, or opens, before the page scrolls.
    await t.page.waitForTimeout(700);
    const frames = await measureScroll(t.page, { seconds: 4 });
    // Once at the start and once if the page comes to rest in between.
    ok(frames.searches <= 24, `${frames.searches} searches for a header`);
    const plain = await measurePlainPage(t.page, { seconds: 2 });
    problem = tooSlow(frames, plain);
    if (!problem) return;
  }
  ok(false, problem);
}

const speed = (id, title, scene, prepare) => ({
  id,
  title,
  // Slowing down the processor and counting on it takes Chrome for itself.
  alone: true,
  only: (browser) => browser.touch && Boolean(browser.ime),
  run: (t) => scrollsWell(t, scene, prepare),
});

export const scrollSpeed = {
  id: 'scroll-speed',
  title: '手机上滑动的速度',
  tests: [
    speed('reading', '一百屏的文档，只是读', long),
    speed('caret', '一百屏的文档，光标在里面', long, focusText),
    speed('selection', '一百屏的文档，选中了一段', long, selectText),
    speed('outline', '一百屏的文档，带目录', {
      ...long,
      panels: ['outline-tree'],
    }),
    speed(
      'fixed',
      '编辑器有固定高度',
      { ...long, layout: 'fixed' },
      selectText
    ),
  ],
};
