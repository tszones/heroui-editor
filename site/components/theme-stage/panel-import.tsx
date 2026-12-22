import { Button, Label, TextArea, TextField } from '@heroui/react';
import { Upload } from 'lucide-react';
import { useRef } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { useThemeImport } from './use-theme-import.ts';

export function ImportPanel() {
  const { themes: t } = useMessages();
  const file = useRef<HTMLInputElement>(null);
  const {
    importText,
    setImportText,
    importError,
    importNotice,
    applyImport,
    uploadFile,
  } = useThemeImport();
  return (
    <TextField
      className="panel-field"
      value={importText}
      onChange={setImportText}
    >
      <Label>{t.importLabel}</Label>
      <TextArea
        className="panel-code"
        rows={14}
        placeholder={t.importPlaceholder}
        spellCheck={false}
      />
      <div className="panel-actions">
        <Button variant="secondary" onPress={() => file.current?.click()}>
          <Upload aria-hidden="true" />
          {t.uploadLabel}
        </Button>
        <Button className="copy-css" onPress={() => applyImport(importText)}>
          {t.importAction}
        </Button>
        <input
          ref={file}
          type="file"
          accept=".css,text/css"
          hidden
          aria-label={t.uploadLabel}
          onChange={(event) => {
            void uploadFile(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </div>
      {importError ? (
        <p className="panel-error" role="alert">
          {importError}
        </p>
      ) : null}
      {importNotice ? <output>{importNotice}</output> : null}
    </TextField>
  );
}
