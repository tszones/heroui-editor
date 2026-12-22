import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $getNodeByKey,
  $isElementNode,
  type LexicalEditor,
  type NodeKey,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { setBlockCaption } from './block-style-commands.ts';
import { cn } from './cn.ts';
import { Input } from './text-input.tsx';

/** Puts the caret in the text the title belongs to, or right after it. */
function returnToBlock(editor: LexicalEditor, key: NodeKey) {
  editor.getRootElement()?.focus({ preventScroll: true });
  // Leaving the field saves it without touching the caret. Finish that first.
  editor.read(() => {});
  editor.update(
    () => {
      const block = $getNodeByKey(key);
      if ($isElementNode(block)) block.selectStart();
      else block?.selectNext(0, 0);
    },
    { tag: SKIP_SCROLL_INTO_VIEW_TAG }
  );
}

/** The field of `BlockCaption`. Loaded with the other writing controls. */
export function CaptionField({
  blockKey,
  label,
  caption,
  className,
}: {
  blockKey: NodeKey;
  label: string;
  caption: string;
  className?: string;
}) {
  const [editor] = useLexicalComposerContext();
  return (
    <Input
      key={caption}
      aria-label={label}
      placeholder={label}
      defaultValue={caption}
      maxLength={500}
      spellCheck={false}
      onBlur={({ target }) => setBlockCaption(editor, blockKey, target.value)}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key !== 'Enter' && event.key !== 'Escape') return;
        event.preventDefault();
        // Focus moves to the text first, so the editor would act on this key too.
        event.stopPropagation();
        if (event.key === 'Escape') event.currentTarget.value = caption;
        returnToBlock(editor, blockKey);
      }}
      className={cn(
        'h-7 min-h-0 w-auto min-w-0 max-w-full rounded-md border-0 bg-transparent px-1.5 py-0 text-inherit shadow-none [field-sizing:content] placeholder:text-muted hover:bg-default focus:bg-field',
        className
      )}
    />
  );
}
