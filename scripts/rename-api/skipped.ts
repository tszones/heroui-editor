/** These speak about the old names. */
const aboutOldNames =
  /(^|\/)(CHANGELOG\.md|deprecat[^/]*|rename-api([^/]*|\/[^/]*)|upgrade-[^/]*)$/;

/**
 * The paid editor's manual. Its text comes from the archive on sale, which is
 * written for the core version it names, so the names there are right as they are.
 */
const paidManual = /(^|\/)site\/(pro-manual|docs\/(zh-CN\/)?pro)\//;

/** Files that keep the names they have. */
export function keepsItsNames(path: string): boolean {
  const place = path.replaceAll('\\', '/');
  return aboutOldNames.test(place) || paidManual.test(place);
}
