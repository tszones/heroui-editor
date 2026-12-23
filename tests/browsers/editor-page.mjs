/** The files the editor asks for after its first paint. */
export const laterParts = [
  'writing',
  'document-parts',
  'panels',
  'link-input',
  'code-part',
  'code-layer',
  'file-view',
  'video-view',
  'file-uploads',
  'fullscreen-layer',
  'fullscreen-button',
  'heading-link-layer',
  'image-toolbar-default',
  'image-editing',
  'image-writing',
  'list-numbering-panel',
  'held-place',
];

/** Those files by address, built or not. */
const addressOf = (parts) =>
  new RegExp(String.raw`/(${parts.join('|')})(-[\w-]{8})?\.(js|tsx?)(\?|$)`);

/** What a scene can do with the page: real keys, a real pointer, and reading. */
export class EditorPage {
  /** @param {{ page: import('playwright').Page, browser: object, base: string }} options */
  constructor({ page, browser, base }) {
    this.page = page;
    this.browser = browser;
    this.base = base;
    this.touch = Boolean(browser.touch);
    /** What a scene measured, for the report. */
    this.notes = [];
    /** Command on Apple systems, Control elsewhere. */
    this.mod = browser.apple ? 'Meta' : 'Control';
    this.editor = page.getByRole('textbox', { name: 'Document' });
    this.toolbar = page.getByRole('toolbar', { name: 'Selection formatting' });
  }

  /** The browser's own composition, or a reason why it cannot be tested. */
  async ime() {
    if (!this.browser.ime)
      throw new CannotTest(
        this.browser.noIme ?? 'Playwright 的 WebKit 没有组字接口'
      );
    this.input ??= await this.browser.ime(this.page);
    return this.input;
  }

  async closeInput() {
    await this.input?.close().catch(() => {});
  }

  /** `source` is HTML beside the editor to copy from, like another web page. */
  async open({ source, ...scene } = {}) {
    const query = new URLSearchParams({ scene: JSON.stringify(scene) });
    // A page counts as loaded once nothing it asked for is missing.
    const waitUntil = scene.early ? 'commit' : 'load';
    await this.page.goto(`${this.base}/?${query}`, { waitUntil });
    await this.editor.waitFor();
    // Safari only has its fonts once the page counts as loaded.
    if (!scene.early) await this.page.evaluate(() => document.fonts.ready);
    if (source)
      await this.page.locator('#source').evaluate((box, html) => {
        box.append(document.createRange().createContextualFragment(html));
      }, source);
  }

  /** What a recording calls the next part. Nothing happens in a test. */
  async note() {}

  /** Open an empty document as on a slow connection. Returns what ends the wait. */
  async openEarly(scene) {
    let arrive;
    const arrival = new Promise((done) => {
      arrive = done;
    });
    // Name and hash only: `writing-exports-….js` belongs to the first download.
    const late = /\/(?:writing|document-parts)-[\w-]{8}\.js$/;
    await this.page.route(late, (route) =>
      arrival.then(() => route.continue())
    );
    await this.open({ ...scene, early: true });
    return arrive;
  }

  /**
   * Opens the editor while the network keeps back every part that is downloaded
   * later. `arrive` lets them through, `cut` breaks the connection off, and
   * `gone` answers like a site that has just put a new version up. With `part`
   * only that one is late.
   */
  async openOnSlowNetwork(scene, part) {
    let end;
    const ended = new Promise((done) => {
      end = done;
    });
    await this.page.route(
      addressOf(part ? [part] : laterParts),
      async (route) => {
        const how = await ended;
        if (how === 'arrive') await route.continue();
        else if (how === 'gone') await route.fulfill({ status: 404, body: '' });
        else await route.abort('internetdisconnected');
      }
    );
    await this.open({ ...scene, early: true });
    return {
      arrive: () => end('arrive'),
      cut: () => end('cut'),
      gone: () => end('gone'),
    };
  }

  /** Click the empty document. */
  async clickStart() {
    if (this.touch) await this.editor.tap({ position: { x: 40, y: 24 } });
    else await this.editor.click({ position: { x: 40, y: 24 } });
    await this.settle();
  }

