import {
  $getNodeByKey,
  $getRoot,
  $isElementNode,
  type LexicalEditor,
  SKIP_DOM_SELECTION_TAG,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { scrollToHeading } from './outline-position.ts';
import { $sectionsOf } from './section-list.ts';
import { sectionOf } from './section-url.ts';

/** Goes to the section a `#` link names. False when the document has none. */
export function goToSection(editor: LexicalEditor, url: string): boolean {
  const wanted = sectionOf(url);
  const section =
    wanted &&
    editor
      .getEditorState()
      .read(() => $sectionsOf($getRoot()))
      .find(({ id }) => id === wanted);
  if (!section) return false;
  const { key } = section;
  if (editor.isEditable())
    editor.update(
      () => {
        const node = $getNodeByKey(key);
        if ($isElementNode(node)) node.selectStart();
      },
      { tag: [SKIP_DOM_SELECTION_TAG, SKIP_SCROLL_INTO_VIEW_TAG] }
    );
  scrollToHeading(editor, key, 'smooth');
  return true;
}
