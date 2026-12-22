import { expect, test } from 'bun:test';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { skillInstaller } from '../site/lib/skill-installer.ts';

const skill = await readFile(
  new URL('../skills/heroui-editor/SKILL.md', import.meta.url),
  'utf8'
);

test('one installer command writes the exact existing skill to all three project directories', async () => {
  const project = await mkdtemp(join(tmpdir(), 'heroui-skill-'));
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      expect(new URL(request.url).pathname).toBe(
        '/skills/heroui-editor/SKILL.md'
      );
      return new Response(skill);
    },
  });
  try {
    const installer = join(project, 'install');
    await writeFile(installer, skillInstaller(server.url.origin));
    const child = Bun.spawn(['sh', installer], {
      cwd: project,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const [exit, stderr] = await Promise.all([
      child.exited,
      new Response(child.stderr).text(),
    ]);
    expect(stderr).toBe('');
    expect(exit).toBe(0);
    for (const directory of ['.agents', '.claude', '.cursor'])
      expect(
        await readFile(
          join(project, directory, 'skills/heroui-editor/SKILL.md'),
          'utf8'
        )
      ).toBe(skill);
  } finally {
    await server.stop(true);
    await rm(project, { recursive: true, force: true });
  }
});

test('a failed download leaves existing skills untouched', async () => {
  const project = await mkdtemp(join(tmpdir(), 'heroui-skill-failure-'));
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch: () => new Response('Unavailable', { status: 503 }),
  });
  try {
    const installer = join(project, 'install');
    const existing = join(project, '.agents/skills/heroui-editor');
    await mkdir(existing, { recursive: true });
    await writeFile(join(existing, 'SKILL.md'), 'existing skill');
    await writeFile(installer, skillInstaller(server.url.origin));
    const child = Bun.spawn(['sh', installer], {
      cwd: project,
      stdout: 'ignore',
      stderr: 'ignore',
    });
    expect(await child.exited).not.toBe(0);
    expect(await readFile(join(existing, 'SKILL.md'), 'utf8')).toBe(
      'existing skill'
    );
    expect(
      await readFile(
        join(project, '.cursor/skills/heroui-editor/SKILL.md')
      ).catch(() => undefined)
    ).toBeUndefined();
  } finally {
    await server.stop(true);
    await rm(project, { recursive: true, force: true });
  }
});
