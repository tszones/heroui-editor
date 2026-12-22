import { Button, Tooltip } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { defineExtension, type LexicalEditor } from 'lexical';
import { builtInItems } from './built-in-types.ts';
import { parseShortcut, shortcutId } from './command-check.ts';
import { runCommand } from './command-context.ts';
import {
  registerCommandShortcuts,
  shortcutLabel,
} from './command-shortcuts.ts';
import type {
  CommandDefinition,
  CommandPlace,
  TriggerDefinition,
} from './define-command.ts';
import { useApplePlatform } from './platform.ts';
import { useLocalizedText } from './use-localized-text.ts';

interface Own {
  commands: readonly CommandDefinition[];
  triggers: readonly TriggerDefinition[];
}

const known = new WeakMap<LexicalEditor, Own>();
const none: Own = { commands: [], triggers: [] };

function checkNames({ commands, triggers }: Own): void {
  const used = commands.find(({ id }) => builtInItems.has(id));
  if (used)
    throw new Error(
      `Editor: the command "${used.id}" has the id of a built-in menu item. Give it another id.`
    );
  const names = [
    ...commands.map(({ id }) => `the id "${id}"`),
    ...commands.flatMap(({ shortcut }) => {
      const parsed = shortcut && parseShortcut(shortcut);
      return parsed ? [`the shortcut "${shortcutId(parsed)}"`] : [];
    }),
    ...triggers.map(({ trigger }) => `the trigger "${trigger}"`),
  ];
  const twice = names.find((name, index) => names.indexOf(name) !== index);
  if (twice)
    throw new Error(
      `Editor: two entries in "extensions" have ${twice}. Change one of them.`
    );
}

/** Menu items, buttons, shortcuts and triggers from `extensions`. */
export function commandExtension(own: Own) {
  checkNames(own);
  return defineExtension({
    name: '@heroui-editor/commands',
    register: (editor) => {
      known.set(editor, own);
      return registerCommandShortcuts(editor, own.commands);
    },
  });
}

export const triggersOf = (editor: LexicalEditor) =>
  (known.get(editor) ?? none).triggers;

export const commandsAt = (editor: LexicalEditor, place: CommandPlace) =>
  (known.get(editor) ?? none).commands.filter(({ places = ['menu'] }) =>
    places.includes(place)
  );

export const hasCommands = (editor: LexicalEditor, place: CommandPlace) =>
  commandsAt(editor, place).length > 0;

/**
 * Buttons of the commands in `extensions`. The built-in toolbars have them; put
 * this into a toolbar of your own.
 */
export function CommandButtons({
  place = 'toolbar',
}: {
  place?: 'toolbar' | 'selection';
}) {
  const [editor] = useLexicalComposerContext();
  const text = useLocalizedText();
  const apple = useApplePlatform();
  const commands = commandsAt(editor, place);
  if (commands.length === 0) return null;
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      {commands.map((command) => {
        const { id, icon: Icon, shortcut } = command;
        const label = text(command.label);
        return (
          <Tooltip key={id} delay={600}>
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label={label}
              className="size-8 min-w-8 rounded-md"
              onPress={() => runCommand(editor, command)}
            >
              <Icon aria-hidden="true" className="size-4" />
            </Button>
            <Tooltip.Content>
              {label}
              {shortcut ? (
                <span className="ms-1 text-muted">
                  {shortcutLabel(shortcut, apple)}
                </span>
              ) : null}
            </Tooltip.Content>
          </Tooltip>
        );
      })}
    </div>
  );
}
