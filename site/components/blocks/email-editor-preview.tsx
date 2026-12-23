import { toast } from '../../lib/toast.ts';
import { useState } from 'react';
import type { Locale } from '../../i18n/config.ts';
import { useI18n } from '../../i18n/provider.tsx';
import {
  type EmailExportInput,
  exportEmailDocument,
} from '../../lib/email-api.ts';
import {
  EmailBodyEditor,
  type EmailCopy,
  type EmailCopyKind,
  EmailExportActions,
  EmailMetaFields,
} from './email-editor-panels.tsx';
import './email-sheet.css';
import './email-workbench.css';
import { untilClosed } from '../../lib/lasting-toast.ts';

async function writeClipboard(
  kind: EmailCopyKind,
  value: string,
  copy: EmailCopy
) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(kind === 'html' ? copy.copiedHtml : copy.copiedPlainText);
  } catch {
    toast.danger(copy.copyFailed, untilClosed);
  }
}

function currentPath() {
  return (
    window.location.pathname + window.location.search + window.location.hash
  );
}

function useEmailExport(
  locale: Locale,
  input: EmailExportInput,
  copy: EmailCopy
) {
  const [pending, setPending] = useState<EmailCopyKind | null>(null);
  const [purchaseRequired, setPurchaseRequired] = useState(false);
  async function copyDocument(kind: EmailCopyKind) {
    if (pending) return;
    setPending(kind);
    setPurchaseRequired(false);
    try {
      const outcome = await exportEmailDocument({
        input,
        locale,
        returnPath: currentPath(),
      });
      if (outcome.kind === 'redirect') {
        window.location.assign(outcome.url);
        return;
      }
      if (outcome.kind === 'purchase_required') {
        setPurchaseRequired(true);
        toast.warning(copy.purchaseRequired, untilClosed);
        return;
      }
      if (outcome.kind === 'invalid') {
        toast.danger(copy.invalid, untilClosed);
        return;
      }
      if (outcome.kind !== 'ok') {
        toast.danger(copy.exportFailed, untilClosed);
        return;
      }
      await writeClipboard(
        kind,
        kind === 'html' ? outcome.html : outcome.text,
        copy
      );
    } finally {
      setPending(null);
    }
  }
  return { pending, purchaseRequired, copyDocument };
}

export function EmailEditorPreview() {
  const { locale, t } = useI18n();
  const copy = t.blockPreviews.emailEditor;
  const [subject, setSubject] = useState(copy.seed.subject);
  const [preheader, setPreheader] = useState(copy.seed.preheader);
  const [markdown, setMarkdown] = useState(copy.seed.markdown);
  const { pending, purchaseRequired, copyDocument } = useEmailExport(
    locale,
    { subject, preheader, markdown },
    copy
  );
  return (
    <div className="email-editor" data-email-editor="">
      <EmailExportActions
        pending={pending}
        purchaseRequired={purchaseRequired}
        copy={copy}
        onCopy={(kind) => void copyDocument(kind)}
      />
      <EmailMetaFields
        subject={subject}
        preheader={preheader}
        onSubject={setSubject}
        onPreheader={setPreheader}
        copy={copy}
      />
      <p id="email-preview-caption" className="email-sheet-label">
        {copy.previewCaption}
      </p>
      <div className="email-sheet-frame" data-email-sheet-frame="">
        <fieldset
          className="email-sheet"
          data-accent-text=""
          aria-labelledby="email-preview-caption"
          data-email-preview=""
          data-email-sheet=""
        >
          <EmailBodyEditor
            seed={copy.seed.markdown}
            locale={locale}
            copy={copy}
            onMarkdownChange={setMarkdown}
          />
        </fieldset>
      </div>
    </div>
  );
}
