# heroui-editor

A rich text editor made of HeroUI components, so it already looks like the rest of your app.

[Try it in the browser](https://heroui-editor.tszones.com/playground?preset=full) · [Docs](https://heroui-editor.tszones.com/docs) · [Component styles](https://heroui-editor.tszones.com/components) · [简体中文](https://heroui-editor.tszones.com/zh-CN)

[![Watch the 30-second demo: an empty project becomes a working editor](https://demo.tszones.com/poster.jpg)](https://demo.tszones.com/demo-30s.mp4)

<img src="https://github.com/tszones/heroui-editor/releases/download/showcase/theme.webp" alt="Switching themes: the toolbar, checklist and table of the editor change color with the page" width="100%">

## Install

```bash
bun add heroui-editor @heroui/react @heroui/styles
```

<details>
<summary>npm, pnpm or yarn</summary>

```bash
npm install heroui-editor @heroui/react @heroui/styles
pnpm add heroui-editor@{version} @heroui/react @heroui/styles
yarn add heroui-editor @heroui/react @heroui/styles
```

With pnpm 11 and later, keep the version in the command. Without it, pnpm skips versions
published in the last 24 hours and can install `0.0.0-stage`, an empty placeholder.

</details>

Put these imports, in this order, in the stylesheet that Tailwind processes:

```css
@import "tailwindcss";
@import "@heroui/styles";
@import "heroui-editor/styles.css";
```

Render the editor:

```tsx
import { Editor } from 'heroui-editor';

export default function Page() {
  return <Editor aria-label="Note" className="h-56" />;
}
```

It needs React 19, HeroUI v3 and Tailwind CSS v4. The
[installation guide](https://heroui-editor.tszones.com/docs/installation) has the exact
files for Next.js, Vite, React Router, TanStack Start and Astro, and
[explains common setup errors](https://heroui-editor.tszones.com/docs/installation#fix-setup).
If the editor does not show or looks wrong, `npx heroui-editor@latest doctor` names the cause, file and line.
To try the editor without installing anything, [open the Vite example in StackBlitz](https://stackblitz.com/github/tszones/heroui-editor/tree/main/examples/vite?file=src/app.tsx).

`aria-label` names the editable surface. `className` sets the editor height.

## Save the document, and work with it from outside

The editor keeps its own document. `defaultValue` is the one it starts with: what
`onChange` gave you earlier, or Markdown. `onEditorReady` hands you the instance
for hooks and functions outside `Editor`.

```tsx
import { useState } from 'react';
import { Editor, insertTable, useDocumentStats } from 'heroui-editor';
import type { LexicalEditor } from 'heroui-editor/runtime';

export function Notes({ saved, onSave }) {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const { words, isEmpty } = useDocumentStats({ editor });
  return (
    <>
      <Editor
        aria-label="Notes"
        defaultValue={saved ?? '# Notes'}
        onChange={(state) => onSave(state)}
        onEditorReady={setEditor}
      />
      <p>{words} words</p>
      <button onClick={() => editor && insertTable(editor, { rows: 3, columns: 4 })}>
        Insert table
      </button>
      <button disabled={isEmpty}>Publish</button>
    </>
  );
}
```

The functions act on the text that was selected last, so they also work from a button
outside the editor: `setLink(editor, url)`, `setBlockType(editor, 'h2')`,
`openFind(editor, { replace: true })`, `moveBlocks(editor, getSelectedBlockKeys(editor), 'up')`.
To save after a pause in typing, use `useSaveState(save, { editor })`.

## Your own buttons and menus

`EditorButton` runs a built-in command, or your code with `label` and `onPress`.
`defineTrigger` opens a menu while somebody types.

```tsx
import { Editor, EditorButton, SelectionLinkButton, SelectionToolbar } from 'heroui-editor';
import { defineTrigger } from 'heroui-editor/extend';

const extensions = [
  defineTrigger({
    trigger: '{{',
    label: 'Fields',
    allowedPrefixes: null, // also right after a letter
    items: () => [{ title: 'Name', run: ({ insertText }) => insertText('[Name]') }],
  }),
];

const toolbar = (
  <SelectionToolbar className="flex gap-1 rounded-lg bg-overlay p-1 shadow-overlay">
    <EditorButton command="bold" />
    <EditorButton command="h2" />
    <SelectionLinkButton />
  </SelectionToolbar>
);

<Editor aria-label="Letter" selectionToolbar={toolbar} extensions={extensions} />;
```

## What it does

<table>
<tr>
<td width="50%" valign="top"><img src="https://github.com/tszones/heroui-editor/releases/download/showcase/heading.webp" alt="Selecting a line and turning it into a heading" width="100%"><br><b>Format what you select.</b> Headings, lists, colors and links, from a toolbar beside the words.</td>
<td width="50%" valign="top"><img src="https://heroui-editor.tszones.com/readme/slash.webp" alt="Typing a slash to add a heading, then dragging it above the list" width="100%"><br><b>Type / for any block, drag to move it.</b> Tables, images, code, equations and diagrams.</td>
</tr>
<tr>
<td valign="top"><img src="https://github.com/tszones/heroui-editor/releases/download/showcase/code.webp" alt="Changing a code block to the terminal style" width="100%"><br><b>Give one block another look.</b> Tables, code, callouts, quotes and lists come with several styles.</td>
<td valign="top"><img src="https://github.com/tszones/heroui-editor/releases/download/showcase/columns.webp" alt="Dragging a paragraph beside another one to make two columns" width="100%"><br><b>Drag into columns.</b> Drop a block beside another one.</td>
</tr>
<tr>
<td valign="top"><img src="https://github.com/tszones/heroui-editor/releases/download/showcase/blocks.webp" alt="Selecting two blocks and moving them together" width="100%"><br><b>Move several blocks at once.</b> Drag a box around them, or use the keyboard.</td>
<td valign="top"><img src="https://heroui-editor.tszones.com/readme/paste.webp" alt="Pasting a Word document that keeps its heading, list and table" width="100%"><br><b>Paste from Word.</b> Headings, lists and tables stay; Word's fonts and text colors don't come along. Google Docs and Notion work too.</td>
</tr>
<tr>
<td valign="top"><img src="https://github.com/tszones/heroui-editor/releases/download/showcase/phone.webp" alt="Writing a shopping list on a phone and ticking two items" width="100%"><br><b>Write on a phone.</b> The toolbar scrolls sideways and the text stays above the keyboard.</td>
<td valign="top"><img src="https://heroui-editor.tszones.com/readme/images.webp" alt="Dragging a picture next to two others, then changing their order" width="100%"><br><b>Pictures side by side.</b> Drop one next to another, and drag to change the order.</td>
</tr>
<tr>
<td colspan="2" valign="top"><b>And also</b><ul>
<li>Comments on selected words, and suggested changes to accept or reject</li>
<li>Markdown and HTML, in and out</li>
<li>Find and replace, mentions, word count, read-only mode</li>
<li>A separate reader that shows a saved document without loading the editor</li>
<li>Keyboard shortcuts, and input methods for Chinese, Japanese and Korean</li>
</ul></td>
</tr>
</table>

## Is it for you?

**Yes**, if your app uses HeroUI v3 and you want tables, comments or images without
restyling another editor to match.

**Look elsewhere**, if you need several people typing in one document at the same time, or
your app doesn't use HeroUI or Tailwind CSS. The
[comparison](https://heroui-editor.tszones.com/docs/compare) shows when Tiptap, BlockNote,
Plate or another editor fits better.

## Turn on what you need

The toolbar, slash menu and Markdown shortcuts work from the start. The rest is a prop away:

| Prop | What people get |
| --- | --- |
| `blockHandle` | A handle beside each block: drag, make columns, move several at once |
| `blockStyles` | Several looks for tables, code, callouts, quotes, lists and more |
| `comments` | A comment button on selected words |
| `uploadImage` | Images from the computer, by picking, pasting or dropping |
| `statusBar` | Word and character counts |

Two styles come with the package. The [style gallery](https://heroui-editor.tszones.com/components)
has the others, to copy into your project:

```tsx
import { Editor, gridTable, plainCode } from 'heroui-editor';

const blockStyles = { table: [gridTable], code: [plainCode] };

<Editor aria-label="Note" blockHandle blockStyles={blockStyles} />;
```

## Save and change it

`onChange` receives the document as JSON, and `defaultValue` shows it again:

```tsx
<Editor
  aria-label="Note"
  className="h-56"
  defaultValue={note}
  onChange={(state) => save(JSON.stringify(state))}
/>
```

- [Save and load documents](https://heroui-editor.tszones.com/docs/content-state)
- [Match your theme](https://heroui-editor.tszones.com/docs/theming)
- [Copy a toolbar or menu into your project](https://heroui-editor.tszones.com/docs/source-registry), and edit it like your own code
- [Upload images](https://heroui-editor.tszones.com/docs/uploads)
- [Every prop](https://heroui-editor.tszones.com/docs/editor)

## Imports

| Import | Use it for |
| --- | --- |
| `heroui-editor` | `Editor` and the public document API |
| `heroui-editor/runtime` | Lexical context and commands bound to this editor's Lexical instance |
| `heroui-editor/extend` | `defineBlock`, `defineCommand` and `defineTrigger`: blocks, menu items and menus of your own |
| `heroui-editor/table` | Table editing helpers |
| `heroui-editor/blocks` | `BlockEditor`: a smaller editor with only the blocks you import |
| `heroui-editor/locales/*` | The editor in another language, for `messages`: `zh-CN`, `zh-TW`, `ja`, `ko`, `es`, `fr`, `de`, `pt-BR`, `ar` |
| `heroui-editor/migrate` | Convert documents saved by Quill, Tiptap, ProseMirror, BlockNote, Editor.js, Slate, Plate or Draft.js, in a script or on a server |
| `heroui-editor/word` | Open Word documents in the editor: from the menus, by drop and by paste |
| `heroui-editor/docx` | Turn a Word document (.docx) into an editable document, in the browser or on a server |
| `heroui-editor/zip` | Read a .zip archive safely, in the browser or on a server |
| `heroui-editor/reader` | `DocumentReader`: show saved documents without the editor, also in server components |
| `heroui-editor/reader/math`, `/code`, `/mermaid` | Equations, code colors and diagrams for the reader |
| `heroui-editor/reader.css` | Styles for pages that only show documents |
| `heroui-editor/styles.css` | Editor styles and the Tailwind class scan |
| `heroui-editor/package.json` | Package metadata |

## Good to know

The package owns the document, formatting, history and keyboard. Toolbars and menus you copy
into your app stay as you left them when you update the package.

heroui-editor is a community project, built on [Lexical](https://lexical.dev). It is not
affiliated with or endorsed by HeroUI Inc.

Questions and bugs: [GitHub issues](https://github.com/tszones/heroui-editor/issues). [What changed](https://github.com/tszones/heroui-editor/blob/main/CHANGELOG.md).

## License

MIT

The `heroui-editor` core is MIT-licensed and free on npm. HeroUI Editor Pro is a separate, optional
one-time $29 page editor; it is not HeroUI Pro, and the editor API and default install do not require it.
