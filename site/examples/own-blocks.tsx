import { Editor } from 'heroui-editor';
import { useI18n } from '../i18n/provider.tsx';
import { poll } from '../registry/block-poll.tsx';
import { productCard } from '../registry/block-product.tsx';
import { ticket } from '../registry/block-ticket.tsx';

const extensions = [productCard, poll, ticket];

const words = {
  en: { ask: 'Where should we meet?', answers: ['Library', 'Café', 'Online'] },
  'zh-CN': { ask: '在哪里碰面？', answers: ['图书馆', '咖啡馆', '线上'] },
};

const paragraph = (text = '') => ({
  type: 'paragraph',
  version: 1,
  children: text ? [{ type: 'text', version: 1, text }] : [],
});

export default function OwnBlocksExample() {
  const { ask, answers } = words[useI18n().locale];
  const children = [
    { type: 'ticket', version: 1, id: 'TICKET-102' },
    {
      type: 'quick-poll',
      version: 1,
      options: answers,
      isMultiple: false,
      children: [paragraph(ask)],
    },
    paragraph(),
  ];
  return (
    <Editor
      extensions={extensions}
      blockHandle
      className="h-[28rem]"
      defaultValue={JSON.stringify({
        root: { type: 'root', version: 1, children },
      })}
    />
  );
}
