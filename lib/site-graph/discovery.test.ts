import { describe, expect, it } from 'vitest';
import { PRIVATE_PREFIXES, SITE_ORIGIN } from './content';
import { robotsPolicy, sitemapEntries } from './discovery';
import { LIVE_PROMO, NOW, PACKAGES } from './fixtures';
import { buildGraph } from './graph';
import { toPackageFacts, toPromotionFact } from './live';

const packages = toPackageFacts(PACKAGES);

describe('robots policy', () => {
  const policy = robotsPolicy();
  const rule = Array.isArray(policy.rules) ? policy.rules[0] : policy.rules;

  it('allows the public site to every crawler and names the sitemap', () => {
    expect(rule?.userAgent).toBe('*');
    expect(rule?.allow).toBe('/');
    expect(policy.sitemap).toBe(`${SITE_ORIGIN}/sitemap.xml`);
  });

  it('disallows every private area', () => {
    expect(rule?.disallow).toEqual(PRIVATE_PREFIXES.map((p) => `${p}/`));
    for (const area of ['/trainer/', '/student/', '/dtsp-admin/', '/auth/', '/oauth/', '/invoice/', '/api/']) {
      expect(rule?.disallow).toContain(area);
    }
  });

  it('does not block the agent documents', () => {
    for (const blocked of (rule?.disallow as string[]) ?? []) {
      expect('/agent/pricing.md'.startsWith(blocked)).toBe(false);
      expect('/llms.txt'.startsWith(blocked)).toBe(false);
      expect('/promo/x'.startsWith(blocked)).toBe(false);
    }
  });
});

describe('sitemap', () => {
  it('lists the public pages and the live promotion', () => {
    const urls = sitemapEntries(buildGraph({ packages, promotion: toPromotionFact(LIVE_PROMO), available: true }, NOW)).map((e) => e.url);
    expect(urls).toEqual([
      `${SITE_ORIGIN}/`,
      `${SITE_ORIGIN}/about`,
      `${SITE_ORIGIN}/pricing`,
      `${SITE_ORIGIN}/promo/winter-special`,
    ]);
  });

  it('lists no promotion when none is live', () => {
    const urls = sitemapEntries(buildGraph({ packages, promotion: null, available: true }, NOW)).map((e) => e.url);
    expect(urls.join('\n')).not.toContain('/promo/');
    expect(urls).toHaveLength(3);
  });

  it('lists nothing private', () => {
    const urls = sitemapEntries(buildGraph({ packages, promotion: toPromotionFact(LIVE_PROMO), available: true }, NOW)).map((e) => e.url);
    for (const url of urls) {
      for (const prefix of PRIVATE_PREFIXES) expect(url.startsWith(`${SITE_ORIGIN}${prefix}`)).toBe(false);
    }
  });
});
