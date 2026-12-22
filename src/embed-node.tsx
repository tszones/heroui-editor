import { Button } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import {
  $applyNodeReplacement,
  $getNodeByKey,
  DecoratorNode,
  type DOMConversionMap,
  type DOMExportOutput,
  HISTORY_PUSH_TAG,
  type NodeKey,
  type SerializedLexicalNode,
  type SerializedPartial,
} from 'lexical';
import { ExternalLink, Trash2 } from 'lucide-react';
import { type JSX, useContext, useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import {
  loadsEmbedByDefault,
  type MediaSource,
  parseEmbed,
} from './embed-url.ts';
import { InsertOptions } from './insert-options.ts';

type SerializedEmbed = SerializedLexicalNode & { url: string };

export class EmbedNode extends DecoratorNode<JSX.Element> {
  __source: MediaSource;
  static getType() {
    return 'media-embed';
  }
  static clone(node: EmbedNode) {
    return new EmbedNode(node.__source.url, node.__key);
  }
  constructor(url: string, key?: NodeKey) {
    super(key);
    const source = parseEmbed(url);
    if (!source) throw new TypeError('Unsupported embed URL');
    this.__source = source;
  }
  static importJSON(data: SerializedPartial<SerializedEmbed>) {
    return $createEmbedNode(data.url ?? '').updateFromJSON(data);
  }
  exportJSON(): SerializedEmbed {
    return { ...super.exportJSON(), url: this.getTextContent() };
  }
  static importDOM(): DOMConversionMap {
    return {
      figure: (element) => {
        const source = parseEmbed(
          element.getAttribute('data-media-embed') ?? ''
        );
        if (!source) return null;
        return {
          priority: 2,
          conversion: () => ({
            node: $createEmbedNode(source.url),
            after: () => [],
          }),
        };
      },
    };
  }
  exportDOM(): DOMExportOutput {
    const element = document.createElement('figure');
    const anchor = document.createElement('a');
    anchor.href = anchor.textContent = this.getTextContent();
    element.dataset.mediaEmbed = anchor.href;
    element.appendChild(anchor);
    return { element };
  }
  getTextContent() {
    return this.getLatest().__source.url;
  }
  isInline() {
    return false;
  }
  createDOM() {
    return document.createElement('figure');
  }
  updateDOM() {
    return false;
  }
  decorate() {
    return (
      <MediaPreview
        key={this.__source.url}
        source={this.__source}
        nodeKey={this.getKey()}
      />
    );
  }
}

export function $createEmbedNode(url: string) {
  return $applyNodeReplacement(new EmbedNode(url));
}

function MediaPreview({
  source,
  nodeKey,
}: {
  source: MediaSource;
  nodeKey: NodeKey;
}) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const { embeds } = useContext(InsertOptions);
  const { writing } = useEditorMessages();
  const [loaded, setLoaded] = useState(() => loadsEmbedByDefault(source));
  const remove = () => {
    if (editor.isEditable())
      editor.update(() => $getNodeByKey(nodeKey)?.remove(), {
        tag: HISTORY_PUSH_TAG,
      });
  };
  return (
    <div className="my-3 overflow-hidden rounded-lg border border-separator bg-surface-secondary">
      {embeds && loaded && (
        <iframe
          title={source.provider}
          className={
            source.provider === 'X' ? 'h-96 w-full' : 'aspect-video w-full'
          }
          src={source.frame}
          loading={loadsEmbedByDefault(source) ? 'eager' : 'lazy'}
          allowFullScreen
          referrerPolicy="strict-origin"
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
        />
      )}
      <div className="flex flex-col gap-2 p-2 sm:flex-row sm:items-center">
        <a
          className="flex min-w-0 flex-1 items-center gap-2 px-1 text-sm text-(--accent-text) hover:underline"
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink className="size-4 shrink-0" />
          <span className="min-w-0 break-all sm:truncate">{source.url}</span>
        </a>
        {embeds || editable ? (
          <div className="flex shrink-0 items-center justify-end gap-2">
            {embeds && !loaded && (
              <Button
                size="sm"
                variant="secondary"
                onPress={() => setLoaded(true)}
              >
                {writing.load} ({source.provider})
              </Button>
            )}
            {editable && (
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label={writing.remove + ' ' + source.provider}
                onPress={remove}
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
