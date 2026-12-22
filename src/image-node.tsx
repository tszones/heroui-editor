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
import { type JSX, useState } from 'react';
import { imageClasses } from './block-classes.ts';
import { ImageActions } from './image-actions.tsx';
import { ImageDialog } from './image-dialog.tsx';
import { type EditorImage, imageSize, imageSource } from './image-source.ts';
import { ImageUnavailable } from './image-unavailable.tsx';

export { ImageUnavailable } from './image-unavailable.tsx';

export type SerializedImageNode = SerializedLexicalNode & EditorImage;

export class ImageNode extends DecoratorNode<JSX.Element> {
  __src: string;
  __altText: string;
  __size: { width: number; height: number } | undefined;

  static getType() {
    return 'image';
  }
  static clone(node: ImageNode) {
    return new ImageNode(node.__src, node.__altText, node.__key, node.__size);
  }
  constructor(
    src = '',
    altText = '',
    key?: NodeKey,
    size?: { width: number; height: number }
  ) {
    super(key);
    const url = imageSource(src);
    if (!url) throw new TypeError('Invalid image source');
    this.__src = url;
    this.__altText = altText;
    this.__size = size;
  }
  static importJSON(data: SerializedPartial<SerializedImageNode>) {
    return $createImageNode({
      src: data.src ?? '',
      altText: typeof data.altText === 'string' ? data.altText : '',
      width: data.width,
      height: data.height,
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
                  ...imageSize(
                    element.getAttribute('width'),
                    element.getAttribute('height')
                  ),
                })
              : null,
          };
        },
      }),
    };
  }
  exportDOM(): DOMExportOutput {
    const { src, altText, width, height } = this.getImage();
    const element = document.createElement('img');
    element.setAttribute('src', src);
    element.alt = altText;
    if (width && height) {
      element.setAttribute('width', String(width));
      element.setAttribute('height', String(height));
    }
    return { element };
  }
  getImage(): EditorImage {
    const node = this.getLatest();
    return { src: node.__src, altText: node.__altText, ...node.__size };
  }
  isInline() {
    return false;
  }
  createDOM() {
    const wrapper = document.createElement('figure');
    wrapper.className = imageClasses.figure;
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

export function $createImageNode({ src, altText, width, height }: EditorImage) {
  return $applyNodeReplacement(
    new ImageNode(src, altText, undefined, imageSize(width, height))
  );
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
      width={image.width}
      height={image.height}
      draggable={false}
      referrerPolicy="no-referrer"
      className={imageClasses.img}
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
      className={`${imageClasses.frame} data-selected:outline-2 data-selected:outline-focus`}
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
