import { Button, Input, Label, TextField } from '@heroui/react';
import { Editor } from 'heroui-editor';
import { useMemo } from 'react';
import { useI18n } from '../i18n/provider.tsx';
import { feedbackImageUploader } from '../lib/feedback-image.ts';
import { useFeedbackForm } from '../lib/use-feedback-form.ts';

export function FeedbackPage() {
  const { t, locale } = useI18n();
  const copy = t.feedback;
  const state = useFeedbackForm(locale);
  const uploadImage = useMemo(
    () => feedbackImageUploader(copy.imageErrors),
    [copy.imageErrors]
  );
  return (
    <div className="site-container max-w-4xl py-12 sm:py-20">
      <title>{copy.pageTitle}</title>
      <h1 className="mb-8 text-3xl font-semibold">{copy.title}</h1>
      <form
        onSubmit={state.submit}
        noValidate
        className="space-y-6"
        aria-busy={state.pending}
      >
        <TextField
          name="email"
          type="email"
          isRequired
          isDisabled={state.pending || state.received}
          value={state.email}
          onChange={state.setEmail}
          isInvalid={state.error === 'invalidEmail'}
          validationBehavior="aria"
        >
          <Label>{copy.email}</Label>
          <Input
            autoComplete="email"
            maxLength={254}
            aria-describedby={
              state.error === 'invalidEmail' ? 'feedback-error' : undefined
            }
          />
        </TextField>
        <Editor
          ariaLabel={copy.title}
          placeholder={copy.placeholder}
          className="min-h-80"
          contentClassName="min-h-64"
          locale={locale}
          readOnly={state.pending || state.received}
          embeds={false}
          uploadImage={uploadImage}
          onEditorReady={(instance) => {
            state.editor.current = instance;
          }}
        />
        <div className="flex items-center gap-4">
          <Button
            type="submit"
            isDisabled={state.pending || state.received}
            isPending={state.pending}
          >
            {copy.submit}
          </Button>
          {state.received ? <output>{copy.received}</output> : null}
          {state.error ? (
            <p id="feedback-error" role="alert" className="text-danger">
              {copy.errors[state.error]}
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}
