import { Description, Header, Label, Menu, Separator } from '@heroui/react';
import { Ban, Check, ChevronRight } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import {
  type BlockAction,
  type BlockActionMenu,
  type BlockActionSection,
  type BlockMenuEntry,
  isActionMenu,
} from './block-menu-model.ts';

const rowClassName =
  'min-h-8 gap-2.5 rounded-lg px-2 py-1 text-sm data-[focused=true]:bg-default data-[focus-visible=true]:ring-1 data-[focus-visible=true]:ring-accent/25 data-[focus-visible=true]:ring-inset data-[focus-visible=true]:ring-offset-0 max-sm:min-h-11! max-sm:[&_[data-slot=label]]:text-base';

function ActionIcon({ action }: { action: BlockAction }) {
  const Icon = action.icon;
  if (action.color === undefined)
    return (
      <Icon
        className={`size-4 shrink-0 ${action.isDanger ? 'text-danger' : 'text-muted'}`}
      />
    );
  const isText = action.id.startsWith('text:');
  return (
    <span
      aria-hidden
      className="grid size-5 shrink-0 place-items-center rounded-md border border-separator text-xs font-semibold"
      style={
        isText
          ? { color: action.color || undefined }
          : { background: action.color || undefined }
      }
    >
      {isText ? (
        'A'
      ) : action.color ? null : (
        <Ban className="size-3 text-muted" />
      )}
    </span>
  );
}

function ActionRow({ action }: { action: BlockAction }) {
  return (
    <Menu.Item
      id={action.id}
      textValue={action.name ?? action.label}
      aria-label={action.name ?? action.label}
      variant={action.isDanger ? 'danger' : 'default'}
      className={rowClassName}
    >
      <ActionIcon action={action} />
      <Label className="flex-1">{action.label}</Label>
      {action.isActive ? (
        <Check className="size-4 shrink-0 text-accent" />
      ) : action.shortcut ? (
        <Description className="shrink-0 text-xs text-muted max-sm:hidden">
          <kbd dir="ltr" className="font-sans">
            {action.shortcut}
          </kbd>
        </Description>
      ) : null}
    </Menu.Item>
  );
}

/** Sections of rows. A row that is on is announced as the chosen one. */
export function actionSections(sections: BlockActionSection[], label: string) {
  return sections.map(({ label: heading, actions, isToggles }, index) => {
    const active = actions.filter(({ isActive }) => isActive);
    const single = actions.some(({ isActive }) => isActive !== undefined);
    return (
      <Fragment key={heading ?? actions[0]?.id}>
        {index > 0 ? <Separator className="my-1" /> : null}
        <Menu.Section
          aria-label={heading ? undefined : label}
          selectionMode={isToggles ? 'multiple' : single ? 'single' : 'none'}
          selectedKeys={active.map(({ id }) => id)}
        >
          {heading ? (
            <Header className="px-2 pt-1.5 pb-1 text-xs font-medium text-muted">
              {heading}
            </Header>
          ) : null}
          {actions.map((action) => (
            <ActionRow key={action.id} action={action} />
          ))}
        </Menu.Section>
      </Fragment>
    );
  });
}

export function MenuRow({ entry }: { entry: BlockActionMenu }) {
  const Icon = entry.icon;
  return (
    <Menu.Item
      id={`open:${entry.id}`}
      textValue={entry.label}
      className={rowClassName}
    >
      <Icon className="size-4 shrink-0 text-muted" />
      <Label className="flex-1">{entry.label}</Label>
      <ChevronRight className="size-4 shrink-0 text-muted rtl:-scale-x-100" />
    </Menu.Item>
  );
}

/** Rows that are on or off by themselves, such as a header row. */
function togglesOf(entries: BlockMenuEntry[]) {
  const actions = entries.filter(
    (entry): entry is BlockAction => !isActionMenu(entry)
  );
  if (!actions.some(({ isActive }) => isActive !== undefined)) return {};
  return {
    selectionMode: 'multiple' as const,
    selectedKeys: actions.flatMap(({ id, isActive }) => (isActive ? [id] : [])),
  };
}

/** The first level of the menu. `openRow` shows a row that has more actions. */
export function entryGroups(
  menu: BlockMenuEntry[][],
  label: string,
  openRow: (entry: BlockActionMenu) => ReactNode
): ReactNode {
  return menu.map((entries, index) => (
    <Fragment key={entries[0].id}>
      {index > 0 ? <Separator className="my-1" /> : null}
      <Menu.Section aria-label={label} {...togglesOf(entries)}>
        {entries.map((entry) =>
          isActionMenu(entry) ? (
            <Fragment key={entry.id}>{openRow(entry)}</Fragment>
          ) : (
            <ActionRow key={entry.id} action={entry} />
          )
        )}
      </Menu.Section>
    </Fragment>
  ));
}
