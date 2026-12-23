// Some CSS build tools warn about `::highlight()` on every build, so these
// rules are added in the browser, where the highlights themselves are created.
// High contrast gives every highlight the same colours, so the current one has a line.
const rules = `
::highlight(heroui-topic) { color: var(--accent-text); }
::highlight(heroui-placeholder) { background-color: var(--accent-soft); }
::highlight(heroui-overflow) { background-color: color-mix(in oklab, var(--danger) 20%, transparent); }
::highlight(heroui-selection) { background-color: color-mix(in oklab, var(--accent) 25%, transparent); }
::highlight(heroui-find) { background-color: color-mix(in oklab, var(--warning) 40%, transparent); }
::highlight(heroui-current) { background-color: var(--accent); color: var(--accent-foreground); }
@media (forced-colors: active) {
  ::highlight(heroui-current) { text-decoration: underline 3px; }
}
`;

let sheet: CSSStyleSheet | undefined;

export function styleHighlights() {
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(rules);
  }
  if (!document.adoptedStyleSheets.includes(sheet))
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}
