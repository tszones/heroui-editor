import {
  constants,
  copyFileSync,
  cpSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import manifest from '../package.json';
import { runBun } from './run-bun.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);

// The npm core package is editor-only; Worker auth, database and billing stay in the site.
const serverOnlyDependencies = new Set([
  '@tszones/auth',
  'better-auth',
  'drizzle-orm',
  'stripe',
]);

export function coreManifest(release = false) {
  const dependencies: Record<string, string> = Object.fromEntries(
    Object.entries(manifest.dependencies).filter(
      ([name]) => !serverOnlyDependencies.has(name)
    )
  );
  const peerDependencies: Record<string, string> = {
    ...manifest.peerDependencies,
  };
  for (const name of ['@heroui/react', '@heroui/styles']) {
    peerDependencies[name] = dependencies[name];
    delete dependencies[name];
  }
  for (const [name, spec] of Object.entries(dependencies)) {
    // Resolve Bun catalogs in the workspace. Standalone exports use regular semver.
    if (
      spec.startsWith('catalog:') ||
      name === 'lexical' ||
      name.startsWith('@lexical/')
    ) {
      dependencies[name] = require(name + '/package.json').version;
    }
  }
  const { name, description, version, type, license } = manifest;
  const entries = Object.entries(manifest.exports).map(([key, entry]) => {
    const base = entry.import.replace('./src/', './dist/').slice(0, -3);
    return [key, { types: base + '.d.ts', import: base + '.js' }];
  });
  return {
    name,
    description,
    version,
    type,
    license,
    homepage: manifest.homepage,
    repository: manifest.repository,
    ...(release ? {} : { private: true }),
    main: './dist/index.js',
    types: './dist/index.d.ts',
    exports: { ...Object.fromEntries(entries), './styles.css': './styles.css' },
    files: ['dist', 'src', 'styles.css'],
    ...(release ? { publishConfig: { access: 'public' } } : {}),
    dependencies,
    peerDependencies,
  };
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
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify(coreManifest(options.publicRelease), null, 2) + '\n'
    );
    writeFileSync(join(dir, 'styles.css'), '@source "./dist";\n');
    copyFileSync(join(root, 'LICENSE'), join(dir, 'LICENSE'));
    copyFileSync(join(root, 'scripts/core-readme.md'), join(dir, 'README.md'));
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
