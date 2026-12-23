import { divider } from '../migrate/nodes.ts';
import type { JsonNode } from '../migrate/types.ts';
import { normalizeUrl } from '../url-policy.ts';
import type { DocxContext } from './context.ts';
import type { PictureLook } from './images.ts';
import { child, find, pick, type XmlElement } from './xml.ts';

/** English Metric Units: Word measures drawings in these. */
const emuPerPixel = 9525;

export interface Drawn {
  blocks: JsonNode[];
  /** The contents of text boxes, as they are in the file. */
  boxes: XmlElement[];
}

interface Frame {
  context: DocxContext;
  at: string;
  room: number;
  look: Pick<PictureLook, 'alt' | 'align' | 'link'>;
  width?: number;
  height?: number;
  drawn: Drawn;
}

const pixels = (value: string | undefined) => {
  const size = Number(value) / emuPerPixel;
  return size > 0 ? size : undefined;
};

function cropped(blip: XmlElement | undefined): boolean {
  const crop = child(blip, 'a:srcRect')?.attributes ?? {};
  return ['l', 't', 'r', 'b'].some(
    (side) => Math.abs(Number(crop[side] ?? 0)) > 500
  );
}

function addPicture(
  frame: Frame,
  id: string | undefined,
  size: { width?: number; height?: number }
) {
  const { context, at, room, look, drawn } = frame;
  const node = context.pictures.show(
    id,
    context.relations,
    { ...look, ...size, room },
    at
  );
  if (node) drawn.blocks.push(node);
  return node;
}

function readPicture(picture: XmlElement, frame: Frame, isAlone: boolean) {
  const fill = child(picture, 'pic:blipFill');
  const blip = child(fill, 'a:blip')?.attributes;
  const own = find(child(picture, 'pic:spPr'), 'a:ext')?.attributes;
  const size = isAlone
    ? { width: frame.width, height: frame.height }
    : { width: pixels(own?.cx), height: pixels(own?.cy) };
  const node = addPicture(frame, blip?.['r:embed'] ?? blip?.['r:link'], size);
  if (node && cropped(fill))
    frame.context.report.note('image changed', { cropped: true }, frame.at);
}

function count(element: XmlElement, name: string): number {
  return element.children.reduce(
    (sum, item) => sum + (item.name === name ? 1 : count(item, name)),
    0
  );
}

function walk(element: XmlElement, frame: Frame, isAlone: boolean) {
  const { context, at, drawn } = frame;
  for (const item of element.children) {
    switch (item.name) {
      case 'pic:pic':
        readPicture(item, frame, isAlone);
        break;
      case 'w:txbxContent':
        drawn.boxes.push(item);
        break;
      case 'c:chart':
        context.report.note('chart removed', { name: frame.look.alt }, at);
        break;
      case 'dgm:relIds':
        context.report.note(
          'embedded-object removed',
          { kind: 'SmartArt', name: frame.look.alt },
          at
        );
        break;
      default:
        walk(item, frame, isAlone);
    }
  }
}

/** Word writes a file name here when nobody described the picture. */
function altOf(properties: XmlElement | undefined): string {
  const { descr = '', title = '' } = properties?.attributes ?? {};
  return (descr || title).trim();
}

function linkOf(
  properties: XmlElement | undefined,
  { relations }: DocxContext
): string | undefined {
  const id = child(properties, 'a:hlinkClick')?.attributes['r:id'];
  const relation = id ? relations.get(id) : undefined;
  return relation?.external && /^[a-z][a-z\d+.-]*:/i.test(relation.target)
    ? normalizeUrl(relation.target) || undefined
    : undefined;
}

const sides: Record<string, PictureLook['align']> = {
  center: 'center',
  right: 'end',
  outside: 'end',
};

/** Lines, arrows, seals and empty boxes drawn with Word's own shapes. */
const isOnlyShape = (box: XmlElement) =>
  Boolean(find(box, 'wps:wsp')) &&
  !['pic:pic', 'w:txbxContent', 'c:chart', 'dgm:relIds'].some((name) =>
    find(box, name)
  );

const oldShapes = ['shape', 'rect', 'roundrect', 'oval', 'line', 'polyline'];

/** `w:drawing`: pictures, text boxes and charts since Word 2007. */
export function readDrawing(
  element: XmlElement,
  context: DocxContext,
  place: { at: string; room: number; align?: PictureLook['align'] }
): Drawn {
  const drawn: Drawn = { blocks: [], boxes: [] };
  for (const box of element.children) {
    if (isOnlyShape(box)) {
      const { name = '' } = child(box, 'wp:docPr')?.attributes ?? {};
      context.report.note('shape removed', { name }, place.at);
      continue;
    }
    const extent = child(box, 'wp:extent')?.attributes;
    const properties = child(box, 'wp:docPr');
    const side = child(child(box, 'wp:positionH'), 'wp:align')?.text.trim();
    walk(
      box,
      {
        context,
        at: place.at,
        room: place.room,
        look: {
          alt: altOf(properties),
          align: box.name === 'wp:anchor' ? pick(sides, side) : place.align,
          link: linkOf(properties, context),
        },
        width: pixels(extent?.cx),
        height: pixels(extent?.cy),
        drawn,
      },
      count(box, 'pic:pic') === 1
    );
  }
  return drawn;
}

const unitPixels: Record<string, number> = {
  pt: 4 / 3,
  in: 96,
  cm: 96 / 2.54,
  mm: 96 / 25.4,
  px: 1,
};

function styleSize(style: string | undefined, name: string) {
  const match = new RegExp(
    `(?:^|;)\\s*${name}\\s*:\\s*([\\d.]+)(pt|in|cm|mm|px)`,
    'i'
  ).exec(style ?? '');
  return match
    ? Number(match[1]) * unitPixels[match[2].toLowerCase()]
    : undefined;
}

/** `w:pict` and `w:object`: how older versions, and WPS, save drawings. */
export function readOldDrawing(
  element: XmlElement,
  context: DocxContext,
  place: { at: string; room: number; align?: PictureLook['align'] }
): Drawn {
  const drawn: Drawn = { blocks: [], boxes: [] };
  const { at, room, align } = place;
  const walkOld = (parent: XmlElement, style?: string, alt = '') => {
    for (const item of parent.children) {
      const { attributes, name } = item;
      if (name === 'v:imagedata')
        addPicture(
          {
            context,
            at,
            room,
            look: { alt: attributes['o:title'] || alt, align },
            drawn,
          },
          attributes['r:id'],
          {
            width: styleSize(style, 'width'),
            height: styleSize(style, 'height'),
          }
        );
      else if (name === 'w:txbxContent') drawn.boxes.push(item);
      else if (/^(?:t|1|true)$/.test(attributes['o:hr'] ?? ''))
        drawn.blocks.push(divider());
      else walkOld(item, attributes.style ?? style, attributes.alt ?? alt);
    }
  };
  walkOld(element);
  const object = find(element, 'o:OLEObject') ?? child(element, 'w:control');
  if (
    !object &&
    !drawn.blocks.length &&
    !drawn.boxes.length &&
    !find(element, 'v:imagedata') &&
    oldShapes.some((name) => find(element, 'v:' + name))
  )
    context.report.note('shape removed', { name: '' }, at);
  if (object)
    context.report.note(
      drawn.blocks.length
        ? 'embedded-object changed'
        : 'embedded-object removed',
      { kind: object.attributes.ProgID ?? object.attributes['w:name'] ?? '' },
      at
    );
  return drawn;
}
