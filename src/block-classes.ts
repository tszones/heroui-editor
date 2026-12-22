/**
 * Classes for block content that is not styled by `editorTheme`. The editor
 * nodes and the reader both use them, so a block looks the same in both.
 */
export const imageClasses = {
  figure: 'relative my-3 first:mt-0 last:mb-0',
  frame: 'group relative w-fit min-w-20 max-w-full rounded-lg',
  img: 'block h-auto max-w-full rounded-lg border border-separator',
};

export const embedClasses = {
  box: 'my-3 overflow-hidden rounded-lg border border-separator bg-surface-secondary',
  row: 'flex flex-col gap-2 p-2 sm:flex-row sm:items-center',
  link: 'flex min-w-0 flex-1 items-center gap-2 px-1 text-sm text-(--accent-text) hover:underline',
  url: 'min-w-0 break-all sm:truncate',
  actions: 'flex shrink-0 items-center justify-end gap-2',
};

export function embedFrameClass(provider: string): string {
  return provider === 'X' ? 'h-96 w-full' : 'aspect-video w-full';
}

/** Embedded pages cannot navigate the host page or read its cookies. */
export const embedFrameProps = {
  allowFullScreen: true,
  referrerPolicy: 'strict-origin',
  sandbox: 'allow-scripts allow-same-origin allow-presentation allow-popups',
} as const;

export const feedbackClasses = {
  box: 'my-3 flex flex-col gap-2 rounded-lg border border-separator bg-surface-secondary/40 p-3',
  header: 'flex items-start justify-between gap-2',
  text: 'whitespace-pre-wrap font-medium wrap-anywhere',
  stars: 'flex items-center gap-1',
  star: 'size-4 text-muted',
  starFilled: 'size-4 fill-current text-warning',
};

export const equationClasses = {
  inline: 'inline-block align-middle px-1',
  block: 'my-2 block w-full overflow-x-auto px-0 py-2 text-center',
  source: 'wrap-anywhere data-[invalid]:text-danger',
};

export const codeClasses = {
  header:
    '-mt-1.5 -me-2 mb-1 flex select-none items-center justify-between gap-2 font-sans text-xs font-medium text-muted',
  language: 'flex h-8 min-w-0 items-center truncate text-sm font-medium',
  copy: 'h-8 min-w-0 gap-1.5 rounded-md px-2 text-xs text-muted',
};

/**
 * An empty box is only its border, and the field border of most themes is
 * near 1.3:1 on white. Mixing the text colour in keeps it above 3:1 in light
 * and dark. A theme without field borders still gets one here.
 */
export const emptyCheckboxBorder =
  'border-[color-mix(in_oklab,var(--foreground)_60%,var(--background))] [border-width:max(1px,var(--border-width-field,1px))]';
