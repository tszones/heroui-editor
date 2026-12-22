import { en } from './messages-en.ts';
import { zh } from './messages-zh.ts';
import type { ProblemTexts } from './problem.ts';

export type Language = 'en' | 'zh';

export const problemTexts: Record<Language, ProblemTexts> = { en, zh };

export const labels = {
  en: {
    ok: 'No problems found.',
    problems: (count: number) =>
      count === 1 ? '1 problem.' : `${count} problems.`,
    warning: 'Can wait',
    fixable: (command: string) => `Can be corrected for you: ${command}`,
    changes: 'Changes:',
    changed: (count: number) =>
      count === 1 ? 'Changed 1 file.' : `Changed ${count} files.`,
    undo: (command: string) => `To take this back: ${command}`,
    left: 'Left for you to do:',
    nothing: 'Nothing here can be corrected automatically.',
    undone: (count: number) =>
      count === 1 ? 'Restored 1 file.' : `Restored ${count} files.`,
    noUndo: 'There is nothing to take back.',
    changedSince: (file: string) =>
      `${file} has changed since then, so nothing was restored.`,
    noPackage: 'No package.json here. Run this in the folder of your app.',
    unknown: (word: string) => `Unknown option: ${word}`,
    guide: (link: string) => `Guide: ${link}`,
    unnamed: 'Project',
    usage: `Usage: npx heroui-editor@latest doctor [folder] [options]

Finds out why the editor does not install, show or look right.
It only reads files. Nothing is sent anywhere.

  --fix        correct what is certain, after listing it
  --undo       take back the last --fix
  --json       print the result for scripts and coding assistants
  --lang zh    use this language (en or zh)

Exit code: 0 no problems, 1 problems found, 2 could not check.`,
  },
  zh: {
    ok: '没有发现问题。',
    problems: (count: number) => `${count} 个问题。`,
    warning: '可以晚点处理',
    fixable: (command: string) => `可以自动改好：${command}`,
    changes: '改动：',
    changed: (count: number) => `改了 ${count} 个文件。`,
    undo: (command: string) => `想撤回：${command}`,
    left: '剩下的要你来改：',
    nothing: '这里没有可以自动改好的问题。',
    undone: (count: number) => `恢复了 ${count} 个文件。`,
    noUndo: '没有可以撤回的改动。',
    changedSince: (file: string) => `${file} 后来又改过，所以什么都没有恢复。`,
    noPackage: '这里没有 package.json。请在应用所在的文件夹里运行。',
    unknown: (word: string) => `不认识的参数：${word}`,
    guide: (link: string) => `说明：${link}`,
    unnamed: '项目',
    usage: `用法：npx heroui-editor@latest doctor [文件夹] [参数]

找出编辑器装不上、不显示或样子不对的原因。
只读文件，不会发送任何内容。

  --fix        先列出改动，再改好有把握的问题
  --undo       撤回上一次 --fix
  --json       输出给脚本和 AI 编程助手用的结果
  --lang en    指定语言（en 或 zh）

退出码：0 没有问题，1 有问题，2 无法检查。`,
  },
};

export function fill(text: string, values: Record<string, string> = {}) {
  return text.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}
