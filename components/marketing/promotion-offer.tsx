import { BRAND } from '@/lib/brand';
import type { PublicPromotion } from '@/lib/api/promotions';
import { PromotionCheckout } from '@/app/promo/[slug]/promotion-checkout';

/**
 * One promotion, as a buyer sees it: graphic, price, terms and the checkout
 * form. Shared by /promo/[slug] (a specific campaign link) and /seasonal-promo
 * (whichever promotion is live now), so the two can never drift apart.
 */

export function fmtCents(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

/** Deadline in the gym's zone, e.g. "Nov 26, 2026, 11:59 PM EST". */
function fmtDeadline(iso: string, timeZone: string | null | undefined): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timeZone ?? 'UTC',
    timeZoneName: 'short',
  }).format(new Date(iso));
}

export function PromotionOffer({
  promo,
  paid,
  cancelled,
}: {
  promo: PublicPromotion;
  paid: boolean;
  cancelled: boolean;
}) {
  const savings =
    promo.savings_cents != null && promo.regular_value_cents != null && promo.savings_cents > 0
      ? { regular: promo.regular_value_cents, saved: promo.savings_cents }
      : null;

  return (
    <div className="grid gap-10 md:grid-cols-2 md:items-start">
      <div>
        {promo.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- coach-supplied graphic in Storage
          <img
            src={promo.image_url}
            alt={promo.title}
            className="w-full rounded-lg border border-border object-cover"
          />
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
            {BRAND.name}
          </div>
        )}
      </div>

      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">
          {promo.service_name ?? 'Private coaching'}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-5xl">{promo.title}</h1>
        {promo.description ? (
          <p className="mt-4 text-muted-foreground md:text-lg">{promo.description}</p>
        ) : null}

        <div className="mt-8 rounded-lg border border-border bg-card p-6">
          <p className="text-4xl font-semibold">
            {fmtCents(promo.total_price_cents)}
            <span className="ml-2 text-base font-normal text-muted-foreground">package price</span>
          </p>
          {savings ? (
            <p className="mt-1 text-sm">
              <span className="text-muted-foreground line-through">{fmtCents(savings.regular)} regular value</span>
              <span className="ml-2 font-medium text-primary">You save {fmtCents(savings.saved)}</span>
            </p>
          ) : null}
          <p className="mt-2 text-sm text-muted-foreground">
            {promo.total_sessions} sessions
            {promo.duration_minutes ? ` · ${promo.duration_minutes} min each` : ''}
            {' · '}
            {promo.per_session_is_approximate
              ? `about ${fmtCents(promo.price_per_session_cents)} per session`
              : `${fmtCents(promo.price_per_session_cents)} per session`}
          </p>
          {promo.per_session_is_approximate ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Per-session figure is rounded. You pay {fmtCents(promo.total_price_cents)} total.
            </p>
          ) : null}
          {promo.per_customer_limit ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Limit {promo.per_customer_limit} packages per customer.
            </p>
          ) : null}
          {promo.ends_at ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Purchase by {fmtDeadline(promo.ends_at, promo.timezone)}.
            </p>
          ) : null}

          {paid ? (
            <div className="mt-6 rounded-md border border-primary/40 bg-primary/10 p-4 text-sm">
              <p className="font-medium">Payment received. Check your email.</p>
              <p className="mt-1 text-muted-foreground">
                Your sessions are on your account. If you are new here, the email has your sign-in link.
              </p>
            </div>
          ) : (
            <PromotionCheckout slug={promo.slug} status={promo.status} cancelled={cancelled} />
          )}
        </div>
      </div>
    </div>
  );
}
