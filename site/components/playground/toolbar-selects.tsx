import { Button, Dropdown, Label } from '@heroui/react';
import { Check, ChevronDown } from 'lucide-react';
import { useI18n } from '../../i18n/provider.tsx';
import {
  headingEditorVariants,
  headingLevelRanges,
  type PlaygroundConfig,
  type PlaygroundHeadingVariant,
  type PlaygroundSelectionToolbarVariant,
  type PlaygroundSlashMenuVariant,
  type PlaygroundTableVariant,
  selectionToolbarEditorVariants,
  slashMenuEditorVariants,
  tableEditorVariants,
  toolbarPositions,
  toolbarVariants,
} from '../../lib/playground-config.ts';

function ChoiceSelect<T extends string>({
  label,
  value,
  options,
  labels,
  disabled,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  labels: Record<T, string>;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <div className="playground-field">
      <span className="playground-field-label">{label}</span>
      <Dropdown>
        <Button
          size="sm"
          variant="secondary"
          fullWidth
          isDisabled={disabled}
          className="justify-between"
          aria-label={`${label}: ${labels[value]}`}
        >
          <span>{labels[value]}</span>
          <ChevronDown aria-hidden="true" className="size-3.5" />
        </Button>
        <Dropdown.Popover
          placement="bottom start"
          className="playground-dropdown"
        >
          <Dropdown.Menu
            selectionMode="single"
            selectedKeys={[value]}
            disallowEmptySelection
            aria-label={label}
            onAction={(key) => onChange(String(key) as T)}
          >
            {options.map((option) => (
              <Dropdown.Item
                key={option}
                id={option}
                textValue={labels[option]}
              >
                <Check
                  aria-hidden="true"
                  className="size-3.5"
                  style={{
                    visibility: option === value ? 'visible' : 'hidden',
                  }}
                />
                <Label>{labels[option]}</Label>
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
    </div>
  );
}

export function ToolbarLayoutFields({
  config,
  onChange,
}: {
  config: PlaygroundConfig;
  onChange: (next: PlaygroundConfig) => void;
}) {
  const { t } = useI18n();
  const disabled = !config.toolbar || config.readOnly;
  return (
    <>
      <ChoiceSelect
        label={t.playground.toolbarVariant}
        value={config.toolbarVariant}
        options={toolbarVariants}
        labels={t.playground.toolbarVariantOptions}
        disabled={disabled}
        onChange={(toolbarVariant) => onChange({ ...config, toolbarVariant })}
      />
      <ChoiceSelect
        label={t.playground.toolbarPosition}
        value={config.toolbarPosition}
        options={toolbarPositions}
        labels={t.playground.toolbarPositionOptions}
        disabled={disabled}
        onChange={(toolbarPosition) => onChange({ ...config, toolbarPosition })}
      />
    </>
  );
}

export function EditorVariantFields({
  config,
  onChange,
}: {
  config: PlaygroundConfig;
  onChange: (next: PlaygroundConfig) => void;
}) {
  const { t } = useI18n();
  const readOnly = config.readOnly;
  return (
    <>
      <ChoiceSelect
        label={t.playground.tableVariant}
        value={config.tableVariant}
        options={tableEditorVariants}
        labels={t.playground.tableVariantOptions}
        onChange={(tableVariant: PlaygroundTableVariant) =>
          onChange({ ...config, tableVariant })
        }
      />
      <ChoiceSelect
        label={t.playground.selectionToolbarVariant}
        value={config.selectionToolbarVariant}
        options={selectionToolbarEditorVariants}
        labels={t.playground.selectionToolbarVariantOptions}
        disabled={readOnly || !config.selectionToolbar}
        onChange={(
          selectionToolbarVariant: PlaygroundSelectionToolbarVariant
        ) => onChange({ ...config, selectionToolbarVariant })}
      />
      <ChoiceSelect
        label={t.playground.headingVariant}
        value={config.headingVariant}
        options={headingEditorVariants}
        labels={t.playground.headingVariantOptions}
        onChange={(headingVariant: PlaygroundHeadingVariant) =>
          onChange({ ...config, headingVariant })
        }
      />
      <ChoiceSelect
        label={t.playground.headingLevels}
        value={config.headingLevels}
        options={headingLevelRanges}
        labels={t.playground.headingLevelsOptions}
        disabled={readOnly}
        onChange={(headingLevels) => onChange({ ...config, headingLevels })}
      />
      <ChoiceSelect
        label={t.playground.slashMenuVariant}
        value={config.slashMenuVariant}
        options={slashMenuEditorVariants}
        labels={t.playground.slashMenuVariantOptions}
        disabled={readOnly || !config.slashMenu}
        onChange={(slashMenuVariant: PlaygroundSlashMenuVariant) =>
          onChange({ ...config, slashMenuVariant })
        }
      />
    </>
  );
}
