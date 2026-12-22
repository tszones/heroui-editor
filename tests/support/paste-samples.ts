import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '../fixtures/paste');

export interface PasteSample {
  source: string;
  name: string;
  /** Clipboard formats, as the source application writes them. */
  data: Record<string, string>;
}

const read = (path: string) => readFileSync(path, 'utf8');

/** Every sample on disk. A new file is picked up without a list to update. */
export function pasteSamples(): PasteSample[] {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'expected')
    .flatMap(({ name: source }) =>
      readdirSync(join(root, source)).flatMap((file): PasteSample[] => {
        const [name = '', kind] = file.split('.');
        const plain = join(root, source, `${name}.plain.txt`);
        const rtf = join(root, source, `${name}.rtf.txt`);
        if (kind === 'html') {
          return [
            {
              source,
              name,
              data: {
                'text/html': read(join(root, source, file)),
                'text/plain': existsSync(plain) ? read(plain) : '',
                'text/rtf': existsSync(rtf) ? read(rtf) : '',
              },
            },
          ];
        }
        const alone =
          kind === 'md' ||
          (kind === 'plain' &&
            !existsSync(join(root, source, `${name}.html.txt`)));
        return alone
          ? [
              {
                source,
                name,
                data: { 'text/plain': read(join(root, source, file)) },
              },
            ]
          : [];
      })
    )
    .sort((a, b) =>
      `${a.source}/${a.name}`.localeCompare(`${b.source}/${b.name}`)
    );
}

/** A source can have its own expectation when it cannot carry something. */
export function expectedOutline({ source, name }: PasteSample): string | null {
  for (const path of [
    join(root, 'expected', source, `${name}.txt`),
    join(root, 'expected', `${name}.txt`),
  ])
    if (existsSync(path)) return read(path).trimEnd();
  return null;
}
