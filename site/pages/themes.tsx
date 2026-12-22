import { Tabs } from '@heroui/react';
import { lazy, Suspense, useState } from 'react';
import {
  type SceneId,
  StageBar,
  sceneIds,
} from '../components/theme-stage/stage-bar.tsx';
import { StudioControls } from '../components/theme-stage/studio-controls.tsx';
import { themeCss, themeLink } from '../components/theme-stage/theme-css.ts';
import { ThemePanel } from '../components/theme-stage/theme-panel.tsx';
import {
  useCustomTheme,
  useSelectedTheme,
} from '../components/theme-stage/use-theme.ts';
import { WithoutScript } from '../components/without-script.tsx';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { isEmptyCustomTheme } from '../lib/theme-editor.ts';
import './themes.css';
import './themes-dock.css';
import './themes-panel.css';
import './themes-pieces.css';
import './themes-ribbon.css';
import './themes-scenes.css';

const loadReview = () => import('../components/theme-stage/review-scene.tsx');
const loadComponents = () =>
  import('../components/theme-stage/components-scene.tsx');

const DocumentScene = lazy(async () => {
  const module = await import('../components/theme-stage/document-scene.tsx');
  // Fetched next, so the first switch does not open on an empty stage.
  void loadReview();
  void loadComponents();
  return { default: module.DocumentScene };
});
const ReviewScene = lazy(async () => ({
  default: (await loadReview()).ReviewScene,
}));
const ComponentsScene = lazy(async () => ({
  default: (await loadComponents()).ComponentsScene,
}));
const scenes = {
  document: DocumentScene,
  review: ReviewScene,
  components: ComponentsScene,
};

export function ThemesPage() {
  const { t } = useI18n();
  const { preset, mode } = useSelectedTheme();
  const custom = useCustomTheme();
  const [scene, setScene] = useState<SceneId>('document');
  const [visited, setVisited] = useState<SceneId[]>(['document']);
  const [panelOpen, setPanelOpen] = useState(false);
  return (
    <>
      <Seo title={t.themes.metaTitle} description={t.themes.metaDescription} />
      <WithoutScript text={t.themes.metaDescription} />
      <Tabs
        className="studio"
        selectedKey={scene}
        onSelectionChange={(key) => {
          const next = key as SceneId;
          setScene(next);
          setVisited((seen) => (seen.includes(next) ? seen : [...seen, next]));
        }}
      >
        <StageBar
          css={() => themeCss(preset, custom)}
          link={() => themeLink({ preset, mode }, custom, window.location.href)}
          edited={!isEmptyCustomTheme(custom)}
          onOpenPanel={() => setPanelOpen(true)}
        />
        {sceneIds.map((id) => {
          const Scene = scenes[id];
          return (
            // Visited scenes stay mounted, so typed text survives a switch.
            <Tabs.Panel
              key={id}
              id={id}
              className="stage"
              shouldForceMount={visited.includes(id)}
            >
              <Suspense fallback={null}>
                <Scene />
              </Suspense>
            </Tabs.Panel>
          );
        })}
        <StudioControls />
      </Tabs>
      {/* Outside the tabs: they render their children twice to collect them. */}
      <ThemePanel open={panelOpen} onOpenChange={setPanelOpen} />
    </>
  );
}
