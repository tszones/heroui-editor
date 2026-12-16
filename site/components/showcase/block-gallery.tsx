import { Editor } from 'heroui-editor';
import { blockDemos } from '../../block-seeds.ts';
import { Preview } from '../docs/preview.tsx';

export function BlockGallery() {
  return (
    <div className="not-prose my-6 grid min-w-0 gap-x-6 gap-y-7 sm:grid-cols-2">
      {blockDemos.map((block) => (
        <section key={block.id} className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-medium">{block.title}</h3>
            <code className="font-mono text-xs text-muted">
              {block.shortcut ?? 'Default'}
            </code>
          </div>
          <Preview className="p-2 sm:p-3" code={block.api}>
            <Editor
              toolbar={false}
              className="min-h-[130px]"
              seed={block.seed}
            />
          </Preview>
        </section>
      ))}
    </div>
  );
}
