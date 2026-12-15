/**
 * The words on a promotion's link-preview card (`/promo/<slug>/card`). Pure, so
 * the card says exactly what the promotion row says and nothing is typed twice:
 * change the promotion in the coach's dashboard and the card changes with it.
 */
import type { PromotionFact } from './live';

export const CARD_SIZE = { width: 1200, height: 630 } as const;

export interface PromotionCardText {
  eyebrow: string;
  title: string;
  price: string;
  /** "Regular $680", or null when there is no saving to show. */
  regular: string | null;
  /** "Save $120", or null. */
  saving: string | null;
  /** "8 × 60-min private sessions". */
  terms: string;
  /** "Ends Dec 31, 2026", or null when there is no deadline. */
  ends: string | null;
}

/** "$560.00" -> "$560"; "$69.50" stays. A card has no room for zero cents. */
export function shortMoney(amount: string): string {
  return amount.replace(/\.00$/, '');
}

/** "Dec 31, 2026, 11:59 PM EST" -> "Dec 31, 2026". */
function deadlineDay(deadline: string): string {
  const m = deadline.match(/^[A-Z][a-z]{2} \d{1,2}, \d{4}/);
  return m ? m[0] : deadline;
}

export function promotionCardText(p: PromotionFact): PromotionCardText {
  const length = p.session_minutes ? ` × ${p.session_minutes}-min` : '';
  const noun = p.total_sessions === 1 ? 'session' : 'sessions';
  return {
    eyebrow: 'Limited-time special',
    title: p.title,
    price: shortMoney(p.total_price),
    regular: p.regular_value ? `Regular ${shortMoney(p.regular_value)}` : null,
    saving: p.savings ? `Save ${shortMoney(p.savings)}` : null,
    terms: `${p.total_sessions}${length} private ${noun}`,
    ends: p.deadline ? `Ends ${deadlineDay(p.deadline)}` : null,
  };
}

export function promotionCardAlt(p: PromotionFact): string {
  const t = promotionCardText(p);
  return [t.title, `${t.terms} for ${t.price}`, t.saving, t.ends].filter(Boolean).join('. ') + '.';
}

/** Pixel size of a PNG or JPEG from its header, or null when it cannot be read. */
export function rasterSize(bytes: Uint8Array): { width: number; height: number } | null {
  const u16 = (i: number) => ((bytes[i] ?? 0) << 8) | (bytes[i + 1] ?? 0);
  const u32 = (i: number) => ((u16(i) << 16) >>> 0) + u16(i + 2);
  // PNG: signature, then IHDR's width and height at bytes 16-23.
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[12] === 0x49 && bytes[15] === 0x52) {
    const width = u32(16);
    const height = u32(20);
    return width > 0 && height > 0 ? { width, height } : null;
  }
  // JPEG: walk the segments to the first start-of-frame marker.
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) return null;
      const marker = bytes[i + 1] ?? 0;
      const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isFrame) {
        const height = u16(i + 5);
        const width = u16(i + 7);
        return width > 0 && height > 0 ? { width, height } : null;
      }
      i += 2 + u16(i + 2);
    }
  }
  return null;
}

/** The largest box with the image's aspect ratio that fits inside `box` (CSS "contain"). */
export function containSize(
  image: { width: number; height: number },
  box: { width: number; height: number },
): { width: number; height: number } {
  const scale = Math.min(box.width / image.width, box.height / image.height);
  return { width: Math.round(image.width * scale), height: Math.round(image.height * scale) };
}
