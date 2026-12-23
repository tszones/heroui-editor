'use client';

import { Button } from '@heroui/react';
import {
  LinkPanel,
  type LinkPanelState,
  type LinkSearch,
  type LinkTarget,
  searchSections,
  useEditorMessages,
  useLinkSearch,
  useMessageFormat,
} from 'heroui-editor';
import {
  ExternalLink,
  FileText,
  Globe,
  Heading,
  Search,
  Unlink,
} from 'lucide-react';
import {
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useRef,
  useState,
} from 'react';

/** Replace this with your own pages, or pass `search`. */
const pages: LinkTarget[] = [
  { url: '/docs/getting-started', title: 'Getting started', detail: 'Docs' },
  { url: '/docs/themes', title: 'Themes', detail: 'Docs' },
  { url: '/changelog', title: 'Changelog', detail: 'Product' },
];

const searchPages: LinkSearch = (query) =>
  pages.filter(({ title }) =>
    title.toLowerCase().includes(query.trim().toLowerCase())
  );

const looksLikeUrl = (text: string) =>
  /^(https?:|mailto:|tel:|\/|#)|^[\w-]+(\.[\w-]+)+/i.test(text.trim());

/** The arrow keys also reach options further down the list. */
const reveal = (option: HTMLElement | null) =>
  option?.scrollIntoView({ block: 'nearest' });

function Option({
  id,
  target,
  isActive,
  onPoint,
  onChoose,
}: {
  id: string;
  target: LinkTarget;
  isActive: boolean;
  onPoint: (event: PointerEvent) => void;
  onChoose: () => void;
}) {
  const { link: labels } = useEditorMessages();
  const format = useMessageFormat();
  const Page = target.title ? FileText : Globe;
  const Icon = target.url.startsWith('#') ? Heading : Page;
  return (
    // The input keeps the focus and handles the keys.
    <div
      id={id}
      ref={isActive ? reveal : undefined}
      role="option"
      tabIndex={-1}
      aria-selected={isActive}
      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2.5 text-sm aria-selected:bg-default"
      onPointerMove={onPoint}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onChoose}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onChoose();
      }}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0 text-muted" />
      <span className="min-w-0 flex-1 truncate">
        {target.title || format(labels.linkTo, { url: target.url })}
      </span>
      {target.detail ? (
        <span className="text-xs text-muted">{target.detail}</span>
      ) : null}
    </div>
  );
}

interface PickerProps {
  link: LinkPanelState;
  search: LinkSearch;
}

/** What to offer for the typed text, and the arrow keys through it. */
function useOptions({ link, search }: PickerProps) {
  const { query, results, setQuery, ...status } = useLinkSearch(search);
  const [active, setActive] = useState(0);
  const mouse = useRef('');
  const options = [
    ...(looksLikeUrl(query) ? [{ url: query.trim(), title: '' }] : []),
    ...(looksLikeUrl(query) ? [] : searchSections(link.editor, query)),
    ...results,
  ];
  const choose = (target: LinkTarget | undefined) => {
    if (target) link.save(target.url, link.text || target.title);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') choose(options[active]);
    else if (event.key === 'ArrowDown')
      setActive(Math.min(active + 1, options.length - 1));
    else if (event.key === 'ArrowUp') setActive(Math.max(active - 1, 0));
    else return;
    event.preventDefault();
  };
  const point = (index: number, { clientX, clientY }: PointerEvent) => {
    const place = `${clientX},${clientY}`;
    // Safari reports a resting mouse again when the list scrolls under it.
    if (mouse.current !== place) setActive(index);
    mouse.current = place;
  };
  const type = (text: string) => {
    setQuery(text);
    setActive(0);
  };
  return {
    ...status,
    active,
    choose,
    onKeyDown,
    options,
    point,
    query,
    type,
  };
}

function Picker({ link, search }: PickerProps) {
  const { link: labels } = useEditorMessages();
  const { active, options, query, ...picker } = useOptions({ link, search });
  const id = useId();
  return (
    <>
      <div className="flex items-center gap-2 border-b border-separator ps-3.5 pe-1.5">
        <Search aria-hidden="true" className="size-4 shrink-0 text-muted" />
        <input
          data-autofocus=""
          role="combobox"
          aria-label={labels.search}
          aria-expanded="true"
          aria-controls={id}
          aria-activedescendant={
            options[active] ? `${id}-${active}` : undefined
          }
          placeholder={link.url || labels.search}
          value={query}
          className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
          onChange={(event) => picker.type(event.target.value)}
          onKeyDown={picker.onKeyDown}
        />
        {link.isNew ? null : (
          <Button
            isIconOnly
            variant="ghost"
            aria-label={labels.remove}
            className="size-9 min-w-9 rounded-xl"
            onPress={link.remove}
          >
            <Unlink aria-hidden="true" className="size-4" />
          </Button>
        )}
      </div>
      <div
        id={id}
        role="listbox"
        aria-label={labels.pages}
        className="max-h-64 overflow-y-auto p-1.5 [scrollbar-width:thin]"
      >
        {options.map((target, index) => (
          <Option
            key={target.title ? target.url : 'typed'}
            id={`${id}-${index}`}
            target={target}
            isActive={index === active}
            onPoint={(event) => picker.point(index, event)}
            onChoose={() => picker.choose(target)}
          />
        ))}
      </div>
      {options.length === 0 && !picker.isLoading ? (
        <p className="px-4 pb-4 text-sm text-muted">
          {picker.hasFailed ? labels.searchFailed : labels.noPages}
        </p>
      ) : null}
    </>
  );
}

/** All there is to do with a link in a read-only document. */
function Visit({ url, visit }: LinkPanelState) {
  const { link: labels } = useEditorMessages();
  return (
    <button
      type="button"
      aria-label={`${labels.visit}: ${url}`}
      className="flex h-12 w-full cursor-pointer items-center gap-2 px-3.5 text-start text-sm outline-none hover:bg-default focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
      onClick={visit}
    >
      <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-muted" />
      <span className="truncate">{url}</span>
    </button>
  );
}

/** Search your own pages or paste a URL. Ctrl+K opens it for the selection. */
export function LinkPicker({ search = searchPages }: { search?: LinkSearch }) {
  return (
    <LinkPanel className="w-96 overflow-hidden rounded-2xl border border-separator bg-overlay text-overlay-foreground shadow-overlay">
      {(link) =>
        link.canEdit ? (
          <Picker link={link} search={search} />
        ) : (
          <Visit {...link} />
        )
      }
    </LinkPanel>
  );
}
