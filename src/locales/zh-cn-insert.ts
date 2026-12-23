import type { EditorLanguage } from '../editor-messages.tsx';

/** Uploads and list numbering. */
export const zhInsertMessages = {
  footnote: {
    label: '脚注',
    text: '脚注内容',
    notes: '脚注',
    look: '脚注排法',
    end: '文末一列',
    side: '放在旁边',
    empty: '填写脚注内容',
    back: '回到脚注 {number}',
    ref: '脚注 {number}',
    remove: '删除脚注',
  },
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
    parentheses: '带括号的数字',
    chinese: '中文数字',
    levels: '每层换一种',
  },
} satisfies Partial<EditorLanguage>;
