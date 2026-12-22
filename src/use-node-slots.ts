import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import type { Klass, LexicalEditor, LexicalNode, NodeKey } from 'lexical';
import { useCallback } from 'react';

type Slots = Map<NodeKey, Element>;

/** Elements inside a kind of node that React fills, such as a header. */
export function useNodeSlots(
  klass: Klass<LexicalNode>,
  selector: string
): Slots {
  return useLexicalSubscription(
    useCallback(
      (editor: LexicalEditor) => {
        const slots: Slots = new Map();
        return {
          initialValueFn: () => slots,
          subscribe: (notify: (value: Slots) => void) => {
            if (!editor.hasNodes([klass])) return () => {};
            return editor.registerMutationListener(
              klass,
              (mutations) => {
                let changed = false;
                for (const [key] of mutations) {
                  const slot =
                    editor.getElementByKey(key)?.querySelector(selector) ??
                    null;
                  if ((slots.get(key) ?? null) === slot) continue;
                  if (slot) slots.set(key, slot);
                  else slots.delete(key);
                  changed = true;
                }
                if (changed) notify(new Map(slots));
              },
              { skipInitialization: false }
            );
          },
        };
      },
      [klass, selector]
    )
  );
}
