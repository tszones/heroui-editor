export type Manager = 'npm' | 'pnpm' | 'yarn' | 'bun';
type Starter = {
  guide: string;
  create: string;
  serve: (port: number) => string;
  /** Exact versions to install instead of the newest ones. */
  oldest?: Record<string, string>;
};

const serveVite = (port: number) => `vite preview --port ${port} --strictPort`;
const next = (version: string): Starter => ({
  guide: 'next',
  create: `npx -y create-next-app@${version} app --yes --ts --tailwind --app --no-src-dir --skip-install --disable-git`,
  serve: (port) => `next start -p ${port}`,
});
const reactRouter = (version: string): Starter => ({
  guide: 'react-router',
  create: `npx -y create-react-router@${version} app --yes --no-install --no-git-init`,
  serve: () => 'react-router-serve ./build/server/index.js',
});
const vite: Starter = {
  guide: 'vite',
  create: 'npx -y create-vite@latest app --template react-ts --no-interactive',
  serve: serveVite,
};
export const starters: Record<string, Starter> = {
  next: next('latest'),
  'next-15': next('15'),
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
  },
  astro: {
    guide: 'astro',
    create:
      'npx -y create-astro@latest app --template minimal --no-install --no-git --yes',
    serve: (port) => `astro preview --port ${port}`,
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
