import { Button, Input, Label, Tabs, TextField } from '@heroui/react';
import { lazy, Suspense, useState } from 'react';
import { useI18n } from '../../i18n/provider.tsx';

const ThemeEditorPreview = lazy(() =>
  import('./theme-editor-preview.tsx').then((module) => ({
    default: module.ThemeEditorPreview,
  }))
);

const palette = [
  '--background',
  '--surface',
  '--surface-secondary',
  '--accent',
  '--danger',
  '--success',
  '--warning',
] as const;

type Scene = 'components' | 'notes' | 'mail' | 'editor';

function ComponentsScene() {
  const { t } = useI18n();
  const labels = t.themes.tokenLabels;
  return (
    <div className="themes-scene">
      <div className="themes-preview-actions">
        <Button size="sm" variant="primary">
          {t.themes.sample.primary}
        </Button>
        <Button size="sm" variant="secondary">
          {t.themes.sample.secondary}
        </Button>
        <Button size="sm" variant="danger">
          {t.themes.sample.danger}
        </Button>
      </div>
      <TextField className="themes-preview-field">
        <Label>{t.themes.sample.field}</Label>
        <Input placeholder={t.themes.sample.placeholder} />
      </TextField>
      <div className="themes-palette">
        {palette.map((token) => (
          <div key={token} className="themes-palette-item">
            <span
              className="themes-palette-chip"
              style={{ backgroundColor: `var(${token})` }}
            />
            <span className="themes-palette-name">{labels[token]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function NotesScene() {
  const { t } = useI18n();
  return (
    <article className="themes-note">
      <h2>{t.themes.sample.heading}</h2>
      <p>{t.themes.sample.body}</p>
      <p className="themes-preview-mono">{t.themes.sample.mono}</p>
    </article>
  );
}

function MailScene() {
  const { t } = useI18n();
  const rows = [
    [t.themes.mail.one, t.themes.mail.oneMeta],
    [t.themes.mail.two, t.themes.mail.twoMeta],
  ] as const;
  return (
    <ul className="themes-mail">
      {rows.map(([title, meta]) => (
        <li key={title}>
          <strong>{title}</strong>
          <span>{meta}</span>
        </li>
      ))}
    </ul>
  );
}

export function ThemePreview() {
  const { t } = useI18n();
  const [scene, setScene] = useState<Scene>('components');
  const scenes: { id: Scene; label: string }[] = [
    { id: 'components', label: t.themes.scenes.components },
    { id: 'notes', label: t.themes.scenes.notes },
    { id: 'mail', label: t.themes.scenes.mail },
    { id: 'editor', label: t.themes.scenes.editor },
  ];
  return (
    <section className="themes-preview" aria-label={t.themes.previewLabel}>
      <Tabs
        className="themes-scene-tabs"
        selectedKey={scene}
        onSelectionChange={(key) => {
          if (key != null) setScene(String(key) as Scene);
        }}
      >
        <Tabs.ListContainer>
          <Tabs.List aria-label={t.themes.previewLabel}>
            {scenes.map((item) => (
              <Tabs.Tab key={item.id} id={item.id}>
                {item.label}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
        <Tabs.Panel id="components">
          <ComponentsScene />
        </Tabs.Panel>
        <Tabs.Panel id="notes">
          <NotesScene />
        </Tabs.Panel>
        <Tabs.Panel id="mail">
          <MailScene />
        </Tabs.Panel>
        <Tabs.Panel id="editor">
          {scene === 'editor' ? (
            <Suspense fallback={<div className="themes-editor-fallback" />}>
              <ThemeEditorPreview />
            </Suspense>
          ) : (
            <div className="themes-editor-fallback" />
          )}
        </Tabs.Panel>
      </Tabs>
    </section>
  );
}
