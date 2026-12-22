import { Input } from '@heroui/react';
import { defineBlock } from 'heroui-editor/extend';
import { CalendarDays } from 'lucide-react';

/** Fields before the text, the way somebody new to the editor writes them. */
export const event = defineBlock({
  type: 'event',
  label: 'Event',
  icon: CalendarDays,
  content: 'blocks',
  placeholder: 'Notes for this event',
  data: { title: '', date: '' },
  View: ({ data, update, children }) => (
    <section className="flex flex-col gap-2 rounded-xl bg-surface p-4">
      <Input
        aria-label="Event title"
        value={data.title}
        onChange={({ target }) => update({ title: target.value })}
      />
      <Input
        aria-label="Event date"
        type="date"
        value={data.date}
        onChange={({ target }) => update({ date: target.value })}
      />
      {children}
    </section>
  ),
  toText: ({ title, date }) => `${title} ${date}`.trim(),
  toMarkdown: ({ title, date }, text) => `### ${title} (${date})\n\n${text}`,
  fromText: { pattern: /EVENT: (.+)/, read: ([, title]) => ({ title }) },
});
