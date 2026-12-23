// Bundlers replace this expression and drop a block that never runs. They keep
// what comes after an early return.
declare const process: { env: { NODE_ENV?: string } };

const start =
  '`defaultValue` for the first document and `onChange` for every change. The editor keeps its own document';
const readOnly = '`readOnly`';

/** Names other editors use. React would drop them without a word. */
const instead: Readonly<Record<string, string>> = {
  value: start,
  content: start,
  initialContent: start,
  initialValue: start,
  onUpdate: '`onChange`',
  onValueChange: '`onChange`',
  editable: readOnly,
  disabled: readOnly,
  isDisabled: readOnly,
  isReadOnly: readOnly,
  bubbleMenu: '`selectionToolbar`',
  labels: '`messages`',
  translations: '`messages`',
  markdownOnly: '`<Editor {...markdownOnly} />`, imported from `heroui-editor`',
  autoFocus: '`onEditorReady={(editor) => editor.focus()}`',
};

const told = new Set<string>();

/** In development, says what to write instead of a prop `Editor` does not have. */
export function checkProps(props: object) {
  if (process.env.NODE_ENV !== 'production')
    for (const name of Object.keys(props)) {
      if (!Object.hasOwn(instead, name) || told.has(name)) continue;
      told.add(name);
      console.error(
        `[heroui-editor] Editor has no \`${name}\`. Use ${instead[name]}.`
      );
    }
}

/** In development, says why the address an uploader gave was not `accepted`. */
export function checkUploadAddress(
  given: unknown,
  accepted: string | null | undefined
) {
  if (process.env.NODE_ENV !== 'production' && !accepted) {
    const what =
      typeof given === 'string'
        ? 'an address it cannot use'
        : `a ${typeof given}`;
    console.error(
      `[heroui-editor] The uploader returned ${what}. Return a string that starts with "https://" or with "/", such as "/uploads/photo.png".`
    );
  }
}
