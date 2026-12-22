import { Button, Checkbox, Label } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import {
  $createTextNode,
  $getNodeByKey,
  HISTORY_PUSH_TAG,
  type NodeKey,
} from 'lexical';
import { Pencil, Star } from 'lucide-react';
import { useState } from 'react';
import { AnnotationDialog } from './annotation-dialog.tsx';
import {
  $createRubyNode,
  FeedbackNode,
  RubyNode,
} from './annotation-nodes.tsx';
import { type Entry, type Feedback, toggleVote } from './annotations.ts';
import { emptyCheckboxBorder } from './checklist-checkbox-visual.tsx';
import { useEditorMessages } from './editor-messages.tsx';

function PollOption({
  label,
  selected,
  disabled,
  toggle,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  toggle: () => void;
}) {
  return (
    <Checkbox isSelected={selected} isDisabled={disabled} onChange={toggle}>
      <Checkbox.Content>
        <Checkbox.Control
          className={selected ? undefined : emptyCheckboxBorder}
        >
          <Checkbox.Indicator />
        </Checkbox.Control>
        <Label className="wrap-anywhere">{label}</Label>
      </Checkbox.Content>
    </Checkbox>
  );
}

function FeedbackView({
  item,
  update,
  edit,
}: {
  item: Feedback;
  update: (item: Feedback) => void;
  edit: () => void;
}) {
  const editable = useLexicalEditable();
  const { writing } = useEditorMessages();
  return (
    <div className="my-3 flex flex-col gap-2 rounded-lg border border-separator bg-surface-secondary/40 p-3">
      <div className="flex items-start justify-between gap-2">
        <span className="whitespace-pre-wrap font-medium wrap-anywhere">
          {item.text}
        </span>
        {editable && (
          <Button
            size="sm"
            isIconOnly
            variant="ghost"
            aria-label={writing.edit + ' ' + writing[item.kind]}
            onPress={edit}
          >
            <Pencil className="size-4" />
          </Button>
        )}
      </div>
      {item.kind === 'poll' ? (
        item.options.map((label) => (
          <PollOption
            key={label}
            label={label}
            selected={item.selected.includes(label)}
            disabled={!editable}
            toggle={() => update(toggleVote(item, label))}
          />
        ))
      ) : (
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <Button
              key={value}
              variant="ghost"
              size="sm"
              isIconOnly
              isDisabled={!editable}
              aria-label={writing.rating + ' ' + value + '/5'}
              aria-pressed={item.rating === value}
              onPress={() =>
                update({ ...item, rating: item.rating === value ? 0 : value })
              }
            >
              <Star
                className={
                  item.rating >= value
                    ? 'size-4 fill-current text-warning'
                    : 'size-4 text-muted'
                }
              />
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnnotationView({
  item,
  nodeKey,
}: {
  item: Entry;
  nodeKey: NodeKey;
}) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const edit = () => setOpen(true);
  const update = (value?: Entry) => {
    close();
    if (!editor.isEditable()) return;
    editor.update(
      () => {
        const node = $getNodeByKey(nodeKey);
        if (node instanceof RubyNode && item.kind === 'ruby') {
          if (!value) node.replace($createTextNode(item.text));
          else if (value.kind === 'ruby')
            node.replace($createRubyNode(value.text, value.reading));
        } else if (node instanceof FeedbackNode) {
          if (!value) node.remove();
          else if (value.kind !== 'ruby') node.setFeedback(value);
        }
      },
      { tag: HISTORY_PUSH_TAG }
    );
  };
  const ruby = item.kind === 'ruby' && (
    <ruby>
      {item.text}
      <rt>{item.reading}</rt>
    </ruby>
  );
  return (
    <>
      {item.kind === 'ruby' ? (
        editable ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onPress={edit}
            className="inline-block h-auto min-w-0 whitespace-normal rounded-md px-0 py-0 align-baseline font-normal text-inherit hover:bg-default focus-visible:outline-focus [font-size:inherit] [font-weight:inherit] [line-height:inherit]"
          >
            {ruby}
          </Button>
        ) : (
          ruby
        )
      ) : (
        <FeedbackView item={item} update={update} edit={edit} />
      )}
      {editable && open && (
        <AnnotationDialog
          initial={item}
          kind={item.kind}
          save={update}
          close={close}
          remove={() => update()}
        />
      )}
    </>
  );
}
