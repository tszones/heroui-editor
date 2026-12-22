const ownBox = { contain: 'layout paint', display: 'block' } as const;

/**
 * The one place Mermaid's SVG string becomes DOM.
 *
 * Mermaid is configured with `securityLevel: 'strict'` (see
 * `mermaid-diagram.ts`), so its own DOMPurify pass strips scripts, event
 * handlers and unsafe links before the markup reaches this boundary. Nothing
 * else in the editor injects HTML.
 *
 * Labels are HTML inside `<foreignObject>`, and Safari positions that content
 * against the page instead of the diagram. Containment keeps it in this box.
 */
export function DiagramSvg({ svg, label }: { svg: string; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className="[&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
      style={ownBox}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
