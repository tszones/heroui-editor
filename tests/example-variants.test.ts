import { describe, expect, test } from 'bun:test';
import ts from 'typescript';
import { exampleVariantKey } from '../site/lib/example-options.ts';
import { controlledExampleVariants } from '../site/lib/example-variants.ts';

const source = `import { Editor, type EditorProps } from 'heroui-editor';

export const previewOptions: Pick<EditorProps, 'toolbar' | 'statusBar'> = {
  toolbar: true,
  statusBar: false,
};

export default function Basic(props: EditorProps) {
  return (
    <Editor
      placeholder="Start writing."
      {...props}
    />
  );
}`;

function parse(code: string) {
  return ts.createSourceFile(
    'copy.tsx',
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
}

function editorAttributes(file: ts.SourceFile) {
  const properties = new Map<string, boolean>();
  const visit = (node: ts.Node) => {
    if (
      ts.isJsxSelfClosingElement(node) &&
      node.tagName.getText(file) === 'Editor'
    ) {
      for (const item of node.attributes.properties) {
        if (ts.isJsxAttribute(item))
          properties.set(
            item.name.getText(file),
            item.initializer && ts.isJsxExpression(item.initializer)
              ? item.initializer.expression?.kind !== ts.SyntaxKind.FalseKeyword
              : true
          );
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return properties;
}

describe('copyable example variants', () => {
  test('each finite source variant uses the same boolean values as the preview', () => {
    const result = controlledExampleVariants(source);
    expect(result?.controls).toEqual({ toolbar: true, statusBar: false });
    expect(Object.keys(result?.variants ?? {})).toHaveLength(4);
    for (const toolbar of [true, false])
      for (const statusBar of [true, false]) {
        const code =
          result?.variants[
            exampleVariantKey(result.controls, { toolbar, statusBar })
          ];
        expect(code).toBeDefined();
        const file = parse(code ?? '');
        const attributes = editorAttributes(file);
        expect(attributes.get('toolbar') ?? true).toBe(toolbar);
        expect(attributes.get('statusBar') ?? false).toBe(statusBar);
        expect(code).not.toContain('previewOptions');
        expect(code).not.toContain('EditorProps');
        expect(code).not.toContain('{...props}');
        expect(code).toContain('\n    <Editor\n');
        expect(
          file.statements.filter(ts.isFunctionDeclaration)[0]?.parameters
        ).toHaveLength(0);
      }
  });

  test('ordinary examples are untouched and invalid control declarations fail the build', () => {
    expect(
      controlledExampleVariants(
        'export default function Demo() { return null; }'
      )
    ).toBeUndefined();
    expect(() =>
      controlledExampleVariants(
        'export const previewOptions = { toolbar: "true" };'
      )
    ).toThrow('boolean');
    const defaults = Array.from(
      { length: 7 },
      (_, index) => `flag${index}: true`
    ).join(',');
    expect(() =>
      controlledExampleVariants(
        `export const previewOptions = { ${defaults} };`
      )
    ).toThrow('six');
  });
});
