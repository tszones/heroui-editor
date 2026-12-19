import { Button, Disclosure } from '@heroui/react';
import { Shuffle } from 'lucide-react';
import { useI18n } from '../../i18n/provider.tsx';
import type { ThemeMode } from '../../lib/theme.ts';
import type { ThemeTokenMode } from '../../lib/theme-editor.ts';
import { applyRandomCustomTheme } from '../../lib/theme-editor-store.ts';
import { CssTools } from './css-tools.tsx';
import { ThemeCoreControls } from './theme-core-controls.tsx';
import { ThemeExamples } from './theme-examples.tsx';
import { ThemesToolbar } from './themes-toolbar.tsx';
import { TokenGroups } from './token-groups.tsx';

function StudioDisclosures({ editingMode }: { editingMode: ThemeTokenMode }) {
  const { t } = useI18n();
  return (
    <div className="themes-dock-foot">
      <Disclosure className="themes-disclosure" defaultExpanded={false}>
        <Disclosure.Heading>
          <Disclosure.Trigger
            className="themes-disclosure-trigger"
            data-themes-disclosure="tokens"
          >
            {t.themes.allTokens}
            <Disclosure.Indicator />
          </Disclosure.Trigger>
        </Disclosure.Heading>
        <Disclosure.Content>
          <Disclosure.Body className="themes-disclosure-body">
            <TokenGroups mode={editingMode} />
          </Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>
      <Disclosure className="themes-disclosure" defaultExpanded={false}>
        <Disclosure.Heading>
          <Disclosure.Trigger
            className="themes-disclosure-trigger"
            data-themes-disclosure="css"
          >
            {t.themes.cssTitle}
            <Disclosure.Indicator />
          </Disclosure.Trigger>
        </Disclosure.Heading>
        <Disclosure.Content>
          <Disclosure.Body className="themes-disclosure-body">
            <CssTools />
          </Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>
    </div>
  );
}

export function ThemeStudioPanel({
  editingMode,
  onEditingMode,
  onPreviewMode,
  onMessage,
  message,
}: {
  editingMode: ThemeTokenMode;
  onEditingMode: (mode: ThemeTokenMode) => void;
  onPreviewMode: (mode: ThemeMode) => void;
  onMessage: (message: string) => void;
  message: string | null;
}) {
  const { t } = useI18n();
  return (
    <div className="themes-studio">
      <h2 className="themes-studio-title">{t.themes.settings}</h2>
      <ThemeCoreControls mode={editingMode} />
      <div className="themes-dock-row">
        <ThemeExamples />
        <Button
          size="sm"
          variant="ghost"
          className="themes-random"
          onPress={() => {
            applyRandomCustomTheme();
            onMessage(t.themes.randomized);
          }}
        >
          <Shuffle aria-hidden="true" className="size-3.5" />
          {t.themes.randomize}
        </Button>
        <ThemesToolbar
          editingMode={editingMode}
          onEditingMode={onEditingMode}
          onPreviewMode={onPreviewMode}
          onMessage={onMessage}
        />
      </div>
      {message ? (
        <p className="themes-status" aria-live="polite">
          <span className="themes-message">{message}</span>
        </p>
      ) : null}
      <StudioDisclosures editingMode={editingMode} />
    </div>
  );
}
