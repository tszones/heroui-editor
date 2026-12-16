import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

const people = [
  { id: 'design', name: 'Mina' },
  { id: 'engineering', name: 'Leo' },
];

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createTextNode('Ask [reviewer] to check the captions. #release')
      ),
      $createParagraphNode().append(
        $createTextNode('Type @, :wave or rel on the next line.')
      ),
      $createParagraphNode()
    );
}

export default function WritingTools() {
  return (
    <Editor
      ariaLabel="Release notes"
      className="h-64"
      seed={$seed}
      mentions={people}
      completions={['release notes', 'release checklist']}
      dictation
      textPatterns
      contextMenu
    />
  );
}
