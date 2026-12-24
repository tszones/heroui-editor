import { buttonVariants } from '@heroui/react';
import { Play } from 'lucide-react';
import { useRef, useState } from 'react';
import { useMessages } from '../i18n/provider.tsx';
import '../pages/demo-film.css';

/**
 * The 30-second recording of an empty project becoming a working editor.
 * The video lives on the R2 CDN because it answers Range requests; the site's
 * static assets do not, which leaves the native scrubber unable to seek.
 * The poster is local WebP so it loads with the first screen.
 */
export const demoPoster = '/demo/poster.webp';
export const demoVideo = 'https://demo.tszones.com/demo-30s.mp4';

/**
 * The demo stays a poster with a play button: no video bytes until somebody
 * asks for them, and the reserved 16:9 box keeps the page from shifting.
 */
export function DemoFilm({
  variant = 'hero',
}: {
  variant?: 'hero' | 'pricing';
}) {
  const { demo } = useMessages();
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const play = () => {
    const video = ref.current;
    if (!video) return;
    setStarted(true);
    void video.play().catch(() => setStarted(false));
  };
  return (
    <figure className={`demo-film demo-film-${variant}`}>
      <div className="demo-screen">
        <video
          ref={ref}
          className="demo-video"
          src={demoVideo}
          poster={demoPoster}
          width={1440}
          height={810}
          preload="none"
          playsInline
          controls={started}
          aria-label={demo.label}
        />
        {started ? null : (
          <button
            type="button"
            className={`${buttonVariants({ size: 'lg' })} demo-play`}
            onClick={play}
          >
            <Play aria-hidden="true" className="size-4" />
            {demo.play}
          </button>
        )}
      </div>
      <figcaption className="demo-caption">{demo.caption}</figcaption>
    </figure>
  );
}
