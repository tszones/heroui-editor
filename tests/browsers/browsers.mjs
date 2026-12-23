import { once } from 'node:events';
import { connect, createServer } from 'node:net';
import { chromium, devices, firefox, webkit } from 'playwright';
import { phone } from './simulator.mjs';
import { safari } from './webdriver.mjs';

const desktop = { viewport: { width: 1280, height: 900 } };
const phoneSize = ({ defaultBrowserType: _, ...device }) => device;

/**
 * Only WebKit with a window hands clipboard contents to the page. Give it a
 * virtual screen in WEBKIT_DISPLAY rather than the one somebody is using.
 */
const screen = process.env.WEBKIT_DISPLAY;
const windowed = screen && {
  headless: false,
  env: { ...process.env, DISPLAY: screen },
};

/** Firefox's usual port is one for the whole machine; two runs would share it. */
async function freePort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  server.close();
  await once(server, 'close');
  return port;
}
const marionettePort = await freePort();

/**
 * Every browser the scenes run in. `platforms` keeps a browser to the systems
 * that really have it, so the report never shows one under a wrong name.
 */
export const browsers = {
  chrome: {
    title: 'Chrome',
    type: chromium,
    launch: { channel: 'chrome' },
    context: desktop,
    ime: chromiumComposition,
  },
  edge: {
    title: 'Edge',
    platforms: ['win32'],
    type: chromium,
    launch: { channel: 'msedge' },
    context: desktop,
    ime: chromiumComposition,
  },
  firefox: {
    title: 'Firefox',
    type: firefox,
    launch: {
      args: ['-marionette', '-remote-allow-system-access'],
      env: {
        ...process.env,
        // Newer releases want this instead of the argument above.
        MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1',
        // Playwright writes its own settings too late for this one.
        MOZ_MARIONETTE_PREF_STATE_ACROSS_RESTARTS: JSON.stringify({
          'marionette.port': marionettePort,
        }),
      },
    },
    context: desktop,
    ime: firefoxComposition,
  },
  webkit: {
    title: 'WebKit',
    type: webkit,
    launch: windowed,
    clipboard: Boolean(windowed),
    // Safari reports a Mac, which decides whether shortcuts use Command.
    apple: true,
    platform: 'MacIntel',
    context: desktop,
  },
  safari: {
    title: 'Safari',
    platforms: ['darwin'],
    type: safari,
    launch: {},
    apple: true,
    // One window belongs to WebDriver at a time.
    jobs: 1,
    noIme: 'safaridriver 没有组字接口',
    macKeys: true,
    context: desktop,
  },
  ios: {
    title: 'Safari on an iPhone (simulator)',
    platforms: ['darwin'],
    type: phone,
    launch: {},
    apple: true,
    jobs: 1,
    noIme: '模拟器只收得到按键，没有组字接口',
    macKeys: true,
    // A tap puts the caret at the edge of a word, like on every iPhone.
    tapsWords: true,
    screenKeyboard: true,
    // The simulator is slow on GitHub's Intel Macs.
    limit: 180_000,
    context: {},
    touch: true,
  },
  get ipad() {
    // Only when asked for: one simulator runs at a time.
    const title = 'Safari on an iPad (simulator)';
    return { ...this.ios, title, platforms: [] };
  },
  android: {
    title: 'Chrome, phone size and touch',
    type: chromium,
    launch: { channel: 'chrome' },
    context: phoneSize(devices['Pixel 7']),
    touch: true,
    ime: chromiumComposition,
  },
  iphone: {
    title: 'WebKit, phone size and touch',
    platforms: ['linux', 'darwin'],
    type: webkit,
    apple: true,
    platform: 'iPhone',
    clipboard: false,
    context: phoneSize(devices['iPhone 15']),
    touch: true,
  },
};

