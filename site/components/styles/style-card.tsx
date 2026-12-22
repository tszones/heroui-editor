import { useCallback, useRef, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { isBlockStyleId } from '../../lib/block-style-groups.ts';
import type {
  ControlStyleId,
  StageDocument,
  StageDocumentId,
  StyleId,
} from '../../lib/component-styles.ts';
import { mountNearby } from '../../lib/mount-queue.ts';
import { isPanelStyle } from '../../lib/panel-styles.ts';
import { installCommand } from '../../lib/registry-catalog.ts';
import { PUBLIC_SITE_ORIGIN } from '../../lib/site-origin.ts';
import { WithoutScript } from '../without-script.tsx';
import { BlockStage } from './block-stage.tsx';
import { StyleActions } from './style-actions.tsx';
import { StageFrame, StyleStage } from './style-stage.tsx';

/** Mounts near the screen. It can leave again unless somebody typed in it. */
function useNearScreen() {
  const [isMounted, setMounted] = useState(false);
  const used = useRef(false);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    return mountNearby(element, { setMounted, isUsed: () => used.current });
  }, []);
  const keep = () => {
    used.current = true;
  };
  return { isMounted, keep, ref };
}

const documents: Partial<Record<ControlStyleId, StageDocumentId>> = {
  'selection-toolbar-review': 'review',
  'selection-toolbar-side-rail': 'article',
  'selection-toolbar-bottom-bar': 'phone',
  'selection-toolbar-minimal': 'article',
  'toolbar-full': 'wide',
  'toolbar-document': 'article',
  'toolbar-labeled': 'wide',
  'toolbar-swipe': 'phone',
};

const own: readonly StageDocumentId[] = [
  'link',
  'mention',
  'emoji',
  'color',
  'image',
  'upload',
  'empty',
];

const panelDocument = (id: string): StageDocumentId =>
  own.find((name) => id.startsWith(name)) ?? 'guide';

function useDocument(id: ControlStyleId, index: number): StageDocument {
  const { componentStyles: t } = useMessages();
  const chosen = isPanelStyle(id) ? panelDocument(id) : documents[id];
  if (chosen) return t.documents[chosen];
  const sample = t.samples[index % t.samples.length];
  // Toolbars and their menus open over the words, so a heading is in the way.
  return id.startsWith('selection-toolbar') || id.startsWith('block-menu')
    ? { body: sample.body }
    : sample;
}

function ControlStage({ id, index }: { id: ControlStyleId; index: number }) {
  return <StyleStage id={id} document={useDocument(id, index)} />;
}

function Stage({ id, index }: { id: StyleId; index: number }) {
  return isBlockStyleId(id) ? (
    <BlockStage id={id} />
  ) : (
    <ControlStage id={id} index={index} />
  );
}

function ControlText({ id, index }: { id: ControlStyleId; index: number }) {
  return <StageFrame document={useDocument(id, index)} />;
}

/** The sample's words, until its editor is near the screen. */
function WaitingStage({ id, index }: { id: StyleId; index: number }) {
  return isBlockStyleId(id) ? (
    <StageFrame />
  ) : (
    <ControlText id={id} index={index} />
  );
}

export function StyleCard({ id, index }: { id: StyleId; index: number }) {
  const { componentStyles: t } = useMessages();
  const { isMounted, keep, ref } = useNearScreen();
  return (
    <article
      ref={ref}
      className="style-card"
      data-style={id}
      onKeyDownCapture={keep}
      onPointerDownCapture={keep}
    >
      {isMounted ? (
        <Stage id={id} index={index} />
      ) : (
        <WaitingStage id={id} index={index} />
      )}
      <div className="style-foot">
        <h3>{t.names[id]}</h3>
        <StyleActions id={id} />
      </div>
      <WithoutScript
        text={t.descriptions[id]}
        code={installCommand(id, PUBLIC_SITE_ORIGIN)}
      />
    </article>
  );
}
