import { Button } from '@heroui/react';
import { Editor } from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
} from 'heroui-editor/runtime';
import { useState } from 'react';

import { useExampleActions } from './use-example-actions.ts';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createTextNode(
          'The same document, with colors inherited from HeroUI. Select some text to try the controls.'
        )
      )
    );
}

export default function CustomThemeExample() {
  const actions = useExampleActions().theme;
  const [dark, setDark] = useState(false);

  return (
    <div className="flex flex-col items-start gap-3">
      <Button
        size="sm"
        variant="secondary"
        onPress={() => setDark((value) => !value)}
      >
        {dark ? actions.useLight : actions.useDark}
      </Button>
      <div
        className={
          dark ? 'dark w-full text-foreground' : 'light w-full text-foreground'
        }
        data-theme={dark ? 'dark' : 'light'}
      >
        <Editor seed={$seed} statusBar className="h-64" />
      </div>
    </div>
  );
}
