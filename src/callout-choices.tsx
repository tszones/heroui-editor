import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { Ban, type LucideIcon } from 'lucide-react';
import { useBlockStyle } from './block-style-context.tsx';
import type { BlockStylePartProps } from './block-style-model.ts';
import { type CalloutIconName, calloutIcons } from './callout-icons.ts';
import { setCallout } from './callout-keys.ts';
import { calloutTones } from './callout-tones.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { isFormatAllowed } from './format-access.ts';
import { useCallout } from './use-callout.ts';

const choice =
  'size-9 min-w-9 rounded-md text-muted data-[selected=true]:bg-accent-soft data-[selected=true]:text-accent-soft-foreground';

function ToneChoice({ editor, blockKey }: BlockStylePartProps) {
  const { callout } = useEditorMessages();
  const { tone } = useCallout(blockKey);
  const tones = isFormatAllowed(editor, 'calloutStyle')
    ? calloutTones
    : calloutTones.filter((item) => item !== 'neutral');
  return (
    <ToggleButtonGroup
      isDetached
      size="sm"
      aria-label={callout.tone}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[tone]}
      onSelectionChange={(keys) => {
        const next = calloutTones.find((item) => keys.has(item));
        if (next) setCallout(editor, blockKey, { tone: next });
      }}
      className="flex gap-1"
    >
      {tones.map((item) => (
        <ToggleButton
          key={item}
          id={item}
          isIconOnly
          variant="ghost"
          aria-label={callout[item]}
          className={choice}
        >
          <span
            data-callout={item}
            className="size-4 rounded-full bg-(--callout) ring-1 ring-foreground/10 ring-inset"
          />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

function IconChoice({ editor, blockKey }: BlockStylePartProps) {
  const { callout, calloutIcons: names } = useEditorMessages();
  const { icon } = useCallout(blockKey);
  const icons: [string, string, LucideIcon][] = [
    ...Object.entries(calloutIcons).map(
      ([name, Icon]): [string, string, LucideIcon] => [
        name,
        names[name as CalloutIconName],
        Icon,
      ]
    ),
    ['none', callout.noIcon, Ban],
  ];
  return (
    <ToggleButtonGroup
      isDetached
      size="sm"
      aria-label={callout.icon}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[icon ?? 'none']}
      onSelectionChange={(keys) => {
        const [next] = keys;
        if (next !== undefined)
          setCallout(editor, blockKey, { icon: String(next) });
      }}
      className="grid grid-cols-6 gap-1"
    >
      {icons.map(([name, label, Icon]) => (
        <ToggleButton
          key={name}
          id={name}
          isIconOnly
          variant="ghost"
          aria-label={label}
          className={choice}
        >
          <Icon aria-hidden="true" className="size-4" />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

/** Tone and icon choices, for the icon's menu and the style panel. */
export function CalloutChoices({ editor, blockKey }: BlockStylePartProps) {
  const style = useBlockStyle(blockKey);
  const hasIcon =
    isFormatAllowed(editor, 'calloutStyle') &&
    (style?.block !== 'callout' || style.hasIcon !== false);
  return (
    <div className="mx-auto flex w-fit flex-col gap-1.5">
      <ToneChoice editor={editor} blockKey={blockKey} />
      {hasIcon ? <IconChoice editor={editor} blockKey={blockKey} /> : null}
    </div>
  );
}
