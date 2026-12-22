import {
  callout,
  columns,
  frameKind,
  isBody,
  isColumn,
  isTitle,
  section,
} from './frames.ts';
import { paragraph, text } from './nodes.ts';
import { attributesOf, type ProseMirrorNode } from './prosemirror-inline.ts';
import type { JsonNode, MigrationContext } from './types.ts';

type Read = (
  nodes: readonly ProseMirrorNode[] | undefined,
  at: string,
  first?: number
) => JsonNode[];

/**
 * A node with content that is no block of the editor. Callouts, columns and
 * sections stay. Of anything else only the content does.
 */
export function readProseMirrorFrame(
  node: ProseMirrorNode,
  at: string,
  context: MigrationContext,
  read: Read
): JsonNode[] {
  const known = knownFrame(node, at, context, read);
  if (known) return known;
  const { type, attrs, content } = node;
  const value = attrs ? { type, attrs } : { type };
  context.report.add('block-format removed', value, at);
  return read(content, at);
}

function knownFrame(
  node: ProseMirrorNode,
  at: string,
  context: MigrationContext,
  read: Read
): JsonNode[] | undefined {
  const { type, content = [] } = node;
  const attrs = attributesOf(node);
  const kind = frameKind(type);
  if (!kind || !content.length) return undefined;
  if (kind === 'callout')
    return [callout(type, attrs, read(content, at), at, context)];
  if (kind === 'columns') {
    if (!content.every((child) => isColumn(child.type))) return undefined;
    const lanes = content.map((child, index) => ({
      settings: attributesOf(child),
      blocks: read(child.content, `${at}.content[${index}]`),
    }));
    return columns(type, attrs, lanes, at, context);
  }
  const { title, summary, label, ...settings } = attrs;
  const [first, ...rest] = content;
  const written = [title, summary, label].find(
    (value) => typeof value === 'string' && value !== ''
  );
  const hasTitle = isTitle(first.type);
  if (!hasTitle && !written) return undefined;
  const heading = hasTitle
    ? read(first.content, at + '.content[0]')
    : [paragraph(text(String(written)))];
  const body = (hasTitle ? rest : content).flatMap((child, index) => {
    const from = index + Number(hasTitle);
    return isBody(child.type)
      ? read(child.content, `${at}.content[${from}]`)
      : read([child], at, from);
  });
  const left = hasTitle && written ? { ...settings, title: written } : settings;
  return [section(type, left, heading, body, at, context)];
}
