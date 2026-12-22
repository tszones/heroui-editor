import { Editor } from 'heroui-editor';
import type {
  LexicalEditor,
  SerializedEditorState,
} from 'heroui-editor/runtime';
import { readLocalFile } from '../../examples/files.tsx';
import { useI18n } from '../../i18n/provider.tsx';
import { uploadHostedImage } from '../../lib/hosted-image.ts';
import type { PlaygroundConfig } from '../../lib/playground-config.ts';
import {
  effectiveConfig,
  headingLevelList,
} from '../../lib/playground-config.ts';
import { readLocalImage } from '../../lib/playground-image.ts';
import {
  $seedBasePlayground,
  $seedPlayground,
} from '../../lib/playground-seed.ts';

const people = [
  { id: 'design', name: 'Mina' },
  { id: 'engineering', name: 'Leo' },
];
const phrases = ['release notes', 'release checklist'];

export function PlaygroundEditor({
  config,
  schemaKey,
  initialState,
  onEditorReady,
  onChange,
}: {
  config: PlaygroundConfig;
  schemaKey: string;
  initialState: SerializedEditorState | null;
  onEditorReady: (editor: LexicalEditor) => void;
  onChange: (state: SerializedEditorState) => void;
}) {
  const { t } = useI18n();
  const effective = effectiveConfig(config);
  const uploadImage = config.uploadImage
    ? config.imageUploadTarget === 'hosted'
      ? uploadHostedImage
      : readLocalImage
    : undefined;
  return (
    <Editor
      key={schemaKey}
      aria-label={t.playground.editorLabel}
      className="playground-editor"
      seed={() =>
        effective.extendedNodes
          ? $seedPlayground(t.playgroundDocument)
          : $seedBasePlayground(t.playgroundDocument)
      }
      defaultValue={initialState}
      onEditorReady={onEditorReady}
      onChange={onChange}
      toolbar={
        config.toolbar
          ? config.toolbarVariant === 'compact'
            ? 'compact'
            : true
          : false
      }
      toolbarPosition={config.toolbarPosition}
      variants={{
        table: config.tableVariant,
        selectionToolbar: config.selectionToolbarVariant,
        heading: config.headingVariant,
        slashMenu: config.slashMenuVariant,
      }}
      headingLevels={headingLevelList(config.headingLevels)}
      headingLinks={config.headingLinks}
      fullscreen={config.fullscreen}
      slashMenu={config.slashMenu}
      selectionToolbar={config.selectionToolbar}
      comments={effective.comments}
      blockHandle={config.blockHandle}
      tableHoverActions={config.tableHoverActions}
      codeBlockWrap={config.codeBlockWrap}
      statusBar={config.statusBar}
      readOnly={config.readOnly}
      emoji={config.emoji}
      textPatterns={config.textPatterns}
      contextMenu={config.contextMenu}
      extendedNodes={effective.extendedNodes}
      embeds={effective.embeds}
      equations={effective.equations}
      dictation={config.dictation}
      mentions={config.mentions ? people : undefined}
      completions={config.completions ? phrases : undefined}
      uploadImage={uploadImage}
      uploadFile={effective.uploadFile ? readLocalFile : undefined}
      maxLength={config.maxLength ?? undefined}
      placeholder={config.placeholder}
    />
  );
}
