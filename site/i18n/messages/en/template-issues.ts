export const templateIssues = {
  created: 'Issues',
  labels: {
    title: 'Title',
    description: 'Description',
    templates: 'Start from a template',
    progress: 'Tasks done',
    create: 'Create issue',
  },
  sample: {
    title: 'Let people pause a yearly plan',
    text: 'Three people asked for this today. They travel for work and only need the plan for part of the year.',
    heading: 'Done when',
    done: [
      'A plan can be paused and started again',
      'The remaining months are kept',
    ],
    open: ['The invoice says what happened', 'The page is clear on a phone'],
  },
  quick: {
    labels: {
      title: 'What needs doing?',
      description: 'Add details',
      submit: 'Add',
    },
    list: [
      'The yearly price is missing on small screens',
      'Say when the 30 days start for downloads',
      'Let people pause a yearly plan',
    ],
  },
  templates: [
    {
      id: 'bug',
      name: 'Bug',
      content:
        '### What happens\n\nThe Pay button stays grey after the card is entered.\n\n### What should happen\n\nIt turns on as soon as all fields are filled in.\n\n### Steps\n\n1. Open the checkout on a phone\n2. Fill in the card\n3. Go back and change the country\n',
    },
    {
      id: 'feature',
      name: 'Feature',
      content:
        '### Who needs this, and when\n\nPeople who travel and only use the plan for part of the year.\n\n### Done when\n\n- [ ] A plan can be paused and started again\n- [ ] The remaining months are kept\n- [ ] The invoice says what happened\n',
    },
    {
      id: 'release',
      name: 'Release',
      content:
        '- [x] Write down what changed\n- [x] Try it on a phone\n- [ ] Ask one person to read the text\n- [ ] Publish it before noon\n',
    },
  ],
};
