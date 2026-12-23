import { useMemo } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { currentHighlight, highlightColors, textColors } from './text-style.ts';
import { setTextStyle } from './text-style-command.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useEditorSelector } from './use-editor-selector.ts';

export interface ColorOption {
  /** Theme variable written to the text, or an empty string to reset it. */
  value: string;
  label: string;
  isActive: boolean;
}

/** Text and highlight colors for the selection. Values are theme variables. */
export function useTextColors() {
  const editor = useEditorComposer();
  const { colors } = useEditorMessages();
  const color = useEditorSelector((state) => state.selection.color);
  const highlight = useEditorSelector(
    (state) => state.selection.backgroundColor
  );
  return useMemo(() => {
    const list = (
      options: typeof textColors | typeof highlightColors,
      value: string
    ): ColorOption[] =>
      options.map(({ id, name }) => ({
        value: id,
        label: colors[name],
        isActive: id === value,
      }));
    return {
      color,
      highlight,
      textOptions: list(textColors, color),
      highlightOptions: list(highlightColors, currentHighlight(highlight)),
      setColor: (value: string) => setTextStyle(editor, { color: value }),
      setHighlight: (value: string) =>
        setTextStyle(editor, { backgroundColor: value }),
    };
  }, [color, colors, editor, highlight]);
}
