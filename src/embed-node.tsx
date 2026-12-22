import { Button } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import {
  $applyNodeReplacement,
  DecoratorNode,
  type DOMConversionMap,
  type DOMExportOutput,
  type NodeKey,
  type SerializedLexicalNode,
  type SerializedPartial,
} from 'lexical';
import { ExternalLink } from 'lucide-react';
import { type JSX, useContext, useState } from 'react';
import {
  embedClasses,
  embedFrameClass,
  embedFrameProps,
} from './block-classes.ts';
import { useBlockStyle } from './block-style-context.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { EmbedRemoveButton } from './embed-remove.tsx';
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
      <EmbedView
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

/** The style's own drawing, or the preview below. */
function EmbedView(props: { source: MediaSource; nodeKey: NodeKey }) {
  const [editor] = useLexicalComposerContext();
  const { source, nodeKey } = props;
  const style = useBlockStyle(nodeKey);
  const View = style?.block === 'embed' ? style.View : undefined;
  return View ? (
    <View
      editor={editor}
      blockKey={nodeKey}
      url={source.url}
      provider={source.provider}
    />
  ) : (
    <MediaPreview {...props} />
  );
}

function MediaPreview({
  source,
  nodeKey,
}: {
  source: MediaSource;
  nodeKey: NodeKey;
}) {
  const editable = useLexicalEditable();
  const { embeds } = useContext(InsertOptions);
  const { writing } = useEditorMessages();
  const [loaded, setLoaded] = useState(() => loadsEmbedByDefault(source));
  return (
    <div className={embedClasses.box}>
      {embeds && loaded && (
        <iframe
          title={source.provider}
          className={embedFrameClass(source.provider)}
          src={source.frame}
          loading={loadsEmbedByDefault(source) ? 'eager' : 'lazy'}
          {...embedFrameProps}
        />
      )}
      <div className={embedClasses.row}>
        <a
          className={embedClasses.link}
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink className="size-4 shrink-0 rtl:-scale-x-100" />
          <bdi className={embedClasses.url}>{source.url}</bdi>
        </a>
        {(embeds && !loaded) || editable ? (
          <div className={embedClasses.actions}>
            {embeds && !loaded && (
              <Button
                size="sm"
                variant="secondary"
                onPress={() => setLoaded(true)}
              >
                {writing.load} ({source.provider})
              </Button>
            )}
            <EmbedRemoveButton blockKey={nodeKey} provider={source.provider} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
