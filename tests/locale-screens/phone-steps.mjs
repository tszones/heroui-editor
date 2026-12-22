import { imageSteps } from './image-steps.mjs';
import { caretIn, phone, picture, tableMenu } from './moves.mjs';

/** The same surfaces under a finger. */
export const phoneSteps = {
  'phone-toolbar': {
    ...phone,
    async run(t) {
      await caretIn(t, 'p');
    },
  },
  'phone-block-menu': {
    ...phone,
    async run(t) {
      await caretIn(t, 'p');
      await t.button(t.l.writing.blockActions).first().click();
    },
  },
  'phone-image': { ...phone, run: picture },
  'phone-image-more': {
    ...phone,
    async run(t) {
      await picture(t);
      await t.button(t.l.image.more).click();
    },
  },
  'phone-image-failed': {
    ...phone,
    scene: { empty: true, upload: 'fails' },
    async run(t) {
      await imageSteps['image-uploading'].run(t);
      await t.shown(t.page.getByText(t.l.image.uploadFailed));
    },
  },
  'phone-table': { ...phone, run: tableMenu() },
  'phone-find': {
    ...phone,
    async run(t) {
      await caretIn(t, 'p');
      await t.keys.press('Control+f');
      await t.page.waitForTimeout(300);
      await t.keys.type('2026');
      await t.button(t.l.find.toggleReplace).click();
    },
  },
};
