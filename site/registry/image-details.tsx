'use client';

import { Button, Input, Slider, TextField } from '@heroui/react';
import {
  ImageStyleButton,
  ImageToolbar,
  useEditorMessages,
  useImageToolbar,
} from 'heroui-editor';
import { ImageUp, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';

function Replace() {
  const { can, replaceWithFile } = useImageToolbar();
  const { image: labels } = useEditorMessages();
  const input = useRef<HTMLInputElement>(null);
  if (!can.upload) return null;
  return (
    <>
      <Button
        size="sm"
        variant="tertiary"
        onPress={() => input.current?.click()}
      >
        <ImageUp aria-hidden="true" className="size-4" />
        {labels.change}
      </Button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-hidden="true"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          const [file] = event.target.files ?? [];
          event.target.value = '';
          if (file) replaceWithFile(file);
        }}
      />
    </>
  );
}

function Details() {
  const { can, image, remove, returnToEditor, setAltText, setWidth } =
    useImageToolbar();
  const { image: labels } = useEditorMessages();
  const [alt, setAlt] = useState(image.altText);
  // Only while the slider moves. The picture can also be resized by its edge.
  const [draft, setDraft] = useState<number>();
  const width =
    typeof image.displayWidth === 'number' ? image.displayWidth : 100;
  const saveAlt = () => {
    if (alt.trim() !== image.altText) setAltText(alt);
  };
  return (
    <fieldset
      aria-label={labels.toolbar}
      className="flex flex-col gap-3 p-3"
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return;
        // Tab moves through the card, and from its ends back to the text.
        const controls = event.currentTarget.querySelectorAll(
          'input:not([type=file]), button'
        );
        const end = event.shiftKey
          ? controls[0]
          : controls[controls.length - 1];
        if (event.target !== end) event.stopPropagation();
      }}
    >
      <TextField
        aria-label={labels.altLabel}
        value={alt}
        onChange={setAlt}
        onBlur={saveAlt}
        className="w-full"
      >
        <Input
          placeholder={labels.altPlaceholder}
          className="w-full"
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
            event.preventDefault();
            saveAlt();
            returnToEditor();
          }}
        />
      </TextField>
      {can.width ? (
        <Slider
          aria-label={labels.resize}
          minValue={5}
          maxValue={100}
          step={5}
          value={draft ?? width}
          onChange={(value) => setDraft(Number(value))}
          onChangeEnd={(value) => {
            setWidth(Number(value));
            setDraft(undefined);
          }}
          className="w-full px-1"
        >
          <Slider.Track>
            <Slider.Fill />
            <Slider.Thumb />
          </Slider.Track>
        </Slider>
      ) : null}
      <div className="flex justify-between gap-2">
        <Replace />
        <ImageStyleButton />
        <Button size="sm" variant="ghost" onPress={remove}>
          <Trash2 aria-hidden="true" className="size-4" />
          {labels.remove}
        </Button>
      </div>
    </fieldset>
  );
}

/** A card under the image: its description, any width and another file. */
export function ImageDetails() {
  return (
    <ImageToolbar
      placement="below"
      data-editor-overlay=""
      className="w-80 rounded-2xl border border-separator bg-overlay text-overlay-foreground shadow-overlay"
    >
      {({ key }) => <Details key={key} />}
    </ImageToolbar>
  );
}
