import {
  $createNodeSelection,
  $getNearestNodeFromDOMNode,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  CLICK_COMMAND,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  defineExtension,
  HISTORIC_TAG,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  mergeRegister,
} from 'lexical';
import { registerEnterWatch } from './block-enter.ts';
import { $normalizeFrame, registerFrameKeys } from './block-frame-keys.ts';
import { registerItems } from './block-items.ts';
import {
  $isDefinedContainer,
  definedBlocks,
  definitionOf,
  endTyping,
} from './block-node.ts';
import { nodeClassOf } from './block-node-class.tsx';
import { ownerOf, withItems } from './block-owner.ts';
import { nodesOf, unique } from './built-in/index.ts';
import type { BlockDefinition } from './define-block.ts';
import type { NodeBlockDefinition } from './define-node-block.ts';
import { $liftImage } from './image-lift.ts';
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
    ...classes('blocks').map((klass) => registerFrameKeys(editor, klass)),
    ...classes('item').map((klass) =>
      editor.registerNodeTransform(klass, (node) => {
        if ($isDefinedContainer(node)) $normalizeFrame(node);
      })
    ),
    registerItems(editor),
    ...classes('none').map((klass) =>
      // Lexical's HTML import puts a block without text into a paragraph.
      editor.registerNodeTransform(klass, $liftImage)
    ),
    // What comes after an undo is a step of its own.
    editor.registerUpdateListener(({ tags }) => {
      if (tags.has(HISTORIC_TAG)) endTyping();
    }),
    ...unique(
      nodeBlocks(editor).flatMap(({ register: keys }) => keys ?? [])
    ).map((keys) => keys(editor))
  );
}

/** Two blocks with one name would read each other's documents. */
function checkNames(
  definitions: readonly { type: string; isInline?: true }[],
  taken: ReadonlySet<string>
): void {
  const seen = new Set<string>();
  for (const { type, isInline } of definitions) {
    // The date of the editor is text and saves no type of its own.
    const isFree = isInline && type === 'date';
    if (taken.has(type) && !isFree)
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
