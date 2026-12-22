import { describe, expect, test } from 'bun:test';
import { appendFileSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { run } from '../../doctor/cli.ts';
import {
  findColorOverrides,
  withoutStarterColors,
} from '../../doctor/color-overrides.ts';
import { parseCss } from '../../doctor/css.ts';
import { withStyleImports } from '../../doctor/style-imports.ts';
import { good, problemsIn, styles, write } from './sample.ts';

const { next = {} } = good;
const nextStarter = `@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}

body {
  background: var(--background);
}
`;
const own = `/* Ours: keep; this { comment */
@import url("https://fonts.example/css2?family=Inter;wght@400");
@import "heroui-editor/styles.css"; /* editor */
@import "tailwindcss";

:root { --brand: "a;b}c"; --accent: #123456; }
@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --brand: #fff;
  }
  .hero::after { content: "}"; }
}
@utility card { padding: 4px; }
.a{color:red}.b{color:blue}
`;

function project(css: string) {
  return write({ ...next, 'app/globals.css': css });
}
const doctor = (directory: string, ...words: string[]) =>
  run(['doctor', directory, '--lang', 'en', ...words], {});
const read = (directory: string) =>
  readFileSync(join(directory, 'app/globals.css'), 'utf8');

/** Lines without the ones a correction may move or remove. */
function ownLines(css: string) {
  return css
    .split('\n')
    .filter(
      (line) =>
        line.trim() &&
        !/tailwindcss|@heroui\/styles|heroui-editor|--background: #0a0a0a/.test(
          line
        )
    );
}

describe('reading CSS', () => {
  test('keeps strings, comments and nested blocks apart', () => {
    const { imports, rules } = parseCss(own);
    expect(imports.map(({ path }) => path)).toEqual([
      'https://fonts.example/css2?family=Inter;wght@400',
      'heroui-editor/styles.css',
      'tailwindcss',
    ]);
    expect(rules.map(({ prelude }) => prelude)).toEqual([
      ':root',
      '@media (prefers-color-scheme: dark)',
      ':root',
      '.hero::after',
      '@utility card',
      '.a',
      '.b',
    ]);
  });

  test('tells the colors of a starter from chosen ones', () => {
    const chosen = nextStarter.replace('#0a0a0a', '#101820');
    expect(
      findColorOverrides(chosen).map(({ name, line, starter }) => ({
        name,
        line,
        starter,
      }))
    ).toEqual([
      { name: '--background', line: 10, starter: false },
      { name: '--foreground', line: 11, starter: true },
    ]);
    expect(withoutStarterColors(chosen)).toContain('--background: #101820');
  });
});

describe('the imports', () => {
  test('are completed and sorted without touching the rest', () => {
    expect(withStyleImports('')).toBe(styles);
    expect(withStyleImports(styles)).toBe(styles);
    const fixed = withStyleImports(own);
    expect(ownLines(fixed)).toEqual(ownLines(own));
    expect(
      parseCss(fixed)
        .imports.slice(1)
        .map(({ path }) => path)
    ).toEqual(['tailwindcss', '@heroui/styles', 'heroui-editor/styles.css']);
  });

  test('take the comment behind them along', () => {
    expect(
      withStyleImports(
        '@import "heroui-editor/styles.css"; /* editor */\n@import "tailwindcss"; /* base */\na{}'
      )
    ).toBe(
      '@import "tailwindcss"; /* base */\n@import "@heroui/styles";\n@import "heroui-editor/styles.css"; /* editor */\na{}'
    );
  });

  test('keep options, line endings and @charset', () => {
    const css =
      '@charset "utf-8";\r\n@import "tailwindcss" source("../src");\r\na{}\r\n';
    expect(withStyleImports(css)).toBe(
      '@charset "utf-8";\r\n@import "tailwindcss" source("../src");\r\n@import "@heroui/styles";\r\n@import "heroui-editor/styles.css";\r\na{}\r\n'
    );
    expect(withStyleImports('@charset "utf-8";\na{}')).toBe(
      `@charset "utf-8";\n${styles}a{}`
    );
  });
});

describe('doctor --fix', () => {
  test('corrects the starter stylesheet, then takes it back', () => {
    const directory = project(nextStarter);
    const before = doctor(directory);
    expect(before.code).toBe(1);
    expect(read(directory)).toBe(nextStarter);
    const fixed = doctor(directory, '--fix');
    expect(fixed.output).toContain('-   10      --background: #0a0a0a;');
    expect(fixed.output).toContain('+    2  @import "@heroui/styles";');
    expect(fixed.code).toBe(0);
    expect(problemsIn(directory)).toEqual([]);
    expect(read(directory)).toBe(
      nextStarter
        .replace('@import "tailwindcss";\n', styles)
        .replace(/@media[\s\S]*?\n}\n\n/, '')
    );
    expect(doctor(directory, '--undo').code).toBe(0);
    expect(read(directory)).toBe(nextStarter);
    expect(doctor(directory, '--undo').output).toBe(
      'There is nothing to take back.'
    );
  });

  test('keeps every line of an old project', () => {
    const directory = project(own);
    doctor(directory, '--fix');
    expect(ownLines(read(directory))).toEqual(ownLines(own));
    expect(problemsIn(directory)).toEqual([]);
  });

  test('leaves colors alone that somebody chose or that pages rely on', () => {
    const chosen = nextStarter.replace('#0a0a0a', '#101820');
    const directory = project(chosen);
    expect(doctor(directory, '--fix').code).toBe(1);
    expect(read(directory)).toContain('--background: #101820;');
    expect(read(directory)).toContain('--foreground: #ededed;');
    const dark = write({
      ...next,
      'app/globals.css': nextStarter,
      'app/page.tsx': '<p className="text-black dark:text-white">Hi</p>',
    });
    doctor(dark, '--fix');
    expect(read(dark)).toContain('--background: #0a0a0a;');
  });

  test('does not undo over later edits', () => {
    const directory = project(nextStarter);
    doctor(directory, '--fix');
    appendFileSync(join(directory, 'app/globals.css'), '.new {}\n');
    const edited = read(directory);
    expect(doctor(directory, '--undo').code).toBe(2);
    expect(read(directory)).toBe(edited);
  });
});

describe('demo styles of a starter', () => {
  const starters = join(import.meta.dir, 'starters');
  for (const name of readdirSync(starters)) {
    const demo = readFileSync(join(starters, name), 'utf8');
    const ending = demo.trimEnd().split('\n').slice(-4).join('\n');
    test(`${name} is replaced while nobody edited it`, () => {
      const directory = project(`${styles}\n${demo}`);
      doctor(directory, '--fix');
      expect(read(directory)).toBe(styles);
      expect(doctor(directory, '--undo').code).toBe(0);
      expect(read(directory)).toBe(`${styles}\n${demo}`);
    });

    test(`${name} stays once it was edited or another file needs it`, () => {
      const edited = `${styles}\n${demo}\n.mine { color: red; }\n`;
      const directory = project(edited);
      doctor(directory, '--fix');
      expect(read(directory)).toContain('.mine { color: red; }');
      expect(read(directory)).toContain(ending);
      const shared = write({
        ...next,
        'app/globals.css': `${styles}\n${demo}`,
        'app/page.tsx': `import './page.css';\n`,
        'app/page.css': '.card { color: var(--text); }',
      });
      doctor(shared, '--fix');
      expect(read(shared)).toContain(ending);
    });
  }
});
