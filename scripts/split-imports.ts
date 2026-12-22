import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { useHeroUiSubpaths } from './heroui-subpaths.ts';
import { useIconFiles, writeIconFiles } from './icon-files.ts';

/** One import per component and per icon, so bundlers can leave the rest out. */
export function splitImports(directory: string) {
  const used = new Set<string>();
  for (const name of readdirSync(directory)) {
    if (!name.endsWith('.js')) continue;
    const file = join(directory, name);
    const { code, icons } = useIconFiles(readFileSync(file, 'utf8'));
    writeFileSync(file, useHeroUiSubpaths(code));
    for (const icon of icons) used.add(icon);
  }
  writeIconFiles(directory, used);
}
