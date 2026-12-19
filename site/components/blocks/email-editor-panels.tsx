import { Button, Input, Label, TextField } from '@heroui/react';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { Editor, exportMarkdown, markdownTransformers } from 'heroui-editor';
import type { LexicalEditor } from 'lexical';
import { useRef } from 'react';
import { Link } from 'wouter';
import type { Locale } from '../../i18n/config.ts';
import type { Messages } from '../../i18n/messages/index.ts';
import { useI18n } from '../../i18n/provider.tsx';
import type { previewEmailDocument } from '../../lib/email-document.ts';

export type EmailCopy = Messages['blockPreviews']['emailEditor'];
export type EmailPreview = ReturnType<typeof previewEmailDocument>;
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
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField
        name="subject"
        value={subject}
        onChange={onSubject}
        maxLength={200}
      >
        <Label>{copy.subjectLabel}</Label>
        <Input placeholder={copy.subjectPlaceholder} className="h-9" />
      </TextField>
      <TextField
        name="preheader"
        value={preheader}
        onChange={onPreheader}
        maxLength={300}
      >
        <Label>{copy.preheaderLabel}</Label>
        <Input placeholder={copy.preheaderPlaceholder} className="h-9" />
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
    <div className="min-w-0 space-y-2">
      <p className="text-sm font-medium">{copy.bodyLabel}</p>
      <Editor
        ariaLabel={copy.editorLabel}
        placeholder={copy.bodyPlaceholder}
        locale={locale}
        className="h-72"
        seed={() => $convertFromMarkdownString(seed, markdownTransformers)}
        onEditorReady={(instance) => {
          editor.current = instance;
        }}
        onChange={() => {
          if (editor.current) onMarkdownChange(exportMarkdown(editor.current));
        }}
        embeds={false}
      />
    </div>
  );
}

export function EmailPreviewPanel({
  preview,
  copy,
}: {
  preview: EmailPreview;
  copy: EmailCopy;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-separator bg-surface">
      <div className="border-b border-separator px-4 py-3">
        <p className="break-words text-sm font-medium">{preview.subject}</p>
        <p className="mt-1 break-words text-xs leading-5 text-muted">
          {preview.preheader}
        </p>
      </div>
      <iframe
        title={copy.previewTitle}
        sandbox=""
        srcDoc={preview.html}
        className="block h-[420px] w-full border-0"
      />
    </div>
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
    <div className="space-y-3" aria-busy={pending !== null}>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          isDisabled={pending !== null}
          onPress={() => onCopy('html')}
        >
          {copy.copyHtml}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          isDisabled={pending !== null}
          onPress={() => onCopy('text')}
        >
          {copy.copyPlainText}
        </Button>
      </div>
      {purchaseRequired ? (
        <output className="block text-sm leading-6 text-muted">
          {copy.purchaseRequired}{' '}
          <Link
            href="/pricing"
            className="text-accent underline underline-offset-4"
          >
            {t.templates.seePricing}
          </Link>
        </output>
      ) : null}
    </div>
  );
}
