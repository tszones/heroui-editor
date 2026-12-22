import { beforeAll, expect, test } from 'bun:test';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';
import { type ComposerMessage, ComposerStore } from '../src/composer-store.ts';
import { $createFileNode } from '../src/file-node.tsx';
import { fileSource } from '../src/file-source.ts';
import { $createImageNode } from '../src/image-node.tsx';
import { pendingImageSource } from '../src/image-source.ts';
import { imageUploads } from '../src/image-upload.ts';
import { hasUnstoredFiles, subscribeToFiles } from '../src/unstored-files.ts';
import { startUpload } from '../src/upload-store.ts';
import { fullEditor } from './reader-editor.ts';

// Its first import takes longer than the pauses below.
beforeAll(() => import('../src/document-io.ts'));

const photo = new File(['12345'], 'cat.png', { type: 'image/png' });

const plan = new File(['12345'], 'plan.pdf', { type: 'application/pdf' });

function host() {
  const editor = fullEditor();
  const sent: ComposerMessage[] = [];
  const composer = new ComposerStore(editor, {
    current: { onSend: (message) => sent.push(message) },
  });
  return { editor, sent, composer };
}

/** An editor with one picture that `upload` is still storing. */
function writing(upload: () => Promise<string>) {
  const { editor, sent, composer } = host();
  imageUploads(editor).register();
  editor.update(
    () => {
      const image = $createImageNode({ src: pendingImageSource, altText: '' });
      $getRoot().append(image);
      imageUploads(editor).start(image.getKey(), photo, upload, false);
    },
    { discrete: true }
  );
  return { editor, sent, composer };
}

test('a picture that is still uploading is not sent without its address', async () => {
  const { editor, sent, composer } = writing(() =>
    Bun.sleep(40).then(() => '/images/cat.png')
  );
  composer.send();
  await Bun.sleep(120);
  expect(sent).toHaveLength(0);
  expect(JSON.stringify(editor.getEditorState())).toContain('/images/cat.png');

  composer.send();
  await Bun.sleep(20);
  expect(JSON.stringify(sent[0]?.document)).toContain('/images/cat.png');
});

test('a picture that failed holds the message back until it is taken out', async () => {
  const { editor, sent, composer } = writing(() => Promise.reject(new Error()));
  editor.update(
    () =>
      $getRoot().append($createParagraphNode().append($createTextNode('a'))),
    { discrete: true }
  );
  await Bun.sleep(20);
  composer.send();
  await Bun.sleep(20);
  expect(sent).toHaveLength(0);

  const [failed] = imageUploads(editor).list();
  imageUploads(editor).dismiss(failed?.key ?? '');
  await Bun.sleep(20);
  composer.send();
  await Bun.sleep(20);
  expect(sent[0]?.text).toBe('a');
});

test('a file in the text is waited for as well', async () => {
  const { editor, sent, composer } = host();
  const uploader = () => Bun.sleep(40).then(() => '/files/plan.pdf');
  const id = startUpload(editor, { file: plan, uploader, accept: fileSource });
  const told: boolean[] = [];
  subscribeToFiles(editor, () => told.push(hasUnstoredFiles(editor)));
  editor.update(
    () => {
      $getRoot().append($createFileNode({ src: '', name: plan.name }, id));
    },
    { discrete: true }
  );
  composer.send();
  await Bun.sleep(120);
  expect(sent).toHaveLength(0);
  // The send button hears both changes.
  expect(told[0]).toBe(true);
  expect(told.at(-1)).toBe(false);

  composer.send();
  await Bun.sleep(20);
  expect(JSON.stringify(sent[0]?.document)).toContain('/files/plan.pdf');
});
