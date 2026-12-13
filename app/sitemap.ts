import type { MetadataRoute } from 'next';
import { sitemapEntries } from '@/lib/site-graph/discovery';
import { buildGraph } from '@/lib/site-graph/graph';
import { loadLiveFacts } from '@/lib/site-graph/live';

// Built per request: a promotion is listed only while it is live.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const live = await loadLiveFacts();
  // An error here is a 5xx, which crawlers retry; a sitemap missing a live
  // promotion would be read as the truth.
  if (!live.available) throw new Error('sitemap: backend unavailable');
  return sitemapEntries(buildGraph(live));
}
