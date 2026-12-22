import type { EditorLanguage } from '../editor-messages.tsx';

/** Uploads and list numbering. */
export const zhInsertMessages = {
  files: {
    uploading: '正在上传 {name}',
    failed: '上传失败。',
    offline: '网络已断开，恢复后会自动重新上传。',
    invalid: '上传完成了，但没有拿到可用的地址。',
    unfinished: '这个文件没有传完，请重新添加。',
    cannotPlay: '这个浏览器无法播放该视频。',
    retry: '重试',
    cancel: '取消上传',
    remove: '移除',
    width: '视频宽度',
  },
  list: {
    numbering: '编号设置',
    style: '编号样式',
    start: '起始编号',
    continue: '接着上一个列表编号',
    numbers: '数字',
    lowerLetters: '小写字母',
    upperLetters: '大写字母',
    lowerRoman: '小写罗马数字',
    upperRoman: '大写罗马数字',
  },
} satisfies Partial<EditorLanguage>;
