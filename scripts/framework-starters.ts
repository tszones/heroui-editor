export type Manager = 'npm' | 'pnpm' | 'yarn' | 'bun';
type Starter = {
  guide: string;
  create: string;
  serve: (port: number) => string;
  dev: (port: number) => string;
  /** Replaces the starter's own build script. */
  build?: string;
  /** Known messages of the framework's own dev server. */
  devNoise?: (message: string) => boolean;
  /** Exact versions to install instead of the newest ones. */
  oldest?: Record<string, string>;
};

const serveVite = (port: number) => `vite preview --port ${port} --strictPort`;
const devVite = (port: number) => `vite dev --port ${port} --strictPort`;
const next = (version: string): Starter => ({
  guide: 'next',
  create: `npx -y create-next-app@${version} app --yes --ts --tailwind --app --no-src-dir --skip-install --disable-git`,
  serve: (port) => `next start -p ${port}`,
  dev: (port) => `next dev -p ${port}`,
});
const reactRouter = (version: string): Starter => ({
  guide: 'react-router',
  create: `npx -y create-react-router@${version} app --yes --no-install --no-git-init`,
  serve: () => 'react-router-serve ./build/server/index.js',
  dev: (port) => `react-router dev --port ${port} --strictPort`,
});
const vite: Starter = {
  guide: 'vite',
  create: 'npx -y create-vite@latest app --template react-ts --no-interactive',
  serve: serveVite,
  dev: devVite,
};
/**
 * The dev server of Next.js 15 sometimes gives `useId` another value in the
 * browser when a client module is large, also on a page without the editor.
 */
export function onlyIdsDiffer(message: string) {
  // The text before the link is React's list of possible causes.
  const [, tree = ''] = message.split('/link/hydration-mismatch');
  const changed = tree.match(/^[+-]\s+\S.*$/gm) ?? [];
  return (
    changed.length > 0 &&
    changed.every((line) => /^[+-]\s+(id|aria-\w+)="react-aria-_R_/.test(line))
  );
}
const next15 = { ...next('15'), devNoise: onlyIdsDiffer };

export const starters: Record<string, Starter> = {
  next: next('latest'),
  'next-15': next15,
  // Webpack has stricter rules for client modules than Turbopack. Without a
  // flag Next.js 15 uses it. The starter of 16 has no Tailwind for webpack.
  'next-webpack': { ...next15, build: 'next build' },
  vite,
  'vite-min': {
    ...vite,
    // The lower end of the peer ranges in pack-core.ts.
    oldest: {
      '@heroui/react': '3.0.0',
      '@heroui/styles': '3.0.0',
      react: '19.0.0',
      'react-dom': '19.0.0',
    },
  },
  'react-router': reactRouter('latest'),
  'react-router-7': reactRouter('7'),
  'tanstack-start': {
    guide: 'tanstack-start',
    create:
      'npx -y @tanstack/cli@latest create app --framework React --no-install --no-git -y',
    serve: serveVite,
    dev: devVite,
  },
  astro: {
    guide: 'astro',
    create:
      'npx -y create-astro@latest app --template minimal --no-install --no-git --yes',
    serve: (port) => `astro preview --port ${port}`,
    // Without the flag Astro leaves a background server behind for AI agents.
    dev: (port) => `astro dev --port ${port} --ignore-lock`,
  },
};

export const managers: Record<
  Manager,
  { bin: string; add: string; exec: string }
> = {
  npm: { bin: 'npm', add: 'install', exec: 'npx --no-install' },
  pnpm: { bin: 'npx -y pnpm@latest', add: 'add', exec: 'npx --no-install' },
  // Two yarn 1 installs at once corrupt its cache, so they take turns.
  yarn: {
    bin: 'npx -y yarn@1.22.22 --mutex network',
    add: 'add',
    exec: 'npx --no-install',
  },
  bun: { bin: 'bun', add: 'add', exec: 'npx --no-install' },
};
