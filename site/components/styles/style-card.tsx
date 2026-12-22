import { useCallback, useRef, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import type {
  StageDocument,
  StageDocumentId,
  StyleId,
} from '../../lib/component-styles.ts';
import { queueMount } from '../../lib/mount-queue.ts';
import { StyleActions } from './style-actions.tsx';
import { StageFrame, StyleStage } from './style-stage.tsx';

/** Mounts on the screen, and unmounts again unless somebody typed in it. */
function useOnScreen() {
  const [isMounted, setMounted] = useState(false);
  const used = useRef(false);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    let cancel = () => {};
    const observer = new IntersectionObserver(
      (entries) => {
        cancel();
        const isNear = entries.at(-1)?.isIntersecting ?? false;
        if (isNear || !used.current)
          cancel = queueMount(() => setMounted(isNear));
      },
      // The first screen holds the hero's editor only, also on tall screens.
      { rootMargin: '160px 0px -32px' }
    );
    observer.observe(element);
    return () => {
      cancel();
      observer.disconnect();
    };
  }, []);
  const keep = () => {
    used.current = true;
  };
  return { isMounted, keep, ref };
}

const documents: Partial<Record<StyleId, StageDocumentId>> = {
  'selection-toolbar-review': 'review',
  'selection-toolbar-side-rail': 'article',
  'selection-toolbar-bottom-bar': 'phone',
  'selection-toolbar-minimal': 'article',
  'toolbar-full': 'wide',
  'toolbar-document': 'article',
  'toolbar-labeled': 'wide',
  'toolbar-swipe': 'phone',
};

function useDocument(id: StyleId, index: number): StageDocument {
  const { componentStyles: t } = useMessages();
  const own = documents[id];
  if (own) return t.documents[own];
  const sample = t.samples[index % t.samples.length];
  // These open above the words, so nothing else is written there.
  return id.startsWith('selection-toolbar') ? { body: sample.body } : sample;
}

export function StyleCard({ id, index }: { id: StyleId; index: number }) {
  const { componentStyles: t } = useMessages();
  const { isMounted, keep, ref } = useOnScreen();
  const document = useDocument(id, index);
  return (
    <article
      ref={ref}
      className="style-card"
      data-style={id}
      onKeyDownCapture={keep}
      onPointerDownCapture={keep}
    >
      {isMounted ? <StyleStage id={id} document={document} /> : <StageFrame />}
      <div className="style-foot">
        <h3>{t.names[id]}</h3>
        <StyleActions id={id} />
      </div>
    </article>
  );
}
