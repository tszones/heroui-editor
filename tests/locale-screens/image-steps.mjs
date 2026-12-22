import { file, menu, pickFile, picture, slash } from './moves.mjs';

/** Images and files. */
export const imageSteps = {
  image: { run: picture },
  'image-width': {
    async run(t) {
      await picture(t);
      await menu(
        t,
        t.page.getByRole('button', { name: t.l.image.resize }).last()
      );
    },
  },
  'image-alt': {
    async run(t) {
      await picture(t);
      await t.button(t.l.image.altLabel).click();
    },
  },
  'image-link': {
    async run(t) {
      await picture(t);
      await t.page
        .getByRole('toolbar', { name: t.l.image.toolbar })
        .getByRole('button', { name: t.l.commands.link, exact: true })
        .click();
      await t.keys.type('javascript:1');
      await t.keys.press('Enter');
    },
  },
  'image-replace': {
    async run(t) {
      await picture(t);
      await t.button(t.l.image.replace).click();
    },
  },
  'image-caption': {
    async run(t) {
      await picture(t);
      await t.button(t.l.image.caption).click();
    },
  },
  'image-dialog': {
    scene: { empty: true },
    async run(t) {
      await slash(t, t.l.slash.image);
      await t.shown(t.page.getByRole('dialog'));
      await t.page
        .getByRole('textbox', { name: t.l.image.urlLabel })
        .fill('nope');
      await t.keys.press('Enter');
    },
  },
  'image-uploading': {
    scene: { empty: true },
    async run(t) {
      await slash(t, t.l.slash.image);
      await pickFile(
        t,
        () =>
          t.page.getByRole('dialog').getByText(t.l.image.chooseFile).click(),
        file('a.png', 'image/png', t.picture)
      );
      await t.page
        .getByRole('dialog')
        .getByRole('button', { name: t.l.image.insert, exact: true })
        .click();
    },
  },
  'file-failed': {
    scene: { empty: true, upload: 'fails' },
    async run(t) {
      await pickFile(
        t,
        () => slash(t, t.l.slash.file),
        file('notes.pdf', 'application/pdf')
      );
      await t.shown(t.page.getByText(t.l.files.failed));
    },
  },
  'file-uploading': {
    scene: { empty: true },
    run: (t) =>
      pickFile(
        t,
        () => slash(t, t.l.slash.file),
        file('notes.pdf', 'application/pdf')
      ),
  },
  uploads: {
    scene: { panel: 'upload-list', empty: true, upload: 'fails' },
    async run(t) {
      await imageSteps['image-uploading'].run(t);
      await t.shown(t.page.getByText(t.l.upload.failed));
    },
  },
};
