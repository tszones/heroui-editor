/** Small apps to build from an empty folder. Each has a project in `examples/tutorials`. */
export const tutorialPages = [
  {
    slug: 'build-a-blog',
    group: 'Tutorials',
    title: 'Build a blog with Next.js and Postgres',
    description:
      'Write drafts behind a password, paste pictures, publish, and offer an RSS feed. Every file is on the page.',
  },
  {
    slug: 'review-a-document',
    group: 'Tutorials',
    title: 'Review a document with comments and suggestions',
    description:
      'One person comments and proposes other words, the other accepts or rejects them one by one. No database needed.',
  },
  {
    slug: 'edit-a-word-file',
    group: 'Tutorials',
    title: 'Edit a Word file in the browser',
    description:
      'Open a .docx file, change it on a web page and save it as Markdown or HTML, without uploading it anywhere.',
  },
] as const;
