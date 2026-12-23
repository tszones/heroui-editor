import { buttonVariants } from '@heroui/react';
import { useId } from 'react';
import { useMessages } from '../i18n/provider.tsx';

/** HeroUI Editor list on lists.tszones.com (Listmonk). */
export const HEROUI_EDITOR_LIST = 'ecc09ee4-5c27-4ec1-b325-ab3271517ce7';

/** Both the public subscription page and the form endpoint. */
export const SUBSCRIBE_URL = 'https://lists.tszones.com/subscription/form';

/**
 * Release-notes signup. A plain HTML form: it posts straight to Listmonk,
 * which shows its own confirmation page and sends the opt-in email.
 */
export function SubscribeForm({
  className = '',
  describedBy,
}: {
  className?: string;
  describedBy?: string;
}) {
  const t = useMessages();
  const id = useId();
  const emailId = `${id}-email`;
  return (
    <form
      action={SUBSCRIBE_URL}
      method="post"
      acceptCharset="utf-8"
      className={`flex max-w-md flex-wrap items-stretch gap-2 ${className}`.trim()}
    >
      <input type="hidden" name="l" value={HEROUI_EDITOR_LIST} />
      <label htmlFor={emailId} className="sr-only">
        {t.subscribe.emailLabel}
      </label>
      <input
        id={emailId}
        name="email"
        type="email"
        required
        autoComplete="email"
        inputMode="email"
        aria-label={t.subscribe.emailLabel}
        placeholder={t.subscribe.emailPlaceholder}
        aria-describedby={describedBy}
        className="h-9 min-w-0 flex-1 basis-48 rounded-lg border border-separator bg-surface px-3 text-sm text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
      />
      <button
        type="submit"
        className={buttonVariants({ size: 'sm', className: 'h-9' })}
      >
        {t.subscribe.submit}
      </button>
      {/* Honeypot: kept empty; Listmonk rejects the post if it is filled in. */}
      <input
        name="nonce"
        type="text"
        defaultValue=""
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-9999px',
          width: 1,
          height: 1,
          opacity: 0,
        }}
      />
    </form>
  );
}
