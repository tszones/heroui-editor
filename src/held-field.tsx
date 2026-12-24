import {
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { type FirstMessages, useFirstMessages } from './first-messages.tsx';
import { isComposingKey } from './ime.ts';
import { inlineField } from './inline-field.ts';

/** What happened in the stand-in, for the real field to take over. */
export interface Held {
  text: string | null;
  entered: boolean;
  /** The caret is elsewhere by now, and stays there. */
  left: boolean;
}

export const nothingHeld = (): Held => ({
  text: null,
  entered: false,
  left: false,
});

const takeFocus = (input: HTMLInputElement | null) => input?.focus();

/**
 * Takes the keys while the real field is on its way, so no word is lost and none
 * lands in the document.
 */
export function HeldField({
  held,
  name,
  className,
  onComposing,
  onEscape,
}: {
  held: RefObject<Held>;
  name: (messages: FirstMessages) => string;
  className?: string;
  onComposing: (composing: boolean) => void;
  onEscape?: () => void;
}) {
  const label = name(useFirstMessages());
  return (
    <div className={className}>
      <input
        ref={takeFocus}
        data-slot="input"
        aria-label={label}
        placeholder={label}
        autoCapitalize="none"
        className={`input h-9 min-w-0 ${inlineField.input}`}
        onFocus={() => {
          held.current.left = false;
        }}
        onBlur={(event) => {
          // Another window leaves the caret in the field.
          held.current.left = document.activeElement !== event.currentTarget;
        }}
        onChange={(event) => {
          held.current.text = event.currentTarget.value;
          held.current.entered = false;
        }}
        onCompositionStart={() => onComposing(true)}
        onCompositionEnd={() => onComposing(false)}
        onKeyDown={(event) => {
          if (isComposingKey(event)) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            held.current.entered = true;
          }
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            onEscape?.();
          }
        }}
      />
    </div>
  );
}

/** Hands over what the stand-in took, and the caret only if it is still there. */
export function TakesOver({
  held,
  children,
}: {
  held: RefObject<Held>;
  children: ReactNode;
}) {
  const [left] = useState(() => held.current.left);
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const frame = box.current;
    if (!frame) return;
    // A field that may not take the focus while it mounts leaves the caret alone.
    frame.inert = false;
    const { text, entered } = held.current;
    held.current = nothingHeld();
    const field = frame.querySelector('input');
    if (!field || text === null) return;
    field.setRangeText(text, 0, field.value.length, 'end');
    field.dispatchEvent(new Event('input', { bubbles: true }));
    if (!entered || left) return;
    const enter = { key: 'Enter', bubbles: true, cancelable: true };
    // Once React has drawn the text, which decides whether it can be used.
    const timer = window.setTimeout(() =>
      field.dispatchEvent(new KeyboardEvent('keydown', enter))
    );
    return () => window.clearTimeout(timer);
  }, [held, left]);
  return (
    <div ref={box} className="contents" inert={left}>
      {children}
    </div>
  );
}
