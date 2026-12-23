import { execFile } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const builder = fileURLToPath(new URL('./build-page.mjs', import.meta.url));

/** Builds the test page into a new folder, so two runs never share one. */
export async function buildPage() {
  const folder = mkdtempSync(join(tmpdir(), 'heroui-editor-browsers-'));
  await promisify(execFile)(process.execPath, [builder, folder]);
  return folder;
}

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

/**
 * Files that arrive later than others, for browsers whose requests nobody can
 * hold back: a pattern and what has to happen first.
 */
let late = [];
export const deliverLate = (pattern, first) => late.push({ pattern, first });
export const deliverAll = () => {
  late = [];
};

export async function serve(folder) {
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    for (const { pattern, first } of late)
      if (pattern.test(pathname)) await first();
    const file = join(folder, pathname === '/' ? 'index.html' : pathname);
    const found =
      file.startsWith(folder + sep) &&
      existsSync(file) &&
      statSync(file).isFile();
    if (!found) {
      response.writeHead(404).end();
      return;
    }
    response.setHeader(
      'content-type',
      types[extname(file)] ?? 'application/octet-stream'
    );
    // A scene can hold a file back, so none may come from memory.
    response.setHeader('cache-control', 'no-store');
    createReadStream(file).pipe(response);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return {
    // Clipboard access needs a secure context, which localhost is.
    url: `http://localhost:${server.address().port}`,
    close: () => server.close(),
  };
}
