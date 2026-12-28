import { useState } from 'react';
import { useGalleryAnchor } from '../components/styles/use-gallery-anchor.ts';
import { ToggleButton, ToggleButtonGroup } from 'react-aria-components';
import { LibraryGuide } from '../components/library-guide.tsx';
import { EditorLanguageMenu } from '../components/editor-language.tsx';
import { InlineGallery } from '../components/styles/inline-gallery.tsx';
import { ReadyGallery } from '../components/styles/ready-gallery.tsx';
import { StyleActions } from '../components/styles/style-actions.tsx';
import { StyleCard } from '../components/styles/style-card.tsx';
import { StyleStage } from '../components/styles/style-stage.tsx';
import { StyleThumbnail } from '../components/styles/style-thumbnail.tsx';
import { useMessages } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { styleGroups, type ToolbarStyleId } from '../lib/component-styles.ts';
import { inlineCards } from '../lib/inline-chips.ts';
import { readyCards } from '../lib/ready-blocks.ts';
import './landing.css';
import './landing-hero.css';
import '../docs-examples.css';
import './components.css';
import './components-grid.css';
import './components-panels.css';
import './components-blocks.css';
import './components-ready.css';
import './components-strip.css';
import '../route-utilities/components.css';

const [toolbars] = styleGroups;

function StyleStrip({
  selected,
  onSelect,
}: {
  selected: ToolbarStyleId;
  onSelect: (id: ToolbarStyleId) => void;
}) {
  const { componentStyles: t } = useMessages();
  return (
    <ToggleButtonGroup
      aria-label={t.chooser}
      className="style-strip"
      disallowEmptySelection
      selectionMode="single"
      selectedKeys={[selected]}
      onSelectionChange={(keys) => {
        const next = toolbars.styles.find((id) => keys.has(id));
        if (next) onSelect(next);
      }}
    >
      {toolbars.styles.map((id) => (
        <ToggleButton key={id} id={id} className="style-option">
          <StyleThumbnail id={id} />
          <span>{t.names[id]}</span>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

function StylesHero() {
  const { componentStyles: t } = useMessages();
  const [selected, setSelected] = useState<ToolbarStyleId>(toolbars.styles[0]);
  return (
    <section className="styles-hero">
      <h1 className="landing-title">
        {t.title}
        <span>{t.titleAfter}</span>
      </h1>
      <LibraryGuide />
      <div className="style-tools">
        <nav aria-label={t.jump} className="style-jump">
          <a href="#blocks">
            {t.ready.group}
            <span>{readyCards.length}</span>
          </a>
          <a href="#inline">
            {t.inline.group}
            <span>{inlineCards.length}</span>
          </a>
          {styleGroups.map(({ id, styles }) => (
            <a key={id} href={`#${id}`}>
              {t.groups[id]}
              <span>{styles.length}</span>
            </a>
          ))}
        </nav>
        <EditorLanguageMenu showName />
      </div>
      <div className="style-card style-card-hero" data-style={selected}>
        <StyleStage id={selected} document={t.documents.hero} />
        <div className="style-foot">
          <p>{t.names[selected]}</p>
          <StyleActions file={selected} name={t.names[selected]} />
        </div>
      </div>
      <StyleStrip selected={selected} onSelect={setSelected} />
    </section>
  );
}

export function ComponentsPage() {
  useGalleryAnchor();
  const { componentStyles: t } = useMessages();
  return (
    <div className="landing-page styles-page">
      <Seo title={t.metaTitle} description={t.metaDescription} />
      <StylesHero />
      <ReadyGallery />
      <InlineGallery />
      {styleGroups.map((group) => (
        <section
          key={group.id}
          className="landing-section"
          aria-labelledby={group.id}
        >
          <h2 id={group.id} className="landing-title">
            {t.groups[group.id]}
          </h2>
          <div
            className="style-grid"
            data-group={group.id}
            data-blocks={'block' in group || undefined}
          >
            {group.styles.map((id, index) => (
              <StyleCard key={id} id={id} index={index} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
