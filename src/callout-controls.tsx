import {
  Button,
  Popover,
  ToggleButton,
  ToggleButtonGroup,
} from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { $getNodeByKey, type NodeKey } from 'lexical';
import { Ban, type LucideIcon } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { BlockCaption } from './block-caption.tsx';
import { useBlockStyle } from './block-style-context.tsx';
import type { BlockStylePartProps } from './block-style-model.ts';
import {
  type CalloutIconName,
  calloutIconName,
  calloutIcons,
} from './callout-icons.ts';
import { setCallout } from './callout-keys.ts';
import { $isCalloutNode, CalloutNode } from './callout-node.ts';
import { type CalloutTone, calloutTones } from './callout-tones.ts';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useBlockLook } from './use-block-look.ts';
import { useNodeSlots } from './use-node-slots.ts';

/** Tone and icon of a callout, kept up to date. */
export function useCallout(blockKey: NodeKey): {
  tone: CalloutTone;
  icon: CalloutIconName | null;
} {
  const [editor] = useLexicalComposerContext();
  const read = () =>
    editor.getEditorState().read(() => {
      const node = $getNodeByKey(blockKey);
      return $isCalloutNode(node) ? `${node.getTone()} ${node.getIcon()}` : '';
    });
  const [tone, icon = ''] = useSyncExternalStore(
    (notify) => editor.registerUpdateListener(notify),
    read,
    read
  ).split(' ');
  const known = calloutTones.find((item) => item === tone) ?? 'info';
  return { tone: known, icon: calloutIconName(known, icon) };
}

const choice =
  'size-9 min-w-9 rounded-md text-muted data-[selected=true]:bg-accent-soft data-[selected=true]:text-accent-soft-foreground';

function ToneChoice({ editor, blockKey }: BlockStylePartProps) {
  const { callout } = useEditorMessages();
  const { tone } = useCallout(blockKey);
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
      {calloutTones.map((item) => (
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
  const hasIcon = style?.block !== 'callout' || style.hasIcon !== false;
  return (
    <div className="mx-auto flex w-fit flex-col gap-1.5">
      <ToneChoice editor={editor} blockKey={blockKey} />
      {hasIcon ? <IconChoice editor={editor} blockKey={blockKey} /> : null}
    </div>
  );
}

/** The icon. A click changes it and the tone. */
export function CalloutIcon({
  editor,
  blockKey,
  className,
}: BlockStylePartProps & { className?: string }) {
  const { callout } = useEditorMessages();
  const { icon } = useCallout(blockKey);
  const editable = useLexicalEditable();
  if (!icon) return null;
  const Icon = calloutIcons[icon];
  const drawing = <Icon aria-hidden="true" className="size-5" />;
  if (!editable)
    return (
      <span className={cn('flex items-center justify-center', className)}>
        {drawing}
      </span>
    );
  return (
    <Popover>
      <Button
        isIconOnly
        variant="ghost"
        aria-label={callout.change}
        className={cn(
          'size-8 min-w-8 shrink-0 rounded-md text-inherit',
          className
        )}
      >
        {drawing}
      </Button>
      <Popover.Content
        data-editor-overlay=""
        placement="bottom start"
        className="rounded-2xl"
      >
        <Popover.Dialog aria-label={callout.change} className="p-1.5">
          <CalloutChoices editor={editor} blockKey={blockKey} />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}

/** Icon, and the title when there is one. */
function CalloutHeader({ editor, blockKey }: BlockStylePartProps) {
  const { callout } = useEditorMessages();
  const { caption } = useBlockLook(blockKey);
  return (
    <>
      <CalloutIcon editor={editor} blockKey={blockKey} />
      {caption ? (
        <BlockCaption
          blockKey={blockKey}
          label={callout.title}
          className="font-semibold"
        />
      ) : null}
    </>
  );
}

function CalloutHead({ editor, blockKey }: BlockStylePartProps) {
  const style = useBlockStyle(blockKey);
  const Header = (style?.block === 'callout' && style.Header) || CalloutHeader;
  return <Header editor={editor} blockKey={blockKey} />;
}

/** Heads of all callouts, outside the text Lexical manages. */
export function CalloutHeads() {
  const [editor] = useLexicalComposerContext();
  const heads = useNodeSlots(CalloutNode, ':scope > [data-callout-head]');
  return Array.from(heads, ([key, head]) =>
    createPortal(<CalloutHead editor={editor} blockKey={key} />, head, key)
  );
}
