import { describe, expect, test } from 'bun:test';
import { blockActionGroups } from '../src/block-actions.ts';
import { blockSpec } from '../src/block-registry.ts';
import {
  defaultEditorMessages,
  resolveEditorMessages,
} from '../src/editor-messages.tsx';

function allItems(
  groups: ReturnType<typeof blockActionGroups>
): ReturnType<typeof blockActionGroups>['move'] {
  return [...groups.move, ...groups.insert];
}

describe('block gutter action menu model', () => {
  test('every action carries an icon and a clear accessible name', () => {
    const groups = blockActionGroups(true, defaultEditorMessages);
    const items = allItems(groups);
    expect(groups.move.map(({ id }) => id)).toEqual(['moveUp', 'moveDown']);
    expect(items).toHaveLength(19);
    for (const item of items) {
      expect(item.icon).toBeDefined();
      expect(item.label.length).toBeGreaterThan(0);
      expect(item.accessibleLabel.length).toBeGreaterThan(0);
    }
    expect(groups.insert.map(({ label }) => label)).toEqual([
      'Text',
      'Heading 1',
      'Heading 2',
      'Heading 3',
      'Heading 4',
      'Bulleted list',
      'Numbered list',
      'Checklist',
      'Quote',
      'Pull quote',
      'Code block',
      'Two lanes',
      'Three columns',
      'Card',
      'Collapsible section',
      'Table',
      'Image',
    ]);
    for (const item of groups.insert) {
      expect(item.label).not.toContain('Insert');
      expect(item.accessibleLabel).toBe(`Insert ${item.label} below`);
      if (blockSpec(item.id)) expect(blockSpec(item.id)?.icon).toBe(item.icon);
    }
    expect(groups.insert.find(({ id }) => id === 'table')?.icon).toBeDefined();
    expect(groups.insert.find(({ id }) => id === 'image')?.icon).toBeDefined();
  });

  test('the built-in image hook controls whether Image is offered', () => {
    const withoutImage = blockActionGroups(false, defaultEditorMessages);
    expect(allItems(withoutImage)).toHaveLength(18);
    expect(withoutImage.insert.some(({ id }) => id === 'image')).toBe(false);
  });

  test('group labels and actions follow host translations', () => {
    const messages = resolveEditorMessages({
      blocks: { h2: '标题 2', paragraph: '正文' },
      writing: {
        blockActions: '块操作',
        move: '移动',
        moveUp: '上移',
        moveDown: '下移',
        insertBelow: '在下方插入',
        insertBlockBelow: '在下方插入{block}',
        table: '表格',
        image: '图片',
      },
    });
    const groups = blockActionGroups(true, messages);
    expect(groups.move.map(({ label }) => label)).toEqual(['上移', '下移']);
    const h2 = groups.insert.find(({ id }) => id === 'h2');
    expect(h2?.label).toBe('标题 2');
    expect(h2?.accessibleLabel).toBe('在下方插入标题 2');
    expect(groups.insert.find(({ id }) => id === 'table')?.label).toBe('表格');
    expect(groups.insert.find(({ id }) => id === 'image')?.label).toBe('图片');
  });
});
