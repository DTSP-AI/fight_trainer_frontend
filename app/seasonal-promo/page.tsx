import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { NavBar } from '@/components/marketing/nav-bar';
import { Footer } from '@/components/marketing/footer';
import { PromotionOffer, fmtCents } from '@/components/marketing/promotion-offer';
import { BRAND } from '@/lib/brand';
import { getCurrentSeasonalPromotion } from '@/lib/api/promotions';

/**
 * The seasonal landing page: one stable link that always shows the promotion
 * that is live right now. The backend picks it (the live promotion with the
 * soonest deadline), so a season changes when the coach ends one promotion and
 * activates the next. Nothing here names a season or a slug.
 *
 * Checkout happens on this page. Stripe returns the buyer to /promo/[slug],
 * which shows the receipt state for the promotion they actually bought.
 */

export async function generateMetadata(): Promise<Metadata> {
  const promo = await getCurrentSeasonalPromotion();
  if (!promo) {
    return {
      title: 'Seasonal Special',
      description: `Seasonal private coaching specials from ${BRAND.name}.`,
    };
  }
  return {
    title: promo.title,
    description: promo.description ?? `${promo.total_sessions} sessions for ${fmtCents(promo.total_price_cents)}`,
    openGraph: promo.image_url ? { images: [{ url: promo.image_url }] } : undefined,
  };
}

export default async function SeasonalPromoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const promo = await getCurrentSeasonalPromotion();

  return (
    <>
      <NavBar />
      <main className="mx-auto max-w-5xl px-4 py-12 md:px-8 md:py-20">
        {promo ? (
          <PromotionOffer promo={promo} paid={query.paid === '1'} cancelled={query.cancelled === '1'} />
        ) : (
          <div className="mx-auto max-w-xl py-16 text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Seasonal special</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-5xl">
              The next special is on its way
            </h1>
            <p className="mt-4 text-muted-foreground md:text-lg">
              There is no seasonal offer running right now. Regular private coaching packages are
              available any time.
            </p>
            <Button asChild size="lg" className="mt-8">
              <Link href="/pricing">See coaching packages</Link>
            </Button>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
