import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { scenes } from './scenes/index.mjs';

const systems = { win32: 'Windows', linux: 'Linux', darwin: 'macOS' };

function cell(results) {
  if (!results.length) return '';
  const failed = [
    ...new Set(results.filter((r) => r.status === 'fail').map((r) => r.test)),
  ];
  const skipped = [
    ...new Set(
      results.filter((r) => r.status === 'untestable').map((r) => r.test)
    ),
  ];
  if (failed.length) return `失败：${failed.join('、')}`;
  if (skipped.length === new Set(results.map((r) => r.test)).size)
    return `测不了：${results[0].reason}`;
  return skipped.length ? `通过（测不了：${skipped.join('、')}）` : '通过';
}

/** One table of browsers by scenes, then a line for everything that failed. */
export function writeReport(file, reports) {
  const columns = reports.flatMap(({ platform, runs }) =>
    runs.map((run) => ({ ...run, system: systems[platform] ?? platform }))
  );
  const lines = [
    `| 场景 | ${columns.map((c) => `${c.system} ${c.title} ${c.version}`).join(' | ')} |`,
    `| --- |${columns.map(() => ' --- |').join('')}`,
  ];
  for (const scene of scenes) {
    const cells = columns.map((c) =>
      cell(c.results.filter((r) => r.scene === scene.id))
    );
    if (cells.some(Boolean))
      lines.push(`| ${scene.title} | ${cells.join(' | ')} |`);
  }
  lines.push('');
  for (const column of columns)
    for (const r of column.results)
      if (r.status === 'fail')
        lines.push(
          `- ${column.system} ${column.title}，${r.title}（\`${r.scene}/${r.test}\`）：${r.reason}`
        );
  for (const column of columns)
    for (const { title, notes } of column.results)
      for (const note of notes ?? [])
        lines.push(`- ${column.system} ${column.title}，${title}：${note}`);
  writeFileSync(file, `${lines.join('\n')}\n`);
}

// node report.mjs report.md windows/results.json linux/results.json
const [, script, file, ...inputs] = process.argv;
if (script === fileURLToPath(import.meta.url))
  writeReport(
    file,
    inputs.map((input) => JSON.parse(readFileSync(input, 'utf8')))
  );
