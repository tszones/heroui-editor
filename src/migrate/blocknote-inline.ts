import { type Piece, type Run, readRuns } from './inline.ts';
import { customEmbed } from './media.ts';
import { equation, type TextMark, text } from './nodes.ts';
import { paletteColor, textStyle } from './style.ts';
import { isRecord, type MigrationContext } from './types.ts';

/** Text, a link, or an inline node of your own. */
export interface BlockNoteInline {
  type: string;
  text?: string;
  styles?: Record<string, unknown>;
  href?: string;
  props?: Record<string, unknown>;
  content?: string | readonly (BlockNoteInline | string)[];
}

/** Text and background colors, from a block or from the text itself. */
export interface BlockNoteColors {
  textColor?: unknown;
  backgroundColor?: unknown;
}

const marks = new Set(['bold', 'italic', 'underline', 'strike', 'code']);

export const isSet = (value: unknown) =>
  value !== undefined && value !== null && value !== '' && value !== 'default';

/** A name like `red` becomes the color of the theme. Others stay as they are. */
export function themed(
  value: unknown,
  use: 'text' | 'mark',
  at: string,
  { report }: MigrationContext
): unknown {
  if (!isSet(value)) return undefined;
  const color = paletteColor(value, use);
  if (color) report.add('color changed', value, at);
  return color ?? value;
}

function readText(
  value: string,
  styles: Record<string, unknown>,
  block: BlockNoteColors,
  at: string,
  context: MigrationContext
) {
  const formats: TextMark[] = [];
  for (const [name, style] of Object.entries(styles)) {
    if (!isSet(style) || style === false) continue;
    if (marks.has(name)) formats.push(name as TextMark);
    else if (name !== 'textColor' && name !== 'backgroundColor')
      context.report.add('text-format removed', { [name]: style }, at);
  }
  const color = isSet(styles.textColor) ? styles.textColor : block.textColor;
  const background = isSet(styles.backgroundColor)
    ? styles.backgroundColor
    : block.backgroundColor;
  const look = {
    color: themed(color, 'text', at, context),
    background: themed(background, 'mark', at, context),
  };
  return text(value, formats, textStyle(look, at, context));
}

/** The words to show for an inline node that the editor does not have. */
function readableText(name: string, props: Record<string, unknown>) {
  const label = Object.entries(props).find(
    ([key, value]) =>
      /^(?:label|name|user|text|title|value|date|emoji|path)$/.test(key) &&
      typeof value === 'string' &&
      value !== ''
  )?.[1];
  if (!label) return undefined;
  return name === 'mention' ? `@${label}` : String(label);
}

export function readBlockNoteText(
  content: unknown,
  block: BlockNoteColors,
  at: string,
  context: MigrationContext
): Run[] {
  const read = (value: unknown, place: string): Piece[] => {
    const items = Array.isArray(value) ? value : [value];
    return items.flatMap((item: unknown, index): Piece[] => {
      const here = Array.isArray(value) ? `${place}[${index}]` : place;
      if (typeof item === 'string')
        return [{ nodes: readText(item, {}, block, here, context), at: here }];
      if (!isRecord(item)) return [];
      const styles = isRecord(item.styles) ? item.styles : {};
      if (item.type === 'text')
        return [
          {
            nodes: readText(
              String(item.text ?? ''),
              styles,
              block,
              here,
              context
            ),
            at: here,
          },
        ];
      if (item.type === 'link')
        return read(item.content, here + '.content').map((piece) => ({
          ...piece,
          link: { url: item.href },
        }));
      return readCustom(item, here);
    });
  };
  const readCustom = (item: Record<string, unknown>, here: string): Piece[] => {
    const name = String(item.type);
    const props = isRecord(item.props) ? item.props : {};
    const latex = props.latex ?? props.formula ?? item.content;
    if (/^(?:inline)?(?:math|equation)(?:inline)?$/i.test(name)) {
      if (typeof latex === 'string')
        return latex.trim()
          ? [{ nodes: [equation(latex, true)], at: here }]
          : [];
    }
    const { content } = item;
    const inside = content ? read(content, here + '.content') : [];
    const value = inside.length ? { props, content } : props;
    const custom = context.options.convertEmbed?.(name, value);
    if (inside.length && !custom) {
      context.report.add('embed changed', { [name]: value }, here);
      return inside;
    }
    const found = custom
      ? typeof custom === 'string'
        ? custom
        : [custom]
      : customEmbed(name, value, here, context, readableText(name, props));
    return [
      {
        nodes:
          typeof found === 'string'
            ? readText(found, {}, block, here, context)
            : found,
        at: here,
      },
    ];
  };
  return readRuns(read(content ?? [], at), context);
}
