'use client';

import { Editor } from 'heroui-editor';
import { uploadImage } from '../../lib/upload-image';

export default function ImagesPage() {
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <Editor aria-label="Post" className="h-96" uploadImage={uploadImage} />
    </main>
  );
}
