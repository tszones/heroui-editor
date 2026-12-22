export const exampleCategories = [
  'Writing',
  'Formatting',
  'Blocks',
  'Document',
] as const;

export type ExampleCategory = (typeof exampleCategories)[number];

export type ExampleEntry = {
  id: string;
  title: string;
  description: string;
  category: ExampleCategory;
};
