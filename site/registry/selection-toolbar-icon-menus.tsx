'use client';

import { Button, ListBox, Popover } from '@heroui/react';
import {
  EditorColorMenu,
  EditorToggleButton,
  SelectionCommentButton,
  SelectionLinkButton,
  SelectionToolbar,
  useAlignment,
  useBlockTypes,
  useEditorMessages,
} from 'heroui-editor';
import {
  Bold,
  ChevronDown,
  Code,
  IndentDecrease,
  IndentIncrease,
  Italic,
  type LucideIcon,
  Strikethrough,
  Underline,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';

const formats = [
  ['bold', Bold],
  ['strikethrough', Strikethrough],
  ['italic', Italic],
  ['underline', Underline],
  ['code', Code],
] as const;

interface Choice {
  id: string;
  label: string;
  icon: LucideIcon;
  isActive: boolean;
}

/** A grid of icons. Arrow keys move in both directions. */
function IconGrid({
  autoFocus,
  label,
  columns,
  choices,
  onChoose,
}: {
  autoFocus?: boolean;
  label: string;
  columns: string;
  choices: Choice[];
  onChoose: (id: string) => void;
}) {
  return (
    <ListBox
      aria-label={label}
      autoFocus={autoFocus}
      escapeKeyBehavior="none"
      layout="grid"
      selectionMode="single"
      className={`grid gap-1 p-0 ${columns}`}
      selectedKeys={choices.filter((c) => c.isActive).map((c) => c.id)}
      onSelectionChange={(keys) => {
        const [key] = keys;
        if (key) onChoose(String(key));
      }}
    >
      {choices.map(({ id, icon: Icon, label: name }) => (
        <ListBox.Item
          key={id}
          id={id}
          textValue={name}
          aria-label={name}
          className="mt-0! size-9 min-h-0 justify-center rounded-md p-0 data-[selected=true]:bg-accent-soft data-[selected=true]:text-foreground"
        >
          <Icon aria-hidden="true" className="size-4.5" />
        </ListBox.Item>
      ))}
    </ListBox>
  );
}

/** An icon with a small arrow that opens a panel. */
function IconMenu({
  icon,
  label,
  valueLabel,
  children,
}: {
  icon: ReactNode;
  label: string;
  valueLabel: string;
  children: (close: () => void) => ReactNode;
}) {
  const [isOpen, setOpen] = useState(false);
  return (
    <Popover isOpen={isOpen} onOpenChange={setOpen}>
      <Button
        size="sm"
        variant="ghost"
        aria-label={`${label}: ${valueLabel}`}
        className="min-w-0 gap-0.5 rounded-md px-1.5"
      >
        {icon}
        <ChevronDown aria-hidden="true" className="size-3! text-muted" />
      </Button>
      <Popover.Content
        data-editor-overlay=""
        placement="bottom start"
        className="rounded-xl"
      >
        <Popover.Dialog aria-label={label} className="flex gap-1 p-2">
          {children(() => setOpen(false))}
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}

function BlockMenu() {
  const { commands } = useEditorMessages();
  const { apply, current, isMixed, label, options } = useBlockTypes();
  const Icon = current.icon;
  return (
    <IconMenu
      label={commands.blockType}
      valueLabel={label}
      icon={isMixed ? '–' : <Icon aria-hidden="true" />}
    >
      {(close) => (
        <IconGrid
          autoFocus
          label={commands.blockType}
          columns="grid-cols-6"
          choices={options}
          onChoose={(id) => {
            apply(id);
            close();
          }}
        />
      )}
    </IconMenu>
  );
}

function AlignMenu() {
  const { commands } = useEditorMessages();
  const { apply, icon: Icon, indent, options, outdent } = useAlignment();
  const active = options.find(({ isActive }) => isActive);
  const steps = [
    [commands.outdent, IndentDecrease, outdent],
    [commands.indent, IndentIncrease, indent],
  ] as const;
  return (
    <IconMenu
      label={commands.alignment}
      valueLabel={active?.label ?? commands.defaultAlignment}
      icon={<Icon aria-hidden="true" />}
    >
      {(close) => (
        <>
          <IconGrid
            autoFocus
            label={commands.alignment}
            columns="grid-cols-4"
            choices={options.map((option) => ({ ...option, id: option.value }))}
            onChoose={(id) => {
              const choice = options.find(({ value }) => value === id);
              if (choice) apply(choice.value);
              close();
            }}
          />
          {steps.map(([name, StepIcon, run]) => (
            <Button
              key={name}
              isIconOnly
              variant="ghost"
              aria-label={name}
              className="size-9 min-w-9 rounded-md"
              onPress={run}
            >
              <StepIcon aria-hidden="true" className="rtl:-scale-x-100" />
            </Button>
          ))}
        </>
      )}
    </IconMenu>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-separator" />;
}

/** Icon groups. Block type, alignment and color each open a small panel. */
export function IconMenusSelectionToolbar({ start }: { start?: ReactNode }) {
  return (
    <SelectionToolbar
      data-editor-overlay=""
      align="start"
      className="rounded-lg border border-border bg-overlay p-0.5 text-overlay-foreground shadow-overlay [scrollbar-width:none] data-[view=tools]:overflow-x-auto"
    >
      {({ can }) => (
        <div className="flex items-center [&_button]:h-9">
          {start}
          {can.block ? <BlockMenu /> : null}
          {can.align ? <AlignMenu /> : null}
          {can.color ? <EditorColorMenu /> : null}
          {can.inline ? (
            <>
              <Divider />
              {formats.map(([command, Icon]) => (
                <EditorToggleButton key={command} command={command}>
                  <Icon aria-hidden="true" className="size-4" />
                </EditorToggleButton>
              ))}
              <Divider />
            </>
          ) : null}
          <SelectionLinkButton />
          <SelectionCommentButton />
        </div>
      )}
    </SelectionToolbar>
  );
}
