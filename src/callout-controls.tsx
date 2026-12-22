import { Button, Popover } from '@heroui/react';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { BlockCaption } from './block-caption.tsx';
import { useBlockStyle } from './block-style-context.tsx';
import type { BlockStylePartProps } from './block-style-model.ts';
import { calloutIcons } from './callout-icons.ts';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { CalloutChoices, warmPanels } from './panels-on-demand.tsx';
import { useBlockLook } from './use-block-look.ts';
import { useCallout } from './use-callout.ts';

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
        onHoverStart={warmPanels}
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

export function CalloutHead({ editor, blockKey }: BlockStylePartProps) {
  const style = useBlockStyle(blockKey);
  const Header = (style?.block === 'callout' && style.Header) || CalloutHeader;
  return <Header editor={editor} blockKey={blockKey} />;
}
