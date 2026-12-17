import { useI18n } from '../../i18n/provider.tsx';
import { CustomCssPanel } from './custom-css-panel.tsx';
import { ExportPanel } from './export-panel.tsx';
import { ImportPanel } from './import-panel.tsx';

export function CssTools() {
  const { t } = useI18n();
  return (
    <section className="themes-css" aria-labelledby="themes-css-title">
      <h2 id="themes-css-title" className="themes-section-title">
        {t.themes.cssTitle}
      </h2>
      <div className="themes-css-grid">
        <ImportPanel />
        <ExportPanel />
        <CustomCssPanel />
      </div>
    </section>
  );
}
