# Parity with shadcn-editor

Snapshot taken 2026-12-11 against `htmujahid/shadcn-editor` at commit `b9a75f8` (2026-11-14)
and its `/examples` gallery. The numbers are counts from that checkout, not estimates.

## Baseline at the comparison date

| | shadcn-editor | heroui-editor |
| --- | --- | --- |
| Package source | 40,916 lines under `src/` | 9,592 lines under `src/` |
| Example gallery | 60 entries, each with its source in a dialog | 34 live examples with source, plus block demos on the docs pages |
| Custom document nodes | 17 | 9 (divider, image, media, equation, pull quote, region and lane, ruby, feedback) |
| UI base | shadcn/ui, Base UI, cmdk, KaTeX, yjs | HeroUI + React Aria, KaTeX |
| Theme | Tailwind class map plus a `theme.css` of custom classes | HeroUI tokens only, no stylesheet |
| Distribution | shadcn registry (`shadcn add`) | npm package for the core; shadcn registry for editable toolbar and free blocks |

## Current coverage

Compared on 2026-12-14 against all 60 titles in the [upstream gallery](https://github.com/htmujahid/shadcn-editor/blob/b9a75f8/src/pages/examples.tsx).
Each title appears once. The table compares the task a writer can perform and identifies
limits where behavior or scope differs. See the [local catalog](site/lib/example-catalog.ts)
for runnable examples.

| Reference examples | HeroUI Editor behavior |
| --- | --- |
| Rich Text, Floating Toolbar, Link, Text Format Basic, Text Format, History, Read Only | Formatting controls, link editing, selection toolbar, undo and redo, and read-only documents. |
| Alignment Basic, Alignment, Indent, Block Format, List, Check List, Nested List, Horizontal Rule, Tab Focus | Alignment and list commands share the document. Tab leaves ordinary paragraphs and navigates or indents structured blocks. |
| Font, Color, Clear | Font family, size, text and background color, and clearing styles. The font stacks come from the host theme. |
| Find & Replace, Word Count, Max Length | Search across marks, count words and graphemes, and highlight excess text without truncation. |
| Table, Image, Drag Drop Paste | Tables with movable column widths, merged cells, and rows and columns that can be moved, and image blocks that can be resized, captioned, aligned and linked. Local files use an image upload handler. Arbitrary attachments remain open. |
| Code, Markdown Shortcuts, Import & Export, Shortcuts | Prism highlighting, fenced code, formatting shortcuts and JSON, HTML and Markdown conversion. See [format limits](site/docs/markdown.mdx). |
| Columns, Card, Collapsible | Two or three columns, title and body, and expandable sections share one editor history. Column widths are fixed. |
| Emoji, Date & Time | Offline emoji picker, colon suggestions and local date/time dialog. These insert ordinary Unicode or ISO-style text. |
| Equation, Ruby | Editable LaTeX with lazy KaTeX MathML and editable readings above text. |
| Block Insert, Component Picker, Draggable Block, Context Menu | Insert menu, filtered slash list, optional block gutter with drag or keyboard movement, and right-click block actions. |
| Special Text, Hashtag | CSS highlights for bracketed placeholders and topics preserve the original text. They do not create entities or links. |
| Mention, Autocomplete | The host supplies people and phrases. Mentions keep IDs in Lexical JSON. Word completion uses a menu. |
| I18n, Speech to Text | React Aria locale and text direction, caller-supplied labels and optional browser dictation. No bundled language packs or voice commands. |
| YouTube, Twitter, Figma, Auto Embed, Auto Link | Optional click-to-load previews for supported HTTPS links in empty paragraphs. Web links work in prose and over selected text. |
| Pull Quote, Table of Contents | A distinct pull quote block and a toolbar outline of top-level headings. The outline stays outside the document. |
| Review, Poll | A five-star review and multiple-choice answers saved in the document. No user accounts or server tally. |
| AI (Core), AI (Vercel AI SDK), AI (TanStack AI), Chat, Comments | Anchored comment threads and reviewable suggestion markers work locally in the document JSON, with a deterministic mock AI demo. Provider-backed AI connections, chat sessions and a shared editing backend remain outside this build. |

## Implementation history

The notes below describe earlier milestones. The table above records the current scope.

Wave 1, all verified in a browser against the dev server:

- Check lists: `[] ` or `- [ ] ` input rule, toolbar and slash entries, HeroUI Checkbox
  markers, click and Space to toggle, `CHECK_LIST` Markdown round-trip.
- Block alignment and indentation: toolbar menu plus indent/outdent, stored on the element,
  and Tab/Shift+Tab inside list items only, so Tab keeps moving focus elsewhere.
- Code block language: `CodeNode.setLanguage` exposed through a toolbar menu.
- Word and character counts: `useDocumentStats` plus an opt-in `statusBar`.
- Markdown and HTML import/export: `importMarkdown`, `exportMarkdown`, `importHtml`,
  `exportHtml`. Live output examples now live in the content/state and Markdown guides.

Wave 2 closes the interaction gap:

- Block gutter: hover a block to insert below it, drag to reorder, or focus the grip and
  use Arrow Up / Arrow Down. `blockHandle` is opt-in because the gutter reserves inline
  space; the landing page and relevant docs demos enable it.

Wave 3 adds document blocks for tables and images.

- Tables support a header row, Tab navigation, row and column insertion and deletion,
  and header toggles. Column widths, merged cells and moving rows and columns came later. The slash menu defaults to three rows and three columns.
- Images support URL input, editable alt text, removal and an optional host upload handler
  for file selection, paste or drop. Drag resizing, captions, alignment, links and an
  image toolbar came on 2026-12-22.
- Both blocks support Lexical JSON, HTML and a limited Markdown representation.
  The package tests cover editing and conversion.

Wave 4 adds highlight, subscript, superscript and clear formatting in the toolbar.
The selection toolbar also provides highlight. Pasting one HTTP or HTTPS URL links
the selected words, or inserts a link at a plain caret. URLs inside pasted prose stay
plain text. Wave 6 adds detection while typing.

Wave 5 adds search and code tooling.

- Find and replace matches across inline marks, links, table cells and code blocks, and
  stops at block boundaries. Matches are painted with the CSS Custom Highlight API, so
  searching never edits the document or consumes an undo step. Replace all is one undo.
- Code blocks tokenize with Prism while typing, use HeroUI token classes for token colors,
  and expose a language label plus copy button in a header that is outside the serialized
  children. Copy keeps indentation and blank lines and excludes the header.

Wave 6 adds the first pass of authoring controls borrowed from the reference gallery.

- Text style: font size, text color and highlight color write inline styles on the
  characters. Sizes are rem-based and colors are HeroUI semantic tokens, so both follow
  the host theme; the empty option removes the declaration again.
- Pull quote: a separate block type with its own theme class, so the display treatment and
  the Markdown/HTML story stay explicit.
- Auto-link: a typed `http(s)` address becomes a link once it is closed with a space.
  Trailing prose punctuation and non-web schemes stay plain text, and pasted URLs keep
  their existing path.
- Outline: the toolbar lists top-level headings with their level and jumps the caret to
  the chosen one.

All four are covered by `bun test` (JSON round trips, block type reads, style removal,
outline order, link detection).

Wave 7 replaces the block-type string union with a registry and adds the first composite block.

- `block-registry.ts` describes every block once: id, label, icon, surface, create,
  transform or command, and how to recognise it. The block selector, slash menu, insert
  helpers and `readBlockType` all read that list, so adding a block no longer means editing
  five files.
- The registry records the editing surface. `inline` covers today's text blocks,
  `regions` covers a block with editable areas inside the same editor, and `nested`,
  `preview`, `custom` are declared but unused.
- `Two columns` is the first `regions` block: two Lexical elements in one document, Tab and
  Shift + Tab between them, Backspace kept inside the lane, JSON round trip with a lane
  property, and Markdown export as consecutive blocks.

## Document compatibility

- Existing two-lane JSON keeps the same shape. Other region blocks add a layout. Collapsible
  sections also save their open state. Markdown flattens regions in order.
- Set `extendedNodes={false}` for hosts that cannot store package-specific nodes. This
  omits pull quotes, regions, equations, embeds, ruby and feedback from the schema and
  their insert actions from menus. Host nodes still register. The base schema uses a separate
  clipboard namespace so pastes from the full editor can fall back to HTML or text.
- A third-party frame requires both the host's opt-in and the reader's click. Dictation
  requires a start action and lets the writer review the transcript before insertion.
- [The examples](site/examples) cover writing tools, a character limit, regions, media,
  equations, readings, feedback, and a right-to-left note. Their source is available in the gallery.

## Deliberate non-goals

- Copying shadcn/ui primitives. The editor stays on HeroUI so it inherits the host theme.
- License-gated dependencies. Anything that needs a token is out.
- Matching the gallery entry count. An example is only worth adding when the block or
  behavior behind it is real; a demo page for a stub would break the "claims match the
  build" rule in the README.
- A second theme layer. Alignment, indent, and code language are document properties and
  stay in Lexical JSON; they do not get parallel CSS classes.
