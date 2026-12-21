# HeroUI Editor

A React 19 block editor for HeroUI v3, Tailwind CSS v4 and Lexical 0.54.
`heroui-editor@0.1.0` is published on npm under the MIT license.

```bash
bun add heroui-editor
# npm install heroui-editor
# pnpm add heroui-editor
# yarn add heroui-editor
```

Load the following imports in order in the stylesheet processed by Tailwind.

```css
@import "tailwindcss";
@import "@heroui/styles";
@import "heroui-editor/styles.css";
```

```tsx
import { Editor } from 'heroui-editor';

export function Note() {
  return <Editor ariaLabel="Note" className="h-56" />;
}
```

The writing canvas follows the theme background. Pass `canvas="surface"` for a
card, or `canvas="transparent"` to show the parent through the document. Toolbar,
status bar, and block chrome stay on their own tokens.

To customize the buttons or layout, copy the editable `basic-editor.tsx` and
`format-toolbar.tsx` source into your project from
<https://heroui-editor.tszones.com/docs/source-registry>. Package updates leave those
files alone. Import Lexical context and commands from `heroui-editor/runtime` to share
the editor's Lexical instance. Strict TypeScript projects with explicit libraries
should include `ES2023.Intl` and `ESNext.Disposable`.

The package includes compiled ESM, TypeScript declarations, the
MIT-licensed `src/` source and the Tailwind entry. Source and issues:
<https://github.com/tszones/heroui-editor>. This independent project is unaffiliated
with HeroUI Inc.
