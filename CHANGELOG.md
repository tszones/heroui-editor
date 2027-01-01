# Changelog

## Unreleased

- If table totals fail to load, you can retry without losing your edits. If the page itself cannot open, it offers a reload button after checking for missing files.
- Once the language list loads in the mobile menu or the desktop header, reopening it in either place shows the choices immediately.
- Undo now restores the full selection when you use a formatting shortcut immediately after extending it with Shift and an arrow key.
- The editor loads code controls when the first code block appears. You can keep typing and retry a failed download without reloading the page.
- In the default editor, swipe from a checklist box to scroll without ticking it.
- Tap a checklist box again right away to undo a mistaken tap, even if the item moved.
- After you click a checklist box, Space toggles it again and leaves the text unchanged.
- In the two-column checklist, each item appears under the heading that matches its checkbox. The groups stack on narrow screens.

## 0.12.2

- Type `···` or `···js` in an empty paragraph and press Space or Enter to start a code block, even while the editor is loading.
- Chinese punctuation works with enabled Markdown shortcuts in Editor and BlockEditor. A space after `>`, `＞` or `》` starts a quote. Enter keeps the character and starts a new paragraph.
- The editor leaves candidate keys to the input method. Search commands in English, Simplified Chinese or Traditional Chinese without changing the interface language.

## 0.12.1

- The README on npm now states that the core is MIT-licensed and free, and that HeroUI
  Editor Pro is a separate, optional one-time page editor; it is not HeroUI Pro.
- A checklist item is now an ordinary list entry, and a checkbox inside it holds the item's
  text and checked state, so screen readers hear a checkbox in a list. When the box has
  focus it shows its focus ring; Space toggles the item, Up and Down move between items,
  and Escape returns to the text.
- The button that shows an equation reads "Equation: ..." from its text for screen readers
  instead of an `aria-label`, and the drawn formula is hidden from them.
- The npm package asks for `mermaid` `^11.17.2`, up from `^11.16.1`.

## 0.12.0

### Added

- `exportEditedMarkdown(editor, original)` is for a Markdown file that already exists, for
  example in git. It returns the file with the changes made in the editor: a block nobody
  changed keeps its exact text, and so do empty lines, front matter, the address lines of
  links, and what the editor has no block for. In a changed list, table or paragraph only
  the changed lines are written again.
- `importMarkdown(editor, source, { frontMatter: false })` leaves the settings at the top of a
  file out of the text. `exportEditedMarkdown` writes them back.
- Numbered lists have `(1)`, `一、` and a style that changes with every level (`1.`, `a.`,
  `i.`). Typing `(1) `, `一、 ` or `a. ` starts one, and HTML, Markdown and
  `DocumentReader` keep the style and the first number.
- Footnotes: insert a small number in a sentence and the notes follow at the end of the
  text or beside it. Hovering shows a note, a click goes between the number and its
  note, and deleting one numbers the rest again. `[^1]` and `[^1]: note` keep them in
  Markdown, and `DocumentReader` needs no editor for them.
- `/` opens the insert menu after a space as well: in the middle of a sentence, in lists,
  headings, quotes, collapsible sections and table cells. The sentence stays whole and the
  block goes below it. `and/or`, dates and addresses open nothing.
- Emoji have names in Arabic, French, German, Japanese, Korean, Portuguese and Spanish,
  in the menus and in search. An editor downloads the names of its language when the emoji
  menu first opens.
- Control Shift 0 to 6 set text and headings on Windows and Linux too. On German, French,
  Spanish and Portuguese keyboards Control and Alt type signs, so the menus show these keys
  in those languages.

### Changed

- The README shows three new moving pictures: typing a slash and dragging a block,
  pasting from Word, and pictures side by side.
- Undo takes back a sentence at a time. With a Chinese, Japanese or Korean input method it
  used to take back one word: 187 characters took 123 presses and take 9 now.

### Fixed

- Pictures and attachments dropped or pasted while the page was still loading were lost
  without a message. They now go in where you dropped them, however slow the connection
  is, and you can keep writing meanwhile.
- A picture and an attachment dropped together no longer leave an empty line between
  them.
- Moving the only line out of a callout takes the callout away instead of leaving an
  empty one, and the block handle no longer covers the callout's icon.
- On tablets and phones the block handle takes a finger that lands beside its dots.
- On an iPhone the toolbar above the keyboard no longer slips under Safari's
  address bar when the keyboard pushes the page up a little. Undo, redo and the
  list buttons were covered.
- Markdown and HTML with a link to `docs/setup.md` keep it. It became
  `https://docs/setup.md`, which leads nowhere.
- Markdown with a picture beside the file, `![](img/plan.png)`, shows a picture. It was text.
- Markdown from other tools: titles over a line of `===` or `---`, dividers such as `***`,
  tables without the outer bars or with rows that end early, a space before the language of
  a code block, and formulas with `$$` on lines of their own.
- Every shortcut works on keyboards without Latin letters, such as Arabic. Link, inline code,
  strikethrough, redo, find and the block menu did nothing there.
- With a Korean keyboard the slash, emoji and mention menus stay open and follow every letter.
  They closed until the syllable was confirmed. With a Japanese one `；` opens the slash
  menu, and `@` finds people after a word that ends in `ー`.
- A colon after a space, as French has it, no longer opens the emoji list before a letter
  follows. Enter put an emoji there.
- Control / opens the block menu with the `/` of your keyboard. On German and Spanish ones it
  was the key for `-`, which also makes the page smaller.
- An accent typed over a selected picture, table or code goes into the caption or text with its
  letter. The accent was lost.
- Pasting text or inserting a block in an empty chart, picture or block of your
  own keeps it and the data in it. The first line of pasted text becomes its
  title or caption, and the rest goes below.
- Charts read numbers written with a decimal comma, a currency or percent sign,
  or a minus sign, such as `1,5`, `$1,234.50` or `−5`.

## 0.11.0

- Writers can drop a Word document into the editor, paste it or choose it from the
  menus, with `wordFiles` from `heroui-editor/word`.
- Status, date, progress and rating stand in a sentence, and `defineInline` makes your
  own.
- Typing in a table of 300 rows takes about half as long, and a table can have 2,000
  rows.
- Enter, undo and shortcuts work after React hid the editor and showed it again, and
  Escape in a small field no longer closes the dialog around the editor.
- `formats` and `markdownOnly` limit what people can use, for example to what Markdown
  can store.

### Added

- A table of contents to copy, with three looks: indented, numbered, and in a row. It follows
  the headings, marks the section on the screen, and works in `DocumentReader` without the
  editor. Markdown gets a list of links. `defineContents` is for a look of your own.
- The link field finds headings of the document, so words can link to a section. The link stays
  right when the heading is renamed. `searchSections` lists the headings for a link panel of
  your own.
- `heroui-editor/runtime` also has `LinkExtension` and `configExtension`, to change how
  links work.
- `formats` on `Editor` lists the formats people can use, as `blocks` does for blocks:
  the toolbars, menus, shortcuts and paste follow it. `formatIds` has every name.
- `markdownOnly` is for apps that store Markdown. `<Editor {...markdownOnly} />` offers
  only what is still there after the document is saved as Markdown and opened again.
- `heroui-editor/runtime` has what the examples take from Lexical: `ContentEditable`,
  `LexicalExtensionComposer` and `defineExtension` for a layout of your own,
  `$createHeadingNode`, `$createQuoteNode`, `$createListNode`, `$createListItemNode` and
  `$createCodeNode` for `seed`, and `$create`, `createState`, `$getState`, `$setState`,
  `TextNode` and `ParagraphNode` for nodes of your own. `$isHeadingNode`, `$isQuoteNode`,
  `$isListNode`, `$isListItemNode` and `$isCodeNode` are for code that reads a document.
  `$convertFromMarkdownString` and `$convertToMarkdownString` are for Markdown rules you
  changed yourself, `$setBlocksType` for block buttons of your own.
- `heroui-editor/word`: put `wordFiles()` in `extensions` and writers can drop a
  Word document into the editor, paste it, or choose it from the menus. The
  reader is downloaded with the first file.
