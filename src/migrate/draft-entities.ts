import type { DraftEntity } from './draft-source.ts';
import { customEmbed, file, image, type LinkTarget, video } from './media.ts';
import { codeBlock, divider, equation, paragraph, text } from './nodes.ts';
import { isRecord, type JsonNode, type MigrationContext } from './types.ts';

type Settings = Record<string, unknown>;

/** Every project names its own entities, so the names are read loosely. */
const kinds = {
  link: /^(?:hyper)?link$/,
  image: /^(?:image|img|photo|picture)$/,
  video:
    /^(?:draftjs)?(?:video|embed|embeddedlink|iframe|youtube|vimeo)(?:plugin\w*)?$/,
  file: /^(?:audio|document|file|attachment)$/,
  post: /^(?:tweet|twitter)$/,
  divider: /(?:divider|horizontalrule|separator)$|^hr$/,
  math: /^(?:token|math|(?:inline|block)?(?:la)?tex|equation|(?:tex)?formula)$/,
  markdown: /^markdown$/,
  // The character is in the text already.
  emoji: /^(?:tw)?emoji$/,
} as const;
type EntityKind = keyof typeof kinds;

function kindOf({ type }: DraftEntity): EntityKind | undefined {
  const name = type.toLowerCase().replace(/[^a-z]/g, '');
  return (Object.keys(kinds) as EntityKind[]).find((kind) =>
    kinds[kind].test(name)
  );
}

const settingsOf = ({ data }: DraftEntity): Settings =>
  isRecord(data) ? data : {};
const firstText = (...values: unknown[]) =>
  values.find((value): value is string => !!value && typeof value === 'string');

/** An image, a player or a file stands beside the words it covers. */
export const keepsWords = (entity: DraftEntity) =>
  /^(?:file|image|video)$/.test(kindOf(entity) ?? '');

/** Undefined for everything that is not a link. */
export function entityLink(
  entity: DraftEntity,
  words: string
): LinkTarget | undefined {
  if (kindOf(entity) !== 'link') return undefined;
  const { url, href, title, target, targetOption, rel } = settingsOf(entity);
  return {
    url: url ?? href ?? null,
    // react-draft-wysiwyg and html-to-draftjs save the linked text as title.
    title: targetOption === undefined && title !== words ? title : undefined,
    target: isQuiet(target ?? targetOption)
      ? undefined
      : (target ?? targetOption),
    rel: rel || undefined,
  };
}

const isQuiet = (value: unknown) =>
  value === null ||
  value === undefined ||
  value === '' ||
  value === false ||
  value === 'auto' ||
  value === 'none' ||
  value === '_self' ||
  value === 'default' ||
  (typeof value === 'object' && Object.keys(value).length === 0);

function media(
  kind: 'file' | 'image' | 'video',
  { type }: DraftEntity,
  { alt, caption, ...settings }: Settings,
  at: string,
  context: MigrationContext
): JsonNode[] | null {
  const { src, url, href, source, name, title, ...layout } = settings;
  const address = firstText(src, url, href, source);
  if (!address) return null;
  let found: JsonNode | null;
  if (kind === 'image') found = image(address, alt, at, context);
  else if (kind === 'video') found = video(address, at, context);
  else found = file(type, address, name ?? title, at, context);
  if (!found) return [];
  const rest = Object.entries(layout).filter(([, value]) => !isQuiet(value));
  if (rest.length)
    context.report.add('media-layout removed', Object.fromEntries(rest), at);
  const words = firstText(caption);
  return words ? [found, paragraph(text(words))] : [found];
}

/** X keeps a code block as Markdown with its fence. */
function markdown(source: string): JsonNode {
  const fence = /^\s*```([^\n`]*)\n([\s\S]*?)\n?```\s*$/.exec(source);
  return fence ? codeBlock(fence[2], fence[1]) : codeBlock(source, 'markdown');
}

function known(
  entity: DraftEntity,
  isInline: boolean,
  at: string,
  context: MigrationContext
): JsonNode[] | null {
  const settings = settingsOf(entity);
  const kind = kindOf(entity);
  switch (kind) {
    case 'image':
    case 'video':
    case 'file':
      return media(kind, entity, settings, at, context);
    case 'post': {
      const id = String(settings.tweetId ?? settings.id ?? '');
      const url = firstText(settings.url) ?? `https://x.com/i/web/status/${id}`;
      return media('video', entity, { url }, at, context);
    }
    case 'divider':
      return [divider()];
    case 'math': {
      const { content, teX, tex, latex, formula, value } = settings;
      const source = firstText(content, teX, tex, latex, formula, value);
      return source ? [equation(source, isInline)] : null;
    }
    case 'markdown': {
      const source = firstText(settings.markdown);
      return source ? [markdown(source)] : null;
    }
    default:
      return null;
  }
}

/**
 * What an entity becomes in place of the text it covers. Null keeps that text,
 * with its own formatting.
 */
export function entityNodes(
  entity: DraftEntity,
  covered: string,
  isInline: boolean,
  at: string,
  context: MigrationContext
): JsonNode[] | string | null {
  const nodes = known(entity, isInline, at, context);
  if (nodes) return nodes;
  const words = covered.trim();
  if (words && kindOf(entity) === 'emoji') return null;
  const found = customEmbed(entity.type, entity.data, at, context, words);
  return found === words ? null : found;
}
