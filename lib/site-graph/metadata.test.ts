import { describe, expect, it } from 'vitest';
import { SITE_ORIGIN } from './content';
import { LIVE_PROMO, PACKAGES } from './fixtures';
import {
  aboutJsonLd,
  homeJsonLd,
  pricingJsonLd,
  promotionJsonLd,
  serializeJsonLd,
} from './jsonld';
import { toPackageFacts, toPromotionFact } from './live';
import { homeMetadata, pageMetadata, promotionMetadata, rootMetadata } from './metadata';

const fact = toPromotionFact(LIVE_PROMO);
if (!fact) throw new Error('fixture must be live');

describe('page metadata', () => {
  it('root sets the base URL every relative URL resolves against', () => {
    expect(String(rootMetadata().metadataBase)).toBe(`${SITE_ORIGIN}/`);
  });

  it.each(['home', 'about', 'pricing'] as const)('%s has canonical, Markdown alternate and a full Open Graph block', (key) => {
    const m = pageMetadata(key);
    const path = key === 'home' ? '/' : `/${key}`;
    expect(m.alternates?.canonical).toBe(path);
    expect(m.alternates?.types).toEqual({ 'text/markdown': `/agent/${key}.md` });
    expect(m.description).toBeTruthy();
    const og = m.openGraph as { title: string; description: string; url: string; images: { url: string; alt: string }[] };
    expect(og.title).toBeTruthy();
    expect(og.description).toBe(m.description);
    expect(og.url).toBe(path);
    expect(og.images[0]?.url).toBe('/agent/preview.png');
    expect(og.images[0]?.alt).toBeTruthy();
  });

  it('a live promotion points at its own page and image', () => {
    const m = promotionMetadata(fact, LIVE_PROMO.title);
    expect(m.title).toBe('Winter Training Special');
    expect(m.alternates?.canonical).toBe('/promo/winter-special');
    expect(m.alternates?.types).toEqual({ 'text/markdown': '/agent/promo/winter-special.md' });
    const og = m.openGraph as { images: { url: string; width: number; height: number }[] };
    expect(og.images[0]).toMatchObject({ url: '/promo/winter-special/card', width: 1200, height: 630 });
    expect(m.description).toContain('$560.00');
    expect(m.robots).toBeUndefined();
  });

  it('a live promotion without a graphic still previews its card', () => {
    const plain = toPromotionFact({ ...LIVE_PROMO, image_url: null });
    if (!plain) throw new Error('fixture must be live');
    const og = promotionMetadata(plain, plain.title).openGraph as { images: { url: string }[] };
    expect(og.images[0]?.url).toBe('/promo/winter-special/card');
  });

  it('the home link preview shows the live special', () => {
    const m = homeMetadata(fact);
    expect(m.alternates?.canonical).toBe('/');
    expect(m.description).toBe(pageMetadata('home').description);
    const og = m.openGraph as { title: string; description: string; url: string; images: { url: string; alt: string }[] };
    expect(og.title).toContain('Winter Training Special');
    expect(og.description).toContain('$560.00');
    expect(og.url).toBe('/');
    expect(og.images[0]?.url).toBe('/promo/winter-special/card');
    expect(og.images[0]?.alt).toContain('$560');
    const tw = m.twitter as { card: string; title: string; images: { url: string }[] };
    expect(tw.card).toBe('summary_large_image');
    expect(tw.title).toBe(og.title);
    expect(tw.images[0]?.url).toBe('/promo/winter-special/card');
  });

  it('the home link preview falls back to the site preview when nothing is live', () => {
    expect(homeMetadata(null)).toEqual(pageMetadata('home'));
  });

  it('a promotion that is not live is kept out of indexes and advertises nothing', () => {
    const m = promotionMetadata(null, LIVE_PROMO.title);
    expect(m.robots).toEqual({ index: false, follow: true });
    expect(JSON.stringify(m)).not.toMatch(/\$\d/);
    expect(m.openGraph).toBeUndefined();
  });
});

describe('JSON-LD', () => {
  const roundTrip = (data: unknown) => JSON.parse(serializeJsonLd(data)) as Record<string, unknown>;

  it('every block parses and declares schema.org', () => {
    for (const block of [homeJsonLd(), aboutJsonLd(), pricingJsonLd(toPackageFacts(PACKAGES)), promotionJsonLd(fact)]) {
      expect(roundTrip(block)['@context']).toBe('https://schema.org');
    }
  });

  it('the promotion offer carries the real price, deadline, page and image', () => {
    const product = roundTrip(promotionJsonLd(fact)) as {
      '@type': string;
      image: string;
      offers: Record<string, string>;
    };
    expect(product['@type']).toBe('Product');
    expect(product.image).toBe(`${SITE_ORIGIN}/promo/winter-special/image`);
    expect(product.offers).toMatchObject({
      '@type': 'Offer',
      price: '560.00',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      validThrough: '2027-01-01T04:59:59+00:00',
      url: `${SITE_ORIGIN}/promo/winter-special`,
    });
  });

  it('pricing lists one offer per package with its real price', () => {
    const service = roundTrip(pricingJsonLd(toPackageFacts(PACKAGES))) as { offers: { name: string; price: string }[] };
    expect(service.offers.map((o) => [o.name, o.price])).toEqual([
      ['1-Hour Private Coaching — Drop-In', '100.00'],
      ['1-Hour Private Coaching — Weekly', '360.00'],
    ]);
  });

  it('pricing with no packages publishes no offers', () => {
    expect(roundTrip(pricingJsonLd([]))).not.toHaveProperty('offers');
  });

  it('cannot break out of its script tag', () => {
    const out = serializeJsonLd({ text: '</script><script>alert(1)</script>' });
    expect(out).not.toContain('</script>');
    expect(JSON.parse(out)).toEqual({ text: '</script><script>alert(1)</script>' });
  });

  it('publishes nothing private', () => {
    const all = [homeJsonLd(), aboutJsonLd(), pricingJsonLd(toPackageFacts(PACKAGES)), promotionJsonLd(fact)]
      .map(serializeJsonLd)
      .join('\n');
    expect(all).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    expect(all).not.toMatch(/supabase|storage\/v1|venmo|zelle/i);
  });
});
