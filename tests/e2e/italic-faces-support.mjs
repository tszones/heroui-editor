import { assert, trackErrors } from './support.mjs';

const ITALIC_SPECS = [
  'italic 400 16px "Inter Variable"',
  'italic 500 16px "Inter Variable"',
  'italic 600 16px "Inter Variable"',
  'italic 400 16px "Geist Mono"',
  'italic 500 16px "Geist Mono"',
];

export const COPY = {
  en: {
    italic: 'Italic',
    formatting: 'Formatting',
    floating: 'Selection formatting',
    source: 'Markdown source',
    import: 'Import Markdown',
    export: 'Export Markdown',
  },
  'zh-CN': {
    italic: '斜体',
    formatting: '格式',
    floating: '选中文本格式',
    source: 'Markdown 原文',
    import: '导入 Markdown',
    export: '导出 Markdown',
  },
};

export async function openDocs(browser, spec, path, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: spec.width, height: spec.height },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.addInitScript(({ locale, preset, mode }) => {
    if (locale !== 'en') localStorage.setItem('heroui-editor-locale', locale);
    localStorage.setItem(
      'heroui-editor-theme',
      JSON.stringify({ preset, mode })
    );
  }, spec);
  await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' });
  await page
    .locator('[data-editor-frame] [contenteditable="true"]')
    .first()
    .waitFor({ timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  return { context, page, errors };
}

export async function readFaces(page) {
  return page.evaluate(async (specs) => {
    const loaded = {};
    for (const spec of specs) {
      const faces = await document.fonts.load(spec);
      loaded[spec] = {
        check: document.fonts.check(spec),
        count: faces.length,
        status: faces.map((face) => face.status),
        style: faces.map((face) => face.style),
      };
    }
    const root = getComputedStyle(document.documentElement);
    const italicFaces = [...document.fonts]
      .filter(
        (face) =>
          /Inter Variable|Geist Mono/.test(face.family) &&
          face.style === 'italic'
      )
      .map((face) => ({
        family: face.family,
        status: face.status,
      }));
    return {
      loaded,
      italicFaces,
      synthesis: root.fontSynthesis,
      synthesisStyle: root.fontSynthesisStyle,
      synthesisWeight: root.fontSynthesisWeight,
    };
  }, ITALIC_SPECS);
}

export function assertFaces(label, faces) {
  assert(
    faces.synthesisStyle === 'auto' && faces.synthesisWeight === 'none',
    `${label}: synthesis ${faces.synthesisStyle}/${faces.synthesisWeight} (${faces.synthesis})`
  );
  for (const spec of ITALIC_SPECS) {
    const face = faces.loaded[spec];
    assert(
      face?.check === true &&
        face.count > 0 &&
        face.status.every((status) => status === 'loaded') &&
        face.style.every((style) => style === 'italic'),
      `${label}: ${spec} not loaded ${JSON.stringify(face)}`
    );
  }
  assert(
    faces.italicFaces.some(
      (face) =>
        face.family.includes('Inter Variable') && face.status === 'loaded'
    ) &&
      faces.italicFaces.some(
        (face) => face.family.includes('Geist Mono') && face.status === 'loaded'
      ),
    `${label}: document.fonts missing a loaded italic face`
  );
}

async function measureSample(page, sample, fontStyle, family) {
  return page.evaluate(
    ({ sample, fontStyle, family }) => {
      const canvas = document.createElement('canvas');
      canvas.width = 280;
      canvas.height = 180;
      canvas.style.fontSynthesis = getComputedStyle(
        document.documentElement
      ).fontSynthesis;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return { delta: 0, rows: 0 };
      context.fillStyle = '#000';
      context.textBaseline = 'alphabetic';
      context.font = `${fontStyle} 80px ${family}`;
      context.fillText(sample, 24, 120);
      const image = context.getImageData(0, 0, canvas.width, canvas.height);
      const rows = [];
      for (let y = 0; y < canvas.height; y += 1) {
        let sum = 0;
        let count = 0;
        for (let x = 0; x < canvas.width; x += 1) {
          const alpha = image.data[(y * canvas.width + x) * 4 + 3] ?? 0;
          if (alpha > 40) {
            sum += x;
            count += 1;
          }
        }
        if (count > 2) rows.push(sum / count);
      }
      if (rows.length < 10) return { delta: 0, rows: rows.length };
      const take = Math.max(3, Math.ceil(rows.length * 0.18));
      const mean = (values) =>
        values.reduce((total, value) => total + value, 0) / values.length;
      return {
        delta: mean(rows.slice(0, take)) - mean(rows.slice(-take)),
        rows: rows.length,
      };
    },
    { sample, fontStyle, family }
  );
}

export async function assertSlant(page, label, sample, family) {
  const italic = await measureSample(page, sample, 'italic', family);
  const normal = await measureSample(page, sample, 'normal', family);
  assert(
    italic.rows >= 10 && normal.rows >= 10 && italic.delta > normal.delta + 2,
    `${label}: ${sample} is not visually italic ${JSON.stringify({ italic, normal })}`
  );
  return { italic, normal };
}

export async function editorFamily(page, example) {
  return page.evaluate((name) => {
    const root = document.querySelector(`[data-example="${name}"]`);
    const italic = root?.querySelector('em, span.italic, .italic');
    const code = root?.querySelector(
      '.heroui-code-block .italic, code .italic'
    );
    const read = (element) => {
      if (!element) return null;
      const style = getComputedStyle(element);
      return {
        fontStyle: style.fontStyle,
        fontFamily: style.fontFamily,
        text: element.textContent ?? '',
      };
    };
    return { prose: read(italic), comment: read(code) };
  }, example);
}

async function wordBox(root, text) {
  const editable = root.locator('[contenteditable="true"]').first();
  await editable.scrollIntoViewIfNeeded();
  const box = await editable.evaluate((element, sample) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      const value = node.textContent ?? '';
      const index = value.indexOf(sample);
      if (index >= 0) {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + sample.length);
        const rect = range.getBoundingClientRect();
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
      }
      node = walker.nextNode();
    }
    return null;
  }, text);
  assert(box && box.width > 0, `missing text ${text}`);
  return box;
}

export async function selectWord(page, root, text) {
  const box = await wordBox(root, text);
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(180);
}

export async function appendChinese(page, root) {
  const box = await wordBox(root, 'italic');
  await page.mouse.click(
    box.x + Math.max(box.width - 2, 1),
    box.y + box.height / 2
  );
  await page.keyboard.type('中文');
  await page.waitForTimeout(150);
  return root
    .locator('[contenteditable="true"] em', { hasText: '中文' })
    .first();
}
