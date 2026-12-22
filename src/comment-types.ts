export interface CommentEntry {
  id: string;
  author: string;
  content: string;
  timestamp: string;
  deleted?: boolean;
}

export interface CommentThread {
  id: string;
  quote: string;
  comments: CommentEntry[];
  createdAt: string;
  /** Set once somebody marked the thread as done. */
  resolved?: { author: string; timestamp: string };
}

let fallbackCounter = 0;

export function createEntityId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

function readEntry(value: unknown): CommentEntry | null {
  if (!value || typeof value !== 'object') return null;
  const entry = value as Record<string, unknown>;
  if (
    typeof entry.id !== 'string' ||
    !entry.id ||
    typeof entry.author !== 'string' ||
    typeof entry.timestamp !== 'string'
  )
    return null;
  const deleted = entry.deleted === true;
  if (!deleted && (typeof entry.content !== 'string' || !entry.content.trim()))
    return null;
  return {
    id: entry.id,
    author: entry.author,
    content: deleted || typeof entry.content !== 'string' ? '' : entry.content,
    timestamp: entry.timestamp,
    ...(deleted ? { deleted: true } : {}),
  };
}

function readResolved(value: unknown): CommentThread['resolved'] {
  if (!value || typeof value !== 'object') return undefined;
  const { author, timestamp } = value as Record<string, unknown>;
  return typeof author === 'string' && typeof timestamp === 'string'
    ? { author, timestamp }
    : undefined;
}

/** Normalizes stored or imported threads. Invalid data is discarded. */
export function readCommentThread(value: unknown): CommentThread | null {
  if (!value || typeof value !== 'object') return null;
  const thread = value as Record<string, unknown>;
  if (
    typeof thread.id !== 'string' ||
    !thread.id ||
    typeof thread.quote !== 'string' ||
    typeof thread.createdAt !== 'string' ||
    !Array.isArray(thread.comments)
  )
    return null;
  const comments = thread.comments
    .map(readEntry)
    .filter((entry): entry is CommentEntry => entry !== null);
  if (comments.length === 0) return null;
  const resolved = readResolved(thread.resolved);
  return {
    id: thread.id,
    quote: thread.quote,
    comments,
    createdAt: thread.createdAt,
    ...(resolved ? { resolved } : {}),
  };
}

export function makeCommentThread(input: {
  id?: string;
  content: string;
  quote: string;
  author?: string;
  timestamp?: string;
}): CommentThread {
  const timestamp = input.timestamp ?? new Date().toISOString();
  const author = input.author?.trim() || 'You';
  return {
    id: input.id ?? createEntityId('comment'),
    quote: input.quote,
    createdAt: timestamp,
    comments: [
      {
        id: createEntityId('reply'),
        author,
        content: input.content.trim(),
        timestamp,
      },
    ],
  };
}
