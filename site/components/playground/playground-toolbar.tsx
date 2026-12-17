import { Button } from '@heroui/react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useI18n } from '../../i18n/provider.tsx';
import {
  configEquals,
  normalizeConfig,
  type PlaygroundConfig,
  playgroundPresets,
} from '../../lib/playground-config.ts';

function PresetButtons({
  config,
  onSelect,
}: {
  config: PlaygroundConfig;
  onSelect: (next: PlaygroundConfig) => void;
}) {
  const { t } = useI18n();
  return (
    <fieldset className="playground-presets" aria-label={t.playground.presets}>
      {playgroundPresets.map((preset) => {
        const active = configEquals(config, preset.config);
        return (
          <Button
            key={preset.id}
            size="sm"
            variant={active ? 'secondary' : 'ghost'}
            aria-pressed={active}
            onPress={() => onSelect(normalizeConfig(preset.config))}
          >
            {t.playground.presetNames[preset.id]}
          </Button>
        );
      })}
    </fieldset>
  );
}

function PlaygroundActions({
  panelOpen,
  onTogglePanel,
  onOpenDrawer,
  onResetDocument,
}: {
  panelOpen: boolean;
  onTogglePanel: () => void;
  onOpenDrawer: () => void;
  onResetDocument: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="playground-actions">
      <Button size="sm" variant="ghost" onPress={onResetDocument}>
        <RotateCcw aria-hidden="true" className="size-3.5" />
        {t.playground.resetDocument}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        className="playground-desktop-only"
        aria-expanded={panelOpen}
        aria-controls="playground-panel"
        onPress={onTogglePanel}
      >
        <SlidersHorizontal aria-hidden="true" className="size-3.5" />
        {panelOpen ? t.playground.closeSettings : t.playground.openSettings}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        className="playground-mobile-only"
        onPress={onOpenDrawer}
      >
        <SlidersHorizontal aria-hidden="true" className="size-3.5" />
        {t.playground.openSettings}
      </Button>
    </div>
  );
}

export function PlaygroundToolbar({
  config,
  panelOpen,
  onSelect,
  onTogglePanel,
  onOpenDrawer,
  onResetDocument,
}: {
  config: PlaygroundConfig;
  panelOpen: boolean;
  onSelect: (next: PlaygroundConfig) => void;
  onTogglePanel: () => void;
  onOpenDrawer: () => void;
  onResetDocument: () => void;
}) {
  return (
    <div className="playground-toolbar">
      <PresetButtons config={config} onSelect={onSelect} />
      <PlaygroundActions
        panelOpen={panelOpen}
        onTogglePanel={onTogglePanel}
        onOpenDrawer={onOpenDrawer}
        onResetDocument={onResetDocument}
      />
    </div>
  );
}
