'use client';

import { Button } from '@heroui/react';
import { SelectionToolbar } from 'heroui-editor';

/** Opens when somebody selects text: comment on it, or propose other words. */
export function ReviewToolbar() {
  return (
    <SelectionToolbar className="rounded-2xl border border-separator bg-overlay p-1 shadow-overlay">
      {({ can, openComment, openSuggestion }) => (
        <div className="flex gap-1">
          {can.comment ? (
            <Button size="sm" variant="ghost" onPress={openComment}>
              Comment
            </Button>
          ) : null}
          {can.suggest ? (
            <Button size="sm" variant="ghost" onPress={openSuggestion}>
              Suggest
            </Button>
          ) : null}
        </div>
      )}
    </SelectionToolbar>
  );
}
