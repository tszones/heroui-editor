import { Button, Tabs } from '@heroui/react';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { formatMessage, useMessages } from '../../i18n/provider.tsx';
import type { CleanOptions } from '../../lib/clean-document.ts';
import type { CleanResult } from '../../lib/clean-markdown.ts';
import { resultFile, saveFile } from '../../lib/document-files.ts';
import { countVisit } from '../../lib/visits.ts';
import { CopyButton } from '../copy-button.tsx';
import { TabListContainer } from '../tab-list-container.tsx';
import { OptionMenu } from './option-menu.tsx';

export type OutputFormat = 'markdown' | 'html';

const names: Record<OutputFormat, string> = {
  markdown: 'Markdown',
  html: 'HTML',
};
const starts = ['same', '1', '2', '3'] as const;

function Options({
  format,
  options,
  onChange,
}: {
  format: OutputFormat;
  options: CleanOptions;
  onChange: (options: CleanOptions) => void;
}) {
  const copy = useMessages().markdownTool;
  const tables =
    format === 'html' && options.tables === 'markdown'
      ? 'html'
      : options.tables;
  return (
    <div className="markdown-tool-options">
      <OptionMenu
        label={copy.headings}
        value={String(options.headings) as (typeof starts)[number]}
        options={starts.map((id) => ({
          id,
          label: id === 'same' ? copy.asPasted : `H${id}`,
        }))}
        onChange={(id) =>
          onChange({
            ...options,
            headings: id === 'same' ? id : (Number(id) as 1 | 2 | 3),
          })
        }
      />
      <OptionMenu
        label={copy.tables}
        value={tables}
        options={[
          ...(format === 'markdown'
            ? [{ id: 'markdown' as const, label: 'Markdown' }]
            : []),
          { id: 'html' as const, label: 'HTML' },
          { id: 'none' as const, label: copy.leaveOut },
        ]}
        onChange={(id) => onChange({ ...options, tables: id })}
      />
      <OptionMenu
        label={copy.pictures}
        value={options.images}
        options={[
          { id: 'keep', label: copy.keep },
          { id: 'none', label: copy.leaveOut },
        ]}
        onChange={(id) => onChange({ ...options, images: id })}
      />
    </div>
  );
}

function DownloadButton({
  result,
  format,
}: {
  result: CleanResult;
  format: OutputFormat;
}) {
  const copy = useMessages().markdownTool;
  const [failed, setFailed] = useState(false);
  const download = async () => {
    try {
      saveFile(await resultFile(result, format === 'html' ? 'html' : 'md'));
      countVisit('use-tool');
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };
  return (
    <Button
      size="sm"
      variant="ghost"
      className="text-muted"
      isDisabled={!result.text}
      onPress={download}
    >
      <Download aria-hidden="true" className="size-3.5" />
      <span
        aria-live="polite"
        className={failed ? undefined : 'max-[479px]:sr-only'}
      >
        {failed ? copy.downloadFailed : copy.download}
      </span>
    </Button>
  );
}

export function ResultPanel({
  result,
  format,
  options,
  onFormat,
  onOptions,
  onExample,
}: {
  result: CleanResult;
  format: OutputFormat;
  options: CleanOptions;
  onFormat: (format: OutputFormat) => void;
  onOptions: (options: CleanOptions) => void;
  onExample: () => void;
}) {
  const copy = useMessages().markdownTool;
  const { text, pictures } = result;
  return (
    <section className="markdown-tool-pane" aria-label={copy.result}>
      <div className="markdown-tool-head">
        <Tabs
          selectedKey={format}
          onSelectionChange={(key) => onFormat(key as OutputFormat)}
        >
          <TabListContainer>
            <Tabs.List aria-label={copy.format}>
              {(['markdown', 'html'] as const).map((id) => (
                <Tabs.Tab key={id} id={id}>
                  {names[id]}
                  <Tabs.Indicator />
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </TabListContainer>
        </Tabs>
        <div className="markdown-tool-actions">
          <DownloadButton result={result} format={format} />
          <CopyButton
            value={text}
            isPrimary
            isDisabled={!text}
            action="use-tool"
          />
        </div>
      </div>
      <div className="markdown-tool-output">
        <textarea
          readOnly
          spellCheck={false}
          aria-label={names[format]}
          value={text}
        />
        {text ? null : (
          <Button variant="secondary" size="sm" onPress={onExample}>
            {copy.example}
          </Button>
        )}
      </div>
      <Options format={format} options={options} onChange={onOptions} />
      {pictures.length ? (
        <p className="markdown-tool-note">
          {formatMessage(copy.pictureFiles, { count: pictures.length })}
        </p>
      ) : null}
    </section>
  );
}
