import { Button } from '@heroui/react';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { $getNodeByKey, HISTORY_PUSH_TAG, type NodeKey } from 'lexical';
import { useState } from 'react';
import { equationClasses } from './block-classes.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { $createEquationNode, EquationNode } from './equation-node.tsx';
import { type Equation, EquationPreview } from './equation-preview.tsx';
import { EquationDialog } from './panels-on-demand.tsx';
import { useEditorComposer } from './use-editor-instance.ts';

/** The formula, and its dialog while the document can be edited. */
export function EquationView({
  nodeKey,
  ...equation
}: Equation & { nodeKey: NodeKey }) {
  const editor = useEditorComposer();
  const editable = useLexicalEditable();
  const { writing } = useEditorMessages();
  const [open, setOpen] = useState(false);
  const update = (latex?: string) => {
    setOpen(false);
    if (!editor.isEditable()) return;
    editor.update(
      () => {
        const node = $getNodeByKey(nodeKey);
        if (!(node instanceof EquationNode)) return;
        if (latex) node.replace($createEquationNode(latex, equation.inline));
        else node.remove();
      },
      { tag: HISTORY_PUSH_TAG }
    );
  };
  const style = equation.inline
    ? equationClasses.inline
    : equationClasses.block;
  if (!editable)
    return (
      <span className={style}>
        <EquationPreview {...equation} />
      </span>
    );
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className={`${style} h-auto min-w-0 whitespace-normal rounded-md font-normal text-inherit hover:bg-default focus-visible:outline-focus [font-size:inherit] [line-height:inherit]`}
        onPress={() => setOpen(true)}
      >
        <span aria-hidden="true">
          <EquationPreview {...equation} />
        </span>
        <span className="sr-only">
          {writing.equation + ': ' + equation.latex}
        </span>
      </Button>
      {open ? (
        <EquationDialog
          initial={equation}
          insert={update}
          remove={() => update()}
          close={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
