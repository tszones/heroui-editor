import { describe, expect, test } from 'bun:test';
import {
  $isListItemNode,
  $isListNode,
  ListItemNode,
  ListNode,
} from '@lexical/list';
import { $getRoot, createEditor } from 'lexical';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChecklistCheckboxVisual } from '../src/checklist-checkbox-visual.tsx';
import { exportMarkdown, importMarkdown } from '../src/document-io.ts';
import { ChecklistCheckboxLayer } from '../src/index.ts';
import { editorTheme } from '../src/writer-theme.ts';

interface CheckListJSON {
  type: 'list';
  listType?: string;
  children: { checked?: boolean }[];
}

function isCheckList(value: unknown): value is CheckListJSON {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'list' &&
    'children' in value &&
    Array.isArray(value.children)
  );
}

describe('HeroUI checklist checkbox visual', () => {
  test('renders the real HeroUI Checkbox control when selected', () => {
    const checked = renderToStaticMarkup(
      <ChecklistCheckboxVisual checked disabled={false} focused hovered />
    );
    expect(checked).toContain('data-editor-checklist-visual="checked"');
    expect(checked).toContain('aria-hidden="true"');
    expect(checked).toContain('data-slot="checkbox"');
    expect(checked).toContain('checkbox__control');
    expect(checked).toContain('data-slot="checkbox-indicator"');
    expect(checked).toContain('checkbox-default-indicator--checkmark');
    expect(checked).toContain('data-selected="true"');
    expect(checked).toContain('data-focus-visible="true"');
    expect(checked).toContain('data-hovered="true"');
    expect(checked).not.toContain('data-disabled="true"');
  });

  test('renders the disabled HeroUI Checkbox control when unchecked', () => {
    const unchecked = renderToStaticMarkup(
      <ChecklistCheckboxVisual
        checked={false}
        disabled
        focused={false}
        hovered={false}
      />
    );
    expect(unchecked).toContain('data-editor-checklist-visual="unchecked"');
    expect(unchecked).not.toContain('data-selected="true"');
    expect(unchecked).toContain('data-disabled="true"');
    expect(unchecked).not.toContain('data-focus-visible');
    expect(unchecked).not.toContain('data-hovered');
  });
});

describe('HeroUI checklist data and theme', () => {
  test('theme provides a tokenized visible fallback and hides it when the overlay mounts', () => {
    const list = editorTheme.list;
    const checked = list?.listitemChecked ?? '';
    const unchecked = list?.listitemUnchecked ?? '';
    for (const classes of [checked, unchecked]) {
      expect(classes).toContain('ps-7');
      expect(classes).toContain('before:size-[18px]');
      expect(classes).toContain('before:border');
      expect(classes).toContain('before:rounded');
      expect(classes).toContain(
        'data-[editor-checklist-overlay=true]:before:invisible'
      );
      expect(classes).toContain('before:content-[""]');
    }
    expect(checked).toContain('before:bg-accent');
    expect(checked).toContain('after:border-accent-foreground');
    expect(checked).toContain(
      'data-[editor-checklist-overlay=true]:after:invisible'
    );
    expect(checked).toContain('text-muted');
    expect(checked).toContain('line-through');
    expect(unchecked).toContain('before:bg-field');
    expect(unchecked).toContain('before:border-[color-mix(');
  });

  test('exports the checklist overlay layer for custom composers', () => {
    expect(typeof ChecklistCheckboxLayer).toBe('function');
  });

  test('checklist Markdown, JSON and checked state round-trip', () => {
    const editor = createEditor({
      nodes: [ListNode, ListItemNode],
      onError(error) {
        throw error;
      },
    });
    importMarkdown(editor, '- [x] Check the shortcuts\n- [ ] Add a screenshot');
    expect(exportMarkdown(editor)).toBe(
      '- [x] Check the shortcuts\n- [ ] Add a screenshot'
    );
    const json = editor.getEditorState().toJSON();
    const list = json.root.children[0];
    expect(isCheckList(list)).toBe(true);
    if (!isCheckList(list)) throw new Error('Expected checklist JSON');
    expect(list.type).toBe('list');
    expect(list.listType).toBe('check');
    expect(list.children[0].checked).toBe(true);
    expect(list.children[1].checked).toBe(false);

    editor.update(
      () => {
        const root = $getRoot();
        const node = root.getFirstChild();
        if (!$isListNode(node)) throw new Error('Expected checklist');
        const second = node.getChildAtIndex(1);
        if (!$isListItemNode(second)) throw new Error('Expected list item');
        second.toggleChecked();
      },
      { discrete: true }
    );
    expect(exportMarkdown(editor)).toContain('- [x] Add a screenshot');
  });
});
