import { ExternalLink } from 'lucide-react';
import {
  embedClasses,
  embedFrameClass,
  embedFrameProps,
} from './block-classes.ts';
import type { MediaSource } from './embed-url.ts';

export function EmbedLink({ url }: { url: string }) {
  return (
    <a
      className={embedClasses.link}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      <ExternalLink className="size-4 shrink-0 rtl:-scale-x-100" />
      <bdi className={embedClasses.url}>{url}</bdi>
    </a>
  );
}

function EmbedFrame({ source }: { source: MediaSource }) {
  return (
    <iframe
      title={source.provider}
      className={embedFrameClass(source.provider)}
      src={source.frame}
      loading="lazy"
      {...embedFrameProps}
    />
  );
}

/** The saved link, with the preview above it when `preview` is on. */
export function StaticEmbed({
  source,
  preview,
}: {
  source: MediaSource;
  preview: boolean;
}) {
  return (
    <div className={embedClasses.box}>
      {preview ? <EmbedFrame source={source} /> : null}
      <div className={embedClasses.row}>
        <EmbedLink url={source.url} />
      </div>
    </div>
  );
}
