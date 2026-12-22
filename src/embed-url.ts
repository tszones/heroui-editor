import { isWebUrl } from './url-policy.ts';

export interface MediaSource {
  provider: 'YouTube' | 'Figma' | 'X';
  url: string;
  frame: string;
}

/** YouTube previews start loading as soon as the block renders. */
export function loadsEmbedByDefault(source: MediaSource) {
  return source.provider === 'YouTube';
}

/** Persist a canonical public link. Never trust a serialized frame URL or HTML. */
export function parseEmbed(value: string): MediaSource | null {
  const input = value.trim();
  if (!isWebUrl(input) || !/^https:\/\//i.test(input)) return null;
  const url = new URL(input);
  if (url.port) return null;
  const host = url.hostname.replace(/^www\./, '');
  const path = url.pathname.replace(/\/$/, '');
  if (
    [
      'youtube.com',
      'm.youtube.com',
      'youtu.be',
      'youtube-nocookie.com',
    ].includes(host)
  ) {
    const id =
      host === 'youtu.be'
        ? path.slice(1)
        : path === '/watch'
          ? url.searchParams.get('v')
          : /^\/(?:embed|shorts|live)\/([^/]+)$/.exec(path)?.[1];
    if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;
    return {
      provider: 'YouTube',
      url: 'https://www.youtube.com/watch?v=' + id,
      frame: 'https://www.youtube-nocookie.com/embed/' + id,
    };
  }
  if (host === 'x.com' || host === 'twitter.com') {
    const id =
      /^\/(?:[a-zA-Z0-9_]+|i\/web)\/status(?:es)?\/([0-9]{1,20})$/.exec(
        path
      )?.[1];
    if (!id) return null;
    return {
      provider: 'X',
      url: 'https://x.com/i/web/status/' + id,
      frame: 'https://platform.twitter.com/embed/Tweet.html?dnt=true&id=' + id,
    };
  }
  if (host === 'figma.com') {
    const match =
      /^\/(file|design|proto|board)\/([a-zA-Z0-9]{22,128})(?:\/[^/]+)?$/.exec(
        path
      );
    if (!match) return null;
    const link = 'https://www.figma.com/' + match[1] + '/' + match[2];
    return {
      provider: 'Figma',
      url: link,
      frame:
        'https://www.figma.com/embed?embed_host=heroui-editor&url=' +
        encodeURIComponent(link),
    };
  }
  return null;
}
