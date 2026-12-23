import type { LexicalEditor } from 'lexical';
import { Heading } from 'lucide-react';
import { type KeyboardEvent, useId, useState } from 'react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { hasPointerMoved } from './resting-pointer.ts';
import { searchSections } from './section-search.ts';
import type { LinkTarget } from './use-link-search.ts';

/** An address needs no list of headings under it. */
const isAddress = (text: string) =>
  /^(?:[a-z][a-z0-9+.-]*:|[/?]|\.{1,2}\/)|^[^\s.@]+(?:[.@][^\s.]+)+$/i.test(
    text
  );

/** The headings that match what is typed, and the arrow keys through them. */
export function useSectionOptions(
  editor: LexicalEditor | undefined,
  value: string,
  initial: string | null
) {
  const { link } = useEditorMessages();
  const id = useId();
  const [active, setActive] = useState(0);
  const [hasSections] = useState(
    () => !!editor && searchSections(editor).length > 0
  );
  const words = value.trim();
  const options =
    !editor || !words || words === initial || isAddress(words)
      ? []
      : searchSections(editor, words);
  const index = Math.min(active, options.length - 1);
  return {
    options,
    index,
    id,
    point: setActive,
    chosen: options[index] as LinkTarget | undefined,
    /** True when the key moved through the list. */
    onKeyDown(event: KeyboardEvent): boolean {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (!step || options.length === 0) return false;
      event.preventDefault();
      setActive((index + step + options.length) % options.length);
      return true;
    },
    field: {
      type: hasSections ? 'text' : 'url',
      placeholder: hasSections ? link.placeholderSections : link.placeholder,
      ...(options.length > 0 && {
        role: 'combobox' as const,
        'aria-expanded': true,
        'aria-controls': id,
        'aria-activedescendant': `${id}-${index}`,
      }),
    },
  };
}

export function SectionOptions({
  id,
  options,
  index,
  point,
  onChoose,
}: Pick<
  ReturnType<typeof useSectionOptions>,
  'id' | 'options' | 'index' | 'point'
> & { onChoose: (target: LinkTarget) => void }) {
  const { outline } = useEditorMessages();
  if (options.length === 0) return null;
  return (
    <div
      id={id}
      role="listbox"
      aria-label={outline.menuLabel}
      className="max-h-52 basis-full overflow-y-auto [scrollbar-width:thin]"
    >
      {options.map((target, place) => (
        // The field keeps the focus and handles the keys.
        <div
          key={target.url}
          ref={
            place === index
              ? (option) => option?.scrollIntoView({ block: 'nearest' })
              : undefined
          }
          id={`${id}-${place}`}
          role="option"
          tabIndex={-1}
          aria-selected={place === index}
          className={cn(
            'flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-sm pointer-coarse:min-h-11',
            place === index && 'bg-default'
          )}
          onPointerMove={(event) => {
            if (hasPointerMoved(event.nativeEvent)) point(place);
          }}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChoose(target)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') onChoose(target);
          }}
        >
          <Heading aria-hidden="true" className="size-4 shrink-0 text-muted" />
          <span className="min-w-0 truncate">{target.title}</span>
        </div>
      ))}
    </div>
  );
}
