import {
  Popover,
  Separator,
  ToggleButton,
  ToggleButtonGroup,
} from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import {
  AlignJustify,
  FoldVertical,
  ListOrdered,
  type LucideIcon,
  PanelLeft,
  Sigma,
  WrapText,
} from 'lucide-react';
import { useContext, useRef } from 'react';
import { setBlockStyle, setBlockSwitch } from './block-style-commands.ts';
import {
  BlockStylesContext,
  useBlockStyle,
  useLocalizedText,
} from './block-style-context.tsx';
import {
  type BlockStyle,
  type BlockSwitch,
  blockOptions,
} from './block-style-model.ts';
import type { StyleTarget } from './block-style-tracker.ts';
import { CalloutChoices } from './callout-controls.tsx';
import { CodeGroupNode } from './code-group-node.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { mirrored } from './mirrored-icon.tsx';
import { returnToEditor } from './selection-toolbar-session.ts';
import { useBlockOptions } from './use-block-options.ts';

const optionIcons: Record<BlockSwitch, LucideIcon> = {
  sideHeader: mirrored(PanelLeft),
  totals: Sigma,
  compact: AlignJustify,
  wrap: WrapText,
  lineNumbers: ListOrdered,
  fold: FoldVertical,
};

function StylePicker({
  editor,
  target,
  styles,
  current,
}: {
  editor: LexicalEditor;
  target: StyleTarget;
  styles: readonly BlockStyle[];
  current: string | undefined;
}) {
  const text = useLocalizedText();
  const { blockStyles } = useEditorMessages();
  return (
    <ToggleButtonGroup
      isDetached
      aria-label={blockStyles.open}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={current ? [current] : []}
      onSelectionChange={(keys) => {
        const [id] = keys;
        if (id !== undefined) setBlockStyle(editor, target.key, String(id));
      }}
      className="grid grid-cols-4 gap-0.5 sm:flex sm:justify-center"
    >
      {styles.map(({ id, label, preview }) => (
        <ToggleButton
          key={id}
          id={id}
          variant="ghost"
          autoFocus={id === (current ?? styles[0].id)}
          className="h-auto w-full min-w-16 flex-col gap-1.5 rounded-lg px-1 pt-2 pb-1.5 text-xs font-normal text-muted sm:w-18 sm:min-w-18 data-[selected=true]:bg-accent-soft data-[selected=true]:font-medium data-[selected=true]:text-accent-soft-foreground [&_svg]:h-7.5 [&_svg]:w-11.5"
        >
          {preview}
          <span className="max-w-full truncate">{text(label)}</span>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

function StyleSwitches({
  editor,
  target,
}: {
  editor: LexicalEditor;
  target: StyleTarget;
}) {
  const { blockStyles } = useEditorMessages();
  const values = useBlockOptions(target.key);
  return (
    <div className="flex flex-wrap justify-center gap-1">
      {blockOptions[target.block].map((option) => {
        const Icon = optionIcons[option];
        return (
          <ToggleButton
            key={option}
            size="sm"
            variant="ghost"
            isSelected={values[option]}
            onChange={(value) =>
              setBlockSwitch(editor, target.key, option, value)
            }
            className="gap-1.5 rounded-md px-2.5 text-[0.8125rem] font-normal text-muted data-[selected=true]:bg-accent-soft data-[selected=true]:font-medium data-[selected=true]:text-accent-soft-foreground"
          >
            <Icon aria-hidden="true" className="size-4" />
            {blockStyles[option]}
          </ToggleButton>
        );
      })}
    </div>
  );
}

function PanelBody({
  editor,
  target,
}: {
  editor: LexicalEditor;
  target: StyleTarget;
}) {
  const offered = useContext(BlockStylesContext)[target.block] ?? [];
  const styles = offered.filter(
    (style) =>
      style.block !== 'code' || !style.group || editor.hasNodes([CodeGroupNode])
  );
  const shown = useBlockStyle(target.key);
  const current = styles.find(({ id }) => id === shown?.id);
  const isCallout = target.block === 'callout';
  const Controls = current?.Controls;
  const hasSwitches = blockOptions[target.block].length > 0;
  return (
    <>
      {styles.length ? (
        <StylePicker
          editor={editor}
          target={target}
          styles={styles}
          current={current?.id}
        />
      ) : null}
      {styles.length && (hasSwitches || isCallout || Controls) ? (
        <Separator className="mx-1 my-1.5 w-auto" />
      ) : null}
      {hasSwitches ? <StyleSwitches editor={editor} target={target} /> : null}
      {isCallout ? (
        <CalloutChoices editor={editor} blockKey={target.key} />
      ) : null}
      {Controls ? <Controls editor={editor} blockKey={target.key} /> : null}
    </>
  );
}

/** How long a scroll can still come from the panel's own keys or edits. */
const SETTLE_MS = 300;

/** Styles and switches of one block, in a popover above it. */
export function BlockStylePanel({
  editor,
  target,
  close,
}: {
  editor: LexicalEditor;
  target: StyleTarget;
  close: () => void;
}) {
  const { blockStyles } = useEditorMessages();
  const anchor = useRef<HTMLSpanElement>(null);
  const changedAt = useRef(Number.NEGATIVE_INFINITY);
  return (
    <>
      <span
        ref={(span) => {
          anchor.current = span;
          return editor.registerUpdateListener(({ dirtyElements }) => {
            if (dirtyElements.size) changedAt.current = performance.now();
          });
        }}
        aria-hidden="true"
        className="pointer-events-none absolute end-(--block-end) top-(--block-top) size-px"
      />
      <Popover.Content
        data-editor-overlay=""
        data-block-style-panel=""
        triggerRef={anchor}
        isOpen
        isNonModal
        placement="top end"
        offset={8}
        className="max-w-[calc(100vw-1rem)] rounded-2xl border border-separator bg-overlay p-1.5 text-overlay-foreground shadow-overlay motion-reduce:data-[entering=true]:animate-none"
        onOpenChange={(open) => {
          if (open) return;
          // A shorter block moves the scroll position, and so does focus on a
          // choice near the edge. Nobody scrolled away, so the panel stays and
          // measures its place again.
          const isOwn = performance.now() - changedAt.current < SETTLE_MS;
          if (isOwn && window.event?.type === 'scroll') {
            window.dispatchEvent(new Event('resize'));
            return;
          }
          const inside = document.activeElement?.closest(
            '[data-block-style-panel]'
          );
          close();
          if (inside) returnToEditor(editor);
        }}
      >
        <Popover.Dialog aria-label={blockStyles.open} className="p-0">
          <div
            onFocus={() => {
              changedAt.current = performance.now();
            }}
          >
            <PanelBody editor={editor} target={target} />
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </>
  );
}
