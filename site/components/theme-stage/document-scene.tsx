import { $convertFromMarkdownString } from '@lexical/markdown';
import { Editor, markdownTransformers } from 'heroui-editor';
import { useMemo } from 'react';
import { Button } from 'react-aria-components';
import { EditorInitialContentProvider } from '../../../src/editor-static-content.tsx';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import { PosterDocument } from '../landing/poster-document.tsx';
import { chooseTheme } from './choose-theme.ts';
import { releaseNotes } from './release-notes.ts';
import { StaticDocument } from './static-document.tsx';
import { themeNames, useSelectedTheme } from './use-theme.ts';

/** The same document in the theme before or after this one. */
function Neighbour({ step }: { step: -1 | 1 }) {
  const { t } = useI18n();
  const { preset, resolved } = useSelectedTheme();
  const at = Math.max(themeNames.indexOf(preset), 0) + step;
  const name = themeNames[(at + themeNames.length) % themeNames.length] ?? '';
  const label = t.theme.presets[name as keyof typeof t.theme.presets] ?? name;
  return (
    <Button
      className="neighbour"
      data-side={step < 0 ? 'start' : 'end'}
      data-strip={`${name}-${resolved}`}
      aria-label={formatMessage(t.poster.useTheme, { theme: label })}
      onPress={(event) => void chooseTheme(name, event)}
    >
      <span aria-hidden="true">
        <PosterDocument />
      </span>
    </Button>
  );
}

export function DocumentScene() {
  const { locale, t } = useI18n();
  const markdown = useMemo(() => releaseNotes(t.poster), [t.poster]);
  return (
    <div className="scene-document">
      <Neighbour step={-1} />
      <EditorInitialContentProvider value={<StaticDocument />}>
        <Editor
          key={locale}
          aria-label={t.themes.scenes.document}
          blockHandle
          canvas="surface"
          className="sheet"
          locale={locale}
          seed={() => $convertFromMarkdownString(markdown, markdownTransformers)}
          toolbar="compact"
        />
      </EditorInitialContentProvider>
      <Neighbour step={1} />
    </div>
  );
}
