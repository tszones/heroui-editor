import { lazy, type ReactNode, Suspense } from 'react';
import { useI18n } from '../../i18n/provider.tsx';

const ThemeEditorPreview = lazy(() =>
  import('./theme-editor-preview.tsx').then((module) => ({
    default: module.ThemeEditorPreview,
  }))
);

export function ThemePreview({ actions }: { actions?: ReactNode }) {
  const { t } = useI18n();
  return (
    <section className="themes-preview" aria-label={t.themes.previewLabel}>
      <div className="themes-stage-head">
        <h1 className="themes-stage-title">{t.themes.title}</h1>
        <div className="themes-header-actions">{actions}</div>
      </div>
      <div className="themes-canvas">
        <div className="themes-editor-stage">
          <Suspense fallback={<div className="themes-editor-fallback" />}>
            <ThemeEditorPreview />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
