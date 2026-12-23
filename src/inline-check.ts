import { unsavable } from './block-definition-check.ts';
import type { InlineOptions } from './define-inline.ts';

/** Written by the editor itself next to the fields. */
const reserved = new Set(['$', 'format', 'text', 'type', 'version']);

function problemOf(options: InlineOptions<object>): string | null {
  const { type, label, icon, data, toText, View } = options;
  if (typeof type !== 'string' || !/^[a-z][a-z0-9-]*$/.test(type))
    return '"type" needs lowercase letters, digits and dashes, for example type: "status".';
  if (!label) return '"label" is missing, for example label: "Status".';
  if (!icon) return '"icon" is missing. Import one from lucide-react.';
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    return '"data" needs an object with the fields it starts with, for example data: { done: false }.';
  const taken = Object.keys(data).find((key) => reserved.has(key));
  if (taken)
    return `the field "${taken}" in "data" is used by the editor. Choose another name.`;
  const wrong = unsavable(data, 'data');
  if (wrong)
    return `"${wrong}" cannot be saved. Use text, numbers, true or false, null, lists and plain objects.`;
  if (typeof toText !== 'function')
    return '"toText" is missing. It says what stands in plain text, for example toText: ({ done }) => (done ? "Done" : "Open").';
  if (typeof View !== 'function')
    return '"View" is missing. Add the component that shows it, for example View: ({ data }) => <span>{data.name}</span>.';
  return null;
}

/** Says what is missing. Runs for JavaScript as well. */
export function checkInline(options: InlineOptions<object>): void {
  const problem = problemOf(options);
  if (problem) throw new TypeError(`defineInline: ${problem}`);
}
