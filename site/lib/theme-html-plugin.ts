import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { renderThemeHtml } from './theme-html.ts';

/** Injects the theme bootstrap tokens into index.html and 404.html. */
export function themeHtmlPlugin(): Plugin {
  let root = '';
  let outDir = '';
  return {
    name: 'editor-theme-html',
    configResolved(config) {
      root = config.root;
      outDir = config.build.outDir;
    },
    transformIndexHtml(html) {
      return renderThemeHtml(html);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0];
        if (path !== '/404.html') return next();
        try {
          const source = readFileSync(join(root, 'public/404.html'), 'utf8');
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(renderThemeHtml(source));
        } catch {
          next();
        }
      });
    },
    closeBundle() {
      try {
        const source = readFileSync(join(root, 'public/404.html'), 'utf8');
        writeFileSync(
          resolve(root, outDir, '404.html'),
          renderThemeHtml(source)
        );
      } catch {
        // The build output may not include a 404 when only checking config.
      }
    },
  };
}
