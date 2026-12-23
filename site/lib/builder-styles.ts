import { blockStyleGroups } from './block-style-groups.ts';
import { type StyleId, styleGroups } from './component-styles.ts';
import type { PlaygroundConfig } from './playground-types.ts';

/** Drawn around the text; every one replaces a part of `Editor`. */
export const controlGroupIds = [
  'toolbars',
  'slashMenus',
  'selectionToolbars',
] as const;
export type ControlGroupId = (typeof controlGroupIds)[number];

export const blockGroupIds = blockStyleGroups.map(({ id }) => id);
export type BuilderGroupId = ControlGroupId | (typeof blockGroupIds)[number];

/** The groups of the Components page that `Editor` takes one style of. */
const builderGroups = styleGroups.filter(
  (group): group is Extract<typeof group, { id: BuilderGroupId }> =>
    [...controlGroupIds, ...blockGroupIds].some((id) => id === group.id)
);

export const stylesOf = (id: BuilderGroupId): readonly StyleId[] =>
  builderGroups.find((group) => group.id === id)?.styles ?? [];

export const builderStyleIds: readonly StyleId[] = builderGroups.flatMap(
  (group): readonly StyleId[] => group.styles
);

export const chosenStyle = (chosen: readonly StyleId[], id: BuilderGroupId) =>
  stylesOf(id).find((style) => chosen.includes(style));

/** One style per group, in the order of the catalog. Unknown names go. */
export const knownStyles = (chosen: readonly unknown[]): readonly StyleId[] =>
  builderGroups.flatMap(({ id }) => {
    const style = stylesOf(id).find((name) => chosen.includes(name));
    return style ? [style] : [];
  });

export const withStyle = (
  chosen: readonly StyleId[],
  id: BuilderGroupId,
  style: StyleId | undefined
) =>
  knownStyles([
    ...chosen.filter((name) => !stylesOf(id).includes(name)),
    ...(style ? [style] : []),
  ]);

/** Without the ones for a part that is switched off. */
export const shownStyles = (config: PlaygroundConfig) =>
  config.styles.filter((id) => {
    if (stylesOf('toolbars').includes(id)) return config.toolbar;
    if (stylesOf('slashMenus').includes(id)) return config.slashMenu;
    if (stylesOf('selectionToolbars').includes(id))
      return config.selectionToolbar;
    return true;
  });
