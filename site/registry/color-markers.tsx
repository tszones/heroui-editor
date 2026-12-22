'use client';

import { Button } from '@heroui/react';
import { useEditorMessages, useTextColors } from 'heroui-editor';
import { Eraser } from 'lucide-react';

/** Marker pens in the toolbar. One press marks the words, another cleans them. */
export function ColorMarkers() {
  const { writing } = useEditorMessages();
  const { highlightOptions, setHighlight } = useTextColors();
  const pens = highlightOptions.filter(({ value }) => value);
  return (
    <fieldset
      aria-label={writing.highlightColor}
      className="flex items-end self-stretch overflow-hidden px-1"
    >
      {pens.map(({ value, label, isActive }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={isActive}
          className="group flex h-full w-8 cursor-pointer items-end justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-focus"
          onClick={() => setHighlight(isActive ? '' : value)}
        >
          <span
            aria-hidden="true"
            className="flex w-5 translate-y-2 flex-col items-center transition-transform group-hover:translate-y-1 group-aria-pressed:translate-y-0 motion-reduce:transition-none"
          >
            <span
              className="h-2 w-2 rounded-t-sm"
              style={{ background: value }}
            />
            <span
              className="h-6 w-5 rounded-t-md border border-b-0 border-foreground/20"
              style={{ background: value }}
            />
          </span>
        </button>
      ))}
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={highlightOptions[0]?.label}
        className="size-8 min-w-8 self-center rounded-md"
        isDisabled={!pens.some(({ isActive }) => isActive)}
        onPress={() => setHighlight('')}
      >
        <Eraser aria-hidden="true" className="size-4" />
      </Button>
    </fieldset>
  );
}
