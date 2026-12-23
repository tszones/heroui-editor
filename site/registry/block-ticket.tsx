'use client';

import { Chip } from '@heroui/react';
import {
  type BlockViewProps,
  defineBlock,
  useLocalizedText,
} from 'heroui-editor/extend';
import { Ticket } from 'lucide-react';

const words = {
  done: { en: 'Done', 'zh-CN': '已完成' },
  open: { en: 'Open', 'zh-CN': '处理中' },
};

/** Sample tickets. Look the number up in your own system instead. */
const tickets: Record<string, { title: string; status: 'open' | 'done' }> = {
  'TICKET-101': { title: 'Paste from Word keeps lists', status: 'done' },
  'TICKET-102': { title: 'Search in long documents', status: 'open' },
};

const linkOf = (id: string) =>
  `https://example.com/tickets/${encodeURIComponent(id)}`;

function TicketView({ data, isSelected }: BlockViewProps<{ id: string }>) {
  const text = useLocalizedText();
  const ticket = tickets[data.id];
  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bg-surface px-3 py-2.5 text-sm text-surface-foreground ${isSelected ? 'border-accent' : 'border-separator'}`}
    >
      <Ticket aria-hidden="true" className="size-4 shrink-0 text-muted" />
      <a
        href={linkOf(data.id)}
        className="shrink-0 font-medium leading-6 underline underline-offset-4"
      >
        {data.id}
      </a>
      <span className="min-w-32 flex-1 truncate text-muted">
        {ticket?.title}
      </span>
      {ticket ? (
        <Chip
          size="sm"
          color={ticket.status === 'done' ? 'success' : 'warning'}
        >
          {text(words[ticket.status])}
        </Chip>
      ) : null}
    </div>
  );
}

/** Type TICKET-101 on a line of its own, then a space or Enter. */
export const ticket = defineBlock({
  type: 'ticket',
  label: { en: 'Ticket', 'zh-CN': '工单' },
  icon: Ticket,
  data: { id: 'TICKET-101' },
  className: 'my-2',
  View: TicketView,
  fromText: {
    pattern: /TICKET-\d+/,
    read: ([id]) => ({ id }),
  },
  toMarkdown: ({ id }) => id,
  toText: ({ id }) => id,
  toHtml: ({ data }) => <a href={linkOf(data.id)}>{data.id}</a>,
});
