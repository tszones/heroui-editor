import { $createEmbedNode, Editor } from 'heroui-editor';
import { $createParagraphNode, $getRoot } from 'lexical';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createEmbedNode('https://youtu.be/M7lc1UVf-VE'),
      $createParagraphNode()
    );
}

export default function Embeds() {
  return (
    <Editor ariaLabel="Media notes" className="h-80" seed={$seed} embeds />
  );
}
