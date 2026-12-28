import { Button, Disclosure } from '@heroui/react';
import { RotateCcw } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import {
  type BooleanConfigKey,
  controlGroups,
  extendedNodeKeys,
  type PlaygroundConfig,
} from '../../lib/playground-config.ts';
import {
  BlocksField,
  EditorSize,
  KindField,
  ThemeField,
} from './builder-fields.tsx';
import {
  ImageUploadTargetSelect,
  LocaleSelect,
  MaxLengthField,
  PlaceholderField,
  SettingSwitch,
} from './config-fields.tsx';
import { useLibrary } from '../../ui/library.ts';
import { CopyCode } from './export-panel.tsx';
import {
  BlockLookFields,
  ControlStyleFields,
  ToolbarPositionField,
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

function SettingSwitches({
  keys,
  config,
  onChange,
}: {
  keys: readonly BooleanConfigKey[];
  config: PlaygroundConfig;
  onChange: (next: PlaygroundConfig) => void;
}) {
  const { t } = useI18n();
  return keys.map((key) => (
    <SettingSwitch
      key={key}
      label={t.playground.controls[key]}
      selected={config[key]}
      disabled={disabledFor(key, config)}
      onChange={(value) => onChange({ ...config, [key]: value })}
    />
  ));
}

function SettingGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Disclosure className="playground-group" isExpanded={open} onExpandedChange={setOpen}>
      <Disclosure.Heading>
        <Disclosure.Trigger className="playground-group-title">
          {title}
          <Disclosure.Indicator className="size-4 text-muted" />
        </Disclosure.Trigger>
      </Disclosure.Heading>
      <Disclosure.Content>
        <div className="playground-group-body">{children}</div>
      </Disclosure.Content>
    </Disclosure>
  );
}

type SettingsProps = {
  config: PlaygroundConfig;
  onChange: (next: PlaygroundConfig) => void;
};

function FullEditorSettings({ config, onChange }: SettingsProps) {
  const { groups } = useI18n().t.playground;
  const extras = {
    editing: <ToolbarPositionField config={config} onChange={onChange} />,
    appearance: <BlockLookFields config={config} onChange={onChange} />,
    writing: null,
    blocks:
      config.uploadImage && !config.readOnly ? (
        <ImageUploadTargetSelect
          value={config.imageUploadTarget}
          onChange={(imageUploadTarget) =>
            onChange({ ...config, imageUploadTarget })
          }
        />
      ) : null,
  };
  return controlGroups.map(({ id, keys }) => (
    <SettingGroup key={id} title={groups[id]}>
      <SettingSwitches keys={keys} config={config} onChange={onChange} />
      {extras[id]}
    </SettingGroup>
  ));
}

export function PlaygroundConfigPanel({
  config,
  onChange,
  onReset,
}: SettingsProps & { onReset: () => void }) {
  const { t } = useI18n();
  const isFull = config.kind === 'full';
  return (
    <div className="playground-panel-body">
      <div className="playground-panel-title">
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
      <KindField config={config} onChange={onChange} />
      {isFull ? (
        <ControlStyleFields config={config} onChange={onChange} />
      ) : (
        <>
          <BlocksField config={config} onChange={onChange} />
          <SettingSwitches
            keys={['toolbar']}
            config={config}
            onChange={onChange}
          />
        </>
      )}
      <ThemeField config={config} />
      {useLibrary() === 'hero' && <><EditorSize config={config} /><CopyCode config={config} /></>}
      {config.readOnly && isFull ? (
        <p className="playground-panel-note">
          {t.playground.disabledByReadOnly}
        </p>
      ) : null}
      <div>
        {isFull ? (
          <FullEditorSettings config={config} onChange={onChange} />
        ) : null}
        <SettingGroup title={t.playground.groups.text}>
          <LocaleSelect
            value={config.locale}
            onChange={(locale) => onChange({ ...config, locale })}
          />
          <PlaceholderField
            config={config}
            onChange={(placeholder) => onChange({ ...config, placeholder })}
          />
          {isFull ? (
            <MaxLengthField
              value={config.maxLength}
              onChange={(maxLength) => onChange({ ...config, maxLength })}
            />
          ) : (
            <SettingSwitches
              keys={['readOnly']}
              config={config}
              onChange={onChange}
            />
          )}
        </SettingGroup>
      </div>
    </div>
  );
}
