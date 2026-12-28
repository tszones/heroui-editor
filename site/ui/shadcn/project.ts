import type { ProjectFiles } from '../../lib/project-files.ts';
import button from './button.tsx?raw';
import app from './starter.tsx?raw';
import css from './starter.css?raw';
import main from '../../../examples/vite/src/main.tsx?raw';
import config from '../../../examples/vite/tsconfig.json?raw';

export const starterFiles: ProjectFiles = {
  'package.json': JSON.stringify({
    name:'notes',private:true,type:'module',scripts:{dev:'vite',build:'tsc && vite build',preview:'vite preview'},
    dependencies:{react:'19.1.0','react-dom':'19.1.0',lexical:'0.54.0','@lexical/react':'0.54.0','@lexical/code':'0.54.0','@lexical/rich-text':'0.54.0','@lexical/selection':'0.54.0','class-variance-authority':'0.7.1','@radix-ui/react-slot':'1.5.0','react-aria-components':'1.23.0','lucide-react':'0.561.0'},
    devDependencies:{'@types/node':'22.20.8',vite:'7.3.6',typescript:'5.9.3','@types/react':'19.2.18','@types/react-dom':'19.2.7','@vitejs/plugin-react':'5.2.0'},
  },null,2),
  '.gitignore': 'node_modules/\ndist/\n',
  'README.md': [
    '# Notes',
    '',
    'Use Bun 1.5 and Node.js 22.12 or later.',
    '',
    '```sh',
    'bun install',
    'bun run dev',
    '```',
    '',
    'Type / on a new line, select Code and press Enter. Edit src/button.tsx or src/index.css and run `bun run build` to check your changes.',
    '',
    'This standalone Lexical example includes the shadcn/ui toolbar and slash commands. Edits stay in memory until you reload the page.',
    '',
  ].join('\n'),
  'index.html':'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="color-scheme" content="light dark"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Notes</title><div id="root"></div><script type="module" src="/src/main.tsx"></script></html>',
  'vite.config.ts':"import react from '@vitejs/plugin-react';\nexport default { plugins:[react()] };\n",
  'tsconfig.json':config,'src/main.tsx':main,'src/app.tsx':app,'src/button.tsx':button,'src/index.css':css,
};
