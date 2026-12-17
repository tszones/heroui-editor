import { useState, useSyncExternalStore } from 'react';
import { CssTools } from '../components/themes/css-tools.tsx';
import { ThemesToolbar } from '../components/themes/themes-toolbar.tsx';
import { TokenGroups } from '../components/themes/token-groups.tsx';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import type { ThemeTokenMode } from '../lib/theme-editor.ts';
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
  updateTheme,
} from '../lib/theme-store.ts';
import '../components/themes/themes-controls.css';
import './themes.css';

export function ThemesPage() {
  const { t } = useI18n();
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const [manualEditingMode, setManualEditingMode] =
    useState<ThemeTokenMode | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const resolvedMode: ThemeTokenMode =
    theme.resolved === 'dark' ? 'dark' : 'light';
  const editingMode = manualEditingMode ?? resolvedMode;

  return (
    <div className="themes-page site-container">
      <Seo title={t.themes.metaTitle} description={t.themes.metaDescription} />
      <header className="themes-header">
        <h1>{t.themes.title}</h1>
        <ThemesToolbar
          editingMode={editingMode}
          onEditingMode={setManualEditingMode}
          onPreviewMode={(mode) => {
            setManualEditingMode(null);
            updateTheme({ mode });
          }}
          onMessage={setMessage}
        />
        <p className="themes-status" aria-live="polite">
          <span>{t.themes.live}</span>
          {message ? <span className="themes-message">{message}</span> : null}
        </p>
      </header>
      <TokenGroups mode={editingMode} />
      <CssTools />
    </div>
  );
}
