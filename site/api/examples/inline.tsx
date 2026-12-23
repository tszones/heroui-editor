import { Button, Input } from '@heroui/react';
import {
  defineInline,
  type InlineControlProps,
  type InlineDefinition,
  type InlineOptions,
  type InlinePanelProps,
  type InlineViewProps,
  insertInline,
} from 'heroui-editor/extend';
import type { LexicalEditor } from 'heroui-editor/runtime';
import { Hash } from 'lucide-react';

type Order = { number: string };

// #region defineInline InlineOptions InlineDefinition
const orderNumber: InlineOptions<Order> = {
  type: 'order',
  label: { en: 'Order', 'zh-CN': '订单' },
  icon: Hash,
  data: { number: '1001' },
  toText: ({ number }) => `#${number}`,
  fromText: (text) => ({ number: text.replace('#', '') }),
  View: OrderView,
  Panel: OrderPanel,
};
export const order: InlineDefinition<Order> = defineInline(orderNumber);
// #endregion

// #region InlineViewProps
function OrderView({ data }: InlineViewProps<Order>) {
  return <span className="font-mono">#{data.number}</span>;
}
// #endregion

// #region InlinePanelProps
function OrderPanel({ data, update, close }: InlinePanelProps<Order>) {
  return (
    <Input
      aria-label="Order number"
      value={data.number}
      onChange={(event) => update({ number: event.target.value })}
      onKeyDown={(event) => event.key === 'Enter' && close()}
    />
  );
}
// #endregion

// #region InlineControlProps
export function Tick({ data, update }: InlineControlProps<{ done: boolean }>) {
  return (
    <Button size="sm" onPress={() => update({ done: !data.done })}>
      {data.done ? 'Done' : 'Open'}
    </Button>
  );
}
// #endregion

// #region insertInline
export function OrderButton({ editor }: { editor: LexicalEditor }) {
  return (
    <Button onPress={() => insertInline(editor, order, { number: '2040' })}>
      Add order 2040
    </Button>
  );
}
// #endregion
