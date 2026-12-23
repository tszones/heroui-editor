const office = 'schemas.openxmlformats.org';
const strict = 'purl.oclc.org/ooxml';
const microsoft = 'schemas.microsoft.com/office';

const prefixes = new Map(
  Object.entries({
    [`${office}/wordprocessingml/2006/main`]: 'w',
    [`${strict}/wordprocessingml/main`]: 'w',
    [`${office}/officeDocument/2006/relationships`]: 'r',
    [`${strict}/officeDocument/relationships`]: 'r',
    [`${office}/package/2006/relationships`]: 'rel',
    [`${office}/drawingml/2006/main`]: 'a',
    [`${strict}/drawingml/main`]: 'a',
    [`${office}/drawingml/2006/wordprocessingDrawing`]: 'wp',
    [`${strict}/drawingml/wordprocessingDrawing`]: 'wp',
    [`${office}/drawingml/2006/picture`]: 'pic',
    [`${strict}/drawingml/picture`]: 'pic',
    [`${office}/drawingml/2006/chart`]: 'c',
    [`${strict}/drawingml/chart`]: 'c',
    [`${office}/drawingml/2006/diagram`]: 'dgm',
    [`${strict}/drawingml/diagram`]: 'dgm',
    [`${office}/officeDocument/2006/math`]: 'm',
    [`${strict}/officeDocument/math`]: 'm',
    [`${office}/markup-compatibility/2006`]: 'mc',
    [`${microsoft}/word/2010/wordprocessingShape`]: 'wps',
    [`${microsoft}/word/2010/wordprocessingGroup`]: 'wpg',
    [`${microsoft}/word/2010/wordprocessingDrawing`]: 'wp14',
    [`${microsoft}/word/2010/wordml`]: 'w14',
    [`${microsoft}/word/2012/wordml`]: 'w15',
    'schemas-microsoft-com:vml': 'v',
    'schemas-microsoft-com:office:office': 'o',
    'www.w3.org/XML/1998/namespace': 'xml',
  })
);

/** The prefix everybody uses for a namespace, or `?` for one we never read. */
export const canonicalPrefix = (uri: string) =>
  prefixes.get(uri.replace(/^(?:https?:\/\/|urn:)/, '')) ?? '?';
