import { expect, test } from 'bun:test';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';
import { type ComposerMessage, ComposerStore } from '../src/composer-store.ts';
import { hasUnstoredFiles } from '../src/unstored-files.ts';
import { storeFiles } from '../src/use-file-picker.ts';
import { fullEditor } from './reader-editor.ts';

const file = (name: string) => new File(['12345'], name);

/** A message with one line, which a block fills in once it has an address. */
function writing() {
  const editor = fullEditor();
  const sent: ComposerMessage[] = [];
  const composer = new ComposerStore(editor, {
    current: { onSend: (message) => sent.push(message) },
  });
  const write = (text: string) =>
    editor.update(() => {
      const line = $createParagraphNode().append($createTextNode(text));
      $getRoot().clear().append(line);
    });
  write('Our garden');
  return { editor, sent, composer, write };
}

test('a message waits for the file a block asked for', async () => {
  const { editor, sent, composer, write } = writing();
  const upload = () => Bun.sleep(30).then(() => '/garden.webp');
  const stored = storeFiles(editor, upload, [file('garden.webp')], ([src]) =>
    write(src)
  );
  composer.send();
  expect(composer.getSnapshot().isSending).toBe(false);

  expect(await stored).toBe(true);
  composer.send();
  while (composer.getSnapshot().isSending) await Bun.sleep(5);
  expect(sent.map(({ text }) => text)).toEqual(['/garden.webp']);
});

test('a file that did not arrive lets the message go', async () => {
  const { editor, write } = writing();
  const upload = async ({ name }: File) => {
    if (name === 'b.png') throw new Error('offline');
    return `/${name}`;
  };
  const files = [file('a.png'), file('b.png'), file('c.png')];
  const isComplete = await storeFiles(editor, upload, files, (addresses) =>
    write(addresses.join(' '))
  );
  expect(isComplete).toBe(false);
  expect(hasUnstoredFiles(editor)).toBe(false);
  await Bun.sleep(0);
  expect(editor.read(() => $getRoot().getTextContent())).toBe('/a.png /c.png');
});
