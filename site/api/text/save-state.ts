export const en: Record<string, string> = {
  SaveState: 'How saving is going.',
  'SaveState.status': 'Which step it is in.',
  SaveStateOptions: 'When to save, and which editor.',
  SaveStatus:
    'Everything is saved, somebody is typing, a request is running, or the last one failed.',
  'EmptyDocument.children': 'Your panel, given what one can start with.',
  EmptyDocumentActions: 'Ways to start a document.',
};

export const zh: Record<string, string> = {
  useSaveState:
    '边写边保存，并告诉你保存到哪一步了。放在 `Editor` 里面，或者用 `editor` 传实例。',
  SaveState: '保存到哪一步了。',
  'SaveState.status': '现在是哪一步。',
  'SaveState.savedAt': '上次存好的时间（毫秒）。还没存过时没有。',
  'SaveState.save': '马上保存，失败后也用它重试。',
  'SaveState.touch': '正文旁边的东西改了，比如标题：停一会儿后一起保存。',
  SaveStateOptions: '什么时候保存，保存哪个编辑器。',
  'SaveStateOptions.delay': '停下多少毫秒后保存。',
  SaveDocument: '把文档存起来。抛出错误就算失败，可以重试。',
  SaveStatus: '都存好了、还在打字、正在保存，或者上次没存上。',
  EmptyDocument:
    '文档为空时给人一个开头。打第一个字就消失，全部删掉后再出现。放在 `Editor` 里面。',
  'EmptyDocument.children': '你画的面板，参数是可以用的开头方式。',
  EmptyDocumentActions: '开始一篇文档的几种方式。',
  'EmptyDocumentActions.start': '把第一行变成这种块，光标放进去。',
  'EmptyDocumentActions.fill':
    '写入一段 Markdown，光标放在最后。撤销一步就能还原。',
  'EmptyDocumentActions.open':
    '打开一个 Markdown 或文本文件。是别的文件时返回 `false`。',
};

export const defaults: Record<string, string> = {
  'EmptyDocument.className': '',
};
