'use client';

import {
  type SlashMenuItem,
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
  TriggerMenuSection,
  useEditorMessages,
  useSlashMenu,
} from 'heroui-editor';

function Row({ item }: { item: SlashMenuItem }) {
  const Icon = item.icon;
  return (
    <TriggerMenuOption
      item={item}
      className="flex min-h-8 cursor-default items-center gap-2.5 rounded-md px-2 py-1 text-sm data-active:bg-default pointer-coarse:min-h-10"
    >
      <Icon aria-hidden="true" className="size-4 shrink-0 text-muted" />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      <kbd dir="auto" className="font-mono text-xs text-muted">
        {item.hint}
      </kbd>
    </TriggerMenuOption>
  );
}

const headingClassName = 'px-2 pt-2 pb-1 text-xs text-muted';

/** Named groups under a row of what was used last. A search shows one plain list. */
export function GroupedSlashMenu() {
  const { commands } = useEditorMessages();
  const { groups, items, query, recent } = useSlashMenu();
  return (
    <TriggerMenuPopover
      data-editor-overlay=""
      className="flex w-64 flex-col rounded-xl border border-separator bg-overlay text-overlay-foreground shadow-overlay"
    >
      <TriggerMenuList className="max-h-96 overflow-y-auto overscroll-contain p-1 [scrollbar-width:thin]">
        {query ? (
          items.map((item) => <Row key={item.id} item={item} />)
        ) : (
          <>
            {recent.length > 0 ? (
              <TriggerMenuSection
                label={commands.recentBlocks}
                labelClassName={`${headingClassName} col-span-4`}
                className="grid grid-cols-4 gap-1 border-b border-separator pb-1.5"
              >
                {recent.slice(0, 4).map((item) => (
                  <TriggerMenuOption
                    key={item.id}
                    item={item}
                    aria-label={item.label}
                    className="grid h-10 place-items-center rounded-md data-active:bg-default"
                  >
                    <item.icon aria-hidden="true" className="size-5" />
                  </TriggerMenuOption>
                ))}
              </TriggerMenuSection>
            ) : null}
            {groups.map((group) => (
              <TriggerMenuSection
                key={group.id}
                label={group.label}
                labelClassName={headingClassName}
              >
                {group.items.map((item) => (
                  <Row key={item.id} item={item} />
                ))}
              </TriggerMenuSection>
            ))}
          </>
        )}
      </TriggerMenuList>
    </TriggerMenuPopover>
  );
}
