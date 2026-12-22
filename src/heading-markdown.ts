import { HEADING } from '@lexical/markdown';
import { $getEditor } from 'lexical';
import { chosenLevelsOf, offersBlock } from './heading-levels.ts';

/**
 * Typing `## ` makes a heading of an offered level. Without the setting every
 * level works, and import and paste always keep all six.
 */
export const headingTransformer: typeof HEADING = {
  ...HEADING,
  replace: (parent, children, match, isImport) => {
    const offered = chosenLevelsOf($getEditor());
    if (!isImport && offered && !offersBlock(`h${match[1].length}`, offered))
      return false;
    return HEADING.replace(parent, children, match, isImport);
  },
};