/** Composition the way an input method drives Chrome: key 229, then the text. */
async function chromiumComposition(page) {
  const client = await page.context().newCDPSession(page);
  const key = (type, code) =>
    client.send('Input.dispatchKeyEvent', {
      type,
      key: 'Process',
      code,
      windowsVirtualKeyCode: 229,
      nativeVirtualKeyCode: 229,
    });
  return {
    async update(text, code = 'KeyA') {
      await key('rawKeyDown', code);
      await client.send('Input.imeSetComposition', {
        text,
        selectionStart: text.length,
        selectionEnd: text.length,
      });
      await key('keyUp', code);
    },
    async commit(text, code = 'Space') {
      await key('rawKeyDown', code);
      await client.send('Input.insertText', { text });
      await key('keyUp', code);
    },
    async cancel() {
      await key('rawKeyDown', 'Escape');
      await client.send('Input.imeSetComposition', {
        text: '',
        selectionStart: 0,
        selectionEnd: 0,
      });
      await key('keyUp', 'Escape');
    },
    close: () => client.detach(),
  };
}

/** A Marionette session, the only way into Firefox's own input method API. */
async function marionette() {
  const socket = connect(marionettePort, '127.0.0.1');
  const waiting = new Map();
  let buffer = Buffer.alloc(0);
  let last = 0;
  await new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('error', reject);
  });
  socket.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    for (;;) {
      const colon = buffer.indexOf(':');
      const size = Number(buffer.subarray(0, Math.max(colon, 0)));
      if (colon < 0 || buffer.length < colon + 1 + size) return;
      const message = JSON.parse(buffer.subarray(colon + 1, colon + 1 + size));
      buffer = buffer.subarray(colon + 1 + size);
      if (!Array.isArray(message)) continue;
      const [, id, error, result] = message;
      const { resolve, reject } = waiting.get(id);
      waiting.delete(id);
      if (error) reject(new Error(error.message));
      else resolve(result);
    }
  });
  const send = (name, params = {}) =>
    new Promise((resolve, reject) => {
      last += 1;
      waiting.set(last, { resolve, reject });
      const body = JSON.stringify([0, last, name, params]);
      socket.write(`${Buffer.byteLength(body)}:${body}`);
    });
  await send('WebDriver:NewSession', { capabilities: {} });
  await send('Marionette:SetContext', { value: 'chrome' });
  return {
    run: (script, args) => send('WebDriver:ExecuteScript', { script, args }),
    async close() {
      await send('WebDriver:DeleteSession');
      socket.destroy();
    },
  };
}

const keyCodes = { Enter: 13, Escape: 27, Control: 17, z: 90 };

/** Firefox's text input processor: the same path a system input method takes. */
async function firefoxComposition() {
  const session = await marionette();
  const step = (body, ...args) =>
    session.run(
      `const window = [...Services.wm.getEnumerator('navigator:browser')].at(-1);
       window.sceneInput ??= Cc['@mozilla.org/text-input-processor;1'].createInstance(Ci.nsITextInputProcessor);
       const input = window.sceneInput;
       if (!input.beginInputTransactionForTests(window)) throw new Error('no input transaction');
       const key = (code) => new window.KeyboardEvent('', { key: 'Process', code, keyCode: 229 });
       const press = (keys, codes) => {
         const events = keys.map((key, i) => new window.KeyboardEvent('', { key, keyCode: codes[i] }));
         for (const event of events) input.keydown(event);
         for (const event of events.reverse()) input.keyup(event);
       };
       ${body}`,
      args
    );
  return {
    async update(text, code = 'KeyA') {
      await step(
        `input.setPendingCompositionString(arguments[0]);
         input.appendClauseToPendingComposition(arguments[0].length, input.ATTR_RAW_CLAUSE);
         input.setCaretInPendingComposition(arguments[0].length);
         input.flushPendingComposition(key(arguments[1]));
         input.keyup(key(arguments[1]));`,
        text,
        code
      );
    },
    async commit(text, code = 'Space') {
      await step(
        `input.commitCompositionWith(arguments[0], key(arguments[1]));
         input.keyup(key(arguments[1]));`,
        text,
        code
      );
    },
    async cancel() {
      await step(
        `input.cancelComposition(key('Escape')); input.keyup(key('Escape'));`
      );
    },
    /** Playwright cannot press keys once this input processor is in charge. */
    async press(combination) {
      const keys = combination.split('+');
      const codes = keys.map((key) => keyCodes[key]);
      await step('press(arguments[0], arguments[1]);', keys, codes);
    },
    close: () => session.close(),
  };
}
