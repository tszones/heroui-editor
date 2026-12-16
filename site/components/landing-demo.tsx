import { Editor } from 'heroui-editor';
import { ArrowUpRight, FileText } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'wouter';
import { readLocalImage } from '../examples/images.tsx';
import { codeDiagramDocument, seedDocument } from '../seed.ts';

const presets = [
  {
    id: 'checklist',
    label: 'Release checklist',
    seed: seedDocument,
    hint: 'Edit a table cell, toggle a checkbox, or type @Mina and /date.',
  },
  {
    id: 'code',
    label: 'Code & diagram',
    seed: codeDiagramDocument,
    hint: 'Edit the highlighted code, change the Mermaid fence, or type / for more blocks.',
  },
] as const;

type PresetId = (typeof presets)[number]['id'];

export function LandingDemo() {
  const [presetId, setPresetId] = useState<PresetId>('checklist');
  const preset = presets.find((item) => item.id === presetId) ?? presets[0];

  return (
    <div className="min-w-0 rounded-2xl border border-separator bg-surface-secondary/60 p-3 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3 px-1 text-xs text-muted">
        <span className="flex items-center gap-2">
          <FileText aria-hidden="true" className="size-3.5" /> A place for your
          ideas
        </span>
        <span>Live editor</span>
      </div>
      <fieldset className="mb-3 flex flex-wrap items-center gap-1.5 px-1">
        <legend className="sr-only">Demo preset</legend>
        {presets.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={presetId === item.id}
            onClick={() => setPresetId(item.id)}
            className="rounded-lg border border-separator px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:text-foreground aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-foreground"
          >
            {item.label}
          </button>
        ))}
      </fieldset>
      <Editor
        key={preset.id}
        seed={preset.seed}
        uploadImage={readLocalImage}
        blockHandle
        contextMenu
        textPatterns
        embeds
        mentions={[
          { id: 'mina', name: 'Mina' },
          { id: 'leo', name: 'Leo' },
        ]}
        statusBar
        className="h-[390px] sm:h-[420px]"
        placeholder="Write something. Type / to insert a block."
      />
      <div className="mt-4 flex flex-col gap-3 px-1">
        <p className="text-xs leading-5 text-muted">{preset.hint}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium">
          <Link
            href="/docs/content-state"
            className="inline-flex items-center gap-1 text-accent hover:underline hover:underline-offset-4"
          >
            Open full playground
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
          <Link
            href="/examples"
            className="inline-flex items-center gap-1 text-accent hover:underline hover:underline-offset-4"
          >
            Browse examples
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
