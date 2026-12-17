import { Button } from '@heroui/react';
import { useId, useRef } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import { useThemeImport } from './use-theme-import.ts';

export function ImportPanel() {
  const { t } = useI18n();
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    importText,
    setImportText,
    importError,
    importNotice,
    applyImport,
    uploadFile,
  } = useThemeImport();
  return (
    <div className="themes-css-card">
      <label htmlFor={inputId} className="themes-css-label">
        {t.themes.importLabel}
      </label>
      <textarea
        id={inputId}
        className="themes-textarea themes-import-textarea"
        value={importText}
        placeholder={t.themes.importPlaceholder}
        spellCheck={false}
        aria-label={t.themes.importLabel}
        onChange={(event) => setImportText(event.target.value)}
      />
      <div className="themes-css-actions">
        <Button
          size="sm"
          variant="secondary"
          onPress={() => applyImport(importText)}
        >
          {t.themes.importAction}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onPress={() => fileInputRef.current?.click()}
        >
          {t.themes.uploadLabel}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".css,text/css"
          className="themes-file-input"
          aria-label={t.themes.uploadLabel}
          onChange={(event) => {
            const file = event.target.files?.[0];
            void uploadFile(file);
            event.target.value = '';
          }}
        />
      </div>
      {importError ? (
        <p className="themes-error" role="alert">
          {importError}
        </p>
      ) : null}
      {importNotice ? (
        <output className="themes-notice">{importNotice}</output>
      ) : null}
    </div>
  );
}
