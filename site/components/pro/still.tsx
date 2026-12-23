import { useI18n } from '../../i18n/provider.tsx';

export type StillName =
  | 'hero'
  | 'database'
  | 'comments'
  | 'versions'
  | 'theme'
  | 'phone';

/** Photographs of the trial, one per layout, language and mode. */
export function Still({
  name,
  first = false,
  alt = '',
}: {
  name: StillName;
  first?: boolean;
  alt?: string;
}) {
  const language = useI18n().locale === 'en' ? 'en' : 'zh';
  return (['light', 'dark'] as const).map((mode) => {
    const base = `/pro/${name}-${language}-${mode}`;
    return (
      <picture
        key={mode}
        className="pro-still"
        data-mode={mode}
        data-name={name}
      >
        {/* The phone step looks the same on every screen. */}
        {name === 'phone' ? null : (
          <source media="(max-width: 919px)" srcSet={`${base}-phone.webp`} />
        )}
        <img
          src={`${base}.webp`}
          alt={alt}
          width={1216}
          height={760}
          decoding="async"
          // Lazy also skips the picture of the other mode, which is not shown.
          loading="lazy"
          fetchPriority={first ? 'high' : undefined}
        />
      </picture>
    );
  });
}
