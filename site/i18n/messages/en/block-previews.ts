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
  proOffer: {
    availableToday: 'Available today in this preview',
    plannedFor: 'Planned for Blocks Pro',
    completeExample: 'Complete result example',
    plannedNote: '(planned)',
    salesNotice:
      'Sales have not opened yet. Follow release updates or ask a question on GitHub.',
    askOnIssues: 'Ask on GitHub issues',
    releaseUpdates: 'Release updates',
    availabilityPrefix: 'Sales have not opened yet. Follow ',
    availabilityMid: ' or ask about early access in ',
    availabilitySuffix: '.',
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
    },
  },
};
