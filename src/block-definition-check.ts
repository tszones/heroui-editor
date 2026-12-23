import type { BlockOptions } from './define-block.ts';

/** Written by the editor itself next to the fields of a block. */
const reserved = new Set([
  '$',
  'children',
  'direction',
  'format',
  'indent',
  'textFormat',
  'textStyle',
  'type',
  'version',
]);

const isPlain = (value: object) => {
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

/** Path of the first value JSON cannot hold, or null. */
export function unsavable(value: unknown, path: string): string | null {
  if (value === null || typeof value === 'string' || typeof value === 'boolean')
    return null;
  if (typeof value === 'number') return Number.isFinite(value) ? null : path;
  if (typeof value !== 'object') return path;
  if (!Array.isArray(value) && !isPlain(value)) return path;
  for (const [key, item] of Object.entries(value)) {
    const found = unsavable(item, `${path}.${key}`);
    if (found) return found;
  }
  return null;
}

const contents: readonly string[] = ['none', 'text', 'blocks', 'items'];

function problemOf(options: BlockOptions<object>): string | null {
  const { type, label, icon, data, View, content, toText, fromText } = options;
  if (typeof type !== 'string' || !/^[a-z][a-z0-9-]*$/.test(type))
    return '"type" needs lowercase letters, digits and dashes, for example type: "poll".';
  if (!label || (typeof label === 'object' && !Object.values(label).length))
    return '"label" is missing. Add the name shown in menus, for example label: "Poll".';
  if (!icon)
    return '"icon" is missing. Import one from lucide-react, for example icon: ChartBar.';
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    return '"data" needs an object with the fields of a new block, for example data: { question: "" }. Use data: {} for a block without fields.';
  const taken = Object.keys(data).find((key) => reserved.has(key));
  if (taken)
    return `the field "${taken}" in "data" is used by the editor. Choose another name.`;
  const wrong = unsavable(data, 'data');
  if (wrong)
    return `"${wrong}" cannot be saved. Use text, numbers, true or false, null, lists and plain objects.`;
  if (typeof View !== 'function')
    return '"View" is missing. Add the component that shows the block, for example View: ({ data }) => <p>{data.question}</p>.';
  if (content !== undefined && !contents.includes(content))
    return `"content" is "${content}". Use "text", "blocks", "items" or leave it out.`;
  if (
    content === 'items' &&
    !/^(text|blocks)$/.test(options.item?.content ?? '')
  )
    return '"item" is missing. With content: "items", pass what one item is, for example item: defineBlock({ type: "step", content: "blocks", … }).';
  if (options.start && options.start.length === 0)
    return '"start" is empty. Name at least one item or leave it out.';
  if (
    options.max !== undefined &&
    !(options.max >= (options.start?.length ?? 1))
  )
    return '"max" is lower than the number of items the block starts with.';
  if (options.title && content !== 'blocks')
    return '"title" needs content: "blocks".';
  if ((content ?? 'none') === 'none' && typeof toText !== 'function')
    return '"toText" is missing. Return the block as text, for example toText: (data) => data.question.';
  if (fromText && !(fromText.pattern instanceof RegExp))
    return '"fromText.pattern" needs a regular expression, for example /TICKET-\\d+/.';
  return null;
}

/** Says what is missing and how to write it. Runs for JavaScript as well. */
export function checkBlockOptions(options: BlockOptions<object>): void {
  const problem = problemOf(options);
  if (!problem) return;
  const name =
    typeof options.type === 'string' && options.type
      ? `defineBlock "${options.type}"`
      : 'defineBlock';
  throw new TypeError(`${name}: ${problem}`);
}
