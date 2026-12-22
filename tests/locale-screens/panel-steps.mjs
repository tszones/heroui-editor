import { caretIn, comment, file, post, selectLine } from './moves.mjs';

/** Comments, suggestions and the panels a project adds. */
export const panelSteps = {
  'comment-new': { run: (t) => comment(t, 'OK?') },
  comments: {
    scene: { side: 'comments' },
    height: 1050,
    async run(t) {
      await comment(t, 'OK?');
      await post(t);
      await t.shown(t.page.getByText('OK?').last());
    },
  },
  'comments-empty': {
    scene: { side: 'comments' },
    height: 1050,
    async run() {},
  },
  suggestions: {
    scene: {
      side: 'suggestions',
      markdown: 'One two three.\n\nFour five six.',
      edits: [
        { type: 'replace', targetText: 'two', text: '2' },
        { type: 'delete', targetText: ' five' },
      ],
    },
    async run(t) {
      await t.page.locator('#propose').click();
      await t.shown(t.button(t.l.diff.acceptAll));
    },
  },
  'suggestions-empty': {
    scene: { side: 'suggestions' },
    async run() {},
  },
  'code-options': {
    scene: { styled: true },
    async run(t) {
      await caretIn(t, 'code');
      await t.keys.press('Alt+F10');
      await t.stays(t.page.locator('[data-block-style-panel]'));
    },
  },
  'table-options': {
    scene: { styled: true },
    async run(t) {
      await caretIn(t, 'td');
      await t.keys.press('Alt+F10');
      await t.stays(t.page.locator('[data-block-style-panel]'));
    },
  },
  mention: {
    scene: { empty: true },
    async run(t) {
      await t.editor.click();
      await t.keys.type('@');
      await t.shown(t.page.getByRole('option'));
    },
  },
  'load-error': {
    scene: { props: { initialState: '{"root":1}' } },
    async run() {},
  },
  'over-limit': {
    scene: { empty: true, props: { maxLength: 5, statusBar: true } },
    async run(t) {
      await t.editor.click();
      await t.keys.type('One two three');
    },
  },
  status: {
    scene: { panel: 'status-line' },
    async run(t) {
      await t.editor.locator('p').first().click();
      await t.keys.type('a');
    },
  },
  'status-goal': { scene: { panel: 'status-goal' }, async run() {} },
  'empty-file': {
    scene: { panel: 'empty-file', empty: true },
    async run(t) {
      await t.page
        .locator('label input[type=file]')
        .first()
        .setInputFiles(file('a.pdf', 'application/pdf'));
      await t.stays(t.page.getByText(t.l.empty.wrongFile));
    },
  },
  'outline-panel': { scene: { panel: 'outline-tree' }, async run() {} },
  'outline-empty': {
    scene: { panel: 'outline-tree', empty: true },
    async run() {},
  },
  'emoji-panel': {
    scene: { panel: 'emoji-list', empty: true },
    async run(t) {
      await t.editor.click();
      await t.keys.type(':');
    },
  },
  'link-picker': {
    scene: { panel: 'link-picker' },
    async run(t) {
      await selectLine(t);
      await t.keys.press('Control+k');
      await t.shown(
        t.page.getByRole('combobox').or(t.page.getByRole('searchbox'))
      );
      await t.keys.type('zzqq');
    },
  },
  'link-card': {
    scene: { panel: 'link-card' },
    async run(t) {
      await t.editor.locator('a').first().hover();
      await t.shown(t.button(t.l.link.edit));
    },
  },
  'comment-panel': {
    scene: { panel: 'comment-sidebar' },
    async run(t) {
      await comment(t, 'OK?');
      await post(t);
      await t.shown(t.button(t.l.comments.resolve));
    },
  },
  'comments-resolved': {
    scene: { panel: 'comment-sidebar' },
    async run(t) {
      await panelSteps['comment-panel'].run(t);
      await t.button(t.l.comments.resolve).click();
      await t.page.getByRole('radio').nth(1).click({ force: true });
      await t.shown(t.button(t.l.comments.reopen));
    },
  },
  'find-panel': {
    scene: { panel: 'find-sidebar' },
    async run(t) {
      await t.button(t.l.commands.findReplace).click();
      await t.keys.type('e');
    },
  },
};
