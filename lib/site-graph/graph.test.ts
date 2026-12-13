import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRAND } from '@/lib/brand';
import { GRAPH_VERSION, PRIVATE_PREFIXES, SITE_ORIGIN } from './content';
import { LIVE_PROMO, NOW, PACKAGES } from './fixtures';
import { buildGraph } from './graph';
import { toPackageFacts, toPromotionFact } from './live';

const live = () => ({
  packages: toPackageFacts(PACKAGES),
  promotion: toPromotionFact(LIVE_PROMO),
  available: true,
});

describe('promotion eligibility', () => {
  it('publishes a live promotion', () => {
    expect(toPromotionFact(LIVE_PROMO)?.slug).toBe('winter-special');
  });

  it.each(['sold_out', 'unavailable'] as const)('does not publish a %s promotion', (status) => {
    // 'unavailable' is what the backend reports for paused, ended, not yet
    // started and past-deadline promotions.
    expect(toPromotionFact({ ...LIVE_PROMO, status })).toBeNull();
  });

  it('publishes an image only when the image route would serve it', () => {
    expect(toPromotionFact(LIVE_PROMO)?.has_image).toBe(true);
    expect(toPromotionFact({ ...LIVE_PROMO, image_url: 'https://evil.example/x.png' })?.has_image).toBe(false);
    expect(toPromotionFact({ ...LIVE_PROMO, image_url: null })?.has_image).toBe(false);
  });

  it('survives a deadline or zone it cannot format', () => {
    expect(toPromotionFact({ ...LIVE_PROMO, timezone: 'Not/AZone' })?.deadline).toBeNull();
    expect(toPromotionFact({ ...LIVE_PROMO, ends_at: 'garbage' })?.deadline).toBeNull();
  });

  it('does not publish a missing promotion or an unsafe slug', () => {
    expect(toPromotionFact(null)).toBeNull();
    expect(toPromotionFact({ ...LIVE_PROMO, slug: '../trainer' })).toBeNull();
  });
});

describe('graph', () => {
  it('is versioned and dated', () => {
    const g = buildGraph(live(), NOW);
    expect(g.version).toBe(GRAPH_VERSION);
    expect(g.generated_at).toBe('2026-12-12T12:00:00.000Z');
  });

  it('has stable ids and only edges between existing nodes', () => {
    const g = buildGraph(live(), NOW);
    const ids = g.nodes.map((n) => n.id);
    expect(ids).toEqual([
      'business',
      'service:private-coaching',
      'page:home',
      'page:about',
      'page:pricing',
      'promotion:winter-special',
    ]);
    for (const e of g.edges) {
      expect(ids).toContain(e.from);
      expect(ids).toContain(e.to);
    }
    expect(g.edges).toContainEqual({ from: 'business', type: 'offers', to: 'service:private-coaching' });
    expect(g.edges).toContainEqual({ from: 'business', type: 'publishes', to: 'promotion:winter-special' });
  });

  it('drops the promotion node and its edges when nothing is live', () => {
    const g = buildGraph({ ...live(), promotion: null, available: true }, NOW);
    const text = JSON.stringify(g);
    expect(text).not.toContain('promotion:');
    expect(text).not.toContain('winter-special');
    expect(text).not.toContain('Winter Training Special');
  });

  it('carries the real prices in order', () => {
    const g = buildGraph(live(), NOW);
    const service = g.nodes.find((n) => n.type === 'Service');
    expect(service?.type === 'Service' && service.packages.map((p) => [p.name, p.price, p.price_unit])).toEqual([
      ['1-Hour Private Coaching — Drop-In', '$100.00', 'per session'],
      ['1-Hour Private Coaching — Weekly', '$360.00', 'per month'],
    ]);
    const promo = g.nodes.find((n) => n.type === 'Promotion');
    expect(promo?.type === 'Promotion' && promo.offer).toMatchObject({
      total_price: '$560.00',
      total_price_usd: '560.00',
      regular_value: '$680.00',
      savings: '$120.00',
      deadline: 'Dec 31, 2026, 11:59 PM EST',
    });
  });

  it('publishes nothing private', () => {
    const text = JSON.stringify(buildGraph(live(), NOW));
    expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    expect(text).not.toMatch(/supabase|storage\/v1|venmo|zelle/i);
    for (const prefix of PRIVATE_PREFIXES) {
      expect(text).not.toContain(`${SITE_ORIGIN}${prefix}`);
    }
  });

  it('uses only absolute URLs on the configured origin', () => {
    const g = buildGraph(live(), NOW);
    expect(SITE_ORIGIN).toBe(`https://${BRAND.domain}`);
    for (const n of g.nodes) {
      for (const url of [n.url, n.markdown_url, n.visual.image, n.visual.destination, n.next_action.url]) {
        if (url !== null) expect(url.startsWith(`${SITE_ORIGIN}/`)).toBe(true);
      }
    }
  });

  it('serves the promotion image from the site, not from storage', () => {
    const g = buildGraph(live(), NOW);
    const promo = g.nodes.find((n) => n.type === 'Promotion');
    expect(promo?.visual.image).toBe(`${SITE_ORIGIN}/promo/winter-special/image`);
  });
});

describe('brand (manifest gate M4)', () => {
  it('no agent-surface source file spells a brand name', () => {
    const files = [
      ...readdirSync(__dirname).map((f) => join(__dirname, f)),
      ...[
        'llms.txt/route.ts',
        'agent/[...doc]/route.ts',
        'agent/preview.png/route.tsx',
        'promo/[slug]/image/route.ts',
        'robots.ts',
        'sitemap.ts',
      ].map((f) => join(__dirname, '../../app', f)),
      join(__dirname, '../../components/common/json-ld.tsx'),
    ].filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.test.ts'));
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      expect(source, file).not.toMatch(/fight\s?coach\s?hq|fight[\s-]?trainer\.app|sensei/i);
    }
  });
});
