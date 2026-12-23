import { useState } from 'react';

/** Forgets the document an example keeps in the browser between visits. */
function clearExampleStorage(example: string) {
  try {
    localStorage.removeItem(`heroui-editor-${example}-example`);
    localStorage.removeItem(`heroui-editor-${example}-example-zh-CN`);
  } catch {
    // Storage can be blocked; then nothing was kept.
  }
}

/** The key that remounts an example, and the action that starts it over. */
export function useExampleReset(example: string) {
  const [revision, setRevision] = useState(0);
  const reset = () => {
    clearExampleStorage(example);
    setRevision((value) => value + 1);
  };
  return [revision, reset] as const;
}
