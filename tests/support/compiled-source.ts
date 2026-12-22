import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const src = join(import.meta.dir, '../../src');

/** Every source file without its types, as [path, code]. */
export function compiledSource(): [string, string][] {
  return readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.d.ts'))
    .map((file) => {
      const loader = file.endsWith('x') ? 'tsx' : 'ts';
      const code = readFileSync(join(src, file), 'utf8');
      return [file, new Bun.Transpiler({ loader }).transformSync(code)];
    });
}
