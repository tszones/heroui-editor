/** The headings of the page list, in order. */
export const docGroups = [
  'Getting started',
  'Tutorials',
  'Recipes',
  'Guides',
  'Components',
  'Reference',
  'API',
  'HeroUI Editor Pro',
  'Project',
] as const;

export type DocGroup = (typeof docGroups)[number];
