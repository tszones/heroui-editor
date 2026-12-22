import type { ReactNode } from 'react';
import type { BlockStyleOf, CodeBlockStyle } from './block-style-model.ts';

/** Frame for the small drawings in the style panel: 46 by 30, line art. */
export function BlockStylePreview({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 46 30"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/** The look tables have without a style. It follows `variants.table`. */
export const gridTable: BlockStyleOf<'table'> = {
  block: 'table',
  id: 'grid',
  label: {
    en: 'Grid',
    'zh-CN': '网格',
    'zh-TW': '格線',
    ja: '格子',
    ko: '격자',
    es: 'Cuadrícula',
    fr: 'Grille',
    de: 'Raster',
    'pt-BR': 'Grade',
    ar: 'شبكة',
  },
  preview: (
    <BlockStylePreview>
      <path
        d="M2 11V6a4 4 0 0 1 4-4h34a4 4 0 0 1 4 4v5Z"
        fill="currentColor"
        fillOpacity=".25"
        stroke="none"
      />
      <rect x="1.75" y="1.75" width="42.5" height="26.5" rx="4" />
      <path d="M2 11h42M2 19.5h42M16 2v26M30 2v26" />
    </BlockStylePreview>
  ),
};

/** The look code has without a style. */
export const plainCode: CodeBlockStyle = {
  block: 'code',
  id: 'plain',
  label: {
    en: 'Plain',
    'zh-CN': '简洁',
    'zh-TW': '簡潔',
    ja: 'シンプル',
    ko: '기본',
    es: 'Sencillo',
    fr: 'Simple',
    de: 'Schlicht',
    'pt-BR': 'Simples',
    ar: 'بسيط',
  },
  preview: (
    <BlockStylePreview>
      <rect x="1.75" y="1.75" width="42.5" height="26.5" rx="4" />
      <path d="M8 9.5h12M8 15h22M8 20.5h16" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
};
