import { Button, ToggleButton } from '@heroui/react';
import { Editor, EditorLabelProvider } from 'heroui-editor';
import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'wouter';
import { readLocalImage } from '../examples/images.tsx';
import { useMessages } from '../i18n/provider.tsx';
import { codeDiagramDocument, seedDocument } from '../seed.ts';

const presetIds = ['checklist', 'code'] as const;
type PresetId = (typeof presetIds)[number];

function PresetPicker({
  value,
  onSelect,
}: {
  value: PresetId;
  onSelect: (id: PresetId) => void;
}) {
  const t = useMessages();
  return (
    <fieldset className="landing-demo-presets">
      <legend className="sr-only">{t.demo.legend}</legend>
      {presetIds.map((id) => (
        <ToggleButton
          key={id}
          isSelected={value === id}
          onPress={() => onSelect(id)}
          className="landing-demo-preset"
        >
          {t.demo.presets[id]}
        </ToggleButton>
      ))}
    </fieldset>
  );
}

export function LandingDemo() {
  const t = useMessages();
  const [presetId, setPresetId] = useState<PresetId>('checklist');
  const [revision, setRevision] = useState(0);
  const seed = presetId === 'checklist' ? seedDocument : codeDiagramDocument;

  return (
    <div className="landing-demo">
      <div className="landing-demo-header">
        <p className="landing-demo-title">{t.demo.title}</p>
        <Button
          size="sm"
          variant="ghost"
          className="landing-demo-reset"
          onPress={() => setRevision((value) => value + 1)}
        >
          {t.demo.reset}
        </Button>
      </div>
      <PresetPicker value={presetId} onSelect={setPresetId} />
      <EditorLabelProvider label={t.demo.editorLabel}>
        <Editor
          key={`${presetId}-${revision}`}
          seed={seed}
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
          className="landing-demo-editor"
          placeholder=""
        />
      </EditorLabelProvider>
      <div className="landing-demo-caption">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium">
          <Link
            href="/playground"
            className="inline-flex items-center gap-1 text-accent hover:underline hover:underline-offset-4"
          >
            {t.demo.playground}
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
          <Link
            href="/blocks/click-to-edit"
            className="inline-flex items-center gap-1 text-accent hover:underline hover:underline-offset-4"
          >
            {t.demo.templates}
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
