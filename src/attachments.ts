import type { AttachmentUploader } from './use-attachments.ts';

export type AttachmentStatus = 'uploading' | 'done' | 'failed';
/** Why a file cannot be sent. */
export type AttachmentProblem = 'type' | 'size' | 'upload';

/** A file that travels next to the text instead of inside it. */
export interface Attachment {
  id: string;
  file: File;
  name: string;
  /** Bytes. */
  size: number;
  /** Local address of a picture, for a thumbnail. */
  preview?: string;
  status: AttachmentStatus;
  problem?: AttachmentProblem;
  /** From 0 to 1, or undefined while the upload has not told. */
  progress?: number;
  /** What `upload` returned. */
  url?: string;
}

export interface AttachmentOptions {
  /** Stores a file and returns its address. Without it, `file` is all you get. */
  upload?: AttachmentUploader;
  /** Same format as the `accept` attribute of a file input. */
  accept?: string;
  /** Bytes per file. */
  maxSize?: number;
}

function matches({ type, name }: File, accept: string): boolean {
  return accept.split(',').some((entry) => {
    const rule = entry.trim().toLowerCase();
    if (rule.startsWith('.')) return name.toLowerCase().endsWith(rule);
    if (rule === '*/*' || rule === '*') return true;
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

/** Pictures the browser can draw; the rest shows a name. */
const drawable = /^image\/(png|jpe?g|gif|webp|avif|svg\+xml)$/;

/** The files of one composer. Several uploads run at once, order stays. */
export class AttachmentStore {
  private items: readonly Attachment[] = [];
  private requests = new Map<string, AbortController>();
  private listeners = new Set<() => void>();
  private count = 0;

  constructor(public options: AttachmentOptions) {}

  getSnapshot = () => this.items;

  subscribe = (notify: () => void) => {
    this.listeners.add(notify);
    return () => {
      this.listeners.delete(notify);
    };
  };

  add = (files: Iterable<File>) => {
    const added = Array.from(files, (file): Attachment => {
      this.count += 1;
      const problem = this.problemOf(file);
      return {
        id: `attachment-${this.count}`,
        file,
        name: file.name,
        size: file.size,
        preview: drawable.test(file.type)
          ? URL.createObjectURL(file)
          : undefined,
        status: problem ? 'failed' : this.options.upload ? 'uploading' : 'done',
        problem,
      };
    });
    this.publish([...this.items, ...added]);
    for (const { id, status } of added)
      if (status === 'uploading') void this.run(id);
  };

  remove = (id: string) => {
    this.stop(id);
    const gone = this.items.find((item) => item.id === id);
    if (gone?.preview) URL.revokeObjectURL(gone.preview);
    this.publish(this.items.filter((item) => item.id !== id));
  };

  retry = (id: string) => {
    this.change(id, { status: 'uploading', problem: undefined, progress: 0 });
    void this.run(id);
  };

  /** Hands the files over; their previews keep working for whoever has them. */
  take = (): readonly Attachment[] => {
    const taken = this.items;
    this.publish([]);
    return taken;
  };

  /** Brings back what `take` handed over, before anything added since. */
  giveBack = (items: readonly Attachment[]) =>
    this.publish([...items, ...this.items]);

  private problemOf(file: File): AttachmentProblem | undefined {
    const { accept, maxSize } = this.options;
    if (accept && !matches(file, accept)) return 'type';
    if (maxSize !== undefined && file.size > maxSize) return 'size';
    return undefined;
  }

  private stop(id: string) {
    this.requests.get(id)?.abort();
    this.requests.delete(id);
  }

  private async run(id: string) {
    const item = this.items.find((candidate) => candidate.id === id);
    const { upload } = this.options;
    if (!item || !upload) return;
    this.stop(id);
    const request = new AbortController();
    const { signal } = request;
    this.requests.set(id, request);
    const onProgress = (progress: number) => {
      if (!signal.aborted)
        this.change(id, { progress: Math.max(0, Math.min(1, progress)) });
    };
    try {
      const url = await upload(item.file, signal, onProgress);
      if (!signal.aborted)
        this.change(id, { status: 'done', progress: 1, url });
    } catch {
      if (!signal.aborted)
        this.change(id, { status: 'failed', problem: 'upload' });
    } finally {
      if (this.requests.get(id) === request) this.requests.delete(id);
    }
  }

  private change(id: string, change: Partial<Attachment>) {
    this.publish(
      this.items.map((item) => (item.id === id ? { ...item, ...change } : item))
    );
  }

  private publish(next: readonly Attachment[]) {
    this.items = next;
    for (const notify of this.listeners) notify();
  }
}
