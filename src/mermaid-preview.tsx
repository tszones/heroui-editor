import { $isCodeNode } from '@lexical/code';
import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import type { LexicalEditor, NodeKey } from 'lexical';
import { $getNodeByKey } from 'lexical';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { cn } from './cn.ts';
import { DiagramSvg } from './diagram-svg.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import {
  type DiagramRender,
  diagramThemeSnapshot,
  renderDiagram,
  subscribeDiagramTheme,
} from './mermaid-diagram.ts';

/** Typing settles before a diagram is parsed; Mermaid is not a keystroke cost. */
const settleDelay = 350;

function readSource(editor: LexicalEditor, blockKey: NodeKey): string {
  return editor.getEditorState().read(() => {
    const node = $getNodeByKey(blockKey);
    return $isCodeNode(node) ? node.getTextContent() : '';
  });
}

function mermaidSource(editor: LexicalEditor, blockKey: NodeKey) {
  return {
    initialValueFn: () => readSource(editor, blockKey),
    subscribe: (notify: (value: string) => void) =>
      editor.registerUpdateListener(({ editorState }) => {
        notify(
          editorState.read(() => {
            const node = $getNodeByKey(blockKey);
            return $isCodeNode(node) ? node.getTextContent() : '';
          })
        );
      }),
  };
}

/** The diagram under a `mermaid` code block. The source above it stays editable. */
export function MermaidPreview({ blockKey }: { blockKey: NodeKey }) {
  const source = useLexicalSubscription(
    useCallback(
      (editor: LexicalEditor) => mermaidSource(editor, blockKey),
      [blockKey]
    )
  );
  const themeKey = useSyncExternalStore(
    subscribeDiagramTheme,
    diagramThemeSnapshot,
    () => 'light'
  );
  const [result, setResult] = useState<DiagramRender>({ status: 'empty' });
  const host = useRef<HTMLSpanElement>(null);

  // Mermaid parses and draws asynchronously into DOM it is handed, with its own
  // debounce and cancellation: that third-party renderer is what this owns.
  useEffect(() => {
    if (!source.trim()) {
      setResult({ status: 'empty' });
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const element = host.current;
      if (!element) return;
      void renderDiagram(source, element).then((next) => {
        if (!cancelled) setResult(next);
      });
    }, settleDelay);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [source, themeKey]);

  return (
    <span ref={host} className={frameClass(result)}>
      <DiagramBody result={result} />
    </span>
  );
}

function frameClass(result: DiagramRender): string {
  return cn(
    'whitespace-normal select-none font-sans',
    result.status === 'empty'
      ? 'hidden'
      : 'mt-3 block border-t border-separator pt-3 text-sm leading-5'
  );
}

function DiagramBody({ result }: { result: DiagramRender }) {
  const { commands } = useEditorMessages();
  if (result.status === 'ready') {
    return <DiagramSvg svg={result.svg} label={commands.diagram} />;
  }
  if (result.status === 'error') {
    return (
      <span className="block text-muted">
        {commands.diagramError}: {result.message}
      </span>
    );
  }
  return null;
}
