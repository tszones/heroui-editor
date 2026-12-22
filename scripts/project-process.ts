import { type ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { type AddressInfo, createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

const windows = process.platform === 'win32';
const children = new Set<ChildProcess>();
export function start(cwd: string, command: string, env = {}) {
  const child = spawn(command, {
    cwd,
    shell: true,
    // A process group lets `stop` end the server a package manager started.
    detached: !windows,
    env: { ...process.env, CI: '1', NO_COLOR: '1', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  children.add(child);
  let output = '';
  for (const stream of [child.stdout, child.stderr])
    stream.on('data', (chunk) => {
      output += chunk;
    });
  return { child, output: () => output };
}
/** Resolves once the process has let go of its files. */
export async function stop(child: ChildProcess) {
  children.delete(child);
  if (!child.pid || child.exitCode !== null) return;
  const closed = once(child, 'close');
  if (windows)
    spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
    });
  else
    try {
      process.kill(-child.pid);
    } catch {
      // The process group already exited.
    }
  await Promise.race([closed, sleep(10_000, undefined, { ref: false })]);
}
export function run(cwd: string, command: string) {
  return new Promise<string>((done, fail) => {
    const { child, output } = start(cwd, command);
    const timer = setTimeout(() => stop(child), 600_000);
    child.on('close', (code) => {
      clearTimeout(timer);
      children.delete(child);
      if (code === 0) done(output());
      else fail(new Error(`${command}\n${output().slice(-3000)}`));
    });
  });
}

export function stopAll() {
  return Promise.all([...children].map(stop));
}

export async function freePort() {
  const probe = createServer().listen(0);
  await once(probe, 'listening');
  const { port } = probe.address() as AddressInfo;
  probe.close();
  await once(probe, 'close');
  return port;
}

/** Wait until the server answers, and fail with its output if it answers badly. */
export async function waitFor(url: string, output: () => string) {
  let last = 'no answer';
  for (let attempt = 0; attempt < 120; attempt++) {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) return;
    if (response) last = `HTTP ${response.status} ${await response.text()}`;
    await sleep(250);
  }
  throw new Error(`The server failed: ${last}\n${output()}`);
}
