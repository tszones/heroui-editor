export type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  children?: HastNode[];
  properties?: Record<string, unknown>;
  /** Of a component written in MDX. */
  name?: string;
  attributes?: { type: string; name: string; value: string }[];
};

const explicitId = /\s*\{#([\w-]+)\}\s*$/;

/**
 * Replace the slug generated for Chinese headings with the explicit `{#id}`
 * written in the translated MDX, keeping every docs anchor stable across locales.
 */
export function rehypeExplicitHeadingIds() {
  return (tree: HastNode) => {
    const visit = (node: HastNode | undefined) => {
      if (!node) return;
      if (
        node.type === 'element' &&
        /^h[2-6]$/.test(node.tagName ?? '') &&
        node.children
      ) {
        const last = [...node.children]
          .reverse()
          .find((child) => child.type === 'text');
        if (last?.value) {
          const match = explicitId.exec(last.value);
          if (match) {
            last.value = last.value.replace(explicitId, '').trimEnd();
            node.properties = { ...node.properties, id: match[1] };
          }
        }
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}
