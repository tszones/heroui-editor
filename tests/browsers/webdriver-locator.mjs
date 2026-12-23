import { setTimeout as sleep } from 'node:timers/promises';
import { finder } from './webdriver-find.mjs';

const TIMEOUT = 10_000;

/** How a regular expression or a string travels into the page. */
const text = (value) =>
  value instanceof RegExp
    ? { source: value.source, flags: value.flags }
    : value;

/** The part of Playwright's locators the scenes use. */
export class Locator {
  constructor(page, steps) {
    this.page = page;
    this.steps = steps;
  }

  step(step) {
    return new Locator(this.page, [...this.steps, step]);
  }
  locator(css) {
    return this.step({ css });
  }
  getByRole(role, { name, exact } = {}) {
    return this.step({ role, name: text(name), exact });
  }
  getByText(value, { exact } = {}) {
    return this.step({ text: text(value), exact });
  }
  filter({ has }) {
    return this.step({ has: has.steps });
  }
  or(other) {
    return this.step({ or: other.steps });
  }
  and(other) {
    return this.step({ and: other.steps });
  }
  nth(at) {
    return this.step({ at });
  }
  first() {
    return this.step({ at: 0 });
  }
  last() {
    return this.step({ at: -1 });
  }

  ask(action, value) {
    return this.page.session.evaluate(
      `(...args) => { ${finder}\nreturn perform(...args); }`,
      this.steps,
      action,
      value
    );
  }

  /** Asks again until the page gives an answer. */
  async wait(action, value, { timeout = TIMEOUT } = {}) {
    const end = Date.now() + timeout;
    for (;;) {
      const answer = await this.ask(action, value);
      if (answer !== undefined && answer !== null && answer !== false)
        return answer;
      if (Date.now() > end)
        throw new Error(
          `Timeout ${timeout}ms: ${action} ${JSON.stringify(this.steps)}`
        );
      await sleep(50);
    }
  }

  waitFor({ state = 'visible', timeout } = {}) {
    return this.wait(state, null, { timeout });
  }
  isVisible() {
    return this.ask('visible');
  }
  count() {
    return this.ask('count');
  }
  async read(what, value) {
    await this.wait('attached');
    return this.ask(what, value);
  }
  innerText() {
    return this.read('innerText');
  }
  inputValue() {
    return this.read('inputValue');
  }
  getAttribute(name) {
    return this.read('attribute', name);
  }
  boundingBox() {
    return this.read('box');
  }
  focus() {
    return this.read('focus');
  }
  async press(key) {
    await this.focus();
    await this.page.keyboard.press(key);
  }
  fill(value) {
    return this.read('fill', value);
  }
  async evaluate(work, arg) {
    await this.wait('attached');
    const script = `(steps, arg) => { ${finder}
      return (${work})(find(steps, [document])[0], arg);
    }`;
    return this.page.session.evaluate(script, this.steps, arg);
  }

  /** The point to press once the element is visible, still and on top. */
  async target(position) {
    const { x, y } = await this.wait('target', position ?? null);
    return [x, y];
  }
  async click({ position, ...options } = {}) {
    await this.page.mouse.click(...(await this.target(position)), options);
  }
  async hover({ position } = {}) {
    await this.page.mouse.move(...(await this.target(position)));
  }
  async tap({ position } = {}) {
    await this.page.touchscreen.tap(...(await this.target(position)));
  }
}
