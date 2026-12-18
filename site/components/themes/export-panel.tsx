import { Button, Label, TextArea, TextField } from '@heroui/react';
import { Download } from 'lucide-react';
import { useId, useSyncExternalStore } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import { exportCustomThemeCss } from '../../lib/theme-editor-state.ts';
import {
  getCustomThemeServerSnapshot,
  getCustomThemeSnapshot,
  subscribeCustomTheme,
} from '../../lib/theme-editor-store.ts';
import { CopyButton } from '../copy-button.tsx';

function downloadCss(css: string) {
  const blob = new Blob([css], { type: 'text/css;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'globals.css';
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ExportPanel() {
  const { t } = useI18n();
  const exportId = useId();
  const custom = useSyncExternalStore(
    subscribeCustomTheme,
    getCustomThemeSnapshot,
    getCustomThemeServerSnapshot
  );
  const exported = exportCustomThemeCss(custom);
  return (
    <TextField className="themes-css-card" value={exported} isReadOnly>
      <div className="themes-css-head">
        <Label htmlFor={exportId} className="themes-css-label">
          {t.themes.exportLabel}
        </Label>
        <div className="themes-css-actions">
          <CopyButton
            value={exported}
            label={t.actions.copy}
            className="themes-copy"
          />
          <Button
            size="sm"
            variant="ghost"
            onPress={() => downloadCss(exported)}
          >
            <Download aria-hidden="true" className="size-3.5" />
            {t.themes.download}
          </Button>
        </div>
      </div>
      <TextArea
        id={exportId}
        className="themes-textarea themes-export-textarea"
        readOnly
        spellCheck={false}
        aria-label={t.themes.exportLabel}
      />
    </TextField>
  );
}
