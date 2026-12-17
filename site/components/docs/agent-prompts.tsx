import { localizedAgentPrompts } from '../../i18n/localized-catalog.ts';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import { CopyButton } from '../copy-button.tsx';

export function AgentPrompts() {
  const { locale, t } = useI18n();
  return (
    <div className="not-prose divide-y divide-separator">
      {localizedAgentPrompts(locale).map(({ id, title, text }) => (
        <section key={id} className="py-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-medium">{title}</h3>
            <CopyButton
              label={t.actions.copyPrompt}
              ariaLabel={formatMessage(t.actions.copyPromptFor, { title })}
              value={text}
            />
          </div>
          <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
        </section>
      ))}
    </div>
  );
}
