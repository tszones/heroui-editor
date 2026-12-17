/** Code snippets shown on the landing page, highlighted at build time. */
export const landingSnippets = {
  usage: {
    lang: 'tsx',
    code: `import { Editor } from 'heroui-editor';
import { FormatToolbar } from './format-toolbar';

export function Note() {
  return (
    <Editor
      ariaLabel="Note"
      toolbar={<FormatToolbar />}
    />
  );
}`,
  },
  markdownShortcuts: {
    lang: 'markdown',
    code: `# Release notes
- [x] Check the shortcuts
/table ↵`,
  },
  toolbar: {
    lang: 'tsx',
    code: `<Editor
  toolbar={<FormatToolbar />}
  statusBar
/>`,
  },
  stylesPreset: {
    lang: 'css',
    code: `@import "tailwindcss";
@import "@heroui/styles";
/* Optional: HeroUI Pro components/themes */
/* @import "@heroui-pro/react/css"; */
@import "heroui-editor/styles.css";`,
  },
  portable: {
    lang: 'tsx',
    code: `const markdown = exportMarkdown(editor);
const json = editor.getEditorState().toJSON();
importMarkdown(editor, markdown);`,
  },
  compose: {
    lang: 'tsx',
    code: `<Editor
  mentions={[{ id: 'mina', name: 'Mina' }]}
  textPatterns
  embeds
/>`,
  },
} as const;

export type LandingSnippetId = keyof typeof landingSnippets;