- `defineCommand` takes `accept`, so a command can open files that are chosen,
  dropped or pasted. In `run`, `files` has them, `insertDocument` adds a saved
  document, and `notice` tells the writer what is going on.
- Status, date, progress and rating to put in a sentence, a list or a table cell, one
  command each to copy, with three looks. Insert them from the slash menu, and dates after `@` too.
  Editors that do not import them stay the same size.
- `defineInline` makes your own, and `insertInline` puts one at the caret.
- With such an extension, `/` opens a menu in the middle of a sentence as well. It lists only
  what can stand there.

### Changed

- The first download is smaller again: 279 instead of 316 KB in a Vite app, gzip and
  without React, and 199 instead of 235 KB when the app already uses HeroUI.
- Moving the caret, undo and selecting everything redraw only the toolbar buttons
  that change. The phone toolbar is built on touch screens only.
- The editor no longer loads Lexical's second HTML importer, which it never used.
  An extension that builds on `herouiEditorExtension` and reads `ListExtension`,
  `TableExtension`, `LinkExtension`, `CodeExtension` or `RichTextExtension`, or
  pastes through `ClipboardDOMImportExtension`, now names them in its own
  `dependencies`.
- An app that calls Lexical's `$generateHtmlFromNodes` itself, without `exportHtml`, gets
  plain elements until the editor has loaded its writing part. `exportHtml` is complete at
  any time.
- Large tables keep up: in a table of 300 rows, typing takes about half as long as
  before and scrolling is smoother. Pasting 1,000 rows is faster, too.
- `insertTable` and the insert dialog take up to 2,000 rows instead of 100. A table
  from imported HTML with more than 100 rows is no longer left out, and more rows
  can be added to one that has 100.
- Every example in the docs imports Lexical from `heroui-editor/runtime`. They used to
  import `lexical` and fail in a project that has another version of it installed.
- `toolbar="compact"` also has the block type menu, both lists and quote. They
  fit on one row of a phone together with bold, italic and link.
- Pressing a list button of the toolbar again turns the list back into text.
- The docs recommend `exportHtmlSource` for saving HTML: without class names, a short
  notice takes about a sixth of the space.
- Tab in the last cell of a table adds a row. It used to leave the table, and the next
  words ended up below it.
- Enter in the title of a card or section goes to the text below it, together with what
  is behind the caret. It used to add a second line to the title.
- An image pasted over a selected one takes its place. It used to be added as another one.

### Fixed

- Ctrl+K right after leaving selected words opens the link field and keeps it
  open. Now and then it closed at once and took the caret with it.
- What is pasted while the editor is still loading goes where it was pasted, and the
  caret stays where you are writing by then. Before, it landed at the caret, even in
  another paragraph, or pulled the caret out of another field.
- On a phone a word is no longer written twice when the colors of a code block
  arrive while you are writing it.
- Dragging a column edge in the card styles of a table, for example
  `table-card-wall`, no longer causes an error. Cards have no column widths, so
  the edge and the width entries of the menu are not offered there.
- The editor did not start in a project that has another version of `@lexical/react` and
  installs with npm or bun: `Multiple extensions registered with name
  @lexical/html/CoreImport`. This works from Lexical 0.47 on. For older ones the message
  says what to do.
- `heroui-editor doctor` names the empty placeholder package first, before the other
  packages that are missing.
- The first `importHtml` after the editor opened split a code block in two: an empty one
  with the language, and the code without it.
- `imageToolbar` with an `ImageToolbar` of your own failed on the server with
  `ResizeObserver is not defined`.
- A click beside or between blocks, such as a table, a card, a chart or a callout, puts
  the caret into the closest text. It could jump to the start of the document.
- Numbered steps go on counting below a picture, code or another block, and follow when a
  step is added above. So does a typed `3. ` below a list of two.
- The undo and redo buttons keep working after the toolbar was hidden or moved, for
  example to full screen. They stayed gray until the next edit.
- The down arrow leaves a code block that has nothing below it.
- Terminal output pasted into a code block leaves the caret at its end, and no empty line
  above it.
- Several paragraphs pasted into a column, a card or a section stay paragraphs. They
  became one line.
- Closing find without a match stays where you read. It used to go back to the caret, even
  after **Replace all**.
- **Replace all** stays where you read. It used to scroll to the first match.
- Closing the menu of a block or a table far from the caret leaves you there. It used to
  jump back to the caret.
- After a block was selected, a click in the margin puts the caret back into the text.
- A new code block at the bottom edge shows its caret. Its header pushed the caret out of
  sight.
- Setting `fullscreen` on an open editor keeps the caret and the place in the document.
- Three clicks select a paragraph right above a callout. They selected nothing.
- Enter in a pull quote goes on below it, and Backspace at its start turns it into a
  paragraph.
- A divider from the `/` menu leaves no empty line above it.
- After React hid an editor and showed it again, in an `Activity` or, in development, below
  a `Suspense`, Enter, undo and every shortcut were dead. They work, and the text is still
  there. Undo starts anew.
- What you copy in the editor keeps its form when you paste it into a column, a
  card or a toggle: pictures, tables, lists and headings.
- A picture in `EditorReader` that opens large, and a question of the copied FAQ block, show the
  focus ring when you reach them with Tab.
- The handle of a block inside a card, column or quote, and the button that adds a table row, are
  at least 24 pixels in each direction and no longer lie under one another.
- On a phone every color in the two-row selection toolbar is at least 24 pixels wide. Strikethrough
  is in the main toolbar there.
- Escape in the field of a link, a comment or a suggestion closes that field. A dialog or
  drawer around the editor stays open.
- Fields in your own blocks no longer belong to a form around the editor: Enter in one does
  not send the form, and checkboxes and lists keep what was chosen when React resets the
  form after its action.
- In development the console explains two ways to lose words: another document in
  `defaultValue` without a `key`, and an editor that is replaced while somebody writes, for
  example with `key={note.updatedAt}`.
- In a dialog or a drawer the buttons under **More tools** work with the mouse. In an app
  without animations they did nothing anywhere.
- In Safari too, a mouse that rests on a menu opened by typing leaves the highlight
  to the arrow keys. It jumped back each time the list scrolled.
- In the link picker to copy, the arrow keys keep the chosen page in sight when there
  are more pages than fit. Copy it again to get this.
- Dragging an image into or out of a row no longer logs a change in the order of Hooks in
  development.

## 0.10.0

- Your text stays when the app changes its language, renders with new arrays or loses
  the connection, and when a block of your own fails.
- Word documents open in the editor: `fromDocx` from `heroui-editor/docx` reads .docx
  files from Word, WPS, Google Docs and LibreOffice.
- Six more blocks to copy: pictures, charts, large numbers, pros and cons, people and
  audio.
- The menus open while a Chinese input method is on, without switching to English for
  `/` or `@`.
- Draft.js content converts with `fromDraft` from `heroui-editor/migrate`.

### Added

- `heroui-editor/migrate`: `fromDraft` converts Draft.js content and the HTML
  that react-draft-wysiwyg saves with `draftjs-to-html`. Pass your
  `customStyleMap` to keep the styles of your own.
- Six more blocks to copy, each in three looks that writers switch in the text:
  pictures (a grid, one by one, before and after), charts (bars, lines, shares),
  large numbers, pros and cons, people and audio.
- `start` of `defineBlock` names the items of a new block and `max` limits how
  many there are, for example two sides. `BlockTextButton` is a button with a word
  for the toolbar of a block.
- `ImageField`, `ImageAction` and `ImageAltField` give your own block pictures,
  uploaded with `uploadImage`. `addItems` adds one item for each file.
  `ImageSourceField` changes one picture in a toolbar, and `useFilePicker` takes
  other files with `uploadFile`.
- `BlockGrid` is a small table for the numbers a block draws. Rows from a
  spreadsheet can be pasted into it.
- Command Enter or Control Enter opens and closes a collapsible section. Until now only a
  click did.
- Arrow keys on the block handle move the block again and again, and Escape goes back to
  the text.
- A screen reader hears that an action of the block or table menu is done.
- Windows high contrast mode: focus, chosen buttons, the current search match, selected
  blocks and cells, and menus stay visible. Put `data-forced-colors` on an element to give
  everything in it the same rules.
