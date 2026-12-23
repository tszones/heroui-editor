import type { CommentThread } from '../comment-types.ts';
import { createEntityId } from '../entity-id.ts';
import { element } from '../migrate/nodes.ts';
import type { JsonNode } from '../migrate/types.ts';
import type { DocxReport } from './report.ts';
import { childrenOf, descendants, plainText, type XmlElement } from './xml.ts';

interface Comment {
  id: string;
  author: string;
  date: string;
  text: string;
  /** Ids of its paragraphs. Replies name the last one of their parent. */
  paragraphs: string[];
}

/** Word leaves out the time zone. Read as UTC, so every computer agrees. */
export function readDate(value: string | undefined): string {
  if (!value) return new Date(0).toISOString();
  const date = new Date(
    /(?:z|[+-]\d\d:?\d\d)$/i.test(value) ? value : value + 'Z'
  );
  return Number.isNaN(date.getTime())
    ? new Date(0).toISOString()
    : date.toISOString();
}

function readComments(root: XmlElement | undefined): Comment[] {
  return childrenOf(root, 'w:comment').map((item) => ({
    id: item.attributes['w:id'] ?? '',
    author: item.attributes['w:author']?.trim() || 'Unknown',
    date: readDate(item.attributes['w:date']),
    text: plainText(item),
    paragraphs: [...descendants(item)].flatMap(({ name, attributes }) =>
      name === 'w:p' && attributes['w14:paraId']
        ? [attributes['w14:paraId']]
        : []
    ),
  }));
}

const maxQuote = 2000;
/** Every mark is saved with its whole thread, so a few can fill gigabytes. */
const maxSaved = 50_000_000;

/** The comments of a document, as threads the editor can show. */
export class Comments {
  private readonly threads = new Map<string, CommentThread>();
  /** Replies share the marked text of the comment they answer. */
  private readonly replies = new Set<string>();
  private readonly used = new Set<CommentThread>();
  /** Letters in all marks so far. */
  private saved = 0;

  constructor(
    root: XmlElement | undefined,
    extended: XmlElement | undefined,
    private readonly report: DocxReport
  ) {
    const comments = readComments(root);
    const byParagraph = new Map(
      comments.flatMap((comment) =>
        comment.paragraphs.map((id) => [id, comment] as const)
      )
    );
    const extras = childrenOf(extended, 'w15:commentEx').map(
      ({ attributes }) => ({
        comment: byParagraph.get(attributes['w15:paraId'] ?? ''),
        parent: byParagraph.get(attributes['w15:paraIdParent'] ?? ''),
        done: /^(?:1|true)$/.test(attributes['w15:done'] ?? ''),
      })
    );
    const answers = new Map<Comment, Comment>();
    for (const { comment, parent } of extras)
      if (comment && parent && comment !== parent) {
        answers.set(comment, parent);
        this.replies.add(comment.id);
      }
    const finished = new Set(
      extras.flatMap(({ comment, done }) => (comment && done ? [comment] : []))
    );
    const threads = new Map<Comment, Comment[]>();
    for (const comment of comments) {
      const root = rootOf(comment, answers);
      const thread = threads.get(root) ?? [];
      threads.set(root, thread);
      if (comment.text) thread.push(comment);
    }
    for (const [comment, thread] of threads) {
      const last = thread.at(-1);
      if (!last) continue;
      this.threads.set(comment.id, {
        id: createEntityId('comment'),
        quote: '',
        createdAt: comment.date,
        comments: thread.map(({ author, date, text }) => ({
          id: createEntityId('reply'),
          author,
          content: text,
          timestamp: date,
        })),
        ...(finished.has(comment)
          ? { resolved: { author: last.author, timestamp: last.date } }
          : {}),
      });
    }
  }

  isReply(id: string) {
    return this.replies.has(id);
  }

  has(id: string) {
    return this.threads.has(id);
  }

  /** Marks text. The marks of one comment share their thread. */
  mark(id: string, children: JsonNode[], quote: string): JsonNode[] {
    const thread = this.threads.get(id) as CommentThread;
    this.saved += thread.comments.reduce(
      (sum, { author, content }) => sum + author.length + content.length + 200,
      maxQuote
    );
    if (this.saved > maxSaved) return children;
    this.used.add(thread);
    if (thread.quote.length < maxQuote)
      thread.quote = [thread.quote, quote]
        .filter(Boolean)
        .join(' ')
        .slice(0, maxQuote);
    return [{ ...element('heroui-comment-mark', children), thread }];
  }

  /** Call when all text was read. */
  reportUnused() {
    for (const thread of this.threads.values())
      if (!this.used.has(thread))
        for (const { author, content } of thread.comments)
          this.report.note(
            'comment removed',
            { author, text: content },
            'comments'
          );
  }
}

function rootOf(comment: Comment, answers: Map<Comment, Comment>): Comment {
  const seen = new Set<Comment>();
  let at = comment;
  for (;;) {
    const parent = answers.get(at);
    if (!parent || seen.has(at)) break;
    seen.add(at);
    at = parent;
  }
  // The next answer in a long row finds it at once. A circle ends here.
  answers.delete(at);
  for (const answer of seen) if (answer !== at) answers.set(answer, at);
  return at;
}
