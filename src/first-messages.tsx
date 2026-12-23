import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { alignments } from './alignment-names.ts';
import type { BlockAlignment } from './block-format.ts';
import type { InlineFormat } from './blocks.ts';
import { currentGroups } from './deprecated-messages.ts';
import type { EditorMessagesOverride } from './editor-messages.tsx';
import { first } from './first-texts.ts';

/**
 * What the first download shows, in English. All other texts are in
 * `editor-messages.tsx`, which arrives with the first menu or dialog. A module
 * that is there from the start reads its texts with `useFirstMessages`: type
 * checking then finds a text that would not be there yet.
 */
export type FirstMessages = Omit<typeof first, 'blocks' | 'formats'> & {
  blocks: Record<string, string>;
  alignments: Record<BlockAlignment, string>;
  formats: Record<InlineFormat, string>;
};

const firstMessages: FirstMessages = { ...first, alignments };

/** What a page changes. The English texts it starts from can arrive later. */
export interface MessageSource {
  override?: EditorMessagesOverride;
  /** Names of blocks from `extensions`, for the groups that list blocks. */
  names?: Record<string, string>;
}

export const EditorMessagesContext = createContext<MessageSource>({});

type Groups = Record<string, Record<string, string>>;

/** Fills texts with those of a page, once per page and set of texts. */
export function messagesFrom<T extends object, Result = T>(
  defaults: T,
  finish: (filled: T) => Result
) {
  const known = new WeakMap<MessageSource, Result>();
  const plain = finish(defaults);
  return (source: MessageSource): Result => {
    const { override, names } = source;
    if (!override && !names) return plain;
    let filled = known.get(source);
    if (!filled) {
      const changes = {
        ...override,
        ...(override && currentGroups(override)),
      } as Groups;
      filled = finish(
        Object.fromEntries(
          Object.entries(defaults).map(([group, texts]) => [
            group,
            {
              ...(group === 'blocks' || group === 'slash' ? names : undefined),
              ...texts,
              ...changes[group],
            },
          ])
        ) as T
      );
      known.set(source, filled);
    }
    return filled;
  };
}

export const readFirstMessages = messagesFrom(
  firstMessages,
  (messages) => messages
);

export const useFirstMessages = (): FirstMessages =>
  readFirstMessages(useContext(EditorMessagesContext));

export function EditorMessagesProvider({
  messages,
  children,
}: {
  messages?: EditorMessagesOverride;
  children: ReactNode;
}) {
  const source = useMemo(() => ({ override: messages }), [messages]);
  return (
    <EditorMessagesContext.Provider value={source}>
      {children}
    </EditorMessagesContext.Provider>
  );
}
