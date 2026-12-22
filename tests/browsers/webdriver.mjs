import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { Keyboard, Mouse } from './webdriver-input.mjs';
import { Locator } from './webdriver-locator.mjs';

/**
 * Real Safari speaks WebDriver and not Playwright's protocol. This offers the
 * part of Playwright's interface the scenes use on top of `safaridriver`, which
 * every Mac has.
 */

const TIMEOUT = 10_000;

/**
 * One connection per call: `safaridriver` closes idle ones, and a call that
 * takes such a connection at that moment is lost.
 */
function call(method, url, body) {
  return new Promise((resolve, reject) => {
    const data = body && JSON.stringify(body);
    const headers = data && {
      'content-type': 'application/json',
      'content-length': Buffer.byteLength(data),
    };
    const sent = request(url, { method, headers, agent: false }, (answer) => {
      let text = '';
      answer.setEncoding('utf8');
      answer.on('data', (part) => {
        text += part;
      });
      answer.on('error', reject);
      answer.on('end', () =>
        resolve({ ok: answer.statusCode < 400, ...JSON.parse(text) })
      );
    });
    sent.on('error', reject);
    sent.end(data);
  });
}

class Session {
  constructor(base) {
    this.base = base;
  }

  async send(method, path, body) {
    const { ok, value } = await call(
      method,
      `${this.base}${path}`,
      method === 'POST' ? (body ?? {}) : undefined
    );
    if (ok) return value;
    const error = new Error(`${value?.error}: ${value?.message}`);
    error.code = value?.error;
    throw error;
  }

  /** Runs a function in the page and waits for the promise it may return. */
  async evaluate(work, ...args) {
    const script = `const args = [...arguments];
      const done = args.pop();
      Promise.resolve()
        .then(() => (${work})(...args))
        .then((value) => done({ value }), (error) => done({ error: String(error) }));`;
    const answer = await this.send('POST', '/execute/async', { script, args });
    if (answer.error) throw new Error(answer.error);
    return answer.value ?? undefined;
  }
}

class Page {
  constructor(session, { viewport, touch }) {
    this.session = session;
    this.viewport = viewport;
    this.listeners = [];
    this.keyboard = new Keyboard(session);
    this.mouse = new Mouse(session, touch ? 'touch' : 'mouse');
    this.touchscreen = { tap: (x, y) => this.mouse.click(x, y) };
    this.root = new Locator(this, []);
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
  /** WebDriver sends no events, so the page keeps its own list. */
  async collectErrors() {
    const errors = await this.evaluate(() => window.pageErrors ?? []);
    for (const error of errors) for (const tell of this.listeners) tell(error);
  }
  goto(url) {
    return this.session.send('POST', '/url', { url });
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
  async screenshot({ path }) {
    const image = await this.session.send('GET', '/screenshot');
    writeFileSync(path, Buffer.from(image, 'base64'));
  }
  /** Sizes the window so the page itself gets the wanted number of pixels. */
  async resize() {
    const { width, height } = this.viewport;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const rect = await this.session.send('GET', '/window/rect');
      const inner = await this.evaluate(() => [innerWidth, innerHeight]);
      if (inner[0] === width && inner[1] === height) return;
      await this.session.send('POST', '/window/rect', {
        x: 0,
        y: 0,
        width: rect.width + width - inner[0],
        height: rect.height + height - inner[1],
      });
    }
    await this.measure();
  }
  /** The size the page really has, when nobody can choose it. */
  async measure() {
    const inner = await this.evaluate(() => [innerWidth, innerHeight]);
    this.viewport = { width: inner[0], height: inner[1] };
  }
}

async function freePort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  server.close();
  await once(server, 'close');
  return port;
}

async function startDriver() {
  const port = await freePort();
  const driver = spawn('safaridriver', ['--port', String(port)], {
    stdio: 'inherit',
  });
  const base = `http://localhost:${port}`;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const ready = await call('GET', `${base}/status`).catch(() => null);
    if (ready?.ok) return { driver, base };
    await sleep(100);
  }
  driver.kill();
  throw new Error('safaridriver did not start');
}

/** On a new Mac the first start of Safari can take longer than its driver waits. */
async function openSession(base, capabilities) {
  const wanted = { alwaysMatch: { browserName: 'safari', ...capabilities } };
  for (let left = 3; ; left -= 1) {
    try {
      return await new Session(base).send('POST', '/session', {
        capabilities: wanted,
      });
    } catch (error) {
      if (left === 1 || error.code !== 'session not created') throw error;
    }
  }
}

/** Stands in for Playwright's browser types. */
export const safari = {
  async launch({ capabilities, touch = false }) {
    const { driver, base } = await startDriver();
    const opened = await openSession(base, capabilities).catch((error) => {
      driver.kill();
      throw error;
    });
    const session = new Session(`${base}/session/${opened.sessionId}`);
    await session.send('POST', '/timeouts', { script: 30_000 });
    const { browserVersion, 'safari:platformVersion': system } =
      opened.capabilities;
    return {
      version: () => `${browserVersion}${system ? ` (${system})` : ''}`,
      async newContext({ viewport }) {
        return {
          setDefaultTimeout() {},
          setDefaultNavigationTimeout() {},
          async newPage() {
            const page = new Page(session, { viewport, touch });
            if (touch) await page.measure();
            else await page.resize();
            return page;
          },
          async close() {
            // Keys and buttons a failed scene still holds.
            await session.send('DELETE', '/actions').catch(() => {});
            await session.send('POST', '/url', { url: 'about:blank' });
          },
        };
      },
      async close() {
        await session.send('DELETE', '').catch(() => {});
        driver.kill();
      },
    };
  },
};
