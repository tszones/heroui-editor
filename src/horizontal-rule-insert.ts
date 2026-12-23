import { $createHorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { $insertAboveEmptyLine, $insertBlock } from './block-split.ts';

export function $insertDivider(): void {
  const rule = $createHorizontalRuleNode();
  if (!$insertAboveEmptyLine(rule)) $insertBlock(rule);
}
