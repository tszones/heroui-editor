import { Button, Tooltip } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor } from 'lexical';
import { Check, Link2, Link2Off } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import {
  currentHeading,
  followHash,
  type HeadingLinkOptions,
  headingAt,
  registerHeadingIds,
  sectionUrl,
} from './heading-ids.ts';
import { useLatest } from './use-latest.ts';

const size = 28;

interface Place {
  id: string;
  left: number;
  top: number;
}

/** Right after the last word, and never outside the page column. */
function placeAfter(heading: HTMLElement, layer: HTMLElement): Place | null {
  const range = document.createRange();
  range.selectNodeContents(heading);
  const lines = range.getClientRects();
  const line = lines[lines.length - 1];
  if (!line) return null;
  const box = layer.getBoundingClientRect();
  const rtl = getComputedStyle(heading).direction === 'rtl';
  const left = rtl ? line.left - size - 4 : line.right + 4;
  return {
    id: heading.id,
    left: Math.min(Math.max(left - box.left, 0), box.width - size),
    top: line.top + (line.height - size) / 2 - box.top,
  };
}

type Status = 'idle' | 'copied' | 'failed';

/** Shows the button for the heading under the pointer or the last tapped one. */
function watchPointer(
  editor: LexicalEditor,
  layer: HTMLElement,
  show: (heading: HTMLElement | null) => void
) {
  return editor.registerRootListener((root) => {
    if (!root) return;
    const listener = new AbortController();
    const { signal } = listener;
    let hiding = 0;
    const enter = (event: PointerEvent) => {
      window.clearTimeout(hiding);
      const heading = headingAt(event.target);
      if (heading) show(heading);
      else if (!layer.contains(event.target as Node)) leave();
    };
    // Time to reach the button across the gap.
    const leave = () => {
      window.clearTimeout(hiding);
      hiding = window.setTimeout(() => show(null), 200);
    };
    root.addEventListener('pointerover', enter, { signal });
    layer.addEventListener('pointerover', enter, { signal });
    for (const element of [root, layer])
      element.addEventListener(
        'pointerleave',
        // Lifting a finger also leaves. The button stays until the next tap.
        ({ pointerType }) => pointerType === 'touch' || leave(),
        { signal }
      );
    return () => {
      window.clearTimeout(hiding);
      listener.abort();
    };
  });
}

function watchShortcut(editor: LexicalEditor, copy: (id: string) => void) {
  return editor.registerRootListener((root) => {
    if (!root) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const pressed = event.altKey && event.shiftKey && event.code === 'KeyK';
      if (!pressed || event.ctrlKey || event.metaKey) return;
      const heading = currentHeading(editor);
      if (!heading) return;
      event.preventDefault();
      copy(heading.id);
    };
    root.addEventListener('keydown', onKeyDown);
    return () => root.removeEventListener('keydown', onKeyDown);
  });
}

function useCopySection(options: HeadingLinkOptions) {
  const latest = useLatest(options);
  const [status, setStatus] = useState<Status>('idle');
  const reset = useRef<number>(undefined);
  const copy = useCallback(
    async (id: string) => {
      try {
        const url = sectionUrl(id, latest.current);
        await navigator.clipboard.writeText(url);
        setStatus('copied');
      } catch {
        setStatus('failed');
      }
      window.clearTimeout(reset.current);
      reset.current = window.setTimeout(() => setStatus('idle'), 1800);
    },
    [latest]
  );
  return { status, copy };
}

const icons = { idle: Link2, copied: Check, failed: Link2Off };

/** Heading ids, the copy button beside them and opening a copied address. */
export default function HeadingLinkLayer(options: HeadingLinkOptions) {
  const [editor] = useLexicalComposerContext();
  const { outline, code } = useEditorMessages();
  const { status, copy } = useCopySection(options);
  const [place, setPlace] = useState<Place | null>(null);
  const { idPrefix } = options;
  const writing = useRef(false);
  const press = async (id: string) => {
    await copy(id);
    // The caret goes back to where it was.
    if (writing.current)
      editor.getRootElement()?.focus({ preventScroll: true });
  };
  const bind = useCallback(
    (layer: HTMLDivElement | null) => {
      if (!layer) return;
      let shown: HTMLElement | null = null;
      const show = (heading: HTMLElement | null) => {
        shown = heading?.isConnected && heading.id ? heading : null;
        setPlace(shown && placeAfter(shown, layer));
      };
      const hash = followHash(editor);
      return mergeRegister(
        registerHeadingIds(editor, idPrefix, () => {
          if (shown) show(shown);
          hash.check();
        }),
        watchPointer(editor, layer, show),
        watchShortcut(editor, copy),
        hash.stop
      );
    },
    [copy, editor, idPrefix]
  );
  const labels: Record<Status, string> = {
    idle: outline.copyLink,
    copied: code.copied,
    failed: code.copyFailed,
  };
  const Icon = icons[status];
  return (
    <div ref={bind} className="pointer-events-none absolute inset-0 z-[2]">
      <output className="sr-only">
        {status === 'idle' ? '' : labels[status]}
      </output>
      {place ? (
        <div
          className="pointer-events-auto absolute rounded-md bg-background"
          style={{ left: place.left, top: place.top }}
          onPointerDownCapture={() => {
            writing.current =
              editor.getRootElement() === document.activeElement;
          }}
        >
          <Tooltip delay={600}>
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              excludeFromTabOrder={editor.isEditable()}
              aria-label={labels[status]}
              className="size-7 min-w-7 rounded-md text-muted"
              onPress={() => press(place.id)}
            >
              <Icon className="size-4" />
            </Button>
            <Tooltip.Content>{labels[status]}</Tooltip.Content>
          </Tooltip>
        </div>
      ) : null}
    </div>
  );
}
