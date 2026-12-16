import { Button } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { useLexicalNodeSelection } from '@lexical/react/useLexicalNodeSelection';
import {
  $applyNodeReplacement,
  $createNodeSelection,
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getSelection,
  $isNodeSelection,
  $setSelection,
  CLICK_COMMAND,
  COMMAND_PRIORITY_LOW,
  DecoratorNode,
  type DOMConversionMap,
  type DOMExportOutput,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  type SerializedLexicalNode,
  type SerializedPartial,
} from 'lexical';
import { ImageOff, Pencil, Trash2 } from 'lucide-react';
import { type JSX, useState } from 'react';
import { ImageDialog } from './image-dialog.tsx';
import { type EditorImage, imageSource } from './image-source.ts';

export type SerializedImageNode = SerializedLexicalNode & EditorImage;

export class ImageNode extends DecoratorNode<JSX.Element> {
  __src: string;
  __altText: string;

  static getType() {
    return 'image';
  }
  static clone(node: ImageNode) {
    return new ImageNode(node.__src, node.__altText, node.__key);
  }
  constructor(src = '', altText = '', key?: NodeKey) {
    super(key);
    const url = imageSource(src);
    if (!url) throw new TypeError('Invalid image source');
    this.__src = url;
    this.__altText = altText;
  }
  static importJSON(data: SerializedPartial<SerializedImageNode>) {
    return $createImageNode({
      src: data.src ?? '',
      altText: typeof data.altText === 'string' ? data.altText : '',
    }).updateFromJSON(data);
  }
  exportJSON(): SerializedImageNode {
    return { ...super.exportJSON(), ...this.getImage() };
  }
  static importDOM(): DOMConversionMap {
    return {
      img: () => ({
        priority: 0,
        conversion: (element) => {
          const src = imageSource(element.getAttribute('src') ?? '');
          return {
            node: src
              ? $createImageNode({
                  src,
                  altText: element.getAttribute('alt') ?? '',
                })
              : null,
          };
        },
      }),
    };
  }
  exportDOM(): DOMExportOutput {
    const { src, altText } = this.getImage();
    const element = document.createElement('img');
    element.setAttribute('src', src);
    element.alt = altText;
    return { element };
  }
  getImage(): EditorImage {
    const node = this.getLatest();
    return { src: node.__src, altText: node.__altText };
  }
  isInline() {
    return false;
  }
  createDOM() {
    const wrapper = document.createElement('figure');
    wrapper.className = 'relative my-3 first:mt-0 last:mb-0';
    return wrapper;
  }
  updateDOM() {
    return false;
  }
  decorate() {
    return (
      <ImageView
        key={this.__src}
        nodeKey={this.__key}
        image={this.getImage()}
      />
    );
  }
}

export function $createImageNode({ src, altText }: EditorImage) {
  return $applyNodeReplacement(new ImageNode(src, altText));
}

/** A click selects the block so Lexical can copy, cut or delete it. */
export function registerImageSelection(editor: LexicalEditor) {
  return editor.registerCommand(
    CLICK_COMMAND,
    (event) => {
      const target = event.target;
      if (!editor.isEditable() || !(target instanceof Element)) return false;
      if (!target.closest('img, [role="img"]')) return false;
      const node = $getNearestNodeFromDOMNode(target);
      if (!(node instanceof ImageNode)) return false;
      const current = $getSelection();
      const selection =
        event.shiftKey && $isNodeSelection(current)
          ? current
          : $createNodeSelection();
      selection.add(node.getKey());
      $setSelection(selection);
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}

function ImageActions({
  edit,
  remove,
  alwaysVisible = false,
}: {
  edit: () => void;
  remove: () => void;
  alwaysVisible?: boolean;
}) {
  const hidden =
    'pointer-fine:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 group-data-selected:opacity-100';
  return (
    <div
      className={`absolute end-1 top-1 flex rounded-lg border border-separator bg-overlay p-0.5 shadow-overlay ${alwaysVisible ? 'opacity-100' : hidden}`}
    >
      <Button
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label="Edit image"
        onPress={edit}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label="Remove image"
        onPress={remove}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}

/** Shown when the image failed to load: explains why and keeps the alt text. */
export function ImageUnavailable({ image }: { image: EditorImage }) {
  return (
    <div
      role="img"
      aria-label={
        image.altText
          ? `${image.altText} — image could not be loaded`
          : 'Image could not be loaded'
      }
      className="flex min-h-16 flex-col justify-center gap-1 rounded-lg bg-default px-4 py-3 pe-24 text-sm wrap-anywhere"
    >
      <span className="flex items-center gap-2 font-medium text-foreground">
        <ImageOff className="size-4 shrink-0 text-muted" />
        Image could not be loaded
      </span>
      {image.altText ? <span>{image.altText}</span> : null}
      <span className="text-xs text-muted break-all">{image.src}</span>
    </div>
  );
}

export function ImageContent({
  image,
  failed,
  onFailed,
}: {
  image: EditorImage;
  failed: boolean;
  onFailed: () => void;
}) {
  return failed ? (
    <ImageUnavailable image={image} />
  ) : (
    <img
      src={image.src}
      alt={image.altText}
      draggable={false}
      referrerPolicy="no-referrer"
      className="block h-auto max-w-full rounded-lg"
      onError={onFailed}
    />
  );
}

/** Replaces or removes the image node, respecting read-only mode. */
function changeImage(editor: LexicalEditor, nodeKey: NodeKey) {
  return (next?: EditorImage) => {
    if (!editor.isEditable()) return;
    editor.update(
      () => {
        const node = $getNodeByKey(nodeKey);
        if (!(node instanceof ImageNode)) return;
        if (next) node.replace($createImageNode(next));
        else {
          node.selectNext();
          node.remove();
        }
      },
      { tag: HISTORY_PUSH_TAG }
    );
  };
}

function ImageView({
  nodeKey,
  image,
}: {
  nodeKey: NodeKey;
  image: EditorImage;
}) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const [selected] = useLexicalNodeSelection(nodeKey);
  const [editing, setEditing] = useState(false);
  const [failed, setFailed] = useState(false);
  const change = changeImage(editor, nodeKey);
  return (
    <div
      className="group relative w-fit min-w-20 max-w-full rounded-lg data-selected:outline-2 data-selected:outline-focus"
      data-selected={selected || undefined}
    >
      <ImageContent
        image={image}
        failed={failed}
        onFailed={() => setFailed(true)}
      />
      {editable ? (
        <ImageActions
          alwaysVisible={failed}
          edit={() => setEditing(true)}
          remove={() => change()}
        />
      ) : null}
      {editable && editing ? (
        <ImageDialog
          initial={image}
          onApply={change}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </div>
  );
}
