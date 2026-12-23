import { type ProjectFiles, startFile } from './project-files.ts';

/** https://developer.stackblitz.com/platform/api/post-api */
const address = `https://stackblitz.com/run?file=${encodeURIComponent(startFile)}`;

function field(name: string, value: string) {
  const input = document.createElement('textarea');
  input.name = name;
  input.value = value;
  return input;
}

/** Sends the files along with the click. Nothing is stored on this site. */
export async function openInStackBlitz(
  title: string,
  load: () => Promise<ProjectFiles>
) {
  // Browsers only open a tab during the click, and the files come after it.
  const name = `stackblitz-${Date.now()}`;
  const tab = window.open('', name);
  try {
    const files = await load();
    const form = document.createElement('form');
    form.method = 'post';
    form.action = address;
    form.target = name;
    form.hidden = true;
    form.append(
      field('project[title]', title),
      field('project[description]', 'https://heroui-editor.tszones.com'),
      field('project[template]', 'node'),
      ...Object.entries(files).map(([path, text]) =>
        field(`project[files][${path}]`, text)
      )
    );
    document.body.append(form);
    form.submit();
    form.remove();
    if (tab) tab.opener = null;
  } catch (error) {
    tab?.close();
    throw error;
  }
}
