import {
  DocxError,
  type DocxErrorCode,
  type DocxFeature,
  type DocxInput,
  type DocxNote,
  type DocxOptions,
  type DocxResult,
  fromDocx,
} from 'heroui-editor/docx';
import { type WordFilesOptions, wordFiles } from 'heroui-editor/word';
import {
  openZip,
  type ZipEntry,
  ZipError,
  type ZipErrorCode,
  type ZipLimits,
  type ZipReader,
} from 'heroui-editor/zip';
import { save, show } from './your-app.ts';

// #region wordFiles WordFilesOptions
const options: WordFilesOptions = {
  changes: 'suggest',
  onOpen: ({ notes }, file) => show(`${file.name}: ${notes.length} notes`),
};
export const extensions = [wordFiles(options)];
// #endregion

export async function readFiles(file: File) {
  // #region fromDocx DocxOptions DocxResult DocxInput
  const options: DocxOptions = { changes: 'suggest' };
  const input: DocxInput = file;
  const result: DocxResult = await fromDocx(input, options);
  save(result.state);
  // #endregion
  // #region DocxNote DocxFeature
  const lost: DocxFeature[] = ['chart', 'image'];
  const notes: DocxNote[] = result.notes.filter(({ feature }) =>
    lost.includes(feature)
  );
  show(notes.map(({ message, at }) => `${message} (${at.join(', ')})`));
  // #endregion
  // #region DocxError DocxErrorCode
  const sentences: Partial<Record<DocxErrorCode, string>> = {
    encrypted: 'Remove the password in Word and try again.',
  };
  try {
    await fromDocx(file);
  } catch (error) {
    if (!(error instanceof DocxError)) throw error;
    show(sentences[error.code] ?? error.message);
  }
  // #endregion
}

export async function unpack(file: File) {
  // #region openZip ZipReader ZipLimits ZipEntry
  const limits: ZipLimits = { maxFiles: 5000, maxFileSize: 20_000_000 };
  const archive: ZipReader = await openZip(file, limits);
  const pages: ZipEntry[] = archive.files.filter(({ name }) =>
    name.endsWith('.md')
  );
  for (const { name } of pages) {
    const bytes = await archive.read(name);
    if (bytes) show(new TextDecoder().decode(bytes));
  }
  // #endregion
  // #region ZipError ZipErrorCode
  const known: ZipErrorCode[] = ['encrypted', 'too-large'];
  try {
    await openZip(file);
  } catch (error) {
    if (error instanceof ZipError && known.includes(error.code))
      show(error.message);
    else throw error;
  }
  // #endregion
}
