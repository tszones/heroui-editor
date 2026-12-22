export const en: Record<string, string> = {
  EditorFile: 'A file in the document.',
  'EditorFile.src': 'Address of the file.',
  EditorVideo: 'A video in the document.',
  'EditorVideo.src': 'Address of the video.',
  'EditorVideo.name': 'Name for screen readers and for the download.',
  'EditorVideo.height': 'Natural height in pixels.',
  'FileNode.getFile': 'Address, name and size.',
  'VideoNode.getVideo': 'Address, name and size.',
  'VideoNode.setLayout': 'Changes the size.',
  SerializedFileNode: 'A file in the saved document.',
  SerializedVideoNode: 'A video in the saved document.',
};

export const zh: Record<string, string> = {
  FileUploader:
    '保存文件，返回要写进文档的网址。知道进度就报告 0 到 1。失败时抛出错误：`UploadError` 的文字会给作者看，其他错误的内容不会显示。',
  UploadError: '上传出错时抛出它，里面的文字写给上传文件的人看。',
  getPendingUploads:
    '文档里还有几个文件没传完。提交表单或关页面前先问一下，因为这时保存的文档里还没有它们的网址。',
  $createFileNode: '新建一个附件。还没有网址时，`upload` 是正在上传的 id。',
  EditorFile: '文档里的一个附件。',
  'EditorFile.src': '文件地址。',
  'EditorFile.name': '卡片上显示的名字，下载时也用它。',
  'EditorFile.size': '多少字节。',
  FileNode: '可以下载的附件：名字、大小和链接。',
  'FileNode.getFile': '地址、名字和大小。',
  SerializedFileNode: '保存下来的附件。',
  $createVideoNode: '新建一个视频。还没有网址时，`upload` 是正在上传的 id。',
  EditorVideo: '文档里的一个视频。',
  'EditorVideo.src': '视频地址。',
  'EditorVideo.name': '读屏软件念的名字，下载时也用它。',
  'EditorVideo.width': '视频原本的宽度（像素），加载时先留好位置。',
  'EditorVideo.height': '视频原本的高度（像素）。',
  'EditorVideo.displayWidth': '在文档里占正文宽度的百分之几。',
  VideoNode: '视频，用浏览器自己的播放按钮。',
  'VideoNode.getVideo': '地址、名字和尺寸。',
  'VideoNode.setLayout': '改大小。',
  SerializedVideoNode: '保存下来的视频。',
  'Editor.uploadFile':
    '菜单里多出「视频」和「文件」，也能拖进来或粘贴。上传函数还会收到报告进度用的函数。',
};

export const defaults: Record<string, string> = {
  'Editor.uploadFile': '',
  'EditorFile.size': '',
  'EditorVideo.width': '',
  'EditorVideo.height': '',
  'EditorVideo.displayWidth': '',
};
