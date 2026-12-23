'use client';

import { Button, Calendar } from '@heroui/react';
import { type CalendarDate, parseDate } from '@internationalized/date';
import {
  defineInline,
  type InlinePanelProps,
  type InlineViewProps,
  localizedText,
} from 'heroui-editor/extend';
import { CalendarClock, CalendarDays, CalendarRange } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import {
  fullDate,
  leftIn,
  nextMonday,
  now,
  readDate,
  shortDate,
  suggestDates,
} from './inline-date-words';
import { PanelEnd } from './inline-panel';

type Look = 'day' | 'full' | 'due';

interface DateData {
  /** For example `2026-12-25`. */
  date: string;
  look: Look;
}

const words = {
  date: { en: 'Date', 'zh-CN': '日期' },
  nextWeek: { en: 'Next Monday', 'zh-CN': '下周一' },
};
const looks = [
  {
    value: 'day',
    label: { en: 'Today, Friday', 'zh-CN': '今天、周五' },
    icon: CalendarDays,
  },
  {
    value: 'full',
    label: { en: 'Full date', 'zh-CN': '完整日期' },
    icon: CalendarRange,
  },
  {
    value: 'due',
    label: { en: 'Days left', 'zh-CN': '剩余天数' },
    icon: CalendarClock,
  },
] as const;

/** Looks again after midnight, for a page that stays open. */
function watchDay(notify: () => void) {
  const timer = setInterval(notify, 60_000);
  document.addEventListener('visibilitychange', notify);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', notify);
  };
}
/** Null on a server, which does not know what day it is for the reader. */
const useDay = () =>
  useSyncExternalStore(
    watchDay,
    () => now().toString(),
    () => null
  );

function DateView({ data, lang }: InlineViewProps<DateData>) {
  const day = useDay();
  const date = readDate(data.date);
  if (!date) return <span>{data.date}</span>;
  const current = day === null ? null : parseDate(day);
  if (data.look === 'full' || !current)
    return (
      <span className="underline decoration-separator-tertiary decoration-1 underline-offset-4">
        {fullDate(date, lang)}
      </span>
    );
  const days = date.compare(current);
  const isLate = days < 0;
  if (data.look === 'due')
    return (
      <span
        title={fullDate(date, lang)}
        className={`inline-block rounded-md px-1.5 py-0.5 text-[0.875em] leading-tight whitespace-nowrap font-medium ${
          isLate
            ? 'bg-danger-soft text-danger-soft-foreground'
            : days < 3
              ? 'bg-warning-soft text-warning-soft-foreground'
              : 'bg-default text-default-foreground'
        }`}
      >
        {leftIn(lang)(days)}
      </span>
    );
  return (
    <span
      title={fullDate(date, lang)}
      className={`whitespace-nowrap ${isLate ? 'text-danger-soft-foreground' : ''}`}
    >
      <CalendarDays
        aria-hidden="true"
        className={`me-1 inline size-[0.95em] align-[-0.1em] ${isLate ? '' : 'text-muted'}`}
      />
      {shortDate(date, days, lang, current.year)}
    </span>
  );
}

function DatePanel(props: InlinePanelProps<DateData>) {
  const { data, lang, update, remove, close } = props;
  const text = (value: Record<string, string>) => localizedText(value, lang);
  const choose = (date: CalendarDate) => {
    update({ date: date.toString() });
    close();
  };
  const current = now();
  const quick = [
    { name: shortDate(current, 0, lang, 0), date: current },
    { name: shortDate(current, 1, lang, 0), date: current.add({ days: 1 }) },
    { name: text(words.nextWeek), date: nextMonday(current) },
  ];
  return (
    <div className="flex flex-col gap-2">
      <Calendar
        autoFocus
        aria-label={text(words.date)}
        value={readDate(data.date)}
        onChange={choose}
      >
        <Calendar.Header>
          <Calendar.NavButton slot="previous" />
          <Calendar.Heading />
          <Calendar.NavButton slot="next" />
        </Calendar.Header>
        <Calendar.Grid>
          <Calendar.GridHeader>
            {(name) => <Calendar.HeaderCell>{name}</Calendar.HeaderCell>}
          </Calendar.GridHeader>
          <Calendar.GridBody>
            {(date) => <Calendar.Cell date={date} />}
          </Calendar.GridBody>
        </Calendar.Grid>
      </Calendar>
      <div className="flex flex-wrap gap-1">
        {quick.map(({ name, date }) => (
          <Button
            key={name}
            size="sm"
            variant="tertiary"
            className="capitalize"
            onPress={() => choose(date)}
          >
            {name}
          </Button>
        ))}
      </div>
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

/** A date in a sentence, from the slash menu or after `@`. */
export const date = defineInline<DateData>({
  type: 'date',
  label: words.date,
  icon: CalendarDays,
  keywords: ['date', 'day', 'due', '日期', '今天', '截止'],
  data: { date: '', look: 'day' },
  start: () => ({ date: now().toString() }),
  toText: ({ date: text }) => text,
  fromText: (text) => (readDate(text) ? { date: text } : null),
  toName: ({ date: text, look }, lang) => {
    const value = readDate(text);
    if (!value) return text;
    const current = now();
    const days = value.compare(current);
    const isCounted = look === 'due' || (days < 0 && look === 'day');
    const full = fullDate(value, lang);
    // The words on the screen are in the name, for people who speak to click.
    const seen = shortDate(value, days, lang, current.year);
    const day = look !== 'day' || full.includes(seen) ? '' : `${seen}, `;
    return `${day}${full}${isCounted ? `, ${leftIn(lang)(days)}` : ''}`;
  },
  View: DateView,
  Panel: DatePanel,
  suggest: suggestDates,
});
