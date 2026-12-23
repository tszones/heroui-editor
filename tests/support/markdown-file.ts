/** A file that is opened in the editor, changed and saved again. */
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  type LexicalNode,
} from 'lexical';
import { importMarkdown } from '../../src/document-io.ts';
import { exportEditedMarkdown } from '../../src/markdown-edited.ts';
import { createHeadless } from './headless-editor.ts';

export const editor = createHeadless();

/** Opens a file, changes the document and saves. */
export function save(
  source: string,
  $change?: (blocks: LexicalNode[]) => void
) {
  importMarkdown(editor, source, { frontMatter: false });
  if ($change)
    editor.update(() => $change($getRoot().getChildren()), { discrete: true });
  return exportEditedMarkdown(editor, source);
}
/** Replaces words, also inside lists and tables. */
export const swap = (from: string, to: string) => () => {
  const node = $getRoot()
    .getAllTextNodes()
    .find((text) => text.getTextContent().includes(from));
  if (!node) throw new Error(`No text with ${from}`);
  node.setTextContent(node.getTextContent().replace(from, to));
};
export const paragraph = (text: string) =>
  $createParagraphNode().append($createTextNode(text));

export const guide = `---
title: "Setup"   # shown in the menu
tags: [a,  b]
---

Setup guide
===========

A line with _emphasis_, __strong__ words and a [link][docs].
The second line of the same paragraph \\
and another.
* one
* two
    * inside

    * loose

1. first
1. second
1. third


| Name   | Size |
|--------|-----:|
| 名前    |    1 |
| b      |   20 |

[docs]: ./docs/index.md  "The docs"

<!-- keep: this -->
<details><summary>More</summary>

    indented code

</details>

\`\`\` js {1,3}
const a = [1,2];

* not a list
\`\`\`

中文段落，_强调_的字，还有[链接][docs]。
第二行没有空格。

***

> quoted
>lines[^1]

[^1]: A note.

[unused]: https://example.com

`;
