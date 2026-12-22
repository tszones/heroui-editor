// Bundlers replace this expression, so production builds drop the check.
declare const process: { env: { NODE_ENV?: string } };

const help =
  'Run "npx heroui-editor doctor" to find the file and line, or see https://heroui-editor.tszones.com/docs/installation#fix-setup';
let reported = false;

export function missingStyles(read: (name: string) => string) {
  if (!read('--heroui-editor-styles'))
    return 'The editor styles are not loaded. Import "tailwindcss", "@heroui/styles" and "heroui-editor/styles.css" in a stylesheet that Tailwind CSS v4 processes.';
  if (!read('--accent') || !read('--surface'))
    return 'The HeroUI v3 styles are not loaded. Import "@heroui/styles" before "heroui-editor/styles.css".';
}

/** In development, name the missing setup step instead of showing a bare page. */
export function checkStyles() {
  if (process.env.NODE_ENV === 'production' || reported) return;
  // Development servers can attach stylesheets after the first render.
  const timer = setTimeout(() => {
    const root = getComputedStyle(document.documentElement);
    const problem = missingStyles((name) => root.getPropertyValue(name));
    if (!problem || reported) return;
    reported = true;
    console.error(`[heroui-editor] ${problem} ${help}`);
  }, 1500);
  return () => clearTimeout(timer);
}
