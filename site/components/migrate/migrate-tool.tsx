import { Button, Label, TextArea, TextField } from '@heroui/react';
import { Editor } from 'heroui-editor';
import type { MigrationResult } from 'heroui-editor/migrate';
import { Upload } from 'lucide-react';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import { CopyButton } from '../copy-button.tsx';
import { MigrationNotes } from './migration-notes.tsx';
import { type MigrationSource, migrationSources } from './sources.ts';
import '../../migrate-tool.css';

type Outcome = MigrationResult | { error: 'json' | 'format' };

function convert(from: MigrationSource, source: string): Outcome | null {
  if (!source.trim()) return null;
  try {
    return migrationSources[from].convert(source);
  } catch (error) {
    return { error: error instanceof SyntaxError ? 'json' : 'format' };
  }
}

function SourceField({
  label,
  value,
  onChange,
  isInvalid,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  isInvalid: boolean;
}) {
  const copy = useI18n().t.migrateTool;
  const file = useRef<HTMLInputElement>(null);
  return (
    <TextField
      value={value}
      onChange={onChange}
      isInvalid={isInvalid}
      className="migrate-source"
    >
      <div className="migrate-head">
        <Label>{label}</Label>
        <Button size="sm" variant="ghost" onPress={() => file.current?.click()}>
          <Upload aria-hidden="true" className="size-3.5" />
          {copy.openFile}
        </Button>
        <input
          ref={file}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label={copy.openFile}
          onChange={async (event) => {
            const picked = event.target.files?.[0];
            event.target.value = '';
            if (picked) onChange(await picked.text());
          }}
        />
      </div>
      <TextArea rows={9} spellCheck={false} />
    </TextField>
  );
}

/** Converts pasted JSON in this tab. The text never leaves the page. */
export function MigrateTool({ from }: { from: MigrationSource }) {
  const { locale, t } = useI18n();
  const copy = t.migrateTool;
  const [source, setSource] = useState(() =>
    JSON.stringify(migrationSources[from].sample(locale), null, 2)
  );
  const settled = useDeferredValue(source);
  const outcome = useMemo(() => convert(from, settled), [from, settled]);
  const result = outcome && 'state' in outcome ? outcome : null;
  const error = outcome && 'error' in outcome ? outcome.error : null;

  return (
    <div className="not-prose docs-example migrate-tool my-6">
      <SourceField
        label={copy.sources[from].label}
        value={source}
        onChange={setSource}
        isInvalid={error !== null}
      />
      {error ? (
        <p className="migrate-error" role="alert">
          {error === 'json' ? copy.invalidJson : copy.sources[from].invalid}
        </p>
      ) : null}
      {result ? (
        <>
          <section aria-label={copy.result}>
            <div className="migrate-head">
              <h2>{copy.result}</h2>
              <CopyButton
                label={copy.copyResult}
                value={() => JSON.stringify(result.state)}
              />
            </div>
            <Editor
              key={settled}
              readOnly
              aria-label={copy.result}
              defaultValue={result.state}
              className="migrate-preview"
            />
          </section>
          <section aria-label={copy.notes}>
            <div className="migrate-head">
              <h2>{copy.notes}</h2>
              {result.notes.length ? (
                <CopyButton
                  label={copy.copyNotes}
                  value={() => JSON.stringify(result.notes, null, 2)}
                />
              ) : null}
            </div>
            <MigrationNotes notes={result.notes} />
          </section>
        </>
      ) : null}
    </div>
  );
}
