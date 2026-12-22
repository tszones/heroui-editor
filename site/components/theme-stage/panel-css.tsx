import { Button, Label, TextArea, TextField } from '@heroui/react';
import { Download } from 'lucide-react';
import { useMessages } from '../../i18n/provider.tsx';
import { setCustomThemeCss } from '../../lib/theme-editor-store.ts';
import { CopyButton } from '../copy-button.tsx';
import { themeCss } from './theme-css.ts';
import { useCustomTheme, useSelectedTheme } from './use-theme.ts';

function download(css: string) {
  const url = URL.createObjectURL(
    new Blob([css], { type: 'text/css;charset=utf-8' })
  );
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'globals.css';
  anchor.click();
  URL.revokeObjectURL(url);
}

export function CssPanel() {
  const { actions, themes: t } = useMessages();
  const { preset } = useSelectedTheme();
  const custom = useCustomTheme();
  const css = themeCss(preset, custom);
  return (
    <>
      <TextField className="panel-field" value={css} isReadOnly>
        <div className="panel-head">
          <Label>{t.exportLabel}</Label>
          <CopyButton value={css} label={actions.copy} action="copy-code" />
          <Button size="sm" variant="ghost" onPress={() => download(css)}>
            <Download aria-hidden="true" />
            {t.download}
          </Button>
        </div>
        <TextArea className="panel-code" rows={18} spellCheck={false} />
      </TextField>
      <TextField
        className="panel-field"
        value={custom.customCss}
        onChange={setCustomThemeCss}
      >
        <Label>{t.customCssLabel}</Label>
        <TextArea
          className="panel-code"
          rows={6}
          placeholder={t.customCssPlaceholder}
          spellCheck={false}
        />
      </TextField>
    </>
  );
}
