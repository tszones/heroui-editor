import { proposeDiff } from 'heroui-editor';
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
import { baseSchemaState } from '../../lib/playground-seed.ts';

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

export function usePlaygroundState() {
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
    proposeDiff(editor, {
      idPrefix: `playground-${run}`,
      edits: [
        {
          type: 'replace',
          targetText: 'Playground document',
          text: 'Playground notes',
        },
        {
          type: 'replace',
          targetText: 'configuration panel',
          text: 'settings panel',
        },
        {
          type: 'insertBlock',
          afterText:
            'A quote block stays inside the same document and history.',
          text: 'Review before publishing',
          blockType: 'bullet',
        },
      ],
    });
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
