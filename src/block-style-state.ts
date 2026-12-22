import {
  $getState,
  $setState,
  createState,
  type LexicalNode,
  type NodeStateVersion,
} from 'lexical';

/** Longest style id and caption kept from a document or pasted HTML. */
const maxStyleId = 64;
const maxCaption = 500;

function parseOptions(value: unknown): Readonly<Record<string, boolean>> {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return noOptions;
  const entries = Object.entries(value).filter(
    (entry): entry is [string, boolean] => typeof entry[1] === 'boolean'
  );
  return entries.length ? Object.fromEntries(entries) : noOptions;
}

const noOptions: Readonly<Record<string, boolean>> = Object.freeze({});

function sameOptions(
  left: Readonly<Record<string, boolean>>,
  right: Readonly<Record<string, boolean>>
): boolean {
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => left[key] === right[key])
  );
}

/** Name of the chosen style. Empty until the writer picks one. */
const styleState = createState('blockStyle', {
  parse: (value) =>
    typeof value === 'string' && value.length <= maxStyleId ? value : '',
});

/** Only the switches the writer touched; the rest follow the host. */
const optionsState = createState('blockOptions', {
  parse: parseOptions,
  isEqual: sameOptions,
});

/** File name, table title or attribution. Shown by every style. */
const captionState = createState('caption', {
  parse: (value) =>
    typeof value === 'string' ? value.slice(0, maxCaption) : '',
});

export interface BlockLook {
  /** Saved style name, even when the host does not have that style. */
  style: string;
  options: Readonly<Record<string, boolean>>;
  caption: string;
}

export const emptyLook: BlockLook = {
  style: '',
  options: noOptions,
  caption: '',
};

/** Must run inside `editor.read` or an update unless `version` is `direct`. */
export function $readBlockLook(
  node: LexicalNode,
  version?: NodeStateVersion
): BlockLook {
  return {
    style: $getState(node, styleState, version),
    options: $getState(node, optionsState, version),
    caption: $getState(node, captionState, version),
  };
}

export function sameLook(left: BlockLook, right: BlockLook): boolean {
  return (
    left.style === right.style &&
    left.caption === right.caption &&
    sameOptions(left.options, right.options)
  );
}

export function $writeBlockLook(
  node: LexicalNode,
  look: Partial<BlockLook>
): void {
  if (look.style !== undefined)
    $setState(node, styleState, () => styleState.parse(look.style));
  if (look.options !== undefined)
    $setState(node, optionsState, () => parseOptions(look.options));
  if (look.caption !== undefined)
    $setState(node, captionState, () => captionState.parse(look.caption));
}

/** `wrap=false lineNumbers=true`, the form used in the DOM and in HTML. */
export function formatOptions(
  options: Readonly<Record<string, boolean>>
): string {
  return Object.keys(options)
    .sort()
    .map((key) => `${key}=${options[key]}`)
    .join(' ');
}

export function readOptions(
  value: string | null
): Readonly<Record<string, boolean>> {
  const entries = (value ?? '')
    .split(/\s+/)
    .map((part) => /^([A-Za-z]{1,32})=(true|false)$/.exec(part))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match): [string, boolean] => [match[1], match[2] === 'true']);
  return entries.length ? Object.fromEntries(entries) : noOptions;
}
