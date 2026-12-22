import { InsertMenu } from './insert-button.tsx';
import { MoreFormats } from './more-formats.tsx';
import { OutlineMenu } from './outline-menu.tsx';
import { TableControl } from './table-control.tsx';
import { TextStyleMenu } from './text-style-controls.tsx';
import { useEditorComposer } from './use-editor-instance.ts';
import { useEditorSelector } from './use-editor-selector.ts';

/** Date, emoji, equation and the other inserts the editor offers. */
export function EditorInsertMenu() {
  return <InsertMenu editor={useEditorComposer()} />;
}

/** Inserts a table, or edits rows and columns while the caret is in one. */
export function EditorTableMenu() {
  const cellKey = useEditorSelector((state) => state.selection.tableCellKey);
  return <TableControl editor={useEditorComposer()} cellKey={cellKey} />;
}

/** Jumps to a heading. */
export function EditorOutlineMenu() {
  return <OutlineMenu editor={useEditorComposer()} />;
}

/** Highlight, subscript, superscript and clear formatting. */
export function EditorMoreFormatsMenu() {
  const selection = useEditorSelector((state) => state.selection);
  return <MoreFormats editor={useEditorComposer()} selection={selection} />;
}

/** Font family or size. The trigger shows the current value. */
export function EditorFontMenu({
  property,
  className,
}: {
  property: 'fontFamily' | 'fontSize';
  className?: string;
}) {
  const selection = useEditorSelector((state) => state.selection);
  return (
    <TextStyleMenu
      showValue
      className={className}
      editor={useEditorComposer()}
      property={property}
      selected={selection[property]}
    />
  );
}
