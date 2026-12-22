import { Maximize2, Minimize2 } from 'lucide-react';
import { type ComponentPropsWithRef, useRef } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { useFullscreen } from './fullscreen.tsx';
import { IconButton } from './icon-button.tsx';
import { useApplePlatform } from './platform.ts';
import { shortcutText } from './shortcut-text.ts';
import { ShortcutTip } from './shortcuts.tsx';
import { useEditorComposer } from './use-editor-instance.ts';

/** React Aria buttons drop `aria-keyshortcuts`. */
const withShortcut = (props: ComponentPropsWithRef<'button'>) => (
  <button type="button" {...props} aria-keyshortcuts="Alt+Shift+F" />
);

export default function FullscreenToggle() {
  const editor = useEditorComposer();
  const writing = useRef(false);
  const { commands, keys } = useEditorMessages();
  const apple = useApplePlatform();
  const state = useFullscreen();
  if (!state) return null;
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
      <IconButton
        label={label}
        icon={state.isFullscreen ? Minimize2 : Maximize2}
        render={withShortcut}
        tooltip={
          <ShortcutTip
            label={label}
            text={apple ? '⌥⇧F' : shortcutText('Alt+Shift+F', keys)}
          />
        }
        onPress={press}
      />
    </span>
  );
}
