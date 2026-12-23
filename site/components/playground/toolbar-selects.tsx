import { Button, Dropdown, Header, Label } from '@heroui/react';
import { Check, ChevronDown } from 'lucide-react';
import { useI18n } from '../../i18n/provider.tsx';
import {
  type BuilderGroupId,
  blockGroupIds,
  chosenStyle,
  controlGroupIds,
  stylesOf,
  withStyle,
} from '../../lib/builder-styles.ts';
import {
  headingEditorVariants,
  headingLevelRanges,
  type PlaygroundConfig,
  selectionToolbarEditorVariants,
  slashMenuEditorVariants,
  tableEditorVariants,
  toolbarPositions,
  toolbarVariants,
} from '../../lib/playground-config.ts';
import { loadStyles } from './builder-style-modules.ts';

export function ChoiceSelect<T extends string>({
  label,
  value,
  options,
  copied = [],
  labels,
  disabled,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  /** Styles of the Components page, under a heading of their own. */
  copied?: readonly T[];
  labels: Record<T, string>;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  const { t } = useI18n();
  const item = (option: T) => (
    <Dropdown.Item key={option} id={option} textValue={labels[option]}>
      <Check
        aria-hidden="true"
        className={`size-3.5 ${option === value ? '' : 'invisible'}`}
      />
      <Label>{labels[option]}</Label>
    </Dropdown.Item>
  );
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
            <Dropdown.Section aria-label={t.playground.builtIn}>
              {copied.length > 0 ? (
                <Header>{t.playground.builtIn}</Header>
              ) : null}
              {options.map(item)}
            </Dropdown.Section>
            {copied.length > 0 ? (
              <Dropdown.Section>
                <Header>{t.playground.copied}</Header>
                {copied.map(item)}
              </Dropdown.Section>
            ) : null}
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
    </div>
  );
}

type FieldsProps = {
  config: PlaygroundConfig;
  onChange: (next: PlaygroundConfig) => void;
};

/** Looks the package has by itself, as `variants` or a prop. */
const builtIn = {
  toolbars: { key: 'toolbarVariant', options: toolbarVariants },
  slashMenus: { key: 'slashMenuVariant', options: slashMenuEditorVariants },
  selectionToolbars: {
    key: 'selectionToolbarVariant',
    options: selectionToolbarEditorVariants,
  },
  tables: { key: 'tableVariant', options: tableEditorVariants },
} as const;

type BuiltInGroup = keyof typeof builtIn;
const hasBuiltIn = (group: BuilderGroupId): group is BuiltInGroup =>
  group in builtIn;

function StyleSelect({
  group,
  disabled,
  config,
  onChange,
}: FieldsProps & { group: BuilderGroupId; disabled?: boolean }) {
  const { componentStyles, playground } = useI18n().t;
  const own = hasBuiltIn(group) ? builtIn[group] : null;
  const label = own ? playground[own.key] : componentStyles.groups[group];
  const names: Record<string, string> = own
    ? playground[`${own.key}Options`]
    : { default: playground.defaultStyle };
  const styles = stylesOf(group);
  const choose = async (value: string) => {
    const style = styles.find((id) => id === value);
    if (style) await loadStyles([style]);
    onChange({
      ...config,
      styles: withStyle(config.styles, group, style),
      ...(own ? { [own.key]: style ? own.options[0] : value } : {}),
    });
  };
  return (
    <ChoiceSelect<string>
      label={label}
      value={
        chosenStyle(config.styles, group) ?? (own ? config[own.key] : 'default')
      }
      options={own ? own.options : ['default']}
      copied={styles}
      labels={{ ...names, ...componentStyles.names }}
      disabled={disabled}
      onChange={(value) => void choose(value).catch(() => undefined)}
    />
  );
}

/** Toolbar and menus: the part of the look people notice first. */
export function ControlStyleFields(props: FieldsProps) {
  const { readOnly, selectionToolbar, slashMenu, toolbar } = props.config;
  const isOn = {
    toolbars: toolbar,
    slashMenus: slashMenu,
    selectionToolbars: selectionToolbar,
  };
  return controlGroupIds.map((group) => (
    <StyleSelect
      key={group}
      group={group}
      disabled={readOnly || !isOn[group]}
      {...props}
    />
  ));
}

export function ToolbarPositionField({ config, onChange }: FieldsProps) {
  const { t } = useI18n();
  return (
    <ChoiceSelect
      label={t.playground.toolbarPosition}
      value={config.toolbarPosition}
      options={toolbarPositions}
      labels={t.playground.toolbarPositionOptions}
      disabled={
        !config.toolbar ||
        config.readOnly ||
        // A copied toolbar knows where it belongs.
        chosenStyle(config.styles, 'toolbars') !== undefined
      }
      onChange={(toolbarPosition) => onChange({ ...config, toolbarPosition })}
    />
  );
}

export function BlockLookFields({ config, onChange }: FieldsProps) {
  const { t } = useI18n();
  return (
    <>
      <ChoiceSelect
        label={t.playground.headingVariant}
        value={config.headingVariant}
        options={headingEditorVariants}
        labels={t.playground.headingVariantOptions}
        onChange={(headingVariant) => onChange({ ...config, headingVariant })}
      />
      <ChoiceSelect
        label={t.playground.headingLevels}
        value={config.headingLevels}
        options={headingLevelRanges}
        labels={t.playground.headingLevelsOptions}
        disabled={config.readOnly}
        onChange={(headingLevels) => onChange({ ...config, headingLevels })}
      />
      {blockGroupIds.map((group) => (
        <StyleSelect
          key={group}
          group={group}
          config={config}
          onChange={onChange}
        />
      ))}
    </>
  );
}