  async press(...keys) {
    const press = this.input?.press ?? ((key) => this.page.keyboard.press(key));
    for (const key of keys) {
      await press(key);
      await this.settle();
    }
  }

  async type(text) {
    await this.page.keyboard.type(text, { delay: 8 });
    await this.settle();
  }

  /** Two frames: one for the editor's update, one for what follows from it. */
  settle() {
    return this.page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done()))
        )
    );
  }

  /** Open a menu from its button and choose a line, through its submenus. */
  async choose(button, ...names) {
    // The name can end in a shortcut, so "Heading 2" is "Heading 2 ⌘⌥2".
    const lines = names.map((name) =>
      this.page
        .locator('[role=menuitem], [role=menuitemradio]')
        .filter({ has: this.page.getByText(name, { exact: true }) })
    );
    for (const target of [button, ...lines])
      if (this.touch) await target.tap();
      else await target.click();
    const item = lines.at(-1);
    await item.waitFor({ state: 'hidden' });
    // The menu hands focus back a moment after it is gone.
    await this.page.waitForFunction(() => {
      const active = document.activeElement;
      return active !== document.body && !active?.closest('[role=menu]');
    });
    await this.settle();
  }

  mainToolbarButton(name) {
    return this.page
      .getByRole('toolbar')
      .first()
      .getByRole('button', { name })
      .first();
  }

  markdown() {
    return this.page.evaluate(() => window.scene.markdown());
  }

  /** Text of every block the reader sees, in order. */
  blocks() {
    return this.editor.evaluate((root) =>
      [...root.children].map((block) => block.innerText.replace(/\n+$/, ''))
    );
  }

  selectedText() {
    return this.page.evaluate(() => String(getSelection()));
  }

  /** Where the browser's own selection is on the screen. */
  selectionBox() {
    return this.page.evaluate(() => {
      const { top, bottom } = getSelection()
        .getRangeAt(0)
        .getBoundingClientRect();
      return { top, bottom };
    });
  }

  /** Page position just before `offset` inside the first occurrence of `text`. */
  async point(text, offset = 0) {
    const point = await this.editor.evaluate(
      (root, { text, offset }) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const at = node.data.indexOf(text);
          if (at < 0) continue;
          node.parentElement.scrollIntoView({ block: 'nearest' });
          const range = document.createRange();
          const end = at + offset;
          // Measure the character next to the caret; a collapsed range has no box.
          const before = end >= node.length;
          range.setStart(node, before ? end - 1 : end);
          range.setEnd(node, before ? end : end + 1);
          const box = range.getBoundingClientRect();
          const rtl = getComputedStyle(node.parentElement).direction === 'rtl';
          return {
            x: before !== rtl ? box.right - 1 : box.left + 1,
            y: box.top + box.height / 2,
          };
        }
        return null;
      },
      { text, offset }
    );
    if (!point) throw new Error(`"${text}" is not in the document`);
    return point;
  }

  /** Put the caret in the text. */
  async click(text, offset = 0, options = {}) {
    // A tap in WebKit moves the caret to the end of the word, like an iPhone.
    if (this.touch && !this.browser.apple) return this.tap(text, offset);
    const { x, y } = await this.point(text, offset);
    await this.page.mouse.click(x, y, options);
    await this.settle();
    if (this.browser.tapsWords) await this.dragCaret(text, offset);
  }

  /** Where a person on an iPhone drags the caret after the tap. */
  async dragCaret(text, offset) {
    await this.editor.evaluate(
      (root, { text, offset }) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const at = node.data.indexOf(text);
          if (at < 0) continue;
          getSelection().setPosition(node, at + offset);
          return;
        }
      },
      { text, offset }
    );
    await this.settle();
  }

  async tap(text, offset = 0) {
    const { x, y } = await this.point(text, offset);
    await this.page.touchscreen.tap(x, y);
    await this.settle();
  }

  /** Drag the pointer from one place in the text to another. */
  async drag([fromText, fromOffset], [toText, toOffset]) {
    const from = await this.point(fromText, fromOffset);
    const to = await this.point(toText, toOffset);
    if (this.page.mouse.drag) {
      await this.page.mouse.drag(from, to);
      return this.settle();
    }
    await this.page.mouse.move(from.x, from.y);
    await this.page.mouse.down();
    await this.page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, {
      steps: 4,
    });
    await this.page.mouse.move(to.x, to.y, { steps: 4 });
    await this.page.mouse.up();
    await this.settle();
  }

  /** Select `text` with the keyboard, which every browser does the same way. */
  async select(text) {
    await this.click(text, 0);
    await this.page.keyboard.press('Home');
    for (let left = await this.stepsTo(text); left > 0; left -= 1)
      await this.page.keyboard.press('ArrowRight');
    for (let left = [...text].length; left > 0; left -= 1)
      await this.page.keyboard.press('Shift+ArrowRight');
    await this.settle();
    const selected = await this.selectedText();
    if (selected !== text)
      throw new Error(`selected "${selected}" instead of "${text}"`);
  }

  stepsTo(text) {
    return this.page.evaluate((text) => {
      const node = getSelection().anchorNode;
      const block = (
        node instanceof Element ? node : node.parentElement
      ).closest('p,h1,h2,h3,h4,li,td,th,blockquote,code');
      return [...block.textContent.slice(0, block.textContent.indexOf(text))]
        .length;
    }, text);
  }

  async caretAtEnd() {
    // A phone opens its keyboard for a finger, not for a script.
    if (this.browser.screenKeyboard) await this.clickStart();
    else await this.editor.focus();
    await this.press('Control+End');
  }

  async paste() {
    await this.press('Control+v');
    await this.page.waitForTimeout(60);
  }

  /** Drops files at the end of a paragraph, or pastes them at the caret. */
  giveFiles(how, names, paragraph) {
    return this.editor.evaluate(
      (root, [how, names, paragraph]) => {
        const data = new DataTransfer();
        const dot =
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        const picture = Uint8Array.from(atob(dot), (c) => c.charCodeAt(0));
        for (const name of names)
          data.items.add(
            name.endsWith('.png')
              ? new File([picture], name, { type: 'image/png' })
              : new File(['x'], name, { type: 'application/pdf' })
          );
        if (how === 'paste') {
          const paste = new ClipboardEvent('paste', {
            bubbles: true,
            cancelable: true,
          });
          Object.defineProperty(paste, 'clipboardData', { value: data });
          root.dispatchEvent(paste);
          return;
        }
        const target = [...root.querySelectorAll('p')].find((p) =>
          p.textContent.includes(paragraph)
        );
        const line = document.createRange();
        line.selectNodeContents(target);
        const { right, top, height } = line.getBoundingClientRect();
        for (const type of ['dragenter', 'dragover', 'drop'])
          target.dispatchEvent(
            new DragEvent(type, {
              bubbles: true,
              cancelable: true,
              dataTransfer: data,
              clientX: right - 1,
              clientY: top + height / 2,
            })
          );
      },
      [how, names, paragraph]
    );
  }

  /** Bold text from another page. Firefox drops data given at the start. */
  pasteBold(text) {
    return this.page.evaluate((text) => {
      const data = new DataTransfer();
      data.setData('text/html', `<b>${text}</b>`);
      data.setData('text/plain', text);
      const paste = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(paste, 'clipboardData', { value: data });
      document.activeElement.dispatchEvent(paste);
    }, text);
  }

  /** Copy a page region with the real clipboard. */
  async copyFrom(selector) {
    await this.page.evaluate((selector) => {
      const element = document.querySelector(selector);
      const selection = getSelection();
      if (element instanceof HTMLTextAreaElement) {
        element.focus();
        element.select();
      } else {
        document.activeElement?.blur();
        selection.selectAllChildren(element);
      }
    }, selector);
    await this.press('Control+c');
  }

  async plainText(text) {
    await this.page.locator('#plain').fill(text);
  }
}

export function same(actual, expected, what) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${what}: expected ${b}, got ${a}`);
}

export function ok(value, what) {
  if (!value) throw new Error(what);
}

/** Thrown when a browser gives no way to run the scene. */
export class CannotTest extends Error {}
