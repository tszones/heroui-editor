import type { Plugin } from 'vite';
import { agentFiles, siteOrigin } from './agent-content.ts';
import { discoveryLinks } from './markdown-routes.ts';

function contentType(path: string) {
  if (path === '/install') return 'text/x-shellscript';
  if (path.endsWith('.json')) return 'application/json';
  if (path.endsWith('.md')) return 'text/markdown';
  return path.endsWith('.xml') ? 'application/xml' : 'text/plain';
}

export function agentAssets(): Plugin {
  return {
    name: 'editor-agent-assets',
    generateBundle() {
      for (const [path, source] of agentFiles(siteOrigin())) {
        this.emitFile({ type: 'asset', fileName: path.slice(1), source });
      }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0] ?? '';
        const links = discoveryLinks(path);
        if (links) res.setHeader('Link', links);
        if (
          path !== '/install' &&
          (!/^\/(?:docs\/|examples\/|blocks\/|skills\/|r\/|\.well-known\/|[^/]+\.)/.test(
            path
          ) ||
            !/\.(md|txt|json|xml)$/.test(path))
        )
          return next();
        const local = req.headers.host;
        const origin =
          local && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(local)
            ? 'http://' + local
            : siteOrigin();
        const text = agentFiles(origin).get(path);
        res.setHeader('Content-Type', contentType(path) + '; charset=utf-8');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        if (!text) res.statusCode = 404;
        res.end(text ?? 'Unknown public editor resource');
      });
    },
  };
}
