import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// Build scripts run under Bun. Keep argument arrays separate from the shell.
const execute = promisify(execFile);

const limits = { timeout: 180_000, maxBuffer: 4 * 1024 * 1024 };

export async function runBun(cwd: string, ...args: string[]) {
  const { stdout, stderr } = await execute(process.execPath, args, {
    ...limits,
    cwd,
  });
  return stdout + stderr;
}

/** What `git` or `gh` prints. A failure throws with its message. */
export async function runTool(tool: 'git' | 'gh', ...args: string[]) {
  return (await execute(tool, args, limits)).stdout;
}
