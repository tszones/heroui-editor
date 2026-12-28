import { proposeEdits } from 'heroui-editor';
import type {
  LexicalEditor,
  SerializedEditorState,
} from 'heroui-editor/runtime';
import { useLayoutEffect, useRef, useState } from 'react';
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
import {
  PlaygroundDraft,
  resumeHistory,
  useDraftRoute,
} from './playground-draft.ts';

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

export function usePlaygroundState(
  document: PlaygroundDocument,
  id: number,
  previous?: PlaygroundDraft
) {
  const [draft] = useState(
    () => previous ?? new PlaygroundDraft(id, initialConfig())
  );
  useDraftRoute(draft);
  const [config, setConfig] = useState(draft.config);
  const resume = useRef(draft.snapshot);
  // The document is only read again when another editor takes over, on a schema
  // or reset change. Saving it on every change would serialize the whole
  // document and redraw the page on each keystroke.
  const documentState = useRef<SerializedEditorState | null>(null);
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [documentRevision, setDocumentRevision] = useState(0);
  const [panelOpen, setPanelOpen] = useState(draft.panelOpen);
  const place = useRef<EditorPlace | null>(draft.snapshot?.place ?? null);
  const [restored] = useState(() => draft.snapshot?.state.toJSON() ?? null);
  useLayoutEffect(() => {
    if (!editor) return;
    if (resume.current) resumeHistory(editor, resume.current);
    resume.current = undefined;
    return draft.watch(editor);
  }, [draft, editor]);
  const schemaKey = `${schemaOf(config)}-${documentRevision}`;
  const initialState = documentState.current
    ? fittedState(config, documentState.current)
    : documentRevision === 0
      ? restored
      : null;

  const updateConfig = (next: PlaygroundConfig) => {
    const normalized = normalizeConfig(next);
    if (editor && schemaOf(normalized) !== schemaOf(config)) {
      place.current = readPlace(editor);
      documentState.current = editor.getEditorState().toJSON();
    }
    draft.config = normalized;
    setConfig(normalized);
    syncConfigUrl(normalized);
  };

  const resetDocument = () => {
    draft.reset();
    place.current = null;
    documentState.current = null;
    setDocumentRevision((value) => value + 1);
  };

  const suggest = () => {
    if (!editor) return;
    const run = ++draft.suggestRun;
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
    panelOpen,
    togglePanel: () => {
      draft.panelOpen = !panelOpen;
      setPanelOpen(draft.panelOpen);
    },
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
