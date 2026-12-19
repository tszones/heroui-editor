import { Button } from '@heroui/react';
import type { ReactNode } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import {
  FONT_CHOICES,
  fontEdit,
  RADIUS_CHOICES,
  radiusEdit,
  type ThemeTokenMode,
} from '../../lib/theme-editor.ts';
import { setCustomThemeTokens } from '../../lib/theme-editor-store.ts';

function ChoiceRow({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <fieldset className="themes-toolbar-group">
      <legend className="themes-toolbar-label">{label}</legend>
      <div
        className={
          className ? `themes-segmented ${className}` : 'themes-segmented'
        }
      >
        {children}
      </div>
    </fieldset>
  );
}

export function FontChoices({
  mode,
  value,
}: {
  mode: ThemeTokenMode;
  value: string;
}) {
  const { t } = useI18n();
  return (
    <ChoiceRow label={t.themes.font}>
      {FONT_CHOICES.map((choice) => (
        <Button
          key={choice.id}
          size="sm"
          variant="ghost"
          className="themes-segment"
          aria-pressed={value === choice.value}
          onPress={() => setCustomThemeTokens(mode, fontEdit(choice.value))}
        >
          {t.themes.fonts[choice.id]}
        </Button>
      ))}
    </ChoiceRow>
  );
}

export function RadiusChoices({
  mode,
  value,
}: {
  mode: ThemeTokenMode;
  value: string;
}) {
  const { t } = useI18n();
  return (
    <ChoiceRow
      className="themes-radius-row"
      label={t.themes.tokenLabels['--radius']}
    >
      {RADIUS_CHOICES.map((choice) => (
        <Button
          key={choice}
          size="sm"
          variant="ghost"
          className="themes-segment"
          aria-pressed={value === choice}
          onPress={() => setCustomThemeTokens(mode, radiusEdit(choice))}
        >
          {choice}
        </Button>
      ))}
    </ChoiceRow>
  );
}
