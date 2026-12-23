import { Button } from '@heroui/react';
import { $isCodeNode } from '@lexical/code';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import {
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { Check, ChevronDown, ChevronUp, Copy, CopyX } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { BlockCaption } from './block-caption.tsx';
import { BlockStyleButton } from './block-style-button.tsx';
import { $renderedLook } from './block-style-dom.ts';
import type { CodeHeaderProps } from './block-style-model.ts';
import { cn } from './cn.ts';
import { toggleCodeFold } from './code-fold.ts';
import { CodeLanguageMenu } from './code-language-menu.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { useBlockLook } from './use-block-look.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useMessageFormat } from './use-message-format.ts';

/** Source without what the style draws or marks around it. */
function readCopyText(editor: LexicalEditor, key: NodeKey): string | null {
  return editor.read(() => {
    const node = $getNodeByKey(key);
    if (!$isCodeNode(node)) return null;
    const source = node.getTextContent();
    const style = $renderedLook(editor, node)?.style;
    return style?.block === 'code' && style.copyText
      ? style.copyText(source)
      : source;
  });
}

/** Copies the code alone: no line numbers, prompts, signs or results. */
export function CopyCodeButton({
  blockKey,
  compact = false,
  className,
}: {
  blockKey: NodeKey;
  /** Icon only. */
  compact?: boolean;
  className?: string;
}) {
  const editor = useEditorComposer();
  const { code } = useEditorMessages();
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const reset = useRef<number>(undefined);
  const copy = async () => {
    const source = readCopyText(editor, blockKey);
    if (source === null) return;
    try {
      await navigator.clipboard.writeText(source);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setStatus('idle'), 1800);
  };
  const Icon = status === 'copied' ? Check : status === 'failed' ? CopyX : Copy;
  const label =
    status === 'copied'
      ? code.copied
      : status === 'failed'
        ? code.copyFailed
        : code.copy;
  return (
    <Button
      size="sm"
      variant="ghost"
      isIconOnly={compact}
      aria-label={status === 'idle' ? code.copyAria : label}
      onPress={copy}
      className={cn(
        'h-8 min-w-0 gap-1.5 rounded-md text-xs text-muted',
        compact ? 'w-8 px-0' : 'px-2',
        className
      )}
    >
      <Icon className="size-3.5" />
      <span aria-live="polite" className={compact ? 'sr-only' : undefined}>
        {label}
      </span>
    </Button>
  );
}

/**
 * The header comes after the block, and takes the first line of a new one down
 * with it. At the bottom edge the caret would end up out of sight.
 */
function showNewBlock(editor: LexicalEditor, blockKey: NodeKey): void {
  const root = editor.getRootElement();
  if (!root || root.ownerDocument.activeElement !== root) return;
  const isNew = editor.getEditorState().read(() => {
    const selection = $getSelection();
    const block = $getNodeByKey(blockKey);
    return (
      $isCodeNode(block) &&
      block.isEmpty() &&
      $isRangeSelection(selection) &&
      selection.anchor.key === blockKey
    );
  });
  if (isNew)
    editor.getElementByKey(blockKey)?.scrollIntoView({ block: 'nearest' });
}

/** Language, file name when there is one, styles and copy. */
export function CodeHeader({ editor, blockKey, language }: CodeHeaderProps) {
  const { blockStyles } = useEditorMessages();
  const editable = useLexicalEditable();
  const { caption } = useBlockLook(blockKey);
  const onShow = useCallback(
    (header: HTMLElement | null) => {
      if (header) showNewBlock(editor, blockKey);
    },
    [editor, blockKey]
  );
  return (
    <span
      ref={onShow}
      className="-mt-1.5 -me-2 mb-1 flex select-none items-center gap-1 font-sans text-xs font-medium text-muted"
    >
      <CodeLanguageMenu
        editor={editor}
        language={language}
        blockKey={blockKey}
        className={
          editable
            ? '-ms-2 h-8 min-w-0 pe-2 text-muted hover:text-foreground'
            : undefined
        }
      />
      {caption ? (
        <BlockCaption blockKey={blockKey} label={blockStyles.fileName} />
      ) : null}
      <span className="ms-auto flex shrink-0 items-center">
        <BlockStyleButton blockKey={blockKey} />
        <CopyCodeButton blockKey={blockKey} />
      </span>
    </span>
  );
}

/** Shown under long code while folding is on. */
export function CodeFoldBar({
  editor,
  blockKey,
  lines,
  isOpen,
}: {
  editor: LexicalEditor;
  blockKey: NodeKey;
  lines: number;
  isOpen: boolean;
}) {
  const { blockStyles } = useEditorMessages();
  const format = useMessageFormat();
  const Icon = isOpen ? ChevronUp : ChevronDown;
  return (
    <span data-code-fold-bar="">
      <Button
        size="sm"
        variant="ghost"
        aria-expanded={isOpen}
        onPress={() => toggleCodeFold(editor, blockKey, !isOpen)}
        className="h-8 gap-1.5 rounded-md px-2.5 font-sans text-xs text-muted hover:text-foreground"
      >
        <Icon aria-hidden="true" className="size-3.5" />
        {isOpen
          ? blockStyles.showLess
          : format(blockStyles.showAll, { count: lines })}
      </Button>
    </span>
  );
}
