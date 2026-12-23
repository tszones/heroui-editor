import {
  $createSplitBlockNode,
  $splitLanes,
  Editor,
  type RegionLayout,
} from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
} from 'heroui-editor/runtime';

function $regions(layout: RegionLayout, values: string[]) {
  const block = $createSplitBlockNode(layout);
  $splitLanes(block).forEach((lane, i) => {
    lane
      .clear()
      .append($createParagraphNode().append($createTextNode(values[i])));
  });
  return block;
}

function $seed() {
  $getRoot()
    .clear()
    .append(
      $regions('card', [
        'Review the release notes',
        'Check that each change links back to its issue.',
      ]),
      $regions('columns', ['Draft', 'Review', 'Publish']),
      $regions('collapsible', [
        'What needs a second pass?',
        'The mobile layout and the keyboard shortcuts.',
      ]),
      $createParagraphNode()
    );
}

export default function Regions() {
  return <Editor seed={$seed} blockHandle contextMenu className="h-96" />;
}
