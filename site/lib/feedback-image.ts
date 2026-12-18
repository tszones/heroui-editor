import type { ImageUploader } from 'heroui-editor';

/** The same uploader serves the Editor dialog and its clipboard image path. */
export function feedbackImageUploader(messages: {
  invalid: string;
  rateLimited: string;
  unavailable: string;
}): ImageUploader {
  return async (file, signal) => {
    const body = new FormData();
    body.append('file', file);
    const response = await fetch('/api/feedback/images', {
      method: 'POST',
      body,
      signal,
    });
    if (!response.ok)
      throw new Error(
        response.status === 429
          ? messages.rateLimited
          : response.status === 413 ||
              response.status === 415 ||
              response.status === 400
            ? messages.invalid
            : messages.unavailable
      );
    const result = (await response.json()) as { url?: unknown };
    const url =
      typeof result.url === 'string'
        ? new URL(result.url, window.location.origin)
        : null;
    if (
      !url ||
      url.origin !== window.location.origin ||
      !/^\/api\/media\/images\/feedback\/[a-f0-9-]+\.(?:png|jpg|webp|gif|avif)$/.test(
        url.pathname
      )
    )
      throw new Error(messages.unavailable);
    return url.href;
  };
}
