import { isHTMLElement, type LexicalEditor } from 'lexical';
import { controlOf } from './control-of.ts';

/** An input, a select or a textarea. */
type Field = HTMLElement & { value: string };

const isInput = (control: unknown): control is HTMLInputElement =>
  isHTMLElement(control) && control.tagName === 'INPUT';

/** What a field shows, for after the form around the editor was reset. */
function keep(field: Field): () => void {
  if (isInput(field) && /^(checkbox|radio)$/.test(field.type)) {
    const { checked } = field;
    return () => {
      if (field.checked !== checked) field.checked = checked;
    };
  }
  // A page cannot fill in a file.
  if (isInput(field) && field.type === 'file') return () => {};
  const { value } = field;
  return () => {
    if (field.value !== value) field.value = value;
  };
}

/**
 * Fields in the text belong to the document, not to a form around the editor.
 * Enter in one does not send that form. React resets a form after its action,
 * and a checkbox would then show something else than the document says.
 */
export function registerFormFields(editor: LexicalEditor): () => void {
  return editor.registerRootListener((root) => {
    if (!root) return;
    const events = new AbortController();
    const { signal } = events;
    root.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Enter' || event.isComposing) return;
        const control = controlOf(root, event.target);
        if (!isInput(control) || !control.form) return;
        if (!root.contains(control.form)) event.preventDefault();
      },
      { signal }
    );
    root.ownerDocument.addEventListener(
      'reset',
      ({ target }) => {
        if (!isHTMLElement(target) || !target.contains(root)) return;
        const fields = root.querySelectorAll<Field>('input, select, textarea');
        const back = Array.from(fields, keep);
        // The event comes before the form changes its fields.
        setTimeout(() => {
          for (const show of back) show();
        });
      },
      { signal }
    );
    return () => events.abort();
  });
}
