import { Button } from '@heroui/react';
import { RotateCcw } from 'lucide-react';
import { useI18n } from '../../i18n/provider.tsx';
import {
  type BooleanConfigKey,
  controlGroups,
  extendedNodeKeys,
  type PlaygroundConfig,
} from '../../lib/playground-config.ts';
import { InlineText } from '../inline-text.tsx';
import {
  LocaleSelect,
  MaxLengthField,
  PlaceholderField,
  SettingSwitch,
} from './config-fields.tsx';

const readOnlyDisabled = new Set<BooleanConfigKey>([
  'toolbar',
  'slashMenu',
  'floatingToolbar',
  'blockHandle',
  'tableHoverActions',
  'contextMenu',
  'emoji',
  'mentions',
  'completions',
  'dictation',
  'extendedNodes',
  'embeds',
  'equations',
  'uploadImage',
  'comments',
  'suggestionsPanel',
]);

function disabledFor(key: BooleanConfigKey, config: PlaygroundConfig) {
  if (key === 'readOnly') return false;
  if (config.readOnly) return readOnlyDisabled.has(key);
  if (!config.extendedNodes) {
    return extendedNodeKeys.includes(key as (typeof extendedNodeKeys)[number]);
  }
  return false;
}

function hintFor(
  key: BooleanConfigKey,
  hints: Record<string, string | undefined>
) {
  return hints[key];
}

function ControlGroup({
  groupId,
  keys,
  config,
  onChange,
}: {
  groupId: string;
  keys: readonly BooleanConfigKey[];
  config: PlaygroundConfig;
  onChange: (key: BooleanConfigKey, value: boolean) => void;
}) {
  const { t } = useI18n();
  const hints = t.playground.hints as Record<string, string | undefined>;
  return (
    <section
      className="playground-group"
      aria-labelledby={`pg-group-${groupId}`}
    >
      <h3 id={`pg-group-${groupId}`} className="playground-group-title">
        {t.playground.groups[groupId as keyof typeof t.playground.groups]}
      </h3>
      <div className="playground-group-body">
        {keys.map((key) => (
          <SettingSwitch
            key={key}
            label={t.playground.controls[key]}
            hint={hintFor(key, hints)}
            selected={config[key]}
            disabled={disabledFor(key, config)}
            onChange={(value) => onChange(key, value)}
          />
        ))}
      </div>
    </section>
  );
}

export function PlaygroundConfigPanel({
  config,
  onChange,
  onReset,
}: {
  config: PlaygroundConfig;
  onChange: (next: PlaygroundConfig) => void;
  onReset: () => void;
}) {
  const { t } = useI18n();
  const update = (key: BooleanConfigKey, value: boolean) =>
    onChange({ ...config, [key]: value });
  return (
    <div className="playground-panel-body">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{t.playground.settings}</h2>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-6 min-w-0 gap-1 rounded-md px-1.5 text-xs font-normal text-muted hover:text-foreground data-[hovered=true]:text-foreground"
          onPress={onReset}
        >
          <RotateCcw aria-hidden="true" className="size-3.5" />
          {t.playground.resetConfig}
        </Button>
      </div>
      {config.readOnly ? (
        <p className="playground-panel-note">
          {t.playground.disabledByReadOnly}
        </p>
      ) : null}
      {controlGroups.map((group) => (
        <ControlGroup
          key={group.id}
          groupId={group.id}
          keys={group.keys}
          config={config}
          onChange={update}
        />
      ))}
      <div className="playground-group">
        <div className="playground-group-body">
          <LocaleSelect
            value={config.locale}
            onChange={(locale) => onChange({ ...config, locale })}
          />
          <MaxLengthField
            value={config.maxLength}
            onChange={(maxLength) => onChange({ ...config, maxLength })}
          />
          <PlaceholderField
            config={config}
            onChange={(placeholder) => onChange({ ...config, placeholder })}
          />
        </div>
      </div>
      <section className="playground-group" aria-labelledby="pg-source-title">
        <h3 id="pg-source-title" className="playground-group-title">
          {t.playground.sourceTitle}
        </h3>
        <p className="playground-panel-note">
          <InlineText text={t.playground.sourceBody} />
        </p>
      </section>
    </div>
  );
}
