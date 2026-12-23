import { wait } from './phone.mjs';

const letters = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const symbols = ['1234567890', '@#$_&-+()/', '*"\':;!?'];
/** The same keys while the keyboard writes Chinese. */
const chineseSymbols = ['', '', '、“”：；！？'];
/** Gboard in dp: suggestions above the keys, room for gestures below them. */
const SUGGESTIONS = 47;
const AROUND = 100;

/** Presses the keys of the on-screen keyboard (Gboard, QWERTY) with a finger. */
export class Keyboard {
  constructor(phone) {
    this.phone = phone;
    this.unit = phone.density / 160;
    /** From its suggestions to the bottom of the screen, in dp. */
    this.height = 336;
  }

  /** Rows are lower on a small screen; the page knows where the keyboard is. */
  measure(top) {
    this.height = (this.phone.screen.height - top) / this.unit;
  }

  at(column, row) {
    const { width, height } = this.phone.screen;
    const key = (this.height - AROUND) / 4;
    const down = SUGGESTIONS + key * (row + 0.5);
    return [
      Math.round((width * (column + 0.5)) / 10),
      Math.round(height - (this.height - down) * this.unit),
    ];
  }

  special(name) {
    const places = {
      shift: [0.2, 2],
      backspace: [8.8, 2],
      symbols: [0.2, 3],
      comma: [1.5, 3],
      // Only there when the keyboard has more than one language.
      language: [2.5, 3],
      space: [5, 3],
      period: [7.5, 3],
      enter: [8.8, 3],
    };
    return this.at(...places[name]);
  }

  find(char, page) {
    for (const [row, keys] of page.entries()) {
      const index = keys.indexOf(char);
      if (index < 0) continue;
      const inset = row === 2 ? 1.5 : (10 - keys.length) / 2;
      return this.at(index + inset, row);
    }
    return null;
  }

  /** Screen points for a text; after a sentence the keyboard shifts by itself. */
  points(text, { capital = false } = {}) {
    const points = [];
    let shifted = capital;
    let before = '';
    for (const char of text) {
      if (char === ' ') points.push(this.special('space'));
      else if (char === '\n') points.push(this.special('enter'));
      else if (char === ',') points.push(this.special('comma'));
      else if (char === '.') points.push(this.special('period'));
      else if (/[a-z]/i.test(char)) {
        const upper = char !== char.toLowerCase();
        if (upper !== shifted) points.push(this.special('shift'));
        points.push(this.find(char.toLowerCase(), letters));
      } else {
        const key = this.find(char, symbols) ?? this.find(char, chineseSymbols);
        points.push(this.special('symbols'), 150, key, 60);
        points.push(this.special('symbols'));
      }
      before += char;
      shifted = /[.?!] $|\n$/.test(before);
    }
    return points;
  }

  /** A number between the points is a pause in milliseconds. */
  async press(points) {
    const steps = points.map((step) =>
      typeof step === 'number'
        ? `sleep ${step / 1000}`
        : `input tap ${step[0]} ${step[1]}`
    );
    // One long command: a trip through adb for each key takes far longer.
    for (let from = 0; from < steps.length; from += 150)
      await this.phone.sh(steps.slice(from, from + 150).join('; '));
    await wait(150);
  }

  /** `pause` is the time between two keys: 110 ms is a quick human thumb. */
  type(text, { pause = 0, ...options } = {}) {
    const points = this.points(text, options);
    return this.press(
      pause ? points.flatMap((point) => [point, pause]) : points
    );
  }

  /** Pinyin with a space after each phrase, which picks the first candidate. */
  pinyin(phrases) {
    const space = this.special('space');
    return this.press(
      phrases.flatMap((phrase) => [...this.points(phrase), 80, space, 40])
    );
  }

  key(name, times = 1) {
    return this.press(Array.from({ length: times }, () => this.special(name)));
  }

  async hold(name, ms) {
    const [x, y] = this.special(name);
    await this.phone.longPress(x, y, ms);
    await wait(150);
  }

  async shown() {
    const state = await this.phone.sh(
      'dumpsys input_method | grep -m1 -o "mInputShown=[a-z]*"'
    );
    return state.includes('true');
  }
}
