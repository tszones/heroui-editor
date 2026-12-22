import { Button, Modal, useLocale } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import {
  $applyNodeReplacement,
  $getNodeByKey,
  DecoratorNode,
  type DOMConversionMap,
  HISTORY_PUSH_TAG,
  type NodeKey,
  type SerializedLexicalNode,
  type SerializedPartial,
} from 'lexical';
import { type JSX, useState } from 'react';
import { equationClasses } from './block-classes.ts';
import { useEditorMessages } from './editor-messages.tsx';
import {
  type Equation,
  EquationFields,
  EquationPreview,
} from './equation-editor.tsx';

type SerializedEquation = SerializedLexicalNode & Equation;

export class EquationNode extends DecoratorNode<JSX.Element> {
  __latex: string;
  __inline: boolean;
  static getType() {
    return 'equation';
  }
  static clone(node: EquationNode) {
    return new EquationNode(node.__latex, node.__inline, node.__key);
  }
  constructor(latex: string, inline: boolean, key?: NodeKey) {
    super(key);
    if (typeof latex !== 'string' || !latex.trim())
      throw new TypeError('Expected equation source');
    this.__latex = latex;
    this.__inline = inline;
  }
  static importJSON(data: SerializedPartial<SerializedEquation>) {
    return $createEquationNode(
      data.latex ?? '',
      data.inline === true
    ).updateFromJSON(data);
  }
  exportJSON(): SerializedEquation {
    return {
      ...super.exportJSON(),
      latex: this.getTextContent(),
      inline: this.isInline(),
    };
  }
  static importDOM(): DOMConversionMap {
    const parse = (element: HTMLElement) => {
      const latex = element.dataset.equation;
      if (!latex?.trim()) return null;
      return {
        priority: 2 as const,
        conversion: () => ({
          node: $createEquationNode(latex, element.tagName === 'SPAN'),
          after: () => [],
        }),
      };
    };
    return { span: parse, div: parse };
  }
  exportDOM() {
    const element = this.createDOM();
    element.dataset.equation = element.textContent = this.getTextContent();
    return { element };
  }
  getTextContent() {
    return this.getLatest().__latex;
  }
  isInline() {
    return this.__inline;
  }
  createDOM() {
    return document.createElement(this.__inline ? 'span' : 'div');
  }
  updateDOM() {
    return false;
  }
  decorate() {
    return (
      <EquationView
        nodeKey={this.getKey()}
        latex={this.__latex}
        inline={this.__inline}
      />
    );
  }
}

export function $createEquationNode(latex: string, inline = false) {
  return $applyNodeReplacement(new EquationNode(latex, inline));
}

function EquationView({
  nodeKey,
  ...equation
}: Equation & { nodeKey: NodeKey }) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const { direction } = useLocale();
  const { writing, table } = useEditorMessages();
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
        aria-label={writing.equation + ': ' + equation.latex}
        onPress={() => setOpen(true)}
      >
        <EquationPreview {...equation} />
      </Button>
      {open && (
        <Modal.Backdrop isOpen onOpenChange={setOpen}>
          <Modal.Container>
            <Modal.Dialog
              dir={direction}
              aria-label={writing.equation}
              className="gap-4"
            >
              <Modal.CloseTrigger aria-label={table.closeDialog} />
              <Modal.Header>
                <Modal.Heading>{writing.equation}</Modal.Heading>
              </Modal.Header>
              <EquationFields
                initial={equation}
                insert={update}
                remove={() => update()}
              />
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      )}
    </>
  );
}
