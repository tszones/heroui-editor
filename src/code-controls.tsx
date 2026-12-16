import { Button } from '@heroui/react';
import { $isCodeNode } from '@lexical/code';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import { $getNodeByKey, type NodeKey } from 'lexical';
import { Check, Copy, CopyX } from 'lucide-react';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { codeLanguageLabel } from './code-block.ts';
import { codeBlockChrome } from './code-chrome.ts';
import { useEditorMessages } from './editor-messages.tsx';

function CopyCode({ blockKey }: { blockKey: NodeKey }) {
  const [editor] = useLexicalComposerContext();
  const [status, setStatus] = useState<'Copy code' | 'Copied' | 'Copy failed'>(
    'Copy code'
  );
  const reset = useRef<number>(undefined);
  const copy = async () => {
    const source = editor.read(() => {
      const node = $getNodeByKey(blockKey);
      return $isCodeNode(node) ? node.getTextContent() : null;
    });
    if (source === null) return;
    try {
      await navigator.clipboard.writeText(source);
      setStatus('Copied');
    } catch {
      setStatus('Copy failed');
    }
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setStatus('Copy code'), 1800);
  };
  const Icon =
    status === 'Copied' ? Check : status === 'Copy failed' ? CopyX : Copy;
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={status}
      onPress={copy}
      className="min-w-0 gap-1.5 px-2 text-xs text-muted"
    >
      <Icon className="size-3.5" />
      <span aria-live="polite">{status === 'Copy code' ? 'Copy' : status}</span>
    </Button>
  );
}

/** One header for each mounted block. No positioning or scroll listeners. */
export function CodeBlockControls() {
  const chrome = useLexicalSubscription(codeBlockChrome);
  const { commands } = useEditorMessages();
  return Array.from(chrome, ([key, { header, language }]) =>
    header
      ? createPortal(
          <span className="-mt-1.5 -me-2 mb-1 flex select-none items-center justify-between gap-2 font-sans text-xs font-medium text-muted">
            <span className="truncate">
              {language ? codeLanguageLabel(language) : commands.plainText}
            </span>
            <CopyCode blockKey={key} />
          </span>,
          header,
          key
        )
      : null
  );
}
