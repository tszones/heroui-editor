import assert from 'node:assert/strict';
import { once } from 'node:events';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { registryFiles } from '../site/lib/registry.ts';
import { registryCli, registryPath } from '../site/lib/registry-catalog.ts';
import { packCore } from './pack-core.ts';
import { runBun } from './run-bun.ts';

const require = createRequire(import.meta.url);
function versions(names: string[]) {
  return Object.fromEntries(
    names.map((name) => [name, require(name + '/package.json').version])
  );
}

function createHost(host: string) {
  mkdirSync(host);
  const write = (file: string, content: string | object) =>
    writeFileSync(
      join(host, file),
      typeof content === 'string' ? content : JSON.stringify(content)
    );
  write('package.json', {
    name: 'editor-install-check',
    private: true,
    type: 'module',
    dependencies: {
      ...versions(['react', 'react-dom', '@heroui/react', '@heroui/styles']),
      'heroui-editor': 'file:../editor.tgz',
    },
    devDependencies: versions([
      'vite',
      '@vitejs/plugin-react',
      'tailwindcss',
      '@tailwindcss/vite',
      'typescript',
      '@types/react',
      '@types/react-dom',
    ]),
  });
  write('tsconfig.json', typeConfig);
  write('components.json', componentConfig);
  writeApp(write);
}

const typeConfig = {
  compilerOptions: {
    target: 'ES2022',
    module: 'ESNext',
    moduleResolution: 'bundler',
    jsx: 'react-jsx',
    lib: ['ES2022', 'DOM', 'DOM.Iterable', 'ES2023.Intl', 'ESNext.Disposable'],
    strict: true,
    noEmit: true,
    noUnusedLocals: true,
    verbatimModuleSyntax: true,
    paths: { '@/*': ['./src/*'] },
  },
  include: ['src', 'main.tsx'],
};

const componentConfig = {
  style: 'new-york',
  rsc: false,
  tsx: true,
  tailwind: {
    config: '',
    css: 'index.css',
    baseColor: 'neutral',
    cssVariables: true,
  },
  aliases: {
    components: '@/widgets',
    ui: '@/widgets/ui',
    lib: '@/lib',
    utils: '@/lib/utils',
    hooks: '@/hooks',
  },
};

function writeApp(write: (file: string, content: string) => void) {
  write(
    'index.html',
    '<div id="root"></div><script type="module" src="/main.tsx"></script>'
  );
  write(
    'vite.config.ts',
    `import react from '@vitejs/plugin-react';
    import tailwind from '@tailwindcss/vite';
    export default { plugins: [react(), tailwind()] };`
  );
  write(
    'index.css',
    `@import "tailwindcss";
    @import "@heroui/styles";
    @import "heroui-editor/styles.css";`
  );
  write(
    'main.tsx',
    `import { createRoot } from 'react-dom/client';
    import { Editor } from 'heroui-editor';
    import { BasicEditor } from './src/widgets/editor/basic-editor';
    import './index.css';
    function App() {
      return (
        <>
          <BasicEditor ariaLabel="Note" />
          <Editor
            ariaLabel="Document"
            className="h-56"
            variants={{
              table: 'striped',
              floatingToolbar: 'pill',
              heading: 'editorial',
              slashMenu: 'compact',
            }}
            onChange={() => {}}
          />
        </>
      );
    }
    createRoot(document.getElementById('root')!).render(<App />);`
  );
}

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
  assert.deepEqual(readdirSync(dir).sort(), [
    'LICENSE',
    'README.md',
    'dist',
    'package.json',
    'src',
    'styles.css',
  ]);
  const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  assert.equal(manifest.private, undefined);
  assert.deepEqual(manifest.publishConfig, { access: 'public' });
  assert.equal(manifest.version, '0.1.2');
  assert.equal(manifest.author, 'Tszones');
  assert.deepEqual(manifest.bugs, {
    url: 'https://github.com/tszones/heroui-editor/issues',
  });
  assert.deepEqual(manifest.sideEffects, ['*.css']);
  assert.ok(manifest.keywords?.includes('lexical'));
  assert.equal(manifest.exports['./package.json'], './package.json');
  assert.equal(manifest.dependencies['@modelcontextprotocol/sdk'], undefined);
  for (const name of [
    'lexical',
    '@lexical/react',
    'mermaid',
    'prismjs',
    'react-aria',
  ])
    assert.equal(typeof manifest.dependencies[name], 'string', name);
  assert.equal(typeof manifest.peerDependencies.react, 'string');
  assert.equal(typeof manifest.peerDependencies['@heroui/react'], 'string');
  assert.equal(readdirSync(dir).includes('server'), false);
  assert.doesNotMatch(
    JSON.stringify(manifest),
    /catalog:|workspace:|file:|link:/
  );
  for (const file of readdirSync(join(dir, 'dist')))
    assert.match(file, /\.(js|d\.ts|css)$/);
  const css = relativeCssFiles(join(dir, 'src'));
  assert.ok(css.includes('editor-variants.css'));
  for (const file of css)
    assert.equal(existsSync(join(dir, 'dist', file)), true);
  assert.match(
    readFileSync(join(dir, 'dist/editor-variants.js'), 'utf8'),
    /import ['"]\.\/editor-variants\.css['"]/
  );
  const app = readFileSync(join(host, 'main.tsx'), 'utf8');
  assert.match(app, /import \{ Editor \} from 'heroui-editor'/);
  assert.match(app, /variants=\{\{/);
  assert.ok(readdirSync(join(dir, 'src')).includes('index.ts'));
  assert.equal(
    readFileSync(join(dir, 'styles.css'), 'utf8').trim(),
    '@source "./dist";'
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
  } finally {
    server.close();
  }
}

const work = mkdtempSync(join(tmpdir(), 'editor-install-'));
const host = join(work, 'host');
try {
  await packCore(join(work, 'editor.tgz'), { publicRelease: true });
  createHost(host);
  await runBun(host, 'install', '--ignore-scripts');
  checkArchive(host);
  await addFiles(host);
  await runBun(host, 'run', 'tsc', '--noEmit');
  await runBun(host, 'run', 'vite', 'build');
  process.stdout.write(
    'Verified the archive, registry paths, local toolbar edits, diff, types and build.\n'
  );
} finally {
  rmSync(work, { recursive: true, force: true });
}
