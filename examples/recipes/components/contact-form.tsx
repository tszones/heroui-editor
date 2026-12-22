'use client';

import {
  Button,
  FieldError,
  Form,
  Input,
  Label,
  TextField,
} from '@heroui/react';
import { Editor } from 'heroui-editor';
import { DocumentReader } from 'heroui-editor/reader';
import type { SerializedEditorState } from 'heroui-editor/runtime';
import { type FormEvent, startTransition, useActionState, useRef } from 'react';
import { type ContactState, maxCharacters } from '../lib/contact';

const english = {
  subject: 'Subject',
  message: 'Message',
  placeholder: 'What is it about?',
  send: 'Send',
};

export function ContactForm({
  action,
  labels = english,
}: {
  action: (previous: ContactState, form: FormData) => Promise<ContactState>;
  labels?: typeof english;
}) {
  const [{ errors, sent }, send, isSending] = useActionState(action, {});
  const message = useRef<SerializedEditorState | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set('message', JSON.stringify(message.current));
    startTransition(() => send(form));
  }

  if (sent) {
    return (
      <article>
        <h2 className="text-xl font-semibold">{sent.subject}</h2>
        <DocumentReader document={sent.message} />
      </article>
    );
  }

  return (
    <Form
      onSubmit={handleSubmit}
      validationErrors={errors}
      className="flex flex-col gap-5"
    >
      <TextField name="subject">
        <Label>{labels.subject}</Label>
        <Input />
        <FieldError />
      </TextField>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{labels.message}</p>
        <Editor
          aria-label={labels.message}
          placeholder={labels.placeholder}
          toolbar="compact"
          maxLength={maxCharacters}
          className="h-56"
          onChange={(state) => {
            message.current = state;
          }}
        />
        {errors?.message ? (
          <p role="alert" className="text-sm text-danger">
            {errors.message}
          </p>
        ) : null}
      </div>
      <Button type="submit" isPending={isSending} className="self-start">
        {labels.send}
      </Button>
    </Form>
  );
}
