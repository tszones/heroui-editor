import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import type { NodeKey } from 'lexical';
import { createPortal } from 'react-dom';
import { useBlockStyle } from './block-style-context.tsx';
import { type CodeBlockChrome, codeBlockChrome } from './code-chrome.ts';
import { CodeGroupNode } from './code-group-node.ts';
import { CodeFoldBar, CodeHeader } from './document-parts-on-demand.tsx';
import { useNodeSlots } from './use-node-slots.ts';

function BlockHeader({
  blockKey,
  language,
}: {
  blockKey: NodeKey;
  language: string | null;
}) {
  const [editor] = useLexicalComposerContext();
  const style = useBlockStyle(blockKey);
  const Header = style?.block === 'code' ? style.Header : undefined;
  if (Header === null) return null;
  const Shown = Header ?? CodeHeader;
  return <Shown editor={editor} blockKey={blockKey} language={language} />;
}

function GroupHeader({ blockKey }: { blockKey: NodeKey }) {
  const [editor] = useLexicalComposerContext();
  const style = useBlockStyle(blockKey);
  const Header = style?.block === 'code' ? style.group?.Header : undefined;
  return Header ? <Header editor={editor} blockKey={blockKey} /> : null;
}

function BlockParts({
  blockKey,
  chrome: { header, footer, language, fold, lines },
}: {
  blockKey: NodeKey;
  chrome: CodeBlockChrome;
}) {
  const [editor] = useLexicalComposerContext();
  return (
    <>
      {header
        ? createPortal(
            <BlockHeader blockKey={blockKey} language={language} />,
            header
          )
        : null}
      {footer && fold
        ? createPortal(
            <CodeFoldBar
              editor={editor}
              blockKey={blockKey}
              lines={lines}
              isOpen={fold === 'open'}
            />,
            footer
          )
        : null}
    </>
  );
}

/** One header for each mounted block. No positioning or scroll listeners. */
export function CodeBlockControls() {
  const chrome = useLexicalSubscription(codeBlockChrome);
  const groups = useNodeSlots(
    CodeGroupNode,
    ':scope > [data-code-group-header]'
  );
  return (
    <>
      {Array.from(chrome, ([key, parts]) => (
        <BlockParts key={key} blockKey={key} chrome={parts} />
      ))}
      {Array.from(groups, ([key, header]) =>
        createPortal(<GroupHeader blockKey={key} />, header, key)
      )}
    </>
  );
}
