export type SiteNavItem = { href: string; label: string };

export function isCurrentNav(location: string, href: string) {
  return location === href || location.startsWith(href + '/');
}
