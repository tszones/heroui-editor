import { cn } from './cn.ts';
import type { EditorCanvas, EditorProps } from './editor-config.ts';

export function toolbarVariantOf(
  toolbar: EditorProps['toolbar'],
  shown: boolean
) {
  if (!shown) return 'hidden';
  if (toolbar === 'compact') return 'compact';
  if (toolbar === true) return 'full';
  return 'custom';
}

export const canvasToneClass = {
  background: 'bg-background text-foreground',
  surface: 'bg-surface text-surface-foreground',
  transparent: 'bg-transparent text-foreground',
} as const satisfies Record<EditorCanvas, string>;

export function frameClass(
  compact: boolean,
  codeBlockWrap: boolean,
  className: string | undefined
) {
  return cn(
    // `clip` lets the bars stick to the page. It needs the zero minimum height
    // that `hidden` has by itself.
    'flex min-h-0 min-w-0 flex-col overflow-clip border border-separator',
    compact ? 'rounded-lg shadow-none' : 'rounded-xl shadow-surface',
    !codeBlockWrap &&
      // A block with a wrap switch of its own is left alone.
      '[&_.heroui-code-block:not([data-block-options*=wrap])]:whitespace-pre! [&_.heroui-code-block:not([data-block-options*=wrap])]:[overflow-wrap:normal]!',
    className
  );
}
