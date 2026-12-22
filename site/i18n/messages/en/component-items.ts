/** Sample items inside the menus on the components page. */
export const componentItems = {
  pages: [
    { url: '/docs/quick-start', title: 'Getting started', detail: 'Docs' },
    { url: '/docs/theming', title: 'Themes', detail: 'Docs' },
    { url: '/docs/roadmap', title: 'Roadmap', detail: 'Product' },
  ],
  people: [
    { id: 'mina', name: 'Mina Park', detail: 'Design' },
    { id: 'leo', name: 'Leo Martin', detail: 'Engineering' },
    { id: 'aiko', name: 'Aiko Sato', detail: 'Research' },
    { id: 'sam', name: 'Sam Rivera', detail: 'Marketing' },
    { id: 'noor', name: 'Noor Haddad', detail: 'Support' },
  ],
  kinds: { people: 'People', pages: 'Pages', dates: 'Dates' },
  targets: [
    { id: 'mina', name: 'Mina Park', detail: 'Design', group: 'people' },
    { id: 'leo', name: 'Leo Martin', detail: 'Engineering', group: 'people' },
    { id: 'aiko', name: 'Aiko Sato', detail: 'Research', group: 'people' },
    { id: 'roadmap', name: 'Roadmap', detail: 'Product', group: 'pages' },
    { id: 'notes', name: 'Meeting notes', detail: 'Team', group: 'pages' },
    { id: 'today', name: 'Today', detail: 'Tuesday', group: 'dates' },
    { id: 'tomorrow', name: 'Tomorrow', detail: 'Wednesday', group: 'dates' },
  ],
  templates: [
    {
      title: 'Meeting notes',
      content:
        '# Meeting notes\n\n## Decisions\n\n- The ferry stays\n\n## Next steps\n\n- [ ] Send the summary\n- [ ] Book the next date\n',
    },
    {
      title: 'Weekly plan',
      content:
        '# This week\n\n- [ ] The most important thing\n- [ ] The second thing\n- [ ] Something small\n\n## Later\n\nWhat can wait.\n',
    },
    {
      title: 'Project brief',
      content:
        '# Project brief\n\n> The idea in one sentence.\n\n## Why now\n\n## Who it is for\n\n## First version\n',
    },
  ],
};
