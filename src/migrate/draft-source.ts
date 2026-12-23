import { readDraftHtml } from './draft-html.ts';
import { isRecord } from './types.ts';

/** A stretch of a block. Draft.js counts whole characters, so an emoji is one. */
export interface DraftRange {
  offset: number;
  length: number;
}

export interface DraftBlock {
  key?: string;
  type?: string;
  text?: string;
  depth?: number;
  inlineStyleRanges?: readonly (DraftRange & { style: string })[] | null;
  entityRanges?: readonly (DraftRange & { key: number | string })[] | null;
  data?: unknown;
  /** Only in documents of the experimental tree editor. */
  children?: readonly DraftBlock[];
}

export interface DraftEntity {
  type: string;
  mutability?: string;
  data?: unknown;
}

/** What `convertToRaw` returned. */
export interface DraftDocument {
  blocks: readonly DraftBlock[];
  /** An object, or the list that some services save instead. */
  entityMap?:
    | Readonly<Record<string, DraftEntity>>
    | readonly { key: number | string; value: DraftEntity }[];
}

export interface DraftSource {
  blocks: readonly DraftBlock[];
  entities: ReadonlyMap<string, DraftEntity>;
}

const isEntity = (value: unknown): value is DraftEntity =>
  isRecord(value) && typeof value.type === 'string';

function readEntities(input: unknown): Map<string, DraftEntity> {
  const entities = new Map<string, DraftEntity>();
  if (!isRecord(input) && !Array.isArray(input)) return entities;
  for (const [index, entry] of Object.entries(input)) {
    if (isEntity(entry)) entities.set(index, entry);
    else if (isRecord(entry) && isEntity(entry.value))
      entities.set(String(entry.key ?? index), entry.value);
  }
  return entities;
}

export function readDocument(input: unknown): DraftSource {
  let data = input;
  // An export of a text column can hold JSON inside a JSON string.
  while (typeof data === 'string') {
    const isHtml = /^\s*(?:<|$)/.test(data);
    data = isHtml ? readDraftHtml(data) : JSON.parse(data);
  }
  const blocks = isRecord(data) ? data.blocks : undefined;
  if (!isRecord(data) || !Array.isArray(blocks) || !blocks.every(isRecord))
    throw new TypeError(
      'Expected what convertToRaw returned: { blocks: [{ type: "unstyled", text: "" }], entityMap: {} }'
    );
  return { blocks, entities: readEntities(data.entityMap) };
}
