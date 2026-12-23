import assert from 'node:assert/strict';
import { once } from 'node:events';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import source from '../package.json';
import { registryFiles } from '../site/lib/registry.ts';
import { registryCli, registryPath } from '../site/lib/registry-catalog.ts';
import { addBlocks } from './check-install-blocks.ts';
import { checkDoctor } from './check-install-doctor.ts';
import { createHost } from './check-install-host.ts';
import { addStyles } from './check-install-styles.ts';
import { packCore } from './pack-core.ts';
import { runBun } from './run-bun.ts';

function relativeCssFiles(directory: string, base = directory): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...relativeCssFiles(path, base));
    else if (entry.name.endsWith('.css')) found.push(relative(base, path));
  }
  return found.sort();
}

function checkArchive(host: string) {
  const dir = join(host, 'node_modules/heroui-editor');
  // Bun adds its own marker and nested dependencies while installing.
  const added = ['.bun-tag', 'node_modules'];
  const shipped = readdirSync(dir).filter((name) => !added.includes(name));
  for (const name of ['react-aria', 'react-aria-components', 'lexical'])
    assert.equal(existsSync(join(dir, 'node_modules', name)), false, name);
  assert.deepEqual(shipped.sort(), [
    'CHANGELOG.md',
    'LICENSE',
    'README.md',
    'bin',
    'dist',
    'package.json',
    'src',
    'styles.css',
  ]);
  const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  assert.equal(manifest.private, undefined);
  assert.deepEqual(manifest.publishConfig, { access: 'public' });
  assert.equal(manifest.version, source.version);
  assert.equal(manifest.author, 'Tszones');
  assert.deepEqual(manifest.bugs, {
    url: 'https://github.com/tszones/heroui-editor/issues',
  });
  assert.deepEqual(manifest.sideEffects, ['*.css', './dist/prism-global.js']);
  assert.ok(manifest.keywords?.includes('lexical'));
  assert.equal(manifest.exports['./package.json'], './package.json');
  assert.equal(manifest.dependencies['@modelcontextprotocol/sdk'], undefined);
  for (const name of ['lexical', '@lexical/react', 'mermaid', 'prismjs'])
    assert.equal(typeof manifest.dependencies[name], 'string', name);
  assert.equal(typeof manifest.peerDependencies.react, 'string');
  assert.equal(typeof manifest.peerDependencies['@heroui/react'], 'string');
  assert.equal(readdirSync(dir).includes('server'), false);
  assert.doesNotMatch(
    JSON.stringify(manifest),
    /catalog:|workspace:|file:|link:/
  );
  for (const file of readdirSync(join(dir, 'dist'), {
    recursive: true,
    withFileTypes: true,
  }))
    if (file.isFile() && file.name !== 'LICENSE')
      assert.match(file.name, /\.(js|d\.ts|css)$/);
  // The only one of them: the package whose code we ship ourselves.
  assert.deepEqual(
    readdirSync(join(dir, 'dist'), { recursive: true })
      .map(String)
      .filter((file) => file.endsWith('LICENSE')),
    [join('code-prism', 'LICENSE')]
  );
  for (const { import: entry } of Object.values<{ import?: string }>(
    manifest.exports
  ))
    if (entry)
      assert.doesNotMatch(
        readFileSync(join(dir, entry), 'utf8'),
        /^export \*/m
      );
  const css = relativeCssFiles(join(dir, 'src'));
  assert.ok(css.includes('editor-variants.css'));
  assert.ok(css.includes('editor-overlays.css'));
  for (const file of css)
    assert.equal(existsSync(join(dir, 'dist', file)), true);
  const app = readFileSync(join(host, 'main.tsx'), 'utf8');
  assert.match(app, /import \{ Editor \} from 'heroui-editor'/);
  assert.match(app, /variants=\{\{/);
  assert.ok(readdirSync(join(dir, 'src')).includes('index.ts'));
  assert.equal(
    readFileSync(join(dir, 'styles.css'), 'utf8').trim(),
    '@import "./dist/styles.css";\n@source "./dist";'
  );
}

async function addFiles(host: string) {
  const files = registryFiles('http://localhost');
  const server = createServer((req, res) => {
    const body = files.get(req.url ?? '');
    res.writeHead(body ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    assert(address && typeof address === 'object');
    const origin = 'http://127.0.0.1:' + address.port;
    const basic = origin + registryPath('basic-editor');
    const add = (...args: string[]) =>
      runBun(host, 'x', '--bun', registryCli, 'add', basic, ...args);
    await add(
      origin + registryPath('click-to-edit'),
      origin + registryPath('sheet-editor'),
      '--yes'
    );
    const dir = join(host, 'src/widgets/editor');
    assert.deepEqual(readdirSync(dir).sort(), [
      'basic-editor.tsx',
      'click-to-edit.tsx',
      'format-toolbar.tsx',
      'sheet-editor.tsx',
    ]);
    const toolbar = join(dir, 'format-toolbar.tsx');
    const source = readFileSync(toolbar, 'utf8');
    assert.match(source, /MIT License/);
    const edited = source
      .replace("['underline', Underline],", '')
      .replace('Underline, ', '');
    assert.doesNotMatch(edited, /Underline/);
    writeFileSync(toolbar, edited);
    assert.match(await add('--diff'), /Underline/);
    assert.equal(readFileSync(toolbar, 'utf8'), edited);
    await addStyles(host, origin);
    await addBlocks(host, origin);
  } finally {
    server.close();
  }
}

/** `--keep` leaves the project behind, to open its build in a browser. */
const keep = process.argv.includes('--keep');
const work = mkdtempSync(join(tmpdir(), 'editor-install-'));
const host = join(work, 'host');
try {
  await packCore(join(work, 'editor.tgz'), { publicRelease: true });
  createHost(host);
  await runBun(host, 'install', '--ignore-scripts');
  checkArchive(host);
  await addFiles(host);
  await runBun(host, 'run', 'tsc', '--noEmit');
  await runBun(host, 'run', 'src/read-blocks.tsx');
  await runBun(host, 'run', 'vite', 'build');
  await checkDoctor(host, 'index.css');
  process.stdout.write(
    'Verified the archive, registry paths, local toolbar edits, diff, every component style, blocks from one file, types, build and doctor.\n'
  );
  if (keep) process.stdout.write('Kept ' + host + '\n');
} finally {
  if (!keep) rmSync(work, { recursive: true, force: true });
}
