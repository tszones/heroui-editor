import { imageSize } from './image-source.ts';

const waitLimit = 3000;

/**
 * Natural size of a chosen video, read from the local file while it uploads.
 * Nothing for a format this browser cannot open.
 */
export function measureVideo(
  file: File
): Promise<{ width: number; height: number } | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    const done = () => {
      clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onerror = null;
      resolve(imageSize(video.videoWidth, video.videoHeight));
      video.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
    const timer = setTimeout(done, waitLimit);
    video.preload = 'metadata';
    video.muted = true;
    video.onloadedmetadata = done;
    video.onerror = done;
    video.src = url;
  });
}
