import type { EditorLanguage } from '../editor-messages.tsx';
import { zhEmojiNames } from './zh-cn-emoji.ts';

/** The menus and panels a project adds itself. */
export const zhPanelMessages = {
  toolbar: { more: '更多工具' },
  moreFormats: {
    label: '更多格式',
    clear: '清除格式',
  },
  mentions: { label: '提及' },
  emoji: {
    label: '表情',
    recent: '最近使用',
    results: '搜索结果',
    people: '表情和手势',
    nature: '自然',
    food: '食物',
    activity: '活动',
    objects: '物品',
    symbols: '符号',
  },
  emojiNames: zhEmojiNames,
  status: {
    label: '文档状态',
    saved: '已保存',
    waiting: '尚未保存',
    saving: '正在保存…',
    failed: '没有保存成功',
    retry: '重试',
    words: '{count} 字',
    characters: '{count} 个字符',
    minutes: '约读 {count} 分钟',
    goal: '字数目标',
    reached: '已达到目标',
    lowerGoal: '降低目标',
    raiseGoal: '提高目标',
  },
  upload: {
    label: '上传',
    progress: '已上传 {count} / {total}',
    someFailed: '{total} 个中有 {count} 个失败',
    failed: '上传失败',
    done: '已上传',
    retry: '重试',
    cancel: '取消',
  },
  empty: {
    label: '开始写文档',
    openFile: '拖入 Markdown 或文本文件',
    wrongFile: '请选择 2 MB 以内的 Markdown 或文本文件。',
  },
} satisfies Partial<EditorLanguage>;
