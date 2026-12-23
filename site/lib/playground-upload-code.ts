import type { PlaygroundConfig } from './playground-config.ts';

function imageHelper(config: PlaygroundConfig): string[] {
  if (config.imageUploadTarget === 'hosted') {
    return [
      '',
      'const uploadHostedImage: ImageUploader = async (file, signal) => {',
      '  const body = new FormData();',
      "  body.append('file', file);",
      "  const response = await fetch('/api/media', {",
      "    method: 'POST',",
      '    body,',
      "    credentials: 'include',",
      '    signal,',
      '  });',
      '  if (!response.ok) throw new Error("Upload failed (" + response.status + ")");',
      '  const data = (await response.json()) as { url: string };',
      '  return data.url;',
      '};',
    ];
  }
  return [
    '',
    'const readLocalImage: ImageUploader = (file, signal) => {',
    '  if (file.size > 2 * 1024 * 1024)',
    "    return Promise.reject(new Error('Choose an image up to 2 MB.'));",
    '  if (signal.aborted) return Promise.reject(signal.reason);',
    '  return new Promise((resolve, reject) => {',
    '    const reader = new FileReader();',
    '    const abort = () => reader.abort();',
    "    signal.addEventListener('abort', abort, { once: true });",
    '    reader.onloadend = () => {',
    "      signal.removeEventListener('abort', abort);",
    "      if (typeof reader.result === 'string') resolve(reader.result);",
    '      else reject(reader.error ?? signal.reason);',
    '    };',
    '    reader.readAsDataURL(file);',
    '  });',
    '};',
  ];
}

const fileHelper = [
  '',
  'const readLocalFile: FileUploader = (file, signal, onProgress) =>',
  '  new Promise((resolve, reject) => {',
  '    const reader = new FileReader();',
  "    signal.addEventListener('abort', () => reader.abort(), { once: true });",
  '    reader.onprogress = ({ loaded, total }) => onProgress(loaded / total);',
  '    reader.onloadend = () => {',
  "      if (typeof reader.result === 'string') resolve(reader.result);",
  '      else reject(reader.error ?? signal.reason);',
  '    };',
  "    const type = file.type.startsWith('video/')",
  '      ? file.type',
  "      : 'application/octet-stream';",
  '    reader.readAsDataURL(new Blob([file], { type }));',
  '  });',
];

/** The upload functions the copied code needs. */
export function uploadHelpers(config: PlaygroundConfig): string[] {
  return [
    ...(config.uploadImage ? imageHelper(config) : []),
    ...(config.uploadFile ? fileHelper : []),
  ];
}

/** The people and phrases the copied code suggests. */
export function valueDeclarations(props: string[]): string[] {
  const lines: string[] = [];
  if (props.includes('mentions={people}')) {
    lines.push(
      'const people = [',
      "  { id: 'design', name: 'Mina' },",
      "  { id: 'engineering', name: 'Leo' },",
      '];'
    );
  }
  if (props.includes('completions={phrases}')) {
    lines.push("const phrases = ['release notes', 'release checklist'];");
  }
  return lines.length > 0 ? ['', ...lines] : [];
}
