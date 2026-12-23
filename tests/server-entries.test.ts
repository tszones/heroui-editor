import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const src = join(import.meta.dir, '../src');
const loads = /^(?:import|export) (?!type\b)[^;]*? from '\.\/([^']+)';/gm;

/** What a server loads for an entry. It stops at files for the browser. */
function serverFiles(entry: string): Map<string, string> {
  const files = new Map<string, string>();
  const read = (file: string) => {
    if (files.has(file)) return;
    const code = readFileSync(join(src, file), 'utf8');
    if (code.startsWith("'use client'")) return;
    files.set(file, code);
    for (const [, next] of code.matchAll(loads)) read(next);
  };
  read(entry);
  return files;
}

// React for a server has none of these, so the import itself would fail there.
test('blocks of your own can be described in a file a server loads', () => {
  const found = [...serverFiles('extend.ts')].flatMap(([file, code]) =>
    /\b(?:createContext|useState|useContext|useRef|useCallback)\b/.test(code)
      ? [file]
      : []
  );
  expect(found).toEqual([]);
});
