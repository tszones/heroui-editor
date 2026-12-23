import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { SerializedEditorState } from 'heroui-editor/runtime';

/** `version` goes up with every save, so an old copy can be noticed. */
export type Saved = {
  /** Markdown for the first visit, then what the editor gave us. */
  content: SerializedEditorState | string;
  version: number;
};

const file = 'data/document.json';

const first = `# Opening week

We open the new shop on Monday at nine.

Coffee is free for the first hundred guests. Everybody else gets a cookie.

Please tell your friends.`;

export function readSaved(): Saved {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return { content: first, version: 0 };
  }
}

/**
 * Returns the new version, or undefined when somebody else saved first.
 * Without `await` in here, two saves at the same moment still take turns.
 */
export function save({ content, version }: Saved) {
  if (readSaved().version !== version) return;
  mkdirSync('data', { recursive: true });
  writeFileSync(file, JSON.stringify({ content, version: version + 1 }));
  return version + 1;
}
