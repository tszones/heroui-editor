import {
  $createCalloutNode,
  $createEmbedNode,
  $createEmptyCallout,
  $createEquationNode,
  $createFeedbackNode,
  $createImageNode,
  $createPullQuoteNode,
  $createRubyNode,
  $createSplitBlockNode,
  $escapeLaneStart,
  $getMentionId,
  $isCalloutNode,
  $isPullQuoteNode,
  $moveBetweenLanes,
  $splitLanes,
  $splitLaneText,
  CalloutNode,
  EmbedNode,
  EquationNode,
  type Feedback,
  FeedbackNode,
  ImageNode,
  type Poll,
  PullQuoteNode,
  type RegionLayout,
  type Review,
  type Ruby,
  RubyNode,
  registerSplitBlock,
  type SerializedImageNode,
  SplitBlockNode,
  SplitLaneNode,
} from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getNodeByKey,
  $getRoot,
  $insertNodes,
  type LexicalNode,
} from 'heroui-editor/runtime';
import { editor, key, show } from './your-app.ts';

export function createBlocks() {
  // #region $createImageNode ImageNode SerializedImageNode
  editor.update(() => {
    const image = $createImageNode({ src: '/team.jpg', altText: 'The team' });
    $getRoot().append(image);
  });
  const isImage = (node: LexicalNode) => node instanceof ImageNode;
  const address = ({ src }: SerializedImageNode) => src;
  // #endregion
  // #region $createEmbedNode EmbedNode
  editor.update(() => {
    $getRoot().append($createEmbedNode('https://youtu.be/jNQXAC9IVRw'));
  });
  const isEmbed = (node: LexicalNode) => node instanceof EmbedNode;
  // #endregion
  // #region $createEquationNode EquationNode
  editor.update(() => $getRoot().append($createEquationNode('e^{i\\pi} = -1')));
  const isEquation = (node: LexicalNode) => node instanceof EquationNode;
  // #endregion
  // #region $createPullQuoteNode $isPullQuoteNode PullQuoteNode
  editor.update(() => {
    const quote = $createPullQuoteNode().append(
      $createTextNode('Less is more.')
    );
    $getRoot().append(quote);
    show([$isPullQuoteNode(quote), quote instanceof PullQuoteNode]);
  });
  // #endregion
  // #region $createCalloutNode $isCalloutNode CalloutNode SerializedCalloutNode
  editor.update(() => {
    const note = $createCalloutNode('warning').append($createParagraphNode());
    $getRoot().append(note);
    if ($isCalloutNode(note)) note.setIcon('bell');
    show(note instanceof CalloutNode);
  });
  // #endregion
  // #region $createEmptyCallout
  editor.update(() => $getRoot().append($createEmptyCallout()));
  // #endregion
  return [isImage, address, isEmbed, isEquation];
}

export function createColumns() {
  // #region $createSplitBlockNode SplitBlockNode RegionLayout
  const layout: RegionLayout = 'columns';
  editor.update(() => {
    const columns: SplitBlockNode = $createSplitBlockNode(layout);
    $getRoot().append(columns);
    columns.setLaneCount(3);
  });
  // #endregion
  // #region $splitLanes SplitLaneNode
  const lanes = editor.read(() => {
    const block = $getNodeByKey(key);
    return block instanceof SplitBlockNode ? $splitLanes(block) : [];
  });
  const isLane = (node: LexicalNode) => node instanceof SplitLaneNode;
  // #endregion
  // #region $splitLaneText
  editor.read(() => {
    const block = $getNodeByKey(key);
    if (block instanceof SplitBlockNode) show($splitLaneText(block));
  });
  // #endregion
  // #region $moveBetweenLanes
  editor.update(() => $moveBetweenLanes('next'));
  // #endregion
  // #region $escapeLaneStart
  editor.update(() => $escapeLaneStart());
  // #endregion
  // #region registerSplitBlock
  const stop = registerSplitBlock(editor);
  // #endregion
  return [lanes, isLane, stop];
}

export function createWords() {
  // #region $createRubyNode RubyNode Ruby
  const word: Ruby = { kind: 'ruby', text: '漢字', reading: 'かんじ' };
  editor.update(() => $insertNodes([$createRubyNode(word.text, word.reading)]));
  const isRuby = (node: LexicalNode) => node instanceof RubyNode;
  // #endregion
  // #region $createFeedbackNode FeedbackNode Feedback Poll Review
  const poll: Poll = {
    kind: 'poll',
    text: 'Lunch?',
    options: ['Soup', 'Salad'],
    selected: [],
  };
  const review: Review = { kind: 'review', text: 'Great trip', rating: 5 };
  editor.update(() => {
    for (const data of [poll, review] satisfies Feedback[])
      $getRoot().append($createFeedbackNode(data));
  });
  const isFeedback = (node: LexicalNode) => node instanceof FeedbackNode;
  // #endregion
  // #region $getMentionId
  const people = editor.read(() =>
    $getRoot()
      .getAllTextNodes()
      .flatMap((node) => $getMentionId(node) ?? [])
  );
  // #endregion
  return [isRuby, isFeedback, people];
}
