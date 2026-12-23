/**
 * Classes for block content that is not styled by `editorTheme`. The editor
 * nodes and the reader both use them, so a block looks the same in both.
 *
 * `imageFigure` writes the variables. On a phone an image keeps at least 12rem
 * (or its own size), so a quarter-width image stays readable. The caption is
 * centred under the image and wraps at its width, or at 16rem under a small one.
 * It is editable on its own, so the browser would frame it while it has focus.
 *
 * Images of a row share the line: 2px of each are its border, and a hair is left
 * so that rounding never wraps the last one. On a phone they stand below each
 * other.
 */
export const imageClasses = {
  figure:
    'relative my-3 flex flex-col items-start first:mt-0 last:mb-0 data-[image-align=center]:items-center data-[image-align=end]:items-end sm:data-image-row:inline-flex sm:data-image-row:w-[calc((100%-2px-var(--row-gaps)*(0.5rem+2px))*var(--row-share)+1.94px)] sm:data-image-row:my-3 sm:data-image-row:align-top sm:data-[image-row=next]:ms-2',
  frame:
    'group relative w-fit min-w-20 max-w-full rounded-lg [:is([data-image-width],[data-image-row])>&]:min-w-0 max-sm:[--image-floor:12rem] [[data-image-width]>&]:w-[max(var(--image-width),min(100%,var(--image-natural,12rem),var(--image-floor,0px)))] [[data-image-row]>&]:w-full',
  img: 'block h-auto max-w-full rounded-lg border border-separator [[data-image-width]_&]:w-full [[data-image-row]_&]:w-full',
  link: 'block rounded-lg',
  zoom: 'block w-full cursor-zoom-in rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
  caption:
    'mt-2 w-fit min-w-[min(100%,var(--image-width,var(--image-natural,100%)))] max-w-[max(var(--image-width,var(--image-natural,100%)),min(100%,16rem))] text-center text-sm leading-6 text-muted wrap-anywhere empty:hidden *:outline-none [[data-image-align=start]>&]:text-start [[data-image-align=end]>&]:text-end',
};

export const videoClasses = {
  frame: 'group relative min-w-[min(100%,14rem)] max-w-full rounded-lg',
  video:
    'block h-auto w-full rounded-lg border border-separator bg-surface-secondary',
};

/** Reserves the shape of the video before the file loads. */
export function videoBox(video: {
  width?: number;
  height?: number;
  displayWidth?: number;
}) {
  return {
    width: `${video.displayWidth ?? 100}%`,
    aspectRatio:
      video.width && video.height
        ? `${video.width} / ${video.height}`
        : '16 / 9',
  };
}

export const fileClasses = {
  box: 'flex min-h-14 items-center gap-3 rounded-lg border border-separator bg-surface-secondary px-3 py-2 text-sm leading-5',
  icon: 'size-5 shrink-0 text-muted',
  link: 'flex min-w-0 flex-1 items-center gap-3 text-foreground',
  name: 'block font-medium wrap-anywhere',
  size: 'block text-xs text-muted',
};

/**
 * For a style that puts the picture and its caption in one box. The box takes
 * the width and the place the writer chose, and the picture fills it.
 */
export const imageBox =
  'max-w-full max-sm:[--image-floor:12rem] data-image-width:w-[max(var(--image-width),min(100%,var(--image-natural,12rem),var(--image-floor,0px)))] [&:is([data-image-width=wide],[data-image-width=full])]:w-auto! [&[data-image-align=center]:not([data-image-width=wide],[data-image-width=full])]:mx-auto [&[data-image-align=end]:not([data-image-width=wide],[data-image-width=full])]:ms-auto [&>[data-image-frame]]:w-full! [&>figcaption]:w-full [&>figcaption]:min-w-0! [&>figcaption]:max-w-none! [&_img]:w-full';

/**
 * Editor only. The hint shares one grid cell with the empty line, so it makes
 * room for itself under a small image. An input method adds its text element
 * before the first letter, which hides the hint in time. A read-only document
 * has no hint, and hides the empty line.
 */
export const captionHint =
  '[&:not([data-placeholder]):has(p>br:only-child)]:hidden [&:has(p>br:only-child):not(:has([data-lexical-text]))]:grid [&:has(p>br:only-child):not(:has([data-lexical-text]))]:before:content-[attr(data-placeholder)] before:pointer-events-none before:col-start-1 before:row-start-1 before:opacity-70 *:col-start-1 *:row-start-1';

/**
 * Goes on the element around the blocks. Only a block directly in the document
 * can go past the text; anywhere else both sizes fill the space they have.
 */
export const imageBleed =
  '[&>[data-image-width=wide]]:mx-[calc(-1*min(var(--editor-bleed-start,0px),var(--editor-bleed-end,0px),12.5%))] [&>[data-image-width=full]]:ms-[calc(-1*var(--editor-bleed-start,0px))] [&>[data-image-width=full]]:me-[calc(-1*var(--editor-bleed-end,0px))]';

export const embedClasses = {
  box: 'my-3 overflow-hidden rounded-lg border border-separator bg-surface-secondary',
  row: 'flex flex-col gap-2 p-2 sm:flex-row sm:items-center',
  link: 'flex min-w-0 flex-1 min-h-6 items-center gap-2 px-1 text-sm text-(--accent-text) hover:underline',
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
  source: 'wrap-anywhere data-[invalid]:text-danger-soft-foreground',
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

/** A switch that is off is as pale as an empty box, and so is a pale accent. */
export const switchBorder =
  'border border-[color-mix(in_oklab,var(--foreground)_60%,var(--background))] in-data-[selected=true]:border-(--accent-text)';
