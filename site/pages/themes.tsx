import { useState, useSyncExternalStore } from 'react';
import { ThemePreview } from '../components/themes/theme-preview.tsx';
import {
  SettingsButton,
  ThemeSettingsDrawer,
} from '../components/themes/theme-settings-chrome.tsx';
import { ThemeStudioPanel } from '../components/themes/theme-studio-panel.tsx';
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
import './themes-examples.css';
import './themes-preview.css';
import './themes-studio.css';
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
  const [panelOpen, setPanelOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const resolvedMode: ThemeTokenMode =
    theme.resolved === 'dark' ? 'dark' : 'light';
  const editingMode = manualEditingMode ?? resolvedMode;
  const panelProps = {
    editingMode,
    onEditingMode: setManualEditingMode,
    onPreviewMode: (mode: typeof theme.mode) => {
      setManualEditingMode(null);
      updateTheme({ mode });
    },
    onMessage: setMessage,
    message,
  };

  return (
    <div className="themes-page site-container">
      <Seo title={t.themes.metaTitle} description={t.themes.metaDescription} />
      <header className="themes-header">
        <div className="themes-header-row">
          <h1>{t.themes.title}</h1>
          <div className="themes-header-actions">
            <SettingsButton
              className="themes-desktop-only"
              controls="themes-panel"
              expanded={panelOpen}
              label={panelOpen ? t.themes.closeSettings : t.themes.openSettings}
              onPress={() => setPanelOpen((open) => !open)}
            />
            <SettingsButton
              className="themes-mobile-only"
              label={t.themes.openSettings}
              onPress={() => setDrawerOpen(true)}
            />
          </div>
        </div>
      </header>
      <div
        className="themes-workspace"
        data-panel-open={panelOpen || undefined}
      >
        <div className="themes-main">
          <ThemePreview />
        </div>
        <aside
          id="themes-panel"
          className="themes-panel"
          aria-label={t.themes.settings}
          hidden={!panelOpen}
        >
          <ThemeStudioPanel {...panelProps} />
        </aside>
      </div>
      <ThemeSettingsDrawer
        label={t.themes.settings}
        closeLabel={t.themes.closeSettings}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      >
        <ThemeStudioPanel {...panelProps} />
      </ThemeSettingsDrawer>
    </div>
  );
}
