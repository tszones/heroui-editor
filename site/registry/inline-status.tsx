'use client';

import { Chip, Input, ListBox } from '@heroui/react';
import {
  defineInline,
  type InlinePanelProps,
  type InlineViewProps,
  localizedText,
} from 'heroui-editor/extend';
import {
  CircleCheck,
  CircleDot,
  CircleDotDashed,
  CircleSmall,
  Tag,
} from 'lucide-react';
import { useState } from 'react';
import { ColorPicker, inks, type Tone, tones } from './inline-colors';
import { PanelEnd } from './inline-panel';
import { canAdd, statuses } from './inline-statuses';

type Look = 'tag' | 'dot' | 'icon';

interface StatusData {
  /** Id of one of `statuses`, or empty for one a writer added. */
  status: string;
  /** Its name when it was chosen, for plain text and for own statuses. */
  name: string;
  tone: Tone;
  look: Look;
}

const words = {
  add: { en: 'New status', 'zh-CN': '新的状态' },
  status: { en: 'Status', 'zh-CN': '状态' },
};
const looks = [
  { value: 'tag', label: { en: 'Label', 'zh-CN': '标签' }, icon: Tag },
  {
    value: 'dot',
    label: { en: 'Dot and text', 'zh-CN': '圆点加文字' },
    icon: CircleSmall,
  },
  {
    value: 'icon',
    label: { en: 'Icon only', 'zh-CN': '只有图标' },
    icon: CircleCheck,
  },
] as const;
const optionOf = (id: string) => statuses.find((option) => option.id === id);
const nameOf = ({ status, name }: StatusData, lang: string): string => {
  const option = optionOf(status);
  return option ? localizedText(option.name, lang) : name;
};
const fillOf = (tone: Tone) =>
  tones.find(({ id }) => id === tone)?.fill ?? 'bg-muted';

function StatusView({ data, lang }: InlineViewProps<StatusData>) {
  const name = nameOf(data, lang);
  const Icon = optionOf(data.status)?.icon ?? CircleDot;
  if (data.look === 'icon')
    return (
      <span title={name} className={inks[data.tone]}>
        <Icon
          aria-hidden="true"
          className="inline size-[1.15em] align-[-0.2em]"
        />
      </span>
    );
  if (data.look === 'dot')
    return (
      <span className="whitespace-nowrap">
        <span
          className={`me-1.5 inline-block size-2 rounded-full align-[0.08em] ${fillOf(data.tone)}`}
        />
        {name}
      </span>
    );
  return (
    // The middle of the letters around it, whatever their size.
    <span className="relative bottom-[0.1em]">
      <Chip
        color={data.tone}
        variant={data.tone === 'default' ? 'secondary' : 'soft'}
        size="sm"
        className="align-middle tracking-normal"
      >
        {name}
      </Chip>
    </span>
  );
}

/** Every status to choose from: yours, and those added in this document. */
function choicesOf(all: readonly StatusData[]) {
  const own = new Map(
    all
      .filter(({ status, name }) => !optionOf(status) && name)
      .map((data) => [data.name, data.tone])
  );
  return [
    ...statuses.map(({ id, tone, icon }) => ({ id, name: '', tone, icon })),
    ...Array.from(own, ([name, tone]) => ({
      id: '',
      name,
      tone,
      icon: CircleDot,
    })),
  ];
}

function StatusPanel(props: InlinePanelProps<StatusData>) {
  const { data, lang, others, update, remove, close } = props;
  const [draft, setDraft] = useState('');
  const text = (value: Record<string, string>) => localizedText(value, lang);
  const choices = choicesOf([...others, data]);
  const keyOf = (status: string, name: string) => status || `own:${name}`;
  return (
    <div className="flex w-52 flex-col pointer-coarse:w-68 gap-2">
      <ListBox
        aria-label={text(words.status)}
        autoFocus
        className="max-h-60 overflow-y-auto"
        selectionMode="single"
        selectedKeys={[keyOf(data.status, data.name)]}
        disallowEmptySelection
        onSelectionChange={(keys) => {
          const [key] = keys;
          const chosen = choices.find(
            ({ id, name }) => keyOf(id, name) === key
          );
          if (!chosen) return;
          const { id: status, tone } = chosen;
          const option = optionOf(status);
          const name = option ? text(option.name) : chosen.name;
          update({ status, name, tone });
          close();
        }}
      >
        {choices.map(({ id, name, tone, icon: Icon }) => {
          const option = optionOf(id);
          const label = option ? text(option.name) : name;
          return (
            <ListBox.Item
              key={keyOf(id, name)}
              id={keyOf(id, name)}
              textValue={label}
            >
              <Icon
                aria-hidden="true"
                className={`size-4 shrink-0 ${inks[tone]}`}
              />
              <span className="min-w-0 flex-1 truncate">{label}</span>
              <ListBox.ItemIndicator />
            </ListBox.Item>
          );
        })}
      </ListBox>
      {canAdd ? (
        <Input
          aria-label={text(words.add)}
          placeholder={text(words.add)}
          value={draft}
          maxLength={40}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            const name = draft.trim();
            if (event.key !== 'Enter' || event.nativeEvent.isComposing || !name)
              return;
            event.preventDefault();
            update({ status: '', name, tone: data.tone });
            close();
          }}
        />
      ) : null}
      <ColorPicker
        tone={data.tone}
        lang={lang}
        onChange={(tone) => update({ tone })}
      />
      <PanelEnd
        look={data.look}
        looks={looks}
        lang={lang}
        onChange={(look) => update({ look })}
        onRemove={remove}
      />
    </div>
  );
}

/** A status in a sentence. Click it to choose another one. */
export const status = defineInline<StatusData>({
  type: 'status',
  label: words.status,
  icon: CircleDotDashed,
  keywords: ['status', 'state', 'tag', '状态', '标签'],
  data: {
    status: statuses[0].id,
    name: '',
    tone: statuses[0].tone,
    look: 'tag',
  },
  start: (lang) => ({ name: localizedText(statuses[0].name, lang) }),
  toText: (data) => data.name || nameOf(data, 'en'),
  toName: nameOf,
  fromText: (name) => {
    const option = statuses.find((entry) =>
      Object.values(entry.name).includes(name)
    );
    return option
      ? { status: option.id, name, tone: option.tone }
      : { status: '', name };
  },
  View: StatusView,
  Panel: StatusPanel,
});
