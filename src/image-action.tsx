'use client';

import { Button, Input } from '@heroui/react';
import { ImageUp } from 'lucide-react';
import { useState } from 'react';
import { BlockTextButton } from './block-text-button.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { addressStart, imageSource } from './image-source.ts';
import type { LocalizedText } from './localized-text.ts';
import { useImagePicker } from './use-image-picker.ts';

export interface ImageActionProps {
  label: LocalizedText;
  /** Gets the address of every chosen file. */
  onDone: (addresses: string[]) => void;
  /** Runs instead when the editor has no `uploadImage`. */
  onPress: () => void;
}

/** Chooses files for a block with pictures, in its `Toolbar`. */
export function ImageAction({ label, onDone, onPress }: ImageActionProps) {
  const { image } = useEditorMessages();
  const files = useImagePicker(onDone);
  const hasFailed = files?.status === 'failed';
  return (
    <BlockTextButton
      label={hasFailed ? image.uploadFailed : label}
      icon={ImageUp}
      isPending={files?.status === 'busy'}
      isDanger={hasFailed}
      onPress={files?.pick ?? onPress}
    />
  );
}

/** The alt text of a picture, in the `Toolbar` of its block. */
export function ImageAltField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { image } = useEditorMessages();
  return (
    <Input
      aria-label={image.altLabel}
      placeholder={image.altPlaceholder}
      value={value}
      onChange={({ target }) => onChange(target.value)}
      className="h-8 w-52 min-w-0 [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:h-11"
    />
  );
}

/**
 * The address of one picture, in the `Toolbar` of its block, with a button for
 * a file when the editor has `uploadImage`. Enter or leaving the field applies
 * it, and empty takes the picture away.
 */
export function ImageSourceField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { image } = useEditorMessages();
  // Kept here until it is complete: half an address would be loaded as well.
  const [draft, setDraft] = useState<string>();
  const files = useImagePicker(([address]) => {
    setDraft(undefined);
    onChange(address);
  }, true);
  const [isWrong, setWrong] = useState(false);
  const apply = (): boolean => {
    if (draft === undefined) return true;
    const address = draft.trim() && imageSource(draft);
    setWrong(address === null);
    if (address === null) return false;
    setDraft(undefined);
    if (address !== value) onChange(address);
    return true;
  };
  const error =
    (isWrong && image.invalidUrl) ||
    (files?.status === 'failed' && image.uploadFailed);
  return (
    <div>
      <div className="flex items-center gap-1">
        <Input
          aria-label={image.urlLabel}
          aria-invalid={isWrong || undefined}
          placeholder={addressStart}
          dir="ltr"
          inputMode="url"
          value={draft ?? value}
          onChange={({ target }) => setDraft(target.value)}
          onBlur={apply}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !apply()) event.preventDefault();
          }}
          className="h-8 w-44 min-w-0 [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:h-11"
        />
        {files ? (
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={image.fromDevice}
            isPending={files.status === 'busy'}
            onPress={files.pick}
            className="[@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:size-11"
          >
            <ImageUp aria-hidden="true" className="size-4" />
          </Button>
        ) : null}
      </div>
      {error ? (
        <p
          role="alert"
          className="max-w-56 px-2 py-1 text-xs text-danger-soft-foreground"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
