import { expect, test } from 'bun:test';
import { $createLinkNode, LinkNode } from '@lexical/link';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
  DecoratorNode,
  KEY_ENTER_COMMAND,
} from 'lexical';
import type { SuggestionMenuDefinition } from '../src/index.ts';
import { TriggerMenuController } from '../src/trigger-menu-controller.ts';
import {
  $readTriggerMenuMatch,
  matchTriggerText,
} from '../src/trigger-menu-match.ts';

const menu: SuggestionMenuDefinition = { trigger: '#', items: () => [] };

class InlineWidget extends DecoratorNode<null> {
  static getType() {
    return 'trigger-test-widget';
  }
  static clone(node: InlineWidget) {
    return new InlineWidget(node.__key);
  }
  isInline() {
    return true;
  }
  getTextContent() {
    return 'widget';
  }
}

test('matching never maps a query across an inline widget or link into earlier text', () => {
  const editor = createEditor({ nodes: [InlineWidget, LinkNode] });
  editor.update(
    () => {
      for (const middle of [
        new InlineWidget(),
        $createLinkNode('https://example.com').append(
          $createTextNode('linked')
        ),
      ]) {
        const tail = $createTextNode('tail');
        $getRoot()
          .clear()
          .append(
            $createParagraphNode().append(
              $createTextNode('Preserve all of this #before'),
              middle,
              tail
            )
          );
        tail.selectEnd();
        expect($readTriggerMenuMatch([menu])).toBeNull();
      }
    },
    { discrete: true }
  );
});

test('allowedPrefixes accepts a Unicode character without splitting its surrogate pair', () => {
  expect(
    matchTriggerText('👉#topic', [{ ...menu, allowedPrefixes: ['👉'] }])?.query
  ).toBe('topic');
});

test('Enter in an empty or pending menu falls through without trapping newlines', () => {
  const editor = createEditor();
  const controller = new TriggerMenuController(
    editor,
    [menu],
    'empty-trigger-menu'
  );
  const dispose = controller.subscribe(() => {});
  editor.update(
    () => {
      const node = $createTextNode('#');
      $getRoot().append($createParagraphNode().append(node));
      node.selectEnd();
    },
    { discrete: true }
  );
  expect(controller.getSnapshot()?.items).toEqual([]);
  let prevented = false;
  expect(
    editor.dispatchCommand(KEY_ENTER_COMMAND, {
      stopPropagation() {},
      preventDefault() {
        prevented = true;
      },
    } as KeyboardEvent)
  ).toBe(false);
  expect(prevented).toBe(false);
  dispose();
});

test('the editor active descendant points at the selected option and clears on close', () => {
  const editor = createEditor();
  const controller = new TriggerMenuController(
    editor,
    [{ ...menu, items: () => [{ title: 'Topic', command() {} }] }],
    'owned-menu'
  );
  const dispose = controller.subscribe(() => {});
  editor.update(
    () => {
      const node = $createTextNode('#');
      $getRoot().append($createParagraphNode().append(node));
      node.selectEnd();
    },
    { discrete: true }
  );
  const attrs = new Map<string, string>();
  const root = {
    setAttribute: (key: string, value: string) => attrs.set(key, value),
    getAttribute: (key: string) => attrs.get(key) ?? null,
    removeAttribute: (key: string) => attrs.delete(key),
  };
  controller.syncAria(root);
  expect(attrs.get('aria-controls')).toBe('owned-menu');
  expect(attrs.get('aria-activedescendant')).toBe('owned-menu-option-0');
  controller.close();
  controller.syncAria(root);
  expect(attrs.has('aria-controls')).toBe(false);
  expect(attrs.has('aria-activedescendant')).toBe(false);
  attrs.set('aria-controls', 'other-menu');
  controller.syncAria(root);
  expect(attrs.get('aria-controls')).toBe('other-menu');
  dispose();
});
