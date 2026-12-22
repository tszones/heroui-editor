import { CodeBlockControls } from './code-controls.tsx';
import { CodeBlockPreviews } from './code-previews.tsx';

/** What React draws in and around code blocks. Load it with `import()`. */
export function CodeLayer() {
  return (
    <>
      <CodeBlockControls />
      <CodeBlockPreviews />
    </>
  );
}
