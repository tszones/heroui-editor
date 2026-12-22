import { expect, test } from 'bun:test';
import {
  $getRoot,
  HISTORY_PUSH_TAG,
  type SerializedEditorState,
} from 'lexical';
import { registerDocumentChanges } from '../src/editor-changes.ts';
import { $createFileNode } from '../src/file-node.tsx';
import { fileSource } from '../src/file-source.ts';
import { $createImageNode } from '../src/image-node.tsx';
import { pendingImageSource } from '../src/image-source.ts';
import { imageUploads } from '../src/image-upload.ts';
import { SaveStore } from '../src/save-state.ts';
import { startUpload } from '../src/upload-store.ts';
import { fullEditor } from './reader-editor.ts';

const file = new File(['12345'], 'plan.pdf', { type: 'application/pdf' });
const photo = new File(['12345'], 'cat.png', { type: 'image/png' });

/** Slower than the pause after which the document is saved. */
const slowly = (url: string) => () => Bun.sleep(60).then(() => url);

/** What a host has stored, once by saving and once by listening. */
function host() {
  const editor = fullEditor();
  editor.update(() => $getRoot().selectEnd(), { discrete: true });
  const stored: Record<string, SerializedEditorState | undefined> = {};
  registerDocumentChanges(editor, () => (state) => {
    stored.onChange = state;
  });
  const store = new SaveStore(editor);
  store.options = {
    delay: 5,
    save: (state) => {
      stored.save = state;
    },
  };
  store.subscribe(() => {});
  return { editor, stored };
}

for (const way of ['onChange', 'save'])
  test(`${way} gets the address of an uploaded file`, async () => {
    const { editor, stored } = host();
    const uploader = slowly('/files/plan.pdf');
    const id = startUpload(editor, { file, uploader, accept: fileSource });
    editor.update(
      () => {
        $getRoot().append($createFileNode({ src: '', name: file.name }, id));
      },
      { discrete: true, tag: HISTORY_PUSH_TAG }
    );
    await Bun.sleep(150);
    expect(JSON.stringify(editor.getEditorState())).toContain('plan.pdf"');
    expect(JSON.stringify(stored[way])).toContain('/files/plan.pdf');
  });

for (const way of ['onChange', 'save'])
  test(`${way} gets the address of an uploaded image`, async () => {
    const { editor, stored } = host();
    editor.update(
      () => {
        const image = $createImageNode({
          src: pendingImageSource,
          altText: '',
        });
        $getRoot().append(image);
        const upload = slowly('/images/cat.png');
        imageUploads(editor).start(image.getKey(), photo, upload, false);
      },
      { discrete: true, tag: HISTORY_PUSH_TAG }
    );
    await Bun.sleep(150);
    expect(JSON.stringify(editor.getEditorState())).toContain(
      '/images/cat.png'
    );
    expect(JSON.stringify(stored[way])).toContain('/images/cat.png');
  });
