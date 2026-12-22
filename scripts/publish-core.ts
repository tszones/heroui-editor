import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkLocales, formatLocaleReport } from './locale-check.ts';
import { stageCore } from './pack-core.ts';
import { runBun } from './run-bun.ts';

if (import.meta.main) {
  const args = process.argv.slice(2).filter((arg) => arg !== '--');
  const dryRun = args.includes('--dry-run');
  const publishArgs = args.filter((arg) => arg !== '--dry-run');
  process.stdout.write(`${formatLocaleReport(await checkLocales())}\n`);
  const staged = await stageCore({ publicRelease: true });
  try {
    const manifest = JSON.parse(
      readFileSync(join(staged.dir, 'package.json'), 'utf8')
    ) as { name: string; version: string; private?: boolean };
    if (manifest.private) throw new Error('Release package is private');
    if (!/^\d+\.\d+\.\d+$/.test(manifest.version))
      throw new Error('Set a release version before publishing');
    const tarball = `${manifest.name}-${manifest.version}.tgz`;
    await runBun(
      staged.dir,
      'pm',
      'pack',
      '--ignore-scripts',
      '--filename',
      tarball
    );
    const bytes = readFileSync(join(staged.dir, tarball));
    const digest = createHash('sha256').update(bytes).digest('hex');
    process.stdout.write(
      (dryRun ? 'Dry run: ' : 'Publishing: ') +
        manifest.name +
        '@' +
        manifest.version +
        '\n' +
        'Tarball: ' +
        tarball +
        ' (' +
        bytes.length +
        ' bytes)\n' +
        'SHA-256: ' +
        digest +
        '\n'
    );
    if (!dryRun) {
      const output = await runBun(
        staged.dir,
        'publish',
        '--access',
        'public',
        ...publishArgs,
        tarball
      );
      process.stdout.write(output);
    }
  } finally {
    staged.cleanup();
  }
}
