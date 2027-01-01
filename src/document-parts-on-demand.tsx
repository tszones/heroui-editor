import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { TableNode } from '@lexical/table';
import { $getNodeByKey, $nodesOfType, type LexicalEditor } from 'lexical';
import { type ComponentType, useCallback, useSyncExternalStore } from 'react';
import { type Entry, rubyLanguage } from './annotations.ts';
import { BlockCaption } from './block-caption.tsx';
import { useEditorValue } from './block-editor-parts.tsx';
import { equationClasses, feedbackClasses } from './block-classes.ts';
import type { BlockStylePartProps } from './block-style-model.ts';
import { $isCalloutNode } from './callout-node.ts';
import { cn } from './cn.ts';
import { DemandFailure } from './demand-failure.tsx';
import { demandPart } from './demand-part.tsx';
import { documentParts, tableFigures } from './document-parts-store.ts';
import type { Equation } from './equation-preview.tsx';
import { useFirstMessages } from './first-messages.tsx';
import { PollOptionSpace } from './reader-checkbox.tsx';
import { useBlockLook } from './use-block-look.ts';

type Parts = typeof import('./document-parts.tsx');

/** Every placeholder keeps the size of the part, so the text never moves. */
const part = <Props extends object>(
  pick: (parts: Parts) => ComponentType<Props>,
  placeholder: ComponentType<Props>
) => {
  const Placeholder = placeholder;
  return demandPart(documentParts, pick, {
    placeholder: (props) => <Placeholder {...props} />,
    quiet: true,
  });
};

function CalloutSpace({ editor, blockKey }: BlockStylePartProps) {
  const { callout } = useFirstMessages();
  const { caption } = useBlockLook(blockKey);
  const editable = useLexicalEditable();
  const hasIcon = editor.getEditorState().read(() => {
    const node = $getNodeByKey(blockKey);
    return $isCalloutNode(node) && node.getIcon() !== 'none';
  });
  return (
    <>
      {hasIcon ? (
        <span className={cn('shrink-0', editable ? 'size-8' : 'size-5')} />
      ) : null}
      {caption ? (
        <BlockCaption
          blockKey={blockKey}
          label={callout.title}
          className="font-semibold"
        />
      ) : null}
    </>
  );
}

/** The source stays readable until the part that draws the formula arrives. */
function EquationSource({ latex, inline }: Equation) {
  return (
    <span className={inline ? equationClasses.inline : equationClasses.block}>
      <span className={equationClasses.source}>{latex}</span>
    </span>
  );
}

function AnnotationSpace({ item }: { item: Entry }) {
  // While writing the reading is a button, and its line is a little taller.
  const editable = useLexicalEditable();
  if (item.kind === 'ruby')
    return (
      <span className={editable ? 'inline-block' : undefined}>
        <ruby lang={rubyLanguage(item.reading)}>
          {item.text}
          <rt>{item.reading}</rt>
        </ruby>
      </span>
    );
  return (
    <div className={feedbackClasses.box}>
      <div className={cn(feedbackClasses.header, 'min-h-9 md:min-h-8')}>
        <span className={feedbackClasses.text}>{item.text}</span>
      </div>
      {item.kind === 'poll' ? (
        item.options.map((label) => (
          <PollOptionSpace
            key={label}
            label={label}
            selected={item.selected.includes(label)}
          />
        ))
      ) : (
        <span className="h-9 md:h-8" />
      )}
    </div>
  );
}

export const AnnotationView: Parts['AnnotationView'] = part(
  (all) => all.AnnotationView,
  AnnotationSpace
);
export const CalloutHead: Parts['CalloutHead'] = part(
  (all) => all.CalloutHead,
  CalloutSpace
);
export const CodeHeader: Parts['CodeHeader'] = part(
  (all) => all.CodeHeader,
  () => <span className="-mt-1.5 mb-1 block h-8" />
);
export const CodeFoldBar: Parts['CodeFoldBar'] = part(
  (all) => all.CodeFoldBar,
  () => (
    <span data-code-fold-bar="">
      <span className="block h-8" />
    </span>
  )
);
export const CodeLanguageMenu: Parts['CodeLanguageMenu'] = part(
  (all) => all.CodeLanguageMenu,
  () => <span className="block h-8 w-28" />
);
export const EquationView: Parts['EquationView'] = part(
  (all) => all.EquationView,
  EquationSource
);

function TableFailure() {
  const state = useSyncExternalStore(
    tableFigures.listen,
    tableFigures.read,
    tableFigures.readOnServer
  );
  const hasTable = useEditorValue(() => $nodesOfType(TableNode).length > 0);
  if (!hasTable || !('status' in state) || state.status !== 'failed') return null;
  return (
    <DemandFailure
      name={({ table }) => table.label}
      onRetry={tableFigures.start}
    />
  );
}

/** Asks for the header that stays in view once the document has a table. */
export function TableHeaderOnDemand({ editor }: { editor: LexicalEditor }) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const stop = documentParts.listen(onChange);
      const stopTables = editor.hasNodes([TableNode])
        ? editor.registerMutationListener(TableNode, documentParts.warm)
        : undefined;
      return () => {
        stop();
        stopTables?.();
      };
    },
    [editor]
  );
  const state = useSyncExternalStore(
    subscribe,
    documentParts.read,
    documentParts.readOnServer
  );
  if ('module' in state) return <state.module.TableHeaderPin editor={editor} />;
  return state.status === 'failed' && editor.hasNodes([TableNode]) ? (
    <TableFailure />
  ) : null;
}
