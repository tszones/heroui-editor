import type {
  LexicalEditor,
  SerializedEditorState,
} from 'heroui-editor/runtime';
import { useI18n } from '../../i18n/provider.tsx';
import type { PlaygroundConfig } from '../../lib/playground-config.ts';
import { EditorLanguagePreview } from '../editor-language.tsx';
import { useLibrary } from '../../ui/library.ts';
import { StarterLink } from '../library-guide.tsx';
import { ProjectButton } from '../project/project-buttons.tsx';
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
              />
              <PlaygroundReviewPanels
                editor={editor}
                config={config}
                onSuggest={onSuggest}
              />
            </EditorLanguagePreview>
          </div>
          {useLibrary() === 'hero' ? <PlaygroundExportPanel config={config} /> : (
            <aside className="library-guide">
              <p>{locale === 'zh-CN'
                ? '下载固定的 shadcn/ui 起步示例，包含基础格式、斜杠菜单和代码块。下载内容不含当前草稿、设置或商业扩展。'
                : 'Download a fixed shadcn/ui example with basic formatting, slash commands and code blocks. It excludes your draft, settings and commercial extensions.'}</p>
              <ProjectButton action="download" load={async () => (await import('../../ui/shadcn/project.ts')).starterFiles} />{' '}
              <StarterLink />
            </aside>
          )}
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
