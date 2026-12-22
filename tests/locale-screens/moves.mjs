/** Moves the steps of every surface share. */
export const file = (name, mimeType, buffer = Buffer.from('%')) => ({
  name,
  mimeType,
  buffer,
});

export const caretIn = (t, tag) => t.editor.locator(tag).first().click();
export const selectLine = async (t) => {
  await t.editor.locator('p').first().click({ clickCount: 3 });
  await t.shown(
    t.page.getByRole('toolbar', { name: t.l.selectionToolbar.label })
  );
};
export const slash = async (t, label) => {
  // A window as long as the menu, so nothing scrolls away from the pointer.
  const size = t.page.viewportSize();
  await t.page.setViewportSize({ ...size, height: 1900 });
  await t.editor.click();
  await t.keys.type('/');
  await t.shown(t.page.getByRole('option'));
  await t.page
    .getByRole('option')
    .filter({ has: t.page.getByText(label, { exact: true }) })
    .first()
    .click();
  await t.page.setViewportSize(size);
};
/** Opens the menu of a button and walks through its submenus. */
export const menu = async (t, button, ...names) => {
  await button.click();
  await t.stays(t.page.getByRole('menu'));
  for (const name of names) await t.line(name).click();
};
export const tableMenu =
  (...path) =>
  async (t) => {
    await caretIn(t, 'td');
    await menu(
      t,
      t.button(t.l.table.actions),
      ...path.map((key) => t.l.table[key] ?? t.l.commands[key])
    );
  };
export const picture = async (t) => {
  await t.editor.locator('img').first().click();
  await t.shown(t.page.getByRole('toolbar', { name: t.l.image.toolbar }));
};
export const pickFile = async (t, open, chosen) => {
  const [chooser] = await Promise.all([
    t.page.waitForEvent('filechooser'),
    open(),
  ]);
  await chooser.setFiles(chosen);
};
export const dialog = (id) => ({
  scene: { empty: true },
  async run(t) {
    await slash(t, t.l.writing[id]);
    await t.stays(t.page.getByRole('dialog'));
  },
});
export const comment = async (t, text) => {
  await selectLine(t);
  await t.page
    .getByRole('toolbar', { name: t.l.selectionToolbar.label })
    .getByRole('button', { name: t.l.comments.add, exact: true })
    .click();
  await t.page
    .getByRole('textbox', { name: t.l.comments.placeholder })
    .fill(text);
};
export const post = (t) => t.button(t.l.comments.post).click();
export const phone = { width: 390, touch: true };
