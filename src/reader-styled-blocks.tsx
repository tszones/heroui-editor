import type { ReactNode } from 'react';
import { calloutIconName, calloutIcons } from './callout-icons.ts';
import { calloutTone } from './callout-tones.ts';
import { directionOf } from './reader-direction.ts';
import { type ReaderNode, stringOf } from './reader-json.ts';
import type { Render } from './reader-scope.ts';
import { editorTheme } from './theme.ts';

/** File name, table title or attribution, saved under `$` by the editor. */
export function captionOf(node: ReaderNode): string {
  const state = node.$ as { caption?: unknown } | null | undefined;
  return stringOf(state?.caption);
}

/** These draw their title inside the block. */
const titled = new Set(['callout', 'code', 'table']);

/** Shows the title of any other block below it, so no text gets lost. */
export function withCaption(node: ReaderNode, block: ReactNode): ReactNode {
  const caption = titled.has(node.type) ? '' : captionOf(node);
  if (!caption) return block;
  return (
    <>
      {block}
      <p className="-mt-1 mb-3 text-sm text-muted">{caption}</p>
    </>
  );
}

export const renderCallout: Render = ({ node, children }) => {
  const tone = calloutTone(node.tone);
  const icon = calloutIconName(tone, stringOf(node.icon));
  const Icon = icon ? calloutIcons[icon] : null;
  const title = captionOf(node);
  return (
    <div
      role="note"
      className={editorTheme.callout}
      data-callout={tone}
      dir={directionOf(node)}
    >
      <div data-callout-head="">
        {Icon ? (
          <span className="flex items-center justify-center">
            <Icon aria-hidden="true" className="size-5" />
          </span>
        ) : null}
        {title ? <span className="min-w-0 font-semibold">{title}</span> : null}
      </div>
      <div data-callout-body="">{children}</div>
    </div>
  );
};

/** Every part under each other, each with its own name and copy button. */
export const renderCodeGroup: Render = ({ children }) => <div>{children}</div>;
