import { Drawer } from '@heroui/react';
import { useState } from 'react';
import { PlaygroundConfigPanel } from '../components/playground/config-panel.tsx';
import { useDraftEntry } from '../components/playground/playground-draft.ts';
import { PlaygroundWorkspace } from '../components/playground/playground-workspace.tsx';
import { usePlaygroundState } from '../components/playground/use-playground-state.ts';
import { WithoutScript } from '../components/without-script.tsx';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import './playground.css';
import './playground-content.css';
import '../route-utilities/playground.css';

export function PlaygroundPage() {
  const entry = useDraftEntry();
  return <PlaygroundSession key={entry.key} entry={entry} />;
}

function PlaygroundSession({
  entry,
}: {
  entry: ReturnType<typeof useDraftEntry>;
}) {
  const { t } = useI18n();
  const state = usePlaygroundState(t.playgroundDocument, entry.id, entry.draft);
  const [drawerOpen, setDrawerOpen] = useState(false);
  return (
    <div className="playground-page site-container">
      <Seo
        title={t.playground.metaTitle}
        description={t.playground.metaDescription}
      />
      <header className="playground-header">
        <h1>{t.playground.title}</h1>
      </header>
      <WithoutScript text={t.playground.metaDescription} />
      <PlaygroundWorkspace
        config={state.config}
        schemaKey={state.schemaKey}
        initialState={state.initialState}
        editor={state.editor}
        panelOpen={state.panelOpen}
        onSelectConfig={state.updateConfig}
        onTogglePanel={state.togglePanel}
        onOpenDrawer={() => setDrawerOpen(true)}
        onResetDocument={state.resetDocument}
        onResetConfig={state.resetConfig}
        onEditorReady={state.setEditor}
        onSuggest={state.suggest}
      />
      <Drawer.Backdrop isOpen={drawerOpen} onOpenChange={setDrawerOpen}>
        <Drawer.Content placement="right">
          <Drawer.Dialog
            aria-label={t.playground.settings}
            className="playground-drawer"
          >
            <Drawer.CloseTrigger aria-label={t.playground.closeSettings} />
            <Drawer.Body className="playground-drawer-body">
              <PlaygroundConfigPanel
                config={state.config}
                onChange={state.updateConfig}
                onReset={state.resetConfig}
              />
            </Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </div>
  );
}
