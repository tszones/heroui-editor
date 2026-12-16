/**
 * The one place Mermaid's SVG string becomes DOM.
 *
 * Mermaid is configured with `securityLevel: 'strict'` (see
 * `mermaid-diagram.ts`), so its own DOMPurify pass strips scripts, event
 * handlers and unsafe links before the markup reaches this boundary. Nothing
 * else in the editor injects HTML.
 */
export function DiagramSvg({ svg, label }: { svg: string; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className="block [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
