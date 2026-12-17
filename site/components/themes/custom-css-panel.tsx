import { useId, useSyncExternalStore } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import {
  getCustomThemeServerSnapshot,
  getCustomThemeSnapshot,
  setCustomThemeCss,
  subscribeCustomTheme,
} from '../../lib/theme-editor-store.ts';

export function CustomCssPanel() {
  const { t } = useI18n();
  const customId = useId();
  const custom = useSyncExternalStore(
    subscribeCustomTheme,
    getCustomThemeSnapshot,
    getCustomThemeServerSnapshot
  );
  return (
    <div className="themes-css-card themes-css-custom">
      <label htmlFor={customId} className="themes-css-label">
        {t.themes.customCssLabel}
      </label>
      <textarea
        id={customId}
        className="themes-textarea themes-custom-textarea"
        value={custom.customCss}
        placeholder={t.themes.customCssPlaceholder}
        spellCheck={false}
        aria-label={t.themes.customCssLabel}
        onChange={(event) => setCustomThemeCss(event.target.value)}
      />
    </div>
  );
}
