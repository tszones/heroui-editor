import { useProMessages } from './messages.ts';

/** Plays while people see it. Without motion wanted, the picture and the play button stay. */
function playWhenSeen(video: HTMLVideoElement | null) {
  if (!video || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let isSeen = false;
  // Somebody who stopped it does not want it to start again by itself.
  let isStopped = false;
  const onPause = () => {
    isStopped = isSeen;
  };
  const watch = new IntersectionObserver(
    ([{ isIntersecting }]) => {
      isSeen = isIntersecting;
      if (!isSeen) video.pause();
      // A phone that saves power refuses.
      else if (!isStopped) video.play().catch(() => {});
    },
    { threshold: 0.4 }
  );
  video.addEventListener('pause', onPause);
  watch.observe(video);
  return () => {
    watch.disconnect();
    video.removeEventListener('pause', onPause);
  };
}

/** The clip of 1.1.0. The picture shows first; the film loads only when somebody reaches it. */
export function ProFilm() {
  const { transfer } = useProMessages();
  return (
    <div className="pro-film">
      <video
        ref={playWhenSeen}
        src="/pro/film/film.mp4"
        poster="/pro/film/poster.webp"
        aria-label={transfer.film}
        width={1440}
        height={810}
        preload="none"
        muted
        loop
        playsInline
        controls
      />
    </div>
  );
}
