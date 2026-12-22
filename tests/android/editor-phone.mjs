import { Keyboard } from './keyboard.mjs';
import { Phone, wait } from './phone.mjs';

const root = '[contenteditable="true"][data-lexical-editor]';

/** What a test can do on the phone: fingers, the on-screen keyboard, and reading. */
export class EditorPhone {
  static async start(options) {
    const phone = new Phone(options);
    await phone.connect();
    await phone.measure();
    return new EditorPhone(phone, options.base);
  }

  constructor(phone, base) {
    this.phone = phone;
    this.base = base;
    this.keyboard = new Keyboard(phone);
  }

  async open(scene = {}) {
    // The keyboard of the last test would otherwise stay for a moment.
    await this.phone.page(() => document.activeElement?.blur()).catch(() => {});
    await this.keyboardIs(false);
    const query = new URLSearchParams({ scene: JSON.stringify(scene) });
    await this.phone.goto(`${this.base}/?${query}`);
    await this.phone.until(
      (root) => Boolean(document.querySelector(root)),
      root
    );
    await this.phone.page(() => document.fonts.ready.then(() => true));
    await wait(400);
  }

  page(work, ...args) {
    return this.phone.page(work, ...args);
  }

  async keyboardUp() {
    if (!(await this.keyboardIs(true)))
      throw new Error('the keyboard did not open');
    await this.still();
    const page = await this.page(
      () => visualViewport.height * visualViewport.scale * devicePixelRatio
    );
    this.keyboard.measure(this.phone.top + page);
  }

  /** The page slides for a while after the keyboard or a menu opened. */
  async still() {
    const place = () =>
      [scrollY, visualViewport.offsetTop, visualViewport.height].join();
    let last = '';
    for (let quiet = 0; quiet < 4; ) {
      const now = await this.page(place);
      quiet = now === last ? quiet + 1 : 0;
      last = now;
      await wait(200);
    }
  }

  /** Waits until the system and the page agree about the keyboard. */
  async keyboardIs(open) {
    for (let left = 100; left > 0; left -= 1) {
      const covered = await this.page(() => {
        const { height, scale } = visualViewport;
        return screen.height - height * scale > screen.height / 3;
      }).catch(() => !open);
      if (covered === open && (await this.keyboard.shown()) === open)
        return true;
      await wait(150);
    }
    return false;
  }

  async tapElement(selector) {
    let { x, y } = await this.middle(selector);
    // Under the keyboard on a small phone: bring it up first, as one would.
    if (y > (await this.view()).bottom) {
      await this.page(
        (selector) =>
          document.querySelector(selector).scrollIntoView({ block: 'start' }),
        selector
      );
      await wait(400);
      ({ x, y } = await this.middle(selector));
    }
    await this.phone.tapPage(x, y);
    await wait(350);
  }

  async middle(selector) {
    const box = await this.box(selector);
    if (!box) throw new Error(`${selector} is not on the page`);
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }

  /** Empty document: puts the caret in it and waits for the keyboard. */
  async tapStart() {
    const box = await this.box(root);
    await this.phone.tapPage(box.left + 60, box.top + 28);
    await this.keyboardUp();
  }

  /**
   * Screen point just before `offset` in the first occurrence of `text`. A line
   * below the screen is scrolled up to its lower edge first.
   */
  async point(text, offset = 0) {
    const point = await this.page(
      (root, text, offset) => {
        const walker = document.createTreeWalker(
          document.querySelector(root),
          NodeFilter.SHOW_TEXT
        );
        while (walker.nextNode()) {
          const node = walker.currentNode;
          const at = node.data.indexOf(text);
          if (at < 0) continue;
          const last = at + offset >= node.length;
          const range = document.createRange();
          range.setStart(node, last ? at + offset - 1 : at + offset);
          range.setEnd(node, last ? at + offset : at + offset + 1);
          const { offsetTop, height } = visualViewport;
          const over =
            range.getBoundingClientRect().bottom + 4 - offsetTop - height;
          if (over > 0) scrollBy({ top: over, behavior: 'instant' });
          const box = range.getBoundingClientRect();
          return [
            last ? box.right - 1 : box.left + 1,
            box.top + box.height / 2,
          ];
        }
        return null;
      },
      root,
      text,
      offset
    );
    if (!point) throw new Error(`"${text}" is not in the document`);
    return this.phone.toScreen(...point);
  }

