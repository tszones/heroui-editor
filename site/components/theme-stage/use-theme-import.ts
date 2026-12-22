import { useState } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import { parseDesignSystemCss } from '../../lib/theme-editor-import.ts';
import { importTheme } from '../../lib/theme-store.ts';
import { soften } from './soften.ts';

export function useThemeImport() {
  const { t } = useI18n();
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const applyImport = (source: string) => {
    const result = parseDesignSystemCss(source);
    if (!result.ok) {
      setImportNotice(null);
      setImportError(t.themes.importErrors[result.error]);
      return;
    }
    soften(() =>
      importTheme({
        ...(result.designSystem ? { preset: result.designSystem } : {}),
        state: result.state,
      })
    );
    setImportError(null);
    setImportText('');
    const warningText = result.warnings
      .map((warning) => t.themes.importWarnings[warning])
      .filter(Boolean)
      .join(' ');
    setImportNotice(
      [t.themes.importDone, warningText].filter(Boolean).join(' ')
    );
  };

  const uploadFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const source = await file.text();
      setImportText(source);
      applyImport(source);
    } catch {
      setImportError(t.themes.importErrors.invalid);
    }
  };

  return {
    importText,
    setImportText,
    importError,
    importNotice,
    applyImport,
    uploadFile,
  };
}
