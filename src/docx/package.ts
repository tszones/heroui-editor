import { openZip, type ZipEntry, ZipError, type ZipReader } from '../zip.ts';
import { DocxError } from './errors.ts';
import { shortUrl } from './fields.ts';
import type { Pace } from './pace.ts';
import { childrenOf, type XmlElement } from './xml.ts';
import { decodeXml, parseXml } from './xml-parse.ts';

export type DocxInput = Blob | ArrayBuffer | Uint8Array;

export interface Relation {
  /** The last part of the type, such as `image` or `hyperlink`. */
  kind: string;
  /** A part of the file, or an address when it is external. */
  target: string;
  external: boolean;
}

export type Relations = ReadonlyMap<string, Relation>;

const mb = 1024 * 1024;
/** Text of thousands of pages. More than this only comes from an attack. */
const maxText = 80 * mb;
/** Many relations can name the same part, and each is read again. */
const maxRead = 2 * maxText;

const starts = (bytes: Uint8Array, mark: readonly number[]) =>
  mark.every((byte, index) => bytes[index] === byte);

/** Word 97 to 2003, and every document with a password, use this container. */
const oldContainer = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];

/** The container lists its streams by name, in UTF-16. */
function namesStream(bytes: Uint8Array, name: string): boolean {
  const wide = Array.from(name).flatMap((letter) => [letter.charCodeAt(0), 0]);
  for (
    let at = bytes.indexOf(wide[0]);
    at >= 0;
    at = bytes.indexOf(wide[0], at + 1)
  )
    if (wide.every((byte, index) => bytes[at + index] === byte)) return true;
  return false;
}

/** Says what is wrong in the words of a document, not of an archive. */
function explain(error: unknown): never {
  if (!(error instanceof ZipError)) throw error;
  if (error.code === 'encrypted') throw new DocxError('encrypted');
  if (error.code === 'too-large') throw new DocxError('too-large');
  if (error.code === 'not-zip') throw new DocxError('not-docx');
  throw new DocxError('damaged', error.message);
}

async function openArchive(input: Blob, maxSize: number): Promise<ZipReader> {
  if (input.size > maxSize) throw new DocxError('too-large');
  const head = new Uint8Array(await input.slice(0, 8).arrayBuffer());
  if (starts(head, oldContainer)) {
    const bytes = new Uint8Array(await input.arrayBuffer());
    throw new DocxError(
      namesStream(bytes, 'EncryptedPackage')
        ? 'encrypted'
        : namesStream(bytes, 'WordDocument')
          ? 'old-word'
          : 'not-docx'
    );
  }
  return openZip(input, { maxSize });
}

/** Word ignores the case of part names. */
const partKey = (name: string) => name.replace(/^\/+/, '').toLowerCase();

/** `../media/a.png` seen from `word/document.xml`. */
function resolvePart(from: string, target: string): string {
  const path = target.startsWith('/')
    ? []
    : from.split('/').slice(0, -1).filter(Boolean);
  for (const step of target.split('/')) {
    if (step === '..') path.pop();
    else if (step && step !== '.') path.push(step);
  }
  return path.join('/');
}

/** The parts of a .docx file and how they refer to each other. */
export class DocxPackage {
  /** Where the text is, usually `word/document.xml`. */
  mainPart = '';

  private readonly files: Map<string, ZipEntry>;
  private read = 0;

  private constructor(
    private readonly zip: ZipReader,
    readonly pace: Pace
  ) {
    this.files = new Map(
      zip.files.map((entry) => [partKey(entry.name), entry])
    );
  }

  static async open(
    input: DocxInput,
    pace: Pace,
    maxSize = 256 * mb
  ): Promise<DocxPackage> {
    // A Blob is a copy, so the caller may change its buffer while we rest.
    const source =
      input instanceof Blob ? input : new Blob([new Uint8Array(input)]);
    const zip = await openArchive(source, maxSize).catch(explain);
    const file = new DocxPackage(zip, pace);
    const roots = await file.relations('');
    const main = [...roots.values()].find(
      ({ kind, external }) => kind === 'officeDocument' && !external
    );
    if (!main || !file.files.has(partKey(main.target)))
      throw new DocxError('not-docx');
    file.mainPart = main.target;
    return file;
  }

  async xml(part: string): Promise<XmlElement | undefined> {
    const size = this.files.get(partKey(part))?.size ?? 0;
    this.read += size;
    if (size > maxText || this.read > maxRead) throw new DocxError('too-large');
    const bytes = await this.bytes(part);
    return bytes ? parseXml(decodeXml(bytes), this.pace) : undefined;
  }

  async bytes(part: string): Promise<Uint8Array<ArrayBuffer> | null> {
    const entry = this.files.get(partKey(part));
    return entry ? this.zip.read(entry.name).catch(explain) : null;
  }

  async relations(part: string): Promise<Relations> {
    const cut = part.lastIndexOf('/') + 1;
    const root = await this.xml(
      `${part.slice(0, cut)}_rels/${part.slice(cut)}.rels`
    );
    const found = new Map<string, Relation>();
    for (const { attributes } of childrenOf(root, 'rel:Relationship')) {
      const { Id, Type = '', Target = '', TargetMode } = attributes;
      if (!Id) continue;
      const external = TargetMode === 'External';
      found.set(Id, {
        kind: Type.slice(Type.lastIndexOf('/') + 1),
        target: external ? shortUrl(Target) : this.nameOf(part, Target),
        external,
      });
    }
    return found;
  }

  /** One name for a part, however a relation writes it. */
  private nameOf(from: string, target: string): string {
    const name = resolvePart(from, decodeTarget(target));
    return this.files.get(partKey(name))?.name ?? name.slice(0, 1000);
  }

  /** A part the main document has one of, such as `styles`. */
  async related(relations: Relations, kind: string) {
    const found = [...relations.values()].find(
      (relation) => relation.kind === kind && !relation.external
    );
    return found ? this.xml(found.target) : undefined;
  }
}

function decodeTarget(target: string): string {
  try {
    return decodeURIComponent(target);
  } catch {
    return target;
  }
}
