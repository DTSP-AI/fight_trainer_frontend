import type { Metadata } from 'next';
import { NavBar } from '@/components/marketing/nav-bar';
import { Hero } from '@/components/marketing/hero';
import { Features } from '@/components/marketing/features';
import { CTASection } from '@/components/marketing/cta-section';
import { Footer } from '@/components/marketing/footer';
import { SeasonalPromoPopup } from '@/components/marketing/seasonal-promo-popup';
import { JsonLd } from '@/components/common/json-ld';
import { lookupCurrentSeasonalPromotion } from '@/lib/api/promotions';
import { homeJsonLd } from '@/lib/site-graph/jsonld';
import { toPromotionFact } from '@/lib/site-graph/live';
import { homeMetadata } from '@/lib/site-graph/metadata';

/** How long the link preview waits for the backend before showing the site's own preview. */
const PROMOTION_WAIT_MS = 4_000;

/**
 * The link preview follows the live seasonal promotion (the same one the popup
 * and /seasonal-promo show), read per request, so a new special changes what a
 * pasted link shows with no deploy.
 */
export async function generateMetadata(): Promise<Metadata> {
  const found = await Promise.race([
    lookupCurrentSeasonalPromotion(),
    new Promise<{ ok: false }>((resolve) => setTimeout(() => resolve({ ok: false }), PROMOTION_WAIT_MS)),
  ]);
  return homeMetadata(found.ok ? toPromotionFact(found.promotion) : null);
}

export default function HomePage() {
  return (
    <>
      <JsonLd data={homeJsonLd()} />
      <SeasonalPromoPopup />
      <NavBar />
      <main>
        <Hero />
        <Features />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
