import { once } from 'node:events';
import { createServer } from 'node:http';

/**
 * Runs functions in a page nobody drives: the page itself loads the next one as
 * a module and sends back what it returned. It gets there with a script this
 * server puts in front of every page it passes on.
 */

const LIMIT = 60_000;
/** The first page also waits for the browser to start for the first time. */
const FIRST = 240_000;

/** Runs in the page, so it uses nothing from this file. */
async function listen() {
  const page = Math.random().toString(36).slice(2);
  if (document.readyState !== 'complete')
    await new Promise((loaded) => {
      addEventListener('load', loaded, { once: true });
    });
  for (let turn = 1; ; turn += 1) {
    const next = `/line/next?page=${page}&turn=${turn}`;
    const step = await import(next).catch(() => null);
    if (!step) {
      await new Promise((again) => {
        setTimeout(again, 200);
      });
      continue;
    }
    const answer = await Promise.resolve()
      .then(() => step.default(...step.args))
      .then(
        (value) => ({ value }),
        (error) => ({ error: String(error) })
      );
    await fetch(`/line/answer?id=${step.id}`, {
      method: 'POST',
      body: JSON.stringify(answer),
    }).catch(() => {});
  }
}

const script = `<script>(${listen})();</script>`;
const empty = `<!doctype html><html lang="en"><head>${script}<meta name="viewport" content="width=device-width, initial-scale=1"><title>Between two scenes</title></head><body></body></html>`;

async function bodyOf(request) {
  let text = '';
  for await (const part of request.setEncoding('utf8')) text += part;
  return JSON.parse(text);
}

/** Resolves once `start` calls what it is given, or fails after a while. */
function within(what, start, limit = LIMIT) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timeout ${limit}ms: ${what}`)),
      limit
    );
    const done = (value) => {
      clearTimeout(timer);
      resolve(value);
    };
    Promise.resolve(start(done)).catch(reject);
  });
}

class Line {
  /** The page that is listening, and its request that waits for a step. */
  page = null;
  idle = null;
  /** Where the pages really come from. */
  source = '';
  last = 0;
  steps = [];
  asked = new Map();
  arrived = () => {};

  constructor(visit) {
    this.visit = visit;
    this.server = createServer((request, response) => {
      this.answer(request, response).catch(() => {
        response.writeHead(502).end();
      });
    });
  }

  async start() {
    this.server.listen(0, '127.0.0.1');
    await once(this.server, 'listening');
    this.base = `http://localhost:${this.server.address().port}`;
  }

  async answer(request, response) {
    const { pathname, searchParams } = new URL(request.url, this.base);
    if (pathname === '/line/empty') {
      response.setHeader('content-type', 'text/html; charset=utf-8');
      response.end(empty);
    } else if (pathname === '/line/next') {
      this.wait(searchParams.get('page'), response);
    } else if (pathname === '/line/answer') {
      const answer = await bodyOf(request);
      response.end();
      this.asked.get(Number(searchParams.get('id')))?.(answer);
    } else await this.pass(request, response);
  }

  wait(page, response) {
    this.idle = response;
    response.on('close', () => {
      if (this.idle === response) this.idle = null;
    });
    if (this.page !== page) {
      this.page = page;
      this.arrived();
    }
    this.next();
  }

  next() {
    if (!this.idle || !this.steps.length) return;
    this.idle.setHeader('content-type', 'text/javascript');
    this.idle.end(this.steps.shift());
    this.idle = null;
  }

  async pass(request, response) {
    const answer = await fetch(new URL(request.url, this.source));
    const type = answer.headers.get('content-type') ?? '';
    response.writeHead(answer.status, {
      'content-type': type,
      // A scene can hold a file back, so none may come from memory.
      'cache-control': 'no-store',
    });
    if (type.startsWith('text/html'))
      response.end((await answer.text()).replace('<head>', `<head>${script}`));
    else response.end(Buffer.from(await answer.arrayBuffer()));
  }

  async evaluate(work, ...args) {
    this.last += 1;
    const id = this.last;
    const answer = await within(String(work).slice(0, 200), (done) => {
      this.asked.set(id, done);
      this.steps.push(
        `export const id = ${id};
export const args = ${JSON.stringify(args)};
export default ${work};`
      );
      this.next();
    }).finally(() => this.asked.delete(id));
    if (answer.error) throw new Error(answer.error);
    return answer.value ?? undefined;
  }

  /** Opens a page and waits until it is loaded. Without one, an empty page. */
  async open(url) {
    if (url) this.source = url;
    const place = url ? new URL(url) : { pathname: '/line/empty', search: '' };
    const target = `${this.base}${place.pathname}${place.search}`;
    const visit = (done) => {
      this.arrived = done;
      return this.visit(target);
    };
    const follow = (done) => {
      this.arrived = done;
      return this.evaluate((next) => {
        setTimeout(() => location.assign(next));
      }, target);
    };
    const what = `opening ${target}`;
    if (
      this.page &&
      (await within(what, follow).catch(() => 'lost')) !== 'lost'
    )
      return;
    // The first page, or the one before does not answer any more.
    this.page = null;
    this.steps = [];
    await within(what, visit, FIRST);
  }

  close() {
    this.server.close();
    this.server.closeAllConnections();
  }
}

/** `visit` opens the first page; later ones are opened from the page itself. */
export async function openLine(visit) {
  const line = new Line(visit);
  await line.start();
  return line;
}
