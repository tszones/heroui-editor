import { Button, Label, TextArea, TextField } from '@heroui/react';
import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { formatMessage, useMessages } from '../../i18n/provider.tsx';
import {
  THEME_TOKEN_GROUPS,
  type ThemeTokenMode,
  tokenKind,
} from '../../lib/theme-editor.ts';
import {
  clearCustomThemeToken,
  setCustomThemeToken,
} from '../../lib/theme-editor-store.ts';
import { CopyButton } from '../copy-button.tsx';
import { useCustomTheme, useVisibleTokens } from './use-theme.ts';

function VariableField({
  mode,
  token,
  value,
  edited,
}: {
  mode: ThemeTokenMode;
  token: string;
  value: string;
  edited: boolean;
}) {
  const { themes: t } = useMessages();
  // Kept while typing, so an emptied field does not refill under the cursor.
  const [draft, setDraft] = useState<string | null>(null);
  const label = t.tokenLabels[token as keyof typeof t.tokenLabels] ?? token;
  return (
    <TextField
      className="variable"
      value={draft ?? value}
      onChange={(next) => {
        setDraft(next);
        setCustomThemeToken(mode, token, next);
      }}
      onBlur={() => setDraft(null)}
    >
      <Label>{label}</Label>
      <code>{token}</code>
      <div className="variable-value" data-kind={tokenKind(token)}>
        <span
          className="variable-swatch"
          style={{ background: `var(${token})` }}
          aria-hidden="true"
        />
        <TextArea
          rows={1}
          spellCheck={false}
          autoComplete="off"
          data-token={token}
        />
        {edited ? (
          <Button
            size="sm"
            variant="ghost"
            isIconOnly
            aria-label={formatMessage(t.resetToken, { token: label })}
            onPress={() => clearCustomThemeToken(mode, token)}
          >
            <RotateCcw aria-hidden="true" />
          </Button>
        ) : null}
        <CopyButton
          value={value}
          isIconOnly
          ariaLabel={formatMessage(t.copyToken, { token: label })}
        />
      </div>
    </TextField>
  );
}

/** Every variable of the mode on screen, with its full value. */
export function VariablesPanel() {
  const { themes: t } = useMessages();
  const { mode, tokens } = useVisibleTokens();
  const custom = useCustomTheme()[mode];
  return THEME_TOKEN_GROUPS.map((group) => (
    <section key={group.id} className="variable-group">
      <h3>{t.groups[group.id as keyof typeof t.groups]}</h3>
      {group.tokens.map((token) => (
        <VariableField
          key={`${mode}${token}`}
          mode={mode}
          token={token}
          value={tokens[token] ?? ''}
          edited={token in custom}
        />
      ))}
    </section>
  ));
}
