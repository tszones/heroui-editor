export const agentPrompts = [
  {
    id: 'setup',
    title: 'Add an editor',
    text: 'Start with the heroui-editor skill or the installation guide. Check this project for React 19, HeroUI v3, Tailwind v4 and Lexical 0.54. heroui-editor is published on npm; install it with the host package manager only if the manifest does not already list it, and with pnpm name the version. Read the installation and quick-start guides. Add an accessible editor using the existing design tokens. Run `npx heroui-editor@latest doctor --json` and resolve what it reports. Verify keyboard editing and dark mode.',
  },
  {
    id: 'toolbar',
    title: 'Customize the toolbar',
    text: 'Read the source-registry guide and inspect the local format-toolbar.tsx. If the host manifest does not already include heroui-editor, install heroui-editor, then use the basic-editor and format-toolbar registry items. Keep only bold, italic, undo and redo. Keep translated labels and selected states. Avoid overwriting local edits. Verify formatting a selection, undo, redo and read-only mode.',
  },
  {
    id: 'persist',
    title: 'Save and restore a document',
    text: 'Read the public content-state guide at https://heroui-editor.tszones.com/docs/content-state. Use the existing storage layer. Restore Lexical JSON with defaultValue, save serialized onChange values, and handle failed writes without losing edits. Test switching documents, undo, reload and a two-lane block. Use synthetic content for tests.',
  },
  {
    id: 'sheet',
    title: 'Edit in a side panel',
    text: 'Start with the heroui-editor skill or the installation guide. If the host project does not already include heroui-editor, install heroui-editor. Read the sheet-editor example source at https://heroui-editor.tszones.com/examples/sheet-editor.md. Adapt the free example to this app. Keep the draft separate from the saved document. Verify that Save commits once, Escape and Cancel discard changes, and focus returns to the trigger. Test at phone width and report the files changed.',
  },
] as const;
