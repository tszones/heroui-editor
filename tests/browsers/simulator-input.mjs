import { setTimeout as sleep } from 'node:timers/promises';
import { delivered } from './key-count.mjs';
import { macKeys } from './webdriver-input.mjs';

/** Fingers and keys of a simulated iPhone, called like Playwright's. */

/** The numbers a USB keyboard sends. */
const HOLD = { Control: 224, Shift: 225, Alt: 226, Meta: 227 };
const KEYS = {
  Enter: 40,
  Escape: 41,
  Backspace: 42,
  Tab: 43,
  Space: 44,
  '[': 47,
  ']': 48,
  '\\': 49,
  '`': 53,
  ',': 54,
  '.': 55,
  '/': 56,
  F6: 63,
  F10: 67,
  Home: 74,
  PageUp: 75,
  Delete: 76,
  End: 77,
  PageDown: 78,
  ArrowRight: 79,
  ArrowLeft: 80,
  ArrowDown: 81,
  ArrowUp: 82,
};

function numberOf(key) {
  if (KEYS[key]) return KEYS[key];
  if (/^[a-z]$/i.test(key)) return key.toLowerCase().charCodeAt(0) - 93;
  if (/^[1-9]$/.test(key)) return 29 + Number(key);
  if (key === '0') return 39;
  throw new Error(`no key for ${key}`);
}

export class PhoneKeyboard {
  /** `send` passes one command line to the simulator, `line` asks the page. */
  constructor(send, line) {
    this.send = send;
    this.line = line;
  }
  deliver(command, count) {
    return delivered(this.line, count, () => this.send(command));
  }
  async press(shortcut) {
    const keys = await macKeys(shortcut, this.line);
    const key = numberOf(keys.pop());
    const held = keys.map((name) => HOLD[name]);
    return this.deliver(
      held.length
        ? `key-combo --modifiers ${held.join(',')} --key ${key}`
        : `key ${key}`,
      1
    );
  }
  async type(words) {
    for (const [index, line] of words.split('\n').entries()) {
      if (index) await this.press('Enter');
      if (line)
        await this.deliver(
          `type -- '${line.replaceAll("'", "'\\''")}'`,
          [...line].length
        );
    }
  }
  insertText(words) {
    return this.type(words);
  }
}

/** A second tap this soon after the first would make a double tap. */
const APART = 400;

export class Finger {
  /** `toScreen` turns a place in the page into one on the glass. */
  constructor(send, toScreen) {
    this.send = send;
    this.toScreen = toScreen;
    this.path = null;
    this.at = [0, 0];
  }
  async click(x, y, { clickCount = 1 } = {}) {
    const [left, top] = await this.toScreen(x, y);
    await this.send(
      clickCount > 1
        ? `tap -x ${left} -y ${top} --count ${clickCount}`
        : `touch -x ${left} -y ${top} --down --up --delay 0.05`
    );
    await sleep(APART);
  }
  async hold(x, y, seconds = 1) {
    const [left, top] = await this.toScreen(x, y);
    await this.send(
      `touch -x ${left} -y ${top} --down --up --delay ${seconds}`
    );
    await sleep(APART);
  }
  /** Nothing hovers, so a move only counts between `down` and `up`. */
  async move(x, y) {
    this.at = [x, y];
    this.path?.push(await this.toScreen(x, y));
  }
  async down() {
    this.path = [await this.toScreen(...this.at)];
  }
  async up() {
    const points = this.path.map((point) => point.join(','));
    this.path = null;
    await this.send(`draw ${points.join(' ')} --duration 0.8`);
    await sleep(APART);
  }
}
