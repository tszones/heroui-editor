import { Button, Popover } from '@heroui/react';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import type { LexicalEditor, NodeKey } from 'lexical';
import {
  type ReactNode,
  type RefObject,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import {
  leaveInline,
  otherInlines,
  removeInline,
  updateInline,
} from './inline-commands.ts';
import type { HostProps } from './inline-node.tsx';
import { inlineSession } from './inline-session.ts';
import { inlineName } from './inline-text.ts';
import { useInlineLanguage } from './use-inline-language.ts';

export { insertInline } from './inline-commands.ts';
export { registerInlineKeys } from './inline-keys.ts';

const focusRing =
  'rounded-md outline-offset-2 data-inline-selected:outline-2 data-inline-selected:outline-focus';

/** The button in the sentence. As tall as the words around it. */
function InlineButton({
  name,
  isOpen,
  onPress,
  children,
}: {
  name: string;
  isOpen: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={name}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      // Tab goes on from sentence to sentence. Enter opens a selected one.
      excludeFromTabOrder
      // The panel gives the focus back to the text, where typing goes on.
      preventFocusOnPress
      className="relative inline-flex h-auto align-baseline min-h-0 min-w-0 whitespace-normal rounded-md p-0 text-start font-[inherit] text-inherit [font-size:inherit] [font-weight:inherit] [line-height:inherit] hover:bg-transparent hover:opacity-80 focus-visible:outline-focus pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2 pointer-coarse:after:-inset-y-2.5"
      onPress={onPress}
    >
      {/* The name keeps the margins of button icons off a drawing in it. */}
      <span data-slot="link-icon">{children}</span>
    </Button>
  );
}

function useInlineSession(editor: LexicalEditor, key: NodeKey) {
  const session = inlineSession(editor);
  const read = () => {
    const { open, selected } = session.read();
    return `${open === key ? 'open' : ''} ${selected === key ? 'selected' : ''}`;
  };
  const state = useSyncExternalStore(session.subscribe, read, read);
  return {
    isOpen: state.includes('open'),
    isSelected: state.includes('selected'),
    setOpen: (isOpen: boolean) => session.set({ open: isOpen ? key : null }),
  };
}

function InlinePanel({
  definition,
  data,
  editor,
  nodeKey,
  name,
  anchor,
  close,
}: HostProps & {
  name: string;
  anchor: RefObject<HTMLElement | null>;
  close: () => void;
}) {
  const lang = useInlineLanguage();
  const { Panel } = definition;
  const others = useMemo(
    () => otherInlines(editor, nodeKey),
    [editor, nodeKey]
  );
  if (!Panel) return null;
  const leave = () => {
    close();
    leaveInline(editor, nodeKey);
  };
  return (
    <Popover.Content
      data-editor-overlay=""
      data-inline-panel=""
      triggerRef={anchor}
      isOpen
      isNonModal
      placement="bottom start"
      offset={6}
      className="max-w-[calc(100vw-1rem)] rounded-2xl border border-separator bg-overlay p-0 text-overlay-foreground shadow-overlay"
      onOpenChange={(isOpen) => {
        if (isOpen) return;
        const { activeElement } = document;
        const isInside = activeElement?.closest('[data-inline-panel]');
        if (isInside && window.event?.type !== 'pointerdown') leave();
        else close();
      }}
    >
      <Popover.Dialog aria-label={name} className="p-2 outline-none">
        <Panel
          data={data}
          lang={lang}
          others={others}
          update={(patch) => updateInline(editor, nodeKey, patch)}
          remove={() => {
            close();
            removeInline(editor, nodeKey);
          }}
          close={leave}
        />
      </Popover.Dialog>
    </Popover.Content>
  );
}

/** What stands in the sentence while the document can be edited. */
export function InlineHost(props: HostProps) {
  const { definition, data, editor, nodeKey } = props;
  const { View, Control, Panel } = definition;
  const lang = useInlineLanguage();
  const isEditable = useLexicalEditable();
  const anchor = useRef<HTMLSpanElement>(null);
  const { isOpen, isSelected, setOpen } = useInlineSession(editor, nodeKey);
  const name = useMemo(
    () => inlineName(definition, data, lang),
    [definition, data, lang]
  );
  const view = <View data={data} lang={lang} />;
  if (!isEditable)
    return (
      <span role="img" aria-label={name}>
        {view}
      </span>
    );
  return (
    <>
      <span
        ref={anchor}
        className={focusRing}
        data-inline-selected={isSelected || undefined}
      >
        {Control ? (
          <Control
            data={data}
            lang={lang}
            update={(patch) => updateInline(editor, nodeKey, patch)}
            open={() => setOpen(true)}
          />
        ) : Panel ? (
          <InlineButton
            name={name}
            isOpen={isOpen}
            onPress={() => setOpen(!isOpen)}
          >
            {view}
          </InlineButton>
        ) : (
          <span role="img" aria-label={name}>
            {view}
          </span>
        )}
      </span>
      {isOpen ? (
        <InlinePanel
          {...props}
          name={name}
          anchor={anchor}
          close={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
