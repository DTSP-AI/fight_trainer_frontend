import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NavBar } from '@/components/marketing/nav-bar';
import { Footer } from '@/components/marketing/footer';
import { PromotionOffer } from '@/components/marketing/promotion-offer';
import { JsonLd } from '@/components/common/json-ld';
import { BRAND } from '@/lib/brand';
import { getPublicPromotion } from '@/lib/api/promotions';
import { promotionJsonLd } from '@/lib/site-graph/jsonld';
import { toPromotionFact } from '@/lib/site-graph/live';
import { promotionMetadata } from '@/lib/site-graph/metadata';

/**
 * Public promotion page — anyone with the link can buy the package.
 * Server component fetches the promotion (brand tenant only); the checkout
 * form is a client island that redirects to Stripe. The webhook fulfils the
 * purchase: roster row (invite goes out for a new buyer), package, payment.
 */

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const promo = await getPublicPromotion(slug);
  if (!promo) return { title: BRAND.name };
  return promotionMetadata(toPromotionFact(promo), promo.title);
}

export default async function PromotionPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const promo = await getPublicPromotion(slug);
  if (!promo) notFound();
  const fact = toPromotionFact(promo);

  return (
    <>
      {fact ? <JsonLd data={promotionJsonLd(fact)} /> : null}
      <NavBar />
      <main className="mx-auto max-w-5xl px-4 py-12 md:px-8 md:py-20">
        <PromotionOffer promo={promo} paid={query.paid === '1'} cancelled={query.cancelled === '1'} />
      </main>
      <Footer />
    </>
  );
}
