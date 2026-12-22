import {
  caretIn,
  dialog,
  menu,
  selectLine,
  slash,
  tableMenu,
} from './moves.mjs';

/** Toolbars, menus and dialogs. */
export const menuSteps = {
  toolbar: {
    async run(t) {
      await caretIn(t, 'p');
    },
  },
  tooltip: {
    async run(t) {
      await caretIn(t, 'p');
      await t.button(t.l.formats.bold).hover();
      await t.stays(t.page.getByRole('tooltip'));
    },
  },
  'block-type': {
    run: (t) =>
      menu(
        t,
        t.page.getByRole('button', { name: t.l.commands.blockType }).first()
      ),
  },
  insert: { run: (t) => menu(t, t.button(t.l.writing.insert)) },
  'font-family': {
    run: (t) =>
      menu(
        t,
        t.page.getByRole('button', { name: t.l.writing.fontFamily }).first()
      ),
  },
  'font-size': {
    run: (t) =>
      menu(
        t,
        t.page.getByRole('button', { name: t.l.writing.fontSize }).first()
      ),
  },
  color: { run: (t) => menu(t, t.button(t.l.writing.textColor)) },
  highlight: { run: (t) => menu(t, t.button(t.l.writing.highlightColor)) },
  'more-tools': { run: (t) => t.button(t.l.toolbar.more).click() },
  outline: {
    async run(t) {
      await t.button(t.l.toolbar.more).click();
      await t.button(t.l.outline.label).click();
    },
  },
  slash: {
    scene: { empty: true },
    height: 1500,
    async run(t) {
      await t.editor.click();
      await t.keys.type('/');
      await t.stays(t.page.getByRole('option'));
    },
  },
  'slash-empty': {
    scene: { empty: true },
    async run(t) {
      await t.editor.click();
      await t.keys.type('/zzqq');
      await t.stays(t.page.getByText(t.l.writing.noResults));
    },
  },
  selection: { run: selectLine },
  'block-menu': {
    async run(t) {
      await t.editor.locator('p').first().hover();
      await menu(t, t.button(t.l.writing.blockActions));
    },
  },
  'turn-into': {
    async run(t) {
      await t.editor.locator('p').first().hover();
      await menu(t, t.button(t.l.writing.blockActions), t.l.writing.turnInto);
    },
  },
  'list-numbering': {
    async run(t) {
      await t.editor.locator('ol li').first().click({ button: 'right' });
      await t.line(t.l.list.numbering).click();
      await t.stays(t.page.getByRole('dialog'));
    },
  },
  'table-size': { run: (t) => t.button(t.l.table.insert).click() },
  'table-menu': { run: tableMenu() },
  'table-row': { run: tableMenu('row') },
  'table-column': { run: tableMenu('column') },
  'table-width': { run: tableMenu('width') },
  'table-whole': { run: tableMenu('label') },
  'table-align': { run: tableMenu('alignment') },
  'table-color': { run: tableMenu('background') },
  link: {
    async run(t) {
      await selectLine(t);
      await t.page
        .getByRole('toolbar', { name: t.l.selectionToolbar.label })
        .getByRole('button', { name: t.l.commands.link, exact: true })
        .click();
    },
  },
  find: {
    async run(t) {
      await t.button(t.l.commands.findReplace).click();
      await t.keys.type('2026');
      await t.button(t.l.find.toggleReplace).click();
    },
  },
  'find-nothing': {
    async run(t) {
      await t.button(t.l.commands.findReplace).click();
      await t.keys.type('zzqq');
    },
  },
  callout: {
    scene: { empty: true },
    async run(t) {
      await slash(t, t.l.slash.callout);
      await t.button(t.l.callout.change).first().click();
    },
  },
  card: { scene: { empty: true }, run: (t) => slash(t, t.l.slash.card) },
  collapsible: {
    scene: { empty: true },
    run: (t) => slash(t, t.l.slash.collapsible),
  },
  date: dialog('date'),
  ruby: dialog('ruby'),
  poll: dialog('poll'),
  review: dialog('review'),
  dictation: dialog('dictation'),
  equation: dialog('equation'),
  embed: {
    scene: { empty: true },
    async run(t) {
      await dialog('embed').run(t);
      await t.keys.type('https://example.com');
      await t.keys.press('Enter');
    },
  },
  emoji: dialog('emoji'),
  'emoji-typed': {
    scene: { empty: true },
    async run(t) {
      await t.editor.click();
      await t.keys.type(':smi');
      await t.stays(t.page.getByRole('option'));
    },
  },
};
