/** `Editor` props under the names of 0.8. */
import type { SerializedEditorState } from 'lexical';
import type { ReactElement } from 'react';
import { warnOld } from './deprecation.ts';
import type { EditorChangeDetails, EditorProps } from './editor-config.ts';
import { isSavedDocument } from './editor-history.ts';
import type { SuggestionMenuDefinition } from './trigger-menu-types.ts';

export interface OldEditorProps {
  /** @deprecated Use `aria-label`. */
  ariaLabel?: string;
  /** @deprecated Use `defaultValue`. */
  initialState?: SerializedEditorState | string | null;
  /** @deprecated Use `selectionToolbar`. */
  floatingToolbar?: boolean | ReactElement;
  /** @deprecated Use the second argument of `onChange`. */
  onChangeDetails?: (details: EditorChangeDetails) => void;
  /** @deprecated Use `extensions` with `defineTrigger`. */
  suggestionMenus?: readonly SuggestionMenuDefinition[];
}

/** `initialState` never took Markdown, so other text stays a broken document. */
function savedOnly(value: OldEditorProps['initialState']) {
  return typeof value === 'string' && value !== '' && !isSavedDocument(value)
    ? '{}'
    : value;
}

/** The same props under their current names. */
export function currentProps<Props extends Partial<EditorProps>>({
  ariaLabel,
  initialState,
  floatingToolbar,
  onChangeDetails,
  ...props
}: Props) {
  const next: Omit<Partial<EditorProps>, keyof OldEditorProps> = props;
  // `WritingMenus` still takes them.
  if (props.suggestionMenus)
    warnOld('Editor `suggestionMenus`', '`extensions` with `defineTrigger`');
  if (ariaLabel !== undefined) {
    warnOld('Editor `ariaLabel`', '`aria-label`');
    next['aria-label'] ??= ariaLabel;
  }
  if (initialState !== undefined) {
    warnOld('Editor `initialState`', '`defaultValue`');
    next.defaultValue ??= savedOnly(initialState);
  }
  if (floatingToolbar !== undefined) {
    warnOld('Editor `floatingToolbar`', '`selectionToolbar`');
    next.selectionToolbar ??= floatingToolbar;
  }
  if (onChangeDetails) {
    warnOld(
      'Editor `onChangeDetails`',
      '`onChange(state, { text, isEmpty, words, characters })`'
    );
    const { onChange } = next;
    next.onChange = (state, details) => {
      onChange?.(state, details);
      onChangeDetails(details);
    };
  }
  return next;
}
