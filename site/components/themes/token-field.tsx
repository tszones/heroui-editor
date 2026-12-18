import { Button, Input, Label, TextField } from '@heroui/react';
import { RotateCcw } from 'lucide-react';
import { useId } from 'react';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import {
  defaultTokenValue,
  type ThemeTokenMode,
  tokenKind,
} from '../../lib/theme-editor.ts';

export function TokenField({
  mode,
  token,
  value,
  overridden,
  onChange,
  onReset,
}: {
  mode: ThemeTokenMode;
  token: string;
  value: string;
  overridden: boolean;
  onChange: (value: string) => void;
  onReset: () => void;
}) {
  const { t } = useI18n();
  const inputId = useId();
  const labels = t.themes.tokenLabels as Record<string, string>;
  const label = labels[token] ?? token;
  const kind = tokenKind(token);
  return (
    <TextField className="themes-field" value={value} onChange={onChange}>
      <Label htmlFor={inputId} className="themes-field-label">
        {label}
      </Label>
      <div className="themes-field-control">
        {kind === 'color' ? (
          <span
            className="themes-token-swatch"
            style={{ backgroundColor: `var(${token})` }}
            aria-hidden="true"
          />
        ) : null}
        <Input
          id={inputId}
          className="themes-input"
          type="text"
          placeholder={defaultTokenValue(mode, token)}
          spellCheck={false}
          autoComplete="off"
          aria-label={label}
          data-token={token}
          data-overridden={overridden || undefined}
        />
        {overridden ? (
          <Button
            size="sm"
            variant="ghost"
            isIconOnly
            className="themes-token-reset"
            aria-label={formatMessage(t.themes.resetToken, { token: label })}
            onPress={onReset}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
          </Button>
        ) : null}
      </div>
    </TextField>
  );
}
