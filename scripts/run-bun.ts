import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// Build scripts run under Bun. Keep argument arrays separate from the shell.
const execute = promisify(execFile);

export async function runBun(cwd: string, ...args: string[]) {
  const { stdout, stderr } = await execute(process.execPath, args, {
    cwd,
    timeout: 180_000,
    maxBuffer: 4 * 1024 * 1024,
  });
  return stdout + stderr;
}
