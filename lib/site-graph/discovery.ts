/** robots.txt and sitemap.xml content, from the content model and the graph. */
import type { MetadataRoute } from 'next';
import { absoluteUrl, PRIVATE_PREFIXES } from './content';
import type { SiteGraph } from './graph';

/**
 * Public pages are open to every crawler, search and assistant alike; the
 * signed-in areas are not. This is a crawl hint only: access to those areas is
 * enforced by middleware.ts and the backend, never by this file.
 */
export function robotsPolicy(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE_PREFIXES.map((p) => `${p}/`) }],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}

/** The canonical HTML pages: one entry per page node and per live promotion. */
export function sitemapEntries(graph: SiteGraph): MetadataRoute.Sitemap {
  return graph.nodes
    .filter((n) => n.type === 'Page' || n.type === 'Promotion')
    .map((n) => ({
      url: n.url,
      changeFrequency: n.type === 'Promotion' ? ('daily' as const) : ('weekly' as const),
      priority: n.type === 'Page' && n.key === 'home' ? 1 : 0.8,
    }));
}
