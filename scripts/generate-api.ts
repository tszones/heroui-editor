/**
 * Writes the public names, props and defaults to `site/api/model.txt`:
 * `bun run api`. The API pages read it, and a test compares it with the source.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiModelFile } from '../site/lib/api-reference.ts';
import { readApi } from './api-model.ts';
import { entryPoints } from './api-names.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

/** One name on each line, so that two branches rarely touch the same one. */
export function apiModel(): string {
  const entries = readApi(root, entryPoints(manifest.exports));
  return entries.map((entry) => `${JSON.stringify(entry)}\n`).join('');
}

if (import.meta.main) writeFileSync(apiModelFile, apiModel());
