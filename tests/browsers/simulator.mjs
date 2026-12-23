import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import { DrivenPage } from './driven-page.mjs';
import { CannotTest } from './editor-page.mjs';
import { openLine } from './page-line.mjs';
import { Finger, PhoneKeyboard } from './simulator-input.mjs';

/**
 * Safari on a simulated iPhone, used the way a person does: `axe` puts real
 * touches and keys on its screen. Safari's own driver cannot: its taps never
 * open the keyboard, and its keys never become text.
 */

const run = promisify(execFile);
const simctl = async (...args) =>
  (await run('xcrun', ['simctl', ...args], { maxBuffer: 1e8 })).stdout;

/** What a phone changes in typed text, and tips that cover its keyboard. */
const PREFERENCES = [
  ['com.apple.keyboard.preferences', 'DidShowContinuousPathIntroduction', true],
  ['com.apple.keyboard.preferences', 'KeyboardAutocorrection', false],
  ['com.apple.keyboard.preferences', 'KeyboardPrediction', false],
  ['com.apple.keyboard.preferences', 'KeyboardAutocapitalization', false],
  ['com.apple.keyboard.preferences', 'KeyboardCheckSpelling', false],
  ['com.apple.keyboard.preferences', 'KeyboardPeriodShortcut', false],
  ['com.apple.keyboard.preferences', 'SmartPunctuationEnabled', false],
  ['com.apple.Preferences', 'KeyboardAutocorrection', false],
  ['com.apple.Preferences', 'KeyboardAutocapitalization', false],
  ['com.apple.Preferences', 'KeyboardCheckSpelling', false],
];

/** Sends `axe` one command at a time; it answers each with one line. */
function openAxe(udid) {
  const axe = spawn('axe', ['serve', '--udid', udid], {
    stdio: ['pipe', 'pipe', 'ignore'],
  });
  const waiting = [];
  createInterface({ input: axe.stdout }).on('line', (line) =>
    waiting.shift()?.resolve(JSON.parse(line))
  );
  const gone = (error) => {
    for (const { reject } of waiting.splice(0))
      reject(new Error(`axe stopped: ${error}`));
  };
  axe.on('error', gone);
  axe.on('exit', gone);
  const answer = () =>
    new Promise((resolve, reject) => waiting.push({ resolve, reject }));
  const ask = async (command) => {
    const answered = answer();
    axe.stdin.write(`${command}\n`);
    return answered;
  };
  return {
    ready: answer(),
    async send(command) {
      let { didError, error, data } = await ask(command);
      // It refuses touches for a while after another axe let go of the phone.
      for (let left = 10; left && error?.code === REFUSED; left -= 1) {
        await sleep(1_000);
        ({ didError, error, data } = await ask(command));
      }
      if (!didError) return data?.result;
      if (/no key for the character/.test(error.message))
        throw new CannotTest('美式键盘上没有这个字，模拟器打不出来');
      const failure = new Error(`${command}: ${error.code} ${error.message}`);
      // The tool failed, not the page.
      failure.again = error.code === 'inputFailed';
      throw failure;
    },
    close: () => axe.stdin.end(),
  };
}

/** What axe says when nothing it was asked to do has happened. */
const REFUSED = 'rejectedBeforeInput';

/** A slow Mac calls the phone started a while before it opens pages. */
async function openUrl(udid, url) {
  for (let left = 5; ; left -= 1) {
    try {
      return await simctl('openurl', udid, url);
    } catch (error) {
      if (!left) throw error;
      await sleep(10_000);
    }
  }
}

/** Safari greets a new phone with tips. Closes the one that is open. */
async function closeTip(axe) {
  // It cannot read the screen while one app gives way to another.
  const screen = await axe
    .send('describe-ui --minimal-keys')
    .catch((error) => error.message);
  const seen = JSON.stringify(screen);
  const label = ['Close', 'Continue', 'Not Now', 'Done', 'OK'].find((name) =>
    seen.includes(`"${name}"`)
  );
  if (label) await axe.send(`tap --label '${label}'`).catch(() => {});
  return label ?? seen.slice(0, 2000);
}

/** Where the page begins on the screen, found by touching it. */
async function findOrigin(line, axe) {
  const at = [200, 500];
  const seen = [];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    await line.evaluate(() => {
      window.touched = null;
      const note = (event) => {
        window.touched ??= [event.clientX, event.clientY];
      };
      addEventListener('pointerdown', note, { once: true });
    });
    await axe.send(`touch -x ${at[0]} -y ${at[1]} --down --up --delay 0.05`);
    await sleep(700);
    const touched = await line.evaluate(() => window.touched);
    if (touched) return [at[0] - touched[0], at[1] - touched[1]];
    seen.push(await closeTip(axe));
    await sleep(700);
  }
  throw new Error(`No touch reached the page. On the screen: ${seen.at(-1)}`);
}

/** Turns a place in the page into one on the screen. */
const placer = (line, origin) => async (x, y) => {
  // Its `offsetTop` is no help: with the keyboard open Safari counts from the
  // top of what one sees and still reports how far it pushed the page up.
  const moved = await line.evaluate(() => {
    const { pageLeft, pageTop } = window.visualViewport;
    return [pageLeft - window.scrollX, pageTop - window.scrollY];
  });
  return [x, y].map((place, axis) =>
    Math.max(0, place - moved[axis] + origin[axis]).toFixed(1)
  );
};

class PhonePage extends DrivenPage {
  constructor(line, options) {
    super(line, options);
    this.udid = options.udid;
  }
  goto(url) {
    return this.session.open(url);
  }
  setViewportSize() {
    throw new CannotTest('模拟器的屏幕不能换大小');
  }
  async screenshot({ path }) {
    await simctl('io', this.udid, 'screenshot', path);
  }
}

async function bootedPhone() {
  const { devices } = JSON.parse(
    await simctl('list', 'devices', 'booted', '-j')
  );
  for (const [runtime, [device]] of Object.entries(devices))
    if (device) return { ...device, system: runtime.split('.').at(-1) };
  throw new Error('Start an iPhone simulator first');
}

/** Stands in for Playwright's browser types. */
export const phone = {
  name: () => 'safari',
  async launch() {
    const { udid, name, system } = await bootedPhone();
    for (const [domain, key, value] of PREFERENCES)
      await simctl(
        ...['spawn', udid, 'defaults', 'write', domain, key],
        ...['-bool', String(value)]
      );
    const axe = openAxe(udid);
    await axe.ready;
    const line = await openLine((url) => openUrl(udid, url));
    await line.open();
    const origin = await findOrigin(line, axe);
    const toScreen = placer(line, origin);
    const agent = await line.evaluate(() => navigator.userAgent);
    const [, safari] = /Version\/([\d.]+)/.exec(agent) ?? [];
    return {
      version: () =>
        `${safari} (${name}, ${system.replace('-', ' ').replaceAll('-', '.')})`,
      async newContext() {
        return {
          setDefaultTimeout() {},
          setDefaultNavigationTimeout() {},
          async newPage() {
            const page = new PhonePage(line, {
              udid,
              keyboard: new PhoneKeyboard(axe.send, line),
              mouse: new Finger(axe.send, toScreen),
            });
            await page.measure();
            return page;
          },
          /** An empty page, so the keyboard closes before the next scene. */
          async close() {
            await line.open();
            await sleep(400);
          },
        };
      },
      async close() {
        axe.close();
        line.close();
        await simctl('terminate', udid, 'com.apple.mobilesafari').catch(
          () => {}
        );
      },
    };
  },
};
