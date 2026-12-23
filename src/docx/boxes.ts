import type { CalloutTone } from '../callout-tones.ts';
import { element, lineBreak, quote } from '../migrate/nodes.ts';
import type { JsonNode } from '../migrate/types.ts';
import { nearestTint, type ThemeColorName } from '../nearest-color.ts';
import { child, type XmlElement } from './xml.ts';

const tones: Record<ThemeColorName, CalloutTone> = {
  accent: 'info',
  danger: 'danger',
  success: 'success',
  warning: 'warning',
};

const sides = ['top', 'left', 'start', 'bottom', 'right', 'end'];

/** The sides of the only cell that have a line, or null when nothing says so. */
function linesOf(table: XmlElement, cell: XmlElement): string[] | null {
  const own = child(child(cell, 'w:tcPr'), 'w:tcBorders');
  const all = child(child(table, 'w:tblPr'), 'w:tblBorders');
  if (!own && !all) return null;
  return sides.filter((side) => {
    const line = child(own, 'w:' + side) ?? child(all, 'w:' + side);
    return line && !/^(?:nil|none)$/.test(line.attributes['w:val'] ?? 'none');
  });
}

const isText = ({ type }: JsonNode) => type === 'paragraph' || type === 'quote';
const fits = ({ type }: JsonNode) =>
  /^(?:paragraph|list|code|image|quote|heading|equation)$/.test(type);

function toneOf(fill: string): CalloutTone {
  const [red, green, blue] = [1, 3, 5].map((at) =>
    Number.parseInt(fill.slice(at, at + 2), 16)
  );
  const name = nearestTint([red, green, blue]);
  return name ? tones[name] : 'neutral';
}

/**
 * People draw boxes in Word as a table with one cell. A line on one side is a
 * quote, a filled box a callout, and code in a box is just code.
 */
export function readBox(
  table: XmlElement,
  cell: XmlElement,
  blocks: JsonNode[],
  fill: string | undefined
): JsonNode[] | null {
  if (!blocks.length) return null;
  if (blocks.every(({ type }) => type === 'code')) return blocks;
  const lines = linesOf(table, cell);
  if (
    lines?.length === 1 &&
    !/top|bottom/.test(lines[0]) &&
    blocks.every(isText)
  )
    return [
      quote(
        blocks.flatMap(({ children = [] }, index) =>
          index ? [lineBreak(), ...children] : children
        ),
        { direction: blocks[0].direction === 'rtl' ? 'rtl' : null }
      ),
    ];
  if (!fill || !blocks.every(fits)) return null;
  return [{ ...element('callout', blocks), tone: toneOf(fill) }];
}
