import { $createCodeNode, $isCodeNode, CodeNode } from '@lexical/code';
import { mergeRegister } from '@lexical/utils';
import {
  $applyNodeReplacement,
  $isElementNode,
  type DOMConversionMap,
  type DOMExportOutput,
  defineExtension,
  ElementNode,
  type LexicalEditor,
  type LexicalNode,
  type SerializedElementNode,
  setDOMUnmanaged,
} from 'lexical';
import { $wrapLooseText } from './root-blocks.ts';

/**
 * Several code blocks shown as one, such as tabs or code with its result. Each
 * part is a normal code block, so an editor without the style still shows all
 * of the source.
 */
export class CodeGroupNode extends ElementNode {
  static getType(): string {
    return 'code-group';
  }

  static clone(node: CodeGroupNode): CodeGroupNode {
    return new CodeGroupNode(node.__key);
  }

  createDOM(): HTMLElement {
    const element = document.createElement('div');
    element.className = 'heroui-code-group relative my-4 first:mt-0 last:mb-0';
    const header = document.createElement('div');
    header.contentEditable = 'false';
    header.dataset.codeGroupHeader = '';
    setDOMUnmanaged(header, { captureSelection: true });
    element.appendChild(header);
    return element;
  }

  updateDOM(): false {
    return false;
  }

  getDOMSlot(element: HTMLElement) {
    return super
      .getDOMSlot(element)
      .withAfter(element.querySelector(':scope > [data-code-group-header]'));
  }

  static importDOM(): DOMConversionMap {
    return {
      div: (element: HTMLElement) =>
        element.hasAttribute('data-code-group')
          ? {
              priority: 3,
              conversion: () => ({ node: $createCodeGroupNode() }),
            }
          : null,
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement('div');
    element.setAttribute('data-code-group', '');
    return { element };
  }

  static importJSON(serialized: SerializedElementNode): CodeGroupNode {
    return $createCodeGroupNode().updateFromJSON(serialized);
  }

  exportJSON(): SerializedElementNode {
    return { ...super.exportJSON(), type: CodeGroupNode.getType() };
  }

  canBeEmpty(): false {
    return false;
  }

  canIndent(): false {
    return false;
  }
}

export function $createCodeGroupNode(): CodeGroupNode {
  return $applyNodeReplacement(new CodeGroupNode());
}

export function $isCodeGroupNode(
  node: LexicalNode | null | undefined
): node is CodeGroupNode {
  return node instanceof CodeGroupNode;
}

export function $codeParts(group: CodeGroupNode): CodeNode[] {
  return group.getChildren().filter($isCodeNode);
}

/**
 * The node that keeps the style and switches of a code block: its group when it
 * is part of one, else the block.
 */
export function $codeHost(node: LexicalNode): LexicalNode {
  const parent = node.getParent();
  return $isCodeNode(node) && $isCodeGroupNode(parent) ? parent : node;
}

/** Adds an empty code block to a group and returns it. */
export function $addCodePart(group: CodeGroupNode, after?: CodeNode): CodeNode {
  const last = after ?? $codeParts(group).at(-1);
  const part = $createCodeNode(last?.getLanguage());
  if (last) last.insertAfter(part);
  else group.append(part);
  return part;
}

/**
 * Only code stays in a group. A line that was turned into something else, or
 * the paragraph that leaves the block on Enter, moves out next to it.
 */
function $liftStrangers(group: CodeGroupNode): void {
  const before: LexicalNode[] = [];
  const after: LexicalNode[] = [];
  let seen = false;
  for (const child of group.getChildren()) {
    if ($isCodeNode(child)) seen = true;
    else (seen ? after : before).push(child);
  }
  for (const node of $wrapLooseText(before)) group.insertBefore(node);
  for (const node of $wrapLooseText(after).reverse()) group.insertAfter(node);
  // White space between the parts.
  for (const child of group.getChildren())
    if (!$isCodeNode(child)) child.remove();
  if (group.isEmpty()) group.remove();
}

export function registerCodeGroup(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerNodeTransform(CodeGroupNode, $liftStrangers),
    editor.registerNodeTransform(CodeNode, (code) => {
      // Text dropped or pasted between parts must not strand a nested block.
      const outer = code.getParent();
      if ($isCodeNode(outer) && $isElementNode(outer)) outer.insertAfter(code);
    })
  );
}

export const codeGroupExtension = defineExtension({
  name: '@heroui-editor/code-group',
  nodes: [CodeGroupNode],
  register: registerCodeGroup,
});
