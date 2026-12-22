import type { TemplateId } from './template-groups.ts';
import sizes from './template-sizes.json';

/** The first download with gzip and without React. `bun run size --write` measures it. */
export function templateSize(
  id: TemplateId,
  copy: { size: string; sizeOfPages: string }
): string {
  const own = sizes[id];
  return id.startsWith('changelog-')
    ? copy.sizeOfPages
        .replace('{read}', String(own))
        .replace('{write}', String(sizes['changelog-editor']))
    : copy.size
        .replace('{size}', String(own))
        .replace('{less}', String(sizes.editor - own));
}
