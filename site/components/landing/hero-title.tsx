import { type ComponentType, useCallback, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';

export interface HeroTitleEditorProps {
  /** The visitor clicked before the editor had loaded. */
  autoFocus: boolean;
}

function whenIdle(run: () => void): () => void {
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(run, { timeout: 900 });
    return () => window.cancelIdleCallback(id);
  }
  const id = globalThis.setTimeout(run, 200);
  return () => globalThis.clearTimeout(id);
}

/** Static headline first; the same words become a live editor once it is idle. */
export function HeroTitle() {
  const t = useMessages();
  const [loaded, setLoaded] = useState<{
    Editor: ComponentType<HeroTitleEditorProps>;
    autoFocus: boolean;
  } | null>(null);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    let active = true;
    let clicked = false;
    const load = () =>
      void import('./hero-title-editor.tsx').then(
        ({ HeroTitleEditor }) => {
          if (active)
            setLoaded({ Editor: HeroTitleEditor, autoFocus: clicked });
        },
        // The headline is still a headline if the chunk cannot be fetched.
        () => undefined
      );
    const cancelIdle = whenIdle(load);
    const onPointerDown = () => {
      clicked = true;
      load();
    };
    element.addEventListener('pointerdown', onPointerDown, { once: true });
    return () => {
      active = false;
      cancelIdle();
      element.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  if (loaded) return <loaded.Editor autoFocus={loaded.autoFocus} />;
  return (
    <div className="hero-title" ref={ref}>
      <h1 className="hero-title-line">
        <span>{t.hero.titleLine1}</span>
        <br />
        <span className="hero-title-second">{t.hero.titleLine2}</span>
      </h1>
    </div>
  );
}
