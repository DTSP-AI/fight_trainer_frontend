import { describe, expect, it } from 'vitest';
import { containSize, promotionCardAlt, promotionCardText, rasterSize, shortMoney } from './card';
import { LIVE_PROMO } from './fixtures';
import { toPromotionFact } from './live';

const fact = toPromotionFact(LIVE_PROMO);
if (!fact) throw new Error('fixture must be live');

describe('promotion card text', () => {
  it('prints the live terms from the promotion row', () => {
    expect(promotionCardText(fact)).toEqual({
      eyebrow: 'Limited-time special',
      title: 'Winter Training Special',
      price: '$560',
      regular: 'Regular $680',
      saving: 'Save $120',
      terms: '8 × 60-min private sessions',
      ends: 'Ends Dec 31, 2026',
    });
  });

  it('follows a changed promotion with no code change', () => {
    const changed = toPromotionFact({
      ...LIVE_PROMO,
      title: 'Spring Special',
      total_sessions: 4,
      total_price_cents: 30050,
      savings_cents: null,
      regular_value_cents: null,
      ends_at: null,
    });
    if (!changed) throw new Error('changed fixture must be live');
    const t = promotionCardText(changed);
    expect(t.title).toBe('Spring Special');
    expect(t.price).toBe('$300.50');
    expect(t.terms).toBe('4 × 60-min private sessions');
    expect(t.regular).toBeNull();
    expect(t.saving).toBeNull();
    expect(t.ends).toBeNull();
  });

  it('keeps cents only when they are not zero', () => {
    expect(shortMoney('$1,200.00')).toBe('$1,200');
    expect(shortMoney('$69.50')).toBe('$69.50');
  });

  it('describes the card for screen readers and previews', () => {
    expect(promotionCardAlt(fact)).toBe(
      'Winter Training Special. 8 × 60-min private sessions for $560. Save $120. Ends Dec 31, 2026.',
    );
  });
});

describe('graphic sizing', () => {
  it('reads a PNG header', () => {
    const png = new Uint8Array(24);
    png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
    png.set([0, 0, 0x04, 0xe0, 0, 0, 0x05, 0x20], 16);
    expect(rasterSize(png)).toEqual({ width: 1248, height: 1312 });
  });

  it('reads a JPEG frame header past an APP segment', () => {
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00,
      0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x76, 0x04, 0xb0, 0x03,
    ]);
    expect(rasterSize(jpeg)).toEqual({ width: 1200, height: 630 });
  });

  it('returns null for anything else', () => {
    expect(rasterSize(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it('fits a tall graphic inside the square panel without cropping', () => {
    expect(containSize({ width: 1248, height: 1312 }, { width: 630, height: 630 })).toEqual({ width: 599, height: 630 });
    expect(containSize({ width: 1200, height: 630 }, { width: 630, height: 630 })).toEqual({ width: 630, height: 331 });
  });
});
