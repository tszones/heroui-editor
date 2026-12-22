import { execFile, spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const adbPath =
  process.env.ADB ??
  join(
    process.env.ANDROID_HOME ?? join(homedir(), 'Android/Sdk'),
    'platform-tools/adb'
  );

export const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** An Android phone or emulator: real fingers through adb, reading through Chrome's debugger. */
export class Phone {
  constructor({
    serial = process.env.ANDROID_SERIAL ?? 'emulator-5570',
    port = 9335,
  } = {}) {
    this.serial = serial;
    this.port = port;
    this.id = 0;
    this.waiting = new Map();
  }

  adb(...args) {
    return run(adbPath, ['-s', this.serial, ...args], {
      timeout: 180_000,
      maxBuffer: 1 << 26,
    }).then(({ stdout }) => stdout);
  }

  sh(command) {
    return this.adb('shell', command);
  }

  async shot(file) {
    const { stdout } = await run(
      adbPath,
      ['-s', this.serial, 'exec-out', 'screencap', '-p'],
      { maxBuffer: 1 << 26, encoding: 'buffer' }
    );
    await writeFile(file, stdout);
  }

  /** Records the screen until the returned function is called with a file name. */
  record() {
    const child = spawn(adbPath, [
      '-s',
      this.serial,
      'shell',
      'screenrecord --bit-rate 3000000 --size 540x1200 /sdcard/rec.mp4',
    ]);
    const ended = new Promise((done) => child.on('exit', done));
    return async (file) => {
      await this.sh('pkill -INT screenrecord').catch(() => {});
      await ended;
      await wait(300);
      await this.adb('pull', '/sdcard/rec.mp4', file);
    };
  }

  async connect(match = () => true) {
    await this.adb(
      'forward',
      `tcp:${this.port}`,
      'localabstract:chrome_devtools_remote'
    );
    let target;
    for (let left = 40; left > 0 && !target; left -= 1) {
      const pages = await fetch(`http://localhost:${this.port}/json`)
        .then((response) => response.json())
        .catch(() => []);
      target = pages.find((page) => page.type === 'page' && match(page));
      if (!target) await wait(250);
    }
    if (!target) throw new Error('Chrome has no page to drive');
    // A tab in the background answers nothing, so bring this one to the front.
    await fetch(`http://localhost:${this.port}/json/activate/${target.id}`);
    this.socket?.close();
    this.socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((done, fail) => {
      this.socket.onopen = done;
      this.socket.onerror = fail;
    });
    this.logs = [];
    this.socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.id) {
        this.waiting.get(message.id)?.(message);
        this.waiting.delete(message.id);
      } else if (message.method === 'Runtime.exceptionThrown') {
        const { exception, text } = message.params.exceptionDetails;
        this.logs.push(exception?.description ?? text);
      }
    };
    await this.send('Runtime.enable');
    await this.send('Page.enable');
  }

  send(method, params = {}) {
    this.id += 1;
    const id = this.id;
    return new Promise((done, fail) => {
      const timer = setTimeout(() => {
        this.waiting.delete(id);
        fail(new Error(`${method} got no answer`));
      }, 20_000);
      this.waiting.set(id, (message) => {
        clearTimeout(timer);
        if (message.error) fail(new Error(message.error.message));
        else done(message.result);
      });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  /** What "Desktop site" in Chrome's menu tells the page; tablets start so. */
  desktopSite(on) {
    return this.send('Emulation.setUserAgentOverride', {
      userAgent: on
        ? 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
        : '',
      platform: on ? 'Linux armv81' : '',
    });
  }

  /** Runs a function in the page. */
  async page(work, ...args) {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', {
      expression: `(${work})(...${JSON.stringify(args)})`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails)
      throw new Error(
        exceptionDetails.exception?.description ?? exceptionDetails.text
      );
    return result.value;
  }

  async goto(url) {
    await this.page(() => {
      window.leaving = true;
    });
    await this.send('Page.navigate', { url });
    await this.until(
      () => !window.leaving && document.readyState === 'complete'
    );
    await this.measure();
  }

  async until(work, ...args) {
    for (let left = 60; left > 0; left -= 1) {
      const value = await this.page(work, ...args).catch(() => null);
      if (value) return value;
      await wait(200);
    }
    throw new Error(`never happened: ${work}`);
  }

  /** Where the page ends on the screen; the address bar moves only its top. */
  async measure() {
    const frame = await this.sh(
      'dumpsys window displays | grep -oE "init=[0-9]+x[0-9]+|cur=[0-9]+x[0-9]+" | tail -1; dumpsys window | grep -oE "type=navigationBars[^}]*frame=\\[[0-9]+,[0-9]+\\]\\[[0-9]+,[0-9]+\\]"'
    );
    const [, width, height] = frame.match(/=(\d+)x(\d+)/).map(Number);
    // After a turn the bar of the old position stays in the list.
    const bars = frame.matchAll(
      /navigationBars[^[]*\[(\d+),(\d+)\]\[(\d+),(\d+)\]/g
    );
    const bar = [...bars].find(
      ([, , top, , bottom]) => Number(bottom) === height && Number(top) > 0
    );
    this.screen = { width, height };
    this.left = 0;
    this.density = Number((await this.sh('wm density')).match(/(\d+)\s*$/)[1]);
    this.bottom = bar ? Number(bar[2]) : height;
  }

  /** From the layout viewport to the screen. */
  async toScreen(x, y) {
    const view = await this.page(() => ({
      dpr: devicePixelRatio,
      left: visualViewport.offsetLeft,
      top: visualViewport.offsetTop,
      scale: visualViewport.scale,
      height: visualViewport.height * visualViewport.scale,
      screen: screen.height,
    }));
    // The keyboard covers the lower part; the top stays put.
    if (view.height > view.screen * 0.7)
      this.top = this.bottom - view.height * view.dpr;
    const { top } = this;
    return {
      x: Math.round(this.left + (x - view.left) * view.scale * view.dpr),
      y: Math.round(top + (y - view.top) * view.scale * view.dpr),
    };
  }

  /** 0 upright, 1 on its side. */
  async turn(rotation) {
    await this.sh(
      `settings put system accelerometer_rotation 0; settings put system user_rotation ${rotation}`
    );
    // A busy phone reports the old bars for a while after it has turned.
    for (let left = 20; left > 0; left -= 1) {
      await wait(500);
      await this.measure();
      const { width, height } = this.screen;
      const turned = rotation % 2 === (width > height ? 1 : 0);
      if (turned && this.bottom <= height && this.bottom > height * 0.8) break;
    }
    await wait(1000);
  }

  tap(x, y) {
    return this.sh(`input tap ${x} ${y}`);
  }

  /** A button of the system, like Copy above selected text. */
  async tapSystem(name) {
    for (let left = 6; left > 0; left -= 1) {
      const windows = await this.sh(
        'uiautomator dump --windows /sdcard/windows.xml >/dev/null; cat /sdcard/windows.xml'
      );
      const node = windows
        .split('<node ')
        .find((node) => node.includes(`text="${name}"`));
      const box = node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
      if (box) {
        const [x1, y1, x2, y2] = box.slice(1).map(Number);
        return this.tap(Math.round((x1 + x2) / 2), Math.round((y1 + y2) / 2));
      }
      await wait(400);
    }
    throw new Error(`the system shows no "${name}"`);
  }

  /** A finger that rests before it lets go; a swipe can end too early. */
  async drag(from, to) {
    const middle = [
      Math.round((from.x + to.x) / 2),
      Math.round((from.y + to.y) / 2),
    ];
    const steps = [
      `DOWN ${from.x} ${from.y}`,
      `MOVE ${middle.join(' ')}`,
      `MOVE ${to.x} ${to.y}`,
      `MOVE ${to.x} ${to.y}`,
      `UP ${to.x} ${to.y}`,
    ];
    await this.sh(
      steps.map((step) => `input motionevent ${step}`).join('; sleep 0.25; ')
    );
  }

  async tapPage(x, y) {
    const point = await this.toScreen(x, y);
    await this.tap(point.x, point.y);
  }

  longPress(x, y, ms = 700) {
    return this.sh(`input swipe ${x} ${y} ${x} ${y} ${ms}`);
  }

  async describe() {
    const text = await this.sh(
      'getprop ro.build.version.release; dumpsys package com.android.chrome | grep -m1 -o "versionName=[0-9.]*"; dumpsys package com.google.android.inputmethod.latin | grep -m1 -o "versionName=[0-9.]*"; wm size | grep -o "[0-9]*x[0-9]*"; wm density | grep -o "[0-9]*$"'
    );
    const [android, chrome, gboard, size, density] = text
      .trim()
      .split(/\s+/)
      .map((part) => part.replace('versionName=', ''));
    return `Android ${android}, Chrome ${chrome}, Gboard ${gboard}, ${size} @${density}`;
  }

  close() {
    this.socket?.close();
  }
}
