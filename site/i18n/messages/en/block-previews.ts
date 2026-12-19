export const blockPreviews = {
  flashcard: {
    sides: {
      Front: {
        label: 'Front',
        text: 'What does “komorebi” mean in Japanese?',
        placeholder: 'Write a question',
      },
      Back: {
        label: 'Back',
        text: 'Sunlight filtering through the leaves of trees.',
        placeholder: 'Write the answer',
      },
    },
    missingFront: 'Write a question before testing the card.',
    missingBack: 'Write an answer before testing the card.',
    testCard: 'Test card',
    editCard: 'Edit card',
    showAnswer: 'Show answer',
  },
  workspace: {
    layoutLabel: 'Writing layout',
    focus: 'Focus',
    fullToolbar: 'Full toolbar',
    editorLabel: 'Field notes',
    seed: [
      '# Field notes',
      '## Sunday on the ridge',
      'The first light reached the meadow at 6:40. We heard a woodpecker before we saw it.',
      '## Next visit',
      '- [ ] Bring the long lens',
      '- [x] Mark the trailhead on the map',
    ].join('\n\n'),
  },
  emailEditor: {
    subjectLabel: 'Subject',
    subjectPlaceholder: 'Write the email subject',
    preheaderLabel: 'Preheader',
    preheaderPlaceholder: 'Short preview shown after the subject',
    bodyLabel: 'Body',
    editorLabel: 'Email body',
    bodyPlaceholder: 'Write the email body',
    previewTitle: 'Email preview',
    copyHtml: 'Copy HTML',
    copyPlainText: 'Copy plain text',
    copiedHtml: 'HTML copied',
    copiedPlainText: 'Plain text copied',
    copyFailed: 'Could not copy to clipboard. Try again.',
    exportFailed: 'Export failed. Try again.',
    invalid: 'Add a body and keep each field within its limit.',
    purchaseRequired: 'Blocks Pro is required to export this email.',
    variablesLabel:
      'Preview values: {{name}} → Mina · {{product}} → HeroUI Editor',
    seed: {
      subject: '{{name}}, edit {{product}} email',
      preheader: 'Preview and export email HTML.',
      markdown: [
        '# Product update for {{name}}',
        'We shipped a **new email workflow** in {{product}}. Edit the subject, preheader and body, then check the live preview before exporting.',
        '## What you can do',
        '- Write with familiar Markdown blocks',
        '- Preview the email-safe 600px layout',
        '- Copy clean HTML or plain text',
        '> Placeholders stay as {{name}} and {{product}} in exported files.',
        'Read the [template guide](https://heroui-editor.tszones.com/docs/blocks) when you need a hand.',
        'Thanks,\nThe {{product}} team',
      ].join('\n\n'),
    },
  },
  proOffer: {
    availableToday: 'Available today in this preview',
    plannedFor: 'Planned for Blocks Pro',
    completeExample: 'Complete result example',
    plannedNote: '(planned)',
    askOnIssues: 'Ask on GitHub issues',
    releaseUpdates: 'Release updates',
    details: {
      flashcards: {
        today:
          'Write both sides of a card, click Test card, then Show answer. The card stays editable and nothing leaves this browser.',
        sampleTitle: 'Flashcard review and export sample',
        sampleRows: [
          ['Cards checked', '12'],
          ['Duplicate card flagged', '1'],
          ['Ready for Anki export', '11'],
        ],
        sampleNote:
          'Planned result: batch review, duplicate check and one Anki deck export.',
      },
      workspace: {
        today:
          'Switch between Focus and Full toolbar. Your text, selection and undo history stay in place.',
        sampleTitle: 'Draft recovery sample',
        sampleRows: [
          ['Saved draft found', '3 minutes ago'],
          ['Restored version', 'Draft 2'],
          ['Save conflict check', 'No changes lost'],
        ],
        sampleNote:
          'Planned result: recover a draft and restore a saved version without losing edits.',
      },
      'email-editor': {
        today:
          'Edit the subject, preheader and body with {{name}} and {{product}}. The preview updates while you type; Blocks Pro members export the HTML or plain text.',
        sampleTitle: 'Email export sample',
        sampleRows: [
          ['Variables resolved', '2'],
          ['HTML container', '600px table'],
          ['Plain text links', 'Preserved'],
        ],
        sampleNote:
          'Blocks Pro result: copy email-safe HTML or plain text for the current subject and body.',
      },
    },
  },
};
