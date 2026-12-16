import sections from 'virtual:editor-doc-search';
import { docPages } from './doc-pages.ts';

export const docSearchIndex = docPages.map((page) => ({
  page,
  sections: sections[page.slug],
}));
