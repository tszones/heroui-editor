import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
function versions(names: string[]) {
  return Object.fromEntries(
    names.map((name) => [name, require(name + '/package.json').version])
  );
}

/** An empty React, Vite and Tailwind project that installs the packed core. */
export function createHost(host: string) {
  mkdirSync(host);
  const write = (file: string, content: string | object) =>
    writeFileSync(
      join(host, file),
      typeof content === 'string' ? content : JSON.stringify(content)
    );
  write('package.json', {
    name: 'editor-install-check',
    private: true,
    type: 'module',
    dependencies: {
      ...versions(['react', 'react-dom', '@heroui/react', '@heroui/styles']),
      'heroui-editor': 'file:../editor.tgz',
    },
    devDependencies: versions([
      'vite',
      '@vitejs/plugin-react',
      'tailwindcss',
      '@tailwindcss/vite',
      'typescript',
      '@types/react',
      '@types/react-dom',
    ]),
  });
  write('tsconfig.json', typeConfig);
  write('components.json', componentConfig);
  writeApp(write);
}

const typeConfig = {
  compilerOptions: {
    target: 'ES2022',
    module: 'ESNext',
    moduleResolution: 'bundler',
    jsx: 'react-jsx',
    lib: ['ES2022', 'DOM', 'DOM.Iterable', 'ES2023.Intl', 'ESNext.Disposable'],
    strict: true,
    noEmit: true,
    noUnusedLocals: true,
    verbatimModuleSyntax: true,
    paths: { '@/*': ['./src/*'] },
  },
  include: ['src', 'main.tsx'],
};

const componentConfig = {
  style: 'new-york',
  rsc: false,
  tsx: true,
  tailwind: {
    config: '',
    css: 'index.css',
    baseColor: 'neutral',
    cssVariables: true,
  },
  aliases: {
    components: '@/widgets',
    ui: '@/widgets/ui',
    lib: '@/lib',
    utils: '@/lib/utils',
    hooks: '@/hooks',
  },
};

function writeApp(write: (file: string, content: string) => void) {
  write(
    'index.html',
    '<div id="root"></div><script type="module" src="/main.tsx"></script>'
  );
  write(
    'vite.config.ts',
    `import react from '@vitejs/plugin-react';
    import tailwind from '@tailwindcss/vite';
    export default { plugins: [react(), tailwind()] };`
  );
  write(
    'index.css',
    `@import "tailwindcss";
    @import "@heroui/styles";
    @import "heroui-editor/styles.css";`
  );
  write(
    'main.tsx',
    `import { createRoot } from 'react-dom/client';
    import { Editor } from 'heroui-editor';
    import { DocumentReader } from 'heroui-editor/reader';
    import { ImageLightbox } from 'heroui-editor/reader/lightbox';
    import { OwnBlocks } from './src/own-blocks';
    import { Styles } from './src/styles';
    import { BasicEditor } from './src/widgets/editor/basic-editor';
    import './index.css';
    function App() {
      return (
        <>
          <BasicEditor aria-label="Note" />
          <Editor
            aria-label="Document"
            className="h-56"
            variants={{
              table: 'striped',
              selectionToolbar: 'pill',
              heading: 'editorial',
              slashMenu: 'compact',
            }}
            onChange={() => {}}
          />
          <DocumentReader document={null} lightbox={ImageLightbox} />
          <OwnBlocks />
          <Styles />
        </>
      );
    }
    createRoot(document.getElementById('root')!).render(<App />);`
  );
}
