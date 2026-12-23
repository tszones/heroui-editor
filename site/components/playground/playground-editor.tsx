import { Editor, type EditorProps } from 'heroui-editor';
import { type ComponentType, useMemo } from 'react';
import { readLocalFile } from '../../examples/files.tsx';
import { useI18n } from '../../i18n/provider.tsx';
import { isBlockStyleId, styledBlock } from '../../lib/block-style-groups.ts';
import { shownStyles } from '../../lib/builder-styles.ts';
import { isStyleId } from '../../lib/component-styles.ts';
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
import { editorProps } from '../../lib/style-usage.ts';
import { type LoadedStyle, useStyles } from './builder-style-modules.ts';
import { BuiltEditor, type PreviewProps } from './built-editor.tsx';

const people = [
  { id: 'design', name: 'Mina' },
  { id: 'engineering', name: 'Leo' },
];
const phrases = ['release notes', 'release checklist'];

export function PlaygroundEditor(props: PreviewProps) {
  return props.config.kind === 'full' ? (
    <FullEditor {...props} />
  ) : (
    <BuiltEditor {...props} />
  );
}

type EditorLook = Pick<
  EditorProps,
  | 'blockStyles'
  | 'selectionToolbar'
  | 'slashMenu'
  | 'toolbar'
  | 'toolbarPosition'
>;

/** The chosen styles as props, the way `playground-code.ts` writes them. */
function styleLook(
  shown: string,
  loaded: ReadonlyMap<string, LoadedStyle>
): EditorLook {
  const blockStyles: Record<string, unknown[]> = {};
  const look: Record<string, unknown> = { blockStyles };
  for (const id of shown.split(',')) {
    const style = loaded.get(id);
    if (!style) continue;
    if (isBlockStyleId(id)) blockStyles[styledBlock(id)] = [style.value];
    else if (isStyleId(id)) {
      const Style = style.value as ComponentType;
      const props = editorProps(id, style.name) ?? '';
      look[props.slice(0, props.indexOf('='))] = <Style />;
      if (props.includes('"bottom"')) look.toolbarPosition = 'bottom';
    }
  }
  return look;
}

function FullEditor({
  config,
  schemaKey,
  initialState,
  onEditorReady,
  onChange,
}: PreviewProps) {
  const { t } = useI18n();
  const effective = effectiveConfig(config);
  const shown = shownStyles(config).join();
  const loaded = useStyles(config.styles);
  const look = useMemo(() => styleLook(shown, loaded), [shown, loaded]);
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
          ? (look.toolbar ??
            (config.toolbarVariant === 'compact' ? 'compact' : true))
          : false
      }
      toolbarPosition={look.toolbarPosition ?? config.toolbarPosition}
      blockStyles={look.blockStyles}
      variants={{
        table: config.tableVariant,
        selectionToolbar: config.selectionToolbarVariant,
        heading: config.headingVariant,
        slashMenu: config.slashMenuVariant,
      }}
      headingLevels={headingLevelList(config.headingLevels)}
      headingLinks={config.headingLinks}
      fullscreen={config.fullscreen}
      slashMenu={look.slashMenu ?? config.slashMenu}
      selectionToolbar={look.selectionToolbar ?? config.selectionToolbar}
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
