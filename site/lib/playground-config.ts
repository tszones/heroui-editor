export * from './playground-presets.ts';
export * from './playground-types.ts';

import { currentSetting, currentSettings } from './deprecated-settings.ts';
import { defaultPlaygroundConfig, findPreset } from './playground-presets.ts';
import {
  type BooleanConfigKey,
  booleanConfigKeys,
  editorLocaleOptions,
  extendedNodeKeys,
  headingEditorVariants,
  headingLevelRanges,
  imageUploadTargets,
  type PlaygroundConfig,
  type PlaygroundEditorLocale,
  type PlaygroundHeadingVariant,
  type PlaygroundImageUploadTarget,
  type PlaygroundSelectionToolbarVariant,
  type PlaygroundSlashMenuVariant,
  type PlaygroundTableVariant,
  type PlaygroundToolbarPosition,
  type PlaygroundToolbarVariant,
  selectionToolbarEditorVariants,
  slashMenuEditorVariants,
  tableEditorVariants,
  toolbarPositions,
  toolbarVariants,
} from './playground-types.ts';

export function effectiveConfig(config: PlaygroundConfig): PlaygroundConfig {
  if (config.extendedNodes) return config;
  return {
    ...config,
    embeds: false,
    equations: false,
    comments: false,
    suggestionsPanel: false,
    uploadFile: false,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeMaxLength(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100000) return null;
  return parsed;
}

/** Accepts unknown JSON without throwing; invalid fields fall back to base. */
export function normalizeConfig(
  input: unknown,
  base: PlaygroundConfig = defaultPlaygroundConfig
): PlaygroundConfig {
  if (!isRecord(input)) return { ...base };
  const value = currentSettings(input);
  const next: PlaygroundConfig = { ...base };
  for (const key of booleanConfigKeys) {
    if (typeof value[key] === 'boolean') next[key] = value[key] as boolean;
  }
  if ('maxLength' in value)
    next.maxLength = normalizeMaxLength(value.maxLength);
  if (typeof value.placeholder === 'string') {
    next.placeholder = value.placeholder.slice(0, 160);
  }
  if (
    typeof value.locale === 'string' &&
    editorLocaleOptions.includes(value.locale as PlaygroundEditorLocale)
  ) {
    next.locale = value.locale as PlaygroundEditorLocale;
  }
  if (
    typeof value.imageUploadTarget === 'string' &&
    imageUploadTargets.includes(
      value.imageUploadTarget as PlaygroundImageUploadTarget
    )
  ) {
    next.imageUploadTarget =
      value.imageUploadTarget as PlaygroundImageUploadTarget;
  }
  const levels = headingLevelRanges.find((it) => it === value.headingLevels);
  if (levels) next.headingLevels = levels;
  if (
    typeof value.toolbarVariant === 'string' &&
    toolbarVariants.includes(value.toolbarVariant as PlaygroundToolbarVariant)
  ) {
    next.toolbarVariant = value.toolbarVariant as PlaygroundToolbarVariant;
  }
  if (
    typeof value.toolbarPosition === 'string' &&
    toolbarPositions.includes(
      value.toolbarPosition as PlaygroundToolbarPosition
    )
  ) {
    next.toolbarPosition = value.toolbarPosition as PlaygroundToolbarPosition;
  }
  if (
    typeof value.tableVariant === 'string' &&
    tableEditorVariants.includes(value.tableVariant as PlaygroundTableVariant)
  ) {
    next.tableVariant = value.tableVariant as PlaygroundTableVariant;
  }
  if (
    typeof value.selectionToolbarVariant === 'string' &&
    selectionToolbarEditorVariants.includes(
      value.selectionToolbarVariant as PlaygroundSelectionToolbarVariant
    )
  ) {
    next.selectionToolbarVariant =
      value.selectionToolbarVariant as PlaygroundSelectionToolbarVariant;
  }
  if (
    typeof value.headingVariant === 'string' &&
    headingEditorVariants.includes(
      value.headingVariant as PlaygroundHeadingVariant
    )
  ) {
    next.headingVariant = value.headingVariant as PlaygroundHeadingVariant;
  }
  if (
    typeof value.slashMenuVariant === 'string' &&
    slashMenuEditorVariants.includes(
      value.slashMenuVariant as PlaygroundSlashMenuVariant
    )
  ) {
    next.slashMenuVariant =
      value.slashMenuVariant as PlaygroundSlashMenuVariant;
  }
  return next;
}

export function configEquals(
  left: PlaygroundConfig,
  right: PlaygroundConfig
): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

function decodeBase64Url(value: string): string | null {
  try {
    const padded = value.replaceAll('-', '+').replaceAll('_', '/');
    const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function encodeConfigParam(config: PlaygroundConfig): string {
  return encodeBase64Url(JSON.stringify(effectiveConfig(config)));
}

export function decodeConfigParam(value: string): PlaygroundConfig | null {
  const json = decodeBase64Url(value);
  if (!json) return null;
  try {
    return normalizeConfig(JSON.parse(json));
  } catch {
    return null;
  }
}

function applyCapabilities(config: PlaygroundConfig, raw: string | null) {
  const next = { ...config };
  if (!raw) return next;
  for (const token of raw
    .split(',')
    .map((part) => part.trim())
    .map(currentSetting)
    .filter(Boolean)) {
    if (!booleanConfigKeys.includes(token as BooleanConfigKey)) continue;
    const key = token as BooleanConfigKey;
    next[key] = true;
    if (extendedNodeKeys.includes(key as (typeof extendedNodeKeys)[number])) {
      next.extendedNodes = true;
    }
  }
  return next;
}

/** Reads ?preset=, ?enable= / ?capability= and ?config= from a search string. */
export function readConfigFromSearch(search: string): PlaygroundConfig {
  const params = new URLSearchParams(search);
  const preset = findPreset(params.get('preset'));
  const base = preset ? { ...preset.config } : { ...defaultPlaygroundConfig };
  const enabled = applyCapabilities(
    base,
    params.get('enable') ?? params.get('capability')
  );
  const encoded = params.get('config');
  const decoded = encoded ? decodeConfigParam(encoded) : null;
  return normalizeConfig(decoded ?? enabled);
}

export function shareUrlFor(config: PlaygroundConfig, href: string): string {
  const url = new URL(href);
  for (const key of ['preset', 'enable', 'capability']) {
    url.searchParams.delete(key);
  }
  if (configEquals(config, defaultPlaygroundConfig)) {
    url.searchParams.delete('config');
  } else {
    url.searchParams.set('config', encodeConfigParam(config));
  }
  return url.toString();
}
