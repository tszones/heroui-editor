import {
  Button,
  Dropdown,
  Input,
  Label,
  Switch,
  TextField,
} from '@heroui/react';
import { Check, ChevronDown } from 'lucide-react';
import { useId } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import { editorLanguageNames } from '../../lib/editor-language-names.ts';
import { loadEditorLanguage } from '../../lib/editor-languages.ts';
import {
  editorLocaleOptions,
  imageUploadTargets,
  type PlaygroundConfig,
  type PlaygroundEditorLocale,
  type PlaygroundImageUploadTarget,
} from '../../lib/playground-config.ts';

export function SettingSwitch({
  label,
  hint,
  selected,
  disabled,
  onChange,
}: {
  label: string;
  hint?: string;
  selected: boolean;
  disabled?: boolean;
  onChange: (selected: boolean) => void;
}) {
  const hintId = useId();
  return (
    <div className="playground-setting">
      <Switch
        className="w-full"
        aria-describedby={hint ? hintId : undefined}
        isSelected={selected}
        isDisabled={disabled}
        onChange={onChange}
      >
        <Switch.Content className="min-h-7 w-full items-center justify-between gap-3">
          <span className="text-sm leading-5 font-normal">{label}</span>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
        </Switch.Content>
      </Switch>
      {hint ? (
        <p id={hintId} className="playground-setting-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function LocaleSelect({
  value,
  onChange,
}: {
  value: PlaygroundEditorLocale;
  onChange: (value: PlaygroundEditorLocale) => void;
}) {
  const { t } = useI18n();
  const options = {
    inherit: t.playground.editorLocaleInherit,
    ...editorLanguageNames,
  };
  return (
    <div className="playground-field">
      <span className="playground-field-label">
        {t.playground.editorLocale}
      </span>
      <Dropdown>
        <Button
          size="sm"
          variant="secondary"
          fullWidth
          className="justify-between"
          aria-label={`${t.playground.editorLocale}: ${options[value]}`}
        >
          <span>{options[value]}</span>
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
            aria-label={t.playground.editorLocale}
            onAction={async (key) => {
              const next = String(key) as PlaygroundEditorLocale;
              // Loaded first, so the editor does not blank out.
              if (next !== 'inherit') await loadEditorLanguage(next);
              onChange(next);
            }}
          >
            {editorLocaleOptions.map((option) => (
              <Dropdown.Item
                key={option}
                id={option}
                textValue={options[option]}
              >
                <Check
                  aria-hidden="true"
                  className="size-3.5"
                  style={{
                    visibility: option === value ? 'visible' : 'hidden',
                  }}
                />
                <Label>{options[option]}</Label>
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
    </div>
  );
}

export function MaxLengthField({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="playground-field">
      <TextField
        value={value === null ? '' : String(value)}
        onChange={(next) => {
          const trimmed = next.trim();
          if (!trimmed) {
            onChange(null);
            return;
          }
          const parsed = Number(trimmed);
          if (Number.isInteger(parsed) && parsed > 0 && parsed <= 100000) {
            onChange(parsed);
          }
        }}
      >
        <Label>{t.playground.maxLength}</Label>
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          max={100000}
          placeholder={t.playground.maxLengthPlaceholder}
          className="h-9"
        />
      </TextField>
    </div>
  );
}

export function PlaceholderField({
  config,
  onChange,
}: {
  config: PlaygroundConfig;
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="playground-field">
      <TextField value={config.placeholder} onChange={onChange} maxLength={160}>
        <Label>{t.playground.placeholder}</Label>
        <Input
          placeholder={t.playground.placeholderPlaceholder}
          className="h-9"
        />
      </TextField>
    </div>
  );
}

export function ImageUploadTargetSelect({
  value,
  onChange,
}: {
  value: PlaygroundImageUploadTarget;
  onChange: (value: PlaygroundImageUploadTarget) => void;
}) {
  const { t } = useI18n();
  const options = t.playground.imageUploadTargetOptions;
  return (
    <div className="playground-field">
      <span className="playground-field-label">
        {t.playground.imageUploadTarget}
      </span>
      <Dropdown>
        <Button
          size="sm"
          variant="secondary"
          fullWidth
          className="justify-between"
          aria-label={`${t.playground.imageUploadTarget}: ${options[value]}`}
        >
          <span>{options[value]}</span>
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
            aria-label={t.playground.imageUploadTarget}
            onAction={(key) =>
              onChange(String(key) as PlaygroundImageUploadTarget)
            }
          >
            {imageUploadTargets.map((option) => (
              <Dropdown.Item
                key={option}
                id={option}
                textValue={options[option]}
              >
                <Check
                  aria-hidden="true"
                  className="size-3.5"
                  style={{
                    visibility: option === value ? 'visible' : 'hidden',
                  }}
                />
                <Label>{options[option]}</Label>
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
    </div>
  );
}
