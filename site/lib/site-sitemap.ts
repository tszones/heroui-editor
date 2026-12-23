import { locales, localizePath } from '../i18n/config.ts';
import { htmlRoutes } from './markdown-routes.ts';

export function sitemap(
  origin: string,
  lastmod = new Date().toISOString().slice(0, 10)
) {
  const urls = locales
    .flatMap((locale) =>
      htmlRoutes.map((route) => {
        const alternates = [
          ...locales.map(
            (target) =>
              `<xhtml:link rel="alternate" hreflang="${target}" href="${origin}${localizePath(target, route)}"/>`
          ),
          `<xhtml:link rel="alternate" hreflang="x-default" href="${origin}${localizePath('en', route)}"/>`,
        ].join('');
        return `<url><loc>${origin}${localizePath(locale, route)}</loc><lastmod>${lastmod}</lastmod>${alternates}</url>`;
      })
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}
