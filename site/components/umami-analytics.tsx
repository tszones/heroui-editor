import { isVisitor } from '../lib/visits.ts';

export type UmamiAnalyticsProps = {
  scriptUrl?: string;
  websiteId?: string;
  production?: boolean;
  visitor?: boolean;
};

function nonEmpty(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export function umamiConfig(
  scriptUrl: unknown,
  websiteId: unknown,
  production: boolean
) {
  if (!production) return null;
  const src = nonEmpty(scriptUrl);
  const id = nonEmpty(websiteId);
  if (!src || !id) return null;
  return { scriptUrl: src, websiteId: id };
}

/**
 * Renders the Umami tracking script only in production builds where both
 * public Vite values are configured. Prerendered pages leave it out: it would
 * run before `startVisits` and send the parameters of the address, count
 * automated browsers and miss `?stats=off`.
 */
export function UmamiAnalytics({
  scriptUrl = import.meta.env.VITE_UMAMI_SCRIPT,
  websiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID,
  production = import.meta.env.PROD,
  visitor = typeof window !== 'undefined' && isVisitor(),
}: UmamiAnalyticsProps) {
  const config = umamiConfig(scriptUrl, websiteId, production && visitor);
  if (!config) return null;
  return (
    <script
      async
      // One-time account links carry their token in the hash.
      data-exclude-hash="true"
      // Drops the parameters of an address, see `visits.ts`.
      data-before-send="cleanVisit"
      data-website-id={config.websiteId}
      src={config.scriptUrl}
    />
  );
}
