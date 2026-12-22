/**
 * The `formats` array shown on the landing page, highlighted at build time.
 * The first lines are the ones in `site/registry/format-toolbar.tsx`; the
 * extra entries start commented out so a visitor can switch them on.
 */
export const landingFormats = [
  { format: 'bold', code: "['bold', Bold]," },
  { format: 'italic', code: "['italic', Italic]," },
  { format: 'underline', code: "['underline', Underline]," },
  { format: 'code', code: "['code', Code]," },
  { format: 'strikethrough', code: "['strikethrough', Strikethrough]," },
  { format: 'highlight', code: "['highlight', Highlighter]," },
] as const;

/** Entries of the shipped registry file; the rest are optional additions. */
export const shippedFormats = 4;

export type LandingFormat = (typeof landingFormats)[number]['format'];

export const landingSnippets = {
  formats: {
    lang: 'tsx',
    code: [
      '// Reorder these entries or remove a button to fit your app.',
      'const formats = [',
      ...landingFormats.map(({ code }) => `  ${code}`),
      '] as const;',
    ].join('\n'),
  },
} as const;

export type LandingSnippetId = keyof typeof landingSnippets;
