import { Button } from '@heroui/react';
import { RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import {
  type BooleanConfigKey,
  controlGroups,
  extendedNodeKeys,
  type PlaygroundConfig,
} from '../../lib/playground-config.ts';
import {
  ImageUploadTargetSelect,
  LocaleSelect,
  MaxLengthField,
  PlaceholderField,
  SettingSwitch,
} from './config-fields.tsx';
import {
  EditorVariantFields,
  ToolbarLayoutFields,
} from './toolbar-selects.tsx';

const readOnlyDisabled = new Set<BooleanConfigKey>([
  'toolbar',
  'slashMenu',
  'selectionToolbar',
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
  'uploadFile',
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

function ControlGroup({
  groupId,
  keys,
  config,
  onChange,
  extra,
}: {
  groupId: string;
  keys: readonly BooleanConfigKey[];
  config: PlaygroundConfig;
  onChange: (key: BooleanConfigKey, value: boolean) => void;
  extra?: ReactNode;
}) {
  const { t } = useI18n();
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
            selected={config[key]}
            disabled={disabledFor(key, config)}
            onChange={(value) => onChange(key, value)}
          />
        ))}
        {extra}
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
          extra={
            group.id === 'editing' ? (
              <ToolbarLayoutFields config={config} onChange={onChange} />
            ) : group.id === 'appearance' ? (
              <EditorVariantFields config={config} onChange={onChange} />
            ) : null
          }
        />
      ))}
      {config.uploadImage && !config.readOnly ? (
        <div className="playground-group">
          <div className="playground-group-body">
            <ImageUploadTargetSelect
              value={config.imageUploadTarget}
              onChange={(imageUploadTarget) =>
                onChange({ ...config, imageUploadTarget })
              }
            />
          </div>
        </div>
      ) : null}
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
    </div>
  );
}
