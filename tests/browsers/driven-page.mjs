import { setTimeout as sleep } from 'node:timers/promises';
import { deliverAll, deliverLate } from './page-server.mjs';
import { Locator } from './webdriver-locator.mjs';

const TIMEOUT = 10_000;

/**
 * The part of Playwright's page the scenes use, for browsers Playwright cannot
 * drive. The session only has to run a function in the page.
 */
export class DrivenPage {
  constructor(session, { viewport, keyboard, mouse }) {
    this.session = session;
    this.viewport = viewport;
    this.listeners = [];
    this.keyboard = keyboard;
    this.mouse = mouse;
    this.touchscreen = { tap: (x, y) => mouse.click(x, y) };
    this.root = new Locator(this, []);
    // A failed scene may still hold some back.
    deliverAll();
  }

  /** The scenes only ever hold a file back and let it go on. */
  route(pattern, handle) {
    deliverLate(pattern, () => new Promise((go) => handle({ continue: go })));
  }

  locator(css) {
    return this.root.locator(css);
  }
  getByRole(role, options) {
    return this.root.getByRole(role, options);
  }
  getByText(value, options) {
    return this.root.getByText(value, options);
  }
  on(kind, listener) {
    if (kind === 'pageerror') this.listeners.push(listener);
  }
  /** Nobody sends events, so the page keeps its own list. */
  async collectErrors() {
    const errors = await this.evaluate(() => window.pageErrors ?? []);
    for (const error of errors) for (const tell of this.listeners) tell(error);
  }
  evaluate(work, arg) {
    return this.session.evaluate(work, arg);
  }
  async waitForFunction(work, arg) {
    const end = Date.now() + TIMEOUT;
    while (!(await this.evaluate(work, arg))) {
      if (Date.now() > end) throw new Error(`Timeout ${TIMEOUT}ms: ${work}`);
      await sleep(50);
    }
  }
  waitForTimeout(time) {
    return sleep(time);
  }
  viewportSize() {
    return this.viewport;
  }
  /** The size the page really has, when nobody can choose it. */
  async measure() {
    const [width, height] = await this.evaluate(() => [
      innerWidth,
      innerHeight,
    ]);
    this.viewport = { width, height };
  }
}
