import { resolve } from 'node:path';
import { applyChanges, planChanges, undoChanges } from './changes.ts';
import { packageFolder, ownVersion as version } from './commands.ts';
import { type Diagnosis, diagnoseFolder } from './diagnose.ts';
import { type Language, labels } from './messages.ts';
import { findInstalled, nearestPackage, shortPath } from './project.ts';
import {
  changeLines,
  guideLink,
  hasErrors,
  jsonReport,
  problemLines,
  projectLine,
} from './report.ts';

/** Older installed versions lack the command, so then npx has to fetch it. */
function runnerFor(folder: string) {
  const own = findInstalled(folder, 'heroui-editor')?.directory;
  return own === packageFolder
    ? 'npx heroui-editor doctor'
    : 'npx heroui-editor@latest doctor';
}
type Options = {
  folder: string;
  fix: boolean;
  undo: boolean;
  json: boolean;
  help: boolean;
  language: Language;
  unknown?: string;
};

export function systemLanguage(env: Record<string, string | undefined>) {
  const named = env.LC_ALL || env.LC_MESSAGES || env.LANG;
  const locale = named || Intl.DateTimeFormat().resolvedOptions().locale;
  return /^zh/i.test(locale) ? 'zh' : 'en';
}

export function readOptions(
  words: readonly string[],
  env: Record<string, string | undefined>
): Options {
  const options: Options = {
    folder: '.',
    fix: false,
    undo: false,
    json: false,
    help: words.length === 0,
    language: systemLanguage(env),
  };
  const rest = [...words];
  if (rest[0] === 'doctor') rest.shift();
  else if (rest[0] && !rest[0].startsWith('-'))
    return { ...options, unknown: rest[0] };
  while (rest.length) {
    const word = rest.shift() ?? '';
    const [name, joined] = word.split('=');
    if (name === '--lang') {
      const value = joined ?? rest.shift() ?? '';
      if (!/^(en|zh)/i.test(value))
        options.unknown ??= `--lang ${value}`.trim();
      options.language = /^zh/i.test(value) ? 'zh' : 'en';
    } else if (word === '--fix') options.fix = true;
    else if (word === '--undo') options.undo = true;
    else if (word === '--json') options.json = true;
    else if (word === '--help' || word === '-h') options.help = true;
    else if (word.startsWith('-')) options.unknown ??= word;
    else options.folder = word;
  }
  return options;
}

type Result = { code: 0 | 1 | 2; output: string };

function undo(folder: string, { json, language }: Options): Result {
  const words = labels[language];
  const { restored, changedSince } = undoChanges(folder);
  const short = (file: string) => shortPath(process.cwd(), file);
  const code = changedSince ? 2 : 0;
  if (json)
    return {
      code,
      output: jsonText({
        ok: !changedSince,
        restored: restored.map(short),
        ...(changedSince && { error: words.changedSince(short(changedSince)) }),
      }),
    };
  const done = restored.length ? words.undone(restored.length) : words.noUndo;
  return {
    code,
    output: changedSince ? words.changedSince(short(changedSince)) : done,
  };
}

function jsonText(report: object) {
  return JSON.stringify({ schemaVersion: 1, version, ...report }, null, 2);
}

function textReport(
  folder: string,
  diagnoses: readonly Diagnosis[],
  language: Language,
  number = 0
) {
  let count = number;
  return diagnoses.flatMap((diagnosis) => [
    projectLine(folder, diagnosis, language),
    '',
    ...diagnosis.problems.flatMap((problem) =>
      problemLines(folder, problem, ++count, language)
    ),
  ]);
}

function check(folder: string, options: Options): Result {
  const { language } = options;
  const words = labels[language];
  const base = process.cwd();
  const before = diagnoseFolder(folder);
  const record = nearestPackage(folder);
  if (!before || !record) {
    const error = words.noPackage;
    return {
      code: 2,
      output: options.json ? jsonText({ ok: false, error }) : error,
    };
  }
  const planned = planChanges(before.flatMap(({ problems }) => problems));
  const changes = options.fix ? planned : [];
  applyChanges(record, changes);
  const after = changes.length ? (diagnoseFolder(folder) ?? before) : before;
  const count = after.reduce((sum, { problems }) => sum + problems.length, 0);
  const code = hasErrors(after) ? 1 : 0;
  if (options.json) {
    const report = jsonReport(base, after, changes, language);
    return { code, output: jsonText(report) };
  }
  const place = options.folder === '.' ? '' : ` ${options.folder}`;
  const runner = runnerFor(folder);
  const lines = changes.length
    ? [
        words.changes,
        ...changeLines(base, changes),
        words.changed(changes.length),
        words.undo(`${runner}${place} --undo`),
        '',
      ]
    : [];
  if (changes.length && count) lines.push(words.left, '');
  lines.push(...textReport(base, after, language));
  if (!count) lines.push(words.ok);
  else {
    lines.push(words.problems(count));
    if (options.fix && !changes.length) lines.push(words.nothing);
    if (!options.fix && planned.length)
      lines.push(words.fixable(`${runner}${place} --fix`));
    lines.push(words.guide(guideLink(language)));
  }
  return { code, output: lines.join('\n') };
}

export function run(
  words: readonly string[],
  env: Record<string, string | undefined>
): Result {
  if (words.includes('--version')) return { code: 0, output: version };
  const options = readOptions(words, env);
  const { usage, unknown } = labels[options.language];
  if (options.unknown)
    return { code: 2, output: `${unknown(options.unknown)}\n\n${usage}` };
  if (options.help) return { code: 0, output: usage };
  const folder = resolve(options.folder);
  return options.undo
    ? undo(nearestPackage(folder) ?? folder, options)
    : check(folder, options);
}
