import { Button, Tooltip } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { Maximize2, Minimize2 } from 'lucide-react';
import { type ComponentPropsWithRef, useRef } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { useFullscreen } from './fullscreen.tsx';
import { useApplePlatform } from './platform.ts';
import { shortcutText } from './shortcut-text.ts';
import { ShortcutTip } from './shortcuts.tsx';

/** React Aria buttons drop `aria-keyshortcuts`. */
const withShortcut = (props: ComponentPropsWithRef<'button'>) => (
  <button type="button" {...props} aria-keyshortcuts="Alt+Shift+F" />
);

export default function FullscreenToggle() {
  const [editor] = useLexicalComposerContext();
  const writing = useRef(false);
  const { commands, keys } = useEditorMessages();
  const apple = useApplePlatform();
  const state = useFullscreen();
  if (!state) return null;
  const Icon = state.isFullscreen ? Minimize2 : Maximize2;
  const label = state.isFullscreen
    ? commands.exitFullscreen
    : commands.fullscreen;
  const press = () => {
    state.toggle();
    // Pressing a button takes the focus. Writing goes on where it was.
    if (writing.current)
      editor.getRootElement()?.focus({ preventScroll: true });
    writing.current = false;
  };
  return (
    <span
      className="contents"
      onPointerDownCapture={() => {
        writing.current = editor.getRootElement() === document.activeElement;
      }}
    >
      <Tooltip delay={600}>
        <Button
          render={withShortcut}
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={label}
          className="size-8 min-w-8 rounded-md"
          onPress={press}
        >
          <Icon className="size-4" />
        </Button>
        <Tooltip.Content>
          <ShortcutTip
            label={label}
            text={apple ? '⌥⇧F' : shortcutText('Alt+Shift+F', keys)}
          />
        </Tooltip.Content>
      </Tooltip>
    </span>
  );
}
