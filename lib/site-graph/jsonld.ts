/**
 * schema.org JSON-LD for the public pages, from the content model and live
 * facts. Only what the pages themselves state: no ratings, no address, no hours.
 */
import { BRAND } from '@/lib/brand';
import { absoluteUrl, BUSINESS, PAGES, SERVICE, SITE_ORIGIN, SITE_VISUAL } from './content';
import { promotionImagePath, promotionPath } from './graph';
import type { PackageFact, PromotionFact } from './live';
import { promotionDescription } from './metadata';

const CONTEXT = 'https://schema.org';
const ORG_ID = `${SITE_ORIGIN}/#organization`;
const SERVICE_ID = `${absoluteUrl(PAGES.pricing.path)}#service`;

function organization() {
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: BUSINESS.name,
    url: absoluteUrl('/'),
    logo: BRAND.logo.startsWith('http') ? BRAND.logo : absoluteUrl(BRAND.logo),
    image: absoluteUrl(SITE_VISUAL.path),
    slogan: BUSINESS.tagline,
    description: BUSINESS.summary,
  };
}

export function homeJsonLd() {
  return {
    '@context': CONTEXT,
    '@graph': [
      organization(),
      {
        '@type': 'WebSite',
        '@id': `${SITE_ORIGIN}/#website`,
        url: absoluteUrl('/'),
        name: BUSINESS.name,
        description: PAGES.home.description,
        publisher: { '@id': ORG_ID },
      },
    ],
  };
}

export function aboutJsonLd() {
  return {
    '@context': CONTEXT,
    '@type': 'AboutPage',
    url: absoluteUrl(PAGES.about.path),
    name: PAGES.about.heading,
    description: PAGES.about.description,
    primaryImageOfPage: absoluteUrl(SITE_VISUAL.path),
    about: organization(),
  };
}

export function pricingJsonLd(packages: PackageFact[]) {
  const offers = packages.map((p) => ({
    '@type': 'Offer',
    name: p.name,
    ...(p.description ? { description: p.description } : {}),
    price: p.price_usd,
    priceCurrency: 'USD',
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: p.price_usd,
      priceCurrency: 'USD',
      unitText: p.price_unit === 'per month' ? 'month' : 'session',
    },
    url: absoluteUrl(PAGES.pricing.path),
  }));
  return {
    '@context': CONTEXT,
    '@type': 'Service',
    '@id': SERVICE_ID,
    name: SERVICE.name,
    serviceType: 'Private combat sports coaching',
    description: SERVICE.summary,
    url: absoluteUrl(PAGES.pricing.path),
    image: absoluteUrl(SITE_VISUAL.path),
    provider: organization(),
    ...(offers.length > 0 ? { offers } : {}),
  };
}

/** Only ever called with a live promotion (toPromotionFact returned it). */
export function promotionJsonLd(p: PromotionFact) {
  const url = absoluteUrl(promotionPath(p.slug));
  const image = absoluteUrl(p.has_image ? promotionImagePath(p.slug) : SITE_VISUAL.path);
  return {
    '@context': CONTEXT,
    '@type': 'Product',
    '@id': `${url}#package`,
    name: p.title,
    description: promotionDescription(p),
    category: 'Private coaching package',
    image,
    url,
    brand: { '@type': 'Brand', name: BUSINESS.name },
    offers: {
      '@type': 'Offer',
      url,
      price: p.total_price_usd,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      ...(p.ends_at ? { validThrough: p.ends_at } : {}),
      seller: { '@id': ORG_ID, '@type': 'Organization', name: BUSINESS.name, url: absoluteUrl('/') },
    },
  };
}

/** JSON for a <script type="application/ld+json"> body; `<` is escaped so text cannot close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
