/**
 * Public promotions — the campaign page at /promo/[slug]. No auth; the backend
 * pins reads to the brand tenant (same scope as /pricing).
 *
 * Server-safe GET (runs in the server component) + a client-side checkout
 * POST that returns the Stripe URL to redirect to.
 */
export interface PublicPromotion {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  service_name?: string | null;
  duration_minutes?: number | null;
  total_sessions: number;
  /** Canonical package price: what Stripe charges and the package records. */
  total_price_cents: number;
  /** Display figure; when `per_session_is_approximate` it is the total / sessions rounded to the cent. */
  price_per_session_cents: number;
  per_session_is_approximate: boolean;
  /** The service's list price per session and that price x sessions. */
  regular_price_per_session_cents?: number | null;
  regular_value_cents?: number | null;
  /** regular_value_cents - total_price_cents, only when the promotion is cheaper. */
  savings_cents?: number | null;
  image_url?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  /** IANA zone of the gym; deadlines are shown in it. */
  timezone?: string | null;
  per_customer_limit?: number | null;
  status: 'live' | 'sold_out' | 'unavailable';
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

/**
 * One public read. `ok: false` means the backend could not be asked, which is
 * different from `promotion: null` (it answered: there is none).
 */
export type PromotionLookup =
  | { ok: true; promotion: PublicPromotion | null }
  | { ok: false };

async function lookup(path: string): Promise<PromotionLookup> {
  try {
    const res = await fetch(`${API_BASE}${path}`, { cache: 'no-store' });
    if (res.status === 404) return { ok: true, promotion: null };
    if (!res.ok) return { ok: false };
    const json = (await res.json()) as { data?: PublicPromotion };
    return { ok: true, promotion: json.data ?? null };
  } catch {
    return { ok: false };
  }
}

export function lookupPublicPromotion(slug: string): Promise<PromotionLookup> {
  return lookup(`/api/promotions/public/${encodeURIComponent(slug)}`);
}

/**
 * The promotion the /seasonal-promo landing page shows: whichever one is live
 * now (the backend picks; soonest deadline first).
 */
export function lookupCurrentSeasonalPromotion(): Promise<PromotionLookup> {
  return lookup('/api/promotions/public/seasonal/current');
}

export async function getPublicPromotion(slug: string): Promise<PublicPromotion | null> {
  const found = await lookupPublicPromotion(slug);
  return found.ok ? found.promotion : null;
}

/** Null when nothing is live, or when the backend could not be asked. */
export async function getCurrentSeasonalPromotion(): Promise<PublicPromotion | null> {
  const found = await lookupCurrentSeasonalPromotion();
  return found.ok ? found.promotion : null;
}

export interface PromotionCheckoutResult {
  checkout_url: string;
  redemption_id: string;
}

export class PromotionCheckoutError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export async function startPromotionCheckout(
  slug: string,
  input: { email: string; name: string; phone: string },
): Promise<PromotionCheckoutResult> {
  const res = await fetch(`${API_BASE}/api/promotions/public/${encodeURIComponent(slug)}/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const json = (await res.json().catch(() => ({}))) as {
    data?: PromotionCheckoutResult;
    error?: { code?: string; message?: string };
  };
  if (!res.ok || !json.data) {
    throw new PromotionCheckoutError(
      json.error?.code ?? 'CHECKOUT_FAILED',
      json.error?.message ?? 'Could not start checkout.',
    );
  }
  return json.data;
}
