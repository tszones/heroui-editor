import bodyFont from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import displayFont from '@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2?url';

export function ThemeFonts() {
  return <>
          <link
            rel="preload"
            as="font"
            type="font/woff2"
            crossOrigin=""
            href={displayFont}
            media="(min-width: 900px)"
          />
          <link
            rel="preload"
            as="font"
            type="font/woff2"
            crossOrigin=""
            href={bodyFont}
            media="(width < 900px)"
          />
        </>;
}
