import { Button, Drawer, Tabs } from '@heroui/react';
import { Check, Save } from 'lucide-react';
import { useMessages } from '../../i18n/provider.tsx';
import { saveCustomTheme } from '../../lib/theme-editor-store.ts';
import { useCopyFeedback } from '../copy-button.tsx';
import { TabListContainer } from '../tab-list-container.tsx';
import { CssPanel } from './panel-css.tsx';
import { ImportPanel } from './panel-import.tsx';
import { VariablesPanel } from './panel-variables.tsx';

const panels = {
  css: CssPanel,
  variables: VariablesPanel,
  import: ImportPanel,
};

function SaveButton() {
  const { themes: t } = useMessages();
  const { feedback, copy: save } = useCopyFeedback(async () =>
    saveCustomTheme()
  );
  const saved = feedback === 'copied';
  return (
    <Button variant="secondary" onPress={save}>
      {saved ? <Check aria-hidden="true" /> : <Save aria-hidden="true" />}
      <span aria-live="polite">{saved ? t.saved : t.save}</span>
    </Button>
  );
}

/** The code side of the theme. The stage stays visible next to it. */
export function ThemePanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { themes: t } = useMessages();
  return (
    <Drawer.Backdrop
      isOpen={open}
      onOpenChange={onOpenChange}
      variant="transparent"
    >
      <Drawer.Content placement="right">
        <Drawer.Dialog aria-label={t.panel} className="theme-panel">
          <Drawer.CloseTrigger aria-label={t.closeSettings} />
          <Tabs className="panel-tabs">
            <TabListContainer>
              <Tabs.List aria-label={t.panel}>
                {Object.keys(panels).map((id) => (
                  <Tabs.Tab key={id} id={id}>
                    {t.panels[id as keyof typeof panels]}
                    <Tabs.Indicator />
                  </Tabs.Tab>
                ))}
              </Tabs.List>
            </TabListContainer>
            {Object.entries(panels).map(([id, Panel]) => (
              <Tabs.Panel key={id} id={id} className="panel-body">
                <Panel />
              </Tabs.Panel>
            ))}
          </Tabs>
          <div className="panel-foot">
            <SaveButton />
          </div>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  );
}
