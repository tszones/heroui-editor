import {
  Label,
  NumberField,
  Popover,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
} from '@heroui/react';
import { $getNodeByKey, type LexicalEditor, type NodeKey } from 'lexical';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import type { ListNumbering } from './list-numbering.ts';
import {
  $getListNumbering,
  $numberedListOf,
  type ListNumberingChange,
  type ListNumberingInfo,
  setListNumbering,
} from './list-numbering-commands.ts';
import { switchBorder } from './switch-border.ts';

const styles = [
  { id: '1', sample: '1 2 3', name: 'numbers' },
  { id: 'a', sample: 'a b c', name: 'lowerLetters' },
  { id: 'A', sample: 'A B C', name: 'upperLetters' },
  { id: 'i', sample: 'i ii iii', name: 'lowerRoman' },
  { id: 'I', sample: 'I II III', name: 'upperRoman' },
  { id: '(1)', sample: '（1）', name: 'parentheses' },
  { id: '一', sample: '一、', name: 'chinese' },
  { id: 'levels', sample: '1 a i', name: 'levels' },
] as const satisfies { id: ListNumbering; sample: string; name: string }[];

type OpenList = ListNumberingInfo & { key: NodeKey };

/** The list as it is now. JSON, because a store compares by identity. */
function useList(editor: LexicalEditor, nodeKey: NodeKey): OpenList | null {
  const subscribe = useCallback(
    (notify: () => void) => editor.registerUpdateListener(notify),
    [editor]
  );
  const json = useSyncExternalStore(subscribe, () =>
    editor.getEditorState().read(() => {
      const list = $numberedListOf($getNodeByKey(nodeKey));
      return JSON.stringify(
        list && { key: list.getKey(), ...$getListNumbering(list) }
      );
    })
  );
  return JSON.parse(json);
}

function StyleButtons({
  value,
  onChange,
}: {
  value: ListNumbering;
  onChange: (style: ListNumbering) => void;
}) {
  const { list: copy } = useEditorMessages();
  return (
    <ToggleButtonGroup
      aria-label={copy.style}
      size="sm"
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[value]}
      onSelectionChange={([style]) => onChange(style as ListNumbering)}
    >
      {styles.map(({ id, sample, name }) => (
        <ToggleButton key={id} id={id} aria-label={copy[name]}>
          {sample}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

export default function ListNumberingPanel({
  editor,
  nodeKey,
  onClose,
}: {
  editor: LexicalEditor;
  /** The list, or a node in it to open next to. */
  nodeKey: NodeKey;
  onClose: () => void;
}) {
  const { list: copy } = useEditorMessages();
  const anchor = useMemo(
    () => ({ current: editor.getElementByKey(nodeKey) }),
    [editor, nodeKey]
  );
  const list = useList(editor, nodeKey);
  if (!list) return null;
  const change = (next: ListNumberingChange) =>
    setListNumbering(editor, list.key, next);
  return (
    <Popover.Content
      data-editor-overlay=""
      triggerRef={anchor}
      isOpen
      placement="bottom start"
      // HeroUI adds these itself only inside a `Popover` with a trigger.
      className="popover max-w-[calc(100vw-1.5rem)]"
      onOpenChange={(open) => {
        if (open) return;
        onClose();
        editor.focus();
      }}
    >
      <Popover.Dialog
        aria-label={copy.numbering}
        className="popover__dialog flex flex-col gap-4"
      >
        <StyleButtons
          value={list.style}
          onChange={(style) => change({ style })}
        />
        {list.canContinue ? (
          <Switch
            isSelected={list.continued}
            onChange={(continued) => change({ continued })}
          >
            <Switch.Content>
              <span>{copy.continue}</span>
              <Switch.Control className={switchBorder}>
                <Switch.Thumb />
              </Switch.Control>
            </Switch.Content>
          </Switch>
        ) : null}
        <NumberField
          minValue={/^[ai]$/i.test(list.style) ? 1 : 0}
          value={list.start}
          isDisabled={list.canContinue && list.continued}
          onChange={(start) => {
            if (Number.isInteger(start)) change({ start });
          }}
        >
          <Label>{copy.start}</Label>
          <NumberField.Group>
            <NumberField.DecrementButton className="w-9" />
            <NumberField.Input className="px-0 text-center tabular-nums" />
            <NumberField.IncrementButton className="w-9" />
          </NumberField.Group>
        </NumberField>
      </Popover.Dialog>
    </Popover.Content>
  );
}
