import { Button } from '@heroui/react';
import { Editor } from 'heroui-editor';
import {
  BlockChoice,
  type BlockChoiceOption,
  type BlockChoiceProps,
  type BlockHtmlProps,
  type BlockParts,
  type BlockToolbarProps,
  defineBlock,
} from 'heroui-editor/extend';
import { LayoutGrid, List, MessageCircleQuestion } from 'lucide-react';

type Look = 'list' | 'cards';
type Questions = { look: Look };

// #region BlockHtmlProps
export function Question({ parts, children, index }: BlockHtmlProps<object>) {
  // Writers get the text in one piece, readers get a question to open.
  if (!parts) return <div>{children}</div>;
  return (
    <details open={index === 0}>
      <summary>{parts.title}</summary>
      {parts.body}
    </details>
  );
}
// #endregion

// #region BlockParts
export function Answer({ title, body }: BlockParts) {
  return (
    <section>
      {title}
      {body ?? <p>No answer yet</p>}
    </section>
  );
}
// #endregion

// #region BlockToolbarProps
function Tools({ data, update, addItem }: BlockToolbarProps<Questions>) {
  return (
    <>
      <LookChoice value={data.look} onChange={(look) => update({ look })} />
      <Button size="sm" variant="ghost" onPress={addItem}>
        Add question
      </Button>
    </>
  );
}
// #endregion

// #region BlockChoice BlockChoiceProps BlockChoiceOption
const looks: BlockChoiceOption<Look>[] = [
  { value: 'list', label: 'List', icon: List },
  { value: 'cards', label: 'Cards', icon: LayoutGrid },
];

function LookChoice(props: Pick<BlockChoiceProps<Look>, 'value' | 'onChange'>) {
  return <BlockChoice label="Look" options={looks} {...props} />;
}
// #endregion

const question = defineBlock({
  type: 'shop-question',
  label: 'Question',
  icon: MessageCircleQuestion,
  content: 'blocks',
  title: 'Question',
  placeholder: 'Answer',
  data: {},
  View: Question,
  toHtml: Question,
});

const questions = defineBlock<Questions>({
  type: 'shop-questions',
  label: 'Questions',
  icon: MessageCircleQuestion,
  content: 'items',
  item: question,
  data: { look: 'list' },
  contentClassName: ({ data }) =>
    data.look === 'cards' ? 'grid gap-3 sm:grid-cols-2' : undefined,
  View: ({ children }) => children,
  Toolbar: Tools,
});

const extensions = [questions];
export const page = <Editor extensions={extensions} />;
