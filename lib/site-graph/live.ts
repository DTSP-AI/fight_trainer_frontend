/**
 * Live public facts: packages and the promotion on sale now, reduced to the
 * shape the agent documents may print. Everything here is read per request
 * from the same backend endpoints the HTML pages use; nothing is stored.
 *
 * The reduction is the privacy boundary: no row id, no storage URL and no
 * payment handle leaves this module.
 */
import { getPublicPricingPackages, type PublicPricingPackage } from '@/lib/api/pricing';
import {
  getCurrentSeasonalPromotion,
  getPublicPromotion,
  type PublicPromotion,
} from '@/lib/api/promotions';
import { centsToDecimal, fmtCents, fmtDeadline } from './format';

export interface PackageFact {
  name: string;
  description: string | null;
  cadence: string | null;
  session_minutes: number;
  sessions_per_month: number | null;
  /** What the buyer pays: the monthly bundle, or one session for a drop-in. */
  price: string;
  price_usd: string;
  price_unit: 'per month' | 'per session';
  per_session: string;
  popular: boolean;
}

export interface PromotionFact {
  slug: string;
  title: string;
  /** The coach's own description of the offer, as shown on the page. */
  details: string | null;
  service_name: string | null;
  session_minutes: number | null;
  total_sessions: number;
  total_price: string;
  total_price_usd: string;
  per_session: string;
  per_session_is_approximate: boolean;
  regular_value: string | null;
  savings: string | null;
  ends_at: string | null;
  deadline: string | null;
  per_customer_limit: number | null;
  has_image: boolean;
}

export interface LiveFacts {
  packages: PackageFact[];
  promotion: PromotionFact | null;
}

const SLUG = /^[a-z0-9][a-z0-9-]{0,59}$/;

export function isSafeSlug(slug: string): boolean {
  return SLUG.test(slug);
}

export function toPackageFacts(packages: PublicPricingPackage[]): PackageFact[] {
  return [...packages]
    .sort((a, b) => a.pricing_sort - b.pricing_sort)
    .map((p) => {
      const monthly = p.monthly_price_cents != null;
      const cents = p.monthly_price_cents ?? p.default_price_cents;
      return {
        name: p.name,
        description: p.description ?? null,
        cadence: p.cadence_label ?? null,
        session_minutes: p.default_duration_minutes,
        sessions_per_month: p.sessions_per_month ?? null,
        price: fmtCents(cents),
        price_usd: centsToDecimal(cents),
        price_unit: monthly ? 'per month' : 'per session',
        per_session: fmtCents(p.default_price_cents),
        popular: p.is_popular,
      };
    });
}

/**
 * The publishable form of a promotion, or null when it must not be advertised.
 * The backend decides "live" (status, window, sold out); anything else is not
 * published, and neither is a slug that could not safely appear in a URL.
 */
export function toPromotionFact(promo: PublicPromotion | null): PromotionFact | null {
  if (!promo || promo.status !== 'live' || !isSafeSlug(promo.slug)) return null;
  const hasSavings =
    promo.savings_cents != null && promo.regular_value_cents != null && promo.savings_cents > 0;
  return {
    slug: promo.slug,
    title: promo.title,
    details: promo.description?.trim() || null,
    service_name: promo.service_name ?? null,
    session_minutes: promo.duration_minutes ?? null,
    total_sessions: promo.total_sessions,
    total_price: fmtCents(promo.total_price_cents),
    total_price_usd: centsToDecimal(promo.total_price_cents),
    per_session: fmtCents(promo.price_per_session_cents),
    per_session_is_approximate: promo.per_session_is_approximate,
    regular_value: hasSavings ? fmtCents(promo.regular_value_cents as number) : null,
    savings: hasSavings ? fmtCents(promo.savings_cents as number) : null,
    ends_at: promo.ends_at ?? null,
    deadline: promo.ends_at ? fmtDeadline(promo.ends_at, promo.timezone) : null,
    per_customer_limit: promo.per_customer_limit ?? null,
    has_image: Boolean(promo.image_url),
  };
}

/** Packages plus the promotion the site itself is showing right now. */
export async function loadLiveFacts(): Promise<LiveFacts> {
  const [packages, promo] = await Promise.all([
    getPublicPricingPackages(),
    getCurrentSeasonalPromotion(),
  ]);
  return { packages: toPackageFacts(packages), promotion: toPromotionFact(promo) };
}

/** Packages plus one named promotion, published only while it is live. */
export async function loadLiveFactsForPromotion(slug: string): Promise<LiveFacts> {
  if (!isSafeSlug(slug)) return { packages: [], promotion: null };
  const [packages, promo] = await Promise.all([
    getPublicPricingPackages(),
    getPublicPromotion(slug),
  ]);
  return { packages: toPackageFacts(packages), promotion: toPromotionFact(promo) };
}
