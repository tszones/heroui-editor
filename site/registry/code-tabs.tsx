'use client';

import { Button } from '@heroui/react';
import {
  BlockCaption,
  BlockStyleButton,
  type BlockStylePartProps,
  BlockStylePreview,
  type CodeBlockStyle,
  CodeLanguageMenu,
  type CodeTab,
  CopyCodeButton,
  codeLanguageLabel,
  useCodeTabs,
  useEditorEditable,
  useLocalizedText,
} from 'heroui-editor';
import { Plus, X } from 'lucide-react';
import type { KeyboardEvent, ReactNode } from 'react';

const words = {
  add: { en: 'Add tab', 'zh-CN': '添加标签' },
  name: { en: 'Tab name', 'zh-CN': '标签名' },
  remove: { en: 'Remove tab', 'zh-CN': '删除标签' },
  untitled: { en: 'Untitled', 'zh-CN': '未命名' },
};

type Select = ReturnType<typeof useCodeTabs>['select'];

function IconButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label={label}
      onPress={onPress}
      className="my-auto size-8 min-w-8 shrink-0 rounded-md text-muted"
    >
      {children}
    </Button>
  );
}

function moveFocus(event: KeyboardEvent<HTMLElement>) {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step || event.target instanceof HTMLInputElement) return;
  const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('button')];
  const index = tabs.indexOf(event.target as HTMLElement);
  if (index < 0) return;
  event.preventDefault();
  tabs.at((index + step) % tabs.length)?.focus();
}

function TabList({ tabs, select }: { tabs: CodeTab[]; select: Select }) {
  const text = useLocalizedText();
  const editable = useEditorEditable();
  const nameOf = ({ caption, language }: CodeTab) =>
    caption || (language ? codeLanguageLabel(language) : text(words.untitled));
  return (
    <div
      // While writing, the shown tab is a text field, which a tab list can't hold.
      role={editable ? 'group' : 'tablist'}
      onKeyDown={moveFocus}
      className="flex min-w-0 items-stretch overflow-x-auto [scrollbar-width:none]"
    >
      {tabs.map((tab) => (
        <div
          key={tab.key}
          className={`relative flex shrink-0 items-center ${
            tab.isActive
              ? 'text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-foreground'
              : ''
          }`}
        >
          {tab.isActive && editable ? (
            <BlockCaption
              blockKey={tab.key}
              label={text(words.name)}
              className="max-w-40 px-2.5 font-medium"
            />
          ) : (
            <button
              type="button"
              {...(editable
                ? null
                : { role: 'tab', 'aria-selected': tab.isActive })}
              onClick={() => select(tab.key)}
              className="h-7 max-w-40 cursor-pointer truncate rounded-md px-2.5 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus"
            >
              {nameOf(tab)}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/** One tab per code block. The shown one is renamed in place. */
function Header({ editor, blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  const editable = useEditorEditable();
  const { tabs, select, add, remove } = useCodeTabs(blockKey);
  const active = tabs.find(({ isActive }) => isActive);
  if (!active) return null;
  return (
    <div className="flex min-h-10 select-none items-stretch gap-1 border-b border-separator ps-2 pe-1.5 text-[0.8125rem] text-muted">
      <TabList tabs={tabs} select={select} />
      {editable ? (
        <IconButton label={text(words.add)} onPress={add}>
          <Plus aria-hidden="true" className="size-3.5" />
        </IconButton>
      ) : null}
      <span className="ms-auto flex shrink-0 items-center">
        <CodeLanguageMenu
          editor={editor}
          language={active.language}
          blockKey={active.key}
          className="text-muted max-sm:hidden"
        />
        {editable && tabs.length > 1 ? (
          <IconButton
            label={text(words.remove)}
            onPress={() => remove(active.key)}
          >
            <X aria-hidden="true" className="size-3.5" />
          </IconButton>
        ) : null}
        <BlockStyleButton blockKey={blockKey} />
        <CopyCodeButton compact blockKey={active.key} />
      </span>
    </div>
  );
}

export const tabsCode: CodeBlockStyle = {
  block: 'code',
  id: 'tabs',
  label: { en: 'Tabs', 'zh-CN': '多标签' },
  preview: (
    <BlockStylePreview>
      <rect x="1.75" y="1.75" width="42.5" height="26.5" rx="4" />
      <path d="M2 10.5h42" strokeOpacity=".4" />
      <path d="M7 6h7M18 6h6M28 6h6" strokeOpacity=".5" />
      <path d="M6 10.5h9" strokeWidth="2.5" />
      <path d="M8 16.5h22M8 22h14" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className: 'm-0! bg-transparent px-4 py-3 text-foreground',
  Header: null,
  group: {
    tabs: true,
    size: 2,
    className:
      'overflow-hidden rounded-xl border border-separator bg-surface-secondary',
    Header,
  },
};