- `heroui-editor/docx`: `fromDocx(file)` turns a Word document (.docx) into a
  document you can edit. It reads files from Word, WPS, Google Docs and
  LibreOffice, in the browser or on a server, and keeps headings, lists with
  their numbers, tables with merged cells, pictures with captions, links,
  footnotes, formulas and comments. Tracked changes are accepted or become
  suggestions. `notes` lists everything that was left out or changed.
- `heroui-editor/zip`: `openZip(file)` lists what is in an archive and unpacks
  one file at a time, so an archive of several hundred MB does not have to fit in
  memory.
- `preloadEditor` downloads all parts of the editor ahead of time, for apps that
  go on without a connection.
- The menus open while a Chinese input method is on. Its `/` key writes `、`, and
  `、`, `／`, `：` and `＠` now do what `/`, `:` and `@` do: in the editor, in
  `CommandMenu`, `EmojiMenu` and `MentionMenu`, and for your own triggers. Between
  the words of a sentence `、` and `：` stay punctuation, and Escape leaves them in
  the text.
- The built-in `mentions` menu also opens when `@` follows a Chinese or Japanese
  character, as in `请@小林`.
- In Chinese the emoji have Chinese names, in the `:` menu, in the emoji picker
  and in `EmojiMenu`. The English names still find them. Another language can
  bring its own with `messages.emojiNames`.
- The labels of chat and comment boxes (`messages.composer`) come in all ten
  languages.

### Changed

- The first download is 7 KB larger than in 0.9.0: 316 KB in a Vite app, gzip without
  React, and 235 KB when the app already uses HeroUI.
- A file chosen in the image dialog goes into the text at once, without a click
  on **Insert**. Alt text written before is kept; it can also be added on the
  image.

### Fixed

- In Next.js, text that was already saved no longer disappears when somebody leaves the
  page and comes back by a link.
- A block of your own that throws while it is drawn no longer takes the whole page down.
  “This block could not be shown.” stands in its place, and the text around it can still
  be edited and saved.
- A document that starts with steps, buttons or another block with its own controls takes the
  caret and typing when you reach it with Tab, and scrolls into view.
- In dark menus the shortcut, the tick, red words and the focus ring stay readable on the
  highlighted row in every theme.
- A screen reader hears that selected table cells became bold or lost a format.
- A checklist in `EditorReader` no longer carries the classes of a second, hidden checkbox.
- Words with a reading in kana or bopomofo are marked as Japanese or Chinese, so a screen
  reader pronounces them and the browser picks the right shape of the characters.
- Readers no longer see an item of a block that nobody wrote, such as a picture
  without an address, and it does not count. `isBlank` decides which fields
  matter.
- Items beside each other can be dragged left and right, with an upright line,
  and their handle no longer covers the item before.
- Typing in a field of a block keeps the caret of the document, so Escape goes
  back to it.
- Control A in a field of a block selects what is in the field, not the document.
- Sending a suggestion or a comment from the selection toolbar fades the field
  out. Its buttons no longer appear for a moment on the way.
- Arrow keys on an image, a divider or another block without text say its name, Tab goes to
  its buttons, and Home followed by Escape no longer loses the focus.
- In the link and comment fields Tab goes around instead of leaving the page, and Escape
  works on their buttons too.
- **Resize with arrow keys** works from every table menu. It did nothing unless the menu was
  opened with the mouse on a column handle.
- Undo that takes away an image caption no longer loses the focus, and the caption is a text
  field with a name for screen readers.
- On a slow connection the focus no longer jumps back into the text when the colors of a code
  block arrive after you have left.
- Every way to add a link says that it was added.
- Equations, embeds, videos, files, polls and reviews are announced by name instead of as
  “Block”, and their dialogs start in the first field.
- The text of a card or a collapsible section is no longer called “Second lane”.
- With a pale accent the focus ring, the current menu item, chosen buttons and text in the
  color Accent are dark enough to see. Accents that already were look the same. Error
  messages use the readable red of the theme.
- A computer without a mouse no longer counts as a touch screen. Escape left the focus on a
  button in the text, and buttons were 44 px high.
- Checkboxes in `EditorReader` have the text of their item as a name.
- The button that deletes a comment has readable words in every theme, and the switch in the
  numbering panel has an edge you can see when it is off.
- Labels in Mermaid diagrams are no longer cut off when a reader sets wider letter spacing.
- The alignment of table columns survives a Markdown round trip.
- The poll to copy checks its options, so a document with wrong ones no longer ends a
  static page of Next.js. Copy it again to get this.
- On a phone, long documents and pages with many editors scroll as smoothly as
  plain text. While the caret, a selection or the outline was in a long
  document, every frame searched the page for a header, and closed menus and
  editors off the screen measured along.
- Opening a document no longer saves it. A save sends one request at a time, so
  an older version cannot land on top of a newer one, and a failed save is tried
  again when the editor closes.
- The address of a finished upload, comments on deleted text and every step of
  resizing an image with the arrow keys reach `onChange`.
- Changing the interface language keeps what was written since the editor
  opened, and leaves the focus where it was.
- Documents open when they hold an image address that cannot be used, a comment
  that cannot be read, or loose text in a code group.
- The undo button is right after switching to read-only and back.
- Copied code keeps its line breaks in `DocumentReader`, and equations in
  captions are drawn.
- Pasting from web pages no longer doubles or drops text beside blocks, tables
  inside a cell, images in monospaced paragraphs, images sized in inches, or
  table captions. Links that run scripts are not stored.
- HTML keeps font sizes, meaningful spaces, the alignment of pull quotes, header
  rows, table captions, quotes with several blocks and dividers in callouts.
  Copied lists keep their ticks and their first number.
- Markdown with Windows line endings imports correctly. Text that looks like
  Markdown, line breaks in headings and equations, `<br>` in inline code, images
  in list items, and videos and files in cells or paragraphs survive an export
  and import.
- `heroui-editor/migrate` keeps highlights, table and image captions, list
  styles and alignment, and reports the links and paragraphs it has to change.
- Relative links stay relative. A diagram cannot load files from other sites
  through its font settings.
- Copying, cutting, replacing or undoing while an image uploads gives the right
  image and size. Images dropped together with files stay images.
- Pasting several lines into a caption no longer breaks the image, and the
  resize handle lets go when the editor becomes read-only.
- Backspace at the start of a quote removes the quote and keeps its text.
  Removing a callout keeps its title.
- Deleting, moving, indenting and converting list items keeps their order,
  ticks, nesting and numbers. The list buttons leave columns and sections in
  place.
- Deleting a word or a line at the edge of a column or quote no longer merges it
  with the one beside it.
- Find and comments open a collapsed section when they lead to text inside it.
- The arrow keys also resize the last column of a wide table. Resizing no longer
  fails when somebody else removes the column.
- Deleting a row beside a merged cell removes only that row. Merged cells that
  reach past the table can be split and merged again.
- The header column switch changes the first column only, and clear formatting
  works on selected cells.
- A suggestion lands where it was made and leaves code blocks alone. Accepting a
  deletion leaves no empty item behind.
- Pasting an older copy of commented text no longer replaces newer replies.
  Comments on deleted text do not move into the next document.
- Editing the text of a link keeps the text and its spaces. A link removed from
  a typed address does not come back.
- Dragging from the first pixel of a line selects text instead of moving the
  block.
- The toolbar, the slash menu and the link field work in an editor inside a
  dialog. Escape closes the menu, the toolbar or full screen before the dialog.
- On a Mac, Control+E, Control+B and Control+F move the caret as in other apps.
- `defineBlock`: an error in the code of one block no longer stops a document
  from opening or exporting. Lines that `fromText` declines, text that `toHtml`
  leaves out, and allowed images inside a block that is not allowed stay in the
  document.
- In a field of a block of yours, Select all, Bold and the other shortcuts act
  on the field, and typing after an undo is a step of its own.
- Closing find in a page nobody has clicked in leaves the reader in place. It
  used to jump to the end, and on a phone the keyboard opened.
- Chat and comment inputs, parts that load later and collapsible sections speak all nine
  languages next to English. Eight of them still showed these texts in English.
