import { proposeEdits } from 'heroui-editor';
import type {
  LexicalEditor,
  SerializedEditorState,
} from 'heroui-editor/runtime';
import { useState } from 'react';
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
  type PlaygroundDocument,
} from '../../lib/playground-seed.ts';

function initialConfig() {
  if (typeof window === 'undefined') return defaultPlaygroundConfig;
  return readConfigFromSearch(window.location.search);
}

function syncConfigUrl(next: PlaygroundConfig) {
  if (typeof window === 'undefined') return;
  window.history.replaceState(
    window.history.state,
    '',
    shareUrlFor(next, window.location.href)
  );
}

export function usePlaygroundState(document: PlaygroundDocument) {
  const [config, setConfig] = useState<PlaygroundConfig>(initialConfig);
  const [documentState, setDocumentState] =
    useState<SerializedEditorState | null>(null);
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [documentRevision, setDocumentRevision] = useState(0);
  const [suggestRun, setSuggestRun] = useState(0);
  const effective = effectiveConfig(config);
  const schemaKey = `${effective.extendedNodes ? 'extended' : 'base'}-${documentRevision}`;
  const initialState = effective.extendedNodes
    ? documentState
    : documentState
      ? baseSchemaState(documentState)
      : null;

  const updateConfig = (next: PlaygroundConfig) => {
    const normalized = normalizeConfig(next);
    setConfig(normalized);
    syncConfigUrl(normalized);
  };

  const resetDocument = () => {
    setDocumentState(null);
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
    setEditor,
    setDocumentState,
    suggest,
  };
}
