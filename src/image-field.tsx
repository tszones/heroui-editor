'use client';

import { Button, Input } from '@heroui/react';
import { ImageUp } from 'lucide-react';
import { useState } from 'react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { addressStart, imageSource } from './image-source.ts';
import { useImagePicker } from './use-image-picker.ts';

export interface ImageFieldProps {
  /** Gets one address from the field, or one for each chosen file. */
  onDone: (addresses: string[]) => void;
  className?: string;
}

/**
 * Asks for a picture in a block of your own: an address, or files when the
 * editor has `uploadImage`. Enter goes on to the text of the block.
 */
export function ImageField({ onDone, className }: ImageFieldProps) {
  const { image } = useEditorMessages();
  const files = useImagePicker(onDone);
  const [isWrong, setWrong] = useState(false);
  const apply = (value: string): boolean => {
    const address = value.trim() && imageSource(value);
    setWrong(address === null);
    if (address) onDone([address]);
    return address !== null;
  };
  const error =
    (isWrong && image.invalidUrl) ||
    (files?.status === 'failed' && image.uploadFailed);
  return (
    <div
      className={cn(
        'flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border p-3',
        className
      )}
    >
      <Input
        aria-label={image.urlLabel}
        aria-invalid={isWrong || undefined}
        placeholder={addressStart}
        dir="ltr"
        inputMode="url"
        onBlur={({ target }) => apply(target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !apply(event.currentTarget.value))
            event.preventDefault();
        }}
        className="w-full max-w-64 min-w-0"
      />
      {files ? (
        <Button
          size="sm"
          variant="ghost"
          isPending={files.status === 'busy'}
          onPress={files.pick}
          className="[@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:min-h-11"
        >
          <ImageUp aria-hidden="true" className="size-4" />
          {image.fromDevice}
        </Button>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="text-center text-xs text-danger-soft-foreground"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
