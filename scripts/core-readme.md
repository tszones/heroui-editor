# heroui-editor

A React 19 block editor for HeroUI v3, Tailwind CSS v4 and Lexical 0.54.
`heroui-editor` is published on npm under the MIT license.

The package owns the document model, formatting, history and keyboard behavior.
Copy the toolbar and layout into your app when those controls should live in your
repository. Later package updates do not overwrite the copied files.

## Install

The editor runs on React 19, HeroUI v3 and Tailwind CSS v4. Install it with one of:

```bash
npm install heroui-editor @heroui/react @heroui/styles
pnpm add heroui-editor @heroui/react @heroui/styles
yarn add heroui-editor @heroui/react @heroui/styles
bun add heroui-editor @heroui/react @heroui/styles
```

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
  return <Editor ariaLabel="Note" className="h-56" />;
}
```

The [installation guide](https://heroui-editor.tszones.com/docs/installation)
has the exact files for Next.js, Vite, React Router, TanStack Start and Astro,
and [explains common setup errors](https://heroui-editor.tszones.com/docs/installation#fix-setup).
To try the editor without installing anything, [open the Vite example in StackBlitz](https://stackblitz.com/github/tszones/heroui-editor/tree/main/examples/vite?file=src/app.tsx).

`ariaLabel` names the editable surface. `className` sets the editor height.
`onChange` receives serialized Lexical state for the host to store. There is no
controlled `value` prop.

`variants` changes presentation only. Each omitted group, and any unknown value,
stays on `default`.

```tsx
<Editor
  ariaLabel="Note"
  className="h-56"
  variants={{
    table: 'striped',
    floatingToolbar: 'pill',
    heading: 'editorial',
    slashMenu: 'compact',
  }}
/>
```

### Bring your own toolbar and menus

`floatingToolbar`, `slashMenu` and `toolbar` also accept an element. The package
exports the behavior without a look: `SelectionToolbar`, `SlashMenuPopover` and
`DocumentToolbar`, with hooks for block types, colors and the current selection.

```tsx
import { Editor, SelectionLinkButton, SelectionToolbar } from 'heroui-editor';

<Editor
  ariaLabel="Note"
  floatingToolbar={
    <SelectionToolbar className="rounded-lg bg-overlay p-1 shadow-overlay">
      <SelectionLinkButton />
    </SelectionToolbar>
  }
/>;
```

Finished ones to try and copy: <https://heroui-editor.tszones.com/components>

### Let writers pick the look of a block

`blockStyles` lists the styles offered for tables, code blocks, callouts, quotes,
lists, dividers, collapsible sections, images and links. The first is the default.
Copy more from the page above; two come with the package:

```tsx
import { Editor, gridTable, plainCode } from 'heroui-editor';

const blockStyles = { table: [gridTable], code: [plainCode] };

<Editor ariaLabel="Note" blockStyles={blockStyles} />;
```

## Public entries

| Import | Use it for |
| --- | --- |
| `heroui-editor` | `Editor` and the public document API |
| `heroui-editor/runtime` | Lexical context and commands bound to this editor's Lexical instance |
| `heroui-editor/table` | Table editing helpers |
| `heroui-editor/locales/zh-CN` | Every label in Simplified Chinese, for `messages` |
| `heroui-editor/migrate` | Convert documents saved by Quill, in a script or on a server |
| `heroui-editor/reader` | `DocumentReader`: show saved documents without the editor, also in server components |
| `heroui-editor/reader/math`, `/code`, `/mermaid` | Equations, code colors and diagrams for the reader |
| `heroui-editor/reader.css` | Styles for pages that only show documents |
| `heroui-editor/styles.css` | Editor styles and the Tailwind class scan |
| `heroui-editor/package.json` | Package metadata |

## What is included

- Block documents and interchange: headings, lists, quotes, dividers, Markdown shortcuts, plus Markdown and HTML import and export.
- Tables, Prism code blocks, Mermaid diagrams loaded on demand, and image blocks. Image upload stays in the host through an optional handler.
- Anchored comment threads, and reviewable insert, delete and replace suggestions. A local demo can show an AI-style diff. The package does not call an AI provider.
- HeroUI theme tokens, including light, dark and the active palette. `variants.table` is `default`, `striped`, `minimal` or `card`. `variants.floatingToolbar` is `default`, `pill` or `minimal`. `variants.heading` is `default`, `editorial` or `compact`. `variants.slashMenu` is `default`, `compact` or `spacious`.
- Editable toolbar and layout source from the source registry. Copy those files into the app. Upgrading this package leaves them untouched.

Real-time collaboration is not part of this package. Suggestions are reviewed in the document; connecting a model is the host's job.

## Documentation

- Docs: <https://heroui-editor.tszones.com>
- Components: <https://heroui-editor.tszones.com/components>
- Playground: <https://heroui-editor.tszones.com/playground>
- Source registry: <https://heroui-editor.tszones.com/docs/source-registry>
- npm: <https://www.npmjs.com/package/heroui-editor>
- Source: <https://github.com/tszones/heroui-editor>
- Issues: <https://github.com/tszones/heroui-editor/issues>

## License

MIT. See `LICENSE`.

This is an independent project. It is not affiliated with or endorsed by HeroUI Inc.