- Losing the connection no longer takes the editor off the page. Clicking an
  image, or opening a document with a file or a video, while a part of the editor
  could not be downloaded removed everything, text included. Now the text stays
  and can be written and saved, a notice says what did not open, and the part
  opens by itself once the connection is back.
- What is typed right after Ctrl+F or Ctrl+K on a slow connection goes into the
  find or link field. Before, a search landed in the document and an address was
  lost. Enter counts too, and the caret stays put for whoever went on writing.
- A dialog that takes long to download no longer opens over somebody who went on
  writing.
- Without a connection a formula is no longer marked as wrong and a diagram no
  longer shows the address of a file. Both are drawn once the connection is
  back. Pictures open large again too.
- The keyboard of a phone no longer starts a line of code with a capital letter.
- Buttons in the image toolbar, block settings and tables are 44 px high for a
  pen or finger in older versions of Chrome too.
- In a page that reads from right to left, items of a block, their toolbars and
  their empty lines start at the right.
- Text typed before the editor has loaded reaches `onChange` and autosave right away,
  not only after the next key.
- A comment that stays after its text is deleted is saved right away.
- `renderEmailHtml` writes ruby text, polls and blocks without a look of their own as
  text instead of leaving them out.
- `accept: '*/*'` in `useAttachments` takes every file.
- The progress of the "Steps" block counts steps that were saved as done. The view
  of a block with items now gets their fields in `itemsData`.
- On a phone, the toolbar of an item stays on the screen when the item moves, for
  example when buttons are centered.
- What was written no longer goes back to the document as it was opened when your app
  switches the language, or renders with a new `nodes` or `extensions` array. An array with
  the same entries keeps the editor, with its caret and undo. Other nodes, blocks or
  extensions make a new editor, which now goes on with the text as it is.
- In development the console says so when definitions made inside a component start the
  editor again on every render.
- Shift+Arrow Down in a table with a title works again after a row was added at
  the top.
- The pinyin dialog opens when the selected text was deleted meanwhile, instead
  of breaking the page.

## 0.9.0

