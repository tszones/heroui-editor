import { Editor } from 'heroui-editor';
import { useMessages } from '../../i18n/provider.tsx';
import { $seedPlayground } from '../../lib/playground-seed.ts';

export default function LiveDocument() {
  const t = useMessages();
  return <Editor aria-label={t.playground.editorLabel} seed={() => $seedPlayground(t.playgroundDocument)} extendedNodes toolbar selectionToolbar slashMenu statusBar />;
}
