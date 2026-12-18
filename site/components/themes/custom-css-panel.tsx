import { Label, TextArea, TextField } from '@heroui/react';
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
    <TextField
      className="themes-css-card themes-css-custom"
      value={custom.customCss}
      onChange={setCustomThemeCss}
    >
      <Label htmlFor={customId} className="themes-css-label">
        {t.themes.customCssLabel}
      </Label>
      <TextArea
        id={customId}
        className="themes-textarea themes-custom-textarea"
        placeholder={t.themes.customCssPlaceholder}
        spellCheck={false}
        aria-label={t.themes.customCssLabel}
      />
    </TextField>
  );
}
