import { Editor } from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
} from 'heroui-editor/runtime';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createTextNode('Bold').toggleFormat('bold'),
        $createTextNode(', '),
        $createTextNode('italic').toggleFormat('italic'),
        $createTextNode(', '),
        $createTextNode('underline').toggleFormat('underline'),
        $createTextNode(', '),
        $createTextNode('strikethrough').toggleFormat('strikethrough'),
        $createTextNode(', and '),
        $createTextNode('inline code').toggleFormat('code'),
        $createTextNode('. Select any text to change its format.')
      ),
      $createParagraphNode().append(
        $createTextNode('Use '),
        $createTextNode('More formatting').toggleFormat('highlight'),
        $createTextNode(' for H'),
        $createTextNode('2').toggleFormat('subscript'),
        $createTextNode('O and m'),
        $createTextNode('2').toggleFormat('superscript'),
        $createTextNode('.')
      )
    );
}

export default function InlineFormatsExample() {
  return <Editor seed={$seed} className="h-56" />;
}
