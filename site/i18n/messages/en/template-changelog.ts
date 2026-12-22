export const templateChangelog = {
  title: 'Changelog',
  description: 'What is new, version by version.',
  views: { page: 'Page', write: 'Write', feed: 'RSS' },
  labels: {
    version: 'Version',
    date: 'Date',
    title: 'Title',
    notes: 'What changed',
    publish: 'Publish',
  },
  releases: [
    {
      version: '2.4.0',
      title: 'Pause a yearly plan',
      intro:
        'You can stop a yearly plan and start it again later. The months you have left stay yours.',
      items: [
        'Pause and Resume are on the billing page',
        'The invoice says when the plan was paused',
        'A paused plan sends no reminders',
      ],
    },
    {
      version: '2.3.2',
      title: 'Prices fit on small screens',
      intro: 'The yearly price was cut off on narrow phones.',
      items: [
        'Long prices move to a second line',
        'The Pay button stays in place while the total loads',
      ],
    },
    {
      version: '2.3.0',
      title: 'Refunds without an email',
      intro:
        'Open an order, choose what you want to return, and the money is on its way.',
      items: [
        'For downloads, the 30 days start when you first open the file',
        'You can follow the refund in the order',
      ],
    },
    {
      version: '2.2.0',
      title: 'Invoices in your language',
      intro:
        'Invoices now use the language of your account, with dates and amounts written the way you are used to.',
      items: ['Older invoices can be downloaded again'],
    },
    {
      version: '2.1.0',
      title: 'Several people, one account',
      intro: 'Invite the people you work with and decide who can pay.',
      items: [
        'Up to five people without extra cost',
        'Everybody signs in with their own address',
      ],
    },
  ],
};
