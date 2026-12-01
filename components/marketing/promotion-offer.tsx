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

/**
 * A coach-written description, split into blocks. Lines starting with "•" or
 * "- " become list items; a blank line ends a paragraph; other line breaks are
 * kept inside the paragraph. A one-line legacy description is one paragraph.
 */
export type DescriptionBlock =
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'list'; items: string[] };

const BULLET = /^\s*(?:•|-(?=\s|$))\s*/;

export function parseDescription(text: string): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
  for (const raw of text.split(/\r\n|\r|\n/)) {
    const line = raw.trimEnd();
    const last = blocks[blocks.length - 1];
    if (!line.trim()) {
      blocks.push({ kind: 'paragraph', lines: [] }); // break marker, dropped below
      continue;
    }
    if (BULLET.test(line)) {
      const item = line.replace(BULLET, '').trim();
      if (!item) continue;
      if (last?.kind === 'list') last.items.push(item);
      else blocks.push({ kind: 'list', items: [item] });
      continue;
    }
    if (last?.kind === 'paragraph' && last.lines.length > 0) last.lines.push(line.trim());
    else blocks.push({ kind: 'paragraph', lines: [line.trim()] });
  }
  return blocks.filter((b) => (b.kind === 'list' ? b.items.length > 0 : b.lines.length > 0));
}

function PromotionDescription({ text }: { text: string }) {
  const blocks = parseDescription(text);
  if (blocks.length === 0) return null;
  return (
    <div className="mt-4 space-y-4 text-muted-foreground md:text-lg">
      {blocks.map((block, i) =>
        block.kind === 'list' ? (
          <ul key={i} className="list-disc space-y-2 pl-5 marker:text-primary">
            {block.items.map((item, j) => (
              <li key={j} className="break-words pl-1 font-semibold text-foreground">
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p key={i} className="whitespace-pre-line break-words">
            {block.lines.join('\n')}
          </p>
        ),
      )}
    </div>
  );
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
        {promo.description ? <PromotionDescription text={promo.description} /> : null}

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
