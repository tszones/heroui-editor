/**
 * The same as in a project from `create-next-app`.
 * @type {import('next').NextConfig}
 */
export default {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } },
  },
};
