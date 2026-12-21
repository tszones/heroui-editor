import { Button, Input, Label, Popover, TextField } from '@heroui/react';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { Editor, exportMarkdown, markdownTransformers } from 'heroui-editor';
import type { LexicalEditor } from 'lexical';
import { useRef } from 'react';
import { Link } from 'wouter';
import type { Locale } from '../../i18n/config.ts';
import type { Messages } from '../../i18n/messages/index.ts';
import { useI18n } from '../../i18n/provider.tsx';
import { emailPreviewVariables } from '../../lib/email-document.ts';

export type EmailCopy = Messages['blockPreviews']['emailEditor'];
export type EmailCopyKind = 'html' | 'text';

export function EmailMetaFields({
  subject,
  preheader,
  onSubject,
  onPreheader,
  copy,
}: {
  subject: string;
  preheader: string;
  onSubject: (value: string) => void;
  onPreheader: (value: string) => void;
  copy: EmailCopy;
}) {
  return (
    <div className="email-envelope">
      <TextField
        name="subject"
        className="email-field-row"
        value={subject}
        onChange={onSubject}
        maxLength={200}
        isRequired
        fullWidth
      >
        <Label>{copy.subjectLabel}</Label>
        <Input
          placeholder={copy.subjectPlaceholder}
          className="email-field h-9"
        />
      </TextField>
      <TextField
        name="preheader"
        className="email-field-row"
        value={preheader}
        onChange={onPreheader}
        maxLength={300}
        fullWidth
      >
        <Label>{copy.preheaderLabel}</Label>
        <Input
          placeholder={copy.preheaderPlaceholder}
          className="email-field h-9"
        />
      </TextField>
    </div>
  );
}

export function EmailBodyEditor({
  seed,
  locale,
  copy,
  onMarkdownChange,
}: {
  seed: string;
  locale: Locale;
  copy: EmailCopy;
  onMarkdownChange: (markdown: string) => void;
}) {
  const editor = useRef<LexicalEditor | null>(null);
  return (
    <Editor
      ariaLabel={copy.editorLabel}
      placeholder={copy.bodyPlaceholder}
      locale={locale}
      toolbar={false}
      canvas="transparent"
      className="email-editor-frame"
      seed={() => $convertFromMarkdownString(seed, markdownTransformers)}
      onEditorReady={(instance) => {
        editor.current = instance;
      }}
      onChange={() => {
        if (editor.current) onMarkdownChange(exportMarkdown(editor.current));
      }}
      embeds={false}
    />
  );
}

export function EmailVariableHint({ copy }: { copy: EmailCopy }) {
  return (
    <Popover>
      <Popover.Trigger className="email-variables-trigger">
        {copy.variablesAction}
      </Popover.Trigger>
      <Popover.Content placement="bottom end" offset={8}>
        <Popover.Dialog
          aria-label={copy.variablesTitle}
          className="email-variables-dialog"
        >
          <p className="text-sm font-medium">{copy.variablesTitle}</p>
          <dl>
            {Object.entries(emailPreviewVariables).map(([key, value]) => (
              <div key={key}>
                <dt>{`{{${key}}}`}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}

export function EmailExportActions({
  pending,
  purchaseRequired,
  copy,
  onCopy,
}: {
  pending: EmailCopyKind | null;
  purchaseRequired: boolean;
  copy: EmailCopy;
  onCopy: (kind: EmailCopyKind) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="email-actions-block" aria-busy={pending !== null}>
      <div className="email-actions">
        <Button
          size="sm"
          className="email-copy-primary"
          isDisabled={pending !== null}
          onPress={() => onCopy('html')}
        >
          {copy.copyHtml}
        </Button>
        <Button
          size="sm"
          variant="outline"
          isDisabled={pending !== null}
          onPress={() => onCopy('text')}
        >
          {copy.copyPlainText}
        </Button>
        <EmailVariableHint copy={copy} />
      </div>
      {purchaseRequired ? (
        <output className="email-purchase">
          {copy.purchaseRequired}{' '}
          <Link
            href="/pricing"
            className="text-foreground underline underline-offset-4"
          >
            {t.templates.seePricing}
          </Link>
        </output>
      ) : null}
    </div>
  );
}
