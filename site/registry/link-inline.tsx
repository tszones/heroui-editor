'use client';

import { Button, Input, TextField } from '@heroui/react';
import {
  LinkPanel,
  type LinkPanelState,
  useEditorMessages,
} from 'heroui-editor';
import { Check, ExternalLink, Link2, Type, Unlink } from 'lucide-react';
import { useState } from 'react';

const round = 'size-9 min-w-9 shrink-0 rounded-full';

function LinkActions({ link }: { link: LinkPanelState }) {
  const { link: labels } = useEditorMessages();
  return (
    <>
      <Button
        isIconOnly
        variant="ghost"
        aria-label={labels.visit}
        className={round}
        onPress={link.visit}
      >
        <ExternalLink aria-hidden="true" className="size-4 rtl:-scale-x-100" />
      </Button>
      {link.canEdit ? (
        <Button
          isIconOnly
          variant="ghost"
          aria-label={labels.remove}
          className={round}
          onPress={link.remove}
        >
          <Unlink aria-hidden="true" className="size-4" />
        </Button>
      ) : null}
    </>
  );
}

function Fields({ link }: { link: LinkPanelState }) {
  const { link: labels } = useEditorMessages();
  const [text, setText] = useState(link.text);
  const [url, setUrl] = useState(link.url);
  const [isInvalid, setInvalid] = useState(false);
  const input =
    'h-9 w-full rounded-full border-0 bg-transparent ps-9 text-sm shadow-none';
  return (
    <form
      className="flex flex-wrap items-center gap-0.5"
      onSubmit={(event) => {
        event.preventDefault();
        setInvalid(!link.save(url, text));
      }}
    >
      <TextField
        aria-label={labels.text}
        value={text}
        isReadOnly={!link.canEdit}
        onChange={setText}
        className="relative min-w-32 flex-1"
      >
        <Type
          aria-hidden="true"
          className="pointer-events-none absolute start-3 top-2.5 z-1 size-4 text-muted"
        />
        <Input placeholder={labels.text} className={input} />
      </TextField>
      <span
        aria-hidden="true"
        className="h-5 w-px bg-separator max-sm:hidden"
      />
      <TextField
        aria-label={labels.label}
        value={url}
        isInvalid={isInvalid}
        validationBehavior="aria"
        isReadOnly={!link.canEdit}
        onChange={(value) => {
          setUrl(value);
          setInvalid(false);
        }}
        className="relative min-w-40 flex-2"
      >
        <Link2
          aria-hidden="true"
          className={`pointer-events-none absolute start-3 top-2.5 z-1 size-4 ${isInvalid ? 'text-danger' : 'text-muted'}`}
        />
        <Input
          data-autofocus=""
          inputMode="url"
          placeholder={labels.placeholder}
          className={input}
        />
      </TextField>
      {link.isNew ? null : <LinkActions link={link} />}
      {link.canEdit ? (
        <Button
          isIconOnly
          type="submit"
          aria-label={labels.apply}
          className={round}
          isDisabled={!url.trim()}
        >
          <Check aria-hidden="true" className="size-4" />
        </Button>
      ) : null}
    </form>
  );
}

/** Click a link and its line turns into fields for the words and the URL. */
export function LinkInline() {
  return (
    <LinkPanel
      placement="over"
      className="w-[34rem] rounded-3xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay"
    >
      {(link) => <Fields link={link} />}
    </LinkPanel>
  );
}
