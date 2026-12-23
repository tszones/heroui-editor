import { $paintableText } from './block-paint.ts';
import type { InlineFormat } from './blocks.ts';
import { $selectedBlocks } from './selected-blocks.ts';

const formats: readonly InlineFormat[] = [
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'code',
  'highlight',
  'subscript',
  'superscript',
];

/** Formats that all text of the selected blocks has. None for other selections. */
export function $sharedBlockFormats(): Partial<Record<InlineFormat, boolean>> {
  const texts = $paintableText($selectedBlocks());
  if (texts.length === 0) return {};
  return Object.fromEntries(
    formats
      .filter((format) => texts.every((text) => text.hasFormat(format)))
      .map((format) => [format, true])
  );
}
