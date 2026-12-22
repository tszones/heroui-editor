import { mergeRegister } from '@lexical/utils';
import {
  COMMAND_PRIORITY_NORMAL,
  type LexicalEditor,
  PASTE_COMMAND,
} from 'lexical';

const carriesFiles = (event: DragEvent) =>
  event.dataTransfer?.types.includes('Files') ?? false;

/** Safari does not say where the pointer went, so compare places. */
function isOutside({ clientX, clientY }: DragEvent, element: HTMLElement) {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  return (
    clientX <= left || clientX >= right || clientY <= top || clientY >= bottom
  );
}

/**
 * Takes pasted files and files dropped anywhere on the editor, also on its
 * buttons, where a browser would otherwise open the file and leave the page.
 * The frame has `data-dropping` while files are over it.
 */
export function registerFileIntake(
  editor: LexicalEditor,
  add: (files: Iterable<File>) => void
): () => void {
  const mark = (frame: HTMLElement, isOver: boolean) => {
    if (isOver && editor.isEditable()) frame.dataset.dropping = '';
    else delete frame.dataset.dropping;
  };
  const listen = (frame: HTMLElement) => {
    const events = new AbortController();
    const on = (name: string, run: (event: DragEvent) => void) =>
      frame.addEventListener(
        name,
        (event) => {
          if (event instanceof DragEvent && carriesFiles(event)) run(event);
        },
        { capture: true, signal: events.signal }
      );
    on('dragover', (event) => {
      event.preventDefault();
      event.stopPropagation();
      mark(frame, true);
    });
    on('dragleave', (event) => {
      if (isOutside(event, frame)) mark(frame, false);
    });
    on('drop', (event) => {
      event.preventDefault();
      event.stopPropagation();
      mark(frame, false);
      const files = event.dataTransfer?.files;
      if (files?.length && editor.isEditable()) add(files);
    });
    return () => {
      events.abort();
      mark(frame, false);
    };
  };
  return mergeRegister(
    editor.registerCommand(
      PASTE_COMMAND,
      (event) => {
        const data = 'clipboardData' in event ? event.clipboardData : null;
        // Spreadsheets add a picture of the cells; the cells matter. A picture
        // copied from a page comes with HTML, but without text.
        if (!data?.files.length || data.getData('text/plain').trim())
          return false;
        event.preventDefault();
        add(data.files);
        return true;
      },
      COMMAND_PRIORITY_NORMAL
    ),
    editor.registerRootListener((root) => {
      const frame = root?.closest<HTMLElement>('[data-editor-frame]');
      if (frame) return listen(frame);
    })
  );
}
