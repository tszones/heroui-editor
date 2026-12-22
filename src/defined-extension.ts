import {
  $createNodeSelection,
  $getNearestNodeFromDOMNode,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $setSelection,
  CLICK_COMMAND,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  defineExtension,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
} from 'lexical';
import { registerEnterWatch } from './block-enter.ts';
import { $normalizeFrame, registerFrameKeys } from './block-frame-keys.ts';
import { registerItemKeys } from './block-item-keys.ts';
import { registerItems } from './block-items.ts';
import {
  $isDefinedContainer,
  definedBlocks,
  definitionOf,
} from './block-node.ts';
import { nodeClassOf } from './block-node-class.tsx';
import { ownerOf, withItems } from './block-owner.ts';
import { nodesOf, unique } from './built-in/index.ts';
import type { BlockDefinition } from './define-block.ts';
import type { NodeBlockDefinition } from './define-node-block.ts';
import { nodeBlocks, setNodeBlocks } from './node-blocks.ts';

const controls =
  'a, button, input, textarea, select, label, summary, iframe, video, audio, [role], [tabindex], [contenteditable="true"]';

/** A press on a block without text selects the block, as with an image. */
function $selectOnClick({ target }: MouseEvent): boolean {
  if (!(target instanceof Element)) return false;
  const node = $getNearestNodeFromDOMNode(target);
  const definition = definitionOf(node);
  if (!node || !definition || (definition.content ?? 'none') !== 'none')
    return false;
  const host = target.closest('[data-block]');
  const control = target.closest(controls);
  if (control && host?.contains(control)) return false;
  const selection = $createNodeSelection();
  selection.add(node.getKey());
  $setSelection(selection);
  return true;
}

/** Alt+F10 goes to the toolbar of the block, or of the item with the caret. */
function $enterToolbar(editor: LexicalEditor, event: KeyboardEvent): boolean {
  if (event.key !== 'F10' || !event.altKey) return false;
  const selection = $getSelection();
  if ($isRangeSelection(selection) && !selection.isCollapsed()) return false;
  const shown = editor
    .getRootElement()
    ?.querySelectorAll('[data-block-toolbar][data-shown]');
  const target = Array.from(shown ?? [])
    .at(-1)
    ?.querySelector<HTMLElement>('input, button:not([disabled])');
  if (!target) return false;
  event.preventDefault();
  target.focus();
  return true;
}

/** Lexical's HTML import puts a block without text into a paragraph. */
function $liftOut(node: LexicalNode): void {
  const parent = node.getParent();
  if (!$isParagraphNode(parent)) return;
  if (parent.getChildrenSize() === 1) parent.replace(node);
  else parent.insertAfter(node);
}

function register(editor: LexicalEditor): () => void {
  const classes = (kind: BlockDefinition['content'] | 'item') =>
    definedBlocks(editor)
      .filter(
        (block) =>
          (ownerOf(block) ? 'item' : (block.content ?? 'none')) === kind
      )
      .map(nodeClassOf);
  return mergeRegister(
    registerEnterWatch(editor),
    editor.registerCommand(CLICK_COMMAND, $selectOnClick, COMMAND_PRIORITY_LOW),
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event) => $enterToolbar(editor, event),
      COMMAND_PRIORITY_HIGH
    ),
    registerItemKeys(editor),
    ...classes('blocks').map((klass) => registerFrameKeys(editor, klass)),
    ...classes('item').map((klass) =>
      editor.registerNodeTransform(klass, (node) => {
        if ($isDefinedContainer(node)) $normalizeFrame(node);
      })
    ),
    registerItems(editor),
    ...classes('none').map((klass) =>
      editor.registerNodeTransform(klass, $liftOut)
    ),
    ...unique(
      nodeBlocks(editor).flatMap(({ register: keys }) => keys ?? [])
    ).map((keys) => keys(editor))
  );
}

/** Two blocks with one name would read each other's documents. */
function checkNames(
  definitions: readonly { type: string }[],
  taken: ReadonlySet<string>
): void {
  const seen = new Set<string>();
  for (const { type } of definitions) {
    if (taken.has(type))
      throw new Error(
        `Editor: "${type}" is a block of the editor itself. Give the block in "extensions" another type.`
      );
    if (seen.has(type))
      throw new Error(
        `Editor: two blocks in "extensions" have the type "${type}". Rename one of them.`
      );
    seen.add(type);
  }
}

/** The Lexical side of `extensions`: nodes, keys and selection. */
export function definedExtension(
  passed: readonly BlockDefinition[],
  taken: ReadonlySet<string>,
  own: readonly NodeBlockDefinition[] = []
) {
  const definitions = withItems(passed);
  checkNames([...definitions, ...own], taken);
  return defineExtension({
    name: '@heroui-editor/extensions',
    nodes: [...definitions.map(nodeClassOf), ...nodesOf(own)],
    // Before `register`, where the first extension reads the Markdown rules.
    build: (editor) => setNodeBlocks(editor, own),
    register,
  });
}
