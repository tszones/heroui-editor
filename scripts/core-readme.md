# heroui-editor

A React 19 block editor for HeroUI v3, Tailwind CSS v4 and Lexical 0.54.
`heroui-editor` is published on npm under the MIT license.

The package owns the document model, formatting, history and keyboard behavior.
Copy the toolbar and layout into your app when those controls should live in your
repository. Later package updates do not overwrite the copied files.

## Install

The host needs React 19, React DOM 19, HeroUI v3 (`@heroui/react` and
`@heroui/styles`) and Tailwind CSS v4. Install `@heroui-pro/react` only when the
app uses HeroUI Pro components or Pro themes. The editor core does not require it.

```bash
bun add heroui-editor
npm install heroui-editor
pnpm add heroui-editor
yarn add heroui-editor
```

Strict TypeScript projects that set an explicit `lib` list should include
`ES2023.Intl` and `ESNext.Disposable` beside the DOM and ECMAScript libraries
already in use.

## Styles

Add these imports, in order, to the stylesheet Tailwind processes.
`heroui-editor/styles.css` scans classes in the compiled `dist`.

```css
@import "tailwindcss";
@import "@heroui/styles";
/* Optional: only when using HeroUI Pro components or themes */
/* @import "@heroui-pro/react/css"; */
/* Optional: an official Design System or Pro theme export */
@import "heroui-editor/styles.css";
```

## Use the editor

```tsx
import { Editor } from 'heroui-editor';

export function Note() {
  return (
    <Editor
      ariaLabel="Note"
      className="h-56"
      onChange={(state) => {
        void state;
      }}
    />
  );
}
```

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

## Public entries

| Import | Use it for |
| --- | --- |
| `heroui-editor` | `Editor` and the public document API |
| `heroui-editor/runtime` | Lexical context and commands bound to this editor's Lexical instance |
| `heroui-editor/table` | Table editing helpers |
| `heroui-editor/styles.css` | Tailwind scan of the compiled package |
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
