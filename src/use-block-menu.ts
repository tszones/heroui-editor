import { useLocale } from '@heroui/react';
import type { BaseSelection } from 'lexical';
import { useContext, useMemo } from 'react';
import { readBlockFacts } from './block-facts.ts';
import { type BlockMenuEntry, blockMenu } from './block-menu-model.ts';
import { type BlockActionTarget, runBlockAction } from './block-run.ts';
import { getBlockSelection } from './block-selection.ts';
import { supportsBlock } from './block-support.ts';
import { definedSpecs } from './defined-specs.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { isFormatAllowed } from './format-access.ts';
import { HeadingLevels, offersBlock } from './heading-levels.ts';
import { BuiltInImageContext } from './image-insert.tsx';
import { useApplePlatform } from './platform.ts';
import { useEditorComposer } from './use-editor-instance.ts';

export interface BlockMenuState {
  /** Groups of actions. Search them with `searchBlockMenu`. */
  menu: BlockMenuEntry[][];
  run: (id: string) => void;
}

/** The actions for some blocks, for a menu with a look of its own. */
export function useBlockMenu(
  { keys, link }: Pick<BlockActionTarget, 'keys' | 'link'>,
  onImage: (selection: BaseSelection | null) => void
): BlockMenuState {
  const editor = useEditorComposer();
  const messages = useEditorMessages();
  const { locale } = useLocale();
  const image = useContext(BuiltInImageContext);
  const levels = useContext(HeadingLevels);
  const apple = useApplePlatform();
  const menu = useMemo(
    () =>
      blockMenu({
        messages,
        facts: readBlockFacts(editor, keys),
        apple,
        locale,
        supports: (id) => supportsBlock(editor, id) && offersBlock(id, levels),
        allows: (id) => isFormatAllowed(editor, id),
        image,
        own: definedSpecs(editor),
        link: link !== undefined,
        selected: getBlockSelection(editor).length > 0,
      }),
    [apple, editor, image, keys, levels, link, locale, messages]
  );
  return {
    menu,
    run: (id) => runBlockAction(editor, { keys, link, onImage }, id),
  };
}
