export const agentPrompts = [
  {
    id: 'setup',
    title: 'Add an editor',
    text: 'Start with the heroui-editor skill or the installation status guide. Check this project for React 19, HeroUI v3, Tailwind v4 and Lexical 0.54. The npm package is not published yet; use the Playground and source registry to inspect the API, and only run package commands when the host already provides the package. Read the installation and quick-start guides. Add an accessible editor using the existing design tokens. Verify keyboard editing and dark mode.',
  },
  {
    id: 'toolbar',
    title: 'Customize the toolbar',
    text: 'Read the source-registry guide and inspect the local format-toolbar.tsx. The npm package is not published yet; use the basic-editor and format-toolbar registry items when the host already provides the core package. Keep only bold, italic, undo and redo. Keep translated labels and selected states. Avoid overwriting local edits. Verify formatting a selection, undo, redo and read-only mode.',
  },
  {
    id: 'persist',
    title: 'Save and restore a document',
    text: 'Read the public content-state guide at https://heroui-editor.tszones.com/docs/content-state. Use the existing storage layer. Restore Lexical JSON with initialState, save serialized onChange values, and handle failed writes without losing edits. Test switching documents, undo, reload and a two-lane block. Use synthetic content for tests.',
  },
  {
    id: 'sheet',
    title: 'Edit in a side panel',
    text: 'Start with the heroui-editor skill or the installation status guide. The npm package is not published yet; adapt this example only when the host project already provides the core package. Read the sheet-editor example source at https://heroui-editor.tszones.com/examples/sheet-editor.md. Adapt the free example to this app. Keep the draft separate from the saved document. Verify that Save commits once, Escape and Cancel discard changes, and focus returns to the trigger. Test at phone width and report the files changed.',
  },
] as const;
