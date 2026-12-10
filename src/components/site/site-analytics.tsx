"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/**
 * Vercel Web Analytics for the public site and Le Révélateur (never the CRM): page views, referrers, countries,
 * devices. No cookies, no personal data; the script and its data go through the site's own domain (/_vercel/insights).
 *
 * Private links carry a personal token in their address (booking change, questionnaire, e-mail preferences,
 * registration, client booking link, Révélateur report): those pages are not counted, so no token ever leaves the
 * site. On every other page the query string is dropped, except the utm_* campaign tags.
 */
const PRIVATE = [/^\/rdv\//, /^\/questionnaire\//, /^\/preferences\//, /^\/inscription\//, /^\/reserver\/seance\//, /^\/revelateur\/rapport\//];

export function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (PRIVATE.some((re) => re.test(url.pathname))) return null;
  const keep = new URLSearchParams();
  for (const [k, v] of url.searchParams) if (k.startsWith("utm_")) keep.set(k, v);
  url.search = keep.toString();
  return { ...event, url: url.toString() };
}

export function SiteAnalytics() {
  return <Analytics beforeSend={beforeSend} />;
}
