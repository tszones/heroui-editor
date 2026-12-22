import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { Editor, EditorOverlayScope } from 'heroui-editor';
import { type ReactNode, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import type {
  ControlStyleId,
  StageDocument,
} from '../../lib/component-styles.ts';
import { isPanelStyle } from '../../lib/panel-styles.ts';
import { DemoLanguage } from '../editor-language.tsx';
import { StageText } from './stage-text.tsx';
import { $seedStage, prepareStage } from './style-document.ts';
import { styleProps } from './style-parts.tsx';

const recentBlocks = ['h2', 'check', 'table', 'code'];

type StageMode = Parameters<typeof prepareStage>[2];

function modeOf(id: ControlStyleId): StageMode {
  if (/^(slash-menu|mention|emoji)-/.test(id)) return 'slash';
  if (id.startsWith('color-')) return 'select';
  if (isPanelStyle(id)) return id;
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
  document,
  children,
}: {
  /** What to read in the box before its editor starts. */
  document?: StageDocument;
  children?: (stage: HTMLElement) => ReactNode;
}) {
  const [stage, setStage] = useState<HTMLElement | null>(null);
  return (
    <div ref={setStage} className="style-stage">
      <DemoLanguage>
        {stage && children
          ? children(stage)
          : document && <StageText document={document} />}
      </DemoLanguage>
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
    <StageFrame document={document}>
      {(stage) => (
        <EditorOverlayScope
          keepOpen
          container={stage}
          recentBlocks={recentBlocks}
        >
          <Editor
            aria-label={componentStyles.editorLabel}
            blockHandle={false}
            canvas="transparent"
            className="style-editor"
            comments
            contentClassName="style-document"
            placeholder={componentStyles.placeholder}
            seed={() =>
              $seedStage(document, mode === 'slash' ? '/' : undefined)
            }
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
