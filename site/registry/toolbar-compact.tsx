'use client';

import { Button, Dropdown, Label } from '@heroui/react';
import {
  DocumentToolbar,
  EditorToggleButton,
  insertHorizontalRule,
  useAlignment,
  useBlockTypes,
  useDocumentToolbar,
  useEditorMessages,
} from 'heroui-editor';
import {
  Bold,
  Ellipsis,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  Minus,
  Search,
} from 'lucide-react';

const common = [
  ['bold', Bold],
  ['italic', Italic],
  ['heading-2', Heading2],
  ['bullet', List],
] as const;

/** Block types, alignment and inserts that have no button of their own. */
function MoreMenu() {
  const { commands, moreFormats } = useEditorMessages();
  const { editor, openFind, openImage, toggleLink } = useDocumentToolbar();
  const { apply, options } = useBlockTypes([
    'paragraph',
    'quote',
    'check',
    'number',
    'code',
  ]);
  const alignment = useAlignment();
  const actions = [
    ...options.map(({ id, label, icon }) => ({
      id,
      label,
      icon,
      run: () => apply(id),
    })),
    ...alignment.options.map(({ value, label, icon }) => ({
      id: value,
      label,
      icon,
      run: () => alignment.apply(value),
    })),
    { id: 'link', label: commands.link, icon: Link2, run: toggleLink },
    {
      id: 'image',
      label: commands.insertImage,
      icon: ImagePlus,
      run: openImage,
    },
    {
      id: 'divider',
      label: commands.divider,
      icon: Minus,
      run: () => insertHorizontalRule(editor),
    },
    { id: 'find', label: commands.findReplace, icon: Search, run: openFind },
  ].filter(({ run }) => run);
  return (
    <Dropdown>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={moreFormats.label}
        className="size-7 min-w-7 rounded-md"
      >
        <Ellipsis aria-hidden="true" className="size-4" />
      </Button>
      <Dropdown.Popover data-editor-overlay="" placement="bottom end">
        <Dropdown.Menu
          aria-label={moreFormats.label}
          className="max-h-80 gap-0"
          onAction={(key) => actions.find(({ id }) => id === key)?.run?.()}
        >
          {actions.map(({ id, label, icon: Icon }) => (
            <Dropdown.Item
              key={id}
              id={id}
              textValue={label}
              className="min-h-8 rounded-md py-1"
            >
              <Icon aria-hidden="true" className="size-4 text-muted" />
              <Label className="font-normal">{label}</Label>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

/** Four small buttons in the corner. The rest waits in one menu. */
export function CompactToolbar() {
  return (
    <DocumentToolbar className="flex items-center justify-end gap-0.5 px-2 pt-2 pointer-coarse:[&_button]:min-h-10 pointer-coarse:[&_button]:min-w-10">
      {common.map(([command, Icon]) => (
        <EditorToggleButton
          key={command}
          command={command}
          className="size-7! min-w-7! pointer-coarse:size-10! text-muted"
        >
          <Icon aria-hidden="true" className="size-4" />
        </EditorToggleButton>
      ))}
      <MoreMenu />
    </DocumentToolbar>
  );
}
