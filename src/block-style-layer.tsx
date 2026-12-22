import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { useCallback, useContext } from 'react';
import { BlockStylesContext } from './block-style-context.tsx';
import { setOfferedStyles } from './block-style-extension.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { BlockStyleCorner } from './writing-on-demand.tsx';

/**
 * Tells the document which styles it can draw, and offers them while writing.
 * Put it in the positioned element around the text.
 */
export function BlockStyleLayer() {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const styles = useContext(BlockStylesContext);
  const { blockStyles } = useEditorMessages();
  const offer = useCallback(
    (element: HTMLSpanElement | null) => {
      if (element) setOfferedStyles(editor, styles, blockStyles.total);
    },
    [editor, styles, blockStyles.total]
  );
  return (
    <>
      <span ref={offer} hidden />
      {editable ? <BlockStyleCorner /> : null}
    </>
  );
}
