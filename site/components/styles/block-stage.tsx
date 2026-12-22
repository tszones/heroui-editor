import { Editor } from 'heroui-editor';
import { useMessages } from '../../i18n/provider.tsx';
import {
  type BlockStyleId,
  styledBlock,
} from '../../lib/block-style-groups.ts';
import { sampleState } from './block-samples.ts';
import { allBlockStyles } from './block-style-set.ts';
import { StageFrame } from './style-stage.tsx';

/** A real editor with one block in the style. The others are in its panel. */
export function BlockStage({ id }: { id: BlockStyleId }) {
  const { componentStyles } = useMessages();
  const block = styledBlock(id);
  const style = id.slice(id.indexOf('-') + 1);
  return (
    <StageFrame>
      {() => (
        <Editor
          aria-label={componentStyles.editorLabel}
          blockHandle={false}
          blockStyles={allBlockStyles}
          canvas="transparent"
          className="style-editor"
          contentClassName="style-document"
          embeds={id === 'embed-card'}
          defaultValue={sampleState(block, style, componentStyles.blockSamples)}
          toolbar={false}
        />
      )}
    </StageFrame>
  );
}
