import type { EditorMessages } from '../editor-messages.tsx';

/** Chat inputs, comments and other text that gets sent. */
export const zhComposerMessages: EditorMessages['composer'] = {
  send: '发送',
  stop: '停止',
  attach: '添加附件',
  attachments: '已添加的附件',
  removeFile: '移除 {name}',
  retryFile: '重新上传 {name}',
  wrongType: '不支持这种文件',
  tooLarge: '文件太大',
  uploadFailed: '上传失败',
  sendFailed: '没有发出去，内容还在，请再试一次。',
  commands: '命令',
};
