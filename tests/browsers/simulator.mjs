import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import { DrivenPage } from './driven-page.mjs';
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
  return {
    ready: answer(),
    async send(command) {
      const answered = answer();
      axe.stdin.write(`${command}\n`);
      const { didError, error, data } = await answered;
      if (didError) throw new Error(`${command}: ${error.message}`);
      return data?.result;
    },
    close: () => axe.stdin.end(),
  };
}

/** Safari greets a new phone with tips. Closes the one that is open. */
async function closeTip(axe) {
  const seen = JSON.stringify(await axe.send('describe-ui --minimal-keys'));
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
  // With the keyboard open Safari shows a part of the page.
  const moved = await line.evaluate(() => {
    const { offsetLeft, offsetTop } = window.visualViewport;
    return [offsetLeft, offsetTop];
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
  async launch() {
    const { udid, name, system } = await bootedPhone();
    for (const [domain, key, value] of PREFERENCES)
      await simctl(
        ...['spawn', udid, 'defaults', 'write', domain, key],
        ...['-bool', String(value)]
      );
    const axe = openAxe(udid);
    await axe.ready;
    const line = await openLine((url) => simctl('openurl', udid, url));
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
              keyboard: new PhoneKeyboard(axe.send),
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
