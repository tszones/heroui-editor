import type { BlockKit } from './block-editor-parts.tsx';
import type { LineRules } from './early-typing.ts';

// Attach the small Enter handlers to the lazy rule loader itself. Removing
// or replacing a kit's markdown property also removes its shortcuts.
type Loader = NonNullable<BlockKit['markdown']> & { lineRules?: LineRules };
export const withLineRules = (load: Loader, lineRules: LineRules): Loader =>
  Object.assign(load, { lineRules });

export function lineRulesOf(blocks: readonly BlockKit[]): LineRules {
  const rules: LineRules = {};
  for (const block of blocks) {
    const load: Loader | undefined = block.markdown;
    if (load?.lineRules) Object.assign(rules, load.lineRules);
  }
  return rules;
}
