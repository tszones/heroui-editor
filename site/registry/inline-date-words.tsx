import {
  type CalendarDate,
  getLocalTimeZone,
  parseDate,
  today,
} from '@internationalized/date';

/** What a countdown says. `count` is never below one. */
const left: Record<string, (days: number) => string> = {
  en: (days) =>
    days === 0
      ? 'Due today'
      : `${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} ${days < 0 ? 'overdue' : 'left'}`,
  zh: (days) =>
    days === 0 ? '今天到期' : days < 0 ? `过期 ${-days} 天` : `还剩 ${days} 天`,
};
export const leftIn = (lang: string) => left[lang.split('-')[0]] ?? left.en;

export function readDate(text: string): CalendarDate | null {
  try {
    return parseDate(text);
  } catch {
    return null;
  }
}
export const now = () => today(getLocalTimeZone());

const write = (
  date: CalendarDate,
  lang: string,
  options: Intl.DateTimeFormatOptions
) =>
  new Intl.DateTimeFormat(lang, { ...options, timeZone: 'UTC' }).format(
    date.toDate('UTC')
  );
export const fullDate = (date: CalendarDate, lang: string) =>
  write(date, lang, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  });

/** Today, Friday, or December 25. */
export function shortDate(
  date: CalendarDate,
  days: number,
  lang: string,
  year: number
) {
  if (Math.abs(days) < 2)
    return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(
      days,
      'day'
    );
  if (days > 0 && days < 7)
    return write(date, lang, {
      weekday: lang.startsWith('zh') ? 'short' : 'long',
    });
  return write(date, lang, {
    month: 'long',
    day: 'numeric',
    ...(date.year !== year && { year: 'numeric' }),
  });
}

export const nextMonday = (date: CalendarDate) => {
  const weekday = date.toDate('UTC').getUTCDay();
  return date.add({ days: (8 - weekday) % 7 || 7 });
};

/** `12-25`, `2026-12-25`, `12月25日`. A day that is over is one of next year. */
function typedDate(query: string, current: CalendarDate): CalendarDate | null {
  const found = /^(?:(\d{4})[-年])?(\d{1,2})[-月](\d{1,2})日?$/.exec(query);
  if (!found) return null;
  const [, year, month, day] = found;
  const inYear = (value: number) =>
    readDate(`${value}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`);
  if (year) return inYear(Number(year));
  const date = inYear(current.year);
  return date && date.compare(current) < 0 ? inYear(current.year + 1) : date;
}

/** Today, tomorrow and the next days by name, for the menu after `@`. */
export function suggestDates(query: string, lang: string) {
  const current = now();
  const typed = typedDate(query, current);
  const days = typed
    ? [typed]
    : Array.from({ length: 7 }, (_, days) => current.add({ days }));
  const search = query.toLowerCase();
  return days
    .map((date, index) => {
      const name = shortDate(date, typed ? 99 : index, lang, current.year);
      const english = shortDate(date, typed ? 99 : index, 'en', current.year);
      const day = write(date, lang, { month: 'long', day: 'numeric' });
      return {
        label: typed ? fullDate(date, lang) : `${name} · ${day}`,
        search: `${name} ${day} ${english}`.toLowerCase(),
        data: { date: date.toString() },
      };
    })
    .filter((item, index) =>
      typed ? true : search ? item.search.includes(search) : index < 2
    )
    .map(({ label, data }) => ({ label, data }));
}
