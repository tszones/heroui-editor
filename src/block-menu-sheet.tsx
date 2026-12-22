import { Button, Menu } from '@heroui/react';
import { ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { isActionMenu } from './block-menu-model.ts';
import { actionSections, entryGroups, MenuRow } from './block-menu-rows.tsx';
import {
  listClassName,
  type MenuViewProps,
  SearchableMenu,
} from './block-menu-search.tsx';
import { useEditorMessages } from './editor-messages.tsx';

/** One level at a time, with a way back. */
export function SheetMenu({ menu, label, onAction }: MenuViewProps) {
  const { writing } = useEditorMessages();
  const [open, setOpen] = useState<string | null>(null);
  const page = menu
    .flat()
    .filter(isActionMenu)
    .find(({ id }) => `open:${id}` === open);
  const choose = (id: string) =>
    id.startsWith('open:') ? setOpen(id) : onAction(id);
  if (!page)
    return (
      <SearchableMenu menu={menu} label={label} onAction={choose}>
        {entryGroups(menu, label, (entry) => (
          <MenuRow entry={entry} />
        ))}
      </SearchableMenu>
    );
  return (
    <>
      <div className="flex shrink-0 items-center gap-1 border-b border-separator p-1.5">
        <Button
          isIconOnly
          variant="ghost"
          aria-label={writing.back}
          className="size-11 min-w-11 rounded-lg"
          onPress={() => setOpen(null)}
        >
          <ChevronLeft className="size-5 rtl:-scale-x-100" />
        </Button>
        <p className="text-base font-medium">{page.label}</p>
      </div>
      <Menu
        key={page.id}
        aria-label={page.label}
        autoFocus="first"
        className={listClassName}
        onAction={(key) => onAction(String(key))}
      >
        {actionSections(page.sections, page.label)}
      </Menu>
    </>
  );
}
