import { templateChangelog } from './template-changelog.ts';
import { templateEmails } from './template-emails.ts';
import { templateIssues } from './template-issues.ts';

export const templateStyles = {
  metaTitle:
    'React comment box, chat input and changelog templates | HeroUI Editor',
  metaDescription:
    'Free chat inputs, comment boxes, changelogs and email replies for React and HeroUI. Try each one on the page, then add its source to your project with one command.',
  title: 'Ready to send, ',
  titleAfter: 'free to change.',
  jump: 'Templates on this page',
  looks: 'Look',
  size: '{size} KB, {less} KB less than the full editor',
  sizeOfPages: 'Reading {read} KB, writing {write} KB',
  setup:
    'This adds the editor, HeroUI and their styles too. In a project without a `components.json`, write `init` instead of `add`. A new Vite app needs [Tailwind CSS and the @ path](/docs/source-registry#free-templates) first.',
  itemTitle: '{group}: {look}',
  groups: {
    chat: 'Chat input',
    comments: 'Comments',
    issues: 'Issue description',
    changelog: 'Changelog',
    emails: 'Email reply',
  },
  names: {
    'chat-input': 'Assistant',
    'chat-input-line': 'One line',
    'chat-input-channel': 'Channel',
    'comment-box': 'Discussion',
    'comment-thread': 'Thread',
    'comment-plain': 'Article',
    'issue-page': 'Page',
    'issue-form': 'Form',
    'issue-quick': 'Quick add',
    'changelog-timeline': 'Timeline',
    'changelog-versions': 'Versions',
    'changelog-list': 'List',
    'email-reply': 'Reply',
    'email-letter': 'Letter',
    'email-split': 'Side by side',
  },
  descriptions: {
    'chat-input':
      'Chat box for an assistant: grows with the text, lists commands for /, and stops an answer.',
    'chat-input-line':
      'One line between two buttons that grows up to six, for support chats and phones.',
    'chat-input-channel':
      'Chat box for a team channel with formatting on top and files below the text.',
    'comment-box':
      'One line that opens into a comment box with formatting, plus the comments above it.',
    'comment-thread':
      'A comment and its replies on one card, with a line to answer at the end.',
    'comment-plain':
      'Comments for the end of an article: large text on a line, no buttons for formatting.',
    'issue-page':
      'An issue as a page that saves by itself: title, text, screenshots, and how many tasks are done.',
    'issue-form':
      'A form for a new issue with a labelled title, formatting, screenshots in the text and templates to start from.',
    'issue-quick':
      'A small card to write something down: title, details, screenshots below, and a list under it.',
    'changelog-timeline':
      'Changelog with the day on the left and the notes on the right, plus a page to write it and an RSS feed.',
    'changelog-versions':
      'Changelog with one sheet per version, led by its number, plus a page to write it and an RSS feed.',
    'changelog-list':
      'Changelog with one row per version that opens its notes, plus a page to write it and an RSS feed.',
    'email-reply':
      'Reply box for a mail app: signature, files, and the original folded away behind three dots.',
    'email-letter':
      'A letter on a page of its own, with a subject line, for answers that take a while to write.',
    'email-split':
      'The mail on one side and your answer on the other, for support and long questions.',
  },
  chat: {
    commands: [
      {
        id: 'summarize',
        name: 'summarize',
        detail: 'The main points of a text',
        text: 'Summarize this in five points: ',
      },
      {
        id: 'rewrite',
        name: 'rewrite',
        detail: 'Shorter and clearer',
        text: 'Rewrite this so it is shorter: ',
      },
      {
        id: 'explain',
        name: 'explain',
        detail: 'In simple words',
        text: 'Explain this in simple words: ',
      },
    ],
    assistant: {
      label: 'Message to the assistant',
      placeholder: 'Ask anything, or type / for commands',
      title: 'Conversation with the assistant',
      /** Taking turns, the visitor first. */
      messages: [
        'Can you get our refund policy down to two sentences?',
        'You can return anything within 30 days for a full refund. For downloads, the 30 days start when you first open the file.',
        'Shorter, please. It has to fit under the pay button.',
        'Full refund within 30 days.',
        'And what do I say about downloads?',
        'Full refund within 30 days of opening the file.',
      ],
      reply:
        'There is no model behind this page. This is what one would get from you:',
    },
    support: {
      label: 'Message to support',
      placeholder: 'Message',
      title: 'Order 4182',
      agent: 'Aiko',
      sent: 'Sent',
      /** Taking turns, support first. */
      messages: [
        'Hi, this is Aiko. How can I help?',
        'Hi! It is about order 4182.',
        'Got it, two lamps and a cable. What happened?',
        'My order says delivered, but there is nothing at the door.',
        'Sorry about that. Was there a delivery note in your mailbox?',
        'Yes, but I cannot read it.',
        'Could you send me a photo of it?',
      ],
    },
    channel: {
      label: 'Message to launch',
      placeholder: 'Message #launch',
      title: 'launch',
      you: 'You',
      messages: [
        {
          from: 'Noor Haddad',
          time: '10:02',
          text: 'Three people asked support today whether the yearly plan can be paused.',
        },
        {
          from: 'Mina Park',
          time: '10:24',
          text: 'The new pricing page is up on staging. Could someone read it once more before noon?',
        },
        {
          from: 'Leo Martin',
          time: '10:31',
          text: 'Reading it now. The yearly price is missing on small screens.',
        },
        {
          from: 'Mina Park',
          time: '10:33',
          text: 'Thanks, fixing that first.',
        },
      ],
    },
  },
  comments: {
    you: 'You',
    discussion: {
      title: 'Let people pause a yearly plan',
      label: 'Comment',
      placeholder: 'Leave a comment',
      send: 'Comment',
      comments: [
        {
          from: 'Noor Haddad',
          text: 'Three people asked for this today. All of them travel for work and only need the plan for part of the year.',
        },
        {
          from: 'Leo Martin',
          text: 'We can stop the renewal and keep the remaining months. That is a small change; the reminder emails are most of the work.',
        },
        {
          from: 'Mina Park',
          text: 'Then let us start without reminders. I will write down what the page should say.',
        },
      ],
    },
    thread: {
      title: 'Refunds',
      before: 'You can return anything within 30 days. ',
      marked: 'For downloads, the 30 days start when you first open the file.',
      after: ' The money goes back to the card you paid with.',
      more: 'It usually arrives within five working days. Some banks need a little longer.',
      label: 'Reply',
      placeholder: 'Reply',
      comments: [
        {
          from: 'Mina Park',
          text: 'Do we know when somebody opens a file?',
        },
        {
          from: 'Leo Martin',
          text: 'We know when the download starts. I would count from there.',
        },
        {
          from: 'Mina Park',
          text: 'Good, that is easier to explain too.',
        },
      ],
    },
    article: {
      label: 'Comment',
      placeholder: 'What do you think?',
      send: 'Post',
      comments: [
        {
          from: 'Aiko Sato',
          text: 'The part about writing the email before the feature stayed with me. We tried it last week and dropped half of the plan.',
        },
        {
          from: 'Sam Rivera',
          text: 'I would love to see the first draft of that email next to the final one.',
        },
        {
          from: 'Noor Haddad',
          text: 'We print the email and pin it to the wall. When a task does not help anybody reading it, the task goes.',
        },
      ],
    },
  },
  changelog: templateChangelog,
  emails: templateEmails,
  issues: templateIssues,
};
