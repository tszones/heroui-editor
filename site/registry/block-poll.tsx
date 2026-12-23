'use client';

import { Button, Input } from '@heroui/react';
import {
  type BlockViewProps,
  defineBlock,
  useLocalizedText,
} from 'heroui-editor/extend';
import { ChartBar, Check, Plus, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';

interface PollData {
  options: string[];
  isMultiple: boolean;
}

const words = {
  add: { en: 'Add option', 'zh-CN': '添加选项' },
  many: { en: 'Several answers', 'zh-CN': '可以多选' },
  one: { en: 'One answer', 'zh-CN': '单选' },
  option: { en: 'Option', 'zh-CN': '选项' },
  remove: { en: 'Remove option', 'zh-CN': '删除选项' },
  vote: { en: 'Vote', 'zh-CN': '投票' },
  voted: { en: 'Thanks for voting', 'zh-CN': '已投票' },
};

function EditOptions({ data, update }: BlockViewProps<PollData>) {
  const text = useLocalizedText();
  const { options } = data;
  const rename = (index: number, value: string) =>
    update({
      options: options.map((option, at) => (at === index ? value : option)),
    });
  const remove = (index: number) =>
    update({ options: options.filter((_, at) => at !== index) });
  return (
    <div className="flex flex-col items-start gap-2">
      {options.map((option, index) => (
        <div key={index} className="flex w-full items-center gap-1">
          <Input
            aria-label={`${text(words.option)} ${index + 1}`}
            placeholder={`${text(words.option)} ${index + 1}`}
            value={option}
            onChange={({ target }) => rename(index, target.value)}
            className="min-w-0 flex-1"
          />
          {options.length > 2 ? (
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label={`${text(words.remove)} ${index + 1}`}
              onPress={() => remove(index)}
              className="text-muted pointer-coarse:size-11"
            >
              <X aria-hidden="true" className="size-4" />
            </Button>
          ) : null}
        </div>
      ))}
      <Button
        size="sm"
        variant="ghost"
        onPress={() => update({ options: [...options, ''] })}
        className="-ms-2 text-muted pointer-coarse:min-h-11"
      >
        <Plus aria-hidden="true" className="size-4" />
        {text(words.add)}
      </Button>
    </div>
  );
}

function VoteOptions({ data }: BlockViewProps<PollData>) {
  const text = useLocalizedText();
  const [chosen, setChosen] = useState<readonly number[]>([]);
  const [hasVoted, setVoted] = useState(false);
  const toggle = (index: number) => {
    if (!data.isMultiple) setChosen([index]);
    else if (chosen.includes(index))
      setChosen(chosen.filter((item) => item !== index));
    else setChosen([...chosen, index]);
  };
  return (
    <div className="flex flex-col items-start gap-2">
      {data.options.map((option, index) => {
        const isChosen = chosen.includes(index);
        return (
          <Button
            key={index}
            fullWidth
            variant="outline"
            isDisabled={hasVoted}
            aria-pressed={isChosen}
            onPress={() => toggle(index)}
            className={`justify-between whitespace-normal text-start pointer-coarse:min-h-11 ${isChosen ? 'border-accent bg-accent-soft text-accent-soft-foreground' : ''}`}
          >
            {option || `${text(words.option)} ${index + 1}`}
            <Check
              aria-hidden="true"
              className={`size-4 shrink-0 ${isChosen ? '' : 'invisible'}`}
            />
          </Button>
        );
      })}
      {/* Send `chosen` to your server here. */}
      <Button
        size="sm"
        isDisabled={hasVoted || chosen.length === 0}
        onPress={() => setVoted(true)}
        className="pointer-coarse:min-h-11"
      >
        {text(hasVoted ? words.voted : words.vote)}
      </Button>
    </div>
  );
}

function PollView(props: BlockViewProps<PollData>): ReactNode {
  // Someone else may have written the document. This shows one line instead.
  if (props.data.options.some((option) => typeof option !== 'string'))
    throw new TypeError('Every option has to be text.');
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-separator bg-surface p-4 text-surface-foreground">
      <div className="font-medium">{props.children}</div>
      {props.isEditable ? (
        <EditOptions {...props} />
      ) : (
        <VoteOptions {...props} />
      )}
    </div>
  );
}

/** A question the writer types like any text, with answers below it. */
export const poll = defineBlock<PollData>({
  type: 'quick-poll',
  label: { en: 'Quick poll', 'zh-CN': '快速投票' },
  icon: ChartBar,
  keywords: ['vote', 'survey', '问卷'],
  content: 'text',
  placeholder: { en: 'Ask a question', 'zh-CN': '写下问题' },
  data: { options: ['', ''], isMultiple: false },
  View: PollView,
  Settings({ data, update }) {
    const text = useLocalizedText();
    return (
      <div className="flex gap-2">
        {[false, true].map((isMultiple) => (
          <Button
            key={String(isMultiple)}
            fullWidth
            size="sm"
            variant={data.isMultiple === isMultiple ? 'secondary' : 'ghost'}
            aria-pressed={data.isMultiple === isMultiple}
            onPress={() => update({ isMultiple })}
          >
            {text(isMultiple ? words.many : words.one)}
          </Button>
        ))}
      </div>
    );
  },
  toText: ({ options }) => options.filter(Boolean).join('\n'),
  toHtml: ({ data, children }) => (
    <>
      {children}
      <ul>
        {data.options.map((option, index) => (
          <li key={index}>{option}</li>
        ))}
      </ul>
    </>
  ),
});
