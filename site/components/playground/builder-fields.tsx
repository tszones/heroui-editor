import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { useSyncExternalStore } from 'react';
import type { Locale } from '../../i18n/config.ts';
import { useI18n } from '../../i18n/provider.tsx';
import { builderBlockIds } from '../../lib/builder-blocks.ts';
import { editorSize } from '../../lib/builder-size.ts';
import {
  editorKinds,
  type PlaygroundConfig,
  withKind,
} from '../../lib/playground-config.ts';
import { presetLabel } from '../../lib/theme.ts';
import { DESIGN_PRESETS } from '../../lib/theme-presets.ts';
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  selectPreset,
  subscribeTheme,
} from '../../lib/theme-store.ts';
import { ChoiceSelect } from './toolbar-selects.tsx';
import { syncConfigUrl } from './use-playground-state.ts';

export const useTheme = () =>
  useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

type FieldProps = {
  config: PlaygroundConfig;
  onChange: (next: PlaygroundConfig) => void;
};

/** With the language of the page, which the preview has as well. */
export const spoken = (
  config: PlaygroundConfig,
  locale: Locale
): PlaygroundConfig =>
  config.locale === 'inherit' ? { ...config, locale } : config;

export function KindField({ config, onChange }: FieldProps) {
  const { t } = useI18n();
  return (
    <div className="playground-field">
      <span className="playground-field-label">{t.playground.kind}</span>
      <ToggleButtonGroup
        fullWidth
        disallowEmptySelection
        className="playground-kind"
        size="sm"
        aria-label={t.playground.kind}
        selectionMode="single"
        selectedKeys={[config.kind]}
        onSelectionChange={(keys) => {
          const kind = editorKinds.find((id) => keys.has(id));
          if (kind) onChange(withKind(config, kind));
        }}
      >
        {editorKinds.map((id, index) => (
          <ToggleButton key={id} id={id}>
            {index > 0 ? <ToggleButtonGroup.Separator /> : null}
            {t.playground.kinds[id]}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}

export function BlocksField({ config, onChange }: FieldProps) {
  const { t } = useI18n();
  return (
    <div className="playground-field">
      <span className="playground-field-label">{t.playground.blocks}</span>
      <ToggleButtonGroup
        isDetached
        size="sm"
        className="flex-wrap justify-start"
        aria-label={t.playground.blocks}
        selectionMode="multiple"
        selectedKeys={config.blocks}
        onSelectionChange={(keys) =>
          onChange({
            ...config,
            blocks: builderBlockIds.filter((id) => keys.has(id)),
          })
        }
      >
        {builderBlockIds.map((id) => (
          <ToggleButton key={id} id={id}>
            {t.playground.blockNames[id]}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}

export function EditorSize({ config }: { config: PlaygroundConfig }) {
  const { locale, t } = useI18n();
  const size = Math.round(editorSize(spoken(config, locale)));
  return (
    <p className="playground-size">
      <strong>{t.playground.size.replace('{size}', String(size))}</strong>{' '}
      {t.playground.sizeScope}
    </p>
  );
}

export function ThemeField({ config }: { config: PlaygroundConfig }) {
  const { t } = useI18n();
  const { preset } = useTheme();
  const options = DESIGN_PRESETS.some((id) => id === preset)
    ? DESIGN_PRESETS
    : [preset, ...DESIGN_PRESETS];
  return (
    <ChoiceSelect<string>
      label={t.playground.theme}
      value={preset}
      options={options}
      labels={{ [preset]: presetLabel(preset), ...t.theme.presets }}
      onChange={(next) => {
        selectPreset(next);
        syncConfigUrl(config);
      }}
    />
  );
}
