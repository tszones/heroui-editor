import { retryImport } from '../../src/retry-import.ts';

type Asset = 'language-menu' | 'language-playground' | 'zh-CN' | 'zh-cn';

export function languageImport<T>(name: Asset, first: () => Promise<T>) {
  return retryImport(name, first);
}
