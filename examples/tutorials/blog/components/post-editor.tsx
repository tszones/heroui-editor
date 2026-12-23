'use client';

import { Button, Input } from '@heroui/react';
import { Editor, useSaveState } from 'heroui-editor';
import type { LexicalEditor } from 'heroui-editor/runtime';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { publishPost, savePost } from '../app/admin/actions';
import type { Draft } from '../lib/posts';
import { uploadImage } from '../lib/upload-image';

const messages = {
  saved: 'Saved',
  waiting: 'Saving…',
  saving: 'Saving…',
  failed: 'Not saved. Check your connection.',
};

export function PostEditor({ post }: { post: Draft }) {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [isLive, setIsLive] = useState(post.published_at !== null);
  const [note, setNote] = useState('');
  const title = useRef(post.title);

  // Saves one second after the last change.
  const { status, touch } = useSaveState(
    (draft) => savePost(post.id, title.current, draft),
    { editor }
  );

  async function publish() {
    if (!editor) return;
    setNote('Publishing…');
    try {
      const draft = editor.getEditorState().toJSON();
      await publishPost(post.id, title.current, draft);
      setIsLive(true);
      setNote('Published.');
    } catch {
      setNote('Could not publish. Try again.');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin" className="me-auto hover:underline">
          All posts
        </Link>
        <output className="text-sm text-muted">
          {note || messages[status]}
        </output>
        <Button onPress={publish}>
          {isLive ? 'Publish changes' : 'Publish'}
        </Button>
      </div>
      <Input
        aria-label="Title"
        placeholder="Title"
        defaultValue={post.title}
        onChange={(event) => {
          title.current = event.target.value;
          setNote('');
          touch();
        }}
      />
      <Editor
        aria-label="Post"
        placeholder="Write something, or paste a picture"
        className="min-h-96"
        defaultValue={post.draft}
        uploadImage={uploadImage}
        onChange={() => setNote('')}
        onEditorReady={setEditor}
      />
    </div>
  );
}
