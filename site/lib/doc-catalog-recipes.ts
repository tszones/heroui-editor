/** Common jobs, each with the complete files. */
export const recipePages = [
  {
    slug: 'submit-with-a-form',
    group: 'Recipes',
    title: 'Submit with a form',
    description:
      'Send the document with the other fields, check it on the server and show errors next to each field.',
  },
  {
    slug: 'save-to-a-database',
    group: 'Recipes',
    title: 'Save to a database',
    description:
      'Store documents in Postgres from Next.js, open them again, and notice when somebody else saved first.',
  },
  {
    slug: 'autosave',
    group: 'Recipes',
    title: 'Autosave',
    description:
      'Save while people type, retry when the network fails, and ask which version to keep when two tabs disagree.',
  },
  {
    slug: 'store-images',
    group: 'Recipes',
    title: 'Store images in S3 or R2',
    description:
      'Send pictures from the browser straight to your own bucket and keep only their address in the document.',
  },
  {
    slug: 'publish-a-page',
    group: 'Recipes',
    title: 'Publish a page',
    description:
      'Show a saved document as a fast, server-rendered page with a table of contents and a description for shared links.',
  },
  {
    slug: 'store-comments',
    group: 'Recipes',
    title: 'Store comments',
    description:
      'Keep comment threads in your own database, list the open ones across documents, and tell people about new ones.',
  },
  {
    slug: 'send-as-email',
    group: 'Recipes',
    title: 'Send as an email',
    description:
      'Turn a saved document into HTML for mail programs, with styled headings, lists and tables.',
  },
  {
    slug: 'connect-your-ai',
    group: 'Recipes',
    title: 'Connect your own AI',
    description:
      'Let your own model revise a text and show every change as a suggestion while the answer is still being written.',
  },
] as const;
