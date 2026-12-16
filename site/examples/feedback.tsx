import { $createFeedbackNode, Editor } from 'heroui-editor';
import { $createParagraphNode, $getRoot } from 'lexical';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createFeedbackNode({
        kind: 'poll',
        text: 'Which draft should we publish?',
        options: ['The photo essay', 'The interview'],
        selected: ['The interview'],
      }),
      $createFeedbackNode({
        kind: 'review',
        text: 'The opening paragraph draws me in.',
        rating: 4,
      }),
      $createParagraphNode()
    );
}

export default function FeedbackExample() {
  return <Editor seed={$seed} ariaLabel="Draft feedback" className="h-96" />;
}
