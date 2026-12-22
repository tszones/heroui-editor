import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { mergeRegister } from '@lexical/utils';
import type { BaseSelection } from 'lexical';
import { Link2 } from 'lucide-react';
import { useState } from 'react';
import { registerAutoLink } from './auto-link.ts';
import { BlockButton, type BlockKit } from './block-editor-parts.tsx';
import { demandPart, heldRow } from './demand-part.tsx';
import { demandStore } from './demand-store.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { registerLinkPaste } from './link-paste.ts';
import { $readLinkUrl, applyLink, captureSelection } from './link-url.ts';

type LinkField = typeof import('./link-input.tsx');

const field = demandStore(() => import('./link-input.tsx'));

const LinkInput: LinkField['LinkInput'] = demandPart(
  field,
  (all: LinkField) => all.LinkInput,
  { onClose: ({ onCancel }) => onCancel, placeholder: heldRow }
);

function LinkTools() {
  const [editor] = useLexicalComposerContext();
  const { commands } = useEditorMessages();
  const [open, setOpen] = useState<{
    selection: BaseSelection | null;
    url: string | null;
  } | null>(null);
  const apply = (url: string | null) => {
    applyLink(editor, url, open?.selection);
    setOpen(null);
  };
  return (
    <>
      <BlockButton
        icon={Link2}
        label={commands.link}
        isActive={() => $readLinkUrl() !== null}
        onHoverStart={field.warm}
        onPress={() =>
          setOpen((now) =>
            now
              ? null
              : {
                  selection: captureSelection(editor),
                  url: editor.read($readLinkUrl),
                }
          )
        }
      />
      {open ? (
        <div className="order-last basis-full py-1 ps-1.5">
          <LinkInput
            initialUrl={open.url}
            onApply={apply}
            onRemove={() => apply(null)}
            onCancel={() => setOpen(null)}
          />
        </div>
      ) : null}
    </>
  );
}

/** A link button, and links from typed and pasted addresses. */
export const links: BlockKit = {
  name: 'links',
  register: (editor) =>
    mergeRegister(registerAutoLink(editor), registerLinkPaste(editor)),
  Tools: LinkTools,
  markdown: () => import('./block-markdown.ts').then((all) => all.linkRules),
};
