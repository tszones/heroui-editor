/** Chat inputs, comment boxes and other places where a text is sent. */
export const composerMessages = {
  send: 'Send',
  stop: 'Stop',
  attach: 'Attach files',
  attachments: 'Attached files',
  removeFile: 'Remove {name}',
  retryFile: 'Try {name} again',
  wrongType: 'File type not supported',
  tooLarge: 'File is too large',
  uploadFailed: 'Upload failed',
  sendFailed: 'Not sent. Your text is still here, try again.',
  commands: 'Commands',
};

export type ComposerMessages = typeof composerMessages;
