import { proposeEdits } from 'heroui-editor';
import type {
  LexicalEditor,
  SerializedEditorState,
} from 'heroui-editor/runtime';
import { useRef, useState } from 'react';
import {
  defaultPlaygroundConfig,
  effectiveConfig,
  normalizeConfig,
  type PlaygroundConfig,
  readConfigFromSearch,
  shareUrlFor,
} from '../../lib/playground-config.ts';
import {
  baseSchemaState,
  chosenBlocksState,
} from '../../lib/playground-fit.ts';
import type { PlaygroundDocument } from '../../lib/playground-sample.ts';
import { getThemeSnapshot } from '../../lib/theme-store.ts';
import { type EditorPlace, readPlace, restorePlace } from './editor-place.ts';

function initialConfig() {
  if (typeof window === 'undefined') return defaultPlaygroundConfig;
  return readConfigFromSearch(window.location.search);
}

export function syncConfigUrl(next: PlaygroundConfig) {
  if (typeof window === 'undefined') return;
  window.history.replaceState(
    window.history.state,
    '',
    shareUrlFor(next, window.location.href, getThemeSnapshot().preset)
  );
}

/** An editor reads what it can contain once, so another answer needs another editor. */
function schemaOf(config: PlaygroundConfig) {
  if (config.kind !== 'full') return `${config.kind}-${config.blocks.join()}`;
  return effectiveConfig(config).extendedNodes ? 'extended' : 'base';
}

function fittedState(config: PlaygroundConfig, state: SerializedEditorState) {
  if (config.kind !== 'full') return chosenBlocksState(state, config.blocks);
  return effectiveConfig(config).extendedNodes ? state : baseSchemaState(state);
}

export function usePlaygroundState(document: PlaygroundDocument) {
  const [config, setConfig] = useState<PlaygroundConfig>(initialConfig);
  // The document is only read again when another editor takes over, on a schema
  // or reset change. Saving it on every change would serialize the whole
  // document and redraw the page on each keystroke.
  const documentState = useRef<SerializedEditorState | null>(null);
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [documentRevision, setDocumentRevision] = useState(0);
  const [suggestRun, setSuggestRun] = useState(0);
  const place = useRef<EditorPlace | null>(null);
  const schemaKey = `${schemaOf(config)}-${documentRevision}`;
  const initialState = documentState.current
    ? fittedState(config, documentState.current)
    : null;

  const updateConfig = (next: PlaygroundConfig) => {
    const normalized = normalizeConfig(next);
    if (editor && schemaOf(normalized) !== schemaOf(config)) {
      place.current = readPlace(editor);
      documentState.current = editor.getEditorState().toJSON();
    }
    setConfig(normalized);
    syncConfigUrl(normalized);
  };

  const resetDocument = () => {
    place.current = null;
    documentState.current = null;
    setDocumentRevision((value) => value + 1);
  };

  const suggest = () => {
    if (!editor) return;
    const run = suggestRun + 1;
    setSuggestRun(run);
    proposeEdits(
      editor,
      [
        {
          type: 'replace',
          targetText: document.heading,
          text: document.suggestions.heading,
        },
        {
          type: 'replace',
          targetText: document.checks[1],
          text: document.suggestions.check,
        },
        {
          type: 'insertBlock',
          afterText: document.quote,
          text: document.suggestions.block,
          blockType: 'bullet',
        },
      ],
      { idPrefix: `playground-${run}` }
    );
  };

  return {
    config,
    editor,
    schemaKey,
    initialState,
    updateConfig,
    resetDocument,
    resetConfig: () => updateConfig(defaultPlaygroundConfig),
    setEditor: (next: LexicalEditor) => {
      setEditor(next);
      if (place.current) restorePlace(next, place.current);
      place.current = null;
    },
    suggest,
  };
}
