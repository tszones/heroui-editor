import { Button } from '@heroui/react';
import { RotateCcw, Save, Share2 } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import { THEME_MODES, type ThemeMode } from '../../lib/theme.ts';
import {
  getCustomThemeServerSnapshot,
  getCustomThemeSnapshot,
  resetCustomTheme,
  saveCustomTheme,
  subscribeCustomTheme,
} from '../../lib/theme-editor-store.ts';
import { customThemeShareUrl } from '../../lib/theme-share.ts';
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
} from '../../lib/theme-store.ts';

function SegmentedGroup<T extends string>({
  label,
  options,
  active,
  onSelect,
}: {
  label: string;
  options: readonly T[];
  active: T;
  onSelect: (option: T) => void;
}) {
  const { t } = useI18n();
  const modeLabels = t.themes.modes as Record<string, string>;
  return (
    <fieldset className="themes-toolbar-group">
      <legend className="themes-toolbar-label">{label}</legend>
      <div className="themes-segmented">
        {options.map((option) => (
          <Button
            key={option}
            size="sm"
            variant="ghost"
            className="themes-segment"
            aria-pressed={active === option}
            onPress={() => onSelect(option)}
          >
            {modeLabels[option] ?? option}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

function ToolbarActions({
  onMessage,
}: {
  onMessage: (message: string) => void;
}) {
  const { t } = useI18n();
  const share = async () => {
    try {
      const url = customThemeShareUrl(
        getCustomThemeSnapshot(),
        window.location.href
      );
      await navigator.clipboard.writeText(url);
      onMessage(t.themes.linkCopied);
    } catch {
      onMessage(t.themes.copyFailed);
    }
  };
  return (
    <div className="themes-toolbar-actions">
      <Button
        size="sm"
        variant="ghost"
        onPress={() => {
          saveCustomTheme();
          onMessage(t.themes.saved);
        }}
      >
        <Save aria-hidden="true" className="size-3.5" />
        {t.themes.save}
      </Button>
      <Button size="sm" variant="ghost" onPress={share}>
        <Share2 aria-hidden="true" className="size-3.5" />
        {t.themes.share}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="themes-reset-all"
        onPress={() => {
          resetCustomTheme();
          onMessage(t.themes.reset);
        }}
      >
        <RotateCcw aria-hidden="true" className="size-3.5" />
        {t.themes.reset}
      </Button>
    </div>
  );
}

export function ThemesToolbar({
  editingMode,
  onEditingMode,
  onPreviewMode,
  onMessage,
}: {
  editingMode: 'light' | 'dark';
  onEditingMode: (mode: 'light' | 'dark') => void;
  onPreviewMode: (mode: ThemeMode) => void;
  onMessage: (message: string) => void;
}) {
  const { t } = useI18n();
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const tokenSetLabels = t.themes.tokenSets as Record<string, string>;
  return (
    <div className="themes-toolbar">
      <SegmentedGroup
        label={t.themes.previewMode}
        options={THEME_MODES}
        active={theme.mode}
        onSelect={onPreviewMode}
      />
      <fieldset className="themes-toolbar-group">
        <legend className="themes-toolbar-label">{t.themes.tokenSet}</legend>
        <div className="themes-segmented">
          {(['light', 'dark'] as const).map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant="ghost"
              className="themes-segment"
              aria-pressed={editingMode === mode}
              onPress={() => onEditingMode(mode)}
            >
              {tokenSetLabels[mode] ?? mode}
            </Button>
          ))}
        </div>
      </fieldset>
      <ToolbarActions onMessage={onMessage} />
    </div>
  );
}
