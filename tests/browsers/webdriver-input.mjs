import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { delivered } from './key-count.mjs';

/** Keys and pointer of a WebDriver session, called like Playwright's. */

/** WebDriver's names for keys that are not a letter. */
const KEYS = {
  Backspace: '\uE003',
  Tab: '\uE004',
  Enter: '\uE007',
  Shift: '\uE008',
  Control: '\uE009',
  Alt: '\uE00A',
  Escape: '\uE00C',
  Space: ' ',
  PageUp: '\uE00E',
  PageDown: '\uE00F',
  End: '\uE010',
  Home: '\uE011',
  ArrowLeft: '\uE012',
  ArrowUp: '\uE013',
  ArrowRight: '\uE014',
  ArrowDown: '\uE015',
  Delete: '\uE017',
  F6: '\uE036',
  F10: '\uE03A',
  Meta: '\uE03D',
};
/** The numbers macOS has for the keys `safaridriver` garbles. */
const CODES = {
  F6: 97,
  F10: 109,
  Home: 115,
  PageUp: 116,
  End: 119,
  PageDown: 121,
  ArrowLeft: 123,
  ArrowRight: 124,
  ArrowDown: 125,
  ArrowUp: 126,
};
const HELD = {
  Shift: 'shift down',
  Alt: 'option down',
  Control: 'control down',
  Meta: 'command down',
};

/** Presses a key of the Mac itself, which the window in front gets. */
function pressReal(key, held) {
  const using = held.map((name) => HELD[name]).join(', ');
  return promisify(execFile)('osascript', [
    ...['-e', 'tell application "Safari" to activate'],
    '-e',
    `tell application "System Events" to key code ${CODES[key]} using {${using}}`,
  ]);
}

/** The same step in a text with the keys a Mac has for it. */
const MAC = {
  'Control+Home': 'Meta+ArrowUp',
  'Control+End': 'Meta+ArrowDown',
  'Control+ArrowLeft': 'Alt+ArrowLeft',
  // Without Option the page scrolls and the caret stays.
  PageDown: 'Alt+PageDown',
  PageUp: 'Alt+PageUp',
  Home: 'Meta+ArrowLeft',
  End: 'Meta+ArrowRight',
};

/** On a slider or a selected block Home is Home, and Meta+ArrowLeft goes back a page. */
function isWriting() {
  const { activeElement: field } = document;
  return (
    (field.isContentEditable || field.matches('input, textarea')) &&
    !document.querySelector('[data-block-selected]')
  );
}

/** "Control+Shift+End" as the keys to hold and the key to press on a Mac. */
export async function macKeys(shortcut, page) {
  const parts = shortcut.split('+');
  const shift = parts.includes('Shift');
  const plain = parts.filter((part) => part !== 'Shift').join('+');
  const same = MAC[plain] && (await page.evaluate(isWriting));
  const keys = (same ? MAC[plain] : plain.replace('Control+', 'Meta+')).split(
    '+'
  );
  return shift ? ['Shift', ...keys] : keys;
}

export class Mouse {
  constructor(session) {
    this.session = session;
    this.at = [0, 0];
    this.waiting = [];
  }

  perform(steps) {
    const actions = [...this.waiting, ...steps];
    this.waiting = [];
    return this.session.send('POST', '/actions', {
      actions: [
        {
          type: 'pointer',
          id: 'mouse',
          parameters: { pointerType: 'mouse' },
          actions,
        },
      ],
    });
  }
  move(x, y, { steps = 1 } = {}) {
    const [fromX, fromY] = this.at;
    this.at = [x, y];
    const moves = Array.from({ length: steps }, (_, step) => {
      const part = (step + 1) / steps;
      return {
        type: 'pointerMove',
        duration: 15,
        origin: 'viewport',
        x: Math.round(fromX + (x - fromX) * part),
        y: Math.round(fromY + (y - fromY) * part),
      };
    });
    return this.perform(moves);
  }
  /** Goes with the next step: between two calls a handle loses the pointer. */
  down() {
    this.waiting.push({ type: 'pointerDown', button: 0 });
  }
  up() {
    return this.perform([{ type: 'pointerUp', button: 0 }]);
  }
  /** Safari selects text only when one call holds the whole drag. */
  drag(from, to) {
    this.at = [to.x, to.y];
    const move = ({ x, y }, duration) => ({
      type: 'pointerMove',
      duration,
      origin: 'viewport',
      x: Math.round(x),
      y: Math.round(y),
    });
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    return this.perform([
      move(from, 15),
      { type: 'pointerDown', button: 0 },
      move(middle, 100),
      move(to, 100),
      { type: 'pointerUp', button: 0 },
    ]);
  }
  click(x, y, { clickCount = 1 } = {}) {
    this.at = [x, y];
    const press = [
      { type: 'pointerDown', button: 0 },
      { type: 'pause', duration: 30 },
      { type: 'pointerUp', button: 0 },
    ];
    return this.perform([
      {
        type: 'pointerMove',
        duration: 15,
        origin: 'viewport',
        x: Math.round(x),
        y: Math.round(y),
      },
      ...Array.from({ length: clickCount }, () => press).flat(),
    ]);
  }
}

export class Keyboard {
  constructor(session) {
    this.session = session;
  }

  perform(actions) {
    return this.session.send('POST', '/actions', {
      actions: [{ type: 'key', id: 'keyboard', actions }],
    });
  }
  down(name) {
    return this.perform([{ type: 'keyDown', value: KEYS[name] ?? name }]);
  }
  up(name) {
    return this.perform([{ type: 'keyUp', value: KEYS[name] ?? name }]);
  }
  async press(shortcut) {
    const names = await macKeys(shortcut, this.session);
    const held = names.slice(0, -1);
    const key = names.at(-1);
    // With Shift or another key held, the driver gives these a wrong name.
    if (held.length && CODES[key])
      return delivered(this.session, 1, () => pressReal(key, held));
    const keys = names.map((name) => KEYS[name] ?? name);
    return this.perform([
      ...keys.map((value) => ({ type: 'keyDown', value })),
      ...keys.toReversed().map((value) => ({ type: 'keyUp', value })),
    ]);
  }
  async type(words, { delay = 0 } = {}) {
    const letters = [...new Intl.Segmenter().segment(words)];
    await this.perform(
      letters.flatMap(({ segment }) => {
        const value = segment === '\n' ? KEYS.Enter : segment;
        return [
          { type: 'keyDown', value },
          { type: 'keyUp', value },
          ...(delay ? [{ type: 'pause', duration: delay }] : []),
        ];
      })
    );
  }
  insertText(words) {
    return this.type(words);
  }
}