This release gives every part of the API one name and one way to call it. Your code
keeps working: the old names are still there, and the console names the replacement
once in development. Version 1.0 removes them.
[Upgrade to 0.9](https://heroui-editor.tszones.com/docs/upgrade-0-9) lists every
change. Saved documents, entry points and the style sheets stay the same.

### Added

- `EditorButton` is the one button for toolbars. With a `command` it brings its icon,
  label and pressed state; with `label` and `onPress` it runs your code.
- `defaultValue` takes what `onChange` gave you, the same as a JSON string, or
  Markdown.
- `onChange` receives the text, the counts and `isEmpty` as its second argument. They
  are only worked out when you read them.
- `TriggerMenus` shows menus made with `defineTrigger` in a Lexical composer of your
  own.
- `usePendingSuggestions` returns the suggestions nobody has decided on.
- `useDocumentStats`, `useDocumentOutline`, `useComments` and the panels accept
  `editor: null` until the editor is ready. `useSaveState` takes `editor` too, for a
  status outside `Editor`.
- `documentStats` from `heroui-editor/reader` has `isEmpty`.
- A development message names the right prop, value or import when one is wrong,
  including an address from `uploadImage` that a page cannot load.

### Changed

- `aria-label`, `defaultValue` and `selectionToolbar` replace `ariaLabel`,
  `initialState` and `floatingToolbar` on `Editor`. `BlockEditor` has the same names.
- Functions that read start with `get`, and those that change something with `set`.
- `SuggestionsPanel`, `EditorFindPanel`, `EditorSlashMenu` and
  `EditorSelectionToolbar` are the new names of four components.
- `defineTrigger` replaces `suggestionMenus`.
- A size in the `className` of a toolbar button now replaces the default size.

### Fixed

- In a menu opened by typing, a mouse that rests on it no longer moves the highlight
  away from the option chosen with the arrow keys.
- The `@` and `:` menus stay clear of a sticky page header, as the slash menu does.

## 0.8.0

- The editor opens faster: the first download is 23% smaller, and `BlockEditor`
  carries only the blocks you import.
- Free templates to copy: a chat box, comments, issue descriptions, a changelog
  and a mail reply.
- Images stand side by side, and a click enlarges them for readers.
- Four more blocks: buttons, steps, a timeline, and questions with answers.
- `npx heroui-editor@latest doctor` finds out why the editor does not install, show or
  look right.

### Added

- `heroui-editor/blocks`: `BlockEditor` carries only the blocks you import. With
  headings, lists and links it is a third smaller than `Editor` and saves the
  same JSON.
- `heroui-editor/blocks`: `useComposer` turns `BlockEditor` into a box that sends.
  Enter or Ctrl+Enter sends, the Enter that picks a word in a Chinese or
  Japanese input method never does, unsent text survives a reload, and what
  could not be sent comes back. `useAttachments` takes files from a button, the
  clipboard and by drag and drop, with progress and retry.
- `CommandMenu` offers your commands for `/` at the start of a line.
- `setMarkdown(editor, text)` fills an open editor from Markdown, for example with
  a template, and puts the cursor on the first empty line. One undo restores
  what was there.
- `useTaskProgress` counts the checked and open tasks of the document while it
  changes.
- `useSaveState` returns `touch`, for a title or another field that is saved
  together with the document.
- `heroui-editor/reader`: `renderEmailHtml` and `renderEmailText` turn a saved
  document into a mail that looks right in mail programs, with a signature and
  the quoted original. Files, videos and embeds become links. They run without
  React.
- In a column, card or section, `# `, `- `, `> `, ` ``` ` and the other Markdown
  marks work while typing, and so do `/`, the block types of the toolbar and
  Ctrl+Alt+1. The toolbar shows the type of the line there. Enter in an empty
  list entry ends the list.
- `/` also opens in callouts and in quotes that hold blocks.
- An editor without a height grows with its text while the page scrolls. The
  toolbar, the find panel, the outline and the comments now stay on the screen.
  With a bar of your own at the top of the page, set its height once:
  `--editor-sticky-top: 4rem`. The outline, "next" in the find panel and links to
  a heading stop below it.
- Four blocks to copy, each in three looks that writers switch in the text:
  buttons, steps, a timeline, and questions with answers.
- `defineBlock` takes `content: 'items'` for blocks that repeat, such as steps.
  Enter adds an item, Backspace joins two, and items can be dragged. `title`
  makes the first line of a block a heading, and readers and HTML get it apart
  from the rest in `parts`.
- `Toolbar` puts buttons above a block while the writer is in it. Alt+F10 goes
  there. `BlockChoice` is a row of icons for it. `contentClassName` lays out the
  text of a block, for example as a grid.
- Images side by side: drop one on the edge of another, up to four in a row and
  equally high. Drag the line between two to share the width another way. A phone
  shows them below each other. `ImageRowButton` does it from the toolbar.
- With `blockHandle`, drag an image by the picture itself.
- A click enlarges a picture in a read-only editor, and the arrow keys or a swipe
  go to the next one. `DocumentReader` does it with `lightbox={ImageLightbox}`
  from `heroui-editor/reader/lightbox`, and `useImageLightbox` from a control of
  your own.
- Tables: sort the rows by a column. Numbers, dates and text each sort their own
  way, and rows joined by a merged cell stay together.
- Tables: the header row of a long table stays at the top while its rows scroll,
  and **Freeze first column** keeps the first column in place. Copy `table-grid`,
  `table-zebra`, `table-card-rows` and `table-card-wall` again so that column has
  the color of the style.
- Tables: cells pasted into a table overwrite it from the caret on and add the
  rows and columns that are missing. One cell fills every selected cell.
- Pasted tables keep their column widths when the columns differ.
- `npx heroui-editor@latest doctor` says why the editor does not install, show or look
  right, and which file and line to change. It checks package versions, style
  imports, theme colors, copied components and pages in Next.js, Vite, React
  Router, TanStack Start and Astro. It only reads files and sends nothing. `--fix`
  makes the changes that are certain, `--undo` takes them back, `--json` is for
  scripts and coding assistants. Nothing of it is loaded by the editor.

### Changed

- The first download is 23% smaller: 309 instead of 401 KB in a Vite app, gzip
  and without React. Menus, dialogs, code headers and colors now arrive in
  the background, before they are needed. A notice says so when one of them
  cannot be loaded.
- Menus that only appear while writing are no longer in server-rendered HTML.
- `BlockEditor` with code blocks loads their header and preview when a document
  has one.
- Finding starts at the lines on the screen, or at the selected words, and no
  longer jumps to the top of the document.
- The frame of the editor clips its content with `overflow: clip` instead of
  `overflow: hidden`.
- Copy `find-sidebar`, `outline-tree`, `comment-sidebar` and `comment-margin`
  again to keep them next to the text while the page scrolls.
- Mermaid diagrams use the colors of your HeroUI theme, in light and dark. They
  had Mermaid's own purple boxes. A diagram that names a Mermaid theme keeps it.
- Several copied cells are plain text with tabs, as from a spreadsheet.
- The eight languages added in 0.7.0 were read again next to pictures of the
  screens. About 130 labels now use the words people know from Google Docs,
  Word and Notion. No native speaker has checked them yet.
- The first color in the text and table color menus is called "No color", and
  two columns have the hint "side by side" in the slash menu.
- A comment you just wrote says "now" instead of "this minute".
- Percentages follow the language: "40 %" in French, German and Spanish.

### Fixed

- A block made with `defineBlock` that fails takes nothing with it when
  `DocumentReader` runs on a server: the rest of the page is sent, and the block
  shows one line, its text and what was typed inside. Before, saved fields its
  code did not expect ended the whole page.
- The same goes for `upgrade` and for components inside `toHtml`. When `upgrade`
  fails, saving the document again keeps the old fields.
- `DocumentReader` and `renderDocumentHtml` open documents whose fields are nested
  very deeply. Such a field is left out.
- Names of files and videos lose invisible characters that turn the direction of
  text, and `exportMarkdown` escapes `<` in them.
- `setSource` of a file or a video ignores an address that may not be opened, as
  the upload already did.
- HTML made with `toHtml` leaves out addresses and attributes that run code.
- `useSaveState` no longer saves a document that was only opened.
- The address of an uploaded picture, file or video is saved as soon as the
  upload ends. `onChange` was not told, so a page closed right after a slow
  upload kept an empty picture. The same goes for a width set with the arrow keys.
- Pasting or inserting while a list entry or a block in a column is selected puts
  the new blocks below it, at the same place. A numbered list goes on counting
  after blocks that split it.
- The find and replace fields no longer log an accessibility warning when they
  open.
- The slash menu and mentions stay below a fixed bar at the top of the page.
- On a touch screen the box of a checklist item takes taps within 44 pixels.
- On a phone a selection toolbar inside a container that is still below the screen
  stays in the container.
- The text of the `callout-banner` style reaches a contrast of 4.5:1 in every
  tone. Copy it again to get this.
- An editor that opens with a document no longer shows its prompt on top of the
  first line for a moment.
- Enter in a field in front of the text of your own block goes to that text.
- Backspace at the start of a table cell or a nested block no longer takes the
  callout around it away.
- With whole blocks selected, the format buttons show which formats are on. They
  changed the text but never looked pressed.
- Every entry can be selected, dragged and deleted in a list that starts with two
  nested lists. Deleting the first one used to report an error and do nothing.
- The insert dialogs for tables, images and formulas work after an undo made the
  text shorter while they were open. They used to report an error.
- Choosing a list or a heading with the cursor in code tabs turns the tabs into
  that block. A list used to swallow the code.
- Images inside a list, a heading or a quote stand on their own, also in table
  cells and in documents saved before. Markdown left them out.
- A lettered list with an image in it keeps its letters when it is pasted.
- Undo and typing work right after a row or column is dragged.
- `Ctrl+Home` and `Ctrl+End`, or `Cmd` with the up and down arrows, work while
  table cells are selected.
- In Firefox the find shortcut works after a click in a table.
- Reference links in Markdown, `[guide][doc]` with a `[doc]: https://…` line, are
  read as links. Saving used to escape the address line, which broke the link.
- Footnotes survive a Markdown round trip.
- Italic Chinese, Japanese and Korean text is slanted in apps that set
  `font-synthesis: none`. The button seemed to do nothing there.
- `importHtml` keeps the language of a code block from its `language-*` class.
- `heroui-editor/migrate` keeps BlockNote and Tiptap formulas saved as `expression`,
  `equation` or `tex`. They were missing from the result without a note. Mermaid
  blocks from BlockNote stay diagrams, and highlight blocks become callouts.
- Opening a document with a picture in Safari no longer adds a scrollbar the
  document does not need.
- Phones that come with a pen get the phone toolbar in older versions of Chrome
  too, with lists and undo in reach. Link fields, comment fields and the buttons
  of code blocks are 44 px high there.
- On a small phone the selection toolbar no longer lies on the handles of the
  selection. The page makes room when it opens.
- With a phone on its side, the line you write stays in sight in an editor that
  grows with its text.
- In right-to-left languages, alignment icons point the same way as the text,
  "13 / 5" over the limit no longer reads as "5 / 13", and web addresses, LaTeX
  and comments in another language keep their own direction.
- Longer languages no longer lose text: the replace field of find and of an
  image, the bar of a failed upload and the block menu have room for it.

## 0.7.0

### Added

- `defineBlock` adds a block of your own in one file: menus, editing, options,
  copy and paste, HTML, Markdown and the read-only view. Pass it to `extensions`
  on `Editor` and `DocumentReader`. Import it from `heroui-editor/extend`.
- Three blocks to copy: a product card, a poll and a ticket number that becomes
  a card.
- `defineCommand` adds a menu item, a toolbar button and a shortcut that run your
  code. `defineTrigger` opens a menu of yours after characters such as `{{`.
  Both go into `extensions`. `CommandButtons` shows the buttons in a toolbar of
  your own.
- `defineNodeBlock` puts a Lexical node class of yours into the menus, the block
  handle and Markdown. The editor's own blocks are written with it.
- `EmbedRemoveButton` removes a link preview from a style of your own.
- Numbered lists can start at any number, use `a`, `A`, `i` or `I`, and continue
  the list before them. The settings are in the block menu and the right-click
  menu of a numbered list; typing `a. ` or `i. ` works too. HTML,
  `DocumentReader` and lists pasted from Word, WPS and Google Docs keep them.
  `openListNumbering(editor, key)` opens the settings from your own button.
- `prepare` changes a copy of the document on its way through `exportHtml`,
  `exportHtmlSource`, `exportMarkdown` and `exportText`. The new variables
  example uses it to write a real name in place of a placeholder.
- `exportHtmlSource` writes HTML for people to read and edit, with one block per
  line and no class names. A new example switches between writing, Markdown and
  HTML.
- `fullscreen` lets the editor fill the window, with a toolbar button and
  `Alt+Shift+F`. Escape goes back and the page returns to where it was.
  `FullscreenButton` and `useFullscreen` do the same in a custom toolbar.
- `headingLinks` gives headings the same ids as `DocumentReader`, a button that
  copies the link to a section, and opens the section named in the address. Its
  `idPrefix` matches the one on `DocumentReader`.
- `headingLevels` chooses the heading levels in the menus, for the shortcuts and
  for typing `#`. The default stays 1 to 4; `Ctrl+Alt+5` and `6` work once those
  levels are offered.
- Videos and files. Pass `uploadFile` to add them to the menus, by drop and by
  paste, with progress, cancel, retry and a restart after a lost connection. A
  video has four widths; a file is a card with its name, size and a download.
  `DocumentReader`, Markdown and HTML include both. `getPendingUploads(editor)`
  counts the files still on their way, to ask before a page closes. With `blocks`,
  list `video` and `file` to offer them.
- Resize an image by dragging its edge, with a finger or with the arrow keys. It
  shows the percentage and rests on 25, 50, 75 and 100%.
- Captions with formatting and links: select an image and type.
- A toolbar for the selected image: alignment, width, caption, alt text, link,
  replace, download and delete. Pass `imageToolbar` to hide it or to use your own,
  built from `ImageToolbar`, `useImageToolbar` and the `Image…` controls.
  `placement="inside"` puts it in a corner of the picture.
- `uploadImage` receives `onProgress` as its third argument, and the image shows the
  percentage. `useImageUploads(editor)` returns every upload of an editor as `items`,
  with `retry` and `dismiss`. `dismissAfter` empties the list once all are done.
- Copy three image toolbars and three upload progress styles from
  [Components](https://heroui-editor.tszones.com/components#imagePanels).
- `insertImage` and `$createImageNode` take `displayWidth`, `align`, `link` and
  `caption`.
- `exportMarkdown(editor, { images: 'html' })` keeps the width and alignment of
  images. `importMarkdown` reads them back.
- Captions, widths and links from WordPress, Notion and Word are kept.
- Command K or Control K opens the link field of the toolbar when the editor has
  no link panel. Alt F10 goes to the toolbar when no text is selected.
- A screen reader hears what a shortcut or a menu did: undo and redo, formatting,
  a new block type, inserted, duplicated and deleted blocks, list levels and the
  current search match. The words are in `messages.announcements`.
- Toolbar buttons tell a screen reader their shortcut, and tooltips show the one
  for the system in use.
- The tables, emoji, image, file, numbering and screen reader texts are translated
  in all nine languages next to English.

### Changed

- Chosen, dropped and pasted image files appear at once and upload behind the
  picture, several at a time. The dialog no longer waits for the upload, and
  `uploadImage` is called without a confirmation first. A failed upload can be
  tried again on the image.
- The `figure` and `side` image styles show the image's own caption, with
  formatting and links, and follow its width. Captions typed in 0.3.0 and 0.4.0
  move there when a document opens. Copy `image-figure.tsx` and `image-side.tsx`
  again to resize images that use them.
- A toolbar is one stop for Tab and remembers the control used last. Arrow keys,
  Home and End move inside it, and Escape goes back to the text. Every button was
  a stop before.
- Tab leaves the text without stopping at the buttons inside it. With a block
  selected, Tab goes to the buttons of that block first. After Escape, Tab also
  leaves lists, tables and code.
- A second Escape moves the focus to the frame around the text instead of nowhere.
  Enter goes back to the block.
- Closing find selects the match in the text.
- A table is a stop for Tab only while it scrolls sideways.

### Fixed

- On a phone, scrolling a page with several editors is smoother. A selection
  toolbar inside a container looked for a header of the page in every frame.
- On touch screens the buttons of code blocks, lists and link previews are at
  least 44 px.
- `DocumentReader` and `renderDocumentHtml` leave out links that would run a
  script.
- An image with the `side` style can be clicked where text flows around it.
- Pictures in pasted or imported tables are images like any other. They can be
  resized, and Markdown keeps them.
- Backspace, Delete and other keys on a button inside the text, such as Copy code,
  no longer change the text at the caret.
- Headings are announced in the editor's language instead of always in English.
- Search no longer announces a count for every letter typed.
- In Safari the editor becomes shorter again after you delete lines, instead of
  leaving empty space to scroll through.
- The reply field in the comments panel has its own name for screen readers, so the
  browser console no longer warns about a missing label.
- `renderDocumentHtml` writes numbers such as `lineHeight: 1.6` or `fontWeight: 700` in the
  `style` of your own components without `px`, as React does.

## 0.6.2

### Changed

- Callouts pasted from Notion and Feishu become callouts, in the tone that fits
  their color. They stay quotes in editors without the callout block.

### Fixed

- Typing beside an image at the end of a column starts a paragraph. The text used
  to be missing from the Markdown. Enter there stays in the column.
- The editor stays when the document changes under the open dialog for ruby
  annotations. It used to disappear.
- Dividers and embeds in a table cell survive a Markdown round trip.
- Inserting an inline formula while a list entry is selected as a block puts it
  in a new entry below instead of reporting an error.
- Dragging another block while the last one still glides to its place no longer
  reports an error.
- Deleting a selected code block right after giving it tabs works.
- The slash menu stays open while a Chinese pinyin keyboard splits the letters,
  as in `/q u o`.
- On a phone the selection toolbar shows its comment button and last menu without
  swiping. The block type is an icon there.

## 0.6.1

### Fixed

- Typing in the search field of a table menu no longer crashes the page. In
  0.6.0 the second letter could take down the whole React tree, with everything
  that was not saved yet.

## 0.6.0

- Tables work like in a spreadsheet: drag a column edge, select and merge cells,
  and move whole rows and columns.
- The editor speaks eight more languages, and right-to-left writing works in the
  text and in every menu.
- Type `@` to mention somebody and `:` to add an emoji.
- Documents saved with Tiptap, BlockNote, Editor.js, Slate or Plate can be
  converted.
- On a phone, the line you are writing stays in sight above the keyboard.
- Clicking the empty space below the text places the cursor.

Every existing prop, `variants` value, export and saved document keeps working.
A menu or panel you do not import adds nothing to your bundle.

### Added

- `MentionMenu` and `EmojiMenu` open while somebody types `@` or `:`. Build the
  look with `TriggerMenuPopover`, `TriggerMenuList` and `TriggerMenuOption`; people
  and pages come from your `search`, also from a server. About 115 emoji can be
  found by English and Chinese names.
- `useSaveState(save, { delay })` saves after a pause in typing and tells whether
  it worked.
- `EmptyDocument` offers something to start from while the document is empty.
- `SlashMenuPopover` can sit along the bottom edge with `placement="bottom"`.
- Tables: drag a column edge to change its width, or double-click it to fit the
  text. A table fills the page or ends with its columns.
- Tables: select cells by dragging or with Shift and the arrow keys, then merge,
  split, align, fill or clear them together.
- Tables: a handle for each row and column selects it, drags it to another place
  and opens a menu to insert, duplicate, move, format and delete.
- `editTable`, `setCellStyle`, `setTableWidths` and `getSelectedCell`.
- `ToolbarRow`, `ToolbarItem` and `ToolbarSeparator` keep a toolbar of your own on
  one row: what does not fit moves into a menu, the lowest `priority` first.
- `heroui-editor/migrate`: `fromTiptap`, `fromBlockNote`, `fromEditorJs` and
  `fromSlate` convert saved Tiptap, ProseMirror, BlockNote, Editor.js, Slate and
  Plate documents, next to `fromQuill`. Callouts, columns and collapsible
  sections stay what they were.
- The editor in eight more languages: Traditional Chinese, Japanese, Korean,
  Spanish, French, German, Brazilian Portuguese and Arabic. Each is its own
  import, for example `heroui-editor/locales/ja`, and `messages={ja}` is all it
  takes: dates, numbers, plurals and shortcut names follow it.
- Right-to-left writing. Each block follows its own letters, in the editor and
  in `DocumentReader`, and the interface follows its language: menus, the block
  handle, list and undo icons, and the arrow keys inside tables.
- `EditorLanguage`, a type that reports every missing label of your own
  language, and `useMessageFormat` to fill labels in your own controls.
- `bun run check:locales` lists the labels a shipped language still shows in
  English.
- Tables converted from every format, also by `fromQuill`, keep their column
  widths.

### Changed

- Row and column handles replace the insert and delete buttons at the edge of a
  table. Deleting a column no longer asks first; undo restores it.
- Tables leave less space above them.
- Markdown keeps the columns of a table with merged cells in line.
- HTML gives each cell the width of its column.
- Toolbars no longer scroll sideways with a mouse. In a narrow editor the
  controls you need least move into **More tools** at the end of the row. On a
  touch screen the row still swipes, now without a scroll bar.
- The two-row toolbar for narrow editors appears on touch screens only.
- `EditorMessagesProvider` also switches dates, numbers and direction when the
  labels name their language.
- An English paragraph in an Arabic editor now starts on the left.
- Copies of `find-sidebar` and `comment-margin` made before this version need
  the new one to show counts in Spanish, French, German, Portuguese or Arabic.

### Fixed

- On a phone the link, comment and suggestion fields of the selection toolbar
  take a full row and are 44 px high, so a whole address is readable. On larger
  screens they are wider too.
- In dark mode every floating menu and panel has the same raised color. Some
  used the color of the cards below them.
- Buttons in a toolbar no longer look pressed in a theme that blurs what is
  behind a button, such as Glass.
- Pressing a button that then disappears, like **Try again**, no longer drops
  the keyboard focus out of the panel.
- Clicking the empty space below the text places the cursor. Until now only the
  lines that already held text could be clicked, so the middle of an empty
  editor did nothing.
- After suggesting new words for the selected text, the cursor stays behind them.
  It used to get lost, and the console reported an `IndexSizeError`.
- The comment, suggestion and link fields no longer log an accessibility warning
  on every key.
- "Insert column left" and the arrow keys go to the column one sees in a
  right-to-left table.
- Suggested changes show the name of a block instead of its ID.
- The caret no longer stops in the hidden text of a closed section, where typing
  could not be seen. In Firefox, Ctrl+End did this in a document that ends with a
  closed section; the arrow keys did it in every browser.
- Backspace in the line below a closed section opens the section, so the line it
  joins stays in view. On iPhone and iPad this deleted the hidden text.
- In Firefox, typing works after a click on a section title and an arrow key out
  of it. The editor used to lose the focus.
- On a phone the line you start with Enter stays in sight. In a short document it
  could end up behind the on-screen keyboard or the toolbar resting on it. A tap
  just beside a button of that toolbar no longer puts the keyboard away.
- Pressing Enter before a word is confirmed no longer removes the line on a slow
  phone.
- With a phone on its side, the toolbars leave the few lines above the keyboard
  to the text.
- Phones and tablets that come with a pen get the touch layout in older versions
  of Chrome too.
- Pasting or inserting headings, tables, lists or images in a column, card or
  section keeps them in the column that has the cursor. In 0.5.0 they landed
  outside, sometimes with an extra empty set of columns.
- Lists, headings, images and code inside a quote survive a Markdown round trip,
  and so does code in a table cell.
- Cutting or deleting the last block beside a paragraph in a quote no longer
  reports an error and does nothing.
- Blocks copied in the editor and pasted into a list stand between its entries
  instead of inside one.
- Code tabs turned into a list or a quote become text blocks first.
- `DocumentReader` and `renderDocumentHtml` show columns made by dropping a block
  beside another as in the editor: side by side, without a frame. 0.4.0 and
  0.5.0 put them in a box with two columns.
- Blocks copied or cut whole go below the block with the caret. A paragraph used
  to be added to the end of the text there.
- A page with a table no longer redraws all the time while nobody touches it.
  Version 0.5.0 looked for moving blocks in every frame and took the edge shadow
  of a table for one.

## 0.5.1

- Next.js apps that build with webpack work again.
- Copying a document that is only a table or a section keeps it whole.
- "Next" and "previous" in the find panel bring the match into view.
- The down arrow leaves a table with a total row.

### Fixed

- Next.js apps that build with webpack can render `<Editor>` from a server
  component. Versions from 0.2.1 stopped there with `unsupported to use "export
  *" in a client boundary`.
- Selecting everything and copying keeps the block when it is the only one in the
  document. A table used to disappear on paste, a collapsible section lost its
  frame, and quotes, code and callouts turned into plain text.
- The caret leaves a table with a total row when you press the down arrow.
- Code blocks and checklists keep their style, file name and switches when pasted
  as rich text.
- `Alt+F10` also opens the styles from a title, file name or tab name. The panel
  stays open while you pick a style for an image or an embed with the keyboard.
- "Decrease indent" returns to the text when there is nothing to decrease.
- With `keepOpen`, the find and link shortcuts move to their field. Typing used
  to replace the selected words.
- "Next" and "previous" in the find panel scroll the page when the editor has no
  height of its own. The count changed, but the match stayed out of sight.
- `Alt+F10` focuses the first style when the block has none of those on offer.
- On a phone the controls of the "No fill" code style have a row of their own.
  Copy `code-bare` again to get this, `table-card-rows` for a total row that
  stays below the cards in a narrow editor, and `link-picker` for a link that
  only opens while the editor is read-only.

## 0.5.0

- You decide which blocks people can create, for example only lists, quotes and
  code in a comment box.
- The whole editor is available in Simplified Chinese.
- Headings, tables and images can be pasted into an empty column, card or
  section without an error.
- Dialogs opened from the slash menu accept typing at once.
- On a touch screen, a swipe over a table scrolls the page.

Every existing prop, `variants` value, export and saved document keeps working.

### Added

- `blocks` lists the blocks people can create, for example
  `['bullet', 'quote', 'code']` for a comment box. Menus, Markdown shortcuts and
  paste follow it. Omit it to keep every block. `editorBlocks` exports the IDs.
- `heroui-editor/locales/zh-CN` has every label of the editor in Simplified
  Chinese: `<Editor locale="zh-CN" messages={zhCN} />`.

### Fixed

- Pasting headings, tables or images into an empty column, card, section or
  callout no longer reports an error and scrambles the content.
- Adding a link to a selection that includes an image or a formula leaves them
  outside the link.
- Images and formulas in table cells survive a Markdown round trip.
- Dialogs opened from the slash menu, such as the ones for images and equations,
  accept typing at once. The cursor used to stay in the text.
- The empty prompt and the default accessible name follow `messages`. They were
  always in English.
- On touch screens a swipe over a table only scrolls. It no longer selects cells,
  and the row and column buttons appear after a tap in a cell.
- The selection toolbar opens above the first line of a document that scrolls with
  the page. It opened below and covered the next line, and near the end of the
  window it could cover the selected words.
- Checkboxes move together with their text when something above changes height
  and while a dropped block glides to its place.

## 0.4.0

- Drag a block beside another one to put them in columns, up to five. On a
  phone, hold the handle for a moment first.
- Toolbar buttons work before anyone clicked into the text.
- Switching the language no longer clears what somebody wrote. If you let people
  switch, update from 0.2.1 or 0.3.0.

Every existing prop, `variants` value, export and saved document keeps working.

### Added

- Drag blocks in and out of columns, quotes, sections and lists. Dropping a block
  beside another puts them in columns, and an empty column goes away. On a
  phone, hold the handle for a moment to drag.
- `dropBlocks`, and `trackBlockDrag` for a drag of
  your own.

### Changed

- Columns can hold two to five columns, saved as `lanes` when it is not the
  default. The new `sideBySide` layout has no border. 0.3.0 and earlier keep the
  text of such documents but show them as two or three columns.
- The handle follows the pointer instead of using native drag events, so
  `dragstart` and `drop` no longer fire for blocks.
- The two-column block is called "Two columns" in the slash menu, with an icon
  that shows columns. It was "Two lanes".

### Fixed

- Changing `messages` or `locale` from nothing to a language, or back, no longer
  starts the editor again and loses the text. 0.2.1 and 0.3.0 did.
- Pasting a heading, a table or a divider into an empty list no longer reports an
  error and scrambles the content. The blocks take the place of the empty entry.
- Toolbar buttons work before anyone clicked into the text. They start at the
  first block; until now they did nothing.
- Clicking a slash menu entry works while focus is outside the text, for example
  in your own search field.
- Closing a block type menu keeps the selected words, also when the text never
  had focus. The toolbar used to disappear.
- In a narrow window the default selection toolbar shrinks its block type button
  and then scrolls. Buttons used to hang out over its edge.
- A selection toolbar or slash menu with `keepOpen` no longer closes when its
  words scroll out of view, and leaves text elsewhere on the page selectable.
- The dialogs for equations, embeds, dates and emoji focus their first field.

## 0.3.0

- One table, quote, list, callout or code block can get its own look.
- A handle beside each block opens a menu to turn it into something else, move,
  duplicate, color or delete it.
- Pasting from Word, Google Docs, Notion and spreadsheets keeps headings, lists,
  tables and images.
- Saved documents can be shown without loading the editor, in about 17 KB.
- Comment threads can be resolved, and a thread comes back when you undo the
  deletion of its words.
- On a phone, the toolbar sits above the keyboard and the buttons are larger.
- Documents saved with Quill can be converted.

Every existing prop, `variants` value, export and saved document keeps working.
A panel or reader you do not import adds nothing to your bundle.

### Added

- `blockStyles` gives writers a choice of looks for one block at a time: tables,
  code blocks, callouts, quotes, checklists, numbered lists, dividers,
  collapsible sections, images and link previews. Each style is a file in your
  project. The choice is one undo step and is kept in JSON and HTML.
- Switches for tables (side header, total row, compact) and code blocks (wrap,
  line numbers, fold), which work with every style.
- Callouts with an icon, a tone and any blocks inside. Type `/callout`. Markdown
  uses GitHub's alerts.
- Code groups: tabs with several versions of a snippet, or code with its result.
- `Alt+F10` opens the styles of the current block.
- Parts and hooks to build your own styles, such as `BlockCaption`, `CodeHeader`,
  `useTableColumns` and `useCallout`.
- `heroui-editor/reader`: `DocumentReader` shows a saved document without the
  editor, on a server or in the browser, in about 17 KB. `renderDocumentHtml`
  returns the same result as a string.
- `heroui-editor/migrate`: `fromQuill` converts saved Quill documents without a
  browser or an editor, and lists everything that was not carried over.
- `documentOutline`, `documentExcerpt` and `documentStats` for a table of
  contents, a summary and the reading time.
- `heroui-editor/reader/math`, `/code` and `/mermaid` add equations, code colors
  and diagrams. `loadReaderFeatures` loads only the ones a document uses.
- Inserted images save their width and height, so pages keep the space while the
  image loads. Older documents open as before.
- Pasting from Word, WPS, Google Docs, Notion, Feishu, Yuque, WeChat articles,
  GitHub, spreadsheets and VS Code keeps headings, nested lists, to-dos, tables,
  images and code, without the fonts and colors of the source.
- Copying several formatted blocks writes Markdown as the plain text.
- Several image files can be pasted or dropped at once.
- Pictures inside pasted content go to `uploadImage` straight away. Until now an
  upload started only from the image dialog.
- `findPanel` turns find off or renders your own panel, built on `FindPanel`,
  `FindInput`, `ReplaceInput` and `useFind`. Results carry their sentence and
  heading, so a panel can list them.
- Find can match whole words, in Chinese text too.
- `LinkPanel` for a link card, an inline bar or a picker, `openLink` to open it
  from your own button, and `useLinkSearch` for pages the host provides.
  `Ctrl+K` (`Cmd+K` on a Mac) opens it.
- `useDocumentOutline` returns the headings, the current one and `goTo`.
- `CommentRail` lines threads up with their words, `CommentPopover` opens one in
  the text, and `useComments` gives a list to filter. `CommentReply` and
  `CommentTime` are the shared pieces.
- Comment threads can be resolved. A thread whose words were deleted stays in the
  list, marked as lost, and returns when the deletion is undone.
- `EditorPanel` places a panel above, below, beside or over the text. F6 moves
  between the text and open panels, and Escape closes one layer at a time.
- The block handle opens a searchable menu: turn into, color, duplicate, copy to
  clipboard, move, insert below and delete. On phones it opens from the bottom.
- Handles for list items and for blocks inside columns, quotes and sections.
- `Ctrl+Shift+↑` and `Ctrl+Shift+↓` move a block, `Ctrl+D` duplicates it and
  `Ctrl+/` opens its menu (`Cmd` on a Mac). They need `blockHandle`.
- Escape, or a drag from the margin, selects whole blocks. Arrow keys, Shift and
  the block shortcuts then work on all of them, and undo restores the selection.
  `blockSelection` turns it off; it follows `blockHandle` by default.
- `selectBlocks`, `readBlockSelection`, `clearBlockSelection` and `indentBlocks`.
- `convertBlocks`, `moveBlocksBy`, `duplicateBlocks`, `deleteBlocks`,
  `paintBlocks`, `copyBlocks` and `readSelectedBlockKeys`, and `useBlockMenu`
  for a menu of your own.

### Changed

- A read-only code block shows its language as text instead of a disabled menu.
- Equations keep thin spaces (`\,`), which the editor used to drop.
- A read-only embed no longer leaves an empty row under the link.
- Finding in a long document waits for a pause in typing.
- The right-click menu shows the same actions as the handle.
- `moveBlock` and `insertBlockAfter` also work inside columns, quotes, sections
  and lists.
- On touch screens the selection toolbar rests above the on-screen keyboard,
  clear of the phone's own Copy and Paste menu. While you write, a toolbar that
  scrolled off the screen rests there too.
- Buttons in toolbars and menus are at least 44px on touch screens.

### Fixed

- Text that looks like Markdown, such as `- ` at the start of a paragraph, a
  literal `==` or an escaped `\\(x\\)`, survives a Markdown round trip.
- `importHtml` accepts text that no paragraph surrounds.
- An HTML round trip no longer adds a fixed fill and width to table cells.
- A checklist inside another list no longer shows an extra empty checkbox.
- Printing follows page breaks, and long documents are no longer cut off.
- Tables and code are laid out correctly in right-to-left documents.
- In Chrome on Android tablets and in "Desktop site" mode, backspace deletes one
  character instead of two, and picking a suggested word keeps the text after it.
- Text of several lines from the clipboard of an on-screen keyboard arrives
  whole, not only its first line.
- Holding a finger on a word selects it. The block menu no longer opens over the
  selection, where the next tap could delete the block.
- The slash menu and other suggestion menus stay above the on-screen keyboard.
- On Android the slash, mention and emoji menus stay open and filter while you
  type. Android keyboards compose every word, which used to close them.
- The block handle appears next to the block you click first, not next to the
  first block of the document.
- On an iPhone, select all and delete no longer leaves an empty heading.

## 0.2.1

- Production builds open in Vite, React Router, TanStack Start and Astro. Up to
  0.2.0 they showed a blank page or failed on `Prism is not defined` and
  `Unknown file extension ".css"`.
- Works with every HeroUI v3 release, from 3.0.0. It used to ask for 3.2.9.
- Next.js needs no `'use client'` line around the editor.
- The editor follows the locale and direction of the app's `I18nProvider`, also
  when the app uses another release of React Aria.
- Text typed before a server-rendered page finished loading is no longer lost.
  The editor accepts typing once it is ready.
- A development message says what to do when the editor styles are missing.
- All styles now come from `heroui-editor/styles.css`. An app that left that
  import out has to add it.

## 0.2.0

Every existing prop, `variants` value, export and saved document keeps working.

### Added

- `floatingToolbar`, `slashMenu` and `toolbar` accept an element, so the look of
  each can live in your project.
- Unstyled parts that keep position, selection, focus and keyboard behavior in
  the package: `SelectionToolbar` with its link, comment and more controls,
  `SlashMenuPopover`, `SlashMenuList`, `SlashMenuSection`, `SlashMenuOption`, and
  `DocumentToolbar` with its insert, table, outline, font and format menus.
- Hooks for your own controls: `useSelectionToolbar`, `useSlashMenu`,
  `useDocumentToolbar`, `useBlockTypes` and `useTextColors`.
- `EditorOverlayScope` sets the container for overlays, comment defaults and the
  recent blocks a slash menu can show.
- Heading 4 in every menu, the `####` shortcut, Markdown and HTML. Headings 5
  and 6 are kept when a document is imported.
- `Ctrl+Alt+0` to `4` (`Cmd+Option+0` to `4` on a Mac) sets text or a heading.

### Changed

- The default selection toolbar starts with the block type, and adds color,
  alignment, link and comment. What does not fit moves into the more menu.
- The selection toolbar opens when the pointer is released, goes below the text
  near the top edge, and shows only what works for the selection.
- Changing the block type converts every selected block, keeps the selection and
  the inline formatting, and is undone in one step.
- Escape returns focus from the toolbar to the text.
- Unchecked boxes in checklists and polls have a border you can see in every
  theme, in light and dark mode.
- Links, topics and accent-colored code stay readable when the theme's accent is
  very light or very dark. Inline links are always underlined. Set
  `--accent-text` to choose the color yourself.

### Fixed

- The slash menu no longer closes by itself after typing `/` at the end of a long
  document on a slow device.
- Formatting a range of table cells reaches every cell, also when the first one
  holds a heading or a list.

### Security

- Text styles saved in a document can only change the text itself. A document
  from someone else can no longer cover or restyle the page around the editor.
- Links that open a new window and Mermaid diagrams are checked more strictly.

## 0.1.1

- Fixed a clean install that could not find the package's own CSS.

## 0.1.0

- First release.
