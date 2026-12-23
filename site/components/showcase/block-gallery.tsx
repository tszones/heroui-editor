import { Editor } from 'heroui-editor';
import { EditorLabelProvider } from '../../../src/editor-label.tsx';
import { blockDemos } from '../../block-seeds.ts';
import { useMessages } from '../../i18n/provider.tsx';
import { Preview } from '../docs/preview.tsx';

export function BlockGallery() {
  const t = useMessages();
  const titles = t.blockDemoLabels.titles;
  return (
    <div className="not-prose my-6 grid min-w-0 gap-x-6 gap-y-7 sm:grid-cols-2">
      {blockDemos.map((block) => {
        const title = titles[block.id as keyof typeof titles] ?? block.title;
        return (
          <section key={block.id} className="min-w-0">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-medium">{title}</h3>
              <code className="font-mono text-xs text-muted">
                {block.shortcut ?? t.blockDemoLabels.defaultShortcut}
              </code>
            </div>
            <Preview className="p-2 sm:p-3" code={block.api}>
              <EditorLabelProvider label={title}>
                <Editor
                  toolbar={false}
                  className="min-h-[130px]"
                  seed={() => block.seed(t.blockDemoLabels.samples)}
                />
              </EditorLabelProvider>
            </Preview>
          </section>
        );
      })}
    </div>
  );
}
