import type {
  LexicalEditor,
  SerializedEditorState,
} from 'heroui-editor/runtime';
import { useI18n } from '../../i18n/provider.tsx';
import type { PlaygroundConfig } from '../../lib/playground-config.ts';
import { EditorLanguagePreview } from '../editor-language.tsx';
import { PlaygroundConfigPanel } from './config-panel.tsx';
import { PlaygroundExportPanel } from './export-panel.tsx';
import { PlaygroundEditor } from './playground-editor.tsx';
import { PlaygroundToolbar } from './playground-toolbar.tsx';
import { PlaygroundReviewPanels } from './review-panels.tsx';

export function PlaygroundWorkspace({
  config,
  schemaKey,
  initialState,
  editor,
  panelOpen,
  onSelectConfig,
  onTogglePanel,
  onOpenDrawer,
  onResetDocument,
  onResetConfig,
  onEditorReady,
  onChange,
  onSuggest,
}: {
  config: PlaygroundConfig;
  schemaKey: string;
  initialState: SerializedEditorState | null;
  editor: LexicalEditor | null;
  panelOpen: boolean;
  onSelectConfig: (next: PlaygroundConfig) => void;
  onTogglePanel: () => void;
  onOpenDrawer: () => void;
  onResetDocument: () => void;
  onResetConfig: () => void;
  onEditorReady: (editor: LexicalEditor) => void;
  onChange: (state: SerializedEditorState) => void;
  onSuggest: () => void;
}) {
  const { locale, t } = useI18n();
  const language = config.locale === 'inherit' ? locale : config.locale;
  return (
    <>
      <PlaygroundToolbar
        config={config}
        panelOpen={panelOpen}
        onSelect={onSelectConfig}
        onTogglePanel={onTogglePanel}
        onOpenDrawer={onOpenDrawer}
        onResetDocument={onResetDocument}
      />
      <div
        className="playground-workspace"
        data-panel-open={panelOpen || undefined}
      >
        <div className="playground-main">
          <div className="playground-stage">
            <EditorLanguagePreview language={language}>
              <PlaygroundEditor
                config={config}
                schemaKey={schemaKey}
                initialState={initialState}
                onEditorReady={onEditorReady}
                onChange={onChange}
              />
              <PlaygroundReviewPanels
                editor={editor}
                config={config}
                onSuggest={onSuggest}
              />
            </EditorLanguagePreview>
          </div>
          <PlaygroundExportPanel config={config} />
        </div>
        <aside
          id="playground-panel"
          className="playground-panel"
          aria-label={t.playground.settings}
          hidden={!panelOpen}
        >
          <PlaygroundConfigPanel
            config={config}
            onChange={onSelectConfig}
            onReset={onResetConfig}
          />
        </aside>
      </div>
    </>
  );
}
