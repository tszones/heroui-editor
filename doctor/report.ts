import { type Change, type ChangedLine, changedLines } from './changes.ts';
import { type Diagnosis, editorVersion } from './diagnose.ts';
import { fill, type Language, labels, problemTexts } from './messages.ts';
import type { Problem } from './problem.ts';
import { findInstalled, listed, shortPath } from './project.ts';

const frameworks = {
  next: 'Next.js',
  'react-router': 'React Router',
  'tanstack-start': 'TanStack Start',
  astro: 'Astro',
  vite: 'Vite',
  unknown: '',
} as const;

/** The part of the install guide that a problem belongs to. */
const guide = 'https://heroui-editor.tszones.com';

export function guideLink(language: Language) {
  const prefix = language === 'zh' ? '/zh-CN' : '';
  return `${guide}${prefix}/docs/installation#fix-setup`;
}

/** Warnings alone do not make a check fail. */
export function hasErrors(diagnoses: readonly Diagnosis[]) {
  return diagnoses.some(({ problems }) =>
    problems.some(({ severity }) => severity === 'error')
  );
}

function describe(problem: Problem, language: Language) {
  const text = problemTexts[language][problem.id];
  return {
    title: fill(text.title, problem.values),
    message: fill(text.why, problem.values),
    fix: fill(text.fix, problem.values),
  };
}

function place(folder: string, { file, line }: Problem) {
  return shortPath(folder, file) + (line ? `:${line}` : '');
}

/** The documented shape. Fields may be added; none is renamed or removed. */
export function jsonReport(
  folder: string,
  diagnoses: readonly Diagnosis[],
  changes: readonly Change[],
  language: Language
) {
  return {
    ok: !hasErrors(diagnoses),
    projects: diagnoses.map(({ project, problems }) => ({
      path: shortPath(folder, project.directory),
      framework: project.framework,
      packageManager: project.manager,
      versions: Object.fromEntries(
        [
          'heroui-editor',
          'react',
          '@heroui/react',
          '@heroui/styles',
          'tailwindcss',
        ].map((name) => [
          name,
          findInstalled(project.directory, name)?.version ??
            listed(project.manifest, name) ??
            null,
        ])
      ),
      problems: problems.map((problem) => ({
        id: problem.id,
        severity: problem.severity,
        ...describe(problem, language),
        file: shortPath(folder, problem.file),
        line: problem.line ?? null,
        fixable: Boolean(problem.repair),
      })),
    })),
    changed: changes.map((change) => ({
      file: shortPath(folder, change.file),
      lines: changedLines(change),
    })),
    docs: guideLink(language),
  };
}

const indent = (text: string, by: string) => text.replaceAll('\n', `\n${by}`);

export function problemLines(
  folder: string,
  problem: Problem,
  number: number,
  language: Language
) {
  const { title, message, fix } = describe(problem, language);
  const note =
    problem.severity === 'warning' ? ` (${labels[language].warning})` : '';
  return [
    `${number}. ${title}${note}`,
    `   ${place(folder, problem)}`,
    `   ${indent(message, '   ')}`,
    `   → ${indent(fix, '     ')}`,
    '',
  ];
}

/** A long run of removed lines says enough with its start and its end. */
function shortened(lines: readonly ChangedLine[]) {
  const texts = lines.map(
    ({ sign, line, text }) => `  ${sign} ${String(line).padStart(4)}  ${text}`
  );
  const added = lines.findIndex(({ sign }) => sign === '+');
  const removed = added < 0 ? lines.length : added;
  if (removed < 30) return texts;
  return [...texts.slice(0, 6), '        …', ...texts.slice(removed - 3)];
}

export function changeLines(folder: string, changes: readonly Change[]) {
  return changes.flatMap((change) => [
    `  ${shortPath(folder, change.file)}`,
    ...shortened(changedLines(change)),
    '',
  ]);
}

export function projectLine(
  folder: string,
  { project }: Diagnosis,
  language: Language
) {
  const version = editorVersion(project);
  const at = shortPath(folder, project.directory);
  return [
    frameworks[project.framework] || labels[language].unnamed,
    project.manager,
    version && `heroui-editor ${version}`,
    at !== '.' && at,
  ]
    .filter(Boolean)
    .join(' · ');
}
