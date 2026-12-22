'use client';

import { Button, Input, TextField, Tooltip } from '@heroui/react';
import {
  LinkPanel,
  type LinkPanelState,
  useEditorMessages,
} from 'heroui-editor';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  type LucideIcon,
  Pencil,
  Unlink,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';

function Action({
  icon: Icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  return (
    <Tooltip delay={600}>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={label}
        className="size-8 min-w-8 rounded-lg"
        onPress={onPress}
      >
        <Icon aria-hidden="true" className="size-4" />
      </Button>
      <Tooltip.Content>{label}</Tooltip.Content>
    </Tooltip>
  );
}

function Card({ link }: { link: LinkPanelState }) {
  const { link: labels } = useEditorMessages();
  const [isCopied, setCopied] = useState(false);
  const [host, ...path] = link.url
    .replace(/^https?:\/\/(www\.)?/, '')
    .split('/');
  return (
    <div className="flex items-center gap-0.5 p-1.5">
      <button
        type="button"
        aria-label={`${labels.visit}: ${link.url}`}
        className="flex min-w-0 max-w-60 cursor-pointer items-center gap-2.5 rounded-lg py-1 ps-1.5 pe-2 text-start outline-none hover:bg-default focus-visible:ring-2 focus-visible:ring-focus"
        onClick={link.visit}
      >
        <Globe aria-hidden="true" className="size-4 shrink-0 text-muted" />
        <span dir="ltr" className="min-w-0">
          <span className="block truncate text-sm font-medium">
            {host || link.url}
          </span>
          {path.join('/') ? (
            <span className="block truncate text-xs text-muted">
              /{path.join('/')}
            </span>
          ) : null}
        </span>
        <ExternalLink
          aria-hidden="true"
          className="size-3.5 shrink-0 text-muted rtl:-scale-x-100"
        />
      </button>
      <span aria-hidden="true" className="mx-1 h-5 w-px bg-separator" />
      <Action
        icon={isCopied ? Check : Copy}
        label={isCopied ? labels.copied : labels.copy}
        onPress={async () => setCopied(await link.copy())}
      />
      {link.canEdit ? (
        <>
          <Action icon={Pencil} label={labels.edit} onPress={link.edit} />
          <Action icon={Unlink} label={labels.remove} onPress={link.remove} />
        </>
      ) : null}
    </div>
  );
}

function Field({
  label,
  children,
  ...props
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  isInvalid?: boolean;
  children: ReactNode;
}) {
  return (
    <TextField
      {...props}
      aria-label={label}
      validationBehavior="aria"
      className="w-full"
    >
      {children}
    </TextField>
  );
}

function Form({ link }: { link: LinkPanelState }) {
  const { link: labels } = useEditorMessages();
  const [text, setText] = useState(link.text);
  const [url, setUrl] = useState(link.url);
  const [isInvalid, setInvalid] = useState(false);
  return (
    <form
      className="flex w-76 max-w-full flex-col gap-2 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        setInvalid(!link.save(url, text));
      }}
    >
      <Field label={labels.text} value={text} onChange={setText}>
        <Input placeholder={labels.text} className="w-full" />
      </Field>
      <Field
        label={labels.label}
        value={url}
        isInvalid={isInvalid}
        onChange={(value) => {
          setUrl(value);
          setInvalid(false);
        }}
      >
        <Input
          data-autofocus=""
          inputMode="url"
          placeholder={labels.placeholder}
          className="w-full"
        />
      </Field>
      {isInvalid ? (
        <p role="alert" className="text-xs text-foreground">
          {labels.invalid}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onPress={link.leave}>
          {labels.cancel}
        </Button>
        <Button size="sm" type="submit" isDisabled={!url.trim()}>
          {labels.apply}
        </Button>
      </div>
    </form>
  );
}

/** Point at a link to see where it goes, then open, copy, edit or remove it. */
export function LinkCard() {
  return (
    <LinkPanel
      opensOnHover
      className="rounded-2xl border border-separator bg-overlay text-overlay-foreground shadow-overlay"
    >
      {(link) =>
        link.isEditing ? (
          <Form link={link} />
        ) : (
          <Card key={link.url} link={link} />
        )
      }
    </LinkPanel>
  );
}
