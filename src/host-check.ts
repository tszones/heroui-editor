import type { LexicalEditor, SerializedEditorState } from 'lexical';

// Bundlers replace this expression and drop a block that never runs. They keep
// what comes after an early return.
declare const process: { env: { NODE_ENV?: string } };

type Value = SerializedEditorState | string | null | undefined;

/** How far back an answer of a server may be, in changes. */
const remembered = 40;

/** The words alone: a database may give the fields back in another order. */
function wordsOf(value: Value): string {
  const words: string[] = [];
  const collect = (part: unknown) => {
    if (typeof part !== 'object' || part === null) return;
    if ('text' in part && typeof part.text === 'string') words.push(part.text);
    for (const inner of Object.values(part)) collect(inner);
  };
  collect(typeof value === 'string' && value ? JSON.parse(value) : value);
  return words.join('\n');
}

/** In development, watches for an app that expects `defaultValue` to be read again. */
export class ValueCheck {
  private written: Value[] = [];
  private last: Value;
  private isTold = false;

  constructor(first: Value) {
    this.last = first;
    this.written = [first];
  }

  wrote(state: SerializedEditorState): void {
    if (process.env.NODE_ENV !== 'production')
      this.written = [state, ...this.written.slice(0, remembered)];
  }

  /**
   * `isFine`: text an app converts to Markdown on every change always looks new,
   * and an editor without `onChange` saves nothing over another document.
   */
  given(value: Value, isFine: boolean): void {
    if (process.env.NODE_ENV !== 'production') {
      const isNew = value !== this.last;
      this.last = value;
      if (!isNew || value === undefined || isFine || this.isTold) return;
      if (this.written.includes(value)) return;
      const words = wordsOf(value);
      if (this.written.some((state) => wordsOf(state) === words)) return;
      this.isTold = true;
      console.error(
        '[heroui-editor] `defaultValue` is another document now, but the editor still has the one it started with, and what is typed next is saved over the other one. Give the editor the id of its document as key, such as `<Editor key={note.id} />`.'
      );
    }
  }
}

let leftAt = Number.NEGATIVE_INFINITY;
let losses = 0;

/** In development, says so when a new editor takes the place of one in use. */
export const placeCheck = {
  opened(): void {
    if (process.env.NODE_ENV !== 'production') {
      if (performance.now() - leftAt > 50) return;
      leftAt = Number.NEGATIVE_INFINITY;
      losses++;
      // Once may be a writer who goes to another document with a shortcut.
      if (losses !== 2) return;
      console.error(
        '[heroui-editor] The editor was taken off the page while somebody was writing, and a new one put in its place. The caret, undo and words that were not saved are lost. Its `key` must not change with the text or when it is saved, as in `key={note.updatedAt}`, and the component around it must not be defined inside another component.'
      );
    }
  },
  left(editor: LexicalEditor | null): void {
    if (process.env.NODE_ENV !== 'production') {
      const root = editor?.getRootElement();
      if (root?.contains(root.ownerDocument.activeElement))
        leftAt = performance.now();
    }
  },
};
