import { describe, expect, test } from 'bun:test';
import { coreManifest } from '../scripts/pack-core.ts';

describe('Core package manifest', () => {
  test('local archives stay private while npm releases publish source and builds', () => {
    const local = coreManifest();
    const release = coreManifest(true);
    expect(local.private).toBe(true);
    expect('publishConfig' in local).toBe(false);
    expect('private' in release).toBe(false);
    expect(release.publishConfig).toEqual({ access: 'public' });
    expect(release.name).toBe('heroui-editor');
    expect(release.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(release.homepage).toBe('https://heroui-editor.tszones.com');
    expect(release.repository.url).toBe(
      'git+https://github.com/tszones/heroui-editor.git'
    );
    expect(release.files).toEqual(['dist', 'src', 'styles.css']);
    expect(release.exports).toEqual({
      '.': { types: './dist/index.d.ts', import: './dist/index.js' },
      './runtime': {
        types: './dist/runtime.d.ts',
        import: './dist/runtime.js',
      },
      './table': { types: './dist/table.d.ts', import: './dist/table.js' },
      './styles.css': './styles.css',
    });
    expect(JSON.stringify(release)).not.toMatch(
      /catalog:|workspace:|file:|link:/
    );
    expect(release.peerDependencies).toHaveProperty('@heroui/react');
    expect(release.peerDependencies).toHaveProperty('@heroui/styles');
    expect(release.peerDependencies).toHaveProperty('react');
    expect(release.dependencies).not.toHaveProperty('@heroui/react');
    expect(release.dependencies).not.toHaveProperty('@heroui/styles');
    expect(release.dependencies.lexical).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
