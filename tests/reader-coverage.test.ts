import { describe, expect, test } from 'bun:test';
import { blockSpecs } from '../src/block-registry.ts';
import { readerRenderers } from '../src/reader-render.tsx';
import { fullEditor } from './reader-editor.ts';

/** Saved as review data. `projectRootChildren` resolves them before rendering. */
const projected = [
  'heroui-comment-mark',
  'heroui-suggestion-block',
  'heroui-suggestion-mark',
];
/** Never saved: Lexical's root, and base classes without a type of their own. */
const internal = ['root', 'artificial'];
/** Other Lexical editors save it. The reader treats it as a plain link. */
const foreign = ['autolink'];

const registeredTypes = () => [...fullEditor()._nodes.keys()];

/**
 * Fails when the editor learns a block the reader cannot show. Add the type to
 * `readerRenderers` in src/reader-render.tsx, and to the sample article.
 */
describe('reader coverage', () => {
  test('every node the editor registers has a renderer', () => {
    const known = new Set([
      ...Object.keys(readerRenderers),
      ...projected,
      ...internal,
    ]);
    expect(registeredTypes().filter((type) => !known.has(type))).toEqual([]);
  });

  test('no renderer is left behind for a node the editor dropped', () => {
    const registered = new Set([...registeredTypes(), ...foreign]);
    expect(
      Object.keys(readerRenderers).filter((type) => !registered.has(type))
    ).toEqual([]);
  });

  test('every block in the insert menu saves a type the reader shows', () => {
    const editor = fullEditor();
    const types = new Map<string, string>();
    editor.update(
      () => {
        for (const spec of blockSpecs)
          types.set(spec.id, spec.create().getType());
      },
      { discrete: true }
    );
    expect(types.size).toBe(blockSpecs.length);
    for (const [id, type] of types)
      expect({ id, shown: Object.hasOwn(readerRenderers, type) }).toEqual({
        id,
        shown: true,
      });
  });
});
