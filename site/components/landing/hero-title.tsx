import { type ComponentType, useCallback, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';

export interface HeroTitleEditorProps {
  /** The visitor clicked before the editor had loaded. */
  autoFocus: boolean;
}

/** Static headline first; the same words become a live editor when asked. */
export function HeroTitle() {
  const t = useMessages();
  const [loaded, setLoaded] = useState<{
    Editor: ComponentType<HeroTitleEditorProps>;
    autoFocus: boolean;
  } | null>(null);
  const editing = loaded !== null;
  const ref = useCallback(
    (element: HTMLElement | null) => {
      if (!element || editing) return;
      let active = true;
      let asked = false;
      const load = () => {
        if (asked) return;
        asked = true;
        void import('./hero-title-editor.tsx').then(
          ({ HeroTitleEditor }) => {
            if (active) setLoaded({ Editor: HeroTitleEditor, autoFocus: true });
          },
          // The headline is still a headline if the chunk cannot be fetched.
          () => undefined
        );
      };
      const onPointerDown = () => load();
      const onFocusIn = () => load();
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        load();
      };
      element.addEventListener('pointerdown', onPointerDown);
      element.addEventListener('focusin', onFocusIn);
      element.addEventListener('keydown', onKeyDown);
      return () => {
        active = false;
        element.removeEventListener('pointerdown', onPointerDown);
        element.removeEventListener('focusin', onFocusIn);
        element.removeEventListener('keydown', onKeyDown);
      };
    },
    [editing]
  );

  if (loaded) return <loaded.Editor autoFocus={loaded.autoFocus} />;
  return (
    <div className="hero-title" ref={ref} tabIndex={0}>
      <h1 className="hero-title-line">
        <span>{t.hero.titleLine1}</span>
        <br />
        <span className="hero-title-second">{t.hero.titleLine2}</span>
      </h1>
    </div>
  );
}
