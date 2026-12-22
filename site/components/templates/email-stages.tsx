import { Button } from '@heroui/react';
import { type ComponentType, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { EmailLetter } from '../../registry/email-letter.tsx';
import type { OutgoingEmail } from '../../registry/email-parts.tsx';
import { EmailReply } from '../../registry/email-reply.tsx';
import { EmailSplit } from '../../registry/email-split.tsx';

const scroller =
  'min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] max-md:overflow-visible';

/** The mail as a mail program gets it: no style sheet, no scripts. */
function SentEmail({
  email,
  onBack,
}: {
  email: OutgoingEmail;
  onBack: () => void;
}) {
  const t = useMessages().templateStyles.emails;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-4 border-b border-separator px-5 py-3 text-sm">
        <p className="min-w-0 flex-1">
          <span className="block truncate font-medium">{email.subject}</span>
          <span className="block truncate text-muted">
            {t.sentTo.replace('{address}', email.to)}
          </span>
        </p>
        <Button autoFocus size="sm" variant="tertiary" onPress={onBack}>
          {t.again}
        </Button>
      </header>
      <iframe
        sandbox=""
        title={t.preview}
        srcDoc={`<!doctype html><meta name="color-scheme" content="light"><body style="margin:24px">${email.html}</body>`}
        className="min-h-0 w-full flex-1"
      />
    </div>
  );
}

function useStage() {
  const { emails: t } = useMessages().templateStyles;
  const [sent, setSent] = useState<OutgoingEmail | null>(null);
  const props = {
    labels: t.labels,
    original: { ...t.original, date: '2026-12-21T16:20:00Z' },
    signature: t.signature,
    onSend: setSent,
  };
  const after = sent ? (
    <SentEmail email={sent} onBack={() => setSent(null)} />
  ) : null;
  return { props, after };
}

export const EmailStageReply: ComponentType = () => {
  const { props, after } = useStage();
  const { subject, from, text } = props.original;
  if (after) return after;
  return (
    <div className={scroller}>
      <div className="mx-auto flex max-w-[44rem] flex-col gap-5 px-5 py-7">
        <article className="flex flex-col gap-2">
          <h3 className="text-xl font-semibold tracking-tight">{subject}</h3>
          <p className="text-sm font-medium">{from}</p>
          <p className="pt-2 text-[0.9375rem] leading-6 whitespace-pre-line">
            {text}
          </p>
        </article>
        <EmailReply {...props} draft="templates-email" />
      </div>
    </div>
  );
};

export const EmailStageLetter: ComponentType = () => {
  const { props, after } = useStage();
  if (after) return after;
  return (
    <div className={scroller}>
      <div className="mx-auto max-w-[42rem] px-5 py-8 [--background:var(--surface)] sm:py-10">
        <EmailLetter {...props} draft="templates-letter" />
      </div>
    </div>
  );
};

export const EmailStageSplit: ComponentType = () => {
  const { props, after } = useStage();
  return after ?? <EmailSplit {...props} draft="templates-split" />;
};
