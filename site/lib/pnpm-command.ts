import { version } from '../../package.json';

const own = 'heroui-editor';

/** Whether `pnpmAdd` has to name a version, which a reader should then keep. */
export const isOwnPackage = (packages: string) =>
  packages.split(' ').includes(own);

/**
 * pnpm 11 and later pass over versions younger than a day unless one is named.
 * Only this package gets the version: the others have their own.
 */
export function pnpmAdd(packages: string): string {
  const names = packages
    .split(' ')
    .map((name) => (name === own ? `${name}@${version}` : name));
  return ['pnpm add', ...names].join(' ');
}
