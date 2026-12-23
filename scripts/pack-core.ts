import {
  constants,
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import manifest from '../package.json';
import { nameExports } from './named-exports.ts';
import { ownCodeDependencies, ownCodePackages } from './own-code-packages.ts';
import { runBun } from './run-bun.ts';
import { splitImports } from './split-imports.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);

// The npm package is the editor core. Site auth, billing and the MCP server
// (scripts/mcp.ts, site/lib/agent-mcp.ts) stay out of it.
const nonCoreDependencies = new Set([
  '@modelcontextprotocol/sdk',
  '@tszones/auth',
  'better-auth',
  'drizzle-orm',
  'stripe',
]);

// `src` must not import these: a copy of our own would not share the app's
// locale and overlays. They are listed because HeroUI 3.2.3 and later expects
// the project to have them, and yarn 1 installs no peer dependencies. The wide
// ranges accept whatever release the project already uses.
const heroUiPeers: Record<string, string> = {
  '@internationalized/date': '^3.12.0',
  'react-aria': '^3.47.0',
  'react-aria-components': '^1.16.0',
};

// One file without imports, outside `dist`: Tailwind scans `dist` for class
// names, and no entry of the package leads here.
const command = 'bin/heroui-editor.js';

// The oldest release that `check-frameworks.ts vite-min` builds and types in.
const heroUi = '^3.0.0';

// Hosts use this package too; an exact version would install a second copy.
const sharedDependencies = new Set(['mermaid']);

export type CoreManifestSource = {
  name: string;
  description: string;
  version: string;
  type: string;
  license: string;
  homepage: string;
  repository: { type: string; url: string };
  exports: Record<string, { import: string }>;
  dependencies: Record<string, string>;
  peerDependencies: Record<string, string>;
};

export function coreManifest(
  release = false,
  source: CoreManifestSource = manifest
) {
  const dependencies: Record<string, string> = Object.fromEntries(
    Object.entries(source.dependencies).filter(
      ([name]) => !nonCoreDependencies.has(name)
    )
  );
  const peerDependencies = { ...source.peerDependencies };
  for (const name of ['@heroui/react', '@heroui/styles']) {
    peerDependencies[name] = heroUi;
    delete dependencies[name];
  }
  for (const name of Object.keys(dependencies)) {
    // Resolve installed exact versions for both workspace catalogs and the
    // public export, where Copybara rewrites catalog specs to semver ranges.
    if (name in heroUiPeers) {
      dependencies[name] = heroUiPeers[name];
      continue;
    }
    const { version } = require(name + '/package.json');
    dependencies[name] = sharedDependencies.has(name) ? '^' + version : version;
  }
  const { name, description, version, type, license } = source;
  const entries = Object.entries(source.exports).map(([key, entry]) => {
    const base = entry.import
      .replace('./src/', './dist/')
      .replace(/\.tsx?$/, '');
    return [key, { types: base + '.d.ts', import: base + '.js' }];
  });
  return {
    name,
    description,
    version,
    keywords: [
      'block-editor',
      'heroui',
      'lexical',
      'react',
      'rich-text',
      'tailwindcss',
    ],
    author: 'Tszones',
    bugs: { url: 'https://github.com/tszones/heroui-editor/issues' },
    // Bundlers drop bare imports from files missing here. prism-global.js must
    // run before the Prism grammars or production bundles fail to start.
    sideEffects: ['*.css', './dist/prism-global.js'],
    type,
    license,
    homepage: source.homepage,
    repository: source.repository,
    ...(release ? {} : { private: true }),
    main: './dist/index.js',
    types: './dist/index.d.ts',
    exports: {
      ...Object.fromEntries(entries),
      './styles.css': './styles.css',
      './reader.css': './dist/reader.css',
      './package.json': './package.json',
    },
    bin: { [name]: './' + command },
    files: ['dist', 'src', 'bin', 'styles.css', 'CHANGELOG.md'],
    ...(release ? { publishConfig: { access: 'public' } } : {}),
    dependencies: ownCodeDependencies(dependencies),
    peerDependencies,
  };
}

/** tsc leaves CSS imports in place, so the same relative path must exist in dist. */
function copyStyles(sourceRoot: string, destinationRoot: string) {
  const visit = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const source = join(directory, entry.name);
      if (entry.isDirectory()) {
        visit(source);
        continue;
      }
      if (!entry.name.endsWith('.css')) continue;
      const destination = join(destinationRoot, relative(sourceRoot, source));
      mkdirSync(dirname(destination), { recursive: true });
      copyFileSync(source, destination);
    }
  };
  visit(sourceRoot);
}

/** Compile in a fresh directory, separate from both the source and the Vite site. */
export async function stageCore(options: { publicRelease?: boolean } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'heroui-editor-pack-'));
  try {
    await runBun(
      root,
      'run',
      'tsc',
      '-p',
      'scripts/tsconfig.core.json',
      '--outDir',
      join(dir, 'dist')
    );
    splitImports(join(dir, 'dist'));
    copyStyles(join(root, 'src'), join(dir, 'dist'));
    ownCodePackages(join(dir, 'dist'));
    await runBun(
      root,
      'build',
      'doctor/main.ts',
      '--target=node',
      '--minify',
      '--outfile=' + join(dir, command)
    );
    for (const { import: source } of Object.values(manifest.exports)) {
      const entry = join(
        dir,
        source.replace('./src/', './dist/').replace(/\.tsx?$/, '.js')
      );
      const read = (path: string) =>
        readFileSync(join(dirname(entry), path), 'utf8');
      writeFileSync(entry, nameExports(readFileSync(entry, 'utf8'), read));
    }
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify(coreManifest(options.publicRelease), null, 2) + '\n'
    );
    writeFileSync(
      join(dir, 'styles.css'),
      '@import "./dist/styles.css";\n@source "./dist";\n'
    );
    copyFileSync(join(root, 'LICENSE'), join(dir, 'LICENSE'));
    copyFileSync(join(root, 'CHANGELOG.md'), join(dir, 'CHANGELOG.md'));
    writeFileSync(join(dir, 'README.md'), coreReadme());
    cpSync(join(root, 'src'), join(dir, 'src'), { recursive: true });
    return {
      dir,
      cleanup: () => rmSync(dir, { recursive: true, force: true }),
    };
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }
}

/** The page on npm. pnpm needs the version, see tests/pnpm-commands.test.ts. */
export function coreReadme() {
  const text = readFileSync(join(root, 'scripts/core-readme.md'), 'utf8');
  return text.replaceAll('{version}', manifest.version);
}

export async function packCore(
  filename: string,
  options: { publicRelease?: boolean } = {}
) {
  const staged = await stageCore(options);
  try {
    await runBun(
      staged.dir,
      'pm',
      'pack',
      '--ignore-scripts',
      '--filename',
      'core.tgz'
    );
    copyFileSync(
      join(staged.dir, 'core.tgz'),
      resolve(filename),
      constants.COPYFILE_EXCL
    );
  } finally {
    staged.cleanup();
  }
}

if (import.meta.main) {
  const filename = process.argv[2];
  if (!filename || !filename.endsWith('.tgz'))
    throw new Error('Expected a new .tgz output path');
  await packCore(filename);
  process.stdout.write('Created ' + resolve(filename) + '\n');
}
