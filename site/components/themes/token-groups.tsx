import { useSyncExternalStore } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import {
  THEME_TOKEN_GROUPS,
  type ThemeTokenMode,
} from '../../lib/theme-editor.ts';
import {
  clearCustomThemeToken,
  getCustomThemeServerSnapshot,
  getCustomThemeSnapshot,
  setCustomThemeToken,
  subscribeCustomTheme,
} from '../../lib/theme-editor-store.ts';
import { TokenField } from './token-field.tsx';

export function TokenGroups({ mode }: { mode: ThemeTokenMode }) {
  const { t } = useI18n();
  const custom = useSyncExternalStore(
    subscribeCustomTheme,
    getCustomThemeSnapshot,
    getCustomThemeServerSnapshot
  );
  const groupLabels = t.themes.groups as Record<string, string>;
  const values = custom[mode];
  return (
    <div className="themes-groups">
      {THEME_TOKEN_GROUPS.map((group) => (
        <section
          key={group.id}
          className="themes-group"
          aria-label={groupLabels[group.id] ?? group.id}
        >
          <h2 className="themes-group-title">
            {groupLabels[group.id] ?? group.id}
          </h2>
          <div className="themes-fields">
            {group.tokens.map((token) => (
              <TokenField
                key={token}
                mode={mode}
                token={token}
                value={values[token] ?? ''}
                overridden={token in values}
                onChange={(value) => setCustomThemeToken(mode, token, value)}
                onReset={() => clearCustomThemeToken(mode, token)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
