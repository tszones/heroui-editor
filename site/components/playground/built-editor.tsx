import {
  BlockEditor,
  type BlockKit,
  checkLists,
  codeBlocks,
  dividers,
  headings,
  images,
  links,
  lists,
  quotes,
  tables,
} from 'heroui-editor/blocks';
import type {
  LexicalEditor,
  SerializedEditorState,
} from 'heroui-editor/runtime';
import { useI18n } from '../../i18n/provider.tsx';
import type { BuilderBlockId } from '../../lib/builder-blocks.ts';
import { builderText } from '../../lib/builder-code.ts';
import { chatClasses } from '../../lib/playground-chat.ts';
import type { PlaygroundConfig } from '../../lib/playground-config.ts';
import { $seedBlocks } from '../../lib/playground-seed.ts';
import { SendButton } from './send-button.tsx';

const blockKits: Record<BuilderBlockId, BlockKit> = {
  headings,
  lists,
  checkLists,
  links,
  quotes,
  codeBlocks,
  tables,
  images,
  dividers,
};

export type PreviewProps = {
  config: PlaygroundConfig;
  schemaKey: string;
  initialState: SerializedEditorState | null;
  onEditorReady: (editor: LexicalEditor) => void;
  onChange: (state: SerializedEditorState) => void;
};

/** `BlockEditor` the way `builder-code.ts` writes it. */
export function BuiltEditor({
  config,
  schemaKey,
  initialState,
  onEditorReady,
  onChange,
}: PreviewProps) {
  const { t } = useI18n();
  const isChat = config.kind === 'chat';
  const document = t.playgroundDocument;
  return (
    <BlockEditor
      key={schemaKey}
      aria-label={t.playground.editorLabel}
      blocks={config.blocks.map((id) => blockKits[id])}
      className={isChat ? chatClasses.frame : 'playground-editor'}
      contentClassName={isChat ? chatClasses.content : undefined}
      // A chat starts empty.
      seed={isChat ? undefined : () => $seedBlocks(document, config.blocks)}
      defaultValue={initialState}
      onEditorReady={onEditorReady}
      onChange={onChange}
      toolbar={config.toolbar}
      readOnly={config.readOnly}
      placeholder={builderText(config, t.playground).placeholder}
    >
      {isChat ? <SendButton onSend={() => undefined} /> : null}
    </BlockEditor>
  );
}
