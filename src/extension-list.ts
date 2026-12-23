import { withItems } from './block-owner.ts';
import type { BlockDefinition } from './define-block.ts';
import type {
  CommandDefinition,
  EditorExtension,
  TriggerDefinition,
} from './define-command.ts';
import type { NodeBlockDefinition } from './define-node-block.ts';
import type { AttachInline } from './inline-attach.tsx';

/** The blocks among them. `DocumentReader` has no use for the rest. */
export const blocksIn = (
  extensions: readonly EditorExtension[]
): BlockDefinition[] =>
  withItems(
    extensions.filter(
      (entry): entry is BlockDefinition => entry.kind === 'block'
    )
  );

/** The editor passes what readers do without, such as Lexical's class. */
export function sortExtensions(
  extensions: readonly EditorExtension[],
  kit: Parameters<AttachInline>[0]
) {
  const commands: CommandDefinition[] = [];
  const triggers: TriggerDefinition[] = [];
  const nodeBlocks: NodeBlockDefinition[] = [];
  for (const entry of extensions) {
    if (entry?.kind === 'command') commands.push(entry);
    else if (entry?.kind === 'trigger') triggers.push(entry);
    else if (entry?.kind === 'node-block') nodeBlocks.push(entry);
    else if (entry?.kind === 'inline') {
      const { block, command } = entry.attach(kit);
      nodeBlocks.push(block);
      if (!entry.isHidden) commands.push(command);
    } else if (entry?.kind !== 'block')
      throw new TypeError(
        'Editor: "extensions" takes what defineBlock, defineInline, defineCommand, defineTrigger and defineNodeBlock return. Pass Lexical nodes in "nodes".'
      );
  }
  const blocks = blocksIn(extensions);
  /** What has a name in the menus. */
  const named = [...blocks, ...nodeBlocks];
  return { blocks, nodeBlocks, named, commands, triggers };
}
