/**
 * Mermaid support for code blocks whose language is `mermaid`.
 *
 * The library is imported on demand, so a document without a diagram never
 * downloads it, and rendering is serialized because Mermaid draws into one
 * scratch element at a time.
 */
import type { MermaidConfig } from 'mermaid';
import {
  type DiagramColors,
  diagramColors,
  diagramTokens,
} from './mermaid-color.ts';
import { onceOnline } from './once-online.ts';

type MermaidApi = typeof import('mermaid')['default'];

export type DiagramTheme = 'light' | 'dark';

export type DiagramRender =
  | { status: 'empty' }
  | { status: 'ready'; svg: string }
  | { status: 'error'; message: string };

let mermaidLoader: Promise<MermaidApi> | null = null;

function loadMermaid(): Promise<MermaidApi> {
  mermaidLoader ??= onceOnline(() => import('mermaid'))
    .then((module) => module.default)
    // A failed download must not become a permanent failure for the document.
    .catch((error: unknown) => {
      mermaidLoader = null;
      throw error;
    });
  return mermaidLoader;
}

export function diagramThemeVariables(
  font: string,
  colors: DiagramColors | null
): Record<string, string> {
  const variables = { fontFamily: font, fontSize: '13px' };
  if (!colors) return variables;
  const { background, surface, node, border, text, line, slices } = colors;
  return {
    ...variables,
    background,
    primaryColor: node,
    primaryBorderColor: border,
    primaryTextColor: text,
    textColor: text,
    lineColor: line,
    edgeLabelBackground: background,
    clusterBkg: surface,
    clusterBorder: border,
    noteBkgColor: surface,
    noteBorderColor: border,
    noteTextColor: text,
    pieStrokeColor: background,
    pieOuterStrokeColor: background,
    pieOpacity: '1',
    ...Object.fromEntries(
      slices.map((color, index) => [`pie${index + 1}`, color])
    ),
  };
}

export function diagramConfig(
  theme: DiagramTheme,
  font: string,
  colors: DiagramColors | null
): MermaidConfig {
  return {
    startOnLoad: false,
    // Diagram source comes from the document, so labels are sandboxed.
    securityLevel: 'strict',
    // Settings a diagram may not change for itself: Mermaid's own list, plus
    // free-form CSS and the fonts written into it, which could load files from other sites.
    secure: [
      'secure',
      'securityLevel',
      'startOnLoad',
      'maxTextSize',
      'suppressErrorRendering',
      'maxEdges',
      'themeCSS',
      'fontFamily',
      'altFontFamily',
    ],
    // Mermaid would otherwise draw its own error graphic into the page.
    suppressErrorRendering: true,
    // `base` is the only Mermaid theme that takes colors. A host without the
    // theme tokens gets Mermaid's own palette.
    theme: colors ? 'base' : theme === 'dark' ? 'dark' : 'default',
    themeVariables: {
      ...diagramThemeVariables(font, colors),
      darkMode: theme === 'dark',
    },
  };
}

let configured = '';

async function configuredMermaid(
  theme: DiagramTheme,
  font: string,
  colors: DiagramColors | null
): Promise<MermaidApi> {
  const mermaid = await loadMermaid();
  const next = JSON.stringify([theme, font, colors]);
  if (configured === next) return mermaid;
  mermaid.initialize(diagramConfig(theme, font, colors));
  configured = next;
  return mermaid;
}

/** The document theme the diagram has to match. */
export function diagramTheme(): DiagramTheme {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

/** Snapshot key for React: changes when the mode or a theme token changes. */
export function diagramThemeSnapshot(): string {
  if (typeof document === 'undefined') return 'light';
  const style = getComputedStyle(document.documentElement);
  const tokens = diagramTokens.map((name) => style.getPropertyValue(name));
  return [diagramTheme(), ...tokens].join('|');
}

const themeListeners = new Set<() => void>();
let themeObserver: MutationObserver | null = null;

/** One observer for every mounted diagram, whatever their number. */
export function subscribeDiagramTheme(listener: () => void): () => void {
  if (typeof MutationObserver === 'undefined') return () => {};
  themeListeners.add(listener);
  if (!themeObserver) {
    themeObserver = new MutationObserver(() => {
      for (const notify of themeListeners) notify();
    });
    themeObserver.observe(document.documentElement, {
      attributeFilter: [
        'class',
        'data-theme',
        'data-theme-preset',
        'data-theme-resolved',
        'data-vibrant-palette',
        'style',
      ],
      attributes: true,
    });
  }
  return () => {
    themeListeners.delete(listener);
    if (themeListeners.size === 0) {
      themeObserver?.disconnect();
      themeObserver = null;
    }
  };
}

const messageLimit = 160;

/**
 * Mermaid reports a parse failure as several lines: the error, an excerpt of the
 * source with a caret, and the grammar expectation. The line number is the part
 * a writer can act on — the source is already on screen right above the error,
 * and the expectation list is a wall of grammar tokens.
 */
export function diagramErrorMessage(error: unknown): string {
  const raw = (error instanceof Error ? error.message : String(error)).trim();
  if (!raw || missingFile.test(raw))
    return 'The diagram could not be rendered.';
  const head =
    raw.split('\n')[0]?.trim() || 'The diagram could not be rendered.';
  const message = parseError.test(head) ? head.replace(/\s*:$/, '') : head;
  return message.length > messageLimit
    ? `${message.slice(0, messageLimit - 1)}…`
    : message;
}

/** What browsers say about a file that did not arrive. It names an address. */
const missingFile = /dynamically imported module|importing a module script/i;

const parseError = /^Parse error on line \d+/;

/** The writer chose a theme inside the diagram, so its colors stay as they are. */
export function picksTheme(diagram: string): boolean {
  return /^\s*(?:---\n[\s\S]*?\btheme\s*:[\s\S]*?\n---|%%\{[\s\S]*?\btheme['"]?\s*:)/.test(
    diagram
  );
}

let renderCount = 0;
let pending: Promise<unknown> = Promise.resolve();

/**
 * Renders one diagram. `host` supplies the font and the theme to match, and is
 * never written to: the SVG is returned as a string for React to mount.
 */
export function renderDiagram(
  source: string,
  host: HTMLElement
): Promise<DiagramRender> {
  const diagram = source.trim();
  if (!diagram) return Promise.resolve({ status: 'empty' });

  const run = async (): Promise<DiagramRender> => {
    try {
      const font =
        host.ownerDocument.defaultView?.getComputedStyle(host).fontFamily;
      const mermaid = await configuredMermaid(
        diagramTheme(),
        font?.trim() ? font : 'inherit',
        picksTheme(diagram) ? null : diagramColors(host)
      );
      renderCount += 1;
      const { svg } = await mermaid.render(
        `heroui-mermaid-${renderCount}`,
        diagram
      );
      return { status: 'ready', svg };
    } catch (error) {
      return { status: 'error', message: diagramErrorMessage(error) };
    }
  };

  const result = pending.then(run, run);
  pending = result;
  return result;
}
