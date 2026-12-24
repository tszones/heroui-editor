import { Maximize, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import '../../pages/landing-film.css';

export const landingPoster = '/demo/landing-poster.webp';
export const landingVideo = 'https://demo.tszones.com/landing-promo.mp4';
const filmDuration = 19.5;

function timestamp(seconds: number) {
  return `0:${Math.floor(seconds).toString().padStart(2, '0')}`;
}

/** The existing silent release film, loaded only when the visitor opens it. */
export function LandingFilm() {
  const { poster } = useMessages();
  const dialog = useRef<HTMLDialogElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(filmDuration);
  const [failed, setFailed] = useState(false);
  const playLabel = ended ? poster.replay : poster.play;

  useEffect(() => {
    if (open) void video.current?.play().catch(() => setFailed(true));
  }, [open]);

  useEffect(() => {
    const changed = () =>
      setExpanded(document.fullscreenElement === screen.current);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);

  const close = () => {
    video.current?.pause();
    if (document.fullscreenElement === screen.current)
      void document.exitFullscreen().catch(() => {});
    dialog.current?.close();
    setOpen(false);
    setExpanded(false);
  };
  const toggle = () => {
    if (playing) video.current?.pause();
    else void video.current?.play().catch(() => setFailed(true));
  };

  return (
    <figure className="landing-film">
      <button
        type="button"
        className="landing-film-cover"
        aria-haspopup="dialog"
        onClick={() => {
          setTime(0);
          setEnded(false);
          setFailed(false);
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <img
          src={landingPoster}
          width={1920}
          height={1080}
          alt={poster.filmDescription}
        />
        <span className="landing-film-invitation">
          <span className="landing-film-play-icon">
            <Play aria-hidden="true" />
          </span>
          <span>{poster.play}</span>
        </span>
      </button>
      <figcaption className="landing-film-heading">
        {poster.filmTitle}
      </figcaption>
      <dialog
        ref={dialog}
        className="landing-film-dialog"
        data-expanded={expanded || undefined}
        aria-label={poster.filmTitle}
        onCancel={close}
        onClose={() => {
          video.current?.pause();
          setOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className="landing-film-player" ref={screen}>
          <button
            type="button"
            className="landing-film-close"
            aria-label={poster.closeVideo}
            onClick={close}
          >
            <X aria-hidden="true" />
          </button>
          <div className="landing-film-screen">
            <video
              ref={video}
              src={open ? landingVideo : undefined}
              poster={landingPoster}
              width={1920}
              height={1080}
              preload="none"
              playsInline
              muted
              aria-label={poster.filmTitle}
              onPlay={() => {
                setPlaying(true);
                setEnded(false);
                setFailed(false);
              }}
              onPause={() => setPlaying(false)}
              onEnded={() => setEnded(true)}
              onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
              onLoadedMetadata={(event) => {
                if (Number.isFinite(event.currentTarget.duration))
                  setDuration(event.currentTarget.duration);
              }}
              onError={() => {
                if (open) setFailed(true);
              }}
            />
            {!playing && !failed && (
              <button
                type="button"
                className="landing-film-resume"
                onClick={toggle}
                aria-label={playLabel}
              >
                {ended ? (
                  <RotateCcw aria-hidden="true" />
                ) : (
                  <Play aria-hidden="true" />
                )}
              </button>
            )}
            {failed && (
              <p className="landing-film-error" role="alert">
                {poster.filmError} <a href={landingVideo}>{poster.openVideo}</a>
              </p>
            )}
          </div>
          <div className="landing-film-controls">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? poster.pause : playLabel}
              className="landing-film-control"
            >
              {playing ? (
                <Pause aria-hidden="true" />
              ) : (
                <Play aria-hidden="true" />
              )}
            </button>
            <span className="landing-film-time">{timestamp(time)}</span>
            <input
              className="landing-film-seek"
              type="range"
              min={0}
              max={duration}
              step={0.1}
              value={time}
              aria-label={poster.seek}
              aria-valuetext={`${timestamp(time)} / ${timestamp(duration)}`}
              onChange={(event) => {
                const next = Number(event.currentTarget.value);
                if (video.current) video.current.currentTime = next;
                setTime(next);
              }}
            />
            <span className="landing-film-time">{timestamp(duration)}</span>
            <button
              type="button"
              className="landing-film-control"
              aria-label={poster.fullscreen}
              aria-pressed={expanded}
              onClick={() => {
                if (expanded) {
                  setExpanded(false);
                  if (document.fullscreenElement)
                    void document.exitFullscreen();
                  return;
                }
                // Fill the viewport even when the browser refuses native fullscreen.
                setExpanded(true);
                if (screen.current?.requestFullscreen)
                  void screen.current.requestFullscreen().catch(() => {});
                else {
                  const iosVideo = video.current as
                    | (HTMLVideoElement & {
                        webkitEnterFullscreen?: () => void;
                      })
                    | null;
                  iosVideo?.webkitEnterFullscreen?.();
                }
              }}
            >
              <Maximize aria-hidden="true" />
            </button>
          </div>
        </div>
      </dialog>
    </figure>
  );
}