  async tapText(text, offset = 1) {
    const { x, y } = await this.point(text, offset);
    await this.phone.tap(x, y);
    await this.keyboardUp();
  }

  async doubleTap(text, offset = 1) {
    const { x, y } = await this.point(text, offset);
    await this.phone.sh(`input tap ${x} ${y}; input tap ${x} ${y}`);
    await wait(700);
    await this.still();
  }

  async longPress(text, offset = 1) {
    const { x, y } = await this.point(text, offset);
    await this.phone.longPress(x, y, 800);
    await wait(700);
    await this.still();
  }

  /** Switches the keyboard until it types this language: does it know it? */
  async speak(language) {
    const plain = () => document.querySelector('#plain').value;
    for (let left = 4; left > 0; left -= 1) {
      await this.open();
      await this.tapElement('#plain');
      await this.keyboardUp();
      // English on one keyboard, a Chinese word on the other.
      await this.type('wo ');
      await wait(400);
      const chinese = /\p{Script=Han}/u.test(await this.page(plain));
      if (chinese === (language === 'chinese')) return true;
      await this.key('language');
      await wait(900);
    }
    return false;
  }

  /** Taps a toolbar button until there is nothing left for it to do. */
  async pressUntilDone(name) {
    const button = `[data-editor-toolbar] button[aria-label="${name}"]:not(:disabled)`;
    for (let left = 5; left > 0 && (await this.box(button)); left -= 1)
      await this.tapElement(button);
  }

  async type(text, options) {
    await this.keyboard.type(text, options);
    await this.typed();
  }

  async key(name, times) {
    await this.keyboard.key(name, times);
    if (times > 1) await this.typed();
  }

  markdown() {
    return this.page(() => window.scene.markdown());
  }

  /** A busy phone still shows keys after they were pressed: wait them out. */
  async typed(quietFor = 1000) {
    const read = () =>
      window.scene.markdown() + document.querySelector('#plain')?.value;
    let last = await this.page(read);
    for (let quiet = 0; quiet < quietFor; ) {
      await wait(250);
      const now = await this.page(read);
      quiet = now === last ? quiet + 250 : 0;
      last = now;
    }
  }

  /** What one reads on the screen, block by block. */
  screenText() {
    return this.page(
      (root) =>
        [...document.querySelector(root).children].map((block) =>
          block.innerText
            .replace(/\n+$/, '')
            .replaceAll('\u00a0', ' ')
            // Lexical keeps one behind a word that is being composed.
            .replaceAll('\u200b', '')
        ),
      root
    );
  }

  selected() {
    return this.page(() => String(getSelection()));
  }

  box(selector) {
    return this.page((selector) => {
      for (const element of document.querySelectorAll(selector)) {
        const { left, top, width, height, right, bottom } =
          element.getBoundingClientRect();
        if (width > 0 && getComputedStyle(element).visibility !== 'hidden')
          return { left, top, width, height, right, bottom };
      }
      return null;
    }, selector);
  }

  /** The part of the page above the keyboard. */
  view() {
    return this.page(() => ({
      left: 0,
      top: visualViewport.offsetTop,
      right: visualViewport.offsetLeft + visualViewport.width,
      bottom: visualViewport.offsetTop + visualViewport.height,
    }));
  }

  /** The caret or the selected text, also when the caret has no box of its own. */
  caret() {
    return this.page(() => {
      const range = getSelection().getRangeAt(0);
      const rects = [...range.getClientRects()].filter((box) => box.height > 0);
      const node = range.startContainer;
      const element = node instanceof Element ? node : node.parentElement;
      const box = rects[0] ?? element.getBoundingClientRect();
      return { left: box.left, top: box.top, bottom: box.bottom };
    });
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

export { wait };
