import sizes from './builder-sizes.json';
import { shownStyles } from './builder-styles.ts';
import { effectiveConfig, type PlaygroundConfig } from './playground-config.ts';

/** Kilobytes of gzip that come along as soon as one of `for` is chosen. */
export type SizePart = { kilobytes: number; for: readonly string[] };
export type SizeParts = {
  base: number;
  /** Every choice there is a number for, also those that add nothing. */
  measured: readonly string[];
  parts: readonly SizePart[];
};

/** Adds up what `bun run size --write` measured. */
export function sizeOf(
  { base, parts }: SizeParts,
  chosen: readonly string[]
): number {
  return parts
    .filter((part) => part.for.some((id) => chosen.includes(id)))
    .reduce((sum, part) => sum + part.kilobytes, base);
}

/** What the first download of a project that already has HeroUI grows by. */
export function editorSize(config: PlaygroundConfig): number {
  const { kind, blocks, locale, comments, suggestionsPanel } =
    effectiveConfig(config);
  const language = sizeOf(sizes.languages, [locale]);
  if (kind === 'full')
    return (
      language +
      sizeOf(sizes.full, [
        ...shownStyles(config),
        ...(comments ? ['comments'] : []),
        ...(suggestionsPanel ? ['suggestionsPanel'] : []),
      ])
    );
  return (
    language +
    sizeOf(sizes.blocks, [...blocks, ...(kind === 'chat' ? ['chat'] : [])])
  );
}
