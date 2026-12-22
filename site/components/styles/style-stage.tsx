import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { Editor, EditorOverlayScope } from 'heroui-editor';
import { type ReactNode, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import type {
  ControlStyleId,
  StageDocument,
} from '../../lib/component-styles.ts';
import { isPanelStyle } from '../../lib/panel-styles.ts';
import { $seedStage, prepareStage } from './style-document.ts';
import { styleProps } from './style-parts.tsx';

const recentBlocks = ['h2', 'check', 'table', 'code'];

type StageMode = Parameters<typeof prepareStage>[2];

function modeOf(id: ControlStyleId): StageMode {
  if (isPanelStyle(id)) return id;
  if (id.startsWith('slash-menu')) return 'slash';
  return id.startsWith('toolbar') ? 'none' : 'select';
}

function StageSetup({
  document,
  mode,
}: {
  document: StageDocument;
  mode: StageMode;
}) {
  const [editor] = useLexicalComposerContext();
  const [prepare] = useState(() => (element: HTMLElement | null) => {
    if (!element) return;
    const frame = requestAnimationFrame(() =>
      prepareStage(editor, document, mode)
    );
    return () => cancelAnimationFrame(frame);
  });
  return <span ref={prepare} hidden />;
}

/** The box a style is shown in. Overlays open inside it. */
export function StageFrame({
  children,
}: {
  children?: (stage: HTMLElement) => ReactNode;
}) {
  const [stage, setStage] = useState<HTMLElement | null>(null);
  return (
    <div ref={setStage} className="style-stage">
      {stage ? children?.(stage) : null}
    </div>
  );
}

/** A real editor with the style in place, open from the start. */
export function StyleStage({
  id,
  document,
}: {
  id: ControlStyleId;
  document: StageDocument;
}) {
  const { componentStyles } = useMessages();
  const mode = modeOf(id);
  const { children, ...parts } = styleProps(id);
  return (
    <StageFrame>
      {(stage) => (
        <EditorOverlayScope
          keepOpen
          container={stage}
          recentBlocks={recentBlocks}
        >
          <Editor
            ariaLabel={componentStyles.editorLabel}
            blockHandle={false}
            canvas="transparent"
            className="style-editor"
            comments
            contentClassName="style-document"
            seed={() => $seedStage(document, mode === 'slash')}
            {...parts}
          >
            {children}
            <StageSetup document={document} mode={mode} />
          </Editor>
        </EditorOverlayScope>
      )}
    </StageFrame>
  );
}
