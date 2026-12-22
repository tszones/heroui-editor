import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Problem } from './problem.ts';
import { readText } from './project.ts';

export type Change = { file: string; before: string; after: string };
export type ChangedLine = { sign: '+' | '-'; line: number; text: string };

/** What the certain corrections would do, without writing anything. */
export function planChanges(problems: readonly Problem[]): Change[] {
  const files = new Map<string, Change>();
  for (const { file, repair } of problems) {
    if (!repair) continue;
    const before = files.get(file)?.before ?? readText(file);
    const after = repair(files.get(file)?.after ?? before);
    files.set(file, { file, before, after });
  }
  return [...files.values()].filter(({ before, after }) => before !== after);
}

/** Removed lines with their old number, added lines with their new one. */
export function changedLines({ before, after }: Change): ChangedLine[] {
  const old = before.split('\n');
  const now = after.split('\n');
  let start = 0;
  while (start < old.length && old[start] === now[start]) start++;
  let end = 0;
  while (
    end < Math.min(old.length, now.length) - start &&
    old.at(-1 - end) === now.at(-1 - end)
  )
    end++;
  return compareLines(
    old.slice(start, old.length - end),
    now.slice(start, now.length - end),
    start
  );
}

function compareLines(
  old: readonly string[],
  now: readonly string[],
  offset: number
) {
  // Length of the longest part both share, from each pair of lines to the end.
  const shared = Array.from({ length: old.length + 1 }, () =>
    new Array<number>(now.length + 1).fill(0)
  );
  const at = (row: number, column: number) => shared[row]?.[column] ?? 0;
  for (let row = old.length - 1; row >= 0; row--)
    for (let column = now.length - 1; column >= 0; column--) {
      const cells = shared[row];
      if (cells)
        cells[column] =
          old[row] === now[column]
            ? at(row + 1, column + 1) + 1
            : Math.max(at(row + 1, column), at(row, column + 1));
    }
  const lines: ChangedLine[] = [];
  let row = 0;
  let column = 0;
  while (row < old.length || column < now.length) {
    const left = old[row];
    const right = now[column];
    if (left !== undefined && left === right) {
      row++;
      column++;
    } else if (
      left !== undefined &&
      (right === undefined || at(row + 1, column) >= at(row, column + 1))
    )
      lines.push({ sign: '-', line: offset + ++row, text: left });
    else lines.push({ sign: '+', line: offset + ++column, text: right ?? '' });
  }
  return lines;
}

function recordFile(directory: string) {
  return join(
    directory,
    'node_modules/.cache/heroui-editor-doctor/changes.json'
  );
}

function readRecord(directory: string): Change[][] {
  try {
    const record = JSON.parse(readText(recordFile(directory)));
    return Array.isArray(record) ? record : [];
  } catch {
    return [];
  }
}

function writeRecord(directory: string, record: readonly Change[][]) {
  const file = recordFile(directory);
  if (!record.length) return rmSync(file, { force: true });
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(record));
}

/** The originals are saved first, so a failed write can be taken back too. */
export function applyChanges(directory: string, changes: readonly Change[]) {
  if (!changes.length) return;
  writeRecord(directory, [...readRecord(directory), [...changes]]);
  for (const { file, after } of changes) writeFileSync(file, after);
}

export type Undone = { restored: string[]; changedSince?: string };

export function undoChanges(directory: string): Undone {
  const record = readRecord(directory);
  const last = record.pop() ?? [];
  const edited = last.find(({ file, before, after }) => {
    const now = readText(file);
    return now !== after && now !== before;
  });
  if (edited) return { restored: [], changedSince: edited.file };
  for (const { file, before } of last) writeFileSync(file, before);
  writeRecord(directory, record);
  return { restored: last.map(({ file }) => file) };
}
