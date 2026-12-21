import { Editor } from 'heroui-editor';
import type {
  LexicalEditor,
  SerializedEditorState,
} from 'heroui-editor/runtime';
import { useI18n } from '../../i18n/provider.tsx';
import { uploadHostedImage } from '../../lib/hosted-image.ts';
import type { PlaygroundConfig } from '../../lib/playground-config.ts';
import { effectiveConfig } from '../../lib/playground-config.ts';
import { readLocalImage } from '../../lib/playground-image.ts';
import {
  seedBasePlaygroundDocument,
  seedPlaygroundDocument,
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
      ariaLabel={t.playground.editorLabel}
      className="playground-editor"
      seed={
        effective.extendedNodes
          ? seedPlaygroundDocument
          : seedBasePlaygroundDocument
      }
      initialState={initialState}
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
        floatingToolbar: config.floatingToolbarVariant,
        heading: config.headingVariant,
        slashMenu: config.slashMenuVariant,
      }}
      slashMenu={config.slashMenu}
      floatingToolbar={config.floatingToolbar}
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
      maxLength={config.maxLength ?? undefined}
      placeholder={config.placeholder}
      locale={config.locale === 'inherit' ? undefined : config.locale}
    />
  );
}
